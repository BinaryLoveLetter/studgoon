import {
  DEFAULT_PRODUCT_PLATFORM_ID,
  PRODUCT_PROMPT_KNOWLEDGE_VERSION,
  buildProductNegativePrompt,
  getProductPlatformGuide,
  getResolvedProductCategoryTemplate,
} from './ProductPromptKnowledgeBase.js';
import {
  DEFAULT_PRODUCT_IMAGE_MODEL,
  PRODUCT_PROMPT_TEMPLATES,
  getProductPromptTemplate,
} from './ProductPromptTemplates.js';
import {
  DEFAULT_PRODUCT_VISUAL_STYLE_ID,
  getProductVisualStylePreset,
} from './ProductVisualStylePresets.js';
import {
  PRODUCT_IMAGE_SHOT_TYPES,
  PRODUCT_IMAGE_STYLES,
  getProductImageShotType,
  getProductImageStyle,
} from './ProductImageCatalog.js';
import {
  applyProductPromptOptimization,
  buildProductImagePrompt,
  buildProductPromptQualityReportForShowcase,
  evaluateProductPromptQuality,
} from './ProductPromptEngine.js';
import {
  PRODUCT_IMAGE_BENCHMARK_VERSION,
  getProductShotBenchmarkProfile,
} from './ProductBenchmark.js';
export {
  applyProductPromptOptimization,
  buildProductImagePrompt,
  evaluateProductPromptQuality,
  optimizeProductShowcasePrompts,
} from './ProductPromptEngine.js';
import {
  applyProductShowcaseExample,
  getProductSamplePack,
} from './ProductShowcaseExamples.js';
import {
  PRODUCT_SERVICE_POSTER_TEMPLATES,
  applyProductServicePosterTemplate,
  buildProductClientDeliveryPackage as buildDeliveryPackageForAcceptance,
  buildProductServicePoster,
  getProductPortfolioPreset,
} from './ProductDelivery.js';
import {
  evaluateProductOutputs as evaluateProductOutputsForAcceptance,
} from './ProductQuality.js';

export {
  PRODUCT_IMAGE_BENCHMARK_CASES,
  PRODUCT_IMAGE_BENCHMARK_VERSION,
  getProductImageBenchmarkSummary,
  getProductPromptTemplateBenchmark,
  getProductShotBenchmarkProfile,
} from './ProductBenchmark.js';

export {
  PRODUCT_IMAGE_SHOT_TYPES,
  PRODUCT_IMAGE_STYLES,
  getProductImageShotType,
  getProductImageStyle,
};

export {
  PRODUCT_PORTFOLIO_PRESETS,
  PRODUCT_SERVICE_PACKAGES,
  PRODUCT_SERVICE_POSTER_TEMPLATES,
  PRODUCT_SERVICE_POSTER_THEMES,
  applyProductServicePosterTemplate,
  buildProductClientDeliveryPackage,
  buildProductDeliveryManifest,
  buildProductPortfolioSelection,
  buildProductServiceOffer,
  buildProductServicePoster,
  getProductPortfolioPreset,
  getProductServicePosterTemplate,
  getProductServicePosterTheme,
  renderProductClientDeliveryMarkdown,
} from './ProductDelivery.js';

export {
  buildProductBatchActionSummary,
  buildProductBatchSafetyPlan,
  buildProductRerunPlan,
  evaluateProductOutputs,
  evaluateProductShotQuality,
  getProductOutputFileName,
} from './ProductQuality.js';

export const PRODUCT_REAL_SAMPLE_LIBRARY = [
  {
    packId: 'skincare_client_demo',
    localDir: 'test-results/product-portfolio-imge-2-low/20260511-portfolio-all/skincare_client_demo',
    coverFile: '03-portfolio_hero.png',
    previewFiles: ['01-platform_main.png', '02-social_seed.png', '03-portfolio_hero.png', '04-detail_texture.png'],
    tags: ['护肤品', '小红书', '主图', '海报', '插画/线稿'],
    bestFor: '护肤、美妆、香氛类接单展示',
  },
  {
    packId: 'fragrance_luxury_demo',
    localDir: 'test-results/product-portfolio-imge-2-low/20260511-portfolio-all/fragrance_luxury_demo',
    coverFile: '01-portfolio_hero.png',
    previewFiles: ['01-portfolio_hero.png', '02-ad_poster.png', '03-platform_main.png', '08-style_compare.png'],
    tags: ['香水', '高级广告', '暗调', '水彩', '线稿'],
    bestFor: '香水、香薰、礼盒和高客单商品',
  },
  {
    packId: 'electronics_marketplace_demo',
    localDir: 'test-results/product-portfolio-imge-2-low/20260511-portfolio-all/electronics_marketplace_demo',
    coverFile: '03-ad_poster.png',
    previewFiles: ['01-platform_main.png', '02-bundle.png', '03-ad_poster.png', '08-structure_line.png'],
    tags: ['数码', '电商主图', '结构线稿', '科技感'],
    bestFor: '耳机、配件、智能硬件和详情页',
  },
  {
    packId: 'food_social_demo',
    localDir: 'test-results/product-portfolio-imge-2-low/20260511-portfolio-all/food_social_demo',
    coverFile: '01-social_seed.png',
    previewFiles: ['01-social_seed.png', '02-platform_main.png', '03-short_video_cover.png', '07-style_compare.png'],
    tags: ['食品饮品', '种草图', '抖音封面', '节日氛围'],
    bestFor: '咖啡、饮品、零食和食品礼盒',
  },
  {
    packId: 'jewelry_premium_demo',
    localDir: 'test-results/product-portfolio-imge-2-low/20260511-portfolio-all/jewelry_premium_demo',
    coverFile: '01-portfolio_hero.png',
    previewFiles: ['01-portfolio_hero.png', '02-platform_main.png', '04-detail_texture.png', '08-structure_line.png'],
    tags: ['珠宝', '首饰', '高级光影', '结构线稿'],
    bestFor: '首饰、珠宝、银饰和礼品展示',
  },
];

export function getProductRealSampleLibrary() {
  return PRODUCT_REAL_SAMPLE_LIBRARY;
}

export function getProductRealSampleLibraryEntry(packId) {
  return PRODUCT_REAL_SAMPLE_LIBRARY.find(entry => entry.packId === packId) || PRODUCT_REAL_SAMPLE_LIBRARY[0];
}

export function getProductRealSampleAssetUrl(entry = {}, fileName = '') {
  const relative = [entry.localDir || '', fileName || entry.coverFile || '']
    .filter(Boolean)
    .join('/');
  return `/${relative}`;
}

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function toText(value) {
  return String(value ?? '').trim();
}

export function createDefaultProductShowcase() {
  return {
    productName: '',
    category: '',
    categoryTemplateId: '',
    platformId: DEFAULT_PRODUCT_PLATFORM_ID,
    brandStyle: '高级、干净、真实商业摄影',
    audience: '',
    sellingPoints: '',
    packageDetails: '',
    colorPalette: '',
    referenceImageUrl: '',
    referenceImageName: '',
    serviceTitle: 'AI 商品图定制出图',
    serviceSubtitle: '主图、海报、详情页、社媒封面一站式生成',
    serviceOffer: '我提供什么',
    serviceDeliverables: '电商白底主图, 高级广告海报, 小红书种草图, 详情页卖点图, 材质特写, 套装组合图',
    serviceProcess: '提供商品资料, 确认风格方向, 批量生成初稿, 精修筛选交付',
    serviceProof: '适合淘宝/京东/小红书/抖音接单展示',
    serviceCallToAction: '发送商品图和需求，快速生成展示方案',
    servicePosterTheme: 'clean_studio',
    servicePosterTemplateId: PRODUCT_SERVICE_POSTER_TEMPLATES[0].id,
    samplePackId: 'skincare_client_demo',
    portfolioPresetId: 'starter_service_pack',
    promptTemplateId: PRODUCT_PROMPT_TEMPLATES[0].id,
    visualStylePresetId: DEFAULT_PRODUCT_VISUAL_STYLE_ID,
    imageModel: DEFAULT_PRODUCT_IMAGE_MODEL,
    imageModelCustom: '',
    showcaseExampleId: '',
    shots: [],
    selectedShotId: '',
    promptKnowledgeVersion: PRODUCT_PROMPT_KNOWLEDGE_VERSION,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function ensureProductShowcase(project) {
  if (!project) return createDefaultProductShowcase();
  if (!project.productShowcase || typeof project.productShowcase !== 'object') {
    project.productShowcase = createDefaultProductShowcase();
  }
  if (!Array.isArray(project.productShowcase.shots)) {
    project.productShowcase.shots = [];
  }
  if (!project.productShowcase.platformId) {
    project.productShowcase.platformId = DEFAULT_PRODUCT_PLATFORM_ID;
  }
  if (!('categoryTemplateId' in project.productShowcase)) {
    project.productShowcase.categoryTemplateId = '';
  }
  const defaults = createDefaultProductShowcase();
  for (const key of [
    'serviceTitle',
    'serviceSubtitle',
    'serviceOffer',
    'serviceDeliverables',
    'serviceProcess',
    'serviceProof',
    'serviceCallToAction',
    'servicePosterTheme',
    'servicePosterTemplateId',
    'samplePackId',
    'portfolioPresetId',
    'promptTemplateId',
    'visualStylePresetId',
    'imageModel',
    'imageModelCustom',
    'showcaseExampleId',
  ]) {
    if (!toText(project.productShowcase[key])) {
      project.productShowcase[key] = defaults[key];
    }
  }
  project.productShowcase.promptKnowledgeVersion = PRODUCT_PROMPT_KNOWLEDGE_VERSION;
  return project.productShowcase;
}

export function applyProductDemoBrief(showcase) {
  const existingImageModel = toText(showcase?.imageModel);
  const existingCustomModel = toText(showcase?.imageModelCustom);
  Object.assign(showcase, {
    productName: '玻尿酸修护精华',
    category: '护肤品',
    categoryTemplateId: 'skincare',
    platformId: 'xiaohongshu',
    brandStyle: '高端、洁净、实验室科技感、轻奢',
    audience: '25-35 岁注重保湿修护的都市女性',
    sellingPoints: '高保湿, 修护屏障, 清爽不黏腻, 透明质酸配方',
    packageDetails: '透明磨砂玻璃瓶, 银色泵头, 浅蓝色标签, 30ml',
    colorPalette: '冰蓝, 银色, 透明玻璃, 白色',
    serviceTitle: 'AI 商品图定制出图',
    serviceSubtitle: '主图、海报、详情页、社媒封面一站式生成',
    serviceOffer: '我做什么',
    serviceDeliverables: '电商白底主图, 高级广告海报, 小红书种草图, 详情页卖点图, 材质特写, 套装组合图',
    serviceProcess: '提供商品资料, 确认风格方向, 批量生成初稿, 精修筛选交付',
    serviceProof: '适合淘宝/京东/小红书/抖音接单展示',
    serviceCallToAction: '发送商品图和需求，快速生成展示方案',
    servicePosterTheme: 'clean_studio',
    servicePosterTemplateId: showcase.servicePosterTemplateId || PRODUCT_SERVICE_POSTER_TEMPLATES[0].id,
    samplePackId: 'skincare_client_demo',
    portfolioPresetId: 'starter_service_pack',
    promptTemplateId: 'white_main_clean',
    visualStylePresetId: showcase.visualStylePresetId || DEFAULT_PRODUCT_VISUAL_STYLE_ID,
    imageModel: existingImageModel || DEFAULT_PRODUCT_IMAGE_MODEL,
    imageModelCustom: existingCustomModel,
    showcaseExampleId: 'skincare_repair_serum',
    updatedAt: Date.now(),
  });
  return showcase;
}

export function createProductShot(showcase = {}, typeId, overrides = {}) {
  const shotType = getProductImageShotType(typeId);
  const styleId = overrides.styleId || shotType.styleId;
  const categoryTemplateId = getResolvedProductCategoryTemplate(showcase).id;
  const platformId = getProductPlatformGuide(showcase.platformId).id;
  const shot = {
    id: overrides.id || createId('pshot'),
    typeId: shotType.id,
    title: overrides.title || shotType.title,
    channel: overrides.channel || shotType.channel,
    styleId,
    size: overrides.size || shotType.size,
    prompt: '',
    neg: overrides.neg || buildProductNegativePrompt(showcase, { ...overrides, typeId: shotType.id }),
    status: overrides.status || 'draft',
    imageUrl: overrides.imageUrl || '',
    taskId: overrides.taskId || '',
    extraPrompt: overrides.extraPrompt || '',
    extraNegative: overrides.extraNegative || '',
    promptTemplateId: overrides.promptTemplateId || '',
    templatePrompt: overrides.templatePrompt || '',
    visualStylePresetId: overrides.visualStylePresetId || showcase.visualStylePresetId || DEFAULT_PRODUCT_VISUAL_STYLE_ID,
    categoryTemplateId,
    platformId,
    promptKnowledgeVersion: PRODUCT_PROMPT_KNOWLEDGE_VERSION,
    createdAt: overrides.createdAt || Date.now(),
    updatedAt: Date.now(),
  };
  shot.prompt = overrides.prompt || buildProductImagePrompt(showcase, shot);
  return shot;
}

export function buildDefaultProductShotPlan(showcase = {}) {
  const preset = getProductPortfolioPreset(showcase.portfolioPresetId);
  const sequence = preset.shotTypeIds.length ? preset.shotTypeIds : PRODUCT_IMAGE_SHOT_TYPES.map(type => type.id);
  return sequence.map((typeId, index) => createProductShot(showcase, typeId, {
    id: createId('pshot'),
    title: index >= PRODUCT_IMAGE_SHOT_TYPES.length
      ? `${getProductImageShotType(typeId).title} ${index + 1}`
      : undefined,
  }));
}

export function createProductShotFromPromptTemplate(showcase = {}, templateId, overrides = {}) {
  const template = getProductPromptTemplate(templateId);
  return createProductShot(showcase, template.shotTypeId, {
    ...overrides,
    title: overrides.title || template.name,
    channel: overrides.channel || getProductImageShotType(template.shotTypeId).channel,
    styleId: overrides.styleId || template.styleId,
    size: overrides.size || template.size,
    neg: overrides.neg || buildProductNegativePrompt(showcase, {
      typeId: template.shotTypeId,
      visualStylePresetId: overrides.visualStylePresetId || showcase.visualStylePresetId || DEFAULT_PRODUCT_VISUAL_STYLE_ID,
      extraNegative: template.neg,
    }),
    extraPrompt: overrides.extraPrompt || '',
    promptTemplateId: template.id,
    templatePrompt: template.prompt,
    visualStylePresetId: overrides.visualStylePresetId || showcase.visualStylePresetId || DEFAULT_PRODUCT_VISUAL_STYLE_ID,
  });
}

function createProductSamplePackShot(showcase = {}, item = {}, index = 0) {
  const overrides = {
    title: item.title,
    channel: item.channel,
    styleId: item.styleId,
    size: item.size,
    visualStylePresetId: item.visualStylePresetId || showcase.visualStylePresetId || DEFAULT_PRODUCT_VISUAL_STYLE_ID,
    extraPrompt: item.extraPrompt || '',
  };
  const shot = item.promptTemplateId
    ? createProductShotFromPromptTemplate(showcase, item.promptTemplateId, overrides)
    : createProductShot(showcase, item.typeId || 'hero_white', overrides);
  shot.title = item.title || shot.title;
  shot.samplePackRole = item.role || '';
  shot.samplePackIndex = index + 1;
  shot.updatedAt = Date.now();
  shot.prompt = buildProductImagePrompt(showcase, shot);
  shot.neg = buildProductNegativePrompt(showcase, shot);
  return shot;
}

export function applyProductSamplePack(showcase = {}, packId) {
  const pack = getProductSamplePack(packId);
  applyProductShowcaseExample(showcase, pack.exampleId);
  applyProductServicePosterTemplate(showcase, pack.servicePosterTemplateId);
  showcase.samplePackId = pack.id;
  showcase.showcaseExampleId = pack.exampleId;
  showcase.shots = pack.shotPlan.map((item, index) => createProductSamplePackShot(showcase, item, index));
  showcase.selectedShotId = showcase.shots[0]?.id || '';
  showcase.updatedAt = Date.now();
  return showcase;
}

export function createProductStyleComparisonShots(showcase = {}, options = {}) {
  const visualStylePresetIds = options.visualStylePresetIds || [
    'commercial_photo_clean',
    'studio_packshot_high_key',
    'low_key_studio',
    'hard_shadow_graphic_photo',
    'watercolor_illustration',
    'flat_vector_illustration',
    'manga_line_art',
    'product_concept_line_drawing',
    'clean_instruction_line_art',
  ];
  const baseTypeId = options.typeId || 'social_square';
  return visualStylePresetIds.map((visualStylePresetId, index) => {
    const preset = getProductVisualStylePreset(visualStylePresetId);
    const isLineArt = preset.groupId === 'line_art';
    const shot = createProductShot(showcase, isLineArt ? 'hero_white' : baseTypeId, {
      title: `${preset.name}对比`,
      styleId: isLineArt ? 'clean_ecommerce' : 'social_cover',
      visualStylePresetId,
      extraPrompt: 'same product and packaging, style comparison sample, keep product identity consistent, no text',
    });
    shot.samplePackRole = 'style_compare';
    shot.samplePackIndex = index + 1;
    return shot;
  });
}

export function refreshProductShotPrompts(showcase = {}) {
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  for (const shot of shots) {
    shot.visualStylePresetId = showcase.visualStylePresetId || shot.visualStylePresetId || DEFAULT_PRODUCT_VISUAL_STYLE_ID;
    shot.prompt = buildProductImagePrompt(showcase, shot);
    shot.neg = buildProductNegativePrompt(showcase, shot);
    shot.categoryTemplateId = getResolvedProductCategoryTemplate(showcase).id;
    shot.platformId = getProductPlatformGuide(showcase.platformId).id;
    shot.promptKnowledgeVersion = PRODUCT_PROMPT_KNOWLEDGE_VERSION;
    shot.updatedAt = Date.now();
  }
  showcase.updatedAt = Date.now();
  return shots;
}

export function createProductImageTasks(project, options = {}) {
  const showcase = ensureProductShowcase(project);
  const targetIds = new Set(options.shotIds || []);
  const regenerate = !!options.regenerate;
  const model = options.model || showcase.imageModel || DEFAULT_PRODUCT_IMAGE_MODEL;
  const shots = showcase.shots.filter(shot => {
    if (targetIds.size && !targetIds.has(shot.id)) return false;
    if (regenerate) return true;
    return !shot.imageUrl && shot.status !== 'running' && shot.status !== 'pending';
  });

  for (const shot of shots) {
    if (!toText(shot.prompt)) {
      shot.prompt = buildProductImagePrompt(showcase, shot);
    }
    shot.neg = buildProductNegativePrompt(showcase, shot);
    applyProductPromptOptimization(showcase, shot);
    shot.categoryTemplateId = getResolvedProductCategoryTemplate(showcase).id;
    shot.platformId = getProductPlatformGuide(showcase.platformId).id;
    shot.visualStylePresetId = showcase.visualStylePresetId || shot.visualStylePresetId || DEFAULT_PRODUCT_VISUAL_STYLE_ID;
    shot.promptKnowledgeVersion = PRODUCT_PROMPT_KNOWLEDGE_VERSION;
    shot.status = 'pending';
    shot.updatedAt = Date.now();
  }
  showcase.updatedAt = Date.now();

  return shots.map(shot => ({
    type: 'generate-image',
    projId: project?.id,
    productShotId: shot.id,
    source: 'product-showcase',
    prompt: shot.prompt,
    neg: shot.neg || buildProductNegativePrompt(showcase, shot),
    model,
    size: shot.size || '1024x1024',
    referenceImageUrl: showcase.referenceImageUrl || '',
    referenceImages: showcase.referenceImageUrl ? [showcase.referenceImageUrl] : [],
    meta: {
      ...(shot.meta || {}),
      categoryTemplateId: getResolvedProductCategoryTemplate(showcase).id,
      platformId: getProductPlatformGuide(showcase.platformId).id,
      visualStylePresetId: shot.visualStylePresetId || showcase.visualStylePresetId || DEFAULT_PRODUCT_VISUAL_STYLE_ID,
      promptKnowledgeVersion: PRODUCT_PROMPT_KNOWLEDGE_VERSION,
      imageBenchmarkVersion: PRODUCT_IMAGE_BENCHMARK_VERSION,
      imageBenchmark: getProductShotBenchmarkProfile(shot),
      promptTemplateId: shot.promptTemplateId || '',
      promptQualityScore: evaluateProductPromptQuality(showcase, shot).score,
    },
  }));
}

export function buildProductPromptQualityReport(project = {}) {
  const showcase = ensureProductShowcase(project);
  return buildProductPromptQualityReportForShowcase(showcase);
}

export function evaluateProductShowcase(project) {
  const showcase = ensureProductShowcase(project);
  const shots = showcase.shots || [];
  const completed = shots.filter(shot => shot.status === 'completed' && toText(shot.imageUrl)).length;
  const pending = shots.filter(shot => shot.status === 'pending' || shot.status === 'running').length;
  const failed = shots.filter(shot => shot.status === 'failed').length;
  const promptReady = shots.filter(shot => toText(shot.prompt).length >= 80).length;
  const styleCoverage = new Set(shots.map(shot => shot.styleId).filter(Boolean)).size;
  const categoryTemplate = getResolvedProductCategoryTemplate(showcase);
  const briefReady = !!(toText(showcase.productName) && toText(showcase.category) && toText(showcase.sellingPoints));
  const knowledgeReady = categoryTemplate.id !== 'general' && !!toText(showcase.platformId);
  const poster = buildProductServicePoster(showcase);
  const servicePosterReady = poster.deliverables.length >= 4 && poster.process.length >= 3 && !!poster.title;
  const portfolioReady = completed >= Math.min(4, Math.max(1, shots.length)) && styleCoverage >= 3;
  const score = Math.min(100, Math.round(
    (briefReady ? 25 : 0)
    + Math.min(25, shots.length * 4)
    + (shots.length ? (completed / shots.length) * 30 : 0)
    + (shots.length ? (promptReady / shots.length) * 10 : 0)
    + Math.min(10, styleCoverage * 2)
    + (knowledgeReady ? 5 : 0)
    + (servicePosterReady ? 5 : 0)
    - failed * 8
    - pending * 2
  ));

  return {
    ready: portfolioReady && failed === 0,
    score,
    briefReady,
    knowledgeReady,
    servicePosterReady,
    portfolioReady,
    issues: [
      !briefReady ? '商品信息未补齐' : '',
      shots.length === 0 ? '尚未生成商品图方案' : '',
      failed > 0 ? `${failed} 张商品图生成失败` : '',
    ].filter(Boolean),
    warnings: [
      !knowledgeReady ? '建议选择更具体的品类模板和投放平台，以提升 Prompt 稳定性' : '',
      !servicePosterReady ? '建议补齐服务说明图的交付内容和流程' : '',
      completed < 4 ? '接单展示建议至少准备 4 张不同风格成图' : '',
      styleCoverage < 3 ? '风格覆盖不足，建议包含主图、广告、场景、详情页' : '',
    ].filter(Boolean),
    metrics: {
      total: shots.length,
      completed,
      pending,
      failed,
      promptReady,
      styleCoverage,
      servicePosterItems: poster.deliverables.length,
      categoryTemplateId: categoryTemplate.id,
      platformId: getProductPlatformGuide(showcase.platformId).id,
    },
  };
}

function resolveAcceptanceShowcase(projectOrShowcase = {}) {
  const subject = projectOrShowcase || {};
  if (subject?.productShowcase || (!('productName' in subject) && ('id' in subject || 'name' in subject))) {
    return ensureProductShowcase(subject);
  }
  return subject;
}

export function buildProductEndToEndAcceptance(projectOrShowcase = {}) {
  const showcase = resolveAcceptanceShowcase(projectOrShowcase);
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  const promptReport = buildProductPromptQualityReport({ productShowcase: showcase });
  const outputReport = evaluateProductOutputsForAcceptance(showcase);
  const clientPack = buildDeliveryPackageForAcceptance(showcase);
  const poster = buildProductServicePoster(showcase);
  const metrics = outputReport.metrics || {};
  const decisionCounts = clientPack.deliveryBrief?.qualitySummary?.decisionCounts || {};
  const briefReady = !!(toText(showcase.productName) && toText(showcase.category) && toText(showcase.sellingPoints));
  const serviceReady = poster.deliverables.length >= 4 && poster.process.length >= 3 && !!toText(poster.title) && !!toText(poster.callToAction);
  const modelReady = !!toText(showcase.imageModelCustom || showcase.imageModel);
  const planReady = shots.length >= 6;
  const promptReady = planReady && promptReport.total === shots.length && promptReport.ready;
  const generationReady = shots.length > 0 && metrics.completed >= shots.length && metrics.pending === 0 && metrics.failed === 0;
  const outputAuditReady = generationReady
    && (decisionCounts.blocked || 0) === 0
    && (decisionCounts.rerun || 0) === 0
    && (metrics.outputAuditRate || 0) >= 60;
  const deliveryReady = !!clientPack.ready;
  const exportReady = deliveryReady
    && clientPack.manifest?.version === 1
    && !!clientPack.exportFiles?.manifest
    && !!clientPack.exportFiles?.portfolio
    && Array.isArray(clientPack.deliveryBrief?.clientSummary)
    && clientPack.deliveryBrief.clientSummary.length >= 4;

  const stages = [
    {
      id: 'brief',
      label: '商品 Brief',
      weight: 12,
      ready: briefReady,
      evidence: briefReady ? `${showcase.productName} / ${showcase.category}` : '商品名、品类或卖点未补齐',
      action: '补齐商品名、品类、卖点和包装信息',
    },
    {
      id: 'service_poster',
      label: '服务说明',
      weight: 10,
      ready: serviceReady,
      evidence: serviceReady ? `${poster.deliverables.length} 项交付 / ${poster.process.length} 步流程` : '服务说明图信息不足',
      action: '补齐服务范围、合作流程、适用场景和行动引导',
    },
    {
      id: 'plan',
      label: '展示方案',
      weight: 14,
      ready: modelReady && planReady,
      evidence: planReady ? `${shots.length} 张展示方案 / ${showcase.imageModelCustom || showcase.imageModel || '未选模型'}` : '展示方案不足 6 张',
      action: '选择模型与模板后生成至少 6 张展示方案',
    },
    {
      id: 'prompt_quality',
      label: 'Prompt 质检',
      weight: 14,
      ready: promptReady,
      evidence: `${promptReport.readyCount}/${promptReport.total} 通过，评分 ${promptReport.score}`,
      action: '运行 Prompt 优化，补齐主体、文字安全、光影材质和平台适配',
    },
    {
      id: 'generation',
      label: '批量出图',
      weight: 18,
      ready: generationReady,
      evidence: `${metrics.completed || 0}/${shots.length} 已成图，失败 ${metrics.failed || 0}，队列 ${metrics.pending || 0}`,
      action: metrics.failed ? '重试失败任务' : metrics.pending ? '等待队列完成' : '批量生成剩余商品图',
    },
    {
      id: 'output_audit',
      label: '输出质检',
      weight: 14,
      ready: outputAuditReady,
      evidence: `直交 ${decisionCounts.deliverable || 0} / 复核 ${decisionCounts.review || 0} / 重跑 ${decisionCounts.rerun || 0} / 阻断 ${decisionCounts.blocked || 0}`,
      action: '先处理重跑、阻断和高频风险图',
    },
    {
      id: 'delivery_pack',
      label: '客户交付包',
      weight: 12,
      ready: deliveryReady,
      evidence: `${clientPack.deliveryBrief?.statusLabel || '待补齐'} / 精选 ${clientPack.portfolio?.selectedShots?.length || 0} 张`,
      action: '补齐作品集覆盖并清空重跑计划',
    },
    {
      id: 'export_contract',
      label: '导出契约',
      weight: 6,
      ready: exportReady,
      evidence: exportReady ? 'Manifest 与客户 Markdown 可导出' : '导出文件或交付摘要未完整',
      action: '确认交付清单、作品集文件名和摘要信息',
    },
  ];

  const readyWeight = stages.reduce((sum, stage) => sum + (stage.ready ? stage.weight : 0), 0);
  const totalWeight = stages.reduce((sum, stage) => sum + stage.weight, 0);
  const blockers = stages.filter(stage => !stage.ready).map(stage => stage.evidence);
  const nextActions = stages.filter(stage => !stage.ready).slice(0, 3).map(stage => stage.action);
  const ready = stages.every(stage => stage.ready);
  const status = ready
    ? 'accepted'
    : metrics.pending > 0
      ? 'running'
      : metrics.failed > 0 || (decisionCounts.blocked || 0) > 0
        ? 'blocked'
        : 'needs_work';
  const statusLabel = {
    accepted: '端到端验收通过',
    running: '等待出图队列',
    blocked: '验收阻断',
    needs_work: '待补齐验收项',
  }[status];

  return {
    version: 1,
    ready,
    status,
    statusLabel,
    score: totalWeight ? Math.round((readyWeight / totalWeight) * 100) : 0,
    stages,
    blockers,
    nextActions,
    metrics: {
      readyStages: stages.filter(stage => stage.ready).length,
      totalStages: stages.length,
      totalShots: shots.length,
      completedShots: metrics.completed || 0,
      pendingShots: metrics.pending || 0,
      failedShots: metrics.failed || 0,
      promptQualityScore: promptReport.score || 0,
      outputAuditRate: metrics.outputAuditRate || 0,
      selectedPortfolioShots: clientPack.portfolio?.selectedShots?.length || 0,
      rerunCandidates: clientPack.rerunPlan?.items?.length || 0,
    },
  };
}

export function getProductShotPreviewUrl(shot) {
  return toText(shot?.imageUrl) || '';
}
