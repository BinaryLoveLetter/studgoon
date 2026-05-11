import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('Task factory', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.resetModules();
  });

  it('creates product image tasks with queue metadata intact', async () => {
    const { createTask, PRIORITY } = await import('../js/utils/taskFactory.js');
    const meta = {
      categoryTemplateId: 'skincare',
      platformId: 'xiaohongshu',
      promptQualityScore: 92,
    };

    const task = createTask({
      id: 'task-product-1',
      type: 'generate-image',
      projId: 'proj-1',
      productShotId: 'shot-1',
      source: 'product-showcase',
      prompt: 'premium skincare bottle on white studio background',
      neg: 'bad text, watermark',
      model: 'imge-2',
      size: '1024x1024',
      referenceImageUrl: 'data:image/png;base64,ref',
      referenceImages: ['data:image/png;base64,ref'],
      meta,
      loraId: 'lora-product',
      seedLock: true,
      lockedSeed: '123456',
      priority: PRIORITY.HIGH,
    });

    expect(task).toMatchObject({
      id: 'task-product-1',
      type: 'generate-image',
      projId: 'proj-1',
      productShotId: 'shot-1',
      source: 'product-showcase',
      prompt: 'premium skincare bottle on white studio background',
      neg: 'bad text, watermark',
      model: 'imge-2',
      size: '1024x1024',
      referenceImageUrl: 'data:image/png;base64,ref',
      referenceImages: ['data:image/png;base64,ref'],
      meta,
      loraId: 'lora-product',
      seedLock: true,
      lockedSeed: '123456',
      priority: PRIORITY.HIGH,
      status: 'pending',
      progress: 0,
      retryCount: 0,
      error: '',
      resultUrl: '',
      startedAt: null,
      completedAt: null,
    });
    expect(task.createdAt).toEqual(expect.any(Number));
  });

  it('normalizes metadata fallback into the queue meta field', async () => {
    const { createTask } = await import('../js/utils/taskFactory.js');

    const task = createTask({
      id: 'meta-fallback',
      metadata: { promptQualityScore: 88 },
    });

    expect(task.meta).toEqual({ promptQualityScore: 88 });
  });
});

describe('TaskQueue change events', () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
  });

  afterEach(() => {
    vi.doUnmock('../js/store/taskQueueStore.js');
    vi.resetModules();
    localStorage.clear();
  });

  it('emits status snapshots through onChange and supports unsubscribe', async () => {
    const savePersistedTaskQueue = vi.fn().mockResolvedValue({ storageBackend: 'indexeddb' });

    vi.doMock('../js/store/taskQueueStore.js', () => ({
      loadLegacyTaskQueue: vi.fn(() => [
        {
          id: 'completed-task',
          type: 'generate-image',
          status: 'completed',
          prompt: 'finished task',
          createdAt: 1,
        },
      ]),
      loadPersistedTaskQueue: vi.fn().mockResolvedValue({ tasks: [], storageBackend: 'indexeddb' }),
      savePersistedTaskQueue,
      saveTaskQueueMeta: vi.fn(),
    }));

    const { getTaskQueue } = await import('../js/automation.js');
    const queue = getTaskQueue();
    await queue.whenStorageReady();

    const listener = vi.fn();
    const unsubscribe = queue.onChange(listener);

    queue.clearCompleted();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenLastCalledWith(expect.objectContaining({
      total: 0,
      completed: 0,
      isComplete: true,
    }));

    unsubscribe();
    queue.clearCompleted();
    await queue.whenStorageReady();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(savePersistedTaskQueue).toHaveBeenCalled();
  });
});
