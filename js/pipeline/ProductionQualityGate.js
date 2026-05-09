const STAGE_ORDER = ['concept', 'characters', 'script', 'storyboard', 'assets', 'composition'];

const STAGE_CONFIG = {
  concept: {
    label: 'Concept',
    threshold: 65,
  },
  characters: {
    label: 'Characters',
    threshold: 60,
  },
  script: {
    label: 'Script',
    threshold: 65,
  },
  storyboard: {
    label: 'Storyboard',
    threshold: 70,
  },
  assets: {
    label: 'Assets',
    threshold: 60,
  },
  composition: {
    label: 'Composition',
    threshold: 70,
  },
};

const GENERIC_CONCEPT_MARKERS = [
  '故事', '短剧', '爱情', '都市', '悬疑', '复仇', '霸总', '重生', '误会',
  'secret', 'story', 'drama', 'romance', 'suspense',
];

const CONFLICT_MARKERS = [
  '冲突', '反转', '秘密', '发现', '误会', '追查', '对抗', '被迫', '失控',
  'reveal', 'twist', 'conflict', 'secret', 'hidden',
];

function toText(value) {
  if (value && typeof value === 'object') {
    return String(value.logline || value.concept || value.desc || value.title || '').trim();
  }
  return String(value ?? '').trim();
}

function nonSpaceLength(text) {
  return toText(text).replace(/\s+/g, '').length;
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function scoreToStatus(score, threshold, hasBlockingIssue) {
  if (hasBlockingIssue) return 'block';
  if (score >= threshold) return 'pass';
  if (score >= Math.max(40, threshold - 20)) return 'warn';
  return 'block';
}

function summarizeIssues(issues) {
  if (!issues.length) return '';
  const first = issues[0];
  const second = issues[1];
  return second ? `${first}; ${second}` : first;
}

function hasAnyText(list, field) {
  return list.some(item => nonSpaceLength(item?.[field]) > 0);
}

function collectCharacters(project) {
  return Array.isArray(project?.characters) ? project.characters : [];
}

function collectScripts(project) {
  return Array.isArray(project?.scripts) ? project.scripts : [];
}

function collectStoryboards(project) {
  return Array.isArray(project?.storyboards) ? project.storyboards : [];
}

function collectPanels(project) {
  return collectStoryboards(project).flatMap(sb => Array.isArray(sb?.panels) ? sb.panels : []);
}

function collectAssets(project) {
  const chars = collectCharacters(project);
  return chars.flatMap(ch => Array.isArray(ch?.assets) ? ch.assets : []);
}

function findPanelMedia(panel, project) {
  if (!panel) return null;
  if (panel.imageUrl) return panel.imageUrl;
  for (const assetId of panel.assetIds || []) {
    for (const char of collectCharacters(project)) {
      const asset = (char.assets || []).find(a => a.id === assetId && a.imageUrl);
      if (asset?.imageUrl) return asset.imageUrl;
    }
  }
  return null;
}

function evaluateConcept(project) {
  const concept = toText(project?.concept || project?.logline || project?.desc || '');
  const issues = [];
  const fixes = [];

  if (!concept) {
    return {
      key: 'concept',
      label: STAGE_CONFIG.concept.label,
      score: 0,
      status: 'block',
      issues: ['缺少可执行的故事概念'],
      fixes: ['先补充一句明确的故事概念或 logline'],
      metrics: { length: 0 },
    };
  }

  const length = nonSpaceLength(concept);
  let score = clamp(length * 2, 10, 70);

  if (length >= 24) score += 10;
  if (length >= 48) score += 8;
  if (/[，,、]/.test(concept)) score += 6;
  if (CONFLICT_MARKERS.some(marker => concept.includes(marker))) score += 10;
  if (GENERIC_CONCEPT_MARKERS.some(marker => concept.includes(marker)) && length < 24) {
    issues.push('概念过泛，缺少具体冲突或独特卖点');
    score -= 10;
  }
  if (!/[冲突反转秘密发现误会对抗]/.test(concept) && length < 30) {
    issues.push('概念缺少明显的冲突或转折');
    score -= 5;
  }

  score = clamp(score);
  const status = scoreToStatus(score, STAGE_CONFIG.concept.threshold, issues.length > 0 && score < 45);

  if (score < STAGE_CONFIG.concept.threshold) {
    fixes.push('补充角色目标、冲突对象和结果代价');
  }
  if (!/[人物角色冲突反转]/.test(concept) && length < 40) {
    fixes.push('把概念写成“谁 + 想要什么 + 被什么阻碍”');
  }

  return {
    key: 'concept',
    label: STAGE_CONFIG.concept.label,
    score,
    status,
    issues,
    fixes,
    metrics: { length },
  };
}

function evaluateCharacters(project) {
  const characters = collectCharacters(project);
  const issues = [];
  const fixes = [];

  if (characters.length === 0) {
    return {
      key: 'characters',
      label: STAGE_CONFIG.characters.label,
      score: 0,
      status: 'block',
      issues: ['缺少角色列表'],
      fixes: ['先生成或补齐核心角色，再推进后续流水线'],
      metrics: { total: 0 },
    };
  }

  const completeCount = characters.filter(ch => toText(ch?.name) && toText(ch?.role) && toText(ch?.desc)).length;
  const refCount = characters.filter(ch => (ch?.referenceImages || []).length > 0).length;
  const bibleCount = characters.filter(ch => ch?.bible || toText(ch?.appearance)).length;

  let score = clamp(completeCount * 25 + refCount * 8 + bibleCount * 10, 15, 100);

  if (characters.length < 2) {
    issues.push('角色数量过少，难以形成可拍摄的关系冲突');
    score -= 15;
  }

  if (completeCount < characters.length) {
    issues.push('部分角色缺少 name / role / desc');
    score -= 10;
  }

  if (refCount === 0) {
    fixes.push('给核心角色补充参考图，降低后续生图漂移');
  }

  if (bibleCount === 0) {
    issues.push('角色缺少外观约束或角色圣经');
    score -= 8;
  }

  score = clamp(score);
  const status = scoreToStatus(score, STAGE_CONFIG.characters.threshold, characters.length < 2);

  if (score < STAGE_CONFIG.characters.threshold) {
    fixes.push('补齐角色圣经、外观锚点和参考图');
  }

  return {
    key: 'characters',
    label: STAGE_CONFIG.characters.label,
    score,
    status,
    issues,
    fixes,
    metrics: { total: characters.length, completeCount, refCount, bibleCount },
  };
}

function evaluateScript(project) {
  const scripts = collectScripts(project);
  const issues = [];
  const fixes = [];

  if (scripts.length === 0) {
    return {
      key: 'script',
      label: STAGE_CONFIG.script.label,
      score: 0,
      status: 'block',
      issues: ['缺少剧本'],
      fixes: ['先生成剧本，再进入分镜与素材阶段'],
      metrics: { total: 0 },
    };
  }

  const scenes = scripts.flatMap(script => Array.isArray(script?.scenes) ? script.scenes : []);
  const sceneCount = scenes.length;
  const dialogueCount = scenes.reduce((sum, scene) => sum + (Array.isArray(scene?.dialogues) ? scene.dialogues.length : 0), 0);
  const describedCount = scenes.filter(scene => nonSpaceLength(scene?.description) > 0).length;
  const hookCount = scenes.filter(scene => /反转|冲突|悬念|误会|秘密|hook|twist/i.test(toText(scene?.description) + ' ' + toText(scene?.notes))).length;

  let score = 20;
  score += clamp(sceneCount * 8, 0, 40);
  score += clamp(dialogueCount * 4, 0, 20);
  score += clamp(describedCount * 4, 0, 16);
  score += clamp(hookCount * 6, 0, 12);

  if (sceneCount < 2) {
    issues.push('剧本场景太少');
    score -= 25;
  } else if (sceneCount < 3) {
    issues.push('剧本场景偏少，不利于形成完整短剧节奏');
    score -= 10;
  }

  if (dialogueCount === 0) {
    issues.push('剧本缺少对白');
    score -= 12;
  }

  if (describedCount < sceneCount) {
    fixes.push('补齐每场景的动作和场景说明');
  }

  if (hookCount === 0) {
    fixes.push('在开场或收尾加入钩子、冲突或反转');
  }

  score = clamp(score);
  const status = scoreToStatus(score, STAGE_CONFIG.script.threshold, sceneCount < 2 || dialogueCount === 0);

  if (score < STAGE_CONFIG.script.threshold) {
    fixes.push('把剧本压成可拍摄的 3 到 8 个关键场景');
  }

  return {
    key: 'script',
    label: STAGE_CONFIG.script.label,
    score,
    status,
    issues,
    fixes,
    metrics: { scripts: scripts.length, sceneCount, dialogueCount, describedCount, hookCount },
  };
}

function evaluateStoryboard(project) {
  const boards = collectStoryboards(project);
  const panels = collectPanels(project);
  const issues = [];
  const fixes = [];

  if (boards.length === 0) {
    return {
      key: 'storyboard',
      label: STAGE_CONFIG.storyboard.label,
      score: 0,
      status: 'block',
      issues: ['缺少分镜板'],
      fixes: ['先把剧本拆成分镜板，再进入自动生图'],
      metrics: { boards: 0, panels: 0 },
    };
  }

  if (panels.length === 0) {
    return {
      key: 'storyboard',
      label: STAGE_CONFIG.storyboard.label,
      score: 10,
      status: 'block',
      issues: ['分镜板中没有镜头'],
      fixes: ['至少生成几个可执行分镜镜头'],
      metrics: { boards: boards.length, panels: 0 },
    };
  }

  const promptCount = panels.filter(p => nonSpaceLength(p?.prompt || p?.visualDescription) > 0).length;
  const assetLinkedCount = panels.filter(p => (p?.assetIds || []).length > 0).length;
  const characterLinkedCount = panels.filter(p =>
    (p?.assetIds || []).length > 0
    || (p?.characterIds || []).length > 0
    || (p?.characterBindings || []).length > 0
  ).length;
  const cameraCount = panels.filter(p => toText(p?.cameraAngle || p?.shotType)).length;
  const durationCount = panels.filter(p => Number(p?.duration || 0) > 0).length;
  const mediaReadyCount = panels.filter(panel => findPanelMedia(panel, project)).length;

  let score = 15;
  score += clamp(panels.length * 5, 0, 30);
  score += clamp(promptCount * 8, 0, 24);
  score += clamp(characterLinkedCount * 6, 0, 18);
  score += clamp(cameraCount * 4, 0, 12);
  score += clamp(durationCount * 3, 0, 9);
  score += clamp(mediaReadyCount * 2, 0, 12);

  if (promptCount < panels.length) {
    issues.push('部分分镜缺少 prompt 或可视化描述');
    score -= 8;
  }

  if (characterLinkedCount === 0) {
    issues.push('分镜没有绑定角色或资产');
    score -= 10;
  }

  if (cameraCount === 0) {
    fixes.push('给分镜补充镜头语言，方便视频化和绘制');
  }

  if (durationCount === 0) {
    fixes.push('给分镜补充时长，便于后续剪辑合成');
  }

  score = clamp(score);
  const status = scoreToStatus(score, STAGE_CONFIG.storyboard.threshold, characterLinkedCount === 0);

  if (score < STAGE_CONFIG.storyboard.threshold) {
    fixes.push('把分镜收敛成可画、可拍、可合成的镜头列表');
  }

  return {
    key: 'storyboard',
    label: STAGE_CONFIG.storyboard.label,
    score,
    status,
    issues,
    fixes,
    metrics: { boards: boards.length, panels: panels.length, promptCount, assetLinkedCount, characterLinkedCount, cameraCount, durationCount, mediaReadyCount },
  };
}

function evaluateAssets(project) {
  const assets = collectAssets(project);
  const issues = [];
  const fixes = [];

  if (assets.length === 0) {
    return {
      key: 'assets',
      label: STAGE_CONFIG.assets.label,
      score: 35,
      status: 'warn',
      issues: ['尚未生成角色资产'],
      fixes: ['可继续自动生成角色立绘、场景图和关键镜头图'],
      metrics: { total: 0 },
    };
  }

  const promptCount = assets.filter(a => nonSpaceLength(a?.prompt) > 0).length;
  const completedCount = assets.filter(a => a?.status === 'completed' && toText(a?.imageUrl)).length;
  const modelCount = assets.filter(a => toText(a?.model)).length;
  const referenceCount = assets.filter(a => toText(a?.referenceImageUrl) || (Array.isArray(a?.referenceImages) && a.referenceImages.length > 0)).length;

  let score = 20;
  score += clamp(promptCount * 15, 0, 30);
  score += clamp(completedCount * 15, 0, 25);
  score += clamp(modelCount * 10, 0, 15);
  score += clamp(referenceCount * 8, 0, 12);

  if (promptCount < assets.length) {
    issues.push('部分资产缺少生成 prompt');
    score -= 10;
  }

  if (completedCount === 0) {
    issues.push('资产尚未形成可用图像结果');
    score -= 8;
  }

  if (referenceCount === 0) {
    fixes.push('给关键资产补充参考图，提升角色一致性');
  }

  if (modelCount === 0) {
    fixes.push('为资产选择明确的图像模型或默认模型');
  }

  score = clamp(score);
  const status = scoreToStatus(score, STAGE_CONFIG.assets.threshold, completedCount === 0 && assets.length > 0);

  if (score < STAGE_CONFIG.assets.threshold) {
    fixes.push('补齐资产提示词、模型和参考图后再批量跑图');
  }

  return {
    key: 'assets',
    label: STAGE_CONFIG.assets.label,
    score,
    status,
    issues,
    fixes,
    metrics: { total: assets.length, promptCount, completedCount, modelCount, referenceCount },
  };
}

function evaluateComposition(project) {
  const panels = collectPanels(project);
  const issues = [];
  const fixes = [];

  if (panels.length === 0) {
    return {
      key: 'composition',
      label: STAGE_CONFIG.composition.label,
      score: 0,
      status: 'block',
      issues: ['缺少可合成镜头'],
      fixes: ['先把故事和分镜产出完整，再进行视频合成'],
      metrics: { panels: 0, renderedPanels: 0 },
    };
  }

  const renderedPanels = panels.filter(panel => findPanelMedia(panel, project));
  const subtitlePanels = panels.filter(panel => nonSpaceLength(panel?.description || panel?.dialogue || '') > 0);
  const durationPanels = panels.filter(panel => Number(panel?.duration || 0) > 0);

  let score = 15;
  score += clamp(renderedPanels.length * 12, 0, 36);
  score += clamp(subtitlePanels.length * 6, 0, 18);
  score += clamp(durationPanels.length * 4, 0, 12);
  score += clamp((renderedPanels.length / panels.length) * 30, 0, 30);

  if (renderedPanels.length === 0) {
    issues.push('没有可用于合成的镜头画面');
    score -= 20;
  }

  if (subtitlePanels.length < panels.length) {
    fixes.push('补齐字幕文本，避免合成后没有叙事承载');
  }

  if (durationPanels.length < panels.length) {
    fixes.push('为所有镜头指定时长，便于自动拼接');
  }

  score = clamp(score);
  const status = scoreToStatus(score, STAGE_CONFIG.composition.threshold, renderedPanels.length === 0);

  if (score < STAGE_CONFIG.composition.threshold) {
    fixes.push('先确保每个镜头都有可用画面，再进入合成');
  }

  return {
    key: 'composition',
    label: STAGE_CONFIG.composition.label,
    score,
    status,
    issues,
    fixes,
    metrics: { panels: panels.length, renderedPanels: renderedPanels.length, subtitlePanels: subtitlePanels.length, durationPanels: durationPanels.length },
  };
}

export function evaluateProductionQuality(project, options = {}) {
  const stages = [
    evaluateConcept(project),
    evaluateCharacters(project),
    evaluateScript(project),
    evaluateStoryboard(project),
    evaluateAssets(project),
    evaluateComposition(project),
  ];

  const overallScore = Math.round(stages.reduce((sum, stage) => sum + stage.score, 0) / stages.length);
  const blockingIssues = stages.flatMap(stage => stage.status === 'block' ? stage.issues.map(issue => ({ stage: stage.key, issue })) : []);
  const warnings = stages.flatMap(stage => stage.status === 'warn' ? stage.issues.map(issue => ({ stage: stage.key, issue })) : []);
  const recommendations = stages.flatMap(stage => stage.fixes.map(fix => ({ stage: stage.key, fix })));
  const ready = blockingIssues.length === 0 && overallScore >= (options.readyThreshold ?? 70);
  const nextRecommendedStage = stages.find(stage => stage.status !== 'pass')?.key || 'composition';

  return {
    timestamp: Date.now(),
    projectId: project?.id || null,
    projectName: project?.name || '',
    overallScore,
    ready,
    nextRecommendedStage,
    stages,
    blockingIssues,
    warnings,
    recommendations,
    summary: summarizeIssues(blockingIssues.map(item => `${item.stage}: ${item.issue}`)) || summarizeIssues(warnings.map(item => `${item.stage}: ${item.issue}`)) || '质量门已通过',
  };
}

export function formatProductionQualityGate(report) {
  if (!report) return '';
  const stageSummary = report.stages
    .map(stage => `${stage.label}:${stage.score}/${stage.status}`)
    .join(' | ');
  return `${report.ready ? 'READY' : 'NEEDS WORK'} ${report.overallScore}/100 - ${stageSummary}`;
}

export function getProductionQualityGateConfig() {
  return {
    stages: STAGE_CONFIG,
    order: [...STAGE_ORDER],
  };
}
