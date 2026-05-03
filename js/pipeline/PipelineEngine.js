import { PipelineContext } from './PipelineContext.js';
import { EventEmitter } from '../utils/eventEmitter.js';
import { errorHandler, createError } from '../utils/errorHandler.js';

export class PipelineEngine extends EventEmitter {
  constructor(stages = [], options = {}) {
    super();
    this.stages = stages;
    this.context = new PipelineContext();
    this.options = {
      autoRetry: true,
      maxRetries: 2,
      skipOnError: false,
      forceRerun: false,
      onProgress: () => {},
      ...options,
    };
    this._aborted = false;
  }

  abort() {
    this._aborted = true;
    this.emit('aborted', { context: this.context });
  }

  async run(input) {
    if (this._aborted) throw new Error('Pipeline aborted');
    this._reset();
    this.context.input = input;
    this.context.metadata.startedAt = Date.now();
    this.context.metadata.status = 'running';
    this.context.metadata.totalStages = this.stages.length;

    this.emit('start', { input, totalStages: this.stages.length });

    try {
      await this.context.restore();
      if (this.context.results.size > 0 && !this.options.forceRerun) {
        this.emit('resumed', { completedStages: this.context.results.size });
      }
    } catch (e) {
      this.emit('warning', { message: '无法恢复上下文，将从头开始', error: e.message });
    }

    for (let i = 0; i < this.stages.length; i++) {
      if (this._aborted) break;

      const stage = this.stages[i];
      const cached = this.context.getStageResult(stage.name);

      if (cached && !this.options.forceRerun) {
        this._emitProgress(stage, i, 'cached');
        continue;
      }

      try {
        this._emitProgress(stage, i, 'running');
        this.context.metadata.currentStage = stage.name;

        const result = await stage.execute(this.context);
        this.context.setStageResult(stage.name, result);

        await this.context.persist();
        this._emitProgress(stage, i, 'complete', result);

        this.emit('stageComplete', { stage: stage.name, result, index: i });

      } catch (err) {
        this.context.addError(stage.name, err);
        errorHandler.handle(createError('Pipeline', `STAGE_${stage.name.toUpperCase()}`, err.message));

        if (this.options.autoRetry && this.context.getRetryCount(stage.name) < this.options.maxRetries) {
          this.context.incrementRetry(stage.name);
          this._emitProgress(stage, i, 'retrying');
          i--;
          continue;
        }

        if (!this.options.skipOnError) {
          this.context.metadata.status = 'failed';
          this.context.metadata.completedAt = Date.now();
          this.emit('error', { stage: stage.name, error: err, context: this.context });
          throw new Error(`Pipeline failed at [${stage.name}]: ${err.message}`);
        }

        this._emitProgress(stage, i, 'skipped');
        this.emit('stageSkipped', { stage: stage.name, error: err });
      }
    }

    if (!this._aborted) {
      this.context.metadata.status = 'completed';
      this.context.metadata.completedAt = Date.now();
      this.emit('complete', { results: this.context.getAllResults(), context: this.context });
    }

    return this.context.getAllResults();
  }

  async resume() {
    const lastCompletedIdx = this.stages.findIndex(s => this.context.hasStageResult(s.name));
    if (lastCompletedIdx === -1 || lastCompletedIdx >= this.stages.length - 1) {
      return this.run(this.context.input);
    }
    this.options.forceRerun = false;
    const remainingStages = this.stages.slice(lastCompletedIdx + 1);
    const tempPipeline = new PipelineEngine(remainingStages, this.options);
    tempPipeline.context = this.context;
    return tempPipeline.run(this.context.input);
  }

  _reset() {
    this.context = new PipelineContext();
    this._aborted = false;
  }

  _emitProgress(stage, index, status, data) {
    const percent = Math.round(((index + (status === 'complete' ? 1 : 0)) / this.stages.length) * 100);
    const progressData = {
      stage: stage.name,
      step: index + 1,
      totalSteps: this.stages.length,
      percent,
      status,
      data,
      timestamp: Date.now(),
    };
    this.options.onProgress(progressData);
    this.emit('progress', progressData);
  }

  getStatus() {
    return this.context.getStatus();
  }
}

export async function createFullAutoPipeline(options = {}) {
  const { ConceptStage } = await import('./stages/ConceptStage.js');
  const { CharacterStage } = await import('./stages/CharacterStage.js');
  const { ScriptStage } = await import('./stages/ScriptStage.js');
  const { StoryboardStage } = await import('./stages/StoryboardStage.js');
  const { ImageStage } = await import('./stages/ImageStage.js');

  return new PipelineEngine([
    new ConceptStage(),
    new CharacterStage(),
    new ScriptStage(),
    new StoryboardStage(),
    new ImageStage(),
  ], options);
}
