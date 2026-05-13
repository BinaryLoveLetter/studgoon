import {
  getCurrentProject,
  getState,
  setWorkflowStep,
  setLoglineResult,
  setScriptResult,
  setExtractedAssets,
  setShotPrompts,
  setProjectConfig,
  getProjectConfig,
  addCharacter,
  updateCharacter,
  addAsset,
  addScript,
  addScene,
  addDialogue,
  addStoryboard,
  addPanel,
} from '../state.js';
import {
  generateLogline,
  generateScriptFromLogline,
  extractAssets,
  generateShotPrompts,
} from '../llm.js';
import { evaluateProductionQuality } from './ProductionQualityGate.js';

const HARD_FIX_ORDER = ['concept', 'characters', 'script', 'storyboard'];
const DEFAULT_FIX_ORDER = [...HARD_FIX_ORDER, 'assets', 'composition'];
const QUEUE_FIX_STAGES = ['assets', 'composition'];
const DEFAULT_LOOP_MAX_ITERATIONS = 6;

export const PRE_PRODUCTION_FIX_STAGES = [...HARD_FIX_ORDER];

function asText(value) {
  if (value && typeof value === 'object') {
    return String(value.logline || value.concept || value.desc || value.title || '').trim();
  }
  return String(value || '').trim();
}

function getConceptSeed(project) {
  return asText(project?.logline) || asText(project?.concept) || asText(project?.desc) || asText(project?.name);
}

function getLoglineParts(project) {
  const logline = project?.logline;
  if (logline && typeof logline === 'object') {
    return {
      concept: asText(logline.concept) || asText(project?.desc) || asText(project?.name),
      logline: asText(logline.logline) || asText(logline.concept) || asText(project?.desc) || asText(project?.name),
    };
  }
  const text = asText(logline) || asText(project?.desc) || asText(project?.name);
  return { concept: asText(project?.desc) || text, logline: text };
}

function buildFixConfig(project) {
  const saved = getProjectConfig() || {};
  const series = project?.seriesConfig || {};
  const characterCount = Number(saved.characterCount || series.characterCount || project?.characterCount || project?.characters?.length || 3);
  return {
    genre: saved.genre || series.genre || project?.genre || '悬疑',
    duration: saved.duration || series.duration || project?.duration || '60s',
    style: saved.style || series.style || project?.style || '暗黑电影感',
    mood: saved.mood || series.mood || project?.mood || '紧张压抑',
    visualStyle: saved.visualStyle || series.visualStyle || project?.visualStyle || '赛博朋克',
    characterCount: Math.max(2, characterCount || 3),
  };
}

function findMatchingCharacter(project, generated, usedIds) {
  const name = asText(generated?.name);
  if (name) {
    const byName = project.characters.find(ch => ch.name === name && !usedIds.has(ch.id));
    if (byName) return byName;
  }
  return project.characters.find(ch =>
    !usedIds.has(ch.id) && (!asText(ch.name) || !asText(ch.role) || !asText(ch.desc) || !asText(ch.appearance))
  );
}

function upsertGeneratedCharacters(generatedCharacters, config) {
  const project = getCurrentProject();
  if (!project || !Array.isArray(generatedCharacters)) return 0;

  const targetCount = Math.max(2, config.characterCount || 3);
  const usedIds = new Set();
  let changed = 0;

  for (const generated of generatedCharacters) {
    if (!generated) continue;
    const desc = [generated.appearance, generated.personality, generated.core_desire, generated.fatal_weakness]
      .filter(Boolean)
      .join('，');
    const prompt = generated.ai_prompt || generated.appearance || '';
    const tags = [generated.role, ...(generated.tags || [])].filter(Boolean);

    const existing = findMatchingCharacter(project, generated, usedIds);
    if (existing) {
      usedIds.add(existing.id);
      updateCharacter(existing.id, {
        name: generated.name || existing.name,
        role: generated.role || existing.role,
        desc: desc || existing.desc,
        appearance: generated.appearance || existing.appearance || desc,
        tags: tags.length ? tags : existing.tags,
      });
      if (prompt && (!existing.assets || existing.assets.length === 0)) {
        addAsset(existing.id, {
          type: 'image',
          title: `${generated.name || existing.name} 角色立绘`,
          prompt,
          neg: 'blurry, lowres, bad anatomy, extra fingers, watermark',
          size: '1024x1536',
          status: 'pending',
        });
      }
      changed++;
      continue;
    }

    if ((getCurrentProject()?.characters?.length || 0) >= targetCount) continue;
    const added = addCharacter({
      name: generated.name || '未命名角色',
      role: generated.role || '角色',
      desc,
      appearance: generated.appearance || desc,
      tags,
      avatarColor: 'from-gray-400 to-gray-600',
    });
    if (added) {
      usedIds.add(added.id);
      if (prompt) {
        addAsset(added.id, {
          type: 'image',
          title: `${added.name} 角色立绘`,
          prompt,
          neg: 'blurry, lowres, bad anatomy, extra fingers, watermark',
          size: '1024x1536',
          status: 'pending',
        });
      }
      changed++;
    }
  }

  return changed;
}

function resolveCharacterIds(project, sceneData) {
  const names = sceneData?.characters || sceneData?.characterNames || [];
  return names.map(name => {
    const text = typeof name === 'string' ? name : name?.name;
    const char = project.characters.find(ch => text && (text === ch.name || text.includes(ch.name) || ch.name.includes(text)));
    return char?.id || '';
  }).filter(Boolean);
}

function materializeScript(scriptData) {
  const project = getCurrentProject();
  if (!project || !scriptData?.scenes?.length) return 0;

  const shouldAppend = project.scripts.length > 0;
  const title = shouldAppend
    ? `${scriptData.title || '质量修复稿'} · 修复稿`
    : (scriptData.title || '质量修复稿');
  const script = addScript({ title });
  if (!script) return 0;

  let sceneCount = 0;
  for (const sceneData of scriptData.scenes || []) {
    const scene = addScene(script.id, {
      location: sceneData.location || '未指定场景',
      time: sceneData.time || '',
      description: sceneData.description || sceneData.action || '',
      characters: resolveCharacterIds(project, sceneData),
      notes: sceneData.notes || sceneData.hook_description || sceneData.cliffhanger || '',
    });
    if (!scene) continue;
    sceneCount++;
    for (const dialogue of sceneData.dialogues || sceneData.dialogue || []) {
      const characterName = dialogue.character || dialogue.name || '';
      const char = project.characters.find(ch => characterName && (characterName === ch.name || characterName.includes(ch.name)));
      addDialogue(script.id, scene.id, {
        characterId: char?.id || '',
        line: dialogue.line || dialogue.text || '',
        direction: dialogue.direction || '',
      });
    }
  }

  return sceneCount;
}

function deriveAssetsFromProject(project) {
  const characters = (project?.characters || []).map(ch => ({
    name: ch.name,
    role: ch.role,
    appearance: ch.appearance || ch.desc || '',
    personality: '',
    clothing_daily: ch.clothing?.daily || '',
    clothing_key: ch.clothing?.key || '',
    color_primary: ch.assets?.[0]?.placeholderColor || '#8B0000',
    ai_prompt: ch.assets?.[0]?.prompt || ch.bible?.aiPrompt || '',
    character_tag: `@character:${ch.name}`,
  }));

  const scenes = (project?.scripts || []).flatMap(script => (script.scenes || []).map(scene => ({
    name: scene.location || `场景${scene.order || ''}`,
    description: scene.description || '',
    lighting: '',
    mood: '',
    ai_prompt: scene.notes || '',
  })));

  return { characters, scenes, props: [] };
}

function resolveShotCharacters(project, shot) {
  const tags = shot.character_tags || [];
  let chars = tags.map(tag => {
    const text = asText(tag);
    return project.characters.find(ch => text && (text.includes(ch.name) || ch.name.includes(text.replace('@character:', ''))));
  }).filter(Boolean);

  if (chars.length === 0 && project.characters.length > 0) {
    chars = [project.characters[0]];
  }

  return chars;
}

function materializeStoryboard(shots) {
  const project = getCurrentProject();
  if (!project || !shots?.length) return 0;

  const storyboard = addStoryboard({ scriptId: project.scripts[0]?.id || '' });
  if (!storyboard) return 0;

  let panelCount = 0;
  for (const shot of shots) {
    const chars = resolveShotCharacters(project, shot);
    addPanel(storyboard.id, {
      description: shot.description_cn || shot.description || '',
      visualDescription: shot.description_cn || shot.description || '',
      cameraAngle: shot.camera_move || shot.cameraAngle || '',
      characterIds: chars.map(ch => ch.id),
      assetIds: chars.flatMap(ch => (ch.assets?.[0]?.id ? [ch.assets[0].id] : [])),
      prompt: shot.prompt_en || shot.prompt || '',
      neg: shot.neg || '',
      duration: parseFloat(shot.duration) || 3,
      transition: shot.transition || '',
      shotType: shot.shot_type || '',
      lighting: shot.lighting || '',
      emotion: shot.emotion || '',
      isEmotionPeak: shot.is_emotion_peak || false,
    });
    panelCount++;
  }

  return panelCount;
}

export function getProductionQualityFixStage(report, requestedStage, options = {}) {
  const fixableStages = options.fixableStages || DEFAULT_FIX_ORDER;

  if (requestedStage) {
    const requestedIndex = HARD_FIX_ORDER.indexOf(requestedStage);
    const prerequisiteLimit = requestedIndex >= 0 ? requestedIndex : HARD_FIX_ORDER.length;
    if (requestedIndex > 0) {
      const earlierBlock = report?.stages?.find(stage =>
        HARD_FIX_ORDER.includes(stage.key)
        && HARD_FIX_ORDER.indexOf(stage.key) < prerequisiteLimit
        && stage.status === 'block'
      );
      if (earlierBlock) return earlierBlock.key;
    } else if (prerequisiteLimit === HARD_FIX_ORDER.length) {
      const earlierBlock = report?.stages?.find(stage =>
        HARD_FIX_ORDER.includes(stage.key)
        && stage.status === 'block'
      );
      if (earlierBlock) return earlierBlock.key;
    }
    return requestedStage;
  }
  const block = report?.stages?.find(stage => fixableStages.includes(stage.key) && stage.status === 'block');
  if (block) return block.key;
  const warning = report?.stages?.find(stage => fixableStages.includes(stage.key) && stage.status === 'warn');
  if (warning) return warning.key;
  const recommended = report?.stages?.find(stage =>
    stage.key === report?.nextRecommendedStage && fixableStages.includes(stage.key)
  );
  return recommended?.key || fixableStages[0] || 'concept';
}

export function getProductionQualityLoopStatus(report, options = {}) {
  const stages = options.stages || HARD_FIX_ORDER;
  const fixWarnings = options.fixWarnings ?? true;

  if (!report?.stages?.length) {
    return {
      ready: false,
      nextStage: stages[0] || 'concept',
      nextStageReport: null,
      pendingStages: [stages[0] || 'concept'],
      blockingStages: [stages[0] || 'concept'],
      warningStages: [],
    };
  }

  const scopedStages = report.stages.filter(stage => stages.includes(stage.key));
  const blockingStages = scopedStages.filter(stage => stage.status === 'block');
  const warningStages = scopedStages.filter(stage => stage.status === 'warn');
  const pendingStageReports = [
    ...blockingStages,
    ...(fixWarnings ? warningStages : []),
  ];
  const nextStageReport = pendingStageReports[0] || null;

  return {
    ready: pendingStageReports.length === 0,
    nextStage: nextStageReport?.key || '',
    nextStageReport,
    pendingStages: pendingStageReports.map(stage => stage.key),
    blockingStages: blockingStages.map(stage => stage.key),
    warningStages: warningStages.map(stage => stage.key),
  };
}

function buildLoopMessage(result) {
  if (result.ready) {
    return result.history.length > 0
      ? `质量门循环完成，已自动修复 ${result.history.length} 轮`
      : '前置质量门已通过';
  }
  const next = result.status?.nextStageReport;
  return next
    ? `质量门循环达到上限，仍需人工处理：${next.label || next.key} - ${next.issues?.[0] || '需要复审'}`
    : '质量门循环达到上限，仍需人工复审';
}

export async function runProductionQualityLoop(options = {}) {
  const {
    maxIterations = DEFAULT_LOOP_MAX_ITERATIONS,
    stages = HARD_FIX_ORDER,
    fixWarnings = true,
    onProgress,
  } = options;

  if (!getCurrentProject()) throw new Error('请先选择项目');

  let report = evaluateProductionQuality(getCurrentProject());
  const history = [];

  for (let iteration = 1; iteration <= maxIterations; iteration++) {
    const status = getProductionQualityLoopStatus(report, { stages, fixWarnings });
    if (status.ready) {
      const result = {
        ready: true,
        stoppedReason: 'ready',
        iterations: history.length,
        history,
        report,
        status,
      };
      result.message = buildLoopMessage(result);
      onProgress?.({ status: 'ready', iteration, maxIterations, report, loop: result });
      return result;
    }

    const requestedStage = status.nextStage;
    const beforeStage = report.stages.find(stage => stage.key === requestedStage);
    onProgress?.({
      status: 'fixing',
      iteration,
      maxIterations,
      stage: requestedStage,
      report,
      pendingStages: status.pendingStages,
    });

    const fixResult = await runProductionQualityAutoFix(requestedStage);
    report = fixResult.reportAfter || evaluateProductionQuality(getCurrentProject());
    const afterStage = report.stages.find(stage => stage.key === fixResult.stage || stage.key === requestedStage);

    history.push({
      iteration,
      requestedStage,
      stage: fixResult.stage,
      beforeStatus: beforeStage?.status || '',
      afterStatus: afterStage?.status || '',
      beforeScore: beforeStage?.score ?? null,
      afterScore: afterStage?.score ?? null,
      message: fixResult.message || '',
    });

    onProgress?.({
      status: 'reviewing',
      iteration,
      maxIterations,
      stage: fixResult.stage,
      report,
      fixResult,
      history: [...history],
    });
  }

  const status = getProductionQualityLoopStatus(report, { stages, fixWarnings });
  const result = {
    ready: status.ready,
    stoppedReason: status.ready ? 'ready' : 'max_iterations',
    iterations: history.length,
    history,
    report,
    status,
  };
  result.message = buildLoopMessage(result);
  onProgress?.({ status: result.ready ? 'ready' : 'blocked', maxIterations, report, loop: result });
  return result;
}

export async function runProductionQualityAutoPilot(options = {}) {
  const loop = await runProductionQualityLoop(options);
  let report = loop.report;
  let queueResult = null;

  if (loop.ready && options.submitQueue !== false) {
    const nextQueueStage = report?.stages?.find(stage =>
      QUEUE_FIX_STAGES.includes(stage.key) && stage.status !== 'pass'
    );
    if (nextQueueStage) {
      options.onProgress?.({
        status: 'queueing',
        stage: nextQueueStage.key,
        report,
        loop,
      });
      queueResult = await runProductionQualityAutoFix(nextQueueStage.key);
      report = queueResult.reportAfter || report;
    }
  }

  return {
    ...loop,
    report,
    queueResult,
    queuedTasks: queueResult?.changed || 0,
    message: queueResult ? `${loop.message}；${queueResult.message}` : loop.message,
  };
}

export async function runProductionQualityAutoFix(requestedStage) {
  const project = getCurrentProject();
  if (!project) throw new Error('请先选择项目');

  const before = evaluateProductionQuality(project);
  const stage = getProductionQualityFixStage(before, requestedStage);
  const config = buildFixConfig(project);
  const conceptSeed = getConceptSeed(project);
  setProjectConfig({ ...config, concept: conceptSeed });

  if (stage === 'concept') {
    const result = await generateLogline(conceptSeed || project.name || '短剧故事', config);
    setLoglineResult(result);
    setWorkflowStep(0);
    return { stage, reportBefore: before, reportAfter: evaluateProductionQuality(getCurrentProject()), message: '已生成更明确的故事概念' };
  }

  const loglineParts = getLoglineParts(project);

  if (stage === 'characters') {
    const assets = await extractAssets(loglineParts.logline, loglineParts.concept, config);
    setExtractedAssets(assets);
    const changed = upsertGeneratedCharacters(assets.characters || [], config);
    setWorkflowStep(2);
    return { stage, changed, reportBefore: before, reportAfter: evaluateProductionQuality(getCurrentProject()), message: `已补齐角色设定 ${changed} 项` };
  }

  if (stage === 'script') {
    const script = await generateScriptFromLogline(loglineParts.logline, loglineParts.concept, config);
    const hadScripts = (getCurrentProject()?.scripts?.length || 0) > 0;
    const beforeScriptCount = getCurrentProject()?.scripts?.length || 0;
    setScriptResult(script);
    const afterScriptCount = getCurrentProject()?.scripts?.length || 0;
    let sceneCount;
    if (hadScripts || afterScriptCount === beforeScriptCount) {
      sceneCount = materializeScript(script);
    } else {
      sceneCount = getCurrentProject()?.scripts?.[0]?.scenes?.length || script.scenes?.length || 0;
    }
    setWorkflowStep(1);
    return { stage, changed: sceneCount, reportBefore: before, reportAfter: evaluateProductionQuality(getCurrentProject()), message: `已生成剧本场景 ${sceneCount} 个` };
  }

  if (stage === 'storyboard') {
    let assets = getState().extractedAssets;
    if (!assets?.characters?.length || !assets?.scenes?.length) {
      assets = deriveAssetsFromProject(project);
    }
    if (!assets.characters?.length || !assets.scenes?.length) {
      assets = await extractAssets(loglineParts.logline, loglineParts.concept, config);
      setExtractedAssets(assets);
    }
    const shots = await generateShotPrompts(assets, config.duration || '60s', config);
    const hadStoryboards = (getCurrentProject()?.storyboards?.length || 0) > 0;
    setShotPrompts(shots);
    const panelCount = hadStoryboards ? materializeStoryboard(shots) : shots.length;
    setWorkflowStep(3);
    return { stage, changed: panelCount, reportBefore: before, reportAfter: evaluateProductionQuality(getCurrentProject()), message: `已生成分镜 ${panelCount} 个` };
  }

  if (stage === 'assets' || stage === 'composition') {
    const { batchGenerateFromProject, batchGenerateFromStoryboard } = await import('../automation.js');
    const queuedAssets = batchGenerateFromProject();
    const queuedPanels = batchGenerateFromStoryboard();
    return {
      stage,
      changed: queuedAssets + queuedPanels,
      reportBefore: before,
      reportAfter: evaluateProductionQuality(getCurrentProject()),
      message: queuedAssets + queuedPanels > 0
        ? `已提交 ${queuedAssets + queuedPanels} 个素材任务`
        : '当前没有可提交的素材任务',
    };
  }

  throw new Error(`暂不支持修复阶段：${stage}`);
}
