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
  buildProductClientPerspectiveReport,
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

function escapeHtmlValue(value = '') {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeHtmlAttr(value = '') {
  return escapeHtmlValue(value).replace(/`/g, '&#96;');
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

export const DELIVERY_TEMPLATES = [
  {
    id: 'compact',
    label: '简洁版',
    description: '仅含核心成图、报价和检查清单',
    sections: ['shots', 'quote', 'checklist'],
  },
  {
    id: 'full',
    label: '详细版',
    description: '包含完整作品集、交付摘要、流程模拟',
    sections: ['shots', 'portfolio', 'quote', 'checklist', 'brief', 'simulation'],
  },
  {
    id: 'branded',
    label: '品牌版',
    description: '带品牌橱窗、服务海报和案例背书',
    sections: ['shots', 'portfolio', 'quote', 'checklist', 'brief', 'simulation', 'storefront', 'poster', 'cases'],
  },
];

export function selectDeliveryTemplate(projectOrShowcase = {}, templateId = 'full') {
  const showcase = resolveProductShowcase(projectOrShowcase);
  showcase.deliveryTemplateId = templateId;
  return showcase.deliveryTemplateId;
}

export function getDeliveryTemplate(projectOrShowcase = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const templateId = showcase.deliveryTemplateId || 'full';
  return DELIVERY_TEMPLATES.find(t => t.id === templateId) || DELIVERY_TEMPLATES[1];
}

export function generateClientConfirmationLink(projectOrShowcase = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const brief = buildProductDeliveryBrief(showcase);
  const finalChecklist = buildProductFinalDeliveryChecklist(projectOrShowcase);
  const productName = toText(showcase.productName) || '商品图';
  const confirmationId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  const confirmationData = {
    id: confirmationId,
    generatedAt: Date.now(),
    productName,
    status: finalChecklist.status,
    statusLabel: finalChecklist.statusLabel,
    readyToSend: finalChecklist.readyToSend,
    score: finalChecklist.score,
    clientReadyRate: brief.qualitySummary?.clientReadyRate || 0,
    averageClientScore: brief.qualitySummary?.averageClientScore || 0,
    totalShots: (showcase.shots || []).length,
    completedShots: (showcase.shots || []).filter(s => s.status === 'completed').length,
    totalPrice: brief.qualitySummary?.estimatedTotalPrice || 0,
    nextActions: finalChecklist.nextActions.slice(0, 3),
  };

  return {
    ...confirmationData,
    shareableText: [
      `【${confirmationData.productName} — 商品图交付确认】`,
      `状态：${confirmationData.statusLabel}`,
      `成图进度：${confirmationData.completedShots}/${confirmationData.totalShots} 张`,
      `客户视角可接单率：${confirmationData.clientReadyRate}%`,
      `交付质量分：${confirmationData.score}`,
      `预估总价：¥${confirmationData.totalPrice}`,
      confirmationData.readyToSend ? '✅ 可直接交付' : `⚠️ ${confirmationData.nextActions[0] || '仍有待处理项'}`,
    ].join('\n'),
  };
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
  const clientPerspective = buildProductClientPerspectiveReport(showcase);
  const clientReadyRate = clientPerspective.clientReadyRate || 0;
  const averageClientScore = clientPerspective.averageClientScore || 0;
  const clientPerspectiveTier = clientPerspective.overallTier || 'needs_work';
  clientSummary.push(`客户视角：${clientReadyRate}% 可接单，均分 ${averageClientScore}`);
  if (clientReadyRate < 80 || averageClientScore < 70) {
    nextActions.push('客户视角偏低，先优化视觉吸引力、产品还原度和平台适配，再发客户');
  }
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
      clientReadyRate,
      averageClientScore,
      clientPerspectiveTier,
      clientTierCounts: clientPerspective.tierCounts || { excellent: 0, good: 0, needsWork: 0, total: 0 },
    },
    coverage,
    clientSummary,
    nextActions,
    clientPerspective,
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
      imageUrl: shot.archivedImageUrl || shot.imageUrl || '',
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

function buildFinalChecklistItem({ id, label, group, passed, evidence, action, weight = 1 }) {
  return {
    id,
    label,
    group,
    status: passed ? 'pass' : 'fail',
    passed: !!passed,
    evidence,
    action,
    weight,
  };
}

const DELIVERY_SECRET_PATTERNS = [
  {
    id: 'bearer_token',
    pattern: /\bbearer\s+[A-Za-z0-9._~+/=-]{20,}\b/gi,
  },
  {
    id: 'api_key_assignment',
    pattern: /\b(?:api[_-]?key|access[_-]?token|secret|token)\b\s*[:=]\s*['"]?[A-Za-z0-9._~+/=-]{12,}/gi,
  },
  {
    id: 'openai_style_key',
    pattern: /\bsk-[A-Za-z0-9_-]{12,}\b/g,
  },
  {
    id: 'hex_token',
    pattern: /\b[a-f0-9]{32,}\b/gi,
  },
];

function maskSecretMatch(value = '') {
  const text = String(value).replace(/\s+/g, ' ').trim();
  return text ? `[masked:${text.length}]` : '[masked]';
}

function appendSecretScanValue(value, path, result) {
  if (value === null || value === undefined) return;
  const type = typeof value;
  if (type !== 'string' && type !== 'number' && type !== 'boolean') return;
  const text = String(value);
  if (!text.trim()) return;
  result.checkedFields += 1;
  for (const item of DELIVERY_SECRET_PATTERNS) {
    item.pattern.lastIndex = 0;
    let match;
    while ((match = item.pattern.exec(text)) !== null) {
      result.matches.push({
        path,
        patternId: item.id,
        preview: maskSecretMatch(match[0]),
      });
      if (match[0].length === 0) break;
    }
  }
}

function walkSecretScanPayload(value, path, result, seen) {
  if (value === null || value === undefined) return;
  if (typeof value !== 'object') {
    appendSecretScanValue(value, path, result);
    return;
  }
  if (seen.has(value)) return;
  seen.add(value);
  if (Array.isArray(value)) {
    value.forEach((item, index) => walkSecretScanPayload(item, `${path}[${index}]`, result, seen));
    return;
  }
  for (const [key, child] of Object.entries(value)) {
    const childPath = path ? `${path}.${key}` : key;
    walkSecretScanPayload(child, childPath, result, seen);
  }
}

export function scanProductDeliveryPayloadForSecrets(payload = {}) {
  const result = {
    safe: true,
    checkedFields: 0,
    matches: [],
  };
  walkSecretScanPayload(payload, '', result, new WeakSet());
  result.safe = result.matches.length === 0;
  return result;
}

function getGlobalSecretPattern(pattern) {
  const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
  return new RegExp(pattern.source, flags);
}

export function redactProductDeliverySecretText(value = '') {
  let text = String(value);
  for (const item of DELIVERY_SECRET_PATTERNS) {
    text = text.replace(getGlobalSecretPattern(item.pattern), `[redacted:${item.id}]`);
  }
  return text;
}

export function redactProductDeliveryPayloadSecrets(value, seen = new WeakMap()) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return redactProductDeliverySecretText(value);
  if (typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);
  if (Array.isArray(value)) {
    const copy = [];
    seen.set(value, copy);
    value.forEach(item => copy.push(redactProductDeliveryPayloadSecrets(item, seen)));
    return copy;
  }
  const copy = {};
  seen.set(value, copy);
  for (const [key, child] of Object.entries(value)) {
    copy[key] = redactProductDeliveryPayloadSecrets(child, seen);
  }
  return copy;
}

export function buildProductFinalDeliveryChecklist(projectOrShowcase = {}, options = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const outputs = options.outputs || evaluateProductOutputs(showcase);
  const portfolio = options.portfolio || buildProductPortfolioSelection(showcase);
  const rerunPlan = options.rerunPlan || buildProductRerunPlan(showcase);
  const deliveryBrief = options.deliveryBrief || buildProductDeliveryBrief(showcase, portfolio, outputs, rerunPlan);
  const serviceOffer = options.serviceOffer || buildProductServiceOffer(showcase, portfolio);
  const quoteSheet = options.quoteSheet || buildProductClientQuoteSheet(showcase, portfolio, deliveryBrief, serviceOffer);
  const storefrontPage = options.storefrontPage || buildProductStorefrontPage(showcase, portfolio, deliveryBrief, serviceOffer, quoteSheet);
  const orderSimulation = options.orderSimulation || buildProductOrderSimulation(projectOrShowcase, {
    outputs,
    portfolio,
    rerunPlan,
    deliveryBrief,
    serviceOffer,
    quoteSheet,
    storefrontPage,
  });
  const promptReport = options.promptReport || buildProductPromptQualityReportForShowcase(showcase);
  const metrics = outputs.metrics || {};
  const selectedCount = portfolio.selectedShots?.length || 0;
  const packageOption = serviceOffer.recommendedPackage || PRODUCT_SERVICE_PACKAGES[0];
  const targetDeliverableCount = Math.min(packageOption.deliverableCount || 6, Math.max(6, metrics.total || 6));
  const productReady = !!(toText(showcase.productName) && toText(showcase.category) && toText(showcase.sellingPoints));
  const completedAll = (metrics.total || 0) > 0
    && (metrics.completed || 0) >= (metrics.total || 0)
    && (metrics.pending || 0) === 0
    && (metrics.failed || 0) === 0;
  const outputClean = completedAll
    && (metrics.blockedOutputs || 0) === 0
    && (metrics.rerunRequired || 0) === 0
    && rerunPlan.items.length === 0
    && (metrics.outputAuditRate || 0) >= 60;
  const portfolioReady = portfolio.ready && selectedCount >= Math.min(6, targetDeliverableCount);
  const commercialReady = (metrics.commercialReadyRate || 0) >= 75
    && (metrics.averageCommercialScore || 0) >= 75
    && selectedCount >= Math.min(6, targetDeliverableCount);
  const secretScan = options.secretScan || scanProductDeliveryPayloadForSecrets({
    product: {
      name: showcase.productName || '',
      category: showcase.category || '',
      brandStyle: showcase.brandStyle || '',
      audience: showcase.audience || '',
      sellingPoints: showcase.sellingPoints || '',
      packageDetails: showcase.packageDetails || '',
      colorPalette: showcase.colorPalette || '',
      referenceImageUrl: showcase.referenceImageUrl || '',
    },
    servicePoster: {
      title: showcase.serviceTitle || '',
      subtitle: showcase.serviceSubtitle || '',
      deliverables: showcase.serviceDeliverables || '',
      process: showcase.serviceProcess || '',
      proof: showcase.serviceProof || '',
      callToAction: showcase.serviceCallToAction || '',
    },
    shots: (Array.isArray(showcase.shots) ? showcase.shots : []).map((shot, index) => ({
      index: index + 1,
      id: shot.id || '',
      title: shot.title || '',
      channel: shot.channel || '',
      typeId: shot.typeId || '',
      styleId: shot.styleId || '',
      visualStylePresetId: shot.visualStylePresetId || '',
      promptTemplateId: shot.promptTemplateId || '',
      prompt: shot.prompt || '',
      negativePrompt: shot.neg || '',
      imageUrl: shot.archivedImageUrl || shot.imageUrl || '',
      referenceImageUrl: shot.referenceImageUrl || '',
      model: shot.model || showcase.imageModelCustom || showcase.imageModel || '',
    })),
    serviceOffer,
    quoteSheet,
    storefrontPage,
    orderSimulation,
    deliveryBrief,
    rerunPlan,
  });
  const safePayload = secretScan.safe;
  const secretEvidence = safePayload
    ? `已扫描 ${secretScan.checkedFields} 个交付字段，未发现敏感凭据文本`
    : `发现 ${secretScan.matches.length} 处疑似敏感凭据：${secretScan.matches.slice(0, 3).map(item => `${item.path || 'payload'}/${item.patternId}`).join('、')}`;
  const checks = [
    buildFinalChecklistItem({
      id: 'brief',
      label: '商品资料完整',
      group: '资料',
      passed: productReady,
      evidence: productReady ? `${showcase.productName} / ${showcase.category}` : '商品名称、品类或卖点仍缺失',
      action: '补齐商品名称、品类、卖点、包装信息和目标平台。',
      weight: 10,
    }),
    buildFinalChecklistItem({
      id: 'model_prompt',
      label: '模型与 Prompt 可交付',
      group: '生成',
      passed: !!toText(showcase.imageModelCustom || showcase.imageModel) && promptReport.ready && (promptReport.score || 0) >= 80,
      evidence: `Prompt ${promptReport.score || 0}，${promptReport.readyCount || 0}/${promptReport.total || 0} 通过`,
      action: '先运行 Prompt 优化，并确认模型、模板、负向词和平台约束。',
      weight: 10,
    }),
    buildFinalChecklistItem({
      id: 'generation',
      label: '全部成图完成',
      group: '生成',
      passed: completedAll,
      evidence: `完成 ${metrics.completed || 0}/${metrics.total || 0}，队列 ${metrics.pending || 0}，失败 ${metrics.failed || 0}`,
      action: '等待队列完成，或重试失败/缺失的商品图。',
      weight: 14,
    }),
    buildFinalChecklistItem({
      id: 'output_audit',
      label: '输出质检无阻断',
      group: '质检',
      passed: outputClean,
      evidence: `直交 ${metrics.directDeliverable || 0} / 复核 ${metrics.reviewRequired || 0} / 重跑 ${metrics.rerunRequired || 0} / 阻断 ${metrics.blockedOutputs || 0}`,
      action: '先处理重跑、阻断、占位图、文字风险和高风险线稿。',
      weight: 16,
    }),
    buildFinalChecklistItem({
      id: 'portfolio',
      label: '客户作品集够用',
      group: '交付',
      passed: portfolioReady,
      evidence: `精选 ${selectedCount} 张，作品集分 ${portfolio.score || 0}`,
      action: '补齐至少 6 张可展示成图，并覆盖主图、海报、详情、场景和细节。',
      weight: 12,
    }),
    buildFinalChecklistItem({
      id: 'commercial',
      label: '商业展示达标',
      group: '质检',
      passed: commercialReady,
      evidence: `商业可用率 ${metrics.commercialReadyRate || 0}%，商业均分 ${metrics.averageCommercialScore || 0}`,
      action: '优先替换不建议展示的图，保证客户看到的是高说服力样图。',
      weight: 12,
    }),
    buildFinalChecklistItem({
      id: 'client_perspective',
      label: '客户视角质检达标',
      group: '质检',
      passed: (deliveryBrief.qualitySummary?.clientReadyRate || 0) >= 80
        && (deliveryBrief.qualitySummary?.averageClientScore || 0) >= 70,
      evidence: `客户视角 ${deliveryBrief.qualitySummary?.clientReadyRate || 0}%｜均分 ${deliveryBrief.qualitySummary?.averageClientScore || 0}｜${deliveryBrief.qualitySummary?.clientPerspectiveTier || 'needs_work'}`,
      action: '提升视觉吸引力、产品还原度和平台适配，确保客户一看就懂、一看就想下单。',
      weight: 10,
    }),
    buildFinalChecklistItem({
      id: 'quote',
      label: '报价与规则可发送',
      group: '沟通',
      passed: !!quoteSheet.recommendedPackage && quoteSheet.safeToSend && (quoteSheet.revisionRules || []).length >= 3,
      evidence: quoteSheet.recommendedPackage ? `${quoteSheet.recommendedPackage.name} / ${quoteSheet.recommendedPackage.priceLabel}` : '报价套餐未生成',
      action: '补齐套餐、交付范围、客户需提供资料和复核/重跑规则。',
      weight: 8,
    }),
    buildFinalChecklistItem({
      id: 'storefront',
      label: '接单橱窗可发布',
      group: '展示',
      passed: storefrontPage.readyToPublish,
      evidence: `${storefrontPage.statusLabel || storefrontPage.status}，检查 ${storefrontPage.metrics?.checklistPassed || 0}/${storefrontPage.metrics?.checklistTotal || 0}`,
      action: '补齐橱窗主图、精选作品、真实样图背书和发布检查项。',
      weight: 8,
    }),
    buildFinalChecklistItem({
      id: 'order_simulation',
      label: '真实接单模拟闭环',
      group: '沟通',
      passed: orderSimulation.status === 'ready',
      evidence: `${orderSimulation.statusLabel || orderSimulation.status}，${orderSimulation.stages?.filter(stage => stage.status === 'done').length || 0}/${orderSimulation.stages?.length || 0} 阶段`,
      action: '先解决接单模拟里的阻断项，再进入真实客户沟通。',
      weight: 6,
    }),
    buildFinalChecklistItem({
      id: 'export_safety',
      label: '导出材料安全',
      group: '交付',
      passed: deliveryBrief.status === 'ready' && safePayload,
      evidence: secretEvidence,
      action: '确认交付清单、客户作品集、报价说明和橱窗文案均不包含密钥或私密配置。',
      weight: 4,
    }),
  ];
  const passedChecks = checks.filter(check => check.passed);
  const failedChecks = checks.filter(check => !check.passed);
  const manualReviewItems = [
    (metrics.reviewRequired || 0) > 0 ? `${metrics.reviewRequired} 张图建议人工复核后再发客户` : '',
    (quoteSheet.proofPoints || []).length < 3 ? '真实样例背书偏少，建议补充案例说明' : '',
    storefrontPage.status === 'review' ? '橱窗页可分享但建议补齐发布检查' : '',
    ((deliveryBrief.qualitySummary?.clientTierCounts?.needsWork || 0) > 0)
      ? `${deliveryBrief.qualitySummary?.clientTierCounts?.needsWork || 0} 张成图客户视角需优化（视觉吸引力、产品还原度或平台适配）`
      : '',
  ].filter(Boolean);
  const totalWeight = checks.reduce((sum, check) => sum + check.weight, 0);
  const passedWeight = checks.reduce((sum, check) => sum + (check.passed ? check.weight : 0), 0);
  const notBlocked = failedChecks.length === 0;
  const readyToSend = notBlocked && manualReviewItems.length === 0;
  const safeToDeliver = readyToSend;
  const status = failedChecks.length
    ? 'blocked'
    : manualReviewItems.length
      ? 'review'
      : 'ready';
  const statusLabel = {
    ready: '可直接交付',
    review: '可交付，需最终人工复核',
    blocked: '交付前阻断',
  }[status];
  const nextActions = failedChecks.length
    ? failedChecks.slice(0, 4).map(check => check.action)
    : manualReviewItems.length
      ? manualReviewItems
      : ['可以导出客户作品集、交付清单、橱窗文案和接单模拟话术。'];

  return {
    version: 1,
    status,
    statusLabel,
    notBlocked,
    readyToSend,
    safeToDeliver,
    manualReviewRequired: manualReviewItems.length > 0,
    secretScan,
    score: totalWeight ? Math.round((passedWeight / totalWeight) * 100) : 0,
    passRate: checks.length ? Math.round((passedChecks.length / checks.length) * 100) : 0,
    checks,
    blockingChecks: failedChecks,
    manualReviewItems,
    nextActions,
    metrics: {
      passedChecks: passedChecks.length,
      totalChecks: checks.length,
      blockingChecks: failedChecks.length,
      manualReviewItems: manualReviewItems.length,
      selectedPortfolioShots: selectedCount,
      completedShots: metrics.completed || 0,
      totalShots: metrics.total || 0,
      outputAuditRate: metrics.outputAuditRate || 0,
      commercialReadyRate: metrics.commercialReadyRate || 0,
      notBlocked,
      readyToSend,
      secretScanMatches: secretScan.matches.length,
      orderSimulationStatus: orderSimulation.status,
      storefrontStatus: storefrontPage.status,
      clientReadyRate: deliveryBrief.qualitySummary?.clientReadyRate || 0,
      averageClientScore: deliveryBrief.qualitySummary?.averageClientScore || 0,
      clientPerspectiveTier: deliveryBrief.qualitySummary?.clientPerspectiveTier || 'needs_work',
      clientNeedsWork: deliveryBrief.qualitySummary?.clientTierCounts?.needsWork || 0,
    },
  };
}

export function buildProductDeliveryManifest(projectOrShowcase = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const outputs = evaluateProductOutputs(showcase);
  const portfolio = buildProductPortfolioSelection(showcase);
  const rerunPlan = buildProductRerunPlan(showcase);
  const deliveryBrief = buildProductDeliveryBrief(showcase, portfolio, outputs, rerunPlan);
  const clientPerspective = deliveryBrief.clientPerspective || buildProductClientPerspectiveReport(showcase);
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
  const finalChecklist = buildProductFinalDeliveryChecklist(projectOrShowcase, {
    outputs,
    portfolio,
    rerunPlan,
    deliveryBrief,
    serviceOffer,
    quoteSheet,
    storefrontPage,
    orderSimulation,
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
      imageUrl: shot.archivedImageUrl || shot.imageUrl || '',
      fileName: (shot.archivedImageUrl || shot.imageUrl) ? getProductOutputFileName(showcase, shot, index) : '',
      qualityScore: quality.score,
      qualityLabel: quality.label,
      promptQualityScore: quality.promptQuality?.score ?? evaluateProductPromptQuality(showcase, shot).score,
      issues: quality.issues,
      warnings: quality.warnings,
      prompt: shot.prompt || '',
      negativePrompt: shot.neg || '',
      clientScore: quality.clientScore || 0,
      clientChecks: quality.clientChecks || [],
    };
  });
  const manifest = {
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
      finalChecklistStatus: finalChecklist.status,
      finalChecklistNotBlocked: finalChecklist.notBlocked,
      finalChecklistReady: finalChecklist.readyToSend,
      finalChecklistScore: finalChecklist.score,
      finalChecklistBlocked: finalChecklist.metrics.blockingChecks,
      finalChecklistSecretFindings: finalChecklist.metrics.secretScanMatches,
      rerunCandidates: rerunPlan.items.length,
      clientReadyRate: deliveryBrief.qualitySummary?.clientReadyRate || 0,
      averageClientScore: deliveryBrief.qualitySummary?.averageClientScore || 0,
      clientPerspectiveScore: deliveryBrief.qualitySummary?.averageClientScore || 0,
      clientPerspectiveTier: deliveryBrief.qualitySummary?.clientPerspectiveTier || 'needs_work',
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
    finalChecklist,
    rerunPlan,
    issues: outputs.issues,
    warnings: outputs.warnings,
    shots,
    clientPerspective,
  };
  return redactProductDeliveryPayloadSecrets(manifest);
}

export function buildProductClientDeliveryPackage(projectOrShowcase = {}, options = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const manifest = buildProductDeliveryManifest(projectOrShowcase);
  const portfolio = buildProductPortfolioSelection(showcase, options);
  const rerunPlan = buildProductRerunPlan(showcase);
  const outputs = evaluateProductOutputs(showcase);
  const deliveryBrief = buildProductDeliveryBrief(showcase, portfolio, outputs, rerunPlan);
  const clientPerspective = deliveryBrief.clientPerspective || buildProductClientPerspectiveReport(showcase);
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
  const finalChecklist = buildProductFinalDeliveryChecklist(projectOrShowcase, {
    outputs,
    portfolio,
    rerunPlan,
    deliveryBrief,
    serviceOffer,
    quoteSheet,
    storefrontPage,
    orderSimulation,
  });
  const pack = {
    version: 1,
    generatedAt: new Date().toISOString(),
    projectId: projectOrShowcase.id || '',
    projectName: projectOrShowcase.name || '',
    productName: showcase.productName || '',
    category: showcase.category || '',
    samplePackId: showcase.samplePackId || '',
    ready: deliveryBrief.status === 'ready',
    readyToSend: finalChecklist.readyToSend,
    portfolio,
    deliveryBrief,
    serviceOffer,
    quoteSheet,
    storefrontPage,
    orderSimulation,
    finalChecklist,
    rerunPlan,
    manifest,
    exportFiles: {
      manifest: `${showcase.productName || '商品图'}_商品图交付清单.json`,
      portfolio: `${showcase.productName || '商品图'}_客户作品集.md`,
    },
    clientPerspective,
  };
  return redactProductDeliveryPayloadSecrets(pack);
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

function renderStorefrontHtmlImage(item = {}, className = '') {
  const title = item.title || item.categoryLabel || '商品图';
  if (item.imageUrl) {
    return `<img src="${escapeHtmlAttr(item.imageUrl)}" alt="${escapeHtmlAttr(title)}" class="${className}" />`;
  }
  return `<div class="image-placeholder ${className}"><span>${escapeHtmlValue(title)}</span></div>`;
}

function renderStorefrontHtmlList(items = []) {
  return items.length
    ? `<ul>${items.map(item => `<li>${escapeHtmlValue(item)}</li>`).join('')}</ul>`
    : '<p class="muted">待补充</p>';
}

export function renderProductStorefrontHtml(projectOrShowcase = {}, options = {}) {
  const pack = buildProductClientDeliveryPackage(projectOrShowcase, options);
  const page = pack.storefrontPage || {};
  const metrics = page.metrics || {};
  const hero = page.hero || {};
  const gallery = Array.isArray(page.galleryShots) ? page.galleryShots : [];
  const proofGallery = Array.isArray(page.proofGallery) ? page.proofGallery : [];
  const packages = Array.isArray(page.packages) ? page.packages : [];
  const sections = Array.isArray(page.sections) ? page.sections : [];
  const checklist = Array.isArray(page.publishChecklist) ? page.publishChecklist : [];
  const title = hero.title || pack.serviceOffer?.headline || '商品图接单橱窗页';
  const subtitle = hero.subtitle || pack.serviceOffer?.subheadline || '';
  const heroImage = gallery.find(item => item.imageUrl) || proofGallery.find(item => item.imageUrl) || gallery[0] || proofGallery[0] || {};
  const html = [
    '<!doctype html>',
    '<html lang="zh-CN">',
    '<head>',
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    `<title>${escapeHtmlValue(title)}</title>`,
    '<style>',
    ':root{color-scheme:dark;--bg:#0b1018;--panel:#111827;--line:#263244;--text:#f7fafc;--muted:#9aa4b2;--accent:#38bdf8;--ok:#34d399;--warn:#fbbf24;--bad:#fb7185;}',
    '*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;line-height:1.5;}',
    '.page{width:min(1120px,calc(100% - 32px));margin:0 auto;padding:28px 0 44px}.hero{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(300px,.95fr);gap:22px;align-items:stretch;min-height:520px}.hero-copy,.panel,.card{border:1px solid var(--line);background:rgba(17,24,39,.72);border-radius:12px}.hero-copy{display:flex;flex-direction:column;justify-content:space-between;padding:28px}.eyebrow{color:var(--accent);font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}.hero h1{font-size:42px;line-height:1.08;margin:12px 0 14px;letter-spacing:0}.hero p{color:var(--muted);font-size:15px;margin:0}.cta{display:inline-flex;margin-top:22px;border:1px solid rgba(56,189,248,.35);background:rgba(56,189,248,.12);color:#bae6fd;border-radius:10px;padding:12px 16px;font-weight:700;text-decoration:none}.hero-media{overflow:hidden;border:1px solid var(--line);border-radius:12px;background:#070b12}.hero-img{width:100%;height:100%;min-height:520px;object-fit:cover;display:block}.image-placeholder{display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#172033,#0f172a);color:var(--muted);text-align:center;padding:22px}.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:18px 0 0}.metric{border:1px solid var(--line);background:rgba(15,23,42,.7);border-radius:10px;padding:12px}.metric span{display:block;color:var(--muted);font-size:12px}.metric strong{display:block;font-size:24px;margin-top:4px}.section{margin-top:26px}.section h2{font-size:20px;margin:0 0 12px}.gallery{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.shot-img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}.card{overflow:hidden}.card-body{padding:12px}.card h3{font-size:14px;margin:0}.card p,.muted{color:var(--muted);font-size:12px;margin:6px 0 0}.badge{display:inline-flex;border:1px solid var(--line);border-radius:999px;padding:4px 8px;margin-top:8px;color:#cbd5e1;font-size:11px}.packages{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.package{padding:16px}.package h3{margin:0 0 6px}.package ul,.section ul{padding-left:18px;color:#cbd5e1;font-size:13px}.content-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}.panel{padding:16px}.checklist{display:flex;flex-wrap:wrap;gap:8px}.check{border:1px solid var(--line);border-radius:999px;padding:8px 10px;font-size:12px;color:#cbd5e1}.check.ok{border-color:rgba(52,211,153,.35);background:rgba(52,211,153,.08);color:#a7f3d0}.check.warn{border-color:rgba(251,191,36,.35);background:rgba(251,191,36,.08);color:#fde68a}.share{white-space:pre-wrap;color:#cbd5e1;font-size:13px}.footer{margin-top:28px;color:var(--muted);font-size:12px;text-align:center}@media(max-width:820px){.page{width:min(100% - 24px,1120px);padding-top:16px}.hero,.content-grid{grid-template-columns:1fr}.hero h1{font-size:30px}.metrics,.packages,.gallery{grid-template-columns:1fr 1fr}.hero-img{min-height:340px}}@media(max-width:520px){.metrics,.packages,.gallery{grid-template-columns:1fr}}',
    '</style>',
    '</head>',
    '<body>',
    '<main class="page">',
    '<section class="hero">',
    '<div class="hero-copy">',
    '<div>',
    `<div class="eyebrow">${escapeHtmlValue(hero.productLine || pack.serviceOffer?.productLine || '商品图接单展示')}</div>`,
    `<h1>${escapeHtmlValue(title)}</h1>`,
    `<p>${escapeHtmlValue(subtitle)}</p>`,
    `<a class="cta" href="#contact">${escapeHtmlValue(hero.callToAction || pack.serviceOffer?.callToAction || '发送商品资料，开始定制')}</a>`,
    '</div>',
    '<div class="metrics">',
    `<div class="metric"><span>精选作品</span><strong>${metrics.selectedShots || 0}</strong></div>`,
    `<div class="metric"><span>真实背书</span><strong>${metrics.proofShots || 0}</strong></div>`,
    `<div class="metric"><span>商业可用率</span><strong>${metrics.commercialReadyRate || 0}%</strong></div>`,
    `<div class="metric"><span>发布检查</span><strong>${metrics.checklistPassed || 0}/${metrics.checklistTotal || 0}</strong></div>`,
    '</div>',
    '</div>',
    `<div class="hero-media">${renderStorefrontHtmlImage(heroImage, 'hero-img')}</div>`,
    '</section>',
    '<section class="section">',
    '<h2>精选作品</h2>',
    '<div class="gallery">',
    (gallery.length ? gallery : [{}]).map(item => `
      <article class="card">
        ${renderStorefrontHtmlImage(item, 'shot-img')}
        <div class="card-body">
          <h3>${escapeHtmlValue(item.title || '待生成商品图')}</h3>
          <p>${escapeHtmlValue([item.purpose, item.visualStyle].filter(Boolean).join(' · ') || '先生成成图后展示')}</p>
          <span class="badge">${escapeHtmlValue(item.commercialLabel || item.deliveryLabel || '待复核')}</span>
        </div>
      </article>
    `).join(''),
    '</div>',
    '</section>',
    '<section class="section">',
    '<h2>服务套餐</h2>',
    '<div class="packages">',
    packages.map(item => `
      <article class="panel package">
        <h3>${escapeHtmlValue(item.name)}</h3>
        <p>${escapeHtmlValue(item.priceLabel)} · ${Number(item.deliverableCount || 0)} 张左右</p>
        ${renderStorefrontHtmlList(item.includes || [])}
      </article>
    `).join('') || '<div class="panel muted">待生成套餐说明</div>',
    '</div>',
    '</section>',
    '<section class="section content-grid">',
    sections.map(section => `
      <article class="panel">
        <h2>${escapeHtmlValue(section.title)}</h2>
        ${renderStorefrontHtmlList(section.items || [])}
      </article>
    `).join(''),
    '</section>',
    '<section class="section">',
    '<h2>发布检查</h2>',
    '<div class="checklist">',
    checklist.map(item => `<span class="check ${item.passed ? 'ok' : 'warn'}">${item.passed ? 'OK' : 'Fix'} ${escapeHtmlValue(item.label)}</span>`).join('') || '<span class="check warn">待生成发布检查</span>',
    '</div>',
    '</section>',
    '<section id="contact" class="section panel">',
    '<h2>联系与接单文案</h2>',
    `<div class="share">${escapeHtmlValue(page.shareCopy || hero.callToAction || '')}</div>`,
    '</section>',
    `<div class="footer">生成时间：${escapeHtmlValue(pack.generatedAt || new Date().toISOString())} · ${escapeHtmlValue(page.statusLabel || page.status || '待发布')}</div>`,
    '</main>',
    '</body>',
    '</html>',
  ].join('\n');
  return redactProductDeliverySecretText(html);
}

export function buildProductClientConversationPack(projectOrShowcase = {}, options = {}) {
  const showcase = resolveProductShowcase(projectOrShowcase);
  const pack = buildProductClientDeliveryPackage(projectOrShowcase, options);
  const quote = pack.quoteSheet || {};
  const offer = pack.serviceOffer || {};
  const storefront = pack.storefrontPage || {};
  const checklist = pack.finalChecklist || {};
  const productName = pack.productName || showcase.productName || '你的商品';
  const packageOption = quote.recommendedPackage || offer.recommendedPackage || PRODUCT_SERVICE_PACKAGES[0];
  const missingInputs = [
    !toText(showcase.productName) ? '商品名称或商品链接' : '',
    !toText(showcase.category) ? '商品品类' : '',
    !toText(showcase.sellingPoints) ? '核心卖点/主打功效' : '',
    !toText(showcase.packageDetails) ? '包装外观细节' : '',
    !toText(showcase.brandStyle) ? '希望呈现的风格调性' : '',
    !toText(showcase.referenceImageUrl) ? '商品实拍图或参考图' : '',
  ].filter(Boolean);
  const clientInputs = (quote.clientInputs || []).length
    ? quote.clientInputs
    : ['商品实拍图', '商品名称/链接', '核心卖点', '目标平台', '参考风格'];
  const deliveryScope = (quote.deliveryScope || offer.sellWhat || []).slice(0, 5);
  const revisionRules = (quote.revisionRules || []).length
    ? quote.revisionRules
    : ['失败图、明显跑偏图和文字风险图会先重跑或复核', '客户确认方向后再进入批量交付'];
  const intakeMessage = [
    `你好，我可以帮你做 ${productName} 的 AI 商品图。`,
    `为了先判断适合做哪一类图，请发我：${clientInputs.slice(0, 5).join('、')}。`,
    '如果你有想参考的店铺、海报或小红书风格，也可以一起发，我会按用途拆成主图、海报、详情页、场景图和细节图。',
  ].join('\n');
  const quoteMessage = [
    quote.headline || offer.headline || '商品图定制报价说明',
    offer.subheadline || '',
    '',
    `我建议先按「${packageOption.name}」做，定位：${packageOption.priceLabel}，预计交付 ${packageOption.deliverableCount} 张左右。`,
    deliveryScope.length ? `交付范围：${deliveryScope.join('、')}。` : '',
    revisionRules.length ? `复核规则：${revisionRules.join('；')}。` : '',
    quote.proofPoints?.length ? `样图背书：${quote.proofPoints.slice(0, 2).join('；')}。` : '',
  ].filter(Boolean).join('\n');
  const missingInfoMessage = missingInputs.length
    ? [
      '这边还差几项资料，补齐后出图会更稳定：',
      ...missingInputs.map(item => `- ${item}`),
      '',
      '你可以直接按这个顺序发，不需要整理成文档。',
    ].join('\n')
    : '资料已经基本齐，可以先按当前方案生成首轮商品图。';
  const deliveryMessage = [
    `这组 ${productName} 商品图当前状态：${pack.readyToSend ? '可整理发送' : checklist.statusLabel || pack.deliveryBrief?.statusLabel || '待复核'}。`,
    `精选作品 ${pack.portfolio?.selectedShots?.length || 0} 张，橱窗状态：${storefront.statusLabel || storefront.status || '待生成'}。`,
    checklist.readyToSend
      ? '我会把成图、交付清单、提示词和橱窗文案一起整理给你。'
      : `交付前还需要处理：${(checklist.nextActions || ['等待成图或复核风险图']).slice(0, 3).join('；')}。`,
  ].join('\n');
  const revisionPolicy = [
    '重跑 / 修改说明：',
    ...revisionRules.map(item => `- ${item}`),
    '- 如果客户更换商品、风格或平台，建议作为新一轮需求重新出图，避免前后风格混乱。',
  ].join('\n');
  const packResult = {
    version: 1,
    status: checklist.readyToSend ? 'ready' : checklist.notBlocked ? 'review' : 'blocked',
    statusLabel: checklist.readyToSend ? '可直接发送客户' : checklist.notBlocked ? '发送前复核' : '先处理阻断项',
    productName,
    recommendedPackage: packageOption,
    intakeMessage,
    quoteMessage,
    missingInfoMessage,
    deliveryMessage,
    revisionPolicy,
    quickReplies: [
      '可以，先发商品图和卖点',
      '我想先做一组主图和海报',
      '我需要小红书/淘宝风格',
      '我先补参考图和产品链接',
    ],
    missingInputs,
    deliveryScope,
    revisionRules,
  };
  return redactProductDeliveryPayloadSecrets(packResult);
}

export function renderProductClientConversationMarkdown(projectOrShowcase = {}, options = {}) {
  const conversation = buildProductClientConversationPack(projectOrShowcase, options);
  return [
    '# 商品图客户沟通话术',
    '',
    `- 商品：${conversation.productName || '未命名商品'}`,
    `- 状态：${conversation.statusLabel || conversation.status}`,
    `- 推荐套餐：${conversation.recommendedPackage?.name || '待推荐'}（${conversation.recommendedPackage?.priceLabel || '待确认'}）`,
    '',
    '## 需求确认',
    '',
    conversation.intakeMessage,
    '',
    '## 报价说明',
    '',
    conversation.quoteMessage,
    '',
    '## 补资料提醒',
    '',
    conversation.missingInfoMessage,
    '',
    '## 交付说明',
    '',
    conversation.deliveryMessage,
    '',
    '## 重跑 / 修改规则',
    '',
    conversation.revisionPolicy,
    '',
    '## 快捷回复',
    '',
    (conversation.quickReplies || []).map(item => `- ${item}`).join('\n'),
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

export function renderProductFinalDeliveryChecklistMarkdown(projectOrShowcase = {}, options = {}) {
  const pack = buildProductClientDeliveryPackage(projectOrShowcase, options);
  const checklist = pack.finalChecklist || buildProductFinalDeliveryChecklist(projectOrShowcase, options);
  const checkRows = (checklist.checks || []).map(item =>
    `| ${item.group} | ${item.label} | ${item.status} | ${item.weight} | ${item.evidence} | ${item.action} |`
  ).join('\n') || '| - | 暂无 | - | - | - | - |';
  const blockerRows = (checklist.blockingChecks || []).map(item => `- ${item.label}（权重 ${item.weight}）：${item.action}`).join('\n') || '- 无阻断项';
  const reviewRows = (checklist.manualReviewItems || []).map(item => `- ${item}`).join('\n') || '- 无额外人工复核项';
  const nextRows = (checklist.nextActions || []).map(item => `- ${item}`).join('\n') || '- 暂无下一步动作';
  const totalWeight = (checklist.checks || []).reduce((sum, c) => sum + c.weight, 0);
  const passedWeight = (checklist.checks || []).reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0);
  return [
    '# 商品图交付前最终检查清单',
    '',
    `- 最终状态：${checklist.statusLabel || checklist.status}`,
    `- 检查得分：${checklist.score || 0}（加权：通过 ${passedWeight}/${totalWeight}）`,
    `- 检查通过率：${checklist.passRate || 0}%`,
    `- 无阻断项：${checklist.notBlocked ? '是' : '否'}`,
    `- 可直接发客户：${checklist.readyToSend ? '是' : '否'}`,
    `- 需人工复核：${checklist.manualReviewRequired ? '是' : '否'}`,
    `- 商品：${pack.productName || '未命名商品'}`,
    `- 推荐套餐：${pack.serviceOffer?.recommendedPackage?.name || '待推荐'}`,
    '',
    '## 检查项',
    '',
    '| 分组 | 检查项 | 状态 | 权重 | 证据 | 处理动作 |',
    '|---|---|---|---|---|---|',
    checkRows,
    '',
    '## 权重分布',
    '',
    ...((checklist.checks || []).map(c => `- **${c.label}**（权重 ${c.weight}）：${c.passed ? '✅ 通过' : '❌ 未通过'}`)),
    '',
    '## 客户视角',
    '',
    `- 客户可接单率：${pack.clientPerspective?.clientReadyRate || 0}%`,
    `- 客户视角均分：${pack.clientPerspective?.averageClientScore || 0}`,
    `- 总体等级：${pack.clientPerspective?.overallLabel || '待评估'}`,
    `- 优选 ${pack.clientPerspective?.tierCounts?.excellent || 0} / 可接单 ${pack.clientPerspective?.tierCounts?.good || 0} / 需优化 ${pack.clientPerspective?.tierCounts?.needsWork || 0}`,
    `${(pack.clientPerspective?.topIssues || []).slice(0, 3).map(item => `  - ${item.shotTitle}: ${item.issue}`).join('\n') || ''}`,
    `${(pack.clientPerspective?.clientReadyRate || 0) < 80 || (pack.clientPerspective?.averageClientScore || 0) < 70 ? '\n**⚠️ 先优化后再发客户**\n' : ''}`,
    '',
    '## 阻断项',
    '',
    blockerRows,
    '',
    '## 人工复核',
    '',
    reviewRows,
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
  const finalChecklist = pack.finalChecklist || {};
  const qualitySummary = brief.qualitySummary || {};
  const decisionCounts = qualitySummary.decisionCounts || {};
  const finalChecklistRows = (finalChecklist.checks || []).map(item =>
    `- [${item.passed ? 'x' : ' '}] ${item.group} / ${item.label}：${item.evidence}`
  ).join('\n') || '- [ ] 待生成最终检查清单';
  const finalNextRows = (finalChecklist.nextActions || []).map(item => `- ${item}`).join('\n') || '- 暂无下一步动作';
  const clientSummaryRows = (brief.clientSummary || []).map(item => `- ${item}`).join('\n')
    || '- 当前交付摘要待生成';
  const nextActionRows = (brief.nextActions || []).map(item => `- ${item}`).join('\n')
    || '- 当前无需额外处理，可按精选作品集给客户看。';
  const topRiskRows = (qualitySummary.topRisks || []).map(item => `- ${item.label} × ${item.count}`).join('\n')
    || '- 暂无高频风险';
  const selectedRows = pack.portfolio.selectedShots.map((item, index) => {
    const shot = item.shot;
    const decision = item.quality.deliveryDecision || {};
    return `| ${index + 1} | ${shot.title || '商品图'} | ${item.purpose} | ${item.visualStyle.name} | ${item.quality.score} | ${decision.label || '待复核'} | ${shot.archivedImageUrl || shot.imageUrl || '未成图'} |`;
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
    `- 最终检查：${finalChecklist.statusLabel || finalChecklist.status || '待检查'}（${finalChecklist.score || 0} 分）`,
    `- 重跑建议：${pack.rerunPlan.summary}`,
    '',
    '## 交付前最终检查',
    '',
    finalChecklistRows,
    '',
    '### 最终下一步',
    '',
    finalNextRows,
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
    '## 客户视角评估',
    '',
    `- **总体等级**：${pack.clientPerspective?.overallLabel || '待评估'}`,
    `- **客户可接单率**：${pack.clientPerspective?.clientReadyRate || 0}%（≥80% 才建议接单）`,
    `- **客户视角均分**：${pack.clientPerspective?.averageClientScore || 0}（满分100）`,
    `- **等级分布**：优选 ${pack.clientPerspective?.tierCounts?.excellent || 0} 张 / 可接单 ${pack.clientPerspective?.tierCounts?.good || 0} 张 / 需优化 ${pack.clientPerspective?.tierCounts?.needsWork || 0} 张`,
    pack.clientPerspective?.summary ? `- **总结**：${pack.clientPerspective.summary}` : '',
    `${(pack.clientPerspective?.topIssues || []).slice(0, 3).length ? '\n**Top 问题**：\n' + pack.clientPerspective.topIssues.slice(0, 3).map(item => `  - ${item.shotTitle}: ${item.issue}`).join('\n') : ''}`,
    `${(pack.clientPerspective?.clientReadyRate || 0) < 80 || (pack.clientPerspective?.averageClientScore || 0) < 70 ? '\n**⚠️ 先优化后再发客户**\n' : ''}`,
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
