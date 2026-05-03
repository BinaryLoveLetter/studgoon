const PRIORITY = { CRITICAL: 0, HIGH: 1, NORMAL: 2, LOW: 3 };

export function createTask(overrides = {}) {
  return {
    id: overrides.id || `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type: overrides.type || 'generate-image',
    stage: overrides.stage || '',
    assetId: overrides.assetId || null,
    charId: overrides.charId || null,
    projId: overrides.projId || '',
    prompt: overrides.prompt || '',
    neg: overrides.neg || '',
    model: overrides.model || '',
    size: overrides.size || '1024x1024',
    referenceImageUrl: overrides.referenceImageUrl || '',
    referenceImages: overrides.referenceImages || [],
    loraId: overrides.loraId || '',
    seedLock: !!overrides.seedLock,
    lockedSeed: overrides.lockedSeed || null,
    priority: overrides.priority ?? PRIORITY.NORMAL,
    status: 'pending',
    progress: 0,
    retryCount: 0,
    error: '',
    result: null,
    resultUrl: '',
    metadata: overrides.metadata || {},
    createdAt: Date.now(),
    startedAt: null,
    completedAt: null,
  };
}

export function createBatchTasks(baseConfig, items) {
  return items.map((item, idx) => createTask({
    ...baseConfig,
    ...item,
    id: item.id || `${baseConfig.type}_${Date.now()}_${idx}`,
  }));
}

export { PRIORITY };
