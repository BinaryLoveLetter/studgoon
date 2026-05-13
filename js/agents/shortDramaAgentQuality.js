const STAGE_LABELS = {
  beatSheet: '导演节拍',
  script: '剧本结构',
  storyboard: '分镜可生成性',
  continuity: '角色与风格连续性',
};

const AI_SMELL_MARKERS = [
  '综上所述',
  '值得注意的是',
  '在这个故事中',
  '情感得到了升华',
  '命运的齿轮',
  '展开了一段',
  '复杂而深刻',
];

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function text(value) {
  return String(value ?? '').trim();
}

function compact(values) {
  return values.map(text).filter(Boolean);
}

function unique(values) {
  return [...new Set(compact(values))];
}

function nonSpaceLength(value) {
  return text(value).replace(/\s+/g, '').length;
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function stageStatus(score, blockingIssues = []) {
  if (blockingIssues.length) return 'block';
  if (score >= 75) return 'pass';
  return 'warn';
}

function makeStage(key, score, blockingIssues, warnings, recommendations, metrics = {}) {
  const status = stageStatus(score, blockingIssues);
  return {
    key,
    label: STAGE_LABELS[key] || key,
    score: clamp(Math.round(score)),
    status,
    blockingIssues,
    warnings,
    recommendations,
    metrics,
  };
}

function collectEpisodes(result = {}) {
  return asArray(result.script?.episodes);
}

function collectScenes(result = {}) {
  return collectEpisodes(result).flatMap(episode => asArray(episode.scenes).map(scene => ({
    ...scene,
    episodeId: episode.episodeId || episode.episodeNumber || '',
  })));
}

function collectPanels(result = {}) {
  return asArray(result.storyboard?.panels);
}

function collectCharacters(result = {}) {
  const beatCharacters = asArray(result.beatSheet?.characters);
  return beatCharacters.length ? beatCharacters : asArray(result.script?.characterList);
}

function characterNameSet(result = {}) {
  return new Set(collectCharacters(result).map(character => text(character.name)).filter(Boolean));
}

function sceneKey(scene = {}) {
  return text(scene.sceneId || scene.id);
}

function panelSceneKey(panel = {}) {
  return text(panel.sceneId || panel.sourceSceneId);
}

function panelCharacterNames(panel = {}) {
  return unique([
    ...asArray(panel.characterTags),
    ...asArray(panel.characterNames),
    ...asArray(panel.characterBindings).flatMap(binding => [binding.name, binding.charId]),
  ]);
}

function hasPanelCharacterBinding(panel = {}, knownNames = new Set()) {
  const explicit = panelCharacterNames(panel);
  if (explicit.length) return true;
  const haystack = JSON.stringify(panel);
  return [...knownNames].some(name => name && haystack.includes(name));
}

function detectAiSmell(result = {}) {
  const payload = JSON.stringify({
    beats: result.beatSheet?.beats,
    script: result.script?.episodes,
    storyboard: result.storyboard?.panels,
  });
  return AI_SMELL_MARKERS.filter(marker => payload.includes(marker));
}

function evaluateBeatSheet(result = {}) {
  const beats = asArray(result.beatSheet?.beats);
  const characters = collectCharacters(result);
  const style = result.beatSheet?.style || result.summary?.style || {};
  const blockingIssues = [];
  const warnings = [];
  const recommendations = [];

  const episodes = collectEpisodes(result);
  const panels = collectPanels(result);

  if (!beats.length) {
    warnings.push('缺少导演节拍数组，当前结果可能来自旧版 Agent 或裁剪后的输出。');
    if (!episodes.length && !panels.length) {
      blockingIssues.push('缺少导演节拍表，后续剧本没有稳定结构。');
    }
  }
  if (!characters.length) blockingIssues.push('缺少角色设定，无法稳定转入项目角色资产。');

  const describedBeats = beats.filter(beat => nonSpaceLength(beat.description) >= 8).length;
  const namedCharacters = characters.filter(character => text(character.name) && text(character.role)).length;
  const visualCharacters = characters.filter(character => text(character.appearance || character.traits || character.archetype)).length;
  const styleCount = compact([style.mood, style.palette, style.lighting]).length;

  if (beats.length && describedBeats < beats.length) warnings.push('部分节拍描述偏短，可能导致剧本水戏或重复。');
  if (characters.length && namedCharacters < characters.length) warnings.push('部分角色缺少姓名或功能定位。');
  if (characters.length && visualCharacters < characters.length) warnings.push('部分角色缺少外观/性格锚点，后续生图一致性会变弱。');
  if (styleCount < 2) warnings.push('视觉风格锚点不足，分镜 prompt 可能不统一。');

  if (beats.length < Math.min(3, Number(result.summary?.episodes || 3))) {
    recommendations.push('补齐每集至少一个强节拍，明确开场钩子、冲突升级和结尾反转。');
  }
  if (visualCharacters < characters.length) {
    recommendations.push('为主角补外观、服装、性格关键词，作为角色参考图 prompt 的基础。');
  }

  let score = 20;
  score += clamp(beats.length * 8, 0, 32);
  score += clamp(describedBeats * 6, 0, 18);
  score += clamp(namedCharacters * 10, 0, 20);
  score += clamp(visualCharacters * 5, 0, 15);
  score += styleCount * 5;
  score -= warnings.length * 4;

  return makeStage('beatSheet', score, blockingIssues, warnings, recommendations, {
    beats: beats.length,
    describedBeats,
    characters: characters.length,
    namedCharacters,
    visualCharacters,
    styleCount,
  });
}

function evaluateScript(result = {}) {
  const episodes = collectEpisodes(result);
  const scenes = collectScenes(result);
  const blockingIssues = [];
  const warnings = [];
  const recommendations = [];

  if (!episodes.length) blockingIssues.push('缺少分集剧本。');
  if (!scenes.length) blockingIssues.push('缺少可转入项目的场景。');

  const describedScenes = scenes.filter(scene => nonSpaceLength(scene.description || scene.summary || scene.atmosphere) >= 8).length;
  const dialogueScenes = scenes.filter(scene => asArray(scene.dialogues).some(dialogue => nonSpaceLength(dialogue.text || dialogue.line) > 0)).length;
  const hookScenes = scenes.filter(scene => /冲突|反转|秘密|误会|追查|对抗|发现|twist|secret|hook/i.test([
    scene.description,
    scene.summary,
    scene.notes,
    scene.atmosphere,
  ].map(text).join(' '))).length;

  if (scenes.length && describedScenes < scenes.length) warnings.push('部分场景缺少可拍摄动作描述。');
  if (scenes.length && dialogueScenes < Math.ceil(scenes.length * 0.6)) warnings.push('对白场景偏少，短剧节奏可能不够抓人。');
  if (!hookScenes) warnings.push('剧本缺少明显钩子/反转词，留存风险较高。');

  if (scenes.length < episodes.length) recommendations.push('补齐每集至少一个核心场景，并标明冲突点。');
  if (dialogueScenes < scenes.length) recommendations.push('为关键场景补口语化对白和动作方向。');
  if (!hookScenes) recommendations.push('在开场或结尾加入反转、误会、秘密揭露或强冲突。');

  let score = 15;
  score += clamp(episodes.length * 8, 0, 24);
  score += clamp(scenes.length * 6, 0, 30);
  score += clamp(describedScenes * 5, 0, 20);
  score += clamp(dialogueScenes * 5, 0, 18);
  score += clamp(hookScenes * 6, 0, 12);
  score -= warnings.length * 4;

  return makeStage('script', score, blockingIssues, warnings, recommendations, {
    episodes: episodes.length,
    scenes: scenes.length,
    describedScenes,
    dialogueScenes,
    hookScenes,
  });
}

function evaluateStoryboard(result = {}) {
  const panels = collectPanels(result);
  const scenes = collectScenes(result);
  const knownNames = characterNameSet(result);
  const sceneKeys = new Set(scenes.map(sceneKey).filter(Boolean));
  const blockingIssues = [];
  const warnings = [];
  const recommendations = [];

  if (!panels.length) blockingIssues.push('缺少分镜格，不能进入批量生图。');

  const promptPanels = panels.filter(panel => nonSpaceLength(panel.prompt || panel.visualDescription || panel.description) >= 10);
  const characterPanels = panels.filter(panel => hasPanelCharacterBinding(panel, knownNames));
  const cameraPanels = panels.filter(panel => text(panel.cameraAngle || panel.shotType || panel.cameraParams?.position || panel.cameraParams?.movement));
  const durationPanels = panels.filter(panel => Number(panel.duration) > 0 || asArray(panel.timelineSegments).some(segment => Number(segment.endTime) > 0));
  const sceneLinkedPanels = panels.filter(panel => {
    const key = panelSceneKey(panel);
    return !sceneKeys.size || (key && sceneKeys.has(key));
  });

  if (panels.length && promptPanels.length === 0) blockingIssues.push('所有分镜都缺少有效 prompt。');
  if (panels.length && promptPanels.length < panels.length) warnings.push('部分分镜缺少有效 prompt 或视觉描述。');
  if (panels.length && characterPanels.length < panels.length) warnings.push('部分分镜没有明确角色绑定。');
  if (panels.length && cameraPanels.length < Math.ceil(panels.length * 0.6)) warnings.push('镜头语言不足，画面可能像普通插图而不是短剧分镜。');
  if (panels.length && durationPanels.length < panels.length) warnings.push('部分分镜缺少时长，后续合成节奏会不稳定。');
  if (sceneKeys.size && sceneLinkedPanels.length < panels.length) warnings.push('部分分镜 sceneId 无法对应剧本场景，转入项目后需要复核。');

  if (promptPanels.length < panels.length) recommendations.push('重跑 StoryboardAgent 或补齐每个镜头的英文/中文生图 prompt。');
  if (characterPanels.length < panels.length) recommendations.push('给每个镜头补 characterBindings 或 characterTags，确保角色可映射。');
  if (cameraPanels.length < panels.length) recommendations.push('补景别、机位、运镜和构图关键词。');

  let score = 15;
  score += clamp(panels.length * 5, 0, 25);
  score += clamp(promptPanels.length * 8, 0, 28);
  score += clamp(characterPanels.length * 7, 0, 22);
  score += clamp(cameraPanels.length * 4, 0, 12);
  score += clamp(durationPanels.length * 3, 0, 9);
  score += sceneLinkedPanels.length === panels.length ? 8 : 0;
  score -= warnings.length * 4;

  return makeStage('storyboard', score, blockingIssues, warnings, recommendations, {
    panels: panels.length,
    promptPanels: promptPanels.length,
    characterPanels: characterPanels.length,
    cameraPanels: cameraPanels.length,
    durationPanels: durationPanels.length,
    sceneLinkedPanels: sceneLinkedPanels.length,
  });
}

function evaluateContinuity(result = {}) {
  const characters = collectCharacters(result);
  const names = characterNameSet(result);
  const scenes = collectScenes(result);
  const panels = collectPanels(result);
  const aiSmell = detectAiSmell(result);
  const blockingIssues = [];
  const warnings = [];
  const recommendations = [];

  const scriptCharacterNames = unique(scenes.flatMap(scene => [
    ...asArray(scene.characters),
    ...asArray(scene.dialogues).map(dialogue => dialogue.character),
  ]));
  const unknownScriptNames = scriptCharacterNames.filter(name => !names.has(name));
  const panelUnknownNames = unique(panels.flatMap(panel => panelCharacterNames(panel))).filter(name => !names.has(name));
  const style = result.beatSheet?.style || result.summary?.style || {};
  const hasStyle = compact([style.mood, style.palette, style.lighting]).length >= 2;

  if (characters.length && scriptCharacterNames.length && unknownScriptNames.length === scriptCharacterNames.length) {
    blockingIssues.push('剧本角色名无法匹配导演角色表。');
  }
  if (unknownScriptNames.length) warnings.push(`剧本中有 ${unknownScriptNames.length} 个角色名未匹配角色表。`);
  if (panelUnknownNames.length) warnings.push(`分镜中有 ${panelUnknownNames.length} 个角色绑定未匹配角色表。`);
  if (!hasStyle) warnings.push('风格锚点不足，角色图、场景图和分镜图可能不统一。');
  if (aiSmell.length) warnings.push(`检测到 ${aiSmell.length} 个常见 AI 味表达。`);

  if (unknownScriptNames.length || panelUnknownNames.length) recommendations.push('统一角色姓名，避免同一角色在剧本/分镜里出现不同叫法。');
  if (!hasStyle) recommendations.push('补充 mood、palette、lighting 三类视觉风格锚点。');
  if (aiSmell.length) recommendations.push('重写含 AI 味的场景描述，让对白更口语、更短、更有冲突。');

  let score = 85;
  score -= unknownScriptNames.length * 8;
  score -= panelUnknownNames.length * 8;
  score -= hasStyle ? 0 : 10;
  score -= aiSmell.length * 5;

  return makeStage('continuity', score, blockingIssues, warnings, recommendations, {
    characters: characters.length,
    scriptCharacterNames: scriptCharacterNames.length,
    unknownScriptNames,
    panelUnknownNames,
    aiSmell,
    hasStyle,
  });
}

function buildRerunPlan(stageReports) {
  const items = stageReports
    .filter(stage => stage.status !== 'pass')
    .map(stage => {
      const primaryIssue = stage.blockingIssues[0] || stage.warnings[0] || '质量未达标';
      const actionMap = {
        beatSheet: '重跑 DirectorAgent，要求补强角色、节拍和视觉风格锚点。',
        script: '重跑 WriterAgent，要求按节拍补齐场景、对白、钩子和结尾留存。',
        storyboard: '重跑 StoryboardAgent，要求每个场景至少一个可生图镜头，并补角色绑定、时长和镜头语言。',
        continuity: '先统一角色名和风格锚点，再选择性重跑受影响阶段。',
      };
      return {
        stage: stage.key,
        label: stage.label,
        priority: stage.status === 'block' ? 'high' : 'medium',
        reason: primaryIssue,
        action: actionMap[stage.key] || '复核并重跑该阶段。',
      };
    });

  return {
    required: items.some(item => item.priority === 'high'),
    items,
    summary: items.length
      ? `建议处理 ${items.length} 个阶段：${items.map(item => item.label).join('、')}`
      : 'Agent 产物可进入项目转入与批量生图。',
  };
}

export function evaluateShortDramaAgentQuality(result = {}) {
  const stageReports = [
    evaluateBeatSheet(result),
    evaluateScript(result),
    evaluateStoryboard(result),
    evaluateContinuity(result),
  ];
  const score = Math.round(stageReports.reduce((sum, stage) => sum + stage.score, 0) / stageReports.length);
  const blockingIssues = stageReports.flatMap(stage => stage.blockingIssues.map(issue => ({ stage: stage.key, label: stage.label, issue })));
  const warnings = stageReports.flatMap(stage => stage.warnings.map(issue => ({ stage: stage.key, label: stage.label, issue })));
  const recommendations = stageReports.flatMap(stage => stage.recommendations.map(fix => ({ stage: stage.key, label: stage.label, fix })));
  const status = blockingIssues.length ? 'block' : (score >= 75 && warnings.length <= 2 ? 'pass' : 'warn');
  const rerunPlan = buildRerunPlan(stageReports);

  return {
    timestamp: Date.now(),
    status,
    score,
    readyForImport: status !== 'block',
    importGate: {
      allowed: status !== 'block',
      label: status === 'pass' ? '可直接转入' : status === 'warn' ? '可转入但需复核' : '先重跑再转入',
      message: status === 'block'
        ? (blockingIssues[0]?.issue || 'Agent 产物存在阻断项。')
        : status === 'warn'
          ? 'Agent 产物可转入项目，但建议按重跑计划先复核风险阶段。'
          : 'Agent 产物已达到转入项目标准。',
    },
    stageReports,
    blockingIssues,
    warnings,
    recommendations,
    rerunPlan,
    summary: rerunPlan.summary,
  };
}

export function summarizeShortDramaAgentQuality(report = {}) {
  return {
    status: report.status || 'warn',
    score: Number(report.score || 0),
    readyForImport: report.readyForImport !== false,
    blockingCount: report.blockingIssues?.length || 0,
    warningCount: report.warnings?.length || 0,
    rerunCount: report.rerunPlan?.items?.length || 0,
    summary: report.summary || '',
  };
}
