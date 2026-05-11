import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function mockIndexedDBModule(overrides = {}) {
  const dbGet = overrides.dbGet || vi.fn().mockRejectedValue(new Error('indexeddb unavailable'));
  const dbPut = overrides.dbPut || vi.fn().mockRejectedValue(new Error('indexeddb unavailable'));
  const dbDelete = overrides.dbDelete || vi.fn().mockResolvedValue(undefined);
  vi.doMock('../js/store/indexedDB.js', () => ({
    STORES: { taskQueues: 'task_queues' },
    dbGet,
    dbPut,
    dbDelete,
  }));
  return { dbGet, dbPut, dbDelete };
}

describe('TaskQueueStore', () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });

  afterEach(() => {
    vi.doUnmock('../js/store/indexedDB.js');
    vi.resetModules();
    localStorage.clear();
  });

  it('loads legacy localStorage queues when IndexedDB is unavailable', async () => {
    mockIndexedDBModule();
    localStorage.setItem('studgoon_task_queue', JSON.stringify([
      { id: 'legacy-task', status: 'pending', prompt: 'long prompt' },
    ]));

    const { loadPersistedTaskQueue } = await import('../js/store/taskQueueStore.js');
    const result = await loadPersistedTaskQueue();

    expect(result.storageBackend).toBe('localStorage');
    expect(result.tasks).toEqual([
      { id: 'legacy-task', status: 'pending', prompt: 'long prompt' },
    ]);
  });

  it('saves full queue snapshots to IndexedDB and clears the legacy queue key', async () => {
    const dbPut = vi.fn().mockResolvedValue('default');
    mockIndexedDBModule({ dbPut });
    localStorage.setItem('studgoon_task_queue', JSON.stringify([{ id: 'stale-task' }]));

    const { savePersistedTaskQueue } = await import('../js/store/taskQueueStore.js');
    const result = await savePersistedTaskQueue([
      { id: 'task-1', source: 'product-showcase', prompt: 'full prompt text', status: 'pending' },
    ]);

    expect(result.storageBackend).toBe('indexeddb');
    expect(dbPut).toHaveBeenCalledWith('task_queues', expect.objectContaining({
      id: 'default',
      version: 1,
      tasks: [
        { id: 'task-1', source: 'product-showcase', prompt: 'full prompt text', status: 'pending' },
      ],
    }));
    expect(localStorage.getItem('studgoon_task_queue')).toBeNull();
    expect(JSON.parse(localStorage.getItem('studgoon_task_queue_meta'))).toMatchObject({
      storageBackend: 'indexeddb',
      total: 1,
      statusCounts: { pending: 1 },
    });
  });

  it('falls back to localStorage only when IndexedDB writes fail', async () => {
    mockIndexedDBModule({ dbPut: vi.fn().mockRejectedValue(new Error('quota')) });

    const { savePersistedTaskQueue } = await import('../js/store/taskQueueStore.js');
    const result = await savePersistedTaskQueue([{ id: 'task-fallback', status: 'failed' }]);

    expect(result.storageBackend).toBe('localStorage-fallback');
    expect(JSON.parse(localStorage.getItem('studgoon_task_queue'))).toEqual([
      { id: 'task-fallback', status: 'failed' },
    ]);
    expect(JSON.parse(localStorage.getItem('studgoon_task_queue_meta'))).toMatchObject({
      storageBackend: 'localStorage-fallback',
      total: 1,
      statusCounts: { failed: 1 },
    });
  });
});
