import { dbDelete, dbGet, dbPut, STORES } from './indexedDB.js';

export const TASK_QUEUE_STORAGE_ID = 'default';
export const TASK_QUEUE_LEGACY_KEY = 'studgoon_task_queue';
export const TASK_QUEUE_META_KEY = 'studgoon_task_queue_meta';
export const TASK_QUEUE_STORAGE_VERSION = 1;
export const TASK_QUEUE_LARGE_TASK_COUNT = 100;
export const TASK_QUEUE_LARGE_BYTES = 1024 * 1024;

function cloneTasks(tasks) {
  return JSON.parse(JSON.stringify(Array.isArray(tasks) ? tasks : []));
}

function toJson(value, fallback = '[]') {
  try {
    return JSON.stringify(value) || fallback;
  } catch {
    return fallback;
  }
}

function estimateUtf8Bytes(text) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(String(text)).length;
  }
  return String(text).length * 2;
}

function readLocalStorageJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeLocalStorageJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function estimateTaskQueueSnapshotSize(tasks) {
  return estimateUtf8Bytes(toJson(Array.isArray(tasks) ? tasks : []));
}

export function buildTaskQueueStorageMeta(tasks, storageBackend = 'indexeddb', updatedAt = Date.now()) {
  const list = Array.isArray(tasks) ? tasks : [];
  const statusCounts = list.reduce((acc, task) => {
    const status = task?.status || 'pending';
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});
  const approxBytes = estimateTaskQueueSnapshotSize(list);
  const largeQueue = list.length >= TASK_QUEUE_LARGE_TASK_COUNT || approxBytes >= TASK_QUEUE_LARGE_BYTES;
  const fallbackRisk = String(storageBackend || '').includes('localStorage') && list.length > 0;

  return {
    version: TASK_QUEUE_STORAGE_VERSION,
    storageBackend,
    total: list.length,
    statusCounts,
    updatedAt,
    approxBytes,
    approxKb: Math.ceil(approxBytes / 1024),
    largeQueue,
    fallbackRisk,
  };
}

export function loadLegacyTaskQueue() {
  const tasks = readLocalStorageJson(TASK_QUEUE_LEGACY_KEY, []);
  return Array.isArray(tasks) ? tasks : [];
}

export function saveTaskQueueMeta(tasks, storageBackend = 'indexeddb') {
  const meta = buildTaskQueueStorageMeta(tasks, storageBackend);
  writeLocalStorageJson(TASK_QUEUE_META_KEY, meta);
  return meta;
}

export function getTaskQueueStorageMeta() {
  const meta = readLocalStorageJson(TASK_QUEUE_META_KEY, null);
  return meta && typeof meta === 'object' ? meta : null;
}

export function clearLegacyTaskQueue() {
  try {
    localStorage.removeItem(TASK_QUEUE_LEGACY_KEY);
  } catch {}
}

export async function loadPersistedTaskQueue() {
  try {
    const record = await dbGet(STORES.taskQueues, TASK_QUEUE_STORAGE_ID);
    if (record && Array.isArray(record.tasks)) {
      return {
        tasks: cloneTasks(record.tasks),
        storageBackend: 'indexeddb',
        updatedAt: record.updatedAt || 0,
      };
    }
  } catch {}

  return {
    tasks: loadLegacyTaskQueue(),
    storageBackend: 'localStorage',
    updatedAt: 0,
  };
}

export async function savePersistedTaskQueue(tasks) {
  const snapshot = cloneTasks(tasks);
  const record = {
    id: TASK_QUEUE_STORAGE_ID,
    version: TASK_QUEUE_STORAGE_VERSION,
    tasks: snapshot,
    updatedAt: Date.now(),
  };

  try {
    await dbPut(STORES.taskQueues, record);
    clearLegacyTaskQueue();
    const meta = saveTaskQueueMeta(snapshot, 'indexeddb');
    return { storageBackend: 'indexeddb', updatedAt: record.updatedAt, meta };
  } catch (err) {
    writeLocalStorageJson(TASK_QUEUE_LEGACY_KEY, snapshot);
    const meta = saveTaskQueueMeta(snapshot, 'localStorage-fallback');
    return { storageBackend: 'localStorage-fallback', error: err?.message || String(err), meta };
  }
}

export async function clearPersistedTaskQueue() {
  try {
    await dbDelete(STORES.taskQueues, TASK_QUEUE_STORAGE_ID);
  } catch {}
  clearLegacyTaskQueue();
  saveTaskQueueMeta([], 'indexeddb');
}
