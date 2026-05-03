export class PipelineContext {
  constructor(input = {}) {
    this.input = input;
    this.results = new Map();
    this.errors = [];
    this.retryCount = new Map();
    this.metadata = {
      startedAt: null,
      completedAt: null,
      status: 'idle',
      currentStage: '',
      totalStages: 0,
      completedStages: 0,
    };
  }

  setStageResult(stageName, result) {
    this.results.set(stageName, { data: result, timestamp: Date.now() });
    this.retryCount.delete(stageName);
    this.metadata.completedStages = this.results.size;
  }

  getStageResult(stageName) {
    const r = this.results.get(stageName);
    return r ? r.data : null;
  }

  hasStageResult(stageName) {
    return this.results.has(stageName);
  }

  incrementRetry(stageName) {
    const count = (this.retryCount.get(stageName) || 0) + 1;
    this.retryCount.set(stageName, count);
    return count;
  }

  getRetryCount(stageName) {
    return this.retryCount.get(stageName) || 0;
  }

  addError(stageName, error) {
    this.errors.push({ stage: stageName, error, timestamp: Date.now() });
  }

  getAllResults() {
    const obj = {};
    for (const [key, val] of this.results) {
      obj[key] = val.data;
    }
    return obj;
  }

  async persist() {
    try {
      const data = {
        results: Object.fromEntries(this.results),
        errors: this.errors,
        retryCount: Object.fromEntries(this.retryCount),
        metadata: this.metadata,
      };
      localStorage.setItem('studgoon_pipeline_context', JSON.stringify(data));
    } catch (e) {
      console.warn('[PipelineContext] 持久化失败:', e.message);
    }
  }

  async restore() {
    try {
      const raw = localStorage.getItem('studgoon_pipeline_context');
      if (!raw) return false;
      const data = JSON.parse(raw);
      for (const [key, val] of Object.entries(data.results)) {
        this.results.set(key, val);
      }
      this.errors = data.errors || [];
      this.retryCount = new Map(Object.entries(data.retryCount || {}));
      this.metadata = data.metadata || {};
      return true;
    } catch (e) {
      console.warn('[PipelineContext] 恢复失败:', e.message);
      return false;
    }
  }

  clearPersisted() {
    localStorage.removeItem('studgoon_pipeline_context');
  }

  getStatus() {
    return {
      ...this.metadata,
      totalErrors: this.errors.length,
      progress: this.metadata.totalStages > 0
        ? Math.round((this.metadata.completedStages / this.metadata.totalStages) * 100)
        : 0,
    };
  }
}
