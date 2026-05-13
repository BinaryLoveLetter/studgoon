import { getProductImageShotType } from './ProductImageCatalog.js';
import { getProductShotBenchmarkProfile } from './ProductBenchmark.js';
import { evaluateProductPromptQuality } from './ProductPromptEngine.js';
import { DEFAULT_PRODUCT_IMAGE_MODEL } from './ProductPromptTemplates.js';

const LINE_ART_VISUAL_STYLE_IDS = ['manga_line_art', 'product_concept_line_drawing', 'clean_instruction_line_art'];
const ILLUSTRATION_VISUAL_STYLE_IDS = ['watercolor_illustration', 'flat_vector_illustration', 'isometric_illustration'];

function toText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function resolveProductShowcase(projectOrShowcase = {}) {
  if (projectOrShowcase?.productShowcase && typeof projectOrShowcase.productShowcase === 'object') {
    return projectOrShowcase.productShowcase;
  }
  return projectOrShowcase || {};
}

function uniqueItems(items = []) {
  return [...new Set(items.map(item => toText(item)).filter(Boolean))];
}

function uniqueById(items = []) {
  const seen = new Set();
  return items.filter(item => {
    const id = toText(item.id || item.shotId);
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

function getShotStyleCategory(shot = {}, quality = {}) {
  const shotType = getProductImageShotType(shot.typeId);
  const text = [
    shot.visualStylePresetId,
    shot.styleId,
    shot.promptTemplateId,
    shot.title,
    shot.channel,
    shot.samplePackRole,
    shot.prompt,
    shotType.title,
    shotType.channel,
  ].map(toText).join(' ').toLowerCase();

  if (/line|线稿|manga|instruction|drawing|sketch/.test(text)) return 'line_art';
  if (/illustration|插画|vector|watercolor|isometric|anime|动漫|flat/.test(text)) return 'illustration';
  if (/cinematic|电影|shadow|low_key|dramatic|chiaroscuro/.test(text)) return 'cinematic';
  if (/poster|海报|campaign|social|cover|广告/.test(text)) return 'poster';
  if (/fashion|服装|穿搭|apparel|outfit/.test(text)) return 'fashion';
  if (/white|main|hero|packshot|marketplace|电商|主图/.test(text)) return 'marketplace';
  if (/photo|摄影|studio|lifestyle|macro|food|jewelry|material/.test(text)) return 'photography';
  if (quality.commercialDecision?.status === 'showcase_ready') return 'photography';
  return 'other';
}

function getPortfolioItemDecisionTags(item = {}) {
  return uniqueItems([
    item.commercialStatus,
    item.deliveryLevel,
    item.commercialStatus === 'showcase_ready' ? 'showcase_ready' : '',
    item.deliveryLevel === 'deliverable' ? 'deliverable' : '',
    item.commercialStatus === 'review_required' || item.deliveryLevel === 'review' ? 'review_required' : '',
    item.deliveryLevel === 'rerun' || item.commercialStatus === 'not_recommended' ? 'rerun' : '',
  ]);
}

function buildCountedOptions(items = [], definitions = []) {
  return definitions.map(definition => ({
    ...definition,
    count: definition.id === 'all'
      ? items.length
      : items.filter(item => definition.match(item)).length,
  }));
}

export function buildProductPortfolioFilterModel(items = [], categories = []) {
  const decisionOptions = buildCountedOptions(items, [
    { id: 'all', label: '全部成图', description: '显示作品库里的全部真实成图。', match: () => true },
    { id: 'showcase_ready', label: '推荐展示', description: '适合放到接单橱窗、首图和作品集。', match: item => (item.decisionTags || []).includes('showcase_ready') },
    { id: 'deliverable', label: '可交付', description: '可下载并进入客户交付包。', match: item => (item.decisionTags || []).includes('deliverable') },
    { id: 'review_required', label: '需复核', description: '成图可用，但交付前需要人工看一眼。', match: item => (item.decisionTags || []).includes('review_required') },
    { id: 'rerun', label: '建议重跑', description: '真实成图存在风险，优先重新生成。', match: item => (item.decisionTags || []).includes('rerun') },
  ]);

  const categoryOptions = [
    { id: 'all', label: '全部风格', count: items.length, description: '不按风格过滤。' },
    ...categories
      .filter(category => category.count > 0)
      .map(category => ({
        id: category.id,
        label: category.label,
        count: category.count,
        description: category.description,
      })),
  ];

  const modelOptions = [
    { id: 'all', label: '全部模型', count: items.length },
    ...uniqueItems(items.map(item => item.model)).map(model => ({
      id: model,
      label: model,
      count: items.filter(item => item.model === model).length,
    })),
  ];

  const templateOptions = [
    { id: 'all', label: '全部模板', count: items.length },
    ...uniqueItems(items.map(item => item.promptTemplateId)).map(templateId => ({
      id: templateId,
      label: templateId,
      count: items.filter(item => item.promptTemplateId === templateId).length,
    })),
  ];

  return {
    version: 1,
    total: items.length,
    defaultFilters: {
      decision: 'all',
      category: 'all',
      model: 'all',
      template: 'all',
    },
    decisionOptions,
    categoryOptions,
    modelOptions,
    templateOptions,
    quickSummary: decisionOptions
      .filter(option => option.id !== 'all' && option.count > 0)
      .map(option => `${option.label} ${option.count}`)
      .join('，') || '暂无可筛选成图',
  };
}

const PRODUCT_PORTFOLIO_CATEGORY_META = {
  marketplace: { label: '电商主图', description: '白底、平台主图、套餐组合和详情页首屏可复用。' },
  poster: { label: '海报/广告', description: '适合作为接单展示、活动图、朋友圈和商品广告。' },
  photography: { label: '摄影质感', description: '商业摄影、棚拍、微距、生活方式和材质光影。' },
  cinematic: { label: '电影感光影', description: '强氛围、暗调、故事感和高级广告视觉。' },
  illustration: { label: '插画/动漫', description: '插画、动漫、矢量、等距和风格化商品视觉。' },
  line_art: { label: '线稿/结构稿', description: '说明图、结构图、漫画线稿和包装草图。' },
  fashion: { label: '服装/穿搭', description: '服饰、配饰、模特场景和穿搭类商品图。' },
  other: { label: '其他可复用', description: '暂未归类但可作为作品库素材保留。' },
};

function buildProductCommercialDecision({ score = 0, status = 'draft', hasImage = false, hasMockImage = false, checks = [], benchmark = {}, promptQuality = {}, deliveryDecision = {}, isLineArt = false } = {}) {
  const risks = [];
  const strengths = [];
  const addRisk = (id, label, severity = 'review') => {
    if (!risks.some(item => item.id === id)) risks.push({ id, label, severity });
  };
  const addStrength = (id, label) => {
    if (!strengths.some(item => item.id === id)) strengths.push({ id, label });
  };

  if (status === 'completed' && hasImage && !hasMockImage) addStrength('real_output', '真实成图可用');
  else addRisk('no_real_output', '没有真实可用成图', 'block');
  if (hasMockImage) addRisk('mock_image', '疑似占位图，不能展示给客户', 'block');
  if (score >= 85) addStrength('quality_score', '成图质量分优秀');
  else if (score < 70) addRisk('low_quality_score', '成图质量分低于展示线', score < 50 ? 'block' : 'review');

  for (const check of checks) {
    if (check.passed && ['subject_complete', 'commercial_use', 'material_lighting'].includes(check.id)) {
      addStrength(check.id, check.label);
    }
    if (!check.passed && ['subject_complete', 'text_control', 'style_control', 'commercial_use', 'material_lighting'].includes(check.id)) {
      addRisk(check.id, check.issue || check.label, check.id === 'text_control' ? 'review' : 'review');
    }
  }

  if (benchmark.status === 'stable') addStrength('live_benchmark', '真实 imge-2 样例稳定');
  if (benchmark.status === 'review_required') addRisk('benchmark_review', '真实样例要求交付前复核', 'review');
  if (benchmark.status === 'rerun_required') addRisk('benchmark_rerun', '真实样例要求重跑后再展示', 'block');
  if (benchmark.status === 'untested') addRisk('benchmark_untested', '暂无真实 imge-2 样例背书', 'review');
  if (isLineArt) addRisk('line_art_structure', '线稿/说明图需要人工检查结构', 'review');
  if (!promptQuality.ready) addRisk('prompt_quality', 'Prompt 质检未完全通过', 'review');
  if (deliveryDecision.level === 'blocked') addRisk('delivery_blocked', '当前交付决策阻断', 'block');
  if (deliveryDecision.level === 'rerun') addRisk('delivery_rerun', '当前交付决策建议重跑', 'block');
  if (deliveryDecision.level === 'review') addRisk('delivery_review', '当前交付决策需要复核', 'review');

  const blockCount = risks.filter(item => item.severity === 'block').length;
  const reviewCount = risks.filter(item => item.severity !== 'block').length;
  const statusId = blockCount
    ? 'not_recommended'
    : reviewCount
      ? 'review_required'
      : 'showcase_ready';
  const label = {
    showcase_ready: '可展示',
    review_required: '需复核',
    not_recommended: '不建议交付',
  }[statusId];
  const commercialScore = Math.max(0, Math.min(100, Math.round(
    score
    + Math.min(10, strengths.length * 2)
    - blockCount * 18
    - reviewCount * 6
  )));

  return {
    status: statusId,
    label,
    commercialScore,
    readyForShowcase: statusId === 'showcase_ready',
    requiresReview: statusId === 'review_required',
    notRecommended: statusId === 'not_recommended',
    strengths,
    risks,
    summary: risks.length
      ? risks.slice(0, 2).map(item => item.label).join('；')
      : '可作为接单展示候选。',
  };
}

export function evaluateProductShotQuality(shot = {}, showcase = {}) {
  const promptLength = toText(shot.prompt).length;
  const hasImage = !!toText(shot.imageUrl);
  const status = toText(shot.status) || 'draft';
  const hasMockImage = /^https:\/\/placehold\.co\//i.test(toText(shot.imageUrl))
    || /^data:image\/svg\+xml/i.test(toText(shot.imageUrl))
    || /mock|placeholder/i.test(toText(shot.imageUrl));
  const hasSize = /^\d{3,5}x\d{3,5}$/.test(toText(shot.size));
  const prompt = toText(shot.prompt);
  const neg = toText(shot.neg);
  const visualStyleId = toText(shot.visualStylePresetId);
  const isLineArt = LINE_ART_VISUAL_STYLE_IDS.includes(visualStyleId);
  const isIllustration = ILLUSTRATION_VISUAL_STYLE_IDS.includes(visualStyleId);
  const promptQuality = evaluateProductPromptQuality(showcase, shot);
  const benchmark = getProductShotBenchmarkProfile(shot);
  const issues = [];
  const warnings = [];
  const checks = [];
  let score = 50;

  if (status === 'completed' && hasImage) {
    score += 28;
  } else if (status === 'failed') {
    score -= 35;
    issues.push('生成失败');
  } else if (status === 'pending' || status === 'running') {
    score -= 10;
    warnings.push('仍在生成队列中');
  } else {
    score -= 18;
    issues.push('未成图');
  }

  if (!hasImage) {
    score -= 12;
    if (!issues.includes('未成图')) issues.push('未成图');
  }
  if (hasMockImage) {
    score -= 12;
    warnings.push('疑似 Mock 占位图');
  }
  if (promptLength >= 160) {
    score += 12;
  } else if (promptLength >= 80) {
    score += 6;
  } else {
    score -= 14;
    issues.push('Prompt 信息不足');
  }
  if (toText(shot.neg)) {
    score += 6;
  } else {
    score -= 6;
    warnings.push('缺少负面词');
  }
  if (hasSize) {
    score += 4;
  } else {
    score -= 4;
    warnings.push('尺寸未规范');
  }
  const checkDefinitions = [
    {
      id: 'subject_complete',
      label: '主体完整',
      passed: /full product visible|product clearly visible|centered|product remains the hero|product as the only hero/i.test(prompt),
      issue: '缺少主体完整/清晰可见约束',
    },
    {
      id: 'text_control',
      label: '文字风险',
      passed: /no text|no readable text|readable text|fake label|watermark/i.test(`${prompt}, ${neg}`),
      issue: '缺少文字/水印控制，容易出乱码字',
    },
    {
      id: 'style_control',
      label: '风格一致',
      passed: visualStyleId
        ? isLineArt
          ? /line art|line drawing|no color|no shading|photorealistic render/i.test(`${prompt}, ${neg}`)
          : isIllustration
            ? /illustration|watercolor|vector|no photorealism|photorealistic product photo/i.test(`${prompt}, ${neg}`)
            : /photography|studio|lighting|no illustration|cartoon|line art/i.test(`${prompt}, ${neg}`)
        : false,
      issue: '视觉风格约束不够明确',
    },
    {
      id: 'commercial_use',
      label: '商业用途',
      passed: /ecommerce|commercial|advertising|detail-page|social media|packshot|poster|catalog/i.test(prompt),
      issue: '缺少用途场景约束',
    },
    {
      id: 'material_lighting',
      label: '材质光影',
      passed: /material|texture|lighting|shadow|reflection|macro|softbox|window light|rim light/i.test(prompt),
      issue: '缺少材质或光影描述',
    },
  ];
  for (const check of checkDefinitions) {
    checks.push({ id: check.id, label: check.label, passed: !!check.passed, issue: check.passed ? '' : check.issue });
    if (check.passed) score += 2;
    else warnings.push(check.issue);
  }

  const productName = toText(showcase.productName || '');
  const briefText = toText(showcase.brief || showcase.productDescription || '');
  const briefWords = briefText.split(/[,，;；\s\n]+/).filter(w => w.length >= 2).slice(0, 5);
  const platformId = toText(shot.platformId || showcase.platform || '');
  const clientCheckDefinitions = [
    {
      id: 'visual_appeal',
      label: '视觉吸引力',
      passed: /composition|color palette|lighting|atmosphere|mood|golden (hour|ratio)|rule of thirds|depth of field|bokeh|dramatic|cinematic|professional|premium|luxury|elegant|stunning|magazine/i.test(prompt),
      issue: '缺少构图/色彩/光影/氛围描述，视觉冲击力可能不足',
    },
    {
      id: 'brief_fidelity',
      label: '产品还原度',
      passed: (() => {
        const targetWords = [productName, ...briefWords].filter(Boolean);
        return targetWords.length > 0 && targetWords.some(word => prompt.includes(word));
      })(),
      issue: 'Prompt 中缺少产品名称或 Brief 关键词，成图可能与原产品不一致',
    },
    {
      id: 'platform_fit',
      label: '平台适配',
      passed: (() => {
        const platformPatterns = {
          taobao: /ecommerce|white background|packshot|detail page|listing/i,
          jd: /ecommerce|white background|packshot|premium|studio/i,
          xiaohongshu: /social media|lifestyle|flat lay|aesthetic|种草|recommend/i,
          douyin: /social media|trendy|viral|短视频|short video/i,
          amazon: /amazon|ecommerce|white background|listing|compliance/i,
        };
        const pattern = platformPatterns[platformId] || /ecommerce|social media|advertising|marketing/i;
        return !!platformId && pattern.test(prompt);
      })(),
      issue: 'Prompt 中缺少对应平台风格关键词，成图可能不适配目标渠道',
    },
  ];
  const clientChecks = [];
  for (const check of clientCheckDefinitions) {
    clientChecks.push({ id: check.id, label: check.label, passed: !!check.passed, issue: check.passed ? '' : check.issue });
    if (check.passed) score += 2;
    else warnings.push(check.issue);
  }
  const clientScore = Math.max(0, Math.min(100, Math.round(
    40 + clientChecks.filter(c => c.passed).length * 20
  )));
  if (toText(shot.promptTemplateId)) score += 3;
  if (toText(shot.categoryTemplateId)) score += 3;
  if (toText(shot.platformId)) score += 2;
  if (benchmark.status === 'stable') {
    score += 3;
  } else if (benchmark.status === 'review_required') {
    score -= 2;
    warnings.push(...benchmark.warnings);
  } else if (benchmark.status === 'rerun_required') {
    score -= 8;
    issues.push(...benchmark.warnings);
  }
  if (promptQuality.ready) {
    score += 4;
  } else {
    score -= 8;
    warnings.push(...promptQuality.issues, ...promptQuality.warnings.slice(0, 2));
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const failedChecks = checks.filter(check => !check.passed).map(check => check.issue || check.label);
  const blockers = [];
  const rerunReasons = [];
  const reviewNotes = [];

  if (status === 'failed') blockers.push('生成失败');
  if (!hasImage) blockers.push('没有成图');
  if (status === 'pending' || status === 'running') blockers.push('仍在生成队列中');
  if (hasMockImage) rerunReasons.push('疑似占位图，不能作为接单样图');
  if (benchmark.status === 'rerun_required') rerunReasons.push(...benchmark.warnings);
  if (score < 50 && status === 'completed') rerunReasons.push('成图质量分低于 50');
  if (score >= 50 && score < 70) reviewNotes.push('成图质量分低于交付线');
  if (benchmark.status === 'review_required') reviewNotes.push(...benchmark.warnings);
  if (benchmark.status === 'untested') reviewNotes.push('该模板暂无真实 imge-2 基准样图');
  if (isLineArt) reviewNotes.push('线稿/说明图需要人工检查结构是否可读');
  if (!promptQuality.ready) reviewNotes.push('Prompt 质检未完全通过');
  reviewNotes.push(...failedChecks.slice(0, 3));

  const deliveryDecision = (() => {
    const uniqueBlockers = uniqueItems(blockers);
    const uniqueRerunReasons = uniqueItems(rerunReasons);
    const uniqueReviewNotes = uniqueItems(reviewNotes);
    const level = uniqueBlockers.length
      ? 'blocked'
      : uniqueRerunReasons.length
        ? 'rerun'
        : uniqueReviewNotes.length
          ? 'review'
          : 'deliverable';
    const label = {
      deliverable: '可直接交付',
      review: '需人工复核',
      rerun: '建议重跑',
      blocked: '暂不可交付',
    }[level];
    return {
      level,
      label,
      directDeliverable: level === 'deliverable',
      needsReview: level === 'review',
      needsRerun: level === 'rerun',
      blocked: level === 'blocked',
      blockers: uniqueBlockers,
      rerunReasons: uniqueRerunReasons,
      reviewNotes: uniqueReviewNotes,
      risks: uniqueItems([...uniqueBlockers, ...uniqueRerunReasons, ...uniqueReviewNotes]),
    };
  })();
  const commercialDecision = buildProductCommercialDecision({
    score,
    status,
    hasImage,
    hasMockImage,
    checks,
    benchmark,
    promptQuality,
    deliveryDecision,
    isLineArt,
  });

  return {
    score,
    ready: score >= 70 && status === 'completed' && hasImage && !hasMockImage,
    directDeliverable: deliveryDecision.directDeliverable,
    downloadable: status === 'completed' && hasImage,
    hasMockImage,
    issues,
    warnings,
    checks,
    clientChecks,
    clientScore,
    deliveryDecision,
    commercialDecision,
    promptQuality,
    benchmark,
    label: score >= 85 ? '优秀' : score >= 70 ? '可交付' : score >= 50 ? '需复核' : '需重做',
    level: score >= 85 ? 'strong' : score >= 70 ? 'ready' : score >= 50 ? 'warn' : 'bad',
  };
}

export function evaluateProductOutputs(projectOrShowcase = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  const shotReports = shots.map(shot => ({
    shotId: shot.id,
    title: shot.title,
    ...evaluateProductShotQuality(shot, showcase),
  }));
  const total = shots.length;
  const completed = shots.filter(shot => shot.status === 'completed' && toText(shot.imageUrl)).length;
  const failed = shots.filter(shot => shot.status === 'failed').length;
  const pending = shots.filter(shot => shot.status === 'pending' || shot.status === 'running').length;
  const draft = shots.filter(shot => !['completed', 'failed', 'pending', 'running'].includes(toText(shot.status))).length;
  const downloadable = shotReports.filter(report => report.downloadable).length;
  const mockImages = shotReports.filter(report => report.hasMockImage).length;
  const templateShots = shots.filter(shot => toText(shot.promptTemplateId)).length;
  const readyShots = shotReports.filter(report => report.ready).length;
  const decisionCounts = shotReports.reduce((counts, report) => {
    const level = report.deliveryDecision?.level || 'blocked';
    counts[level] = (counts[level] || 0) + 1;
    return counts;
  }, { deliverable: 0, review: 0, rerun: 0, blocked: 0 });
  const commercialCounts = shotReports.reduce((counts, report) => {
    const statusId = report.commercialDecision?.status || 'not_recommended';
    counts[statusId] = (counts[statusId] || 0) + 1;
    return counts;
  }, { showcase_ready: 0, review_required: 0, not_recommended: 0 });
  const passedChecks = shotReports.reduce((sum, report) => sum + report.checks.filter(check => check.passed).length, 0);
  const totalChecks = shotReports.reduce((sum, report) => sum + report.checks.length, 0);
  const qualityCheckRate = totalChecks ? Math.round((passedChecks / totalChecks) * 100) : 0;
  const outputAuditRate = total ? Math.round(((decisionCounts.deliverable + decisionCounts.review * 0.5) / total) * 100) : 0;
  const riskCounts = new Map();
  for (const report of shotReports) {
    for (const risk of report.deliveryDecision?.risks || []) {
      riskCounts.set(risk, (riskCounts.get(risk) || 0) + 1);
    }
  }
  const topRisks = Array.from(riskCounts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const priorityItems = shotReports
    .filter(report => report.deliveryDecision?.level !== 'deliverable')
    .sort((a, b) => {
      const weight = { blocked: 3, rerun: 2, review: 1, deliverable: 0 };
      return (weight[b.deliveryDecision?.level] || 0) - (weight[a.deliveryDecision?.level] || 0)
        || a.score - b.score;
    })
    .slice(0, 6)
    .map(report => ({
      shotId: report.shotId,
      title: report.title,
      score: report.score,
      decision: report.deliveryDecision,
    }));
  const averageShotScore = total
    ? Math.round(shotReports.reduce((sum, report) => sum + report.score, 0) / total)
    : 0;
  const averageCommercialScore = total
    ? Math.round(shotReports.reduce((sum, report) => sum + (report.commercialDecision?.commercialScore || 0), 0) / total)
    : 0;
  const commercialReadyRate = total
    ? Math.round(((commercialCounts.showcase_ready + commercialCounts.review_required * 0.5) / total) * 100)
    : 0;
  const styleCoverage = new Set(shots.map(shot => shot.styleId).filter(Boolean)).size;
  const portfolioReady = readyShots >= Math.min(4, Math.max(1, total))
    && failed === 0
    && pending === 0
    && styleCoverage >= 3;
  const score = Math.max(0, Math.min(100, Math.round(
    averageShotScore * 0.55
    + (total >= 6 ? 14 : total * 2)
    + Math.min(12, styleCoverage * 3)
    + Math.min(8, templateShots * 2)
    + Math.min(6, Math.round(qualityCheckRate / 20))
    + (portfolioReady ? 11 : 0)
    - failed * 8
    - pending * 3
    - mockImages * 4
  )));

  return {
    ready: portfolioReady,
    score,
    portfolioReady,
    shotReports,
    issues: [
      total === 0 ? '尚未生成展示图方案' : '',
      completed === 0 ? '尚无可下载成图' : '',
      failed > 0 ? `${failed} 张成图失败，建议重试` : '',
      mockImages > 0 ? `${mockImages} 张疑似占位图，真实接单前需重跑` : '',
    ].filter(Boolean),
    warnings: [
      readyShots < 4 ? '接单案例建议至少保留 4 张可交付成图' : '',
      decisionCounts.deliverable < Math.min(4, Math.max(1, total)) ? '直接可交付成图不足，建议先处理重跑/复核项' : '',
      styleCoverage < 3 ? '风格覆盖不足，建议包含主图、海报、场景和细节' : '',
      templateShots === 0 ? '可套用模板提示词提高案例复用效率' : '',
    ].filter(Boolean),
    audit: {
      decisionCounts,
      commercialCounts,
      topRisks,
      priorityItems,
      outputAuditRate,
      commercialReadyRate,
    },
    metrics: {
      total,
      completed,
      failed,
      pending,
      draft,
      downloadable,
      templateShots,
      mockImages,
      readyShots,
      directDeliverable: decisionCounts.deliverable,
      reviewRequired: decisionCounts.review,
      rerunRequired: decisionCounts.rerun,
      blockedOutputs: decisionCounts.blocked,
      styleCoverage,
      averageShotScore,
      averageCommercialScore,
      qualityCheckRate,
      outputAuditRate,
      commercialReadyRate,
    },
  };
}

export function buildProductRerunPlan(projectOrShowcase = {}, options = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const threshold = Number(options.threshold) || 78;
  const items = (Array.isArray(showcase.shots) ? showcase.shots : [])
    .map((shot, index) => {
      const quality = evaluateProductShotQuality(shot, showcase);
      const reasons = [...quality.issues, ...quality.warnings];
      const needsRerun = shot.status === 'failed'
        || !quality.downloadable
        || quality.hasMockImage
        || quality.score < threshold
        || quality.checks.some(check => !check.passed);
      if (!needsRerun) return null;
      const isLineArt = LINE_ART_VISUAL_STYLE_IDS.includes(shot.visualStylePresetId);
      const isIllustration = ILLUSTRATION_VISUAL_STYLE_IDS.includes(shot.visualStylePresetId);
      return {
        shotId: shot.id,
        index: index + 1,
        title: shot.title || getProductImageShotType(shot.typeId).title,
        currentStatus: shot.status || 'draft',
        qualityScore: quality.score,
        reasons,
        recommendedModel: showcase.imageModelCustom || showcase.imageModel || DEFAULT_PRODUCT_IMAGE_MODEL,
        promptPatch: [
          'keep the product shape, packaging and scale consistent',
          isLineArt ? 'pure black and white line art, no photorealistic shading' : '',
          isIllustration ? 'clear 2D illustration language, avoid 3D render and realistic camera lighting' : '',
          'full product visible, no readable text, no watermark, no fake logo',
        ].filter(Boolean).join(', '),
        negativePatch: [
          'cropped product',
          'distorted packaging',
          'misspelled label',
          'watermark',
          'fake logo',
          isLineArt ? 'photorealistic render, gray wash, color fill' : '',
          isIllustration ? '3d render, realistic reflections, lens blur' : '',
        ].filter(Boolean).join(', '),
      };
    })
    .filter(Boolean);
  return {
    ready: items.length === 0,
    threshold,
    items,
    summary: items.length
      ? `建议重跑 ${items.length} 张，优先处理失败、占位图、文字风险和风格跑偏。`
      : '当前没有必须重跑的商品图。',
  };
}

function getProductBatchModelMode(model = '') {
  const value = toText(model);
  if (/^imge-2$/i.test(value) || /low/i.test(value)) {
    return {
      id: 'low_cost',
      label: '低价版',
      tone: 'emerald',
      note: '适合批量初稿和样片包',
    };
  }
  if (/gpt_image_2|official|rhart-image-g-2-official/i.test(value)) {
    return {
      id: 'quality',
      label: '稳定版',
      tone: 'sky',
      note: '适合精选图和客户交付前重跑',
    };
  }
  return {
    id: 'custom',
    label: value ? '自定义' : '未选择',
    tone: 'amber',
    note: value ? '按当前模型配置执行' : '先选择商品图模型',
  };
}

function toNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function buildProductBatchSafetyPlanForSummary(showcase = {}, summary = {}, options = {}) {
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  const modelMode = summary.modelMode || getProductBatchModelMode(summary.model);
  const maxBatchSize = toNumber(options.maxBatchSize, modelMode.id === 'low_cost' ? 12 : 8);
  const maxQueueSize = toNumber(options.maxQueueSize, 24);
  const promptThreshold = toNumber(options.promptThreshold, 80);
  const queueStatus = options.queueStatus || {};
  const activeQueueCount = toNumber(queueStatus.pending, 0) + toNumber(queueStatus.running, 0);
  const defaultTargetIds = summary.groups?.missingIds?.length
    ? summary.groups.missingIds
    : summary.groups?.rerunIds?.length
      ? summary.groups.rerunIds
      : shots
        .filter(shot => shot.status !== 'pending' && shot.status !== 'running')
        .map(shot => shot.id);
  const requestedIds = Array.isArray(options.targetShotIds) && options.targetShotIds.length
    ? options.targetShotIds
    : defaultTargetIds;
  const targetIdSet = new Set(requestedIds.filter(Boolean));
  const targetShots = shots.filter(shot => targetIdSet.has(shot.id));
  const promptReports = targetShots.map(shot => ({
    id: shot.id,
    title: shot.title || getProductImageShotType(shot.typeId).title,
    ...evaluateProductPromptQuality(showcase, shot),
  }));
  const weakPrompts = promptReports.filter(item => !item.ready || item.score < promptThreshold);
  const reviewRiskShots = targetShots
    .map(shot => ({
      id: shot.id,
      title: shot.title || getProductImageShotType(shot.typeId).title,
      benchmark: getProductShotBenchmarkProfile(shot),
    }))
    .filter(item => item.benchmark.status === 'review_required');
  const blockedBy = [];
  const warnings = [];
  const checks = [];
  const addCheck = (id, label, passed, detail, level = 'block') => {
    const check = { id, label, passed: !!passed, detail, level };
    checks.push(check);
    if (!check.passed && level === 'block') blockedBy.push(check);
    if (!check.passed && level === 'warn') warnings.push(check);
    return check;
  };

  addCheck(
    'brief',
    '商品 Brief',
    !(summary.blockedBy || []).length,
    (summary.blockedBy || []).length ? `缺少 ${(summary.blockedBy || []).join('、')}` : '商品名称、品类和卖点已补齐'
  );
  addCheck(
    'target_count',
    '单批数量',
    targetShots.length > 0 && targetShots.length <= maxBatchSize,
    targetShots.length
      ? `本批 ${targetShots.length} 张，上限 ${maxBatchSize} 张`
      : '没有可入队的商品图'
  );
  addCheck(
    'queue_capacity',
    '队列容量',
    activeQueueCount + targetShots.length <= maxQueueSize,
    `当前队列 ${activeQueueCount} 个，本批后 ${activeQueueCount + targetShots.length}/${maxQueueSize}`
  );
  addCheck(
    'no_running_batch',
    '运行中任务',
    !(summary.groups?.pendingIds || []).length,
    (summary.groups?.pendingIds || []).length
      ? `仍有 ${summary.groups.pendingIds.length} 张处于队列中`
      : '没有未完成的商品图任务'
  );
  addCheck(
    'model_selected',
    '模型选择',
    !!toText(summary.model),
    toText(summary.model) ? `当前模型：${summary.model}` : '未选择商品图模型'
  );
  addCheck(
    'prompt_quality',
    'Prompt 质量',
    weakPrompts.length === 0,
    weakPrompts.length
      ? `${weakPrompts.length} 张低于 ${promptThreshold} 分，入队前会自动补强 Prompt`
      : '目标 Prompt 已达到批量生成标准',
    'warn'
  );
  addCheck(
    'benchmark_review',
    '样例风险',
    reviewRiskShots.length === 0,
    reviewRiskShots.length
      ? `${reviewRiskShots.length} 张属于实测需复核模板，成图后先人工验收`
      : '目标模板没有额外实测复核标记',
    'warn'
  );

  const safeToQueue = blockedBy.length === 0;
  const status = safeToQueue ? (warnings.length ? 'review' : 'ready') : 'blocked';
  const recommendedAction = !safeToQueue
    ? blockedBy.some(item => item.id === 'target_count' && targetShots.length > maxBatchSize)
      ? `本批 ${targetShots.length} 张超过上限 ${maxBatchSize} 张，建议拆成小批次生成。`
      : blockedBy[0]?.detail || '批量安全阀阻止本次入队。'
    : warnings.length
      ? '可以入队，但成图后需要按风险提示复核。'
      : '可以安全入队。';

  return {
    version: 1,
    safeToQueue,
    status,
    targetShotIds: targetShots.map(shot => shot.id),
    targetCount: targetShots.length,
    maxBatchSize,
    maxQueueSize,
    activeQueueCount,
    projectedQueueCount: activeQueueCount + targetShots.length,
    blockedBy,
    warnings,
    checks,
    weakPrompts: weakPrompts.map(item => ({
      id: item.id,
      title: item.title,
      score: item.score,
    })),
    reviewRiskShots: reviewRiskShots.map(item => ({
      id: item.id,
      title: item.title,
      benchmarkStatus: item.benchmark.status,
    })),
    recommendedAction,
  };
}

export function buildProductBatchActionSummary(projectOrShowcase = {}, options = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  const threshold = Number(options.threshold) || 78;
  const outputReport = evaluateProductOutputs(showcase);
  const rerunPlan = buildProductRerunPlan(showcase, { threshold });
  const missingIds = [];
  const failedIds = [];
  const pendingIds = [];
  const readyIds = [];
  const lowQualityIds = [];
  const mockIds = [];
  const rerunIds = [];
  const shotSummaries = shots.map((shot, index) => {
    const quality = evaluateProductShotQuality(shot, showcase);
    const status = toText(shot.status) || 'draft';
    const hasImage = !!toText(shot.imageUrl);
    if (status === 'pending' || status === 'running') pendingIds.push(shot.id);
    if (status === 'failed') failedIds.push(shot.id);
    if (!hasImage && status !== 'pending' && status !== 'running') missingIds.push(shot.id);
    if (quality.ready) readyIds.push(shot.id);
    if (quality.hasMockImage) mockIds.push(shot.id);
    if (quality.score < threshold) lowQualityIds.push(shot.id);
    if (rerunPlan.items.some(item => item.shotId === shot.id)) rerunIds.push(shot.id);
    return {
      id: shot.id,
      index: index + 1,
      title: shot.title || getProductImageShotType(shot.typeId).title,
      status,
      score: quality.score,
      ready: quality.ready,
      issues: quality.issues,
      warnings: quality.warnings,
    };
  });
  const missingBrief = [
    !toText(showcase.productName) ? '商品名称' : '',
    !toText(showcase.category) ? '品类' : '',
    !toText(showcase.sellingPoints) ? '卖点' : '',
  ].filter(Boolean);
  const model = showcase.imageModelCustom || showcase.imageModel || DEFAULT_PRODUCT_IMAGE_MODEL;
  const modelMode = getProductBatchModelMode(model);
  const canGenerate = missingBrief.length === 0 && shots.length > 0 && pendingIds.length === 0;
  const nextAction = !shots.length
    ? '先生成展示方案'
    : missingBrief.length
      ? `补齐 ${missingBrief.join('、')}`
      : pendingIds.length
        ? `等待 ${pendingIds.length} 张队列任务完成`
        : missingIds.length
          ? `生成 ${missingIds.length} 张缺图`
          : rerunIds.length
            ? `重跑 ${rerunIds.length} 张风险图`
            : '可整理交付包';
  const rerunBriefLines = rerunPlan.items.map(item => [
    `#${item.index} ${item.title}`,
    `score: ${item.qualityScore}`,
    `reasons: ${item.reasons.slice(0, 3).join('; ')}`,
    `prompt patch: ${item.promptPatch}`,
    `negative patch: ${item.negativePatch}`,
  ].join('\n'));

  const summary = {
    ready: canGenerate && missingIds.length === 0 && rerunIds.length === 0,
    canGenerate,
    threshold,
    model,
    modelMode,
    nextAction,
    blockedBy: missingBrief,
    groups: {
      missingIds,
      failedIds,
      pendingIds,
      readyIds,
      lowQualityIds,
      mockIds,
      rerunIds,
    },
    metrics: {
      ...outputReport.metrics,
      rerunCandidates: rerunIds.length,
      missing: missingIds.length,
      lowQuality: lowQualityIds.length,
    },
    shotSummaries,
    rerunBrief: rerunBriefLines.join('\n\n') || '当前没有必须重跑的商品图。',
  };
  summary.safety = buildProductBatchSafetyPlanForSummary(showcase, summary, options);
  return summary;
}

export function buildProductBatchSafetyPlan(projectOrShowcase = {}, options = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const summary = options.summary || buildProductBatchActionSummary(showcase, options);
  return buildProductBatchSafetyPlanForSummary(showcase, summary, options);
}

export function buildProductDisplayDecisionBoard(projectOrShowcase = {}, options = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  const outputReport = options.outputReport || evaluateProductOutputs(showcase);
  const reportById = new Map((outputReport.shotReports || []).map(report => [report.shotId, report]));
  const buckets = {
    showcase: {
      id: 'showcase',
      label: '推荐展示',
      tone: 'emerald',
      description: '适合放到接单橱窗、作品集或第一屏给客户看。',
      items: [],
    },
    download: {
      id: 'download',
      label: '可直接下载交付',
      tone: 'sky',
      description: '有真实成图且可下载，可用于打包给客户。',
      items: [],
    },
    rerun: {
      id: 'rerun',
      label: '建议重跑',
      tone: 'amber',
      description: '质量分、文字风险、占位图或模型实测风险不够稳。',
      items: [],
    },
    hide: {
      id: 'hide',
      label: '不建议给客户看',
      tone: 'rose',
      description: '失败、阻断、缺图或疑似占位图，先隐藏。',
      items: [],
    },
  };

  shots.forEach((shot, index) => {
    const quality = reportById.get(shot.id) || evaluateProductShotQuality(shot, showcase);
    const decisionLevel = quality.deliveryDecision?.level || 'blocked';
    const commercialStatus = quality.commercialDecision?.status || 'not_recommended';
    const entry = {
      shotId: shot.id,
      index: index + 1,
      title: shot.title || getProductImageShotType(shot.typeId).title,
      imageUrl: shot.archivedImageUrl || shot.imageUrl || '',
      originalImageUrl: shot.imageUrl || '',
      archiveStatus: shot.imageArchiveStatus || '',
      status: toText(shot.status) || 'draft',
      score: quality.score || 0,
      qualityLabel: quality.label || '',
      deliveryDecision: quality.deliveryDecision,
      commercialDecision: quality.commercialDecision,
      fileName: quality.downloadable ? getProductOutputFileName(showcase, shot, index) : '',
      nextAction: decisionLevel === 'deliverable'
        ? '可加入接单展示'
        : decisionLevel === 'review'
          ? '人工复核后再决定是否展示'
          : decisionLevel === 'rerun'
            ? '建议加入重跑队列'
            : '先隐藏，不给客户看',
      reasons: [...(quality.issues || []), ...(quality.warnings || [])].slice(0, 3),
    };

    if (commercialStatus === 'showcase_ready' && decisionLevel === 'deliverable') {
      buckets.showcase.items.push(entry);
    }
    if (quality.downloadable && !quality.hasMockImage && ['deliverable', 'review'].includes(decisionLevel)) {
      buckets.download.items.push(entry);
    }
    if (decisionLevel === 'rerun' || quality.hasMockImage || quality.score < (options.rerunThreshold || 78)) {
      buckets.rerun.items.push(entry);
    }
    if (!quality.downloadable || decisionLevel === 'blocked' || commercialStatus === 'not_recommended') {
      buckets.hide.items.push(entry);
    }
  });

  for (const bucket of Object.values(buckets)) {
    bucket.items = uniqueById(bucket.items).sort((a, b) => b.score - a.score);
    bucket.count = bucket.items.length;
  }
  const total = shots.length;
  const counts = Object.fromEntries(Object.values(buckets).map(bucket => [bucket.id, bucket.count]));
  const nextAction = total === 0
    ? '先生成商品图方案'
    : buckets.showcase.count >= Math.min(6, total)
      ? '优先导出橱窗和客户作品集'
      : buckets.rerun.count
        ? `先重跑 ${buckets.rerun.count} 张风险图`
        : buckets.download.count
          ? '下载可交付成图并整理作品库'
          : '先生成缺图或补齐 Prompt';

  return {
    version: 1,
    ready: buckets.showcase.count >= Math.min(4, Math.max(1, total)),
    total,
    counts,
    buckets,
    nextAction,
    summary: `推荐展示 ${counts.showcase} 张，可下载 ${counts.download} 张，建议重跑 ${counts.rerun} 张，不建议展示 ${counts.hide} 张。`,
  };
}

export function buildProductImagePortfolioLibrary(projectOrShowcase = {}, options = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  const outputReport = options.outputReport || evaluateProductOutputs(showcase);
  const reportById = new Map((outputReport.shotReports || []).map(report => [report.shotId, report]));
  const categoryOrder = ['marketplace', 'poster', 'photography', 'cinematic', 'illustration', 'line_art', 'fashion', 'other'];
  const categories = Object.fromEntries(categoryOrder.map(id => [id, {
    id,
    ...PRODUCT_PORTFOLIO_CATEGORY_META[id],
    items: [],
    count: 0,
  }]));

  shots.forEach((shot, index) => {
    const quality = reportById.get(shot.id) || evaluateProductShotQuality(shot, showcase);
    if (!quality.downloadable || quality.hasMockImage) return;
    const shotType = getProductImageShotType(shot.typeId);
    const categoryId = getShotStyleCategory(shot, quality);
    const category = categories[categoryId] || categories.other;
    const item = {
      shotId: shot.id,
      index: index + 1,
      title: shot.title || shotType.title,
      categoryId: category.id,
      categoryLabel: category.label,
      imageUrl: shot.archivedImageUrl || shot.imageUrl || '',
      originalImageUrl: shot.imageUrl || '',
      archiveStatus: shot.imageArchiveStatus || '',
      prompt: shot.prompt || '',
      negativePrompt: shot.neg || '',
      model: shot.model || showcase.imageModelCustom || showcase.imageModel || DEFAULT_PRODUCT_IMAGE_MODEL,
      styleId: shot.styleId || shotType.styleId,
      visualStylePresetId: shot.visualStylePresetId || '',
      promptTemplateId: shot.promptTemplateId || '',
      channel: shot.channel || shotType.channel,
      purpose: shot.samplePackRole || shot.channel || shotType.channel,
      size: shot.size || shotType.size,
      status: shot.status || 'completed',
      qualityScore: quality.score || 0,
      commercialStatus: quality.commercialDecision?.status || '',
      deliveryLevel: quality.deliveryDecision?.level || '',
      generatedAt: shot.completedAt || shot.updatedAt || showcase.updatedAt || '',
      fileName: getProductOutputFileName(showcase, shot, index),
    };
    item.decisionTags = getPortfolioItemDecisionTags(item);
    item.searchText = uniqueItems([
      item.title,
      item.categoryLabel,
      item.model,
      item.promptTemplateId,
      item.visualStylePresetId,
      item.channel,
      item.purpose,
    ]).join(' ');
    category.items.push(item);
  });

  for (const category of Object.values(categories)) {
    category.items.sort((a, b) => b.qualityScore - a.qualityScore);
    category.count = category.items.length;
  }
  const activeCategories = categoryOrder.map(id => categories[id]).filter(category => category.count > 0);
  const items = activeCategories.flatMap(category => category.items);
  const filters = buildProductPortfolioFilterModel(items, activeCategories);
  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    productName: showcase.productName || '',
    total: items.length,
    ready: items.length > 0,
    categories: activeCategories,
    allCategories: categoryOrder.map(id => categories[id]),
    items,
    filters,
    suggestedShowcaseItems: items
      .filter(item => item.commercialStatus === 'showcase_ready' || item.deliveryLevel === 'deliverable')
      .slice(0, 12),
    summary: items.length
      ? `作品库已收录 ${items.length} 张成图，覆盖 ${activeCategories.length} 类风格。`
      : '暂无可收录成图，先生成或重跑真实商品图。',
  };
}

export function estimateProductBatchCost(projectOrShowcase = {}, options = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const summary = options.summary || buildProductBatchActionSummary(showcase, options);
  const mode = options.mode || (summary.groups.missingIds.length ? 'missing' : summary.groups.rerunIds.length ? 'rerun' : 'all');
  const candidateCount = mode === 'missing'
    ? summary.groups.missingIds.length
    : mode === 'rerun'
      ? summary.groups.rerunIds.length
      : mode === 'failed'
        ? summary.groups.failedIds.length
        : Math.max(summary.groups.missingIds.length, summary.groups.rerunIds.length, summary.metrics.total || 0);
  const retryCandidates = uniqueItems([
    ...summary.groups.failedIds,
    ...summary.groups.rerunIds,
    ...summary.groups.mockIds,
  ]).length;
  const modelMode = summary.modelMode || getProductBatchModelMode(summary.model);
  const recommendedBatchSize = modelMode.id === 'low_cost' ? 10 : 6;
  const estimatedJobs = Math.max(0, candidateCount);
  const estimatedAttempts = estimatedJobs + Math.ceil(retryCandidates * 0.35);
  const batches = estimatedJobs ? Math.ceil(estimatedJobs / recommendedBatchSize) : 0;
  const retryPlan = {
    enabled: retryCandidates > 0,
    maxAutoRetries: modelMode.id === 'low_cost' ? 2 : 1,
    targetShotIds: uniqueItems([...summary.groups.failedIds, ...summary.groups.rerunIds, ...summary.groups.mockIds]),
    reason: retryCandidates
      ? `失败、风险或占位图共 ${retryCandidates} 张，建议自动重试后再人工复核。`
      : '当前没有需要自动重试的商品图。',
  };

  return {
    version: 1,
    model: summary.model,
    modelMode,
    mode,
    estimatedJobs,
    estimatedAttempts,
    retryCandidates,
    recommendedBatchSize,
    estimatedBatches: batches,
    safeToRun: !!summary.canGenerate && (summary.safety?.safeToQueue ?? true),
    blockedBy: summary.blockedBy || [],
    retryPlan,
    note: modelMode.id === 'low_cost'
      ? '当前为 imge-2 低价批量模式，适合先跑样片和批量初稿；真实费用以供应商后台为准。'
      : '当前为非低价或自定义模型，建议小批量验证后再扩大；真实费用以供应商后台为准。',
    nextAction: !summary.canGenerate
      ? (summary.blockedBy?.length ? `先补齐 ${summary.blockedBy.join('、')}` : '先生成商品图方案')
      : estimatedJobs
        ? `建议分 ${batches} 批执行，每批不超过 ${recommendedBatchSize} 张。`
        : '暂无需要入队的商品图。',
  };
}

export function getProductOutputFileName(showcase = {}, shot = {}, index = 0) {
  const rawName = [
    toText(showcase.productName) || '商品图',
    toText(shot.title) || getProductImageShotType(shot.typeId).title,
    toText(shot.size) || getProductImageShotType(shot.typeId).size,
    String(index + 1).padStart(2, '0'),
  ].join('_');
  const safeName = rawName
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 120)
    .replace(/[._-]+$/g, '');
  return `${safeName || '商品图成品'}.png`;
}

export function buildProductClientPerspectiveReport(projectOrShowcase = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  const outputReport = evaluateProductOutputs(showcase);

  const shotPerspectives = shots.map(shot => {
    const quality = evaluateProductShotQuality(shot, showcase);
    const clientChecks = quality.clientChecks || [];
    const passedCount = clientChecks.filter(c => c.passed).length;
    const failedChecks = clientChecks.filter(c => !c.passed);

    const tierId = passedCount === 3 ? 'excellent' : passedCount >= 2 ? 'good' : 'needs_work';
    const tierLabel = { excellent: '客户优选', good: '可接单', needs_work: '需优化' }[tierId];

    const suggestions = failedChecks.map(c => {
      if (c.id === 'visual_appeal') return '增加构图、光影、氛围等视觉描述，提升画面冲击力';
      if (c.id === 'brief_fidelity') return '在 Prompt 中明确包含产品名称和关键特征，确保客户能认出自己的产品';
      if (c.id === 'platform_fit') return '根据目标平台（淘宝/小红书/抖音等）添加对应风格关键词';
      return c.issue;
    });

    return {
      shotId: shot.id,
      title: shot.title || getProductImageShotType(shot.typeId).title,
      clientScore: quality.clientScore || 0,
      clientTier: tierId,
      clientTierLabel: tierLabel,
      clientChecks,
      passedCount,
      totalCount: clientChecks.length,
      suggestions,
      readyForClient: tierId !== 'needs_work',
    };
  });

  const excellentCount = shotPerspectives.filter(p => p.clientTier === 'excellent').length;
  const goodCount = shotPerspectives.filter(p => p.clientTier === 'good').length;
  const needsWorkCount = shotPerspectives.filter(p => p.clientTier === 'needs_work').length;
  const totalCount = shotPerspectives.length;
  const averageClientScore = totalCount
    ? Math.round(shotPerspectives.reduce((sum, p) => sum + p.clientScore, 0) / totalCount)
    : 0;
  const clientReadyRate = totalCount
    ? Math.round(((excellentCount + goodCount) / totalCount) * 100)
    : 0;

  const topIssues = shotPerspectives
    .flatMap(p => p.clientChecks.filter(c => !c.passed).map(c => ({ issue: c.issue || c.label, shotTitle: p.title })))
    .slice(0, 6);

  const overallTier = clientReadyRate >= 85 ? 'excellent' : clientReadyRate >= 60 ? 'good' : 'needs_work';
  const overallLabel = {
    excellent: '整体客户视角优秀，可直接用于接单展示',
    good: '大部分成图客户视角合格，少量需优化后即可接单',
    needs_work: '客户视角较弱，建议先优化 Prompt 再批量出图',
  }[overallTier];

  return {
    overallTier,
    overallLabel,
    averageClientScore,
    clientReadyRate,
    tierCounts: {
      excellent: excellentCount,
      good: goodCount,
      needsWork: needsWorkCount,
      total: totalCount,
    },
    shotPerspectives,
    topIssues,
    summary: totalCount === 0
      ? '暂无商品图，先生成展示方案'
      : needsWorkCount === 0
        ? '所有成图客户视角达标，可直接接单'
        : `${needsWorkCount} 张成图客户视角需优化，优先处理视觉吸引力、产品还原度和平台适配`,
  };
}

export function buildProductOptimizationSuggestions(projectOrShowcase = {}) {
  const report = buildProductClientPerspectiveReport(projectOrShowcase);
  if (report.overallTier === 'excellent') return { suggestions: [], autoApplicable: false, summary: '客户视角已优秀，无需优化' };

  const suggestions = [];
  const failedChecks = {};

  for (const sp of report.shotPerspectives) {
    for (const check of sp.clientChecks) {
      if (!check.passed) {
        if (!failedChecks[check.id]) {
          failedChecks[check.id] = { id: check.id, label: check.label, issue: check.issue, shotIds: [], shotTitles: [] };
        }
        failedChecks[check.id].shotIds.push(sp.shotId);
        failedChecks[check.id].shotTitles.push(sp.title);
      }
    }
  }

  const VISUAL_APPEAL_APPENDS = [
    'cinematic lighting', 'professional composition', 'depth of field',
    'color palette', 'dramatic atmosphere', 'magazine quality',
    'golden hour', 'rule of thirds', 'bokeh background',
  ];
  const PLATFORM_KEYWORDS = {
    taobao: 'ecommerce, white background, packshot, detail page, listing',
    jd: 'ecommerce, white background, packshot, premium, studio lighting',
    xiaohongshu: 'social media, lifestyle, flat lay, aesthetic, 种草推荐',
    douyin: 'social media, trendy, viral, 短视频封面',
    amazon: 'amazon, ecommerce, white background, listing, compliance',
  };

  for (const [, check] of Object.entries(failedChecks)) {
    if (check.id === 'visual_appeal') {
      const appendKeywords = VISUAL_APPEAL_APPENDS.slice(0, 3).join(', ');
      suggestions.push({
        id: 'visual_appeal',
        label: '视觉吸引力',
        priority: 'high',
        affectedShots: check.shotTitles,
        issue: check.issue,
        action: `在 Prompt 末尾追加视觉关键词：${appendKeywords}`,
        autoAppend: `, ${appendKeywords}`,
        autoApplicable: true,
      });
    } else if (check.id === 'brief_fidelity') {
      suggestions.push({
        id: 'brief_fidelity',
        label: '产品还原度',
        priority: 'high',
        affectedShots: check.shotTitles,
        issue: check.issue,
        action: '在 Prompt 开头明确写入产品名称和核心卖点关键词',
        autoAppend: null,
        autoApplicable: false,
      });
    } else if (check.id === 'platform_fit') {
      const showcase = resolveProductShowcase(projectOrShowcase);
      const platformId = toText(showcase.platform || '');
      const platformKeywords = PLATFORM_KEYWORDS[platformId] || 'ecommerce, social media, advertising';
      suggestions.push({
        id: 'platform_fit',
        label: '平台适配',
        priority: 'medium',
        affectedShots: check.shotTitles,
        issue: check.issue,
        action: `追加平台关键词：${platformKeywords}`,
        autoAppend: `, ${platformKeywords}`,
        autoApplicable: true,
      });
    }
  }

  suggestions.sort((a, b) => (a.priority === 'high' ? -1 : 1));

  const hasAutoApplicable = suggestions.some(s => s.autoApplicable);
  const summary = suggestions.length === 0
    ? '客户视角已达标'
    : `${suggestions.length} 项优化建议，${hasAutoApplicable ? '部分可一键应用' : '需手动调整'}`;

  return { suggestions, autoApplicable: hasAutoApplicable, summary };
}
