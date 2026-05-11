import { dbDelete, dbGet, dbPut, STORES } from './indexedDB.js';

export const TASK_QUEUE_STORAGE_ID = 'default';
export const TASK_QUEUE_LEGACY_KEY = 'studgoon_task_queue';
export const TASK_QUEUE_META_KEY = 'studgoon_task_queue_meta';
export const TASK_QUEUE_STORAGE_VERSION = 1;

function cloneTasks(tasks) {
  return JSON.parse(JSON.stringify(Array.isArray(tasks) ? tasks : []));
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

export function loadLegacyTaskQueue() {
  const tasks = readLocalStorageJson(TASK_QUEUE_LEGACY_KEY, []);
  return Array.isArray(tasks) ? tasks : [];
}

export function saveTaskQueueMeta(tasks, storageBackend = 'indexeddb') {
  const list = Array.isArray(tasks) ? tasks : [];
  const statusCounts = list.reduce((acc, task) => {
    const status = task.status || 'pending';
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});

  writeLocalStorageJson(TASK_QUEUE_META_KEY, {
    version: TASK_QUEUE_STORAGE_VERSION,
    storageBackend,
    total: list.length,
    statusCounts,
    updatedAt: Date.now(),
  });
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
    saveTaskQueueMeta(snapshot, 'indexeddb');
    return { storageBackend: 'indexeddb', updatedAt: record.updatedAt };
  } catch (err) {
    writeLocalStorageJson(TASK_QUEUE_LEGACY_KEY, snapshot);
    saveTaskQueueMeta(snapshot, 'localStorage-fallback');
    return { storageBackend: 'localStorage-fallback', error: err?.message || String(err) };
  }
}

export async function clearPersistedTaskQueue() {
  try {
    await dbDelete(STORES.taskQueues, TASK_QUEUE_STORAGE_ID);
  } catch {}
  clearLegacyTaskQueue();
  saveTaskQueueMeta([], 'indexeddb');
}
