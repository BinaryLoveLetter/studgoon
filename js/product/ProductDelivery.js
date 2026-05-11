import {
  buildProductPromptQualityReportForShowcase,
  evaluateProductPromptQuality,
} from './ProductPromptEngine.js';
import {
  getProductPlatformGuide,
  getResolvedProductCategoryTemplate,
} from './ProductPromptKnowledgeBase.js';
import { DEFAULT_PRODUCT_IMAGE_MODEL } from './ProductPromptTemplates.js';
import { getProductVisualStylePreset } from './ProductVisualStylePresets.js';
import { getProductImageShotType, getProductImageStyle } from './ProductImageCatalog.js';
import {
  getProductBenchmarkGalleryItems,
  getProductImageBenchmarkSummary,
} from './ProductBenchmark.js';
import {
  buildProductRerunPlan,
  evaluateProductOutputs,
  evaluateProductShotQuality,
  getProductOutputFileName,
} from './ProductQuality.js';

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

export const PRODUCT_SERVICE_POSTER_TEMPLATES = [
  {
    id: 'clean_service',
    name: '简洁接单说明',
    themeId: 'clean_studio',
    title: 'AI 商品图定制出图',
    subtitle: '主图、海报、详情页、社媒封面一站式生成，适合接单展示和客户沟通。',
    offer: '我提供什么',
    deliverables: '电商白底主图, 高级广告海报, 小红书种草图, 详情页卖点图, 材质特写, 套装组合图',
    process: '提供商品资料, 确认风格方向, 批量生成初稿, 精修筛选交付',
    proof: '适合淘宝/京东/小红书/抖音商品图接单展示',
    callToAction: '发送商品图和需求，快速生成展示方案',
  },
  {
    id: 'social_friend_circle',
    name: '朋友圈接单版',
    themeId: 'fresh_green',
    title: '商品图接单展示',
    subtitle: '帮商家快速做出能发朋友圈、小红书和详情页的商品视觉样片。',
    offer: '可接商品图',
    deliverables: '朋友圈展示图, 小红书封面, 产品主图, 生活方式场景, 卖点细节图, 套图方案',
    process: '发产品图, 说清用途, 选择风格, 批量出图交付',
    proof: '适合护肤品、饮品、食品、香水、首饰、数码配件',
    callToAction: '发商品资料，先做一组样片',
  },
  {
    id: 'xiaohongshu_creator',
    name: '小红书种草版',
    themeId: 'clean_studio',
    title: '小红书商品图定制',
    subtitle: '围绕产品卖点生成封面、种草图、生活方式场景和材质细节。',
    offer: '种草图套装',
    deliverables: '小红书封面, 生活方式场景, 产品质感图, 卖点氛围图, 品牌海报, 详情页素材',
    process: '梳理卖点, 确认调性, 生成多风格方案, 筛选成图交付',
    proof: '适合美妆护肤、香氛、饮品、生活方式品牌展示',
    callToAction: '发产品和卖点，生成种草图',
  },
  {
    id: 'premium_quote',
    name: '高级报价版',
    themeId: 'premium_gold',
    title: 'AI 商业商品图视觉定制',
    subtitle: '为品牌、电商和作品集打造高质感商品主图、广告海报和成套展示图。',
    offer: '商业视觉服务',
    deliverables: '高级广告海报, 电商主图, 套装组合图, 材质微距, 社媒封面, 交付清单',
    process: '需求诊断, 风格定调, 多模型出图, 质量复核交付',
    proof: '适合高客单商品、礼盒、香水、首饰、数码和品牌视觉展示',
    callToAction: '发送需求，获取商品图方案',
  },
  {
    id: 'price_menu',
    name: '服务菜单版',
    themeId: 'premium_gold',
    title: '商品图出图服务菜单',
    subtitle: '按用途交付主图、海报、详情页、社媒封面和多风格样片，方便客户快速选择。',
    offer: '可选交付',
    deliverables: '基础主图套装, 社媒种草套图, 高级海报套图, 多风格对比, Prompt 交付, 批量重跑',
    process: '选套餐, 给资料, 出初稿, 选图交付',
    proof: '适合接单报价、客户沟通、作品集展示和复购套餐说明',
    callToAction: '选择套餐并发送商品资料',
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

export const PRODUCT_SERVICE_PACKAGES = [
  {
    id: 'starter',
    name: '基础版',
    priceLabel: '适合试单',
    deliverableCount: 4,
    description: '主图、场景、细节和社媒封面各 1 张，适合客户先看方向。',
    includes: ['4 张商品图', '1 轮风格调整', '交付 Prompt', '基础质量检查'],
  },
  {
    id: 'standard',
    name: '标准版',
    priceLabel: '主推套餐',
    deliverableCount: 8,
    description: '完整覆盖主图、海报、详情页、场景、细节、套装和风格对比。',
    includes: ['8 张商品图', '2 轮重跑筛选', '服务说明图', '交付清单'],
  },
  {
    id: 'premium',
    name: '高级版',
    priceLabel: '作品集/品牌级',
    deliverableCount: 16,
    description: '多品类、多风格、多平台组合，适合品牌提案或作品集展示。',
    includes: ['16 张以上商品图', '多风格对比', '批量质量复核', '作品集交付包'],
  },
];

function toText(value) {
  return typeof value === 'string' ? value.trim() : '';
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

function resolveProductShowcase(projectOrShowcase = {}) {
  if (projectOrShowcase?.productShowcase && typeof projectOrShowcase.productShowcase === 'object') {
    return projectOrShowcase.productShowcase;
  }
  return projectOrShowcase || {};
}

export function getProductPortfolioPreset(presetId) {
  return PRODUCT_PORTFOLIO_PRESETS.find(preset => preset.id === presetId) || PRODUCT_PORTFOLIO_PRESETS[0];
}

export function getProductServicePosterTheme(themeId) {
  return PRODUCT_SERVICE_POSTER_THEMES.find(theme => theme.id === themeId) || PRODUCT_SERVICE_POSTER_THEMES[0];
}

export function getProductServicePosterTemplate(templateId) {
  return PRODUCT_SERVICE_POSTER_TEMPLATES.find(template => template.id === templateId) || PRODUCT_SERVICE_POSTER_TEMPLATES[0];
}

export function applyProductServicePosterTemplate(showcase = {}, templateId) {
  const template = getProductServicePosterTemplate(templateId);
  Object.assign(showcase, {
    servicePosterTemplateId: template.id,
    servicePosterTheme: template.themeId,
    serviceTitle: template.title,
    serviceSubtitle: template.subtitle,
    serviceOffer: template.offer,
    serviceDeliverables: template.deliverables,
    serviceProcess: template.process,
    serviceProof: template.proof,
    serviceCallToAction: template.callToAction,
    updatedAt: Date.now(),
  });
  return showcase;
}

export function buildProductServicePoster(showcase = {}) {
  const template = getProductServicePosterTemplate(showcase.servicePosterTemplateId);
  const deliverables = clampList(splitList(showcase.serviceDeliverables || template.deliverables), 6);
  const process = clampList(splitList(showcase.serviceProcess || template.process), 4);
  const sellingPoints = clampList(splitList(showcase.sellingPoints), 4);
  const theme = getProductServicePosterTheme(showcase.servicePosterTheme || template.themeId);
  return {
    title: toText(showcase.serviceTitle) || template.title,
    subtitle: toText(showcase.serviceSubtitle) || template.subtitle,
    offer: toText(showcase.serviceOffer) || template.offer,
    productLine: [
      toText(showcase.category) || '商品图',
      getProductPlatformGuide(showcase.platformId).name,
      getResolvedProductCategoryTemplate(showcase).name,
    ].filter(Boolean).join(' · '),
    deliverables,
    process,
    sellingPoints,
    proof: toText(showcase.serviceProof) || template.proof,
    callToAction: toText(showcase.serviceCallToAction) || template.callToAction,
    theme,
  };
}

function getProductShotPortfolioPriority(shot = {}) {
  const role = toText(shot.samplePackRole || shot.channel || shot.typeId);
  if (/portfolio_hero|ad_poster|premium|hero/i.test(role)) return 18;
  if (/platform_main|main|white/i.test(role)) return 16;
  if (/social_seed|social|cover/i.test(role)) return 14;
  if (/detail_texture|detail|macro/i.test(role)) return 13;
  if (/bundle|set/i.test(role)) return 12;
  if (/style_compare|structure_line|line/i.test(role)) return 10;
  return 8;
}

function getProductShotPortfolioPurpose(shot = {}) {
  return toText(shot.samplePackRole) || toText(shot.channel) || getProductImageShotType(shot.typeId).channel;
}

export function buildProductDeliveryBrief(showcase = {}, portfolio = null, outputs = null, rerunPlan = null) {
  const resolvedPortfolio = portfolio || buildProductPortfolioSelection(showcase);
  const resolvedOutputs = outputs || evaluateProductOutputs(showcase);
  const resolvedRerunPlan = rerunPlan || buildProductRerunPlan(showcase);
  const rawDecisionCounts = resolvedOutputs.audit?.decisionCounts || {};
  const decisionCounts = {
    deliverable: rawDecisionCounts.deliverable || 0,
    review: rawDecisionCounts.review || 0,
    rerun: rawDecisionCounts.rerun || 0,
    blocked: rawDecisionCounts.blocked || 0,
  };
  const topRisks = Array.isArray(resolvedOutputs.audit?.topRisks) ? resolvedOutputs.audit.topRisks : [];
  const selectedShots = Array.isArray(resolvedPortfolio.selectedShots) ? resolvedPortfolio.selectedShots : [];
  const selectedCount = selectedShots.length;
  const rawCoverage = resolvedPortfolio.coverage || {};
  const coverage = {
    purposes: Array.isArray(rawCoverage.purposes) ? rawCoverage.purposes : [],
    visualStyles: Array.isArray(rawCoverage.visualStyles) ? rawCoverage.visualStyles : [],
    channels: Array.isArray(rawCoverage.channels) ? rawCoverage.channels : [],
  };
  const recommendedPackage = resolvedPortfolio.recommendedPackage
    || PRODUCT_SERVICE_PACKAGES.find(pkg => selectedCount <= pkg.deliverableCount)
    || PRODUCT_SERVICE_PACKAGES[0];
  const status = resolvedPortfolio.ready && resolvedRerunPlan.items.length === 0
    ? 'ready'
    : resolvedOutputs.metrics?.blockedOutputs
      ? 'blocked'
      : resolvedRerunPlan.items.length
        ? 'needs_rerun'
        : 'needs_more_outputs';
  const statusLabel = {
    ready: '可发客户',
    blocked: '暂不可发',
    needs_rerun: '建议先重跑',
    needs_more_outputs: '待补齐作品集',
  }[status];
  const clientSummary = [
    `${showcase.productName || '商品'}精选 ${selectedCount} 张可展示成图`,
    `覆盖 ${coverage.purposes.length} 类用途、${coverage.visualStyles.length} 种视觉风格`,
    `输出质检：直交 ${decisionCounts.deliverable || 0} / 复核 ${decisionCounts.review || 0} / 重跑 ${decisionCounts.rerun || 0} / 阻断 ${decisionCounts.blocked || 0}`,
    `推荐套餐：${recommendedPackage.name}（${recommendedPackage.priceLabel}）`,
  ];
  const nextActions = [
    resolvedRerunPlan.items.length ? `先处理 ${resolvedRerunPlan.items.length} 张重跑/复核图` : '',
    selectedCount < 6 ? '补齐至少 6 张精选图，方便客户判断风格覆盖' : '',
    coverage.purposes.length < 4 ? '补齐主图、海报、详情、社媒/线稿等用途覆盖' : '',
    coverage.visualStyles.length < 3 ? '补齐摄影、插画、线稿或光影风格对比' : '',
  ].filter(Boolean);
  return {
    status,
    statusLabel,
    selectedCount,
    recommendedPackage,
    qualitySummary: {
      outputAuditRate: resolvedOutputs.metrics?.outputAuditRate || 0,
      averageShotScore: resolvedOutputs.metrics?.averageShotScore || 0,
      qualityCheckRate: resolvedOutputs.metrics?.qualityCheckRate || 0,
      decisionCounts,
      topRisks,
    },
    coverage,
    clientSummary,
    nextActions,
  };
}

export function buildProductPortfolioSelection(projectOrShowcase = {}, options = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const maxShots = Math.max(1, Number(options.maxShots) || 16);
  const minShots = Math.max(1, Number(options.minShots) || 6);
  const candidates = (Array.isArray(showcase.shots) ? showcase.shots : [])
    .map((shot, index) => ({
      shot,
      index,
      quality: evaluateProductShotQuality(shot, showcase),
      visualStyle: getProductVisualStylePreset(shot.visualStylePresetId),
      purpose: getProductShotPortfolioPurpose(shot),
    }))
    .filter(item => item.quality.downloadable && !item.quality.hasMockImage)
    .sort((a, b) => {
      const scoreA = a.quality.score + getProductShotPortfolioPriority(a.shot);
      const scoreB = b.quality.score + getProductShotPortfolioPriority(b.shot);
      return scoreB - scoreA || a.index - b.index;
    });

  const selected = [];
  const usedPurposes = new Set();
  const usedVisualStyles = new Set();
  for (const item of candidates) {
    if (selected.length >= maxShots) break;
    const purposeKey = item.purpose || item.shot.typeId;
    const visualKey = item.visualStyle.id;
    const shouldPreferCoverage = !usedPurposes.has(purposeKey) || !usedVisualStyles.has(visualKey);
    if (selected.length < minShots || shouldPreferCoverage || item.quality.score >= 88) {
      selected.push(item);
      usedPurposes.add(purposeKey);
      usedVisualStyles.add(visualKey);
    }
  }
  for (const item of candidates) {
    if (selected.length >= maxShots) break;
    if (!selected.includes(item)) selected.push(item);
  }

  const coverage = {
    purposes: Array.from(new Set(selected.map(item => item.purpose).filter(Boolean))),
    visualStyles: Array.from(new Set(selected.map(item => item.visualStyle.name).filter(Boolean))),
    channels: Array.from(new Set(selected.map(item => item.shot.channel).filter(Boolean))),
  };
  const ready = selected.length >= minShots && coverage.purposes.length >= 4 && coverage.visualStyles.length >= 3;
  const score = Math.min(100, Math.round(
    selected.length * 6
    + coverage.purposes.length * 8
    + coverage.visualStyles.length * 6
    + (ready ? 12 : 0)
  ));
  const recommendedPackage = PRODUCT_SERVICE_PACKAGES.find(pkg => selected.length <= pkg.deliverableCount)
    || PRODUCT_SERVICE_PACKAGES[PRODUCT_SERVICE_PACKAGES.length - 1];
  const clientHighlights = [
    `${showcase.productName || '商品'}已精选 ${selected.length} 张可展示成图`,
    `覆盖 ${coverage.purposes.length} 类用途：${coverage.purposes.slice(0, 5).join('、') || '主图/海报/详情页'}`,
    `包含 ${coverage.visualStyles.length} 种视觉风格：${coverage.visualStyles.slice(0, 4).join('、') || '商业摄影'}`,
    `推荐套餐：${recommendedPackage.name}（${recommendedPackage.priceLabel}）`,
  ];

  return {
    ready,
    score,
    selectedShots: selected,
    candidateCount: candidates.length,
    coverage,
    recommendedPackage,
    clientHighlights,
    issues: [
      selected.length < minShots ? `精选成图不足 ${minShots} 张` : '',
      coverage.purposes.length < 4 ? '用途覆盖不足，建议补主图/海报/详情/社媒/线稿' : '',
      coverage.visualStyles.length < 3 ? '视觉风格覆盖不足，建议补摄影/插画/线稿对比' : '',
    ].filter(Boolean),
  };
}

export function buildProductServiceOffer(showcase = {}, portfolio = null) {
  const selectedCount = portfolio?.selectedShots?.length || 0;
  const recommendedPackage = portfolio?.recommendedPackage
    || PRODUCT_SERVICE_PACKAGES.find(pkg => selectedCount <= pkg.deliverableCount)
    || PRODUCT_SERVICE_PACKAGES[0];
  return {
    headline: showcase.serviceTitle || 'AI 商品图定制出图',
    subheadline: showcase.serviceSubtitle || '主图、海报、详情页、社媒封面一站式生成',
    productLine: `${showcase.category || '商品图'} · ${getProductPlatformGuide(showcase.platformId).name}`,
    recommendedPackage,
    packages: PRODUCT_SERVICE_PACKAGES,
    sellWhat: [
      '电商主图 / 高级广告海报 / 小红书种草图',
      '详情页卖点图 / 材质特写 / 套装组合图',
      '多风格对比 / Prompt 和交付清单',
    ],
    workflow: clampList(splitList(showcase.serviceProcess), 4),
    proof: showcase.serviceProof || '适合商品图接单展示和客户沟通',
    callToAction: showcase.serviceCallToAction || '发送商品图和需求，快速生成展示方案',
  };
}

export function buildProductClientQuoteSheet(showcase = {}, portfolio = null, deliveryBrief = null, serviceOffer = null) {
  const resolvedPortfolio = portfolio || buildProductPortfolioSelection(showcase);
  const resolvedDeliveryBrief = deliveryBrief || buildProductDeliveryBrief(showcase, resolvedPortfolio);
  const resolvedServiceOffer = serviceOffer || buildProductServiceOffer(showcase, resolvedPortfolio);
  const benchmarkSummary = getProductImageBenchmarkSummary();
  const galleryItems = getProductBenchmarkGalleryItems();
  const directShowcaseCount = galleryItems.filter(item => item.readyForShowcase).length;
  const recommendedPackage = resolvedServiceOffer.recommendedPackage;
  const selectedCount = resolvedPortfolio.selectedShots?.length || 0;
  const packageOptions = resolvedServiceOffer.packages.map(item => ({
    id: item.id,
    name: item.name,
    priceLabel: item.priceLabel,
    deliverableCount: item.deliverableCount,
    description: item.description,
    includes: item.includes,
    recommended: item.id === recommendedPackage.id,
  }));
  const deliveryScope = [
    `围绕 ${showcase.productName || '客户商品'} 交付主图、海报、详情页、场景图和风格对比素材。`,
    `推荐先按「${recommendedPackage.name}」沟通，当前作品集已精选 ${selectedCount} 张候选图。`,
    `交付物包含成图、Prompt、负面词、质检摘要、重跑建议和客户作品集 Markdown。`,
  ];
  const clientInputs = [
    '商品实拍图、产品链接或包装参考图',
    '目标平台：淘宝/京东/小红书/抖音/作品集等',
    '卖点、禁用元素、品牌调性和期望风格',
    '是否需要保留空白标签、避免文字或生成说明线稿',
  ];
  const revisionRules = [
    `${recommendedPackage.name}默认按 ${recommendedPackage.deliverableCount} 张左右规划交付，可按成图质量筛选。`,
    '文字、商标、人物肖像和包装可读信息需要客户最终确认后再商用。',
    '食品、线稿、说明类图片默认进入交付前复核；失败图和阻断图先重跑再发客户。',
    '风格方向确认后再批量扩展，避免一次性消耗过多出图额度。',
  ];
  const addOns = [
    '加做详情页卖点图',
    '加做小红书/抖音封面',
    '加做多风格对比',
    '加做客户作品集 HTML/Markdown',
  ];
  const proofPoints = [
    `真实 ${benchmarkSummary.model} 验收：${benchmarkSummary.success}/${benchmarkSummary.total} 成功，Prompt ready ${benchmarkSummary.promptReady}/${benchmarkSummary.total}。`,
    `接单展示样例库：${galleryItems.length} 张真实样图，其中 ${directShowcaseCount} 张可直接作为展示候选。`,
    `当前交付状态：${resolvedDeliveryBrief.statusLabel || '待补齐'}，输出质检率 ${resolvedDeliveryBrief.qualitySummary?.outputAuditRate || 0}%。`,
  ];
  return {
    headline: resolvedServiceOffer.headline,
    productLine: resolvedServiceOffer.productLine,
    recommendedPackage,
    packageOptions,
    quoteHighlights: [
      `推荐套餐：${recommendedPackage.name}（${recommendedPackage.priceLabel}）`,
      `当前精选作品：${selectedCount} 张`,
      `真实样例验证：${benchmarkSummary.success}/${benchmarkSummary.total}`,
    ],
    deliveryScope,
    clientInputs,
    revisionRules,
    addOns,
    proofPoints,
    callToAction: resolvedServiceOffer.callToAction,
    safeToSend: resolvedDeliveryBrief.status === 'ready',
  };
}

export function buildProductStorefrontPage(showcase = {}, portfolio = null, deliveryBrief = null, serviceOffer = null, quoteSheet = null) {
  const resolvedPortfolio = portfolio || buildProductPortfolioSelection(showcase);
  const resolvedDeliveryBrief = deliveryBrief || buildProductDeliveryBrief(showcase, resolvedPortfolio);
  const resolvedServiceOffer = serviceOffer || buildProductServiceOffer(showcase, resolvedPortfolio);
  const resolvedQuoteSheet = quoteSheet || buildProductClientQuoteSheet(showcase, resolvedPortfolio, resolvedDeliveryBrief, resolvedServiceOffer);
  const outputReport = evaluateProductOutputs(showcase);
  const selectedShots = Array.isArray(resolvedPortfolio.selectedShots) ? resolvedPortfolio.selectedShots : [];
  const galleryShots = selectedShots.slice(0, 9).map((item, index) => {
    const shot = item.shot || {};
    const decision = item.quality?.deliveryDecision || {};
    const commercial = item.quality?.commercialDecision || {};
    return {
      id: shot.id || `shot-${index + 1}`,
      index: index + 1,
      title: shot.title || getProductImageShotType(shot.typeId).title,
      purpose: item.purpose || shot.channel || getProductImageShotType(shot.typeId).channel,
      visualStyle: item.visualStyle?.name || getProductVisualStylePreset(shot.visualStylePresetId).name,
      imageUrl: shot.imageUrl || '',
      qualityScore: item.quality?.score || 0,
      commercialStatus: commercial.status || (decision.level === 'deliverable' ? 'showcase_ready' : 'review_required'),
      commercialLabel: commercial.label || decision.label || '待复核',
      deliveryLabel: decision.label || '待复核',
    };
  });
  const proofGallery = getProductBenchmarkGalleryItems()
    .filter(item => item.readyForShowcase)
    .slice(0, 6)
    .map((item, index) => ({
      id: item.id,
      index: index + 1,
      title: item.title,
      categoryLabel: item.categoryLabel,
      useCase: item.useCase,
      imageUrl: item.imageUrl,
      promptQualityScore: item.promptQualityScore,
      model: item.model,
    }));
  const publishChecklist = [
    { id: 'hero', label: '橱窗主图可用', passed: !!(galleryShots[0]?.imageUrl || proofGallery[0]?.imageUrl) },
    { id: 'portfolio', label: '精选作品不少于 6 张', passed: galleryShots.length >= 6 },
    { id: 'quote', label: '报价说明已生成', passed: !!resolvedQuoteSheet.recommendedPackage },
    { id: 'quality', label: '交付风险已标记', passed: resolvedDeliveryBrief.status !== 'blocked' },
    { id: 'proof', label: '真实样图背书可展示', passed: proofGallery.length >= 4 },
  ];
  const passedChecklist = publishChecklist.filter(item => item.passed).length;
  const status = resolvedDeliveryBrief.status === 'blocked'
    ? 'blocked'
    : galleryShots.length >= 6 && passedChecklist >= 4
      ? 'ready'
      : galleryShots.length || proofGallery.length
        ? 'review'
        : 'draft';
  const statusLabel = {
    ready: '可发布',
    review: '需补充后发布',
    blocked: '暂不建议发布',
    draft: '待生成素材',
  }[status];
  const highlights = [
    resolvedServiceOffer.productLine,
    ...(resolvedQuoteSheet.quoteHighlights || []).slice(0, 2),
    `真实 imge-2 样图背书：${proofGallery.length} 张可展示候选`,
  ].filter(Boolean);
  const sections = [
    { id: 'offer', title: '我能做什么', items: clampList(resolvedServiceOffer.sellWhat || [], 4) },
    { id: 'workflow', title: '接单流程', items: clampList(resolvedServiceOffer.workflow || splitList(showcase.serviceProcess), 4) },
    { id: 'client_inputs', title: '客户需要提供', items: clampList(resolvedQuoteSheet.clientInputs || [], 4) },
    { id: 'proof', title: '真实样图背书', items: clampList(resolvedQuoteSheet.proofPoints || [], 3) },
  ];
  const shareCopy = [
    resolvedServiceOffer.headline,
    resolvedServiceOffer.subheadline,
    '',
    ...highlights.map(item => `- ${item}`),
    '',
    `推荐套餐：${resolvedServiceOffer.recommendedPackage.name}（${resolvedServiceOffer.recommendedPackage.priceLabel}）`,
    `行动引导：${resolvedQuoteSheet.callToAction || resolvedServiceOffer.callToAction}`,
  ].join('\n');

  return {
    version: 1,
    status,
    statusLabel,
    readyToPublish: status === 'ready',
    safeToShare: status === 'ready' || status === 'review',
    hero: {
      title: resolvedServiceOffer.headline,
      subtitle: resolvedServiceOffer.subheadline,
      productLine: resolvedServiceOffer.productLine,
      imageUrl: galleryShots[0]?.imageUrl || proofGallery[0]?.imageUrl || '',
      callToAction: resolvedQuoteSheet.callToAction || resolvedServiceOffer.callToAction,
    },
    metrics: {
      selectedShots: galleryShots.length,
      proofShots: proofGallery.length,
      packageCount: resolvedServiceOffer.packages.length,
      outputAuditRate: outputReport.metrics?.outputAuditRate || 0,
      commercialReadyRate: outputReport.metrics?.commercialReadyRate || 0,
      checklistPassed: passedChecklist,
      checklistTotal: publishChecklist.length,
    },
    highlights,
    galleryShots,
    proofGallery,
    packages: resolvedServiceOffer.packages,
    sections,
    publishChecklist,
    riskNotes: resolvedDeliveryBrief.nextActions || [],
    shareCopy,
  };
}

export function buildProductOrderSimulation(projectOrShowcase = {}, options = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const outputs = options.outputs || evaluateProductOutputs(showcase);
  const portfolio = options.portfolio || buildProductPortfolioSelection(showcase);
  const rerunPlan = options.rerunPlan || buildProductRerunPlan(showcase);
  const deliveryBrief = options.deliveryBrief || buildProductDeliveryBrief(showcase, portfolio, outputs, rerunPlan);
  const serviceOffer = options.serviceOffer || buildProductServiceOffer(showcase, portfolio);
  const quoteSheet = options.quoteSheet || buildProductClientQuoteSheet(showcase, portfolio, deliveryBrief, serviceOffer);
  const storefrontPage = options.storefrontPage || buildProductStorefrontPage(showcase, portfolio, deliveryBrief, serviceOffer, quoteSheet);
  const platform = getProductPlatformGuide(showcase.platformId);
  const category = getResolvedProductCategoryTemplate(showcase);
  const benchmarkSummary = getProductImageBenchmarkSummary();
  const packageOption = serviceOffer.recommendedPackage || PRODUCT_SERVICE_PACKAGES[0];
  const selectedCount = portfolio.selectedShots?.length || 0;
  const blockers = [
    !toText(showcase.productName) ? '缺少商品名称，无法模拟客户需求' : '',
    outputs.metrics?.pending ? `${outputs.metrics.pending} 张图仍在队列中` : '',
    outputs.metrics?.blockedOutputs ? `${outputs.metrics.blockedOutputs} 张图仍处于阻断状态` : '',
    rerunPlan.items?.length ? `${rerunPlan.items.length} 张图建议重跑或复核` : '',
    storefrontPage.status === 'blocked' ? '橱窗页暂不建议发布' : '',
  ].filter(Boolean);
  const warnings = [
    selectedCount < 6 ? '精选作品少于 6 张，客户说服力偏弱' : '',
    storefrontPage.readyToPublish ? '' : '橱窗页还未达到可发布状态',
    deliveryBrief.status === 'ready' ? '' : `当前交付状态：${deliveryBrief.statusLabel || deliveryBrief.status}`,
  ].filter(Boolean);
  const stageDefinitions = [
    {
      id: 'lead',
      label: '客户咨询',
      owner: '销售',
      passed: storefrontPage.safeToShare,
      clientMessage: `我想给${showcase.productName || '商品'}做一组${platform.name || '线上'}展示图，可以先看看案例吗？`,
      sellerAction: '发送橱窗页、真实样图背书和服务范围，确认客户是否匹配当前能力。',
      evidence: storefrontPage.safeToShare ? `橱窗状态：${storefrontPage.statusLabel}` : '橱窗页暂不可分享',
    },
    {
      id: 'intake',
      label: '资料收集',
      owner: '客户',
      passed: !!toText(showcase.productName) && !!toText(showcase.sellingPoints),
      clientMessage: '我会提供商品图、卖点、目标平台和想要的风格。',
      sellerAction: `收集 ${quoteSheet.clientInputs?.slice(0, 3).join(' / ') || '商品资料、平台和卖点'}。`,
      evidence: `${category.name || showcase.category || '通用品类'} · ${platform.name || '通用平台'}`,
    },
    {
      id: 'quote',
      label: '报价确认',
      owner: '销售',
      passed: !!packageOption,
      clientMessage: `先按${packageOption.name}做可以吗？`,
      sellerAction: `推荐 ${packageOption.name}，交付约 ${packageOption.deliverableCount} 张图，并说明复核/重跑规则。`,
      evidence: packageOption.priceLabel,
    },
    {
      id: 'sample',
      label: '首轮出图',
      owner: '系统',
      passed: (outputs.metrics?.completed || 0) >= Math.min(4, packageOption.deliverableCount),
      clientMessage: '先出一轮样图，我看方向和质感。',
      sellerAction: '使用当前 Prompt、模板和低价 imge-2 批量产出首轮候选图。',
      evidence: `已成图 ${outputs.metrics?.completed || 0}/${outputs.metrics?.total || 0}`,
    },
    {
      id: 'review',
      label: '交付前复核',
      owner: '运营',
      passed: !outputs.metrics?.blockedOutputs && !rerunPlan.items?.length,
      clientMessage: '帮我把明显有问题的图先筛掉。',
      sellerAction: '按商业质量、文字风险、线稿结构、食品/说明图复核规则做筛选。',
      evidence: `商业可用率 ${outputs.metrics?.commercialReadyRate || 0}%`,
    },
    {
      id: 'delivery',
      label: '交付打包',
      owner: '系统',
      passed: deliveryBrief.status === 'ready',
      clientMessage: '确认后把图和说明一起发我。',
      sellerAction: '导出客户作品集、交付清单、报价说明和橱窗页文案。',
      evidence: deliveryBrief.statusLabel || '待补齐交付包',
    },
    {
      id: 'followup',
      label: '复购建议',
      owner: '销售',
      passed: deliveryBrief.status === 'ready' && storefrontPage.readyToPublish,
      clientMessage: '后面详情页和小红书封面也可以继续做。',
      sellerAction: '基于本次风格沉淀复购建议：详情页、社媒封面、活动海报、多风格对比。',
      evidence: `${benchmarkSummary.success}/${benchmarkSummary.total} live benchmark`,
    },
  ];
  const stages = stageDefinitions.map((stage, index) => ({
    ...stage,
    index: index + 1,
    status: stage.passed ? 'done' : blockers.length ? 'blocked' : 'pending',
  }));
  const passedStages = stages.filter(stage => stage.status === 'done').length;
  const status = blockers.length
    ? 'blocked'
    : passedStages === stages.length
      ? 'ready'
      : passedStages >= 3
        ? 'running'
        : 'draft';
  const statusLabel = {
    ready: '模拟可成交',
    running: '模拟推进中',
    blocked: '模拟被阻断',
    draft: '待补齐模拟素材',
  }[status];
  const readinessRate = stages.length ? Math.round((passedStages / stages.length) * 100) : 0;
  const score = Math.max(0, Math.min(100, Math.round(
    readinessRate * 0.55
    + (storefrontPage.readyToPublish ? 15 : 6)
    + Math.min(15, selectedCount * 2)
    + Math.min(10, Math.round((outputs.metrics?.commercialReadyRate || 0) / 10))
    - blockers.length * 10
  )));
  const nextActions = blockers.length ? blockers : warnings.length ? warnings : [
    '可以按当前橱窗页和报价说明模拟真实客户沟通。',
    '下一步进入交付前最终检查清单。',
  ];
  const conversation = stages.map(stage => ({
    stageId: stage.id,
    client: stage.clientMessage,
    seller: stage.sellerAction,
  }));

  return {
    version: 1,
    status,
    statusLabel,
    score,
    readinessRate,
    safeToProceed: status === 'ready' || status === 'running',
    simulatedClient: {
      name: `${category.name || showcase.category || '商品'}客户`,
      channel: platform.name || '线上咨询',
      targetProduct: showcase.productName || '未命名商品',
      requestedPackageId: packageOption.id,
    },
    orderBrief: {
      productName: showcase.productName || '',
      category: category.name || showcase.category || '',
      platform: platform.name || '',
      packageName: packageOption.name,
      deliverableCount: packageOption.deliverableCount,
      selectedPortfolioShots: selectedCount,
      completedShots: outputs.metrics?.completed || 0,
      commercialReadyRate: outputs.metrics?.commercialReadyRate || 0,
    },
    stages,
    conversation,
    blockers,
    warnings,
    nextActions,
    handoff: {
      storefrontStatus: storefrontPage.status,
      quoteReady: !!quoteSheet.recommendedPackage,
      deliveryStatus: deliveryBrief.status,
      recommendedPackage: packageOption,
      clientInputs: quoteSheet.clientInputs || [],
      revisionRules: quoteSheet.revisionRules || [],
    },
  };
}

export function buildProductDeliveryManifest(projectOrShowcase = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const outputs = evaluateProductOutputs(showcase);
  const portfolio = buildProductPortfolioSelection(showcase);
  const rerunPlan = buildProductRerunPlan(showcase);
  const deliveryBrief = buildProductDeliveryBrief(showcase, portfolio, outputs, rerunPlan);
  const serviceOffer = buildProductServiceOffer(showcase, portfolio);
  const quoteSheet = buildProductClientQuoteSheet(showcase, portfolio, deliveryBrief, serviceOffer);
  const storefrontPage = buildProductStorefrontPage(showcase, portfolio, deliveryBrief, serviceOffer, quoteSheet);
  const orderSimulation = buildProductOrderSimulation(projectOrShowcase, {
    outputs,
    portfolio,
    rerunPlan,
    deliveryBrief,
    serviceOffer,
    quoteSheet,
    storefrontPage,
  });
  const poster = buildProductServicePoster(showcase);
  const benchmarkSummary = getProductImageBenchmarkSummary();
  const shots = (Array.isArray(showcase.shots) ? showcase.shots : []).map((shot, index) => {
    const quality = evaluateProductShotQuality(shot, showcase);
    const shotType = getProductImageShotType(shot.typeId);
    const style = getProductImageStyle(shot.styleId || shotType.styleId);
    const visualStyle = getProductVisualStylePreset(shot.visualStylePresetId);
    return {
      index: index + 1,
      id: shot.id,
      title: shot.title || shotType.title,
      channel: shot.channel || shotType.channel,
      purpose: shot.samplePackRole || shotType.channel,
      size: shot.size || shotType.size,
      status: shot.status || 'draft',
      model: showcase.imageModelCustom || showcase.imageModel || DEFAULT_PRODUCT_IMAGE_MODEL,
      style: style.name,
      visualStyle: visualStyle.name,
      visualStylePresetId: visualStyle.id,
      promptTemplateId: shot.promptTemplateId || '',
      benchmark: quality.benchmark,
      deliveryDecision: quality.deliveryDecision,
      commercialDecision: quality.commercialDecision,
      directDeliverable: quality.directDeliverable,
      imageUrl: shot.imageUrl || '',
      fileName: shot.imageUrl ? getProductOutputFileName(showcase, shot, index) : '',
      qualityScore: quality.score,
      qualityLabel: quality.label,
      promptQualityScore: quality.promptQuality?.score ?? evaluateProductPromptQuality(showcase, shot).score,
      issues: quality.issues,
      warnings: quality.warnings,
      prompt: shot.prompt || '',
      negativePrompt: shot.neg || '',
    };
  });
  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    projectId: projectOrShowcase.id || '',
    projectName: projectOrShowcase.name || '',
    samplePackId: showcase.samplePackId || '',
    product: {
      name: showcase.productName || '',
      category: showcase.category || '',
      categoryTemplateId: getResolvedProductCategoryTemplate(showcase).id,
      platformId: getProductPlatformGuide(showcase.platformId).id,
      brandStyle: showcase.brandStyle || '',
      sellingPoints: splitList(showcase.sellingPoints),
      colorPalette: showcase.colorPalette || '',
      packageDetails: showcase.packageDetails || '',
    },
    servicePoster: {
      templateId: showcase.servicePosterTemplateId || '',
      title: poster.title,
      subtitle: poster.subtitle,
      deliverables: poster.deliverables,
      process: poster.process,
      proof: poster.proof,
      callToAction: poster.callToAction,
    },
    summary: {
      ready: outputs.ready,
      deliveryStatus: deliveryBrief.status,
      deliveryStatusLabel: deliveryBrief.statusLabel,
      score: outputs.score,
      portfolioReady: portfolio.ready,
      portfolioScore: portfolio.score,
      promptQualityScore: buildProductPromptQualityReportForShowcase(showcase).score,
      imageBenchmarkVersion: benchmarkSummary.version,
      imageBenchmarkSuccessRate: benchmarkSummary.successRate,
      total: outputs.metrics.total,
      downloadable: outputs.metrics.downloadable,
      completed: outputs.metrics.completed,
      failed: outputs.metrics.failed,
      pending: outputs.metrics.pending,
      averageShotScore: outputs.metrics.averageShotScore,
      styleCoverage: outputs.metrics.styleCoverage,
      qualityCheckRate: outputs.metrics.qualityCheckRate,
      outputAuditRate: outputs.metrics.outputAuditRate,
      commercialReadyRate: outputs.metrics.commercialReadyRate,
      directDeliverable: outputs.metrics.directDeliverable,
      reviewRequired: outputs.metrics.reviewRequired,
      rerunRequired: outputs.metrics.rerunRequired,
      blockedOutputs: outputs.metrics.blockedOutputs,
      selectedPortfolioShots: portfolio.selectedShots.length,
      storefrontStatus: storefrontPage.status,
      storefrontReady: storefrontPage.readyToPublish,
      orderSimulationStatus: orderSimulation.status,
      orderSimulationReady: orderSimulation.status === 'ready',
      rerunCandidates: rerunPlan.items.length,
    },
    portfolio: {
      ready: portfolio.ready,
      score: portfolio.score,
      selectedShotIds: portfolio.selectedShots.map(item => item.shot.id),
      coverage: portfolio.coverage,
      clientHighlights: portfolio.clientHighlights,
      recommendedPackageId: portfolio.recommendedPackage.id,
    },
    deliveryBrief,
    benchmark: benchmarkSummary,
    serviceOffer,
    quoteSheet,
    storefrontPage,
    orderSimulation,
    rerunPlan,
    issues: outputs.issues,
    warnings: outputs.warnings,
    shots,
  };
}

export function buildProductClientDeliveryPackage(projectOrShowcase = {}, options = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const manifest = buildProductDeliveryManifest(projectOrShowcase);
  const portfolio = buildProductPortfolioSelection(showcase, options);
  const rerunPlan = buildProductRerunPlan(showcase);
  const outputs = evaluateProductOutputs(showcase);
  const deliveryBrief = buildProductDeliveryBrief(showcase, portfolio, outputs, rerunPlan);
  const serviceOffer = buildProductServiceOffer(showcase, portfolio);
  const quoteSheet = buildProductClientQuoteSheet(showcase, portfolio, deliveryBrief, serviceOffer);
  const storefrontPage = buildProductStorefrontPage(showcase, portfolio, deliveryBrief, serviceOffer, quoteSheet);
  const orderSimulation = buildProductOrderSimulation(projectOrShowcase, {
    outputs,
    portfolio,
    rerunPlan,
    deliveryBrief,
    serviceOffer,
    quoteSheet,
    storefrontPage,
  });
  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    projectId: projectOrShowcase.id || '',
    projectName: projectOrShowcase.name || '',
    productName: showcase.productName || '',
    category: showcase.category || '',
    samplePackId: showcase.samplePackId || '',
    ready: deliveryBrief.status === 'ready',
    portfolio,
    deliveryBrief,
    serviceOffer,
    quoteSheet,
    storefrontPage,
    orderSimulation,
    rerunPlan,
    manifest,
    exportFiles: {
      manifest: `${showcase.productName || '商品图'}_商品图交付清单.json`,
      portfolio: `${showcase.productName || '商品图'}_客户作品集.md`,
    },
  };
}

export function renderProductStorefrontMarkdown(projectOrShowcase = {}, options = {}) {
  const pack = buildProductClientDeliveryPackage(projectOrShowcase, options);
  const page = pack.storefrontPage || {};
  const metrics = page.metrics || {};
  const galleryRows = (page.galleryShots || []).map(item =>
    `| ${item.index} | ${item.title} | ${item.purpose} | ${item.visualStyle} | ${item.qualityScore} | ${item.commercialLabel} | ${item.imageUrl || '未成图'} |`
  ).join('\n') || '| - | 暂无 | - | - | - | - | - |';
  const proofRows = (page.proofGallery || []).map(item =>
    `| ${item.index} | ${item.title} | ${item.categoryLabel} | ${item.useCase} | ${item.model} | ${item.promptQualityScore} |`
  ).join('\n') || '| - | 暂无 | - | - | - | - |';
  const sectionRows = (page.sections || []).map(section => [
    `### ${section.title}`,
    '',
    ...(section.items || []).map(item => `- ${item}`),
  ].join('\n')).join('\n\n');
  const checklistRows = (page.publishChecklist || []).map(item => `- [${item.passed ? 'x' : ' '}] ${item.label}`).join('\n');
  return [
    `# ${page.hero?.title || pack.serviceOffer.headline || '商品图接单橱窗页'}`,
    '',
    '> 商品图接单橱窗页',
    '',
    page.hero?.subtitle || pack.serviceOffer.subheadline || '',
    '',
    `- 橱窗状态：${page.statusLabel || '待生成素材'}`,
    `- 产品线：${page.hero?.productLine || pack.serviceOffer.productLine}`,
    `- 精选作品：${metrics.selectedShots || 0} 张`,
    `- 真实样图背书：${metrics.proofShots || 0} 张`,
    `- 商业可用率：${metrics.commercialReadyRate || 0}%`,
    '',
    '## 橱窗亮点',
    '',
    (page.highlights || []).map(item => `- ${item}`).join('\n') || '- 待补充橱窗亮点',
    '',
    '## 精选作品',
    '',
    '| # | 标题 | 用途 | 风格 | 质量分 | 商业状态 | 文件 |',
    '|---:|---|---|---|---:|---|---|',
    galleryRows,
    '',
    '## 真实样图背书',
    '',
    '| # | 模板 | 品类 | 用途 | 模型 | Prompt 分 |',
    '|---:|---|---|---|---|---:|',
    proofRows,
    '',
    sectionRows,
    '',
    '## 发布检查',
    '',
    checklistRows || '- [ ] 待生成发布检查',
    '',
    `行动引导：${page.hero?.callToAction || pack.serviceOffer.callToAction}`,
    '',
  ].join('\n');
}

export function renderProductOrderSimulationMarkdown(projectOrShowcase = {}, options = {}) {
  const pack = buildProductClientDeliveryPackage(projectOrShowcase, options);
  const simulation = pack.orderSimulation || buildProductOrderSimulation(projectOrShowcase, options);
  const brief = simulation.orderBrief || {};
  const stageRows = (simulation.stages || []).map(stage =>
    `| ${stage.index} | ${stage.label} | ${stage.owner} | ${stage.status} | ${stage.evidence} |`
  ).join('\n') || '| - | 暂无 | - | - | - |';
  const conversationRows = (simulation.conversation || []).map(item => [
    `### ${item.stageId}`,
    '',
    `客户：${item.client}`,
    '',
    `我方：${item.seller}`,
  ].join('\n')).join('\n\n');
  const nextRows = (simulation.nextActions || []).map(item => `- ${item}`).join('\n') || '- 暂无下一步动作';
  return [
    '# 商品图真实接单流程模拟',
    '',
    `- 模拟状态：${simulation.statusLabel || simulation.status}`,
    `- 模拟得分：${simulation.score || 0}`,
    `- 阶段通过率：${simulation.readinessRate || 0}%`,
    `- 客户渠道：${simulation.simulatedClient?.channel || '线上咨询'}`,
    `- 商品：${brief.productName || simulation.simulatedClient?.targetProduct || '未命名商品'}`,
    `- 推荐套餐：${brief.packageName || '待推荐'}`,
    `- 商业可用率：${brief.commercialReadyRate || 0}%`,
    '',
    '## 阶段表',
    '',
    '| # | 阶段 | 负责人 | 状态 | 证据 |',
    '|---:|---|---|---|---|',
    stageRows,
    '',
    '## 模拟沟通话术',
    '',
    conversationRows || '暂无模拟话术',
    '',
    '## 下一步',
    '',
    nextRows,
    '',
  ].join('\n');
}

export function renderProductClientDeliveryMarkdown(projectOrShowcase = {}, options = {}) {
  const pack = buildProductClientDeliveryPackage(projectOrShowcase, options);
  const brief = pack.deliveryBrief || {};
  const quoteSheet = pack.quoteSheet || {};
  const qualitySummary = brief.qualitySummary || {};
  const decisionCounts = qualitySummary.decisionCounts || {};
  const clientSummaryRows = (brief.clientSummary || []).map(item => `- ${item}`).join('\n')
    || '- 当前交付摘要待生成';
  const nextActionRows = (brief.nextActions || []).map(item => `- ${item}`).join('\n')
    || '- 当前无需额外处理，可按精选作品集给客户看。';
  const topRiskRows = (qualitySummary.topRisks || []).map(item => `- ${item.label} × ${item.count}`).join('\n')
    || '- 暂无高频风险';
  const selectedRows = pack.portfolio.selectedShots.map((item, index) => {
    const shot = item.shot;
    const decision = item.quality.deliveryDecision || {};
    return `| ${index + 1} | ${shot.title || '商品图'} | ${item.purpose} | ${item.visualStyle.name} | ${item.quality.score} | ${decision.label || '待复核'} | ${shot.imageUrl || '未成图'} |`;
  }).join('\n');
  const packageRows = pack.serviceOffer.packages.map(item =>
    `| ${item.name} | ${item.priceLabel} | ${item.deliverableCount} 张左右 | ${item.includes.join('、')} |`
  ).join('\n');
  const quoteScopeRows = (quoteSheet.deliveryScope || []).map(item => `- ${item}`).join('\n');
  const quoteInputRows = (quoteSheet.clientInputs || []).map(item => `- ${item}`).join('\n');
  const quoteRuleRows = (quoteSheet.revisionRules || []).map(item => `- ${item}`).join('\n');
  const proofRows = (quoteSheet.proofPoints || []).map(item => `- ${item}`).join('\n');
  const rerunRows = pack.rerunPlan.items.map(item =>
    `| ${item.index} | ${item.title} | ${item.qualityScore} | ${item.reasons.slice(0, 3).join('、')} |`
  ).join('\n') || '| - | 暂无 | - | 当前没有必须重跑的商品图 |';
  return [
    `# ${pack.productName || '商品图'}客户交付包`,
    '',
    `- 品类：${pack.category || '未填写'}`,
    `- 推荐套餐：${pack.serviceOffer.recommendedPackage.name}（${pack.serviceOffer.recommendedPackage.priceLabel}）`,
    `- 交付状态：${brief.statusLabel || (pack.ready ? '可发客户' : '待补齐')}`,
    `- 重跑建议：${pack.rerunPlan.summary}`,
    '',
    '## 交付摘要',
    '',
    clientSummaryRows,
    '',
    '## 质检摘要',
    '',
    `- 输出质检率：${qualitySummary.outputAuditRate || 0}%`,
    `- 平均成图分：${qualitySummary.averageShotScore || 0}`,
    `- 交付检查通过率：${qualitySummary.qualityCheckRate || 0}%`,
    `- 交付决策：直交 ${decisionCounts.deliverable || 0} / 复核 ${decisionCounts.review || 0} / 重跑 ${decisionCounts.rerun || 0} / 阻断 ${decisionCounts.blocked || 0}`,
    '',
    '### 高频风险',
    '',
    topRiskRows,
    '',
    '### 下一步处理',
    '',
    nextActionRows,
    '',
    '## 报价说明',
    '',
    `- ${quoteSheet.quoteHighlights?.[0] || `推荐套餐：${pack.serviceOffer.recommendedPackage.name}`}`,
    `- ${quoteSheet.quoteHighlights?.[1] || `当前精选作品：${pack.portfolio.selectedShots.length} 张`}`,
    `- ${quoteSheet.quoteHighlights?.[2] || `真实样例验证：${pack.manifest?.benchmark?.success || 0}/${pack.manifest?.benchmark?.total || 0}`}`,
    '',
    '### 交付范围',
    '',
    quoteScopeRows || '- 按客户商品需求交付主图、海报、详情页、社媒图和风格对比素材。',
    '',
    '### 客户需要提供',
    '',
    quoteInputRows || '- 商品图、产品链接、卖点、目标平台和风格偏好。',
    '',
    '### 重跑 / 复核规则',
    '',
    quoteRuleRows || '- 失败图、阻断图和文字风险图先重跑或人工复核后再交付。',
    '',
    '### 真实样例背书',
    '',
    proofRows || '- 当前暂无真实样例背书。',
    '',
    '## 我做什么 / 卖什么',
    '',
    pack.serviceOffer.sellWhat.map(item => `- ${item}`).join('\n'),
    '',
    '## 精选作品集',
    '',
    '| # | 标题 | 用途 | 风格 | 质量分 | 交付决策 | 文件 |',
    '|---:|---|---|---|---:|---|---|',
    selectedRows || '| - | 暂无 | - | - | - | - | - |',
    '',
    '## 服务套餐',
    '',
    '| 套餐 | 定位 | 交付数量 | 包含内容 |',
    '|---|---|---|---|',
    packageRows,
    '',
    '## 自动重跑计划',
    '',
    '| # | 标题 | 分数 | 原因 |',
    '|---:|---|---:|---|',
    rerunRows,
    '',
  ].join('\n');
}
