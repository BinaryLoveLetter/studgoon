import {
  DEFAULT_PRODUCT_PLATFORM_ID,
  PRODUCT_PROMPT_KNOWLEDGE_VERSION,
  buildProductNegativePrompt,
  buildProductPromptKnowledgeBlocks,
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

export const PRODUCT_IMAGE_STYLES = [
  {
    id: 'clean_ecommerce',
    name: '电商白底',
    tone: 'clean commercial product photography, pure white background, soft shadow, accurate product shape',
  },
  {
    id: 'premium_ad',
    name: '高级广告',
    tone: 'premium advertising photography, controlled studio lighting, elegant reflections, luxury brand finish',
  },
  {
    id: 'lifestyle',
    name: '生活方式',
    tone: 'realistic lifestyle scene, natural props, lived-in environment, commercial editorial photography',
  },
  {
    id: 'social_cover',
    name: '社媒封面',
    tone: 'bold social media key visual, clear focal point, high contrast, scroll-stopping composition',
  },
  {
    id: 'detail_page',
    name: '详情页卖点',
    tone: 'ecommerce detail page visual, macro product detail, clean infographic-ready composition',
  },
  {
    id: 'minimal_luxury',
    name: '极简质感',
    tone: 'minimal premium product still life, negative space, refined materials, quiet luxury aesthetic',
  },
];

export const PRODUCT_IMAGE_SHOT_TYPES = [
  {
    id: 'hero_white',
    title: '白底主图',
    channel: '电商主图',
    size: '1024x1024',
    styleId: 'clean_ecommerce',
    promptTemplate: 'centered hero product shot on pure white background, full product visible, crisp edges, soft contact shadow, no text, no logo overlays',
  },
  {
    id: 'premium_poster',
    title: '高级广告海报',
    channel: '接单展示',
    size: '1024x1536',
    styleId: 'premium_ad',
    promptTemplate: 'premium vertical product advertising poster, dramatic studio lighting, elegant material reflections, product as the only hero, spacious composition, no readable text',
  },
  {
    id: 'lifestyle_scene',
    title: '生活方式场景',
    channel: '小红书/详情页',
    size: '1344x768',
    styleId: 'lifestyle',
    promptTemplate: 'product placed naturally in a realistic usage scene, believable props, warm ambient light, commercial lifestyle photography, product clearly visible',
  },
  {
    id: 'social_square',
    title: '社媒方图',
    channel: '社媒推广',
    size: '1024x1024',
    styleId: 'social_cover',
    promptTemplate: 'square social media product campaign image, strong visual hook, clean foreground/background separation, product centered with dynamic props, no text',
  },
  {
    id: 'macro_detail',
    title: '材质特写',
    channel: '详情页卖点',
    size: '1024x1024',
    styleId: 'detail_page',
    promptTemplate: 'macro close-up product detail, visible material texture, refined highlights, shallow depth of field, premium ecommerce detail image',
  },
  {
    id: 'set_bundle',
    title: '套装组合',
    channel: '详情页/套餐图',
    size: '1344x768',
    styleId: 'minimal_luxury',
    promptTemplate: 'product bundle arrangement, multiple items neatly staged, balanced composition, premium still life photography, clear hierarchy, no text',
  },
];

export const PRODUCT_SERVICE_POSTER_THEMES = [
  {
    id: 'clean_studio',
    name: '清爽工作室',
    accent: '#38bdf8',
    background: 'linear-gradient(135deg, #07111f 0%, #101827 46%, #14202f 100%)',
  },
  {
    id: 'premium_gold',
    name: '高级质感',
    accent: '#f59e0b',
    background: 'linear-gradient(135deg, #111827 0%, #1f2937 48%, #0f172a 100%)',
  },
  {
    id: 'fresh_green',
    name: '自然清新',
    accent: '#22c55e',
    background: 'linear-gradient(135deg, #06231b 0%, #12372d 50%, #0f172a 100%)',
  },
];

export const PRODUCT_PORTFOLIO_PRESETS = [
  {
    id: 'starter_service_pack',
    name: '接单展示基础包',
    description: '适合先做朋友圈、小红书、接单主页展示，突出“我能做什么”。',
    shotTypeIds: ['hero_white', 'premium_poster', 'lifestyle_scene', 'social_square', 'macro_detail', 'set_bundle'],
  },
  {
    id: 'marketplace_pack',
    name: '电商详情页套图',
    description: '适合淘宝、京东、拼多多商品页，强调主图、卖点、细节和套装。',
    shotTypeIds: ['hero_white', 'set_bundle', 'macro_detail', 'premium_poster', 'hero_white', 'lifestyle_scene'],
  },
  {
    id: 'social_content_pack',
    name: '社媒种草套图',
    description: '适合小红书、抖音封面和社媒投流，强调场景、钩子和质感。',
    shotTypeIds: ['social_square', 'lifestyle_scene', 'premium_poster', 'macro_detail', 'social_square', 'set_bundle'],
  },
];

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function toText(value) {
  return String(value ?? '').trim();
}

function splitList(value) {
  return toText(value)
    .split(/[,，、\n]/)
    .map(item => item.trim())
    .filter(Boolean);
}

function clampList(items, max) {
  return items.slice(0, max);
}

export function getProductImageStyle(styleId) {
  return PRODUCT_IMAGE_STYLES.find(style => style.id === styleId) || PRODUCT_IMAGE_STYLES[0];
}

export function getProductImageShotType(typeId) {
  return PRODUCT_IMAGE_SHOT_TYPES.find(type => type.id === typeId) || PRODUCT_IMAGE_SHOT_TYPES[0];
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

export function buildProductImagePrompt(showcase = {}, shot = {}) {
  const shotType = getProductImageShotType(shot.typeId);
  const style = getProductImageStyle(shot.styleId || shotType.styleId);
  const visualStyle = getProductVisualStylePreset(shot.visualStylePresetId || showcase.visualStylePresetId || DEFAULT_PRODUCT_VISUAL_STYLE_ID);
  const categoryTemplate = getResolvedProductCategoryTemplate(showcase);
  const platformGuide = getProductPlatformGuide(showcase.platformId);
  const points = splitList(showcase.sellingPoints);
  const parts = [
    `Product: ${toText(showcase.productName) || 'commercial product'}`,
    toText(showcase.category) ? `Category: ${showcase.category}` : '',
    `Category template: ${categoryTemplate.name}`,
    `Target platform: ${platformGuide.name}`,
    toText(showcase.packageDetails) ? `Packaging details: ${showcase.packageDetails}` : '',
    toText(showcase.brandStyle) ? `Brand style: ${showcase.brandStyle}` : '',
    toText(showcase.audience) ? `Target customer: ${showcase.audience}` : '',
    points.length ? `Key selling points: ${points.join(', ')}` : '',
    toText(showcase.colorPalette) ? `Color palette: ${showcase.colorPalette}` : '',
    `Shot: ${shotType.promptTemplate}`,
    `Style: ${style.tone}`,
    `Visual style preset: ${visualStyle.name}`,
    `Style instructions: ${visualStyle.prompt}`,
    toText(shot.templatePrompt) ? `Template prompt: ${shot.templatePrompt}` : '',
    ...buildProductPromptKnowledgeBlocks(showcase, { ...shot, typeId: shotType.id }),
    toText(shot.extraPrompt) ? shot.extraPrompt : '',
  ];
  return parts.filter(Boolean).join(', ');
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

export function getProductPortfolioPreset(presetId) {
  return PRODUCT_PORTFOLIO_PRESETS.find(preset => preset.id === presetId) || PRODUCT_PORTFOLIO_PRESETS[0];
}

export function getProductServicePosterTheme(themeId) {
  return PRODUCT_SERVICE_POSTER_THEMES.find(theme => theme.id === themeId) || PRODUCT_SERVICE_POSTER_THEMES[0];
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

export function buildProductServicePoster(showcase = {}) {
  const defaults = createDefaultProductShowcase();
  const deliverables = clampList(splitList(showcase.serviceDeliverables || defaults.serviceDeliverables), 6);
  const process = clampList(splitList(showcase.serviceProcess || defaults.serviceProcess), 4);
  const sellingPoints = clampList(splitList(showcase.sellingPoints), 4);
  const theme = getProductServicePosterTheme(showcase.servicePosterTheme);
  return {
    title: toText(showcase.serviceTitle) || defaults.serviceTitle,
    subtitle: toText(showcase.serviceSubtitle) || defaults.serviceSubtitle,
    offer: toText(showcase.serviceOffer) || defaults.serviceOffer,
    productLine: [
      toText(showcase.category) || '商品图',
      getProductPlatformGuide(showcase.platformId).name,
      getResolvedProductCategoryTemplate(showcase).name,
    ].filter(Boolean).join(' · '),
    deliverables,
    process,
    sellingPoints,
    proof: toText(showcase.serviceProof) || defaults.serviceProof,
    callToAction: toText(showcase.serviceCallToAction) || defaults.serviceCallToAction,
    theme,
  };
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
      promptTemplateId: shot.promptTemplateId || '',
    },
  }));
}

export function evaluateProductShotQuality(shot = {}) {
  const promptLength = toText(shot.prompt).length;
  const hasImage = !!toText(shot.imageUrl);
  const status = toText(shot.status) || 'draft';
  const hasMockImage = /^https:\/\/placehold\.co\//i.test(toText(shot.imageUrl))
    || /^data:image\/svg\+xml/i.test(toText(shot.imageUrl))
    || /mock|placeholder/i.test(toText(shot.imageUrl));
  const hasSize = /^\d{3,5}x\d{3,5}$/.test(toText(shot.size));
  const issues = [];
  const warnings = [];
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
  if (toText(shot.promptTemplateId)) score += 3;
  if (toText(shot.categoryTemplateId)) score += 3;
  if (toText(shot.platformId)) score += 2;

  score = Math.max(0, Math.min(100, Math.round(score)));
  return {
    score,
    ready: score >= 70 && status === 'completed' && hasImage && !hasMockImage,
    downloadable: status === 'completed' && hasImage,
    hasMockImage,
    issues,
    warnings,
    label: score >= 85 ? '优秀' : score >= 70 ? '可交付' : score >= 50 ? '需复核' : '需重做',
    level: score >= 85 ? 'strong' : score >= 70 ? 'ready' : score >= 50 ? 'warn' : 'bad',
  };
}

export function evaluateProductOutputs(project) {
  const showcase = ensureProductShowcase(project);
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  const shotReports = shots.map(shot => ({
    shotId: shot.id,
    title: shot.title,
    ...evaluateProductShotQuality(shot),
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
  const averageShotScore = total
    ? Math.round(shotReports.reduce((sum, report) => sum + report.score, 0) / total)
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
      styleCoverage < 3 ? '风格覆盖不足，建议包含主图、海报、场景和细节' : '',
      templateShots === 0 ? '可套用模板提示词提高案例复用效率' : '',
    ].filter(Boolean),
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
      styleCoverage,
      averageShotScore,
    },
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

export function getProductShotPreviewUrl(shot) {
  return toText(shot?.imageUrl) || '';
}
