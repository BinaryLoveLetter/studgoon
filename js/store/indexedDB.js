const DB_NAME = 'studgoon_db';
const DB_VERSION = 1;

const STORES = {
  projects: 'projects',
  assets: 'assets',
  generatedImages: 'generated_images',
  generatedAudio: 'generated_audio',
  generatedVideo: 'generated_video',
  errorLog: 'error_log',
};

let _db = null;

function openDB() {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(STORES.projects)) {
        const projectStore = db.createObjectStore(STORES.projects, { keyPath: 'id' });
        projectStore.createIndex('updatedAt', 'updatedAt', { unique: false });
        projectStore.createIndex('name', 'name', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.assets)) {
        const assetStore = db.createObjectStore(STORES.assets, { keyPath: 'id' });
        assetStore.createIndex('projectId', 'projectId', { unique: false });
        assetStore.createIndex('type', 'type', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.generatedImages)) {
        const imgStore = db.createObjectStore(STORES.generatedImages, { keyPath: 'id' });
        imgStore.createIndex('projectId', 'projectId', { unique: false });
        imgStore.createIndex('createdAt', 'createdAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.generatedAudio)) {
        const audioStore = db.createObjectStore(STORES.generatedAudio, { keyPath: 'id' });
        audioStore.createIndex('projectId', 'projectId', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.generatedVideo)) {
        const videoStore = db.createObjectStore(STORES.generatedVideo, { keyPath: 'id' });
        videoStore.createIndex('projectId', 'projectId', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.errorLog)) {
        db.createObjectStore(STORES.errorLog, { keyPath: 'id', autoIncrement: true });
      }
    };

    request.onsuccess = (event) => {
      _db = event.target.result;
      resolve(_db);
    };

    request.onerror = (event) => {
      reject(new Error(`IndexedDB 打开失败: ${event.target.error}`));
    };
  });
}

export async function dbPut(storeName, data) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.put(data);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function dbGet(storeName, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function dbGetAll(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function dbGetByIndex(storeName, indexName, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const index = store.index(indexName);
    const request = index.getAll(value);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function dbDelete(storeName, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.delete(key);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function dbClear(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function dbCount(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.count();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveBlob(storeName, id, blob, metadata = {}) {
  const data = {
    id,
    blob,
    size: blob.size,
    type: blob.type,
    createdAt: Date.now(),
    ...metadata,
  };
  return dbPut(storeName, data);
}

export async function getBlob(storeName, id) {
  const data = await dbGet(storeName, id);
  return data?.blob || null;
}

export async function migrateFromLocalStorage() {
  const db = await openDB();
  const migrated = {};

  const PROJECT_PREFIX = 'studgoon_project_';
  const INDEX_KEY = 'studgoon_projects_index';
  const GLOBAL_KEY = 'studgoon_global';

  const indexRaw = localStorage.getItem(INDEX_KEY);
  if (!indexRaw) return migrated;

  try {
    const index = JSON.parse(indexRaw);
    let count = 0;
    for (const entry of index) {
      const projRaw = localStorage.getItem(PROJECT_PREFIX + entry.id);
      if (projRaw) {
        try {
          const proj = JSON.parse(projRaw);
          await dbPut(STORES.projects, proj);
          count++;
        } catch {}
      }
    }
    migrated['projects'] = count;

    const globalRaw = localStorage.getItem(GLOBAL_KEY);
    if (globalRaw) {
      try {
        const global = JSON.parse(globalRaw);
        await dbPut(STORES.projects, {
          id: '__studgoon_global__',
          promptTemplates: global.promptTemplates || [],
          updatedAt: Date.now(),
        });
        migrated['global'] = 1;
      } catch {}
    }
  } catch {}

  return migrated;
}

export { STORES };
