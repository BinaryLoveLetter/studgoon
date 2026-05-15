const DB_NAME = 'studgoon_db';
const DB_VERSION = 2;

const STORES = {
  projects: 'projects',
  assets: 'assets',
  generatedImages: 'generated_images',
  generatedAudio: 'generated_audio',
  generatedVideo: 'generated_video',
  errorLog: 'error_log',
  taskQueues: 'task_queues',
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

      if (!db.objectStoreNames.contains(STORES.taskQueues)) {
        const taskQueueStore = db.createObjectStore(STORES.taskQueues, { keyPath: 'id' });
        taskQueueStore.createIndex('updatedAt', 'updatedAt', { unique: false });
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

const BATCH_SIZE = 50;

function debugStorage(...args) {
  if (typeof localStorage !== 'undefined' && localStorage.getItem('studgoon_debug_storage') === '1') {
    console.debug(...args);
  }
}

export async function batchPut(storeName, items) {
  if (!items || items.length === 0) return [];
  
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    
    const results = [];
    let completed = 0;
    
    for (const item of items) {
      const request = store.put(item);
      request.onsuccess = () => {
        results.push(request.result);
        completed++;
        if (completed === items.length) {
          tx.oncomplete = () => resolve(results);
        }
      };
      request.onerror = () => {
        reject(new Error(`批量写入失败: ${request.error}`));
      };
    }
    
    if (items.length === 0) {
      resolve(results);
    }
    
    tx.onerror = () => reject(tx.error);
  });
}

export async function batchGet(storeName, keys) {
  if (!keys || keys.length === 0) return [];
  
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    
    const results = new Array(keys.length);
    let completed = 0;
    
    keys.forEach((key, index) => {
      const request = store.get(key);
      request.onsuccess = () => {
        results[index] = request.result;
        completed++;
        if (completed === keys.length) {
          resolve(results);
        }
      };
      request.onerror = () => {
        results[index] = null;
        completed++;
        if (completed === keys.length) {
          resolve(results);
        }
      };
    });
    
    tx.onerror = () => reject(tx.error);
  });
}

export async function batchDelete(storeName, keys) {
  if (!keys || keys.length === 0) return 0;
  
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    
    let deleted = 0;
    
    keys.forEach(key => {
      const request = store.delete(key);
      request.onsuccess = () => deleted++;
    });
    
    tx.oncomplete = () => resolve(deleted);
    tx.onerror = () => reject(tx.error);
  });
}

export async function putAllProjects(projects) {
  if (!projects || projects.length === 0) return 0;
  
  const batches = [];
  for (let i = 0; i < projects.length; i += BATCH_SIZE) {
    batches.push(projects.slice(i, i + BATCH_SIZE));
  }
  
  let totalSaved = 0;
  for (const batch of batches) {
    await batchPut(STORES.projects, batch);
    totalSaved += batch.length;
  }
  
  return totalSaved;
}

export async function getAllProjectsSorted(sortField = 'updatedAt', direction = 'desc') {
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.projects, 'readonly');
    const store = tx.objectStore(STORES.projects);
    const index = store.index(sortField);
    
    const directionValue = direction === 'desc' ? 'prev' : 'next';
    const request = index.openCursor(null, directionValue);
    
    const results = [];
    request.onsuccess = (event) => {
      const cursor = event.target.result;
      if (cursor) {
        results.push(cursor.value);
        cursor.continue();
      } else {
        resolve(results);
      }
    };
    request.onerror = () => reject(request.error);
  });
}

export async function getProjectAssets(projectId) {
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.assets, 'readonly');
    const store = tx.objectStore(STORES.assets);
    const index = store.index('projectId');
    
    const request = index.getAll(projectId);
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteProjectAssets(projectId) {
  const assets = await getProjectAssets(projectId);
  if (assets.length === 0) return 0;
  
  const assetIds = assets.map(a => a.id);
  return batchDelete(STORES.assets, assetIds);
}

export async function getDBStats() {
  const [projectCount, assetCount, imageCount, audioCount, videoCount] = await Promise.all([
    dbCount(STORES.projects),
    dbCount(STORES.assets),
    dbCount(STORES.generatedImages),
    dbCount(STORES.generatedAudio),
    dbCount(STORES.generatedVideo),
  ]);
  
  return {
    projects: projectCount,
    assets: assetCount,
    images: imageCount,
    audio: audioCount,
    videos: videoCount,
    total: projectCount + assetCount + imageCount + audioCount + videoCount,
    estimatedSize: (projectCount * 50 + assetCount * 20 + imageCount * 500 + audioCount * 2000 + videoCount * 10000) / 1024 / 1024,
  };
}

export async function optimizeDatabase() {
  debugStorage('[IndexedDB] 开始数据库优化...');
  const startTime = Date.now();
  
  try {
    const statsBefore = await getDBStats();
    debugStorage('[IndexedDB] 优化前统计:', statsBefore);
    
    for (const storeName of Object.values(STORES)) {
      const count = await dbCount(storeName);
      if (count > 1000) {
        debugStorage(`[IndexedDB] ${storeName}: ${count} 条记录，考虑分批处理`);
      }
    }
    
    const elapsed = Date.now() - startTime;
    debugStorage(`[IndexedDB] 优化完成，耗时 ${elapsed}ms`);
    
    return { success: true, elapsed, statsBefore };
  } catch (err) {
    console.error('[IndexedDB] 优化失败:', err);
    return { success: false, error: err.message };
  }
}
