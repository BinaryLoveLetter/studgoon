import { html, render } from 'htm/preact';
import { useState, useEffect, useCallback, useMemo, useRef } from 'preact/hooks';
import { getCurrentProject, getState, addCharacter, updateCharacter, addAsset } from '../state.js';
import { saveData } from '../data.js';
import { showToast } from '../utils.js';
import { getApiStatus, getApiConfig, getProviderInfo, saveApiConfig } from '../api.js';
import { getPipelineStatus, getTaskQueue, runProductionAutomationFlow } from '../automation.js';
import { IMAGE_TEMPLATES } from '../providers/image.js';
import { escapeHtml } from '../utils.js';
import { getLlmStatus, buildCharacterPrompt } from '../llm.js';
import { V3PipelineEngine } from './V3PipelineEngine.js';
import { V3_STEP_CONFIG, GENRE_TYPES, STRUCTURE_TEMPLATES, createStyleDefinition, createHitDramaEpisodePlan, getStepsForGenre, HONGGUO_SCRIPT_STANDARD } from './schema.js';
import {
  V3WorkflowNav,
  GenreSelector,
  StructureSelector,
  BreakdownOptions,
  StyleSelector,
  LightReviewPanel,
  ProgressOverview,
  HitDramaSubgenreSelector,
  EpisodePlanPanel,
} from './V3WorkflowUI.js';
import { BreakdownAgent } from './BreakdownAgent.js';
import { WorldbuildingAgent } from './WorldbuildingAgent.js';
import { CharacterArcAgent } from './CharacterArcAgent.js';
import { OutlineAgent, SceneWorkshopAgent } from './OutlineSceneAgents.js';
import { ReviewAgent, ReadThroughAgent, FinalizeAgent } from './ReviewReadFinalizeAgents.js';
import { EpisodeWriterAgent } from './EpisodeWriterAgent.js';
import { StoryboardAgent } from './StoryboardAgent.js';
import { ProductionControlPanel } from '../components/ProductionControlPanel.js';
import { ProductionQualityPanel } from '../components/ProductionQualityPanel.js';
import { PipelineProgressBar, AgentPipelineProgressBar } from '../components/PipelineProgressBar.js';
import { runProductionQualityAutoFix, runProductionQualityAutoPilot } from '../pipeline/QualityAutoFix.js';
import { renderShortDramaAgentPanel } from '../render/renderShortDramaAgent.js';

const $ = sel => document.querySelector(sel);

let _pipeline = null;
let _agents = null;

function getAgents() {
  if (!_agents) {
    _agents = {
      breakdown: new BreakdownAgent(),
      worldbuilding: new WorldbuildingAgent(),
      characterArc: new CharacterArcAgent(),
      outline: new OutlineAgent(),
      sceneWorkshop: new SceneWorkshopAgent(),
      episodeWriting: new EpisodeWriterAgent(),
      storyboard: new StoryboardAgent(),
      review: new ReviewAgent(),
      readThrough: new ReadThroughAgent(),
      finalize: new FinalizeAgent(),
    };
  }
  return _agents;
}

function getPipeline() {
  if (!_pipeline) {
    const agents = getAgents();
    _pipeline = new V3PipelineEngine({
      autoSave: true,
      lightReview: true,
      agentMap: {
        breakdown: agents.breakdown,
        worldbuilding: agents.worldbuilding,
        characterArc: agents.characterArc,
        outline: agents.outline,
        sceneWorkshop: agents.sceneWorkshop,
        episodeWriting: agents.episodeWriting,
        storyboard: agents.storyboard,
        review: agents.review,
        readThrough: agents.readThrough,
        finalize: agents.finalize,
      },
    });
  }
  return _pipeline;
}

function V3WorkflowApp() {
  const [currentStep, setCurrentStep] = useState('concept');
  const [completedSteps, setCompletedSteps] = useState(new Set());
  const [genreType, setGenreType] = useState(null);
  const [concept, setConcept] = useState('');
  const [style, setStyle] = useState(createStyleDefinition());
  const [structure, setStructure] = useState(null);
  const [hitSubgenre, setHitSubgenre] = useState(null);
  const [episodePlan, setEpisodePlan] = useState(null);
  const [breakdownData, setBreakdownData] = useState(null);
  const [selectedBreakdownIdx, setSelectedBreakdownIdx] = useState(-1);
  const [outlineData, setOutlineData] = useState(null);
  const [worldData, setWorldData] = useState(null);
  const [characterData, setCharacterData] = useState(null);
  const [sceneData, setSceneData] = useState(null);
  const [episodeWritingData, setEpisodeWritingData] = useState(null);
  const [episodeWritingProgress, setEpisodeWritingProgress] = useState(null);
  const [storyboardData, setStoryboardData] = useState(null);
  const [reviewData, setReviewData] = useState(null);
  const [readThroughData, setReadThroughData] = useState(null);
  const [finalData, setFinalData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [lightReview, setLightReview] = useState(null);
  const [error, setError] = useState(null);
  const [qualityRefreshKey, setQualityRefreshKey] = useState(0);
  const [productionRefreshKey, setProductionRefreshKey] = useState(0);
  const [productionRun, setProductionRun] = useState({ running: false, step: '', progress: 0 });
  const [agentPipelineState, setAgentPipelineState] = useState(null);

  const pipelineRef = useRef(null);
  const autoSaveTimer = useRef(null);

  const allState = useMemo(() => ({
    currentStep, genreType, concept, style, structure, hitSubgenre,
    episodePlan, breakdownData, selectedBreakdownIdx, outlineData,
    worldData, characterData, sceneData, episodeWritingData, storyboardData, reviewData, readThroughData, finalData,
  }), [currentStep, genreType, concept, style, structure, hitSubgenre,
    episodePlan, breakdownData, selectedBreakdownIdx, outlineData,
    worldData, characterData, sceneData, episodeWritingData, storyboardData, reviewData, readThroughData, finalData]);

  useEffect(() => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      try {
        const saveData = {
          ...allState,
          completedSteps: [...completedSteps],
          savedAt: Date.now(),
        };
        localStorage.setItem('studgoon_v3_state', JSON.stringify(saveData));
      } catch (e) { /* ignore quota errors */ }
    }, 1000);
    return () => { if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current); };
  }, [allState, completedSteps]);

  useEffect(() => {
    const pipeline = getPipeline();
    pipelineRef.current = pipeline;

    try {
      const saved = localStorage.getItem('studgoon_v3_state');
      if (saved) {
        const data = JSON.parse(saved);
        if (data.savedAt && Date.now() - data.savedAt < 86400000) {
          if (data.currentStep) setCurrentStep(data.currentStep);
          if (data.genreType) setGenreType(data.genreType);
          if (data.concept) setConcept(data.concept);
          if (data.style) setStyle(data.style);
          if (data.structure) setStructure(data.structure);
          if (data.hitSubgenre) setHitSubgenre(data.hitSubgenre);
          if (data.episodePlan) setEpisodePlan(data.episodePlan);
          if (data.breakdownData) setBreakdownData(data.breakdownData);
          if (data.selectedBreakdownIdx >= 0) setSelectedBreakdownIdx(data.selectedBreakdownIdx);
          if (data.outlineData) setOutlineData(data.outlineData);
          if (data.worldData) setWorldData(data.worldData);
          if (data.characterData) setCharacterData(data.characterData);
          if (data.sceneData) setSceneData(data.sceneData);
          if (data.episodeWritingData) setEpisodeWritingData(data.episodeWritingData);
          if (data.storyboardData) setStoryboardData(data.storyboardData);
          if (data.reviewData) setReviewData(data.reviewData);
          if (data.readThroughData) setReadThroughData(data.readThroughData);
          if (data.finalData) setFinalData(data.finalData);
          if (data.completedSteps?.length) setCompletedSteps(new Set(data.completedSteps));
        }
      }
    } catch (e) { /* ignore parse errors */ }

    const onStepCompleted = ({ step }) => {
      setCompletedSteps(prev => new Set([...prev, step.key]));
    };

    const onLightReview = ({ reviewResult }) => {
      setLightReview(reviewResult);
    };

    const onStepError = ({ error: err }) => {
      setError(err.message);
      setLoading(false);
    };

    pipeline.on('stepCompleted', onStepCompleted);
    pipeline.on('lightReview', onLightReview);
    pipeline.on('stepError', onStepError);

    return () => {
      pipeline.off('stepCompleted', onStepCompleted);
      pipeline.off('lightReview', onLightReview);
      pipeline.off('stepError', onStepError);
    };
  }, []);

  useEffect(() => {
    const poll = () => {
      if (typeof window !== 'undefined' && window._agentPipelineState) {
        setAgentPipelineState({ ...window._agentPipelineState });
      }
    };
    poll();
    const interval = setInterval(poll, 500);
    return () => clearInterval(interval);
  }, []);

  const runStep = useCallback(async (stepKey, agentInput = {}) => {
    const pipeline = pipelineRef.current;
    if (!pipeline) return;

    setLoading(true);
    setError(null);
    setLightReview(null);
    setLoadingMsg(V3_STEP_CONFIG.find(s => s.key === stepKey)?.label || stepKey);

    try {
      const result = await pipeline.executeStep(stepKey, agentInput);

      switch (stepKey) {
        case 'breakdown':
          setBreakdownData(result);
          break;
        case 'outline':
          setOutlineData(result);
          break;
        case 'worldbuilding':
          setWorldData(result);
          break;
        case 'characterArc':
          setCharacterData(result);
          break;
        case 'sceneWorkshop':
          setSceneData(result);
          break;
        case 'episodeWriting':
          setEpisodeWritingData(result);
          break;
        case 'storyboard':
          setStoryboardData(result);
          break;
        case 'review':
          setReviewData(result);
          break;
        case 'readThrough':
          setReadThroughData(result);
          break;
        case 'finalize':
          setFinalData(result);
          break;
      }

      return result;
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setLoadingMsg('');
    }
  }, []);

  const handleConceptSubmit = useCallback(() => {
    if (!concept.trim()) return;
    if (!genreType) return;

    const pipeline = pipelineRef.current;
    if (!pipeline) return;

    pipeline.init({ genreType });
    pipeline.setStepData('concept', { text: concept.trim(), hitSubgenre });

    if (genreType === 'hitShortDrama') {
      const plan = episodePlan || createHitDramaEpisodePlan({ hitSubgenre });
      setEpisodePlan(plan);
      pipeline.setStepData('episodePlan', plan);
    }

    setCompletedSteps(prev => new Set([...prev, 'concept']));
    setCurrentStep('breakdown');

    runStep('breakdown', { concept: concept.trim(), genreType, hitSubgenre });
  }, [concept, genreType, hitSubgenre, episodePlan, runStep]);

  const handleQualityFix = useCallback(async (stageKey) => {
    setLoading(true);
    setLoadingMsg(`质量门修复：${stageKey}`);
    setError(null);
    try {
      const result = await runProductionQualityAutoFix(stageKey);
      showToast(result.message || '质量门修复完成');
      setQualityRefreshKey(prev => prev + 1);
    } catch (err) {
      setError(err.message || '质量门修复失败');
      showToast(err.message || '质量门修复失败', false);
    } finally {
      setLoading(false);
      setLoadingMsg('');
    }
  }, []);

  const handleQualityRepairAll = useCallback(async () => {
    setLoading(true);
    setLoadingMsg('质量门自动闭环');
    setError(null);
    try {
      const result = await runProductionQualityAutoPilot({
        onProgress: event => {
          if (event.status === 'fixing') {
            setLoadingMsg(`质量门循环 ${event.iteration}/${event.maxIterations}：${event.stage}`);
          } else if (event.status === 'reviewing') {
            setLoadingMsg(`质量门复评：${event.fixResult?.message || event.stage}`);
          } else if (event.status === 'queueing') {
            setLoadingMsg(`提交生成队列：${event.stage}`);
          }
        },
      });
      showToast(result.message || '质量门自动闭环完成', result.ready);
      setQualityRefreshKey(prev => prev + 1);
    } catch (err) {
      setError(err.message || '质量门自动闭环失败');
      showToast(err.message || '质量门自动闭环失败', false);
    } finally {
      setLoading(false);
      setLoadingMsg('');
    }
  }, []);

  const handleProductionStart = useCallback(async () => {
    const e2eState = typeof window !== 'undefined' ? window.__STUDGOON_AUTOPILOT_E2E__ : null;
    if (e2eState) {
      e2eState.autoRunning = true;
      e2eState.lastResult = null;
      e2eState.lastError = '';
    }
    setProductionRun({ running: true, step: '启动质量门循环...', progress: 1 });
    setError(null);
    try {
      const result = await runProductionAutomationFlow((status, message, progress) => {
        if (e2eState) {
          e2eState.lastProgress = { status, message, progress };
        }
        setProductionRun({
          running: status !== 'done' && status !== 'blocked' && status !== 'error',
          step: message || '',
          progress: progress || 0,
        });
      }, e2eState?.runOptions || {});

      if (result?.delivered) {
        showToast(result.message || '全流程自动制片已完成，成片已开始下载');
      } else if (result?.deliveryError) {
        showToast(result.message || '自动合成失败', false);
      } else if (result?.blocked || result?.ready === false) {
        showToast(result.message || result.qualityLoop?.message || '质量门仍未通过，需要人工复审', false);
      } else if (result?.composeReady) {
        showToast('全流程自动制片已完成，可进入合成');
      } else if (result?.queued === 0) {
        showToast('前置质检已通过，当前没有待生成任务', 'info');
      } else {
        showToast('全流程自动制片已提交生成队列');
      }
      setProductionRun({ running: false, step: '', progress: 0 });
      if (e2eState) {
        e2eState.autoRunning = false;
        e2eState.lastResult = result;
      }
      setQualityRefreshKey(prev => prev + 1);
      setProductionRefreshKey(prev => prev + 1);
    } catch (err) {
      setProductionRun({ running: false, step: '', progress: 0 });
      if (e2eState) {
        e2eState.autoRunning = false;
        e2eState.lastError = err.message || '全流程自动制片失败';
      }
      setError(err.message || '全流程自动制片失败');
      showToast(err.message || '全流程自动制片失败', false);
    }
  }, []);

  const handleBreakdownSelect = useCallback((idx) => {
    setSelectedBreakdownIdx(idx);
    const selected = breakdownData?.proposals?.[idx];
    if (selected) {
      pipelineRef.current?.setStepData('breakdownOption', selected);
    }
  }, [breakdownData]);

  const handleBreakdownConfirm = useCallback(() => {
    if (selectedBreakdownIdx < 0 || !breakdownData?.proposals?.[selectedBreakdownIdx]) return;
    setCurrentStep('style');
  }, [selectedBreakdownIdx, breakdownData]);

  const handleStyleConfirm = useCallback(() => {
    pipelineRef.current?.setStepData('style', style);
    setCompletedSteps(prev => new Set([...prev, 'style']));
    setCurrentStep('structure');
  }, [style]);

  const handleStructureConfirm = useCallback(() => {
    pipelineRef.current?.setStepData('structure', structure);
    setCompletedSteps(prev => new Set([...prev, 'structure']));
    setCurrentStep('outline');
    runStep('outline');
  }, [structure, runStep]);

  const handleOutlineConfirm = useCallback(() => {
    setCompletedSteps(prev => new Set([...prev, 'outline']));
    const needsEpisodePlan = genreType === 'hitShortDrama' || genreType === 'longSeries';
    if (needsEpisodePlan) {
      setCurrentStep('episodePlan');
    } else {
      setCurrentStep('characterArc');
      runStep('characterArc');
    }
  }, [genreType, runStep]);

  const handleEpisodePlanConfirm = useCallback(() => {
    if (episodePlan) {
      pipelineRef.current?.setStepData('episodePlan', episodePlan);
    }
    setCompletedSteps(prev => new Set([...prev, 'episodePlan']));
    setCurrentStep('characterArc');
    runStep('characterArc');
  }, [episodePlan, runStep]);

  const handleWorldConfirm = useCallback(() => {
    setCompletedSteps(prev => new Set([...prev, 'worldbuilding']));
    setCurrentStep('sceneWorkshop');
    runStep('sceneWorkshop');
  }, [runStep]);

  const handleCharacterConfirm = useCallback(() => {
    if (characterData?.characters?.length) {
      const proj = getCurrentProject();
      if (proj) {
        for (const char of characterData.characters) {
          if (char._refImageUrl && char.name) {
            const existing = proj.characters.find(c => c.name === char.name);
            if (existing) {
              if (!existing.referenceImages.includes(char._refImageUrl)) {
                existing.referenceImages.push(char._refImageUrl);
              }
              if (char.appearance && !existing.appearance) {
                existing.appearance = char.appearance;
              }
            } else {
              const newChar = addCharacter({
                name: char.name,
                role: char.role,
                desc: `${char.arc?.innerDesire || ''} ${char.arc?.fatalFlaw || ''}`,
                appearance: char.appearance || '',
                clothing: { daily: char.clothing || '' },
                referenceImages: char._refImageUrl ? [char._refImageUrl] : [],
              });
            }
          }
        }
      }
    }
    setCompletedSteps(prev => new Set([...prev, 'characterArc']));
    setCurrentStep('worldbuilding');
    runStep('worldbuilding');
  }, [runStep]);

  const handleGenerateCharRefImage = useCallback(async (charIdx) => {
    const chars = [...(characterData?.characters || [])];
    const char = chars[charIdx];
    if (!char) return;

    const config = getApiConfig();
    const hasKey = !!(config.runninghubApiKey || config.customApiKey);
    if (!hasKey) {
      showToast('请先配置图像生成 API Key', false);
      return;
    }

    chars[charIdx] = { ...char, _refImageLoading: true };
    setCharacterData(prev => ({ ...prev, characters: chars }));

    try {
      const { submitAndPoll, downloadImage } = await import('../api.js');

      const fakeChar = { name: char.name, appearance: char.appearance, clothing: { daily: char.clothing }, bible: null, consistencyAnchors: [], lockedSeed: null, visualLocked: false };
      const prompt = buildCharacterPrompt(fakeChar);

      const templateId = selectedCharTemplate || 'standing_portrait';
      const template = IMAGE_TEMPLATES.character.find(t => t.id === templateId) || IMAGE_TEMPLATES.character[0];
      const finalPrompt = template.promptSuffix ? `${prompt}, ${template.promptSuffix}` : prompt;
      const finalNeg = template.negSuffix || '';

      const submitOptions = { size: template.size || '768x1024', neg: finalNeg };

      if (config.runninghubApiKey) {
        const modelId = config.imageModel;
        if (modelId) {
          const rhProvider = getProviderInfo('runninghub');
          const modelInfo = rhProvider?.models?.find(m => m.id === modelId);
          if (modelInfo) {
            if (modelInfo.type === 'ai-app' && modelInfo.webappId) {
              submitOptions.webappId = modelInfo.webappId;
              submitOptions.promptNodeId = '1';
              submitOptions.promptFieldName = 'prompt';
            }
            submitOptions.model = modelId;
          }
        } else {
          const scannedModels = config.scannedModels || [];
          const imageModels = scannedModels.filter(m => m.type === 'image');
          if (imageModels.length > 0) {
            const bestModel = imageModels.sort((a, b) => (b.useCount || 0) - (a.useCount || 0))[0];
            submitOptions.webappId = bestModel.id;
            submitOptions.promptNodeId = '1';
            submitOptions.promptFieldName = 'prompt';
          }
        }
      }

      const result = await submitAndPoll(finalPrompt, submitOptions);
      const imgUrl = result.images?.[0]?.url || result.images?.[0];
      if (!imgUrl) throw new Error('未获取到图片');

      const dataUrl = await downloadImage(imgUrl);
      setCharacterData(prev => {
        const updatedChars = [...(prev?.characters || [])];
        updatedChars[charIdx] = { ...updatedChars[charIdx], _refImageUrl: dataUrl, _refImageLoading: false };
        return { ...prev, characters: updatedChars };
      });
    } catch (err) {
      setCharacterData(prev => {
        const updatedChars = [...(prev?.characters || [])];
        updatedChars[charIdx] = { ...updatedChars[charIdx], _refImageLoading: false };
        return { ...prev, characters: updatedChars };
      });
      showToast(err.message || '参考图生成失败', false);
    }
  }, []);

  const handleSceneConfirm = useCallback(() => {
    setCompletedSteps(prev => new Set([...prev, 'sceneWorkshop']));
    setCurrentStep('episodeWriting');
    runEpisodeWriting();
  }, [runStep]);

  const runEpisodeWriting = useCallback(async () => {
    const pipeline = pipelineRef.current;
    if (!pipeline) return;

    setLoading(true);
    setError(null);
    setLightReview(null);
    setLoadingMsg('逐集写作');
    setEpisodeWritingProgress(null);

    try {
      const agents = getAgents();
      const agent = agents.episodeWriting;

      const input = pipeline._buildAgentInput('episodeWriting');

      const onBatchComplete = (progress) => {
        setEpisodeWritingProgress(progress);
        setLoadingMsg(`逐集写作 ${progress.progress}% (${progress.totalEpisodesCompleted}/${progress.totalEpisodes}集)`);
      };

      agent.on('batchProgress', (progress) => {
        setEpisodeWritingProgress(progress);
      });

      const result = await agent.executeAll(input, onBatchComplete);

      pipeline.setStepData('episodeWriting', result);
      setEpisodeWritingData(result);
      setCompletedSteps(prev => new Set([...prev, 'episodeWriting']));

      if (pipeline.options.lightReview) {
        const reviewResult = await pipeline._runLightReview('episodeWriting', result);
        setLightReview(reviewResult);
        pipeline.emit('lightReview', { stepKey: 'episodeWriting', reviewResult });
      }

      pipeline.emit('stepCompleted', {
        step: V3_STEP_CONFIG.find(s => s.key === 'episodeWriting'),
        index: pipeline.steps.findIndex(s => s.key === 'episodeWriting'),
        result,
      });
    } catch (err) {
      setError(err.message);
      pipeline.emit('stepError', { step: V3_STEP_CONFIG.find(s => s.key === 'episodeWriting'), error: err });
    } finally {
      setLoading(false);
      setLoadingMsg('');
      setEpisodeWritingProgress(null);
    }
  }, []);

  const handleReviewConfirm = useCallback(() => {
    setCompletedSteps(prev => new Set([...prev, 'review']));
    setCurrentStep('readThrough');
    runStep('readThrough', { episodeWriting: episodeWritingData });
  }, [runStep, episodeWritingData]);

  const handleReadThroughConfirm = useCallback(() => {
    setCompletedSteps(prev => new Set([...prev, 'readThrough']));
    setCurrentStep('finalize');
    runStep('finalize', { episodeWriting: episodeWritingData });
  }, [runStep, episodeWritingData]);

  const handleExportToProject = useCallback(() => {
    const proj = getCurrentProject();
    if (!proj) return;

    const pipeline = pipelineRef.current;
    if (!pipeline) return;

    const ctx = pipeline.context;

    if (characterData?.characters) {
      for (const char of characterData.characters) {
        const existing = proj.characters?.find(c => c.name === char.name);
        const charUpdates = {
          role: char.role || '角色',
          desc: char.arc?.fatalFlaw || '',
          appearance: char.basicInfo?.appearance || '',
          clothing: { daily: char.basicInfo?.clothing || '', key: '', alt: [] },
          tags: [char.name],
          aiPrompt: `${char.basicInfo?.appearance || ''}, ${char.basicInfo?.clothing || ''}`,
          bible: {
            name: char.name,
            role: char.role || '角色',
            appearance: char.basicInfo?.appearance || '',
            personality: char.arc?.fatalFlaw || '',
            clothingDaily: char.basicInfo?.clothing || '',
            colorPrimary: '#8b5cf6',
            colorSecondary: '#6366f1',
            colorAccent: '#a78bfa',
            visualFocus: char.arc?.voice?.speechPattern || '',
            consistencyAnchor: char.name,
            speechStyle: char.arc?.voice?.speechPattern || '',
            coreDesire: char.arc?.innerDesire || '',
            fatalWeakness: char.arc?.fatalFlaw || '',
            arcDirection: char.arc?.type || 'growth',
            aiPrompt: `${char.basicInfo?.appearance || ''}, ${char.basicInfo?.clothing || ''}`,
          },
        };
        if (existing) {
          updateCharacter(existing.id, charUpdates);
        } else {
          addCharacter({ name: char.name, ...charUpdates });
        }
      }
    }

    if (episodeWritingData?.episodes?.length) {
      const scriptScenes = episodeWritingData.episodes.map((ep, i) => ({
        id: `v3_ep_${ep.episodeNumber || i + 1}`,
        episodeNumber: ep.episodeNumber || i + 1,
        title: ep.title || `第${ep.episodeNumber || i + 1}集`,
        location: '',
        time: '',
        description: ep.script || '',
        characters: ep.characters || [],
        dialogues: [],
        notes: `钩子:${ep.hook?.type || '无'} | 悬念:${ep.cliffhanger?.type || '无'} | ${ep.durationEstimate || ''}${ep.isPaywall ? ' | [付费卡点]' : ''}`,
        hook: ep.hook,
        cliffhanger: ep.cliffhanger,
        isPaywall: ep.isPaywall || false,
        emotionArc: ep.emotionArc,
      }));

      if (!proj.scripts) proj.scripts = [];
      proj.scripts.push({
        id: `v3_script_${Date.now()}`,
        title: finalData?.title || breakdownData?.proposals?.[selectedBreakdownIdx]?.title || 'V3剧本',
        scenes: scriptScenes,
        genre: genreType || '',
        hasFullScripts: true,
        totalEpisodes: episodeWritingData.totalEpisodes || episodeWritingData.episodes.length,
        createdAt: Date.now(),
      });
    } else if (sceneData?.scenes) {
      const scriptScenes = sceneData.scenes.map((s, i) => ({
        id: `v3_scene_${i}`,
        location: s.location || '未命名',
        time: s.timeOfDay || '日',
        description: s.action || '',
        characters: s.characters || [],
        dialogues: (s.dialogue || []).map(d => ({
          character: d.character,
          line: d.line,
          direction: d.direction || '',
        })),
        notes: `${s.emotionTone || ''} (${s.emotionIntensity || '?'}/10)${s.soundCue ? ' | 音效:' + s.soundCue : ''}`,
        episodeNumber: s.episodeNumber,
        volumeName: s.volumeName,
      }));

      if (!proj.scripts) proj.scripts = [];
      proj.scripts.push({
        id: `v3_script_${Date.now()}`,
        title: finalData?.title || breakdownData?.proposals?.[selectedBreakdownIdx]?.title || 'V3剧本',
        scenes: scriptScenes,
        genre: genreType || '',
        createdAt: Date.now(),
      });
    }

    if (worldData) {
      if (!proj.worldbuilding) proj.worldbuilding = {};
      proj.worldbuilding = {
        timeline: worldData.timeline || '',
        geography: worldData.geography || '',
        keyRules: worldData.keyRules || [],
        backstoryEvents: worldData.backstoryEvents || [],
      };
    }

    if (storyboardData?.characterImages?.length) {
      for (const ci of storyboardData.characterImages) {
        const existing = proj.characters?.find(c => c.name === ci.name);
        if (existing) {
          if (!existing.assets) existing.assets = [];
          existing.assets.push({
            id: `v3_char_img_${Date.now()}_${ci.name}`,
            title: `${ci.name} 参考图`,
            prompt: ci.prompt,
            neg: ci.neg || '',
            size: ci.size || '1024x1536',
            status: 'pending',
            imageUrl: '',
          });
        }
      }
    }

    if (storyboardData?.sceneImages?.length) {
      if (!proj.scripts) proj.scripts = [];
      const mainScript = proj.scripts[proj.scripts.length - 1];
      if (mainScript) {
        if (!mainScript.sceneImages) mainScript.sceneImages = [];
        for (const si of storyboardData.sceneImages) {
          mainScript.sceneImages.push({
            name: si.name,
            episodeRange: si.episodeRange || '',
            prompt: si.prompt,
            neg: si.neg || '',
            size: si.size || '1344x768',
            imageUrl: '',
          });
        }
      }
    }

    if (storyboardData?.panels?.length) {
      if (!proj.storyboards) proj.storyboards = [];
      proj.storyboards.push({
        id: `v3_sb_${Date.now()}`,
        title: finalData?.title || 'V3分镜',
        panels: storyboardData.panels.map((p, i) => ({
          id: `v3_panel_${i}`,
          episodeNumber: p.episodeNumber,
          panelIndex: p.panelIndex,
          shotType: p.shotType,
          description: p.description,
          prompt: p.prompt,
          neg: p.neg || '',
          cameraMove: p.cameraMove,
          lighting: p.lighting,
          emotion: p.emotion,
          characterTags: p.characterTags || [],
          duration: p.duration,
          transition: p.transition,
          imageUrl: '',
        })),
        characterAnchors: storyboardData.characterAnchors || {},
        createdAt: Date.now(),
      });
    }

    try {
      localStorage.setItem('studgoon_v3_state', '');
    } catch (e) { /* ignore */ }

    setError(null);
    showToast('✓ 已导出到项目！你可以在"资产"和"分镜"中查看。');
  }, [characterData, sceneData, episodeWritingData, storyboardData, worldData, finalData, breakdownData, selectedBreakdownIdx, genreType]);

  const handleVariant = useCallback(async (idx) => {
    if (!breakdownData?.proposals?.[idx]) return;
    setLoading(true);
    setLoadingMsg('生成变体');
    try {
      const agents = getAgents();
      const variant = await agents.breakdown.generateVariant(breakdownData.proposals[idx], 'darker');
      setBreakdownData(prev => ({
        ...prev,
        proposals: [...prev.proposals, variant],
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setLoadingMsg('');
    }
  }, [breakdownData]);

  const handleMix = useCallback(async () => {
    if (!breakdownData?.proposals?.length) return;
    setLoading(true);
    setLoadingMsg('混合方案');
    try {
      const agents = getAgents();
      const selections = breakdownData.proposals.slice(0, 2).map((p, i) => ({
        from: p.label,
        element: p.title,
      }));
      const mixed = await agents.breakdown.mixOptions(selections);
      setBreakdownData(prev => ({
        ...prev,
        proposals: [...prev.proposals, mixed],
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setLoadingMsg('');
    }
  }, [breakdownData]);

  const steps = useMemo(() => getStepsForGenre(genreType), [genreType]);

  const llmStatus = getLlmStatus();

  const renderStepContent = () => {
    switch (currentStep) {
      case 'concept':
        return renderConceptStep();
      case 'breakdown':
        return renderBreakdownStep();
      case 'style':
        return renderStyleStep();
      case 'structure':
        return renderStructureStep();
      case 'outline':
        return renderOutlineStep();
      case 'episodePlan':
        return renderEpisodePlanStep();
      case 'worldbuilding':
        return renderWorldStep();
      case 'characterArc':
        return renderCharacterStep();
      case 'sceneWorkshop':
        return renderSceneStep();
      case 'episodeWriting':
        return renderEpisodeWritingStep();
      case 'storyboard':
        return renderStoryboardStep();
      case 'review':
        return renderReviewStep();
      case 'readThrough':
        return renderReadThroughStep();
      case 'finalize':
        return renderFinalStep();
      default:
        return html`<div class="text-center text-gray-500 py-12">未知步骤</div>`;
    }
  };

  const renderConceptStep = () => html`
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-bold text-gray-100 mb-1">💡 输入你的创意概念</h3>
        <p class="text-xs text-gray-500 mb-4">用一句话描述你想创作的故事，AI 将从零开始帮你构建完整剧本</p>
      </div>

      <div>
        <h4 class="text-xs font-semibold text-gray-300 mb-2">📂 选择类型</h4>
        <${GenreSelector} selected=${genreType} onSelect=${(g) => { setGenreType(g); if (g === 'hitShortDrama') setEpisodePlan(createHitDramaEpisodePlan()); }} />
      </div>

      ${genreType === 'hitShortDrama' ? html`
        <${HitDramaSubgenreSelector} selected=${hitSubgenre} onSelect=${setHitSubgenre} />
      ` : null}

      ${genreType === 'hitShortDrama' && hitSubgenre ? html`
        <div>
          <h4 class="text-xs font-semibold text-gray-300 mb-2">📺 集数与付费卡点</h4>
          <${EpisodePlanPanel} genreType=${genreType} episodePlan=${episodePlan || createHitDramaEpisodePlan({ hitSubgenre })} onChange=${setEpisodePlan} />
        </div>
      ` : null}

      <div>
        <h4 class="text-xs font-semibold text-gray-300 mb-2">✍️ 创意描述</h4>
        <textarea
          rows="4"
          class="w-full bg-bg-900 border border-line rounded-xl px-4 py-3 text-sm text-gray-200 focus:outline-none focus:border-accent resize-none leading-relaxed"
          placeholder="例如：一个被变异体感染的女生还有十二个小时就会失去自我，医院不是救赎而是囚笼..."
          value=${concept}
          onInput=${(e) => setConcept(e.target.value)}
        ></textarea>
        <div class="flex items-center justify-between mt-2">
          <span class="text-[10px] text-gray-600">${concept.length} 字</span>
          <div class="flex gap-1.5">
            ${['都市甜宠', '悬疑推理', '末日生存', '古风仙侠'].map(hint => html`
              <button
                key=${hint}
                class="px-2 py-1 rounded-lg bg-bg-700 hover:bg-bg-600 text-[10px] text-gray-400 transition"
                onClick=${() => setConcept(hint)}
              >${hint}</button>
            `)}
          </div>
        </div>
      </div>

      <button
        class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20 disabled:opacity-40 disabled:cursor-not-allowed"
        disabled=${!concept.trim() || !genreType || loading}
        onClick=${handleConceptSubmit}
      >
        ${loading ? html`<span class="animate-pulse">🤖 AI 正在破题…</span>` : '🚀 开始创作'}
      </button>
    </div>
  `;

  const renderBreakdownStep = () => html`
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-bold text-gray-100 mb-1">🎭 破题 — 选择故事方向</h3>
        <p class="text-xs text-gray-500">AI 为你生成了3个截然不同的故事方向，选择最打动你的那个</p>
      </div>

      ${loading ? html`
        <div class="flex flex-col items-center py-12">
          <div class="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin mb-4"></div>
          <span class="text-sm text-gray-400 animate-pulse">🤖 AI 正在破题…</span>
        </div>
      ` : html`
        <${BreakdownOptions}
          proposals=${breakdownData?.proposals || []}
          selectedIdx=${selectedBreakdownIdx}
          onSelect=${handleBreakdownSelect}
          onVariant=${handleVariant}
          onMix=${handleMix}
        />
      `}

      ${selectedBreakdownIdx >= 0 ? html`
        <button
          class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20"
          onClick=${handleBreakdownConfirm}
        >
          ✓ 确认选择，进入风格定义 →
        </button>
      ` : null}

      <${LightReviewPanel}
        reviewResult=${lightReview}
        onDismiss=${() => setLightReview(null)}
      />
    </div>
  `;

  const renderStyleStep = () => html`
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-bold text-gray-100 mb-1">🎨 风格定义</h3>
        <p class="text-xs text-gray-500">定义视觉和文字风格，AI 将据此生成统一风格的内容</p>
      </div>

      <${StyleSelector} style=${style} onChange=${setStyle} />

      <button
        class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20"
        onClick=${handleStyleConfirm}
      >
        ✓ 确认风格，选择结构 →
      </button>
    </div>
  `;

  const renderStructureStep = () => html`
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-bold text-gray-100 mb-1">🏗️ 结构选型</h3>
        <p class="text-xs text-gray-500">选择故事结构模板，大纲将严格遵循此结构的节拍表</p>
      </div>

      <${StructureSelector} selected=${structure} onSelect=${setStructure} genreType=${genreType} />

      ${structure ? html`
        <button
          class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20"
          onClick=${handleStructureConfirm}
          disabled=${loading}
        >
          ${loading ? html`<span class="animate-pulse">🤖 AI 正在生成大纲…</span>` : '✓ 确认结构，生成大纲 →'}
        </button>
      ` : null}
    </div>
  `;

  const renderOutlineStep = () => html`
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-bold text-gray-100 mb-1">📝 剧本大纲</h3>
        <p class="text-xs text-gray-500">基于结构模板生成的完整大纲，每个节点对应一个节拍</p>
      </div>

      ${loading ? html`
        <div class="flex flex-col items-center py-12">
          <div class="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin mb-4"></div>
          <span class="text-sm text-gray-400 animate-pulse">🤖 AI 正在创作大纲…</span>
        </div>
      ` : outlineData ? html`
        <div class="space-y-3">
          <div class="p-4 rounded-xl bg-bg-800 border border-line">
            <h4 class="text-sm font-bold text-accent mb-1">${outlineData.title || '未命名'}</h4>
            <p class="text-xs text-gray-400">${outlineData.logline || ''}</p>
          </div>

          <div class="space-y-2">
            ${(outlineData.mainPlot || []).map((beat, i) => html`
              <div key=${i} class="p-3 rounded-xl bg-bg-800/60 border border-line/50">
                <div class="flex items-center gap-2 mb-1.5">
                  <span class="px-2 py-0.5 rounded bg-accent/10 text-accent text-[10px] font-bold">${beat.beatName || `拍${i + 1}`}</span>
                  <span class="text-[10px] text-gray-600">情绪: ${beat.emotionValue ?? '?'}</span>
                </div>
                <p class="text-xs text-gray-300 leading-relaxed">${beat.content || ''}</p>
                ${beat.keyEvent ? html`<p class="text-[10px] text-gray-500 mt-1">🔑 ${beat.keyEvent}</p>` : null}
              </div>
            `)}
          </div>

          ${outlineData.subplots?.length ? html`
            <div class="mt-4">
              <h4 class="text-xs font-semibold text-gray-400 mb-2">副线</h4>
              ${outlineData.subplots.map((sub, i) => html`
                <div key=${i} class="p-2.5 rounded-lg bg-bg-900/50 border border-line/30 mb-2">
                  <span class="text-xs font-medium text-purple-400">${sub.name}</span>
                  <p class="text-[11px] text-gray-500 mt-0.5">${sub.description || ''}</p>
                </div>
              `)}
            </div>
          ` : null}
        </div>
      ` : null}

      ${outlineData && !loading ? html`
        <button
          class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20"
          onClick=${handleOutlineConfirm}
        >
          ✓ 确认大纲，构建世界观 →
        </button>
      ` : null}

      <${LightReviewPanel}
        reviewResult=${lightReview}
        onDismiss=${() => setLightReview(null)}
      />
    </div>
  `;

  const renderEpisodePlanStep = () => html`
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-bold text-gray-100 mb-1">📺 集数规划</h3>
        <p class="text-xs text-gray-500">${genreType === 'hitShortDrama' ? '设置总集数、付费卡点策略和卷章划分' : '规划总集数和分卷结构'}</p>
      </div>

      <${EpisodePlanPanel}
        genreType=${genreType}
        episodePlan=${episodePlan || (genreType === 'hitShortDrama' ? createHitDramaEpisodePlan() : {})}
        onChange=${setEpisodePlan}
      />

      <button
        class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20"
        onClick=${handleEpisodePlanConfirm}
      >
        ✓ 确认集数规划，构建世界观 →
      </button>
    </div>
  `;

  const renderWorldStep = () => html`
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-bold text-gray-100 mb-1">🌍 前史与世界观</h3>
        <p class="text-xs text-gray-500">构建故事发生前的历史和世界规则，这些信息将自然散落在剧本中</p>
      </div>

      ${loading ? html`
        <div class="flex flex-col items-center py-12">
          <div class="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin mb-4"></div>
          <span class="text-sm text-gray-400 animate-pulse">🤖 AI 正在构建世界观…</span>
        </div>
      ` : worldData ? html`
        <div class="space-y-3">
          <div class="grid grid-cols-2 gap-3">
            <div class="p-3 rounded-xl bg-bg-800 border border-line">
              <div class="text-[10px] text-gray-500 mb-1">时间线</div>
              <div class="text-xs text-gray-300">${worldData.timeline || '未定义'}</div>
            </div>
            <div class="p-3 rounded-xl bg-bg-800 border border-line">
              <div class="text-[10px] text-gray-500 mb-1">地理</div>
              <div class="text-xs text-gray-300">${worldData.geography || '未定义'}</div>
            </div>
          </div>

          ${worldData.keyRules?.length ? html`
            <div class="p-3 rounded-xl bg-bg-800/60 border border-line/50">
              <div class="text-[10px] text-gray-500 mb-2">世界规则</div>
              <div class="flex flex-wrap gap-1.5">
                ${worldData.keyRules.map((rule, i) => html`
                  <span key=${i} class="px-2 py-1 rounded-lg bg-amber-500/10 text-amber-400 text-[10px]">${rule}</span>
                `)}
              </div>
            </div>
          ` : null}

          ${worldData.backstoryEvents?.length ? html`
            <div>
              <div class="text-[10px] text-gray-500 mb-2">前史事件</div>
              <div class="space-y-2">
                ${worldData.backstoryEvents.map((evt, i) => html`
                  <div key=${i} class="p-2.5 rounded-lg bg-bg-900/50 border border-line/30">
                    <div class="flex items-center gap-2 mb-1">
                      <span class="text-[10px] text-gray-600">${evt.year || evt.period || `事件${i + 1}`}</span>
                    </div>
                    <p class="text-[11px] text-gray-400">${evt.description || evt.event || ''}</p>
                  </div>
                `)}
              </div>
            </div>
          ` : null}
        </div>
      ` : null}

      ${worldData && !loading ? html`
        <button
          class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20"
          onClick=${handleWorldConfirm}
        >
          ✓ 确认世界观，设计角色弧光 →
        </button>
      ` : null}

      <${LightReviewPanel}
        reviewResult=${lightReview}
        onDismiss=${() => setLightReview(null)}
      />
    </div>
  `;

  const [selectedCharTemplate, setSelectedCharTemplate] = useState('standing_portrait');

  const handleModelChange = useCallback((e) => {
    const modelId = e.target.value;
    saveApiConfig({ imageModel: modelId });
  }, []);

  const renderCharacterStep = () => {
    const apiConfig = getApiConfig();
    const currentProviderId = apiConfig.provider || 'runninghub';
    const providerInfo = getProviderInfo(currentProviderId);
    const currentModels = providerInfo?.models || [];
    const currentModelId = apiConfig.imageModel || providerInfo?.defaultModel || '';
    const selModel = currentModels.find(m => m.id === currentModelId);

    let modelSelectorHtml = null;
    if (currentModels.length > 0) {
      let modelOpts = [];
      if (currentProviderId === 'runninghub') {
        const groups = {};
        currentModels.forEach(m => {
          const g = m.group || '其他';
          if (!groups[g]) groups[g] = [];
          groups[g].push(m);
        });
        modelOpts = Object.entries(groups).flatMap(([g, ms]) =>
          ms.map(m => html`<option value=${m.id} selected=${currentModelId === m.id}>${m.name}</option>`)
        );
      } else {
        modelOpts = currentModels.map(m =>
          html`<option value=${m.id} selected=${currentModelId === m.id}>${m.name} — ${m.desc}</option>`
        );
      }
      modelSelectorHtml = html`
        <div class="flex items-center gap-3 p-3 rounded-xl bg-bg-900/60 border border-line/30">
          <span class="text-xs text-gray-400 whitespace-nowrap">🤖 生图模型</span>
          <select class="flex-1 px-3 py-2 rounded-lg bg-bg-700 border border-line text-xs text-gray-200 focus:border-accent/50 focus:outline-none transition cursor-pointer" onChange=${handleModelChange}>
            ${modelOpts}
          </select>
          ${selModel ? html`<span class="text-[11px] text-gray-500 whitespace-nowrap max-w-[200px] truncate" title=${selModel.desc}>${selModel.desc}</span>` : null}
        </div>
      `;
    }

    const templateSelectorHtml = html`
      <div class="flex items-center gap-2 flex-wrap">
        <span class="text-xs text-gray-400">📐 模板</span>
        ${IMAGE_TEMPLATES.character.map(t => html`
          <button
            class="px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition border cursor-pointer ${selectedCharTemplate === t.id ? 'bg-accent/20 border-accent/40 text-accent' : 'bg-bg-800 border-line/30 text-gray-400 hover:border-accent/30 hover:text-gray-200'}"
            title=${t.desc}
            onClick=${() => setSelectedCharTemplate(t.id)}
          >${t.name}</button>
        `)}
      </div>
    `;

    return html`
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-bold text-gray-100 mb-1">👤 人物弧光</h3>
        <p class="text-xs text-gray-500">每个角色的深度弧光、声音定义和关键道具</p>
      </div>

      ${modelSelectorHtml}

      ${templateSelectorHtml}

      ${loading ? html`
        <div class="flex flex-col items-center py-12">
          <div class="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin mb-4"></div>
          <span class="text-sm text-gray-400 animate-pulse">🤖 AI 正在设计角色弧光…</span>
        </div>
      ` : characterData?.characters?.length ? html`
        <div class="space-y-4">
          ${characterData.characters.map((char, i) => html`
            <div key=${i} class="p-4 rounded-xl bg-bg-800 border border-line">
              <div class="flex items-center gap-3 mb-3">
                <div class="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-lg overflow-hidden">
                  ${char._refImageUrl ? html`<img src=${char._refImageUrl} class="w-full h-full object-cover" />` : (char.role === 'protagonist' ? '⭐' : char.role === 'antagonist' ? '😈' : '🤝')}
                </div>
                <div class="flex-1">
                  <h4 class="text-sm font-bold text-gray-200">${char.name}</h4>
                  <span class="text-[10px] text-gray-500">${{ protagonist: '主角', antagonist: '对手', ally: '盟友', mentor: '导师', trickster: '捣蛋鬼' }[char.role] || char.role} · ${char.arc?.type || '?'}型弧光</span>
                </div>
                <button
                  class="px-3 py-1.5 rounded-lg text-[10px] bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white transition"
                  onClick=${() => handleGenerateCharRefImage(i)}
                  disabled=${char._refImageLoading}
                >
                  ${char._refImageLoading ? '⏳ 生成中…' : char._refImageUrl ? '🔄 重新生成' : '🎨 生成参考图'}
                </button>
              </div>

              ${char._refImageUrl ? html`
                <div class="mb-3 rounded-xl overflow-hidden border border-line/40 bg-bg-900/50">
                  <img src=${char._refImageUrl} class="w-full max-h-64 object-contain" alt=${char.name} />
                  <div class="px-2 py-1 text-[10px] text-gray-500 bg-bg-900/80">✓ ${char.name} 参考图已生成，将自动同步到资产库</div>
                </div>
              ` : null}

              ${char.appearance ? html`
                <div class="p-2 rounded-lg bg-bg-900/50 border border-line/30 mb-2">
                  <div class="text-[10px] text-gray-500 mb-0.5">👤 外貌（生图用）</div>
                  <div class="text-[11px] text-gray-400">${char.appearance}</div>
                  ${char.clothing ? html`<div class="text-[10px] text-gray-500 mt-0.5">👗 ${char.clothing}</div>` : null}
                </div>
              ` : null}

              <div class="grid grid-cols-2 gap-2 text-[11px] mb-3">
                <div>
                  <span class="text-gray-500">内在欲望:</span>
                  <span class="text-gray-300 ml-1">${char.arc?.innerDesire || '-'}</span>
                </div>
                <div>
                  <span class="text-gray-500">外在目标:</span>
                  <span class="text-gray-300 ml-1">${char.arc?.outerGoal || '-'}</span>
                </div>
                <div>
                  <span class="text-gray-500">致命缺陷:</span>
                  <span class="text-rose-400 ml-1">${char.arc?.fatalFlaw || '-'}</span>
                </div>
                <div>
                  <span class="text-gray-500">幽灵创伤:</span>
                  <span class="text-purple-400 ml-1">${char.arc?.ghostWound || '-'}</span>
                </div>
              </div>

              ${char.arc?.voice ? html`
                <div class="p-2 rounded-lg bg-bg-900/50 border border-line/30 mb-2">
                  <div class="text-[10px] text-gray-500 mb-1">声音定义</div>
                  <div class="text-[11px] text-gray-400">
                    ${char.arc.voice.speechPattern || '未定义'}
                    ${char.arc.voice.catchphrase ? html`<span class="text-amber-400 ml-2">口头禅: "${char.arc.voice.catchphrase}"</span>` : null}
                  </div>
                </div>
              ` : null}

              ${char.arc?.controlPoints?.length ? html`
                <div class="mt-2">
                  <svg viewBox="0 0 100 40" class="w-full h-8">
                    <polyline
                      points=${char.arc.controlPoints.map((p, j) =>
                        `${p.position},${40 - (p.emotionValue / 100) * 36}`
                      ).join(' ')}
                      fill="none"
                      stroke="var(--accent)"
                      stroke-width="2"
                    />
                    ${char.arc.controlPoints.map((p, j) => html`
                      <circle
                        key=${j}
                        cx=${p.position}
                        cy=${40 - (p.emotionValue / 100) * 36}
                        r="3"
                        fill="var(--accent)"
                      />
                    `)}
                  </svg>
                </div>
              ` : null}
            </div>
          `)}
        </div>
      ` : null}

      ${characterData && !loading ? html`
        <button
          class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20"
          onClick=${handleCharacterConfirm}
        >
          ✓ 确认角色，进入场景工坊 →
        </button>
      ` : null}

      <${LightReviewPanel}
        reviewResult=${lightReview}
        onDismiss=${() => setLightReview(null)}
      />
    </div>
  `;
  };

  const renderSceneStep = () => html`
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-bold text-gray-100 mb-1">🎬 场景工坊</h3>
        <p class="text-xs text-gray-500">大纲拆解为具体场景，每个场景包含动作、对白和情绪标注</p>
      </div>

      ${loading ? html`
        <div class="flex flex-col items-center py-12">
          <div class="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin mb-4"></div>
          <span class="text-sm text-gray-400 animate-pulse">🤖 AI 正在拆解场景…</span>
        </div>
      ` : sceneData?.scenes?.length ? html`
        <div class="space-y-3">
          ${sceneData.scenes.map((scene, i) => html`
            <div key=${i} class="p-4 rounded-xl bg-bg-800 border border-line">
              <div class="flex items-center justify-between mb-2">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 rounded bg-accent/10 text-accent text-[10px] font-bold">场${scene.order || i + 1}-${(i % 8) + 1}</span>
                  <span class="text-sm font-medium text-gray-200">${scene.title || '未命名'}</span>
                </div>
                <div class="flex items-center gap-1.5">
                  <span class="text-[10px] px-1.5 py-0.5 rounded ${scene.interiorExterior === '内' ? 'bg-blue-500/10 text-blue-400' : 'bg-emerald-500/10 text-emerald-400'}">${scene.interiorExterior || '?'}景</span>
                  <span class="text-[10px] text-gray-500">${scene.timeOfDay || '?'}</span>
                  <span class="text-[10px] text-gray-600">·</span>
                  <span class="text-[10px] text-gray-500">${scene.location || '?'}</span>
                </div>
              </div>

              <div class="bg-bg-900/60 rounded-lg p-3 mb-2 font-mono text-xs leading-relaxed">
                ${scene.action ? html`<div class="text-gray-400"><span class="text-gray-600">△</span> ${scene.action}</div>` : null}

                ${scene.dialogue?.length ? html`
                  <div class="mt-1.5 space-y-0.5">
                    ${scene.dialogue.map((d, j) => {
                      const isOS = d.direction?.includes('os') || d.direction?.includes('内心') || d.direction?.includes('独白');
                      const isVO = d.direction?.includes('VO') || d.direction?.includes('画外音') || d.direction?.includes('旁白');
                      return html`
                        <div key=${j} class=${isOS ? 'text-purple-400/70 italic' : isVO ? 'text-cyan-400/70 italic' : 'text-gray-300'}>
                          <span class=${isOS ? 'text-purple-500' : isVO ? 'text-cyan-500' : 'text-accent font-medium'}>${d.character}${isOS ? ' os' : isVO ? ' VO' : ''}：</span>
                          ${d.line}
                          ${d.direction && !isOS && !isVO ? html`<span class="text-gray-600 ml-1">（${d.direction}）</span>` : null}
                        </div>
                      `;
                    })}
                  </div>
                ` : null}

                ${scene.narration ? html`
                  <div class="mt-1.5 text-cyan-400/60 italic">
                    <span class="text-cyan-500">旁白 VO：</span>${scene.narration}
                  </div>
                ` : null}

                ${scene.transition && scene.transition !== 'hard_cut' ? html`
                  <div class="mt-1.5 text-[10px] text-amber-400/50">【${scene.transition}】</div>
                ` : null}
              </div>

              <div class="flex items-center gap-3 text-[10px] text-gray-500">
                <span class="px-1.5 py-0.5 rounded ${scene.emotionIntensity >= 8 ? 'bg-rose-500/10 text-rose-400' : scene.emotionIntensity >= 5 ? 'bg-amber-500/10 text-amber-400' : 'bg-blue-500/10 text-blue-400'}">情绪: ${scene.emotionTone || '?'} ${scene.emotionIntensity || '?'}/10</span>
                ${scene.soundCue ? html`<span>🔊 ${scene.soundCue}</span>` : null}
                ${scene.durationEstimate ? html`<span>⏱ ${scene.durationEstimate}s</span>` : null}
                ${scene.characters?.length ? html`<span>👤 ${scene.characters.join('、')}</span>` : null}
              </div>
            </div>
          `)}
        </div>
      ` : null}

      ${sceneData && !loading ? html`
        <button
          class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20"
          onClick=${handleSceneConfirm}
        >
          ✓ 确认场景，进入全面自审 →
        </button>
      ` : null}

      <${LightReviewPanel}
        reviewResult=${lightReview}
        onDismiss=${() => setLightReview(null)}
      />
    </div>
  `;

  const renderEpisodeWritingStep = () => html`
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-bold text-gray-100 mb-1">✍️ 逐集写作</h3>
        <p class="text-xs text-gray-500">将场景大纲扩展为完整的、可直接拍摄的剧本，每集包含完整对白和动作描写</p>
      </div>

      ${loading ? html`
        <div class="flex flex-col items-center py-12">
          <div class="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin mb-4"></div>
          <span class="text-sm text-gray-400 animate-pulse">🤖 ${loadingMsg || '逐集写作中…'}</span>
          ${episodeWritingProgress ? html`
            <div class="w-full max-w-sm mt-4">
              <div class="flex items-center justify-between text-[10px] text-gray-500 mb-1">
                <span>批次 ${episodeWritingProgress.currentBatch}/${episodeWritingProgress.totalBatches}</span>
                <span>第${episodeWritingProgress.startEpisode}-${episodeWritingProgress.endEpisode}集</span>
              </div>
              <div class="h-2 bg-bg-900 rounded-full overflow-hidden">
                <div class="h-full bg-gradient-to-r from-accent to-purple-600 rounded-full transition-all duration-500" style="width:${episodeWritingProgress.totalEpisodes > 0 ? Math.round((episodeWritingProgress.startEpisode - 1 + (episodeWritingProgress.endEpisode - episodeWritingProgress.startEpisode + 1)) / episodeWritingProgress.totalEpisodes * 100) : 0}%"></div>
              </div>
            </div>
          ` : null}
        </div>
      ` : episodeWritingData?.episodes?.length ? html`
        <div class="space-y-3">
          <div class="p-3 rounded-xl bg-accent/5 border border-accent/20">
            <div class="flex items-center gap-3 text-xs text-accent">
              <span>📊 共${episodeWritingData.totalEpisodes || episodeWritingData.episodes.length}集完整剧本</span>
              <span>·</span>
              <span>总字数约${episodeWritingData.episodes.reduce((sum, ep) => sum + (ep.wordCount || ep.script?.length || 0), 0).toLocaleString()}字</span>
            </div>
          </div>

          ${episodeWritingData.episodes.map((ep, i) => html`
            <details key=${i} class="group rounded-xl bg-bg-800 border border-line overflow-hidden">
              <summary class="p-4 cursor-pointer hover:bg-bg-700/50 transition">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-3">
                    <span class="px-2.5 py-1 rounded-lg bg-accent/10 text-accent text-xs font-bold">第${ep.episodeNumber || i + 1}集</span>
                    <span class="text-sm font-medium text-gray-200">${ep.title || '未命名'}</span>
                    ${ep.isPaywall ? html`<span class="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[9px]">付费卡点</span>` : null}
                  </div>
                  <div class="flex items-center gap-2 text-[10px] text-gray-500">
                    <span>${ep.wordCount || ep.script?.length || '?'}字</span>
                    <span>·</span>
                    <span>${ep.durationEstimate || '?'}</span>
                    <svg class="w-4 h-4 text-gray-600 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
                  </div>
                </div>
                <div class="flex items-center gap-3 mt-2 text-[10px]">
                  ${ep.hook ? html`<span class="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400">🪝 ${ep.hook.type}</span>` : null}
                  ${ep.cliffhanger ? html`<span class="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400">⏳ ${ep.cliffhanger.type}</span>` : null}
                  ${ep.emotionArc ? html`<span class="text-gray-500">情绪: ${ep.emotionArc.start}→${ep.emotionArc.peak}→${ep.emotionArc.end}</span>` : null}
                </div>
              </summary>
              <div class="px-4 pb-4">
                <div class="p-4 rounded-xl bg-bg-900 border border-line/50 max-h-96 overflow-y-auto">
                  <pre class="text-xs text-gray-300 leading-relaxed whitespace-pre-wrap font-sans">${ep.script || '（无剧本内容）'}</pre>
                </div>
                ${ep.characters?.length ? html`
                  <div class="flex flex-wrap gap-1.5 mt-2">
                    ${ep.characters.map((c, j) => html`
                      <span key=${j} class="px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-400 text-[10px]">${c}</span>
                    `)}
                  </div>
                ` : null}
              </div>
            </details>
          `)}
        </div>
      ` : html`
        <div class="p-6 rounded-xl bg-bg-800/50 border border-line/30 text-center">
          <div class="text-2xl mb-2">✍️</div>
          <p class="text-sm text-gray-400">点击下方按钮开始逐集写作</p>
          <p class="text-[10px] text-gray-600 mt-1">AI 将把场景大纲扩展为完整的、可直接拍摄的剧本</p>
        </div>
      `}

      ${!loading && !episodeWritingData?.episodes?.length ? html`
        <button
          class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20"
          onClick=${runEpisodeWriting}
        >
          ✍️ 开始逐集写作
        </button>
      ` : null}

      ${episodeWritingData?.episodes?.length && !loading ? html`
        <div class="space-y-3">
          <button
            class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20"
            onClick=${() => {
              setCompletedSteps(prev => new Set([...prev, 'episodeWriting']));
              setCurrentStep('storyboard');
              runStep('storyboard');
            }}
          >
            ✓ 确认剧本，进入分镜生图 →
          </button>
          <button
            class="w-full py-2 rounded-xl bg-bg-800 border border-line text-gray-400 text-xs hover:bg-bg-700 transition"
            onClick=${runEpisodeWriting}
          >
            🔄 重新生成全部剧本
          </button>
        </div>
      ` : null}

      <${LightReviewPanel}
        reviewResult=${lightReview}
        onDismiss=${() => setLightReview(null)}
      />
    </div>
  `;

  const renderStoryboardStep = () => {
    const charImages = storyboardData?.characterImages || [];
    const sceneImages = storyboardData?.sceneImages || [];
    const panels = storyboardData?.panels || [];
    const anchors = storyboardData?.characterAnchors || {};
    const hasData = charImages.length > 0 || sceneImages.length > 0 || panels.length > 0;

    const [genState, setGenState] = useState({});
    const [genImages, setGenImages] = useState({});

    const getApiInfo = () => {
      const config = getApiConfig();
      const pid = config.provider || 'runninghub';
      const pInfo = getProviderInfo(pid);
      const models = pInfo?.models || [];
      const modelId = config.imageModel || pInfo?.defaultModel || '';
      return { config, pid, pInfo, models, modelId };
    };

    const buildModelOptions = (models, pid) => {
      if (pid === 'runninghub') {
        const groups = {};
        models.forEach(m => { const g = m.group || '其他'; if (!groups[g]) groups[g] = []; groups[g].push(m); });
        return Object.entries(groups).map(([g, ms]) =>
          html`<optgroup label=${g}>${ms.map(m => html`<option key=${m.id} value=${m.id}>${m.name}</option>`)}</optgroup>`
        );
      }
      return models.map(m => html`<option key=${m.id} value=${m.id}>${m.name} — ${m.desc || ''}</option>`);
    };

    const handleGenImage = async (key, prompt, neg, size) => {
      const { config, modelId } = getApiInfo();
      setGenState(prev => ({ ...prev, [key]: 'generating' }));
      try {
        const { submitAndPoll, downloadImage } = await import('../api.js');
        const result = await submitAndPoll(prompt, {
          model: modelId,
          size: size || '1024x1536',
          neg: neg || '',
        });
        const imgUrl = result?.images?.[0]?.url || result?.images?.[0];
        if (imgUrl) {
          const dataUrl = await downloadImage(imgUrl);
          setGenImages(prev => ({ ...prev, [key]: dataUrl }));
          setGenState(prev => ({ ...prev, [key]: 'done' }));
        } else {
          setGenState(prev => ({ ...prev, [key]: 'error' }));
        }
      } catch (err) {
        showToast('生图失败: ' + err.message, false);
        setGenState(prev => ({ ...prev, [key]: 'error' }));
      }
    };

    const handleBatchGen = async (items, type) => {
      const { config, modelId } = getApiInfo();
      const { submitAndPoll, downloadImage } = await import('../api.js');
      for (let i = 0; i < items.length; i++) {
        const key = `${type}_${i}`;
        setGenState(prev => ({ ...prev, [key]: 'generating' }));
        try {
          const result = await submitAndPoll(items[i].prompt, {
            model: modelId,
            size: items[i].size || '1024x1536',
            neg: items[i].neg || '',
          });
          const imgUrl = result?.images?.[0]?.url || result?.images?.[0];
          if (imgUrl) {
            const dataUrl = await downloadImage(imgUrl);
            setGenImages(prev => ({ ...prev, [key]: dataUrl }));
          }
          setGenState(prev => ({ ...prev, [key]: 'done' }));
        } catch (err) {
          setGenState(prev => ({ ...prev, [key]: 'error' }));
        }
        if (i < items.length - 1) await new Promise(r => setTimeout(r, 800));
      }
      showToast(`✓ ${items.length}张${type}全部完成`, false);
    };

    const renderImageCard = (key, name, prompt, neg, size, tags) => {
      const state = genState[key];
      const img = genImages[key];
      const isGenerating = state === 'generating';

      return html`
        <div class="rounded-xl bg-bg-800 border border-line overflow-hidden">
          <div class="aspect-[3/4] relative bg-bg-900 flex items-center justify-center overflow-hidden">
            ${img ? html`
              <img src=${img} class="absolute inset-0 w-full h-full object-cover" />
            ` : isGenerating ? html`
              <div class="absolute inset-0 bg-black/50 flex items-center justify-center">
                <div class="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin"></div>
              </div>
            ` : html`
              <span class="text-gray-600 text-xs">点击下方按钮生成</span>
            `}
          </div>
          <div class="p-3 space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-medium text-gray-200 truncate">${name}</span>
              <span class="text-[9px] text-gray-500">${size || ''}</span>
            </div>
            ${tags ? html`<div class="flex flex-wrap gap-1">${tags}</div>` : null}
            <details class="group">
              <summary class="text-[10px] text-accent cursor-pointer hover:underline">✏️ 编辑 Prompt</summary>
              <textarea
                class="w-full mt-1 p-2 rounded-lg bg-bg-900 border border-line text-[10px] text-gray-300 font-mono leading-relaxed resize-y"
                rows="4"
                value=${prompt}
                onInput=${(e) => {
                  if (key.startsWith('char_')) {
                    const idx = parseInt(key.split('_')[1]);
                    if (storyboardData?.characterImages?.[idx]) {
                      storyboardData.characterImages[idx].prompt = e.target.value;
                    }
                  } else if (key.startsWith('scene_')) {
                    const idx = parseInt(key.split('_')[1]);
                    if (storyboardData?.sceneImages?.[idx]) {
                      storyboardData.sceneImages[idx].prompt = e.target.value;
                    }
                  } else if (key.startsWith('panel_')) {
                    const idx = parseInt(key.split('_')[1]);
                    if (storyboardData?.panels?.[idx]) {
                      storyboardData.panels[idx].prompt = e.target.value;
                    }
                  }
                }}
              >${prompt}</textarea>
            </details>
            <button
              class="w-full py-2 rounded-lg ${img ? 'bg-emerald-500/10 text-emerald-400' : 'bg-accent/10 text-accent'} text-xs hover:opacity-80 transition ${isGenerating ? 'opacity-50 pointer-events-none' : ''}"
              onClick=${() => {
                let currentPrompt = prompt;
                if (key.startsWith('char_')) {
                  const idx = parseInt(key.split('_')[1]);
                  currentPrompt = storyboardData?.characterImages?.[idx]?.prompt || prompt;
                } else if (key.startsWith('scene_')) {
                  const idx = parseInt(key.split('_')[1]);
                  currentPrompt = storyboardData?.sceneImages?.[idx]?.prompt || prompt;
                } else if (key.startsWith('panel_')) {
                  const idx = parseInt(key.split('_')[1]);
                  currentPrompt = storyboardData?.panels?.[idx]?.prompt || prompt;
                }
                handleGenImage(key, currentPrompt, neg, size);
              }}
            >
              ${isGenerating ? '⏳ 生成中…' : img ? '🔄 重新生成' : '🎨 生成图片'}
            </button>
          </div>
        </div>
      `;
    };

    const { pid, models, modelId } = getApiInfo();

    return html`
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-bold text-gray-100 mb-1">🖼️ 分镜生图</h3>
        <p class="text-xs text-gray-500">根据剧本自动生成角色图、场景图、分镜图的 Prompt，选择模型直接出图</p>
      </div>

      ${loading ? html`
        <div class="flex flex-col items-center py-12">
          <div class="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin mb-4"></div>
          <span class="text-sm text-gray-400 animate-pulse">🤖 ${loadingMsg || '分镜生成中…'}</span>
        </div>
      ` : hasData ? html`
        <div class="p-3 rounded-xl bg-accent/5 border border-accent/20">
          <div class="flex items-center gap-3 text-xs text-accent">
            <span>👤 ${charImages.length}角色图</span>
            <span>·</span>
            <span>🏙️ ${sceneImages.length}场景图</span>
            <span>·</span>
            <span>🎬 ${panels.length}分镜面板</span>
          </div>
        </div>

        <!-- 模型选择器 -->
        <div class="p-3 rounded-xl bg-bg-800 border border-line">
          <div class="flex items-center gap-3">
            <span class="text-xs text-gray-400 whitespace-nowrap">生图模型:</span>
            <select
              class="flex-1 bg-bg-900 border border-line rounded-lg px-2 py-1.5 text-xs text-gray-200"
              value=${modelId}
              onChange=${(e) => saveApiConfig({ imageModel: e.target.value })}
            >
              ${buildModelOptions(models, pid)}
            </select>
          </div>
        </div>

        ${Object.keys(anchors).length > 0 ? html`
          <details class="group rounded-xl bg-bg-800 border border-line overflow-hidden">
            <summary class="p-3 cursor-pointer hover:bg-bg-700/50 transition">
              <div class="flex items-center justify-between">
                <span class="text-xs font-medium text-gray-200">🎭 角色外观锚点（一致性保障）</span>
                <svg class="w-4 h-4 text-gray-600 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
              </div>
            </summary>
            <div class="px-3 pb-3 space-y-1.5">
              ${Object.entries(anchors).map(([name, desc]) => html`
                <div key=${name} class="p-2 rounded-lg bg-bg-900 border border-line/50">
                  <div class="text-xs font-medium text-purple-400">${name}</div>
                  <div class="text-[10px] text-gray-400 mt-0.5 font-mono">${desc}</div>
                </div>
              `)}
            </div>
          </details>
        ` : null}

        <!-- 角色图区 -->
        ${charImages.length > 0 ? html`
          <div>
            <div class="flex items-center justify-between mb-2">
              <h4 class="text-sm font-semibold text-gray-200">👤 角色参考图</h4>
              <button
                class="px-3 py-1 rounded-lg bg-accent/10 text-accent text-xs hover:bg-accent/20 transition"
                onClick=${() => handleBatchGen(charImages, '角色图')}
              >
                🎨 一键生成全部
              </button>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
              ${charImages.map((ci, i) => renderImageCard(
                `char_${i}`,
                ci.name,
                ci.prompt,
                ci.neg,
                ci.size,
                html`<span class="px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-400 text-[9px]">${ci.role || ''}</span>`
              ))}
            </div>
          </div>
        ` : null}

        <!-- 场景图区 -->
        ${sceneImages.length > 0 ? html`
          <div>
            <div class="flex items-center justify-between mb-2">
              <h4 class="text-sm font-semibold text-gray-200">🏙️ 场景参考图</h4>
              <button
                class="px-3 py-1 rounded-lg bg-accent/10 text-accent text-xs hover:bg-accent/20 transition"
                onClick=${() => handleBatchGen(sceneImages, '场景图')}
              >
                🎨 一键生成全部
              </button>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
              ${sceneImages.map((si, i) => renderImageCard(
                `scene_${i}`,
                si.name,
                si.prompt,
                si.neg,
                si.size,
                html`<span class="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[9px]">${si.episodeRange || ''}</span>`
              ))}
            </div>
          </div>
        ` : null}

        <!-- 分镜面板区 -->
        ${panels.length > 0 ? html`
          <div>
            <div class="flex items-center justify-between mb-2">
              <h4 class="text-sm font-semibold text-gray-200">🎬 分镜面板 (${panels.length})</h4>
              <button
                class="px-3 py-1 rounded-lg bg-accent/10 text-accent text-xs hover:bg-accent/20 transition"
                onClick=${() => handleBatchGen(panels, '分镜')}
              >
                🎨 一键生成全部
              </button>
            </div>
            <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-[600px] overflow-y-auto">
              ${panels.map((panel, i) => {
                const key = `panel_${i}`;
                const state = genState[key];
                const img = genImages[key];
                const isGenerating = state === 'generating';

                return html`
                  <div class="rounded-lg bg-bg-800 border border-line overflow-hidden">
                    <div class="aspect-[3/4] relative bg-bg-900 flex items-center justify-center overflow-hidden">
                      ${img ? html`
                        <img src=${img} class="absolute inset-0 w-full h-full object-cover" />
                      ` : isGenerating ? html`
                        <div class="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <div class="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin"></div>
                        </div>
                      ` : html`
                        <div class="text-center p-1">
                          <div class="text-[9px] text-accent font-bold">第${panel.episodeNumber || '?'}集</div>
                          <div class="text-[8px] text-gray-500 mt-0.5">${panel.shotType || ''}</div>
                        </div>
                      `}
                    </div>
                    <div class="p-1.5">
                      <div class="text-[8px] text-gray-400 truncate">${panel.description || ''}</div>
                      <div class="flex flex-wrap gap-0.5 mt-0.5">
                        ${(panel.characterTags || []).slice(0, 2).map((tag, j) => html`
                          <span key=${j} class="px-1 py-0 rounded bg-purple-500/10 text-purple-400 text-[7px]">${tag}</span>
                        `)}
                      </div>
                      <details class="group mt-0.5">
                        <summary class="text-[8px] text-accent cursor-pointer">✏️</summary>
                        <textarea
                          class="w-full mt-0.5 p-1 rounded bg-bg-900 border border-line text-[8px] text-gray-300 font-mono resize-y"
                          rows="3"
                          value=${panel.prompt}
                          onInput=${(e) => {
                            if (storyboardData?.panels?.[i]) {
                              storyboardData.panels[i].prompt = e.target.value;
                            }
                          }}
                        >${panel.prompt}</textarea>
                      </details>
                      <button
                        class="w-full mt-0.5 py-1 rounded text-[8px] ${img ? 'bg-emerald-500/10 text-emerald-400' : 'bg-accent/10 text-accent'} hover:opacity-80 transition ${isGenerating ? 'opacity-50 pointer-events-none' : ''}"
                        onClick=${() => {
                          const currentPrompt = storyboardData?.panels?.[i]?.prompt || panel.prompt;
                          handleGenImage(key, currentPrompt, panel.neg, '1344x768');
                        }}
                      >
                        ${isGenerating ? '⏳' : img ? '🔄' : '🎨'}
                      </button>
                    </div>
                  </div>
                `;
              })}
            </div>
          </div>
        ` : null}
      ` : html`
        <div class="p-6 rounded-xl bg-bg-800/50 border border-line/30 text-center">
          <div class="text-2xl mb-2">🖼️</div>
          <p class="text-sm text-gray-400">点击下方按钮生成全部图片 Prompt</p>
          <p class="text-[10px] text-gray-600 mt-1">AI 将根据剧本自动生成角色图、场景图、分镜图的英文 Prompt</p>
        </div>
      `}

      ${!loading && !hasData ? html`
        <button
          class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20"
          onClick=${() => runStep('storyboard')}
        >
          🖼️ 生成全部图片 Prompt
        </button>
      ` : null}

      ${hasData && !loading ? html`
        <div class="space-y-3">
          <button
            class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20"
            onClick=${() => {
              setCompletedSteps(prev => new Set([...prev, 'storyboard']));
              setCurrentStep('review');
              runStep('review', { episodeWriting: episodeWritingData });
            }}
          >
            ✓ 确认分镜，进入全面自审 →
          </button>
          <button
            class="w-full py-2 rounded-xl bg-bg-800 border border-line text-gray-400 text-xs hover:bg-bg-700 transition"
            onClick=${() => runStep('storyboard')}
          >
            🔄 重新生成
          </button>
        </div>
      ` : null}

      <${LightReviewPanel}
        reviewResult=${lightReview}
        onDismiss=${() => setLightReview(null)}
      />
    </div>
    `;
  };

  const renderReviewStep = () => html`
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-bold text-gray-100 mb-1">🏥 全面自审</h3>
        <p class="text-xs text-gray-500">剧本医生对剧本进行全面审查，找出结构性问题和逻辑漏洞</p>
      </div>

      ${loading ? html`
        <div class="flex flex-col items-center py-12">
          <div class="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin mb-4"></div>
          <span class="text-sm text-gray-400 animate-pulse">🤖 剧本医生正在审查…</span>
        </div>
      ` : reviewData ? html`
        <div class="space-y-4">
          <div class="p-4 rounded-xl bg-bg-800 border border-line text-center">
            <div class="text-3xl font-bold ${reviewData.overallScore >= 7 ? 'text-emerald-400' : reviewData.overallScore >= 5 ? 'text-amber-400' : 'text-rose-400'}">
              ${reviewData.overallScore?.toFixed(1) || '?'}
            </div>
            <div class="text-xs text-gray-500 mt-1">综合评分</div>
          </div>

          <div class="grid grid-cols-2 gap-2">
            ${(reviewData.dimensions || []).map((dim, i) => html`
              <div key=${i} class="p-2.5 rounded-lg bg-bg-800/60 border border-line/50">
                <div class="flex items-center justify-between mb-1">
                  <span class="text-[10px] text-gray-400">${dim.name}</span>
                  <span class="text-xs font-bold ${dim.score >= 7 ? 'text-emerald-400' : dim.score >= 5 ? 'text-amber-400' : 'text-rose-400'}">${dim.score}</span>
                </div>
                <div class="h-1.5 bg-bg-900 rounded-full overflow-hidden">
                  <div class="h-full rounded-full ${dim.score >= 7 ? 'bg-emerald-500' : dim.score >= 5 ? 'bg-amber-500' : 'bg-rose-500'}" style="width:${dim.score * 10}%"></div>
                </div>
                <p class="text-[10px] text-gray-500 mt-1">${dim.comment || ''}</p>
              </div>
            `)}
          </div>

          ${reviewData.criticalIssues?.length ? html`
            <div>
              <h4 class="text-xs font-semibold text-rose-400 mb-2">🔴 关键问题</h4>
              <div class="space-y-2">
                ${reviewData.criticalIssues.map((issue, i) => html`
                  <div key=${i} class="p-2.5 rounded-lg bg-rose-500/5 border border-rose-500/20">
                    <div class="text-[11px] text-rose-300">${issue.issue || issue.message || ''}</div>
                    ${issue.suggestion ? html`<div class="text-[10px] text-gray-500 mt-1">💡 ${issue.suggestion}</div>` : null}
                  </div>
                `)}
              </div>
            </div>
          ` : null}

          ${reviewData.highlights?.length ? html`
            <div>
              <h4 class="text-xs font-semibold text-emerald-400 mb-2">✨ 亮点</h4>
              <div class="space-y-1">
                ${reviewData.highlights.map((h, i) => html`
                  <div key=${i} class="text-[11px] text-emerald-300/80">· ${h}</div>
                `)}
              </div>
            </div>
          ` : null}

          ${reviewData.improvements?.length ? html`
            <div>
              <h4 class="text-xs font-semibold text-amber-400 mb-2">🔧 改进建议</h4>
              <div class="space-y-2">
                ${reviewData.improvements.map((imp, i) => html`
                  <div key=${i} class="p-2.5 rounded-lg bg-amber-500/5 border border-amber-500/20">
                    <div class="flex items-center gap-2 mb-1">
                      <span class="text-[9px] px-1.5 py-0.5 rounded ${imp.priority === 'high' ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-500/20 text-amber-400'}">${imp.priority || 'mid'}</span>
                      <span class="text-[11px] text-amber-300">${imp.target || ''}</span>
                    </div>
                    <div class="text-[10px] text-gray-400">当前: ${imp.current || ''}</div>
                    <div class="text-[10px] text-emerald-400/70">建议: ${imp.suggested || ''}</div>
                  </div>
                `)}
              </div>
            </div>
          ` : null}

          <div>
            <h4 class="text-xs font-semibold text-purple-400 mb-2">📋 红果质量检查清单</h4>
            <div class="space-y-1">
              ${HONGGUO_SCRIPT_STANDARD.qualityChecklist.map((item, i) => {
                const dimMatch = (reviewData.dimensions || []).find(d => {
                  const itemLower = item.toLowerCase();
                  const nameLower = d.name.toLowerCase();
                  return (itemLower.includes('钩子') && nameLower.includes('钩子')) ||
                         (itemLower.includes('卡点') && nameLower.includes('卡点')) ||
                         (itemLower.includes('台词') && nameLower.includes('对白')) ||
                         (itemLower.includes('节奏') && nameLower.includes('节奏')) ||
                         (itemLower.includes('爆点') && nameLower.includes('商业')) ||
                         (itemLower.includes('冲突') && nameLower.includes('结构')) ||
                         (itemLower.includes('动作') && nameLower.includes('对白'));
                });
                const score = dimMatch?.score;
                return html`
                  <div key=${i} class="flex items-center gap-2 text-[10px] py-1 px-2 rounded ${score >= 7 ? 'bg-emerald-500/5' : score >= 5 ? 'bg-amber-500/5' : score != null ? 'bg-rose-500/5' : 'bg-bg-800/30'}">
                    <span class=${score >= 7 ? 'text-emerald-400' : score >= 5 ? 'text-amber-400' : score != null ? 'text-rose-400' : 'text-gray-600'}>${score >= 7 ? '✓' : score >= 5 ? '△' : score != null ? '✗' : '○'}</span>
                    <span class="text-gray-400 flex-1">${item}</span>
                    ${score != null ? html`<span class="text-gray-500">${score}/10</span>` : null}
                  </div>
                `;
              })}
            </div>
          </div>
        </div>
      ` : null}

      ${reviewData && !loading ? html`
        <button
          class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20"
          onClick=${handleReviewConfirm}
        >
          ✓ 确认自审，进入通读体验 →
        </button>
      ` : null}
    </div>
  `;

  const renderReadThroughStep = () => html`
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-bold text-gray-100 mb-1">📖 通读体验</h3>
        <p class="text-xs text-gray-500">像观众一样体验你的剧本，感受节奏和情绪流动</p>
      </div>

      ${loading ? html`
        <div class="flex flex-col items-center py-12">
          <div class="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin mb-4"></div>
          <span class="text-sm text-gray-400 animate-pulse">🤖 AI 正在编排通读脚本…</span>
        </div>
      ` : readThroughData ? html`
        <div class="space-y-4">
          <div class="p-3 rounded-xl bg-accent/5 border border-accent/20">
            <div class="flex items-center gap-2 text-xs text-accent">
              <span>⏱️ 预估总时长: ${readThroughData.totalDuration || '未知'}</span>
            </div>
            ${readThroughData.pacingNotes ? html`
              <p class="text-[11px] text-gray-400 mt-1">${readThroughData.pacingNotes}</p>
            ` : null}
          </div>

          <div class="p-4 rounded-xl bg-bg-900 border border-line max-h-96 overflow-y-auto">
            <pre class="text-xs text-gray-300 leading-relaxed whitespace-pre-wrap font-sans">${readThroughData.readThroughScript || ''}</pre>
          </div>

          ${readThroughData.emotionalPeaks?.length ? html`
            <div>
              <h4 class="text-xs font-semibold text-gray-400 mb-2">情绪高峰</h4>
              <div class="flex flex-wrap gap-2">
                ${readThroughData.emotionalPeaks.map((peak, i) => html`
                  <span key=${i} class="px-2 py-1 rounded-lg bg-rose-500/10 text-rose-400 text-[10px]">
                    场景${peak.sceneIndex}: ${peak.note} (${peak.intensity}/10)
                  </span>
                `)}
              </div>
            </div>
          ` : null}
        </div>
      ` : null}

      ${readThroughData && !loading ? html`
        <button
          class="w-full py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20"
          onClick=${handleReadThroughConfirm}
        >
          ✓ 确认通读，生成剧本终本 →
        </button>
      ` : null}
    </div>
  `;

  const renderFinalStep = () => html`
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-bold text-gray-100 mb-1">📋 剧本终本</h3>
        <p class="text-xs text-gray-500">所有创作成果已整合为最终剧本文档</p>
      </div>

      ${loading ? html`
        <div class="flex flex-col items-center py-12">
          <div class="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin mb-4"></div>
          <span class="text-sm text-gray-400 animate-pulse">🤖 AI 正在整合终本…</span>
        </div>
      ` : finalData ? html`
        <div class="space-y-4">
          <div class="p-4 rounded-xl bg-bg-800 border border-accent/30">
            <h4 class="text-base font-bold text-accent mb-2">${finalData.title || '未命名'}</h4>
            <div class="grid grid-cols-3 gap-2 text-[11px] text-gray-400">
              <div>类型: ${finalData.metadata?.genre || '?'}</div>
              <div>结构: ${finalData.metadata?.structure || '?'}</div>
              <div>场景: ${finalData.metadata?.totalScenes || '?'}</div>
            </div>
          </div>

          ${finalData.summary ? html`
            <div class="p-3 rounded-xl bg-bg-800/60 border border-line/50">
              <div class="text-[10px] text-gray-500 mb-1">创作摘要</div>
              <p class="text-xs text-gray-300">${finalData.summary.logline || finalData.summary.concept || ''}</p>
              ${finalData.summary.theme ? html`<p class="text-[11px] text-purple-400 mt-1">主题: ${finalData.summary.theme}</p>` : null}
            </div>
          ` : null}

          <div class="p-4 rounded-xl bg-bg-900 border border-line max-h-96 overflow-y-auto">
            <pre class="text-xs text-gray-300 leading-relaxed whitespace-pre-wrap font-sans">${finalData.script || ''}</pre>
          </div>

          <div class="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-center">
            <div class="text-2xl mb-2">🎉</div>
            <h4 class="text-sm font-bold text-emerald-400">剧本终本完成！</h4>
            <p class="text-xs text-gray-400 mt-1">你可以回到资产库提取角色和场景，或进入分镜制作阶段</p>
          </div>

          <button
            class="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-semibold transition shadow-lg shadow-emerald-500/20 mt-3"
            onClick=${handleExportToProject}
          >
            📦 导出到项目（资产库+分镜可用）
          </button>
        </div>
      ` : null}
    </div>
  `;

  return html`
    <div class="max-w-4xl mx-auto">
      <div class="flex items-center justify-between mb-4">
        <div>
          <h2 class="text-xl font-bold gradient-text">V3.0 剧本工坊</h2>
          <p class="text-xs text-gray-500 mt-0.5">从概念到终本，10步专业编剧流程</p>
        </div>
        <div class="flex items-center gap-2">
          ${!llmStatus.isReady ? html`
            <span class="px-2 py-1 rounded-lg bg-amber-500/10 text-amber-400 text-[10px]">⚠ AI未配置</span>
          ` : html`
            <span class="px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 text-[10px]">${llmStatus.providerIcon} ${llmStatus.providerName}</span>
          `}
        </div>
      </div>

      <${V3WorkflowNav}
        currentStepKey=${currentStep}
        completedSteps=${completedSteps}
        onStepClick=${(key) => { if (completedSteps.has(key) || key === currentStep) setCurrentStep(key); }}
        genreType=${genreType}
      />

      <div class="mb-6">
        <${ProductionQualityPanel}
          project=${getCurrentProject()}
          refreshKey=${qualityRefreshKey}
          onFix=${handleQualityFix}
          onRepairAll=${handleQualityRepairAll}
          onRefresh=${() => setQualityRefreshKey(prev => prev + 1)}
        />
      </div>

      <div class="mb-6">
        <${ProductionControlPanel}
          project=${getCurrentProject()}
          queueStatus=${getPipelineStatus()}
          runState=${productionRun}
          refreshKey=${productionRefreshKey}
          onStart=${handleProductionStart}
          onRefresh=${() => {
            setProductionRefreshKey(prev => prev + 1);
            setQualityRefreshKey(prev => prev + 1);
          }}
          onRetryFailed=${() => {
            const count = getTaskQueue().retryAllFailed();
            showToast(count > 0 ? `已重试 ${count} 个失败任务` : '没有可重试的失败任务', count > 0);
            setProductionRefreshKey(prev => prev + 1);
          }}
          onOpenComic=${() => {
            import('../state.js').then(({ setView }) => {
              setView('comic');
              import('../render.js').then(({ renderAll }) => renderAll()).catch(() => {});
            }).catch(() => {});
          }}
          onOpenCompose=${() => {
            import('../state.js').then(({ setView }) => {
              setView('compose');
              import('../render.js').then(({ renderAll }) => renderAll()).catch(() => {});
            }).catch(() => {});
          }}
        />
      </div>

      <div class="mb-6" dangerouslySetInnerHTML=${{ __html: renderShortDramaAgentPanel(getCurrentProject()) }} />

      ${agentPipelineState?.stages ? html`
        <div class="mb-6">
          <${AgentPipelineProgressBar}
            progressState=${agentPipelineState}
            onStageClick=${(stage, idx) => { console.log(`[V3 AgentPipeline] Stage ${stage.key} (${stage.status}) clicked`); }}
            onRetry=${() => { const btn = document.getElementById('btnRunAgentFullPipeline'); if (btn) btn.click(); }}
            onCancel=${() => { if (typeof window !== 'undefined') window._agentPipelineState = null; setAgentPipelineState(null); }}
          />
        </div>
      ` : null}

      ${error ? html`
        <div class="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30">
          <div class="flex items-center justify-between">
            <span class="text-xs text-rose-400">✗ ${error}</span>
            <div class="flex items-center gap-2">
              <button class="text-rose-400/80 hover:text-rose-300 text-xs px-2 py-0.5 rounded bg-rose-500/10 hover:bg-rose-500/20 transition" onClick=${() => { setError(null); if (onRetry) onRetry(); }}>🔄 重试</button>
              <button class="text-rose-400/60 hover:text-rose-400 text-xs" onClick=${() => setError(null)}>✕</button>
            </div>
          </div>
        </div>
      ` : null}

      ${loading && loadingMsg ? html`
        <div class="mb-4 p-3 rounded-xl bg-accent/10 border border-accent/30">
          <div class="flex items-center gap-2">
            <div class="w-3 h-3 border-2 border-accent border-t-transparent rounded-full animate-spin"></div>
            <span class="text-xs text-accent animate-pulse">${loadingMsg}…</span>
          </div>
        </div>
      ` : null}

      <div class="rain-overlay">
        ${renderStepContent()}
      </div>

      <div class="mt-6">
        <${ProgressOverview} pipeline=${pipelineRef.current} />
      </div>
    </div>
  `;
}

export function renderWorkflowV3View() {
  const proj = getCurrentProject();
  const container = $('#mainContent');
  if (!container) return;
  if (!proj) {
    container.innerHTML = '<div class="text-center text-rose-400/50 py-12">🩸 请先选择项目</div>';
    return;
  }

  const mountPoint = document.createElement('div');
  mountPoint.id = 'v3WorkflowMount';
  container.innerHTML = '';
  container.appendChild(mountPoint);

  render(html`<${V3WorkflowApp} />`, mountPoint);
}
