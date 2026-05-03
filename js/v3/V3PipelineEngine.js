import { EventEmitter } from '../utils/eventEmitter.js';
import { V3_STEP_CONFIG, LIGHT_REVIEW_CHECKS, STRUCTURE_TEMPLATES } from '../v3/schema.js';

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
        return Array.isArray(step.condition) ? step.condition.includes(genreType) : genreType === step.condition;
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
        return { ...base, scenes: this.context.scenes, characters: this.context.characters, outline: this.context.outline, ...extraInput };
      case 'finalize':
        return { ...base, scenes: this.context.scenes, characters: this.context.characters, worldbuilding: this.context.worldbuilding, outline: this.context.outline, breakdownOption: this.context.breakdownOption, reviewResult: this.context.reviewResult, readThroughNotes: this.context.readThroughNotes, style: this.context.style, structure: this.context.structure, ...extraInput };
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

      case 'structure_coverage':
        if (data?.mainPlot && this.context.structure) {
          const template = STRUCTURE_TEMPLATES[this.context.structure];
          if (template?.beats) {
            const coveredBeats = new Set(data.mainPlot.map(b => b.beatName));
            const missingBeats = template.beats.filter(b => !coveredBeats.has(b.name));
            if (missingBeats.length > 0) {
              return { passed: false, message: `大纲缺少节拍: ${missingBeats.map(b => b.name).join('、')}` };
            }
          }
        }
        return { passed: true };

      case 'subplot_closure':
        if (data?.subplots) {
          const unclosed = data.subplots.filter(s => !s.endPosition && !s.linkedMainBeats?.length);
          if (unclosed.length > 0) {
            return { passed: false, message: `${unclosed.map(s => s.name).join('、')}副线缺少收束` };
          }
        }
        return { passed: true };

      case 'rule_consistency':
        if (data?.keyRules && data.keyRules.length >= 2) {
          const ruleTexts = data.keyRules.map(r => r.toLowerCase());
          const contradictions = [];
          for (let i = 0; i < ruleTexts.length; i++) {
            for (let j = i + 1; j < ruleTexts.length; j++) {
              if (ruleTexts[i].includes('禁止') && ruleTexts[j].includes('必须') &&
                  ruleTexts[i].slice(-4) === ruleTexts[j].slice(-4)) {
                contradictions.push(`${data.keyRules[i]} vs ${data.keyRules[j]}`);
              }
            }
          }
          if (contradictions.length > 0) {
            return { passed: false, message: `世界规则可能矛盾: ${contradictions.join('; ')}` };
          }
        }
        return { passed: true };

      case 'seeding_balance':
        if (data?.seedingStrategy && data.seedingStrategy.length > 0) {
          const positions = data.seedingStrategy.map(s => s.suggestedScenePosition || 50);
          const spread = Math.max(...positions) - Math.min(...positions);
          if (spread < 40) {
            return { passed: false, message: '前史散落过于集中，建议分散到故事不同位置' };
          }
        }
        return { passed: true };

      case 'flaw_visible':
        if (data?.characters) {
          const noFlaw = data.characters.filter(c => c.role === 'protagonist' && (!c.arc?.fatalFlaw || c.arc.fatalFlaw.length < 2));
          if (noFlaw.length > 0) {
            return { passed: false, message: `${noFlaw.map(c => c.name).join('、')}缺少具体致命缺陷` };
          }
        }
        return { passed: true };

      case 'scene_logic':
        if (data?.scenes) {
          const scenes = data.scenes;
          const issues = [];
          for (let i = 1; i < scenes.length; i++) {
            const prevChars = new Set(scenes[i - 1].characters || []);
            const currChars = new Set(scenes[i].characters || []);
            const newChars = [...currChars].filter(c => !prevChars.has(c));
            if (newChars.length > 0 && !scenes[i].transition && !scenes[i].purpose?.includes('介绍')) {
              issues.push(`场景${i}: 角色 ${newChars.join('、')} 突然出现且没有过渡`);
            }
          }
          if (issues.length > 0) {
            return { passed: false, message: issues.join('；') };
          }
        }
        return { passed: true };

      case 'show_dont_tell':
        if (data?.scenes) {
          const tellPatterns = ['他感到', '她觉得', '他意识到', '她知道', '他们很', '非常悲伤', '非常高兴'];
          const violations = [];
          for (const scene of data.scenes) {
            const action = scene.action || '';
            for (const pattern of tellPatterns) {
              if (action.includes(pattern)) {
                violations.push(`场景${scene.order}: "${pattern}"`);
                break;
              }
            }
          }
          if (violations.length > 3) {
            return { passed: false, message: `${violations.length}处Show Don't Tell违规，如: ${violations.slice(0, 3).join(', ')}` };
          }
        }
        return { passed: true };

      case 'emotion_continuity':
        if (data?.scenes && data.scenes.length >= 2) {
          const jumps = [];
          for (let i = 1; i < data.scenes.length; i++) {
            const diff = Math.abs((data.scenes[i].emotionIntensity || 5) - (data.scenes[i - 1].emotionIntensity || 5));
            if (diff > 7 && !data.scenes[i].transition?.includes('切')) {
              jumps.push(`场景${data.scenes[i - 1].order}→${data.scenes[i].order}情绪跳变${diff}级`);
            }
          }
          if (jumps.length > 2) {
            return { passed: false, message: `情绪衔接不连贯: ${jumps.join('; ')}` };
          }
        }
        return { passed: true };

      case 'paywall_position':
        if (data?.paywallPositions && data.totalEpisodes) {
          const total = data.totalEpisodes;
          const early = data.paywallPositions.filter(p => p < total * 0.1);
          const late = data.paywallPositions.filter(p => p > total * 0.9);
          if (early.length === 0) {
            return { passed: false, message: '缺少早期付费卡点(前10%集数内)，观众免费看太多会降低转化' };
          }
          if (late.length > 0) {
            return { passed: false, message: '后期付费卡点(后10%)意义不大，观众已接近结局' };
          }
        }
        return { passed: true };

      case 'cliffhanger_rate':
        if (data?.scenes) {
          const episodes = data.scenes.filter(s => s.episodeNumber);
          if (episodes.length > 0) {
            const noCliff = episodes.filter(s => !s.cliffhanger && !s.title?.includes('?') && !s.title?.includes('！'));
            if (noCliff.length > episodes.length * 0.3) {
              return { passed: false, message: `${noCliff.length}/${episodes.length}集缺少断崖悬念` };
            }
          }
        }
        return { passed: true };

      case 'hook_density':
        if (data?.scenes) {
          const episodes = data.scenes.filter(s => s.episodeNumber);
          if (episodes.length > 5) {
            const noHook = episodes.filter(s => !s.hook && !s.action?.slice(0, 50).includes('！'));
            if (noHook.length > episodes.length * 0.2) {
              return { passed: false, message: `${noHook.length}集缺少黄金钩子` };
            }
          }
        }
        return { passed: true };

      case 'reversal_frequency':
        if (data?.scenes) {
          const episodes = data.scenes.filter(s => s.episodeNumber);
          if (episodes.length > 10) {
            const reversals = episodes.filter(s =>
              s.purpose?.includes('反转') || s.purpose?.includes('揭示') || s.purpose?.includes('揭露')
            );
            if (reversals.length < episodes.length * 0.15) {
              return { passed: false, message: `反转频率不足: 仅${reversals.length}/${episodes.length}集有反转` };
            }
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
    if (this._snapshots.size > 20) {
      const oldest = Array.from(this._snapshots.entries())
        .sort((a, b) => a[1].timestamp - b[1].timestamp)[0];
      if (oldest) this._snapshots.delete(oldest[0]);
    }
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
