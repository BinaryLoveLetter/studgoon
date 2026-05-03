import { EventEmitter } from '../utils/eventEmitter.js';
import { V3_STEP_CONFIG, LIGHT_REVIEW_CHECKS } from '../v3/schema.js';

export class V3PipelineEngine extends EventEmitter {
  constructor(options = {}) {
    super();
    this.steps = [];
    this.context = {};
    this.currentStepIndex = 0;
    this.options = {
      autoSave: true,
      lightReview: true,
      ...options,
    };
    this._aborted = false;
    this._snapshots = new Map();
  }

  init(projectConfig) {
    const { genreType } = projectConfig;
    const steps = V3_STEP_CONFIG.filter(step => {
      if (step.conditional && step.condition) {
        return genreType === step.condition;
      }
      return true;
    });

    this.steps = steps;
    this.context = {
      projectId: null,
      genreType,
      concept: null,
      breakdownOption: null,
      style: null,
      structure: null,
      outline: null,
      episodePlan: null,
      worldbuilding: null,
      characters: null,
      scenes: null,
      reviewResult: null,
      readThroughNotes: null,
      finalScript: null,
      hitSubgenre: null,
      ...projectConfig,
    };

    this.currentStepIndex = 0;
    this.emit('initialized', { steps, context: this.context });
  }

  get currentStep() {
    return this.steps[this.currentStepIndex] || null;
  }

  get progress() {
    return this.steps.length > 0
      ? Math.round((this.currentStepIndex / this.steps.length) * 100)
      : 0;
  }

  getStepData(stepKey) {
    return this.context[stepKey] || null;
  }

  setStepData(stepKey, data) {
    this.context[stepKey] = data;

    if (this.options.autoSave) {
      this._saveSnapshot(stepKey);
    }

    this.emit('stepDataChanged', { stepKey, data, context: this.context });
  }

  async executeStep(stepKey, agentInput) {
    const stepIndex = this.steps.findIndex(s => s.key === stepKey);
    if (stepIndex === -1) throw new Error(`Unknown step: ${stepKey}`);

    this.currentStepIndex = stepIndex;
    this.emit('stepStarted', { step: this.steps[stepIndex], index: stepIndex });

    try {
      const agent = this._getAgentForStep(stepKey);
      if (!agent) {
        throw new Error(`No agent configured for step: ${stepKey}`);
      }

      const input = this._buildAgentInput(stepKey, agentInput);
      const result = await agent.execute(input);

      this.setStepData(stepKey, result);

      if (this.options.lightReview) {
        const reviewResult = await this._runLightReview(stepKey, result);
        this.emit('lightReview', { stepKey, reviewResult });
      }

      this.emit('stepCompleted', {
        step: this.steps[stepIndex],
        index: stepIndex,
        result,
      });

      return result;
    } catch (err) {
      this.emit('stepError', { step: this.steps[stepIndex], error: err });
      throw err;
    }
  }

  goToStep(stepKey) {
    const index = this.steps.findIndex(s => s.key === stepKey);
    if (index === -1) return false;
    this.currentStepIndex = index;
    this.emit('stepChanged', { step: this.steps[index], index });
    return true;
  }

  nextStep() {
    if (this.currentStepIndex < this.steps.length - 1) {
      this.currentStepIndex++;
      this.emit('stepChanged', { step: this.currentStep, index: this.currentStepIndex });
      return true;
    }
    return false;
  }

  prevStep() {
    if (this.currentStepIndex > 0) {
      this.currentStepIndex--;
      this.emit('stepChanged', { step: this.currentStep, index: this.currentStepIndex });
      return true;
    }
    return false;
  }

  _getAgentForStep(stepKey) {
    const agentMap = this.options.agentMap || {};
    return agentMap[stepKey] || null;
  }

  _buildAgentInput(stepKey, extraInput = {}) {
    const base = {
      concept: this.context.concept,
      genreType: this.context.genreType,
    };

    switch (stepKey) {
      case 'breakdown':
        return { ...base, concept: this.context.concept, ...extraInput };
      case 'style':
        return { ...base, breakdownOption: this.context.breakdownOption, ...extraInput };
      case 'structure':
        return { ...base, breakdownOption: this.context.breakdownOption, style: this.context.style, ...extraInput };
      case 'outline':
        return { ...base, breakdownOption: this.context.breakdownOption, structure: this.context.structure, style: this.context.style, ...extraInput };
      case 'episodePlan':
        return { ...base, outline: this.context.outline, episodePlan: this.context.episodePlan, ...extraInput };
      case 'worldbuilding':
        return { ...base, breakdownOption: this.context.breakdownOption, outline: this.context.outline, ...extraInput };
      case 'characterArc':
        return { ...base, breakdownOption: this.context.breakdownOption, worldbuilding: this.context.worldbuilding, ...extraInput };
      case 'sceneWorkshop':
        return { ...base, outline: this.context.outline, characters: this.context.characters, worldbuilding: this.context.worldbuilding, ...extraInput };
      case 'review':
        return { ...base, scenes: this.context.scenes, characters: this.context.characters, worldbuilding: this.context.worldbuilding, outline: this.context.outline, breakdownOption: this.context.breakdownOption, ...extraInput };
      case 'readThrough':
        return { ...base, scenes: this.context.scenes, ...extraInput };
      case 'finalize':
        return { ...base, scenes: this.context.scenes, reviewResult: this.context.reviewResult, ...extraInput };
      default:
        return { ...base, ...extraInput };
    }
  }

  async _runLightReview(stepKey, stepData) {
    const checkConfig = LIGHT_REVIEW_CHECKS[stepKey];
    if (!checkConfig) return { passed: true, issues: [] };

    const issues = [];

    for (const check of checkConfig.checks) {
      const result = this._performCheck(stepKey, check.id, stepData);
      if (!result.passed) {
        issues.push({
          id: check.id,
          label: check.label,
          severity: check.severity,
          message: result.message,
        });
      }
    }

    return {
      passed: issues.filter(i => i.severity === 'error').length === 0,
      issues,
    };
  }

  _performCheck(stepKey, checkId, data) {
    switch (checkId) {
      case 'differentiation':
        if (data?.proposals?.length >= 3) {
          const titles = data.proposals.map(p => p.title);
          const uniqueTitles = new Set(titles);
          if (uniqueTitles.size < titles.length) {
            return { passed: false, message: '方案标题有重复，差异化不够' };
          }
        }
        return { passed: true };

      case 'conflict_clarity':
        if (data?.proposals) {
          const missing = data.proposals.filter(p => !p.innerConflict || !p.outerConflict);
          if (missing.length > 0) {
            return { passed: false, message: `${missing.length}个方案缺少冲突定义` };
          }
        }
        return { passed: true };

      case 'arc_valley':
        if (data?.characters) {
          const flatChars = data.characters.filter(c => {
            const minEmotion = Math.min(...(c.arc?.controlPoints?.map(p => p.emotionValue) || [50]));
            return minEmotion > 30;
          });
          if (flatChars.length > 0) {
            return { passed: false, message: `${flatChars.map(c => c.name).join('、')}缺少弧光低谷` };
          }
        }
        return { passed: true };

      case 'voice_distinct':
        if (data?.characters) {
          const noVoice = data.characters.filter(c => !c.arc?.voice?.speechPattern);
          if (noVoice.length > 0) {
            return { passed: false, message: `${noVoice.map(c => c.name).join('、')}缺少声音定义` };
          }
        }
        return { passed: true };

      default:
        return { passed: true };
    }
  }

  _saveSnapshot(stepKey) {
    const snapshot = {
      stepKey,
      timestamp: Date.now(),
      data: JSON.parse(JSON.stringify(this.context)),
    };
    this._snapshots.set(`${stepKey}_${Date.now()}`, snapshot);
    this.emit('snapshotSaved', { stepKey, snapshotCount: this._snapshots.size });
  }

  getSnapshotHistory() {
    return Array.from(this._snapshots.entries())
      .map(([key, value]) => ({ key, ...value }))
      .sort((a, b) => b.timestamp - a.timestamp);
  }

  restoreSnapshot(snapshotKey) {
    const snapshot = this._snapshots.get(snapshotKey);
    if (!snapshot) return false;
    this.context = JSON.parse(JSON.stringify(snapshot.data));
    this.emit('snapshotRestored', { snapshotKey, context: this.context });
    return true;
  }

  getState() {
    return {
      steps: this.steps,
      currentStepIndex: this.currentStepIndex,
      currentStep: this.currentStep,
      progress: this.progress,
      context: this.context,
      snapshotCount: this._snapshots.size,
    };
  }
}
