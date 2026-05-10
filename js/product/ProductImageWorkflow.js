import {
  DEFAULT_PRODUCT_PLATFORM_ID,
  PRODUCT_PROMPT_KNOWLEDGE_VERSION,
  buildProductNegativePrompt,
  buildProductPromptKnowledgeBlocks,
  getProductPlatformGuide,
  getResolvedProductCategoryTemplate,
} from './ProductPromptKnowledgeBase.js';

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
  project.productShowcase.promptKnowledgeVersion = PRODUCT_PROMPT_KNOWLEDGE_VERSION;
  return project.productShowcase;
}

export function applyProductDemoBrief(showcase) {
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
    updatedAt: Date.now(),
  });
  return showcase;
}

export function buildProductImagePrompt(showcase = {}, shot = {}) {
  const shotType = getProductImageShotType(shot.typeId);
  const style = getProductImageStyle(shot.styleId || shotType.styleId);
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
  return PRODUCT_IMAGE_SHOT_TYPES.map(type => createProductShot(showcase, type.id));
}

export function refreshProductShotPrompts(showcase = {}) {
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  for (const shot of shots) {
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
  const model = options.model || '';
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
      promptKnowledgeVersion: PRODUCT_PROMPT_KNOWLEDGE_VERSION,
    },
  }));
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
  const portfolioReady = completed >= Math.min(4, Math.max(1, shots.length)) && styleCoverage >= 3;
  const score = Math.min(100, Math.round(
    (briefReady ? 25 : 0)
    + Math.min(25, shots.length * 4)
    + (shots.length ? (completed / shots.length) * 30 : 0)
    + (shots.length ? (promptReady / shots.length) * 10 : 0)
    + Math.min(10, styleCoverage * 2)
    + (knowledgeReady ? 5 : 0)
    - failed * 8
    - pending * 2
  ));

  return {
    ready: portfolioReady && failed === 0,
    score,
    briefReady,
    knowledgeReady,
    portfolioReady,
    issues: [
      !briefReady ? '商品信息未补齐' : '',
      shots.length === 0 ? '尚未生成商品图方案' : '',
      failed > 0 ? `${failed} 张商品图生成失败` : '',
    ].filter(Boolean),
    warnings: [
      !knowledgeReady ? '建议选择更具体的品类模板和投放平台，以提升 Prompt 稳定性' : '',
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
      categoryTemplateId: categoryTemplate.id,
      platformId: getProductPlatformGuide(showcase.platformId).id,
    },
  };
}

export function getProductShotPreviewUrl(shot) {
  return toText(shot?.imageUrl) || '';
}
