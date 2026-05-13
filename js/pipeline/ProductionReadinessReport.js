import { evaluateProductionComicDelivery } from './ProductionComicDelivery.js';
import { evaluateProductionDelivery } from './ProductionDeliveryCheck.js';
import { evaluateProductionDeliveryQualityGate } from './ProductionDeliveryQualityGate.js';
import { evaluateProductionQuality } from './ProductionQualityGate.js';

const SECTION_WEIGHTS = {
  apiSample: 0.15,
  characterConsistency: 0.22,
  imageQuality: 0.23,
  comicPageQuality: 0.2,
  finalExport: 0.2,
};

function toText(value) {
  if (value && typeof value === 'object') {
    return String(value.text || value.name || value.desc || value.description || value.url || '').trim();
  }
  return String(value ?? '').trim();
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function percent(done, total) {
  if (!total) return 0;
  return clamp((done / total) * 100);
}

function sectionStatus(score, issues = [], warnings = [], passThreshold = 80, warnThreshold = 55) {
  if (issues.length > 0) return 'block';
  if (score >= passThreshold && warnings.length === 0) return 'pass';
  if (score >= warnThreshold || warnings.length > 0) return 'warn';
  return 'block';
}

function collectCharacters(project) {
  return Array.isArray(project?.characters) ? project.characters : [];
}

function collectStoryboards(project) {
  return Array.isArray(project?.storyboards) ? project.storyboards : [];
}

function collectPanels(project) {
  return collectStoryboards(project).flatMap(board => Array.isArray(board?.panels) ? board.panels : []);
}

function collectAssets(project) {
  return collectCharacters(project).flatMap(character =>
    Array.isArray(character?.assets)
      ? character.assets.map(asset => ({ ...asset, characterId: character.id, characterName: character.name }))
      : []
  );
}

function collectCompletedImageAssets(project) {
  return collectAssets(project).filter(asset =>
    (asset.type || 'image') !== 'video'
    && asset.status === 'completed'
    && toText(asset.imageUrl)
  );
}

function findAssetById(project, assetId) {
  return collectAssets(project).find(asset => asset.id === assetId) || null;
}

function findPanelMedia(panel, project) {
  if (toText(panel?.imageUrl)) return panel.imageUrl;
  for (const assetId of panel?.assetIds || []) {
    const asset = findAssetById(project, assetId);
    if (toText(asset?.imageUrl)) return asset.imageUrl;
  }
  return '';
}

function isPlaceholderUrl(url) {
  return /placehold\.co|placeholder|mock image|data:image\/svg/i.test(toText(url));
}

function hasReferenceImage(character) {
  return (Array.isArray(character?.referenceImages) && character.referenceImages.length > 0)
    || toText(character?.avatarUrl)
    || collectCharacterReferenceAssets(character).length > 0;
}

function collectCharacterReferenceAssets(character) {
  return (character?.assets || []).filter(asset =>
    asset.status === 'completed'
    && toText(asset.imageUrl)
    && !isPlaceholderUrl(asset.imageUrl)
  );
}

function hasVisualAnchor(character) {
  return !!(
    toText(character?.appearance)
    || toText(character?.bible?.appearance)
    || toText(character?.bible?.consistencyAnchor)
    || toText(character?.aiPrompt)
    || (Array.isArray(character?.consistencyAnchors) && character.consistencyAnchors.some(anchor => toText(anchor?.description)))
    || (Array.isArray(character?.visualAnchors) && character.visualAnchors.some(anchor => toText(anchor?.description || anchor?.imageUrl)))
  );
}

function hasSeedControl(character) {
  return !!(
    toText(character?.lockedSeed)
    || character?.visualLocked
    || (character?.assets || []).some(asset => asset.seedLock || toText(asset.seed && asset.seed !== '-'))
  );
}

function normalizeQueueStatus(queueStatus = {}) {
  return {
    pending: Number(queueStatus.pending || 0),
    running: Number(queueStatus.running || 0),
    completed: Number(queueStatus.completed || 0),
    failed: Number(queueStatus.failed || 0),
    total: Number(queueStatus.total || 0),
    isComplete: queueStatus.isComplete ?? (Number(queueStatus.pending || 0) === 0 && Number(queueStatus.running || 0) === 0),
  };
}

function summarize(items) {
  const first = items[0];
  const second = items[1];
  if (!first) return '';
  return second ? `${first}; ${second}` : first;
}

function buildSection({ key, label, score, status, issues = [], warnings = [], fixes = [], metrics = {} }) {
  return {
    key,
    label,
    score: clamp(score),
    status,
    issues,
    warnings,
    fixes,
    metrics,
    summary: summarize(issues) || summarize(warnings) || summarize(fixes) || '已通过',
  };
}

function evaluateApiSample(project, options = {}) {
  const apiStatus = options.apiStatus || project?.apiStatus || {};
  const apiMode = apiStatus.mode || apiStatus.apiMode || options.apiMode || 'mock';
  const backendProxy = !!apiStatus.backendProxy;
  const liveReady = apiMode === 'live' && (apiStatus.isReady || (apiStatus.hasApiKey && apiStatus.hasApiUrl) || backendProxy);
  const sample = options.apiSample || project?.lastImageApiSample || project?.lastImageApiValidation || null;
  const sampleOk = !!(
    sample?.ok
    || sample?.ready
    || sample?.status === 'completed'
    || toText(sample?.imageUrl)
    || toText(sample?.url)
  );
  const issues = [];
  const warnings = [];
  const fixes = [];
  let score = 35;

  if (liveReady) score = 78;
  if (sampleOk) score = 100;

  if (!liveReady && apiMode !== 'mock') {
    issues.push('真实生图 API 尚未就绪，无法执行小样本验收');
    fixes.push('在后端代理或本地设置中配置生图供应商、地址和密钥后再跑 1 到 3 张样图');
  } else if (apiMode === 'mock') {
    warnings.push('当前是 Mock 生图，只能验证流程，不能代表真实画面质量');
    fixes.push('切到 Live 生图后，用当前项目跑小样本并保存样图验收结果');
    score = Math.max(score, 70);
  } else if (!sampleOk) {
    warnings.push('真实 API 已就绪，但还没有记录小样本验收结果');
    fixes.push('先生成少量角色立绘和分镜图，确认画风、比例、脸部稳定性再批量生产');
  }

  if ((options.requireLiveApi || options.requireApiSample) && !sampleOk) {
    issues.push('本次验收要求真实 API 小样本通过');
  }

  return buildSection({
    key: 'apiSample',
    label: '真实生图 API 小样本',
    score,
    status: sectionStatus(score, issues, warnings, 85, 60),
    issues,
    warnings,
    fixes,
    metrics: {
      mode: apiMode,
      provider: apiStatus.provider || '',
      providerName: apiStatus.providerName || '',
      liveReady,
      backendProxy,
      sampleOk,
      sampleAt: sample?.createdAt || sample?.checkedAt || null,
    },
  });
}

function evaluateCharacterConsistency(project) {
  const characters = collectCharacters(project);
  const coreCharacters = characters.filter(character =>
    !/路人|群演|背景|cameo|extra/i.test(toText(character?.role))
  );
  const targetCharacters = coreCharacters.length ? coreCharacters : characters;
  const issues = [];
  const warnings = [];
  const fixes = [];

  if (!targetCharacters.length) {
    return buildSection({
      key: 'characterConsistency',
      label: '角色一致性',
      score: 0,
      status: 'block',
      issues: ['缺少核心角色，无法建立角色一致性约束'],
      fixes: ['先生成至少 2 个有姓名、身份、外观的核心角色'],
      metrics: { total: 0 },
    });
  }

  const appearanceCount = targetCharacters.filter(hasVisualAnchor).length;
  const referenceCount = targetCharacters.filter(hasReferenceImage).length;
  const seedCount = targetCharacters.filter(hasSeedControl).length;
  const bibleCount = targetCharacters.filter(character => character?.bible && (toText(character.bible.appearance) || toText(character.bible.consistencyAnchor))).length;
  const generatedReferenceCount = targetCharacters.filter(character => collectCharacterReferenceAssets(character).length > 0).length;

  if (appearanceCount < targetCharacters.length) {
    issues.push(`仍有 ${targetCharacters.length - appearanceCount} 个核心角色缺少外观锚点`);
    fixes.push('补齐角色外观、服装、脸部特征和 consistencyAnchor');
  }

  if (referenceCount === 0) {
    warnings.push('核心角色还没有真实参考图，批量生图容易漂移');
    fixes.push('先为主角生成或上传参考图，再进入分镜批量图');
  } else if (referenceCount < targetCharacters.length) {
    warnings.push(`仍有 ${targetCharacters.length - referenceCount} 个核心角色缺少参考图`);
  }

  if (seedCount === 0) {
    warnings.push('还没有锁定 Seed 或视觉锁，角色连续镜头稳定性不足');
    fixes.push('小样本通过后锁定主角 Seed 或视觉参考图');
  }

  const score = clamp(
    percent(appearanceCount, targetCharacters.length) * 0.42
    + percent(referenceCount, targetCharacters.length) * 0.28
    + percent(bibleCount, targetCharacters.length) * 0.18
    + percent(seedCount, targetCharacters.length) * 0.12
  );

  return buildSection({
    key: 'characterConsistency',
    label: '角色一致性',
    score,
    status: sectionStatus(score, issues, warnings, 82, 55),
    issues,
    warnings,
    fixes,
    metrics: {
      total: targetCharacters.length,
      appearanceCount,
      referenceCount,
      bibleCount,
      seedCount,
      generatedReferenceCount,
    },
  });
}

function evaluateImageQuality(project, queueStatus = {}, options = {}) {
  const assets = collectAssets(project).filter(asset => (asset.type || 'image') !== 'video');
  const completedAssets = collectCompletedImageAssets(project);
  const panels = collectPanels(project);
  const renderedPanels = panels.filter(panel => findPanelMedia(panel, project));
  const queue = normalizeQueueStatus(queueStatus);
  const issues = [];
  const warnings = [];
  const fixes = [];

  if (!assets.length) {
    return buildSection({
      key: 'imageQuality',
      label: '图片质量自动判定',
      score: 0,
      status: 'block',
      issues: ['缺少图片资产，无法进行画面质量判定'],
      fixes: ['先提交角色立绘和分镜镜头图生成任务'],
      metrics: { total: 0, completed: 0 },
    });
  }

  const promptCount = assets.filter(asset => toText(asset.prompt).length >= 24).length;
  const modelCount = assets.filter(asset => toText(asset.model || asset.provider || asset.taskId)).length;
  const referenceCount = assets.filter(asset =>
    toText(asset.referenceImageUrl)
    || (Array.isArray(asset.referenceImages) && asset.referenceImages.length > 0)
    || asset.seedLock
  ).length;
  const placeholderCount = completedAssets.filter(asset => isPlaceholderUrl(asset.imageUrl)).length;
  const failedAssets = assets.filter(asset => asset.status === 'failed').length;
  const pendingAssets = assets.filter(asset => ['pending', 'running'].includes(asset.status)).length;
  const realAssetCount = completedAssets.length - placeholderCount;
  const allowMockAssets = options.allowMockAssets ?? true;
  const requireRealAssets = options.requireRealAssets ?? false;

  if (failedAssets > 0 || queue.failed > 0) {
    issues.push(`有 ${Math.max(failedAssets, queue.failed)} 个图片任务失败`);
    fixes.push('先重试失败任务，失败原因稳定后再批量生成');
  }

  if (pendingAssets > 0 || queue.pending > 0 || queue.running > 0) {
    issues.push(`仍有 ${pendingAssets || queue.pending + queue.running} 个图片任务未完成`);
  }

  if (completedAssets.length === 0) {
    issues.push('还没有完成的图片结果');
  }

  if (renderedPanels.length < panels.length) {
    issues.push(`仍有 ${panels.length - renderedPanels.length} 个分镜缺少画面`);
  }

  if (promptCount < assets.length) {
    warnings.push(`有 ${assets.length - promptCount} 个图片资产提示词过短`);
    fixes.push('补齐镜头主体、场景、动作、构图、光线和角色锚点');
  }

  if (modelCount < assets.length) {
    warnings.push(`有 ${assets.length - modelCount} 个图片资产缺少模型或任务记录`);
  }

  if (placeholderCount > 0 && !allowMockAssets) {
    issues.push(`有 ${placeholderCount} 张占位图不能用于最终交付`);
  } else if (placeholderCount > 0) {
    warnings.push(`当前有 ${placeholderCount} 张 Mock/占位图，真实效果仍需 Live 生图复核`);
  }

  if (requireRealAssets && realAssetCount < completedAssets.length) {
    issues.push('本次验收要求全部使用真实生图结果');
  }

  const score = clamp(
    percent(completedAssets.length, assets.length) * 0.3
    + percent(renderedPanels.length, panels.length || 1) * 0.28
    + percent(promptCount, assets.length) * 0.18
    + percent(modelCount, assets.length) * 0.12
    + percent(referenceCount, assets.length) * 0.12
    - Math.min(30, failedAssets * 12)
    - (placeholderCount > 0 && !allowMockAssets ? 25 : 0)
  );

  return buildSection({
    key: 'imageQuality',
    label: '图片质量自动判定',
    score,
    status: sectionStatus(score, issues, warnings, 82, 60),
    issues,
    warnings,
    fixes,
    metrics: {
      total: assets.length,
      completed: completedAssets.length,
      realAssetCount,
      placeholderCount,
      promptCount,
      modelCount,
      referenceCount,
      failedAssets,
      pendingAssets,
      panels: panels.length,
      renderedPanels: renderedPanels.length,
    },
  });
}

function evaluateComicPageQuality(project, options = {}) {
  const comicDelivery = options.comicDelivery || evaluateProductionComicDelivery(project, {
    requirePanelMedia: options.requirePanelMedia,
    requireText: options.requireComicText,
  });
  const metrics = comicDelivery.metrics || {};
  const pages = Array.isArray(project?.comicPages) ? project.comicPages : [];
  const comicPanels = pages.flatMap(page => Array.isArray(page?.panels) ? page.panels : []);
  const emptyPages = pages.filter(page => !Array.isArray(page?.panels) || page.panels.length === 0).length;
  const densePages = pages.filter(page => (page?.panels || []).length > 9).length;
  const issues = [...(comicDelivery.issues || [])];
  const warnings = [...(comicDelivery.warnings || [])];
  const fixes = [];

  if (emptyPages > 0) {
    issues.push(`有 ${emptyPages} 页漫剧没有分格`);
  }

  if (densePages > 0) {
    warnings.push(`有 ${densePages} 页分格过密，导出后阅读压力偏高`);
    fixes.push('将高密度页面拆成 4 到 6 格阅读节奏');
  }

  const layoutCount = pages.filter(page => toText(page?.layoutId) || page?.layout).length;
  const imageFitCount = comicPanels.filter(panel =>
    Number.isFinite(Number(panel?.zoomLevel || 1))
    && Number.isFinite(Number(panel?.panX || 0))
    && Number.isFinite(Number(panel?.panY || 0))
  ).length;
  const panelTarget = Math.max(1, metrics.comicPanels || comicPanels.length);
  const score = clamp(
    percent((metrics.panels || 0) - (metrics.missingPanelCount || 0), metrics.panels || 1) * 0.28
    + percent(metrics.renderedPanels || 0, panelTarget) * 0.28
    + percent(metrics.textPanels || 0, panelTarget) * 0.22
    + percent(layoutCount, pages.length || 1) * 0.12
    + percent(imageFitCount, panelTarget) * 0.1
    - emptyPages * 15
    - densePages * 5
  );

  if (!comicDelivery.ready) {
    fixes.push('重新执行自动漫剧排版，确保分镜、画面和文本全部进入页面');
  }

  return buildSection({
    key: 'comicPageQuality',
    label: '漫剧页质量门',
    score,
    status: sectionStatus(score, issues, warnings, 82, 60),
    issues,
    warnings,
    fixes,
    metrics: {
      ...metrics,
      emptyPages,
      densePages,
      layoutCount,
      imageFitCount,
    },
  });
}

function evaluateFinalExport(project, queueStatus = {}, options = {}) {
  const qualityReport = options.qualityReport || evaluateProductionQuality(project || {});
  const deliveryCheck = options.deliveryCheck || evaluateProductionDelivery(project, queueStatus, {
    qualityReport,
    deliveryMode: options.deliveryMode,
    requirePanelMedia: options.requirePanelMedia,
    requireSubtitles: options.requireSubtitles,
    requireDurations: options.requireDurations,
  });
  const comicDelivery = options.comicDelivery || evaluateProductionComicDelivery(project, {
    requirePanelMedia: options.requirePanelMedia,
    requireText: options.requireComicText,
  });
  const deliveryPackageGate = options.deliveryPackageGate || evaluateProductionDeliveryQualityGate(project, {
    requirePanelMedia: options.requirePanelMedia,
    requireText: options.requireComicText,
    requireDeliveredRecord: options.requireDeliveredRecord ?? true,
    requireFileName: options.requireFileName ?? true,
  });
  const queue = normalizeQueueStatus(queueStatus);
  const issues = [];
  const warnings = [];
  const fixes = [];
  const deliveryMode = deliveryCheck.deliveryMode || options.deliveryMode || 'comic';
  const outputDelivered = deliveryMode === 'video'
    ? !!deliveryCheck.videoDelivered
    : !!deliveryCheck.comicDelivered;

  if (!qualityReport.ready) {
    issues.push(`前置质量门未通过：${qualityReport.summary || '需要复评'}`);
  }

  if (!deliveryCheck.ready) {
    issues.push(...deliveryCheck.issues);
  }

  if (!comicDelivery.ready) {
    issues.push(...comicDelivery.issues);
  }

  if (!deliveryPackageGate.ready) {
    issues.push(...deliveryPackageGate.blockingIssues.map(item => `${item.label}: ${item.issue}`));
  }

  if (queue.pending > 0 || queue.running > 0) {
    issues.push(`素材队列仍有 ${queue.pending + queue.running} 个任务未完成`);
  }

  if (queue.failed > 0) {
    issues.push(`素材队列有 ${queue.failed} 个失败任务`);
  }

  if (!outputDelivered) {
    warnings.push(deliveryMode === 'video' ? '最终视频尚未产出或记录' : '漫剧页尚未标记为已交付');
    fixes.push(deliveryMode === 'video' ? '完成视频合成并记录 lastDelivery' : '执行漫剧自动排版并记录 lastComicDelivery');
  }

  const score = clamp(
    (qualityReport.overallScore || 0) * 0.3
    + (deliveryCheck.ready ? 28 : 0)
    + (comicDelivery.ready ? 22 : 0)
    + (deliveryPackageGate.ready ? 15 : 0)
    + (outputDelivered ? 20 : 8)
    - Math.min(30, queue.failed * 10)
  );

  return buildSection({
    key: 'finalExport',
    label: '导出前最终验收报告',
    score,
    status: sectionStatus(score, issues, warnings, 85, 60),
    issues: [...new Set(issues)],
    warnings: [...new Set([...(deliveryCheck.warnings || []), ...(comicDelivery.warnings || []), ...warnings])],
    fixes,
    metrics: {
      deliveryMode,
      qualityReady: !!qualityReport.ready,
      deliveryReady: !!deliveryCheck.ready,
      comicReady: !!comicDelivery.ready,
      deliveryPackageReady: !!deliveryPackageGate.ready,
      deliveryPackageScore: deliveryPackageGate.score || 0,
      outputDelivered,
      queue,
      panels: deliveryCheck.metrics?.panels || 0,
      renderedPanels: deliveryCheck.metrics?.renderedPanels || 0,
      comicPages: comicDelivery.metrics?.pages || 0,
      packageIssues: deliveryPackageGate.blockingIssues.length,
    },
  });
}

export function evaluateProductionReadiness(project, options = {}) {
  const queueStatus = normalizeQueueStatus(options.queueStatus);
  const qualityReport = options.qualityReport || evaluateProductionQuality(project || {});
  const deliveryCheck = options.deliveryCheck || evaluateProductionDelivery(project, queueStatus, {
    qualityReport,
    deliveryMode: options.deliveryMode,
    requirePanelMedia: options.requirePanelMedia,
    requireSubtitles: options.requireSubtitles,
    requireDurations: options.requireDurations,
  });
  const comicDelivery = options.comicDelivery || evaluateProductionComicDelivery(project, {
    requirePanelMedia: options.requirePanelMedia,
    requireText: options.requireComicText,
  });
  const sections = [
    evaluateApiSample(project, options),
    evaluateCharacterConsistency(project),
    evaluateImageQuality(project, queueStatus, options),
    evaluateComicPageQuality(project, { ...options, comicDelivery }),
    evaluateFinalExport(project, queueStatus, {
      ...options,
      qualityReport,
      deliveryCheck,
      comicDelivery,
    }),
  ];
  const weightedScore = sections.reduce((sum, section) => {
    const weight = SECTION_WEIGHTS[section.key] || 0;
    return sum + section.score * weight;
  }, 0);
  const score = clamp(weightedScore || sections.reduce((sum, section) => sum + section.score, 0) / Math.max(1, sections.length));
  const blockingIssues = sections.flatMap(section =>
    section.status === 'block'
      ? section.issues.map(issue => ({ section: section.key, issue }))
      : []
  );
  const warnings = sections.flatMap(section =>
    section.warnings.map(warning => ({ section: section.key, warning }))
  );
  const recommendations = sections.flatMap(section =>
    section.fixes.map(fix => ({ section: section.key, fix }))
  );
  const ready = blockingIssues.length === 0 && score >= (options.readyThreshold ?? 75);

  return {
    timestamp: Date.now(),
    projectId: project?.id || null,
    projectName: project?.name || '',
    ready,
    score,
    sections,
    blockingIssues,
    warnings,
    recommendations,
    qualityReport,
    deliveryCheck,
    comicDelivery,
    summary: ready
      ? (warnings.length ? `最终验收可交付，但有 ${warnings.length} 个警告需要复核` : '最终验收已通过，可导出交付')
      : (summarize(blockingIssues.map(item => `${item.section}: ${item.issue}`)) || '最终验收未通过'),
  };
}

export function formatProductionReadinessReport(report) {
  if (!report) return '';
  const sectionSummary = report.sections
    .map(section => `${section.label}:${section.score}/${section.status}`)
    .join(' | ');
  return `${report.ready ? 'READY' : 'NEEDS WORK'} ${report.score}/100 - ${sectionSummary}`;
}
