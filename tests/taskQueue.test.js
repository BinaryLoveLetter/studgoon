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
    const buildTaskQueueStorageMeta = vi.fn((tasks = [], storageBackend = 'indexeddb') => ({
      version: 1,
      storageBackend,
      total: tasks.length,
      statusCounts: {},
      updatedAt: 1,
      approxBytes: 0,
      approxKb: 0,
      largeQueue: false,
      fallbackRisk: false,
    }));

    vi.doMock('../js/store/taskQueueStore.js', () => ({
      buildTaskQueueStorageMeta,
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
      saveTaskQueueMeta: vi.fn((tasks, storageBackend) => buildTaskQueueStorageMeta(tasks, storageBackend)),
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

  it('exposes queue storage diagnostics in status snapshots', async () => {
    const buildTaskQueueStorageMeta = vi.fn((tasks = [], storageBackend = 'indexeddb') => ({
      version: 1,
      storageBackend,
      total: tasks.length,
      statusCounts: { completed: tasks.length },
      updatedAt: 1,
      approxBytes: 6144,
      approxKb: 6,
      largeQueue: false,
      fallbackRisk: String(storageBackend).includes('localStorage') && tasks.length > 0,
    }));

    vi.doMock('../js/store/taskQueueStore.js', () => ({
      buildTaskQueueStorageMeta,
      loadLegacyTaskQueue: vi.fn(() => []),
      loadPersistedTaskQueue: vi.fn().mockResolvedValue({
        tasks: [
          {
            id: 'stored-task',
            type: 'generate-image',
            status: 'completed',
            prompt: 'finished product image task',
            createdAt: 1,
          },
        ],
        storageBackend: 'localStorage-fallback',
      }),
      savePersistedTaskQueue: vi.fn().mockResolvedValue({ storageBackend: 'indexeddb' }),
      saveTaskQueueMeta: vi.fn((tasks, storageBackend) => buildTaskQueueStorageMeta(tasks, storageBackend)),
    }));

    const { getTaskQueue } = await import('../js/automation.js');
    const queue = getTaskQueue();
    await queue.whenStorageReady();

    expect(queue.getStatus()).toMatchObject({
      total: 1,
      storageBackend: 'localStorage-fallback',
      storageReady: true,
      storageApproxBytes: 6144,
      storageApproxKb: 6,
      storageLargeQueue: false,
      storageFallbackRisk: true,
    });
  });

  it('marks product image archive as skipped when backend auth is unavailable', async () => {
    vi.doMock('../js/store/taskQueueStore.js', () => ({
      buildTaskQueueStorageMeta: vi.fn((tasks = [], storageBackend = 'indexeddb') => ({
        version: 1,
        storageBackend,
        total: tasks.length,
        statusCounts: {},
        updatedAt: 1,
        approxBytes: 0,
        approxKb: 0,
        largeQueue: false,
        fallbackRisk: false,
      })),
      loadLegacyTaskQueue: vi.fn(() => []),
      loadPersistedTaskQueue: vi.fn().mockResolvedValue({ tasks: [], storageBackend: 'indexeddb' }),
      savePersistedTaskQueue: vi.fn().mockResolvedValue({ storageBackend: 'indexeddb' }),
      saveTaskQueueMeta: vi.fn((tasks, storageBackend) => ({
        version: 1,
        storageBackend,
        total: tasks.length,
        statusCounts: {},
        updatedAt: 1,
        approxBytes: 0,
        approxKb: 0,
        largeQueue: false,
        fallbackRisk: false,
      })),
    }));
    vi.doMock('../js/api.js', () => ({
      submitAndPoll: vi.fn().mockResolvedValue({
        images: [{ url: 'data:image/png;base64,aGVsbG8=' }],
      }),
      getApiStatus: vi.fn(() => ({ isReady: true })),
      isMockMode: vi.fn(() => false),
    }));

    const { addProject, getData, setCurrentProject } = await import('../js/state.js');
    const { ensureProductShowcase } = await import('../js/product/ProductImageWorkflow.js');
    const { getTaskQueue, waitForTaskQueueIdle } = await import('../js/automation.js');
    const project = addProject('归档测试项目', '');
    setCurrentProject(project.id);
    const showcase = ensureProductShowcase(project);
    showcase.productName = '归档测试商品';
    showcase.shots = [{
        id: 'shot-archive-no-backend',
      title: '主图',
      typeId: 'main_product',
      styleId: 'clean_commercial',
      status: 'pending',
      imageUrl: '',
      prompt: 'test product image',
      size: '1024x1024',
    }];

    const queue = getTaskQueue();
    await queue.whenStorageReady();
    queue.add({
      id: 'job-archive-local-missing',
      type: 'generate-image',
      projId: project.id,
      productShotId: 'shot-archive-no-backend',
      source: 'product-showcase',
      prompt: 'test product image',
      size: '1024x1024',
    });
    await waitForTaskQueueIdle({ timeoutMs: 10000, pollMs: 50 });

    const updated = getData().projects
      .find(item => item.id === project.id)
      .productShowcase.shots[0];
    expect(updated).toMatchObject({
      status: 'completed',
      taskId: 'job-archive-local-missing',
      imageArchiveStatus: 'skipped',
      imageArchiveError: 'backend_not_configured',
    });
    expect(updated.imageUrl).toBe('data:image/png;base64,aGVsbG8=');
  });
});
