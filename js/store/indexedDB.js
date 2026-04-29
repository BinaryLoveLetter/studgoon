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

  const LS_KEY_MAP = {
    'studgoon_projects': STORES.projects,
  };

  for (const [lsKey, storeName] of Object.entries(LS_KEY_MAP)) {
    const raw = localStorage.getItem(lsKey);
    if (!raw) continue;
    try {
      const data = JSON.parse(raw);
      if (Array.isArray(data)) {
        for (const item of data) {
          if (item.id) {
            await dbPut(storeName, item);
          }
        }
        migrated[lsKey] = data.length;
      } else if (data.id) {
        await dbPut(storeName, data);
        migrated[lsKey] = 1;
      }
    } catch {}
  }

  return migrated;
}

export { STORES };
