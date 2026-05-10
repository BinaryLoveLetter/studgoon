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
import {
  applyProductShowcaseExample,
  getProductSamplePack,
} from './ProductShowcaseExamples.js';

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

export const PRODUCT_IMAGE_BENCHMARK_VERSION = 'imge-2-product-benchmark-20260510';

export const PRODUCT_IMAGE_BENCHMARK_CASES = [
  {
    id: 'skincare_white_main',
    templateId: 'amazon_compliance_main',
    categoryTemplateId: 'skincare',
    visualStylePresetId: 'commercial_photo_clean',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'skincare_white_main.png',
    notes: ['Clean white-background skincare packshot with blank label area.'],
  },
  {
    id: 'skincare_hard_shadow',
    templateId: 'hard_shadow_social_poster',
    categoryTemplateId: 'skincare',
    visualStylePresetId: 'hard_shadow_graphic_photo',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'skincare_hard_shadow.png',
    notes: ['Usable hard-shadow skincare poster with full product visibility.'],
  },
  {
    id: 'fragrance_luxury_poster',
    templateId: 'luxury_reflection',
    categoryTemplateId: 'fragrance',
    visualStylePresetId: 'low_key_studio',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'fragrance_luxury_poster.png',
    notes: ['High-end fragrance still life with blank label plate and strong material rendering.'],
  },
  {
    id: 'food_texture_closeup',
    templateId: 'food_texture_closeup',
    categoryTemplateId: 'packaged_food',
    visualStylePresetId: 'food_appetite_closeup',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'food_texture_closeup.png',
    notes: ['Package label stayed blank in the reviewed sample.', 'Packaged food still needs manual text review before delivery.'],
  },
  {
    id: 'jewelry_macro',
    templateId: 'jewelry_macro_detail',
    categoryTemplateId: 'jewelry',
    visualStylePresetId: 'jewelry_sparkle_macro',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'jewelry_macro.png',
    notes: ['Jewelry macro sample has usable sparkle, metal edge and scale cues.'],
  },
  {
    id: 'electronics_amazon_main',
    templateId: 'amazon_compliance_main',
    categoryTemplateId: 'electronics',
    visualStylePresetId: 'studio_packshot_high_key',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'electronics_amazon_main.png',
    notes: ['Clean marketplace main image with no logo or text pollution.'],
  },
  {
    id: 'home_window_light',
    templateId: 'xiaohongshu_lifestyle',
    categoryTemplateId: 'home_living',
    visualStylePresetId: 'soft_window_light',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'home_window_light.png',
    notes: ['Soft window-light home scene is usable for lifestyle display.'],
  },
  {
    id: 'apparel_bundle',
    templateId: 'marketplace_bundle',
    categoryTemplateId: 'apparel',
    visualStylePresetId: 'studio_packshot_high_key',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'apparel_bundle.png',
    notes: ['Bundle composition is clean and suitable for client portfolio display.'],
  },
  {
    id: 'instruction_line_detail',
    templateId: 'instruction_line_detail',
    categoryTemplateId: 'skincare',
    visualStylePresetId: 'clean_instruction_line_art',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'instruction_line_detail.png',
    notes: ['No label text pollution, but line-art structure should be manually checked.'],
  },
  {
    id: 'flat_vector_service',
    templateId: 'benefit_scene_detail',
    categoryTemplateId: 'general',
    visualStylePresetId: 'flat_vector_illustration',
    status: 'TIMEOUT',
    review: 'rerun_required',
    promptQualityScore: 100,
    outputFile: '',
    notes: ['Previous service explanation case timed out; the benchmark runner now uses a simpler flat-vector benefit-scene prompt for rerun.'],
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

export function getProductImageBenchmarkSummary() {
  const total = PRODUCT_IMAGE_BENCHMARK_CASES.length;
  const success = PRODUCT_IMAGE_BENCHMARK_CASES.filter(item => item.status === 'SUCCESS').length;
  const promptReady = PRODUCT_IMAGE_BENCHMARK_CASES.filter(item => item.promptQualityScore >= 90).length;
  return {
    version: PRODUCT_IMAGE_BENCHMARK_VERSION,
    model: 'imge-2',
    generatedAt: '2026-05-10T20:53:13.495Z',
    reportDir: 'test-results/product-benchmark-imge-2/20260510-204209',
    total,
    success,
    promptReady,
    successRate: total ? Math.round((success / total) * 100) : 0,
    promptReadyRate: total ? Math.round((promptReady / total) * 100) : 0,
  };
}

export function getProductPromptTemplateBenchmark(templateId = '') {
  const cases = PRODUCT_IMAGE_BENCHMARK_CASES.filter(item => item.templateId === templateId);
  if (!cases.length) {
    return {
      version: PRODUCT_IMAGE_BENCHMARK_VERSION,
      templateId,
      status: 'untested',
      label: 'Not benchmarked',
      total: 0,
      success: 0,
      successRate: 0,
      cases: [],
      notes: ['No live imge-2 benchmark case yet.'],
    };
  }
  const success = cases.filter(item => item.status === 'SUCCESS').length;
  const notes = Array.from(new Set(cases.flatMap(item => item.notes || [])));
  const hasTimeout = cases.some(item => item.status === 'TIMEOUT');
  const hasReviewNote = notes.some(note => /manual|review|check|timeout|rerun/i.test(note));
  const status = success === cases.length && !hasReviewNote
    ? 'stable'
    : success > 0
      ? 'review_required'
      : 'rerun_required';
  return {
    version: PRODUCT_IMAGE_BENCHMARK_VERSION,
    templateId,
    status,
    label: status === 'stable' ? 'imge-2 tested' : status === 'review_required' ? 'Review before delivery' : 'Rerun required',
    total: cases.length,
    success,
    timeout: hasTimeout,
    successRate: cases.length ? Math.round((success / cases.length) * 100) : 0,
    cases,
    notes,
  };
}

export function getProductShotBenchmarkProfile(shot = {}) {
  const benchmark = getProductPromptTemplateBenchmark(shot.promptTemplateId || '');
  const visualStyleId = toText(shot.visualStylePresetId);
  const isLineArt = ['manga_line_art', 'product_concept_line_drawing', 'clean_instruction_line_art'].includes(visualStyleId);
  const warnings = [];
  if (benchmark.status === 'review_required') {
    warnings.push('Live imge-2 benchmark recommends manual review before delivery.');
  }
  if (benchmark.status === 'rerun_required') {
    warnings.push('Live imge-2 benchmark requires rerun before using this template as a delivery proof.');
  }
  if (isLineArt) {
    warnings.push('Line-art and service explanation images need manual structure review after generation.');
  }
  return {
    ...benchmark,
    visualStyleRisk: isLineArt ? 'line_art_review' : 'standard',
    warnings,
    readyForBatch: benchmark.status === 'stable' || (benchmark.status === 'review_required' && !isLineArt),
  };
}

const PRODUCT_TEXT_SAFETY_PROMPT_PATCH = 'blank label area if no brand artwork is supplied, no generated package copy, no generated text, no readable label changes, no watermark, no fake logo overlay';
const PRODUCT_TEXT_SAFETY_NEGATIVE_PATCH = 'readable text, generated package copy, fake brand name, fake slogan, misspelled label, fake logo, watermark, sticker graphics';

const PRODUCT_PROMPT_QUALITY_CHECKS = [
  {
    id: 'subject_identity',
    label: 'Subject identity',
    weight: 12,
    test: ({ prompt }) => /product:|commercial product|accurate product|product geometry|packaging details|product shape|product identity/i.test(prompt),
    issue: 'Missing product identity, shape or packaging anchors.',
    promptPatch: 'keep the product identity, exact packaging shape, material and scale consistent',
    negativePatch: 'wrong product shape, changed packaging, inconsistent scale',
  },
  {
    id: 'product_visibility',
    label: 'Product visibility',
    weight: 12,
    test: ({ prompt }) => /full product visible|product clearly visible|product remains the hero|product as the only hero|centered|fills most of the frame/i.test(prompt),
    issue: 'Missing full-product visibility and hero-subject constraints.',
    promptPatch: 'full product visible, product remains the only hero, clear silhouette, no crop',
    negativePatch: 'cropped product, hidden product, tiny product, props covering product',
  },
  {
    id: 'material_detail',
    label: 'Material detail',
    weight: 10,
    test: ({ prompt }) => /material|texture|glass|metal|plastic|paper|fabric|leather|gemstone|surface|packaging/i.test(prompt),
    issue: 'Missing material and texture cues.',
    promptPatch: 'accurate material texture, tactile surface detail, faithful color and finish',
    negativePatch: 'unrealistic material, melted surface, dirty texture, wrong color',
  },
  {
    id: 'composition',
    label: 'Composition',
    weight: 10,
    test: ({ prompt }) => /composition|background|negative space|center focal|foreground|hierarchy|balanced spacing|clean surface|frame/i.test(prompt),
    issue: 'Missing composition and background control.',
    promptPatch: 'clean controlled composition, strong product-background separation, balanced spacing',
    negativePatch: 'chaotic layout, cluttered background, weak focal point',
  },
  {
    id: 'lighting',
    label: 'Lighting',
    weight: 10,
    test: ({ prompt }) => /lighting|light|shadow|reflection|highlight|softbox|window light|rim light|hard-shadow|side light/i.test(prompt),
    issue: 'Missing lighting direction or shadow control.',
    promptPatch: 'controlled commercial lighting, clean shadow, precise highlights, realistic reflections',
    negativePatch: 'muddy lighting, blown highlights, noisy shadows',
  },
  {
    id: 'commercial_use',
    label: 'Commercial use',
    weight: 10,
    test: ({ prompt }) => /ecommerce|commercial|advertising|detail-page|social media|marketplace|packshot|poster|catalog|portfolio-ready|campaign/i.test(prompt),
    issue: 'Missing commercial use-case language.',
    promptPatch: 'sale-ready commercial product image, suitable for ecommerce and client portfolio display',
    negativePatch: 'low-end stock photo look, amateur snapshot, template-looking layout',
  },
  {
    id: 'text_safety',
    label: 'Text safety',
    weight: 12,
    test: ({ prompt, neg }) => /no text|no readable text|do not invent readable labels|blank label area|no generated package copy|no watermark|fake logo|misspelled label|readable text|fake brand name/i.test(`${prompt}, ${neg}`),
    issue: 'Missing text, watermark and fake-logo controls.',
    promptPatch: PRODUCT_TEXT_SAFETY_PROMPT_PATCH,
    negativePatch: PRODUCT_TEXT_SAFETY_NEGATIVE_PATCH,
  },
  {
    id: 'platform_fit',
    label: 'Platform fit',
    weight: 8,
    test: ({ prompt }) => /target platform|platform guidance|marketplace|amazon|xiaohongshu|short video|portfolio-ready|social cover|detail-page/i.test(prompt),
    issue: 'Missing platform or channel fit.',
    promptPatch: 'platform-ready crop and visual hierarchy for the selected sales channel',
    negativePatch: 'wrong platform layout, non-compliant marketplace image',
  },
  {
    id: 'reference_consistency',
    label: 'Reference consistency',
    weight: 8,
    test: ({ prompt, hasReference }) => !hasReference || /reference|keep the product|consistent|accurate product|identity/i.test(prompt),
    issue: 'Reference image is present but prompt does not protect product consistency.',
    promptPatch: 'use the reference image only to preserve product identity, shape, packaging and proportions',
    negativePatch: 'ignoring reference image, changed product identity, wrong proportions',
  },
  {
    id: 'style_control',
    label: 'Style control',
    weight: 8,
    test: ({ prompt, neg, visualStyle }) => {
      const text = `${prompt}, ${neg}`;
      if (visualStyle.groupId === 'line_art') {
        return /line art|line drawing|outline|no color|no shading|photorealistic render/i.test(text);
      }
      if (visualStyle.groupId === 'illustration') {
        return /illustration|watercolor|vector|isometric|no photorealism|photorealistic product photo|3d render/i.test(text);
      }
      return /photography|studio|lighting|no illustration|cartoon|line art|commercial product/i.test(text);
    },
    issue: 'Missing style-specific constraints.',
    promptPatch: 'keep the selected visual style consistent across the whole image',
    negativePatch: 'mixed visual style, style drift, inconsistent rendering language',
  },
];

function mergeCommaList(values) {
  const seen = new Set();
  return values
    .flatMap(value => toText(value).split(','))
    .map(item => item.trim())
    .filter(Boolean)
    .filter(item => {
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join(', ');
}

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

export function buildProductServicePoster(showcase = {}) {
  const defaults = createDefaultProductShowcase();
  const deliverables = clampList(splitList(showcase.serviceDeliverables || defaults.serviceDeliverables), 6);
  const process = clampList(splitList(showcase.serviceProcess || defaults.serviceProcess), 4);
  const sellingPoints = clampList(splitList(showcase.sellingPoints), 4);
  const theme = getProductServicePosterTheme(showcase.servicePosterTheme);
  return {
    title: toText(showcase.serviceTitle) || defaults.serviceTitle,
    subtitle: toText(showcase.serviceSubtitle) || defaults.serviceSubtitle,
    offer: toText(showcase.serviceOffer) || getProductServicePosterTemplate(showcase.servicePosterTemplateId).offer || defaults.serviceOffer,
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

export function buildProductDeliveryManifest(project = {}) {
  const showcase = ensureProductShowcase(project);
  const outputs = evaluateProductOutputs(project);
  const portfolio = buildProductPortfolioSelection(project);
  const rerunPlan = buildProductRerunPlan(project);
  const serviceOffer = buildProductServiceOffer(showcase, portfolio);
  const poster = buildProductServicePoster(showcase);
  const benchmarkSummary = getProductImageBenchmarkSummary();
  const shots = (showcase.shots || []).map((shot, index) => {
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
    projectId: project.id || '',
    projectName: project.name || '',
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
      score: outputs.score,
      portfolioReady: portfolio.ready,
      portfolioScore: portfolio.score,
      promptQualityScore: buildProductPromptQualityReport(project).score,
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
      selectedPortfolioShots: portfolio.selectedShots.length,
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
    benchmark: benchmarkSummary,
    serviceOffer,
    rerunPlan,
    issues: outputs.issues,
    warnings: outputs.warnings,
    shots,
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

export function evaluateProductPromptQuality(showcase = {}, shot = {}) {
  const visualStyle = getProductVisualStylePreset(shot.visualStylePresetId || showcase.visualStylePresetId || DEFAULT_PRODUCT_VISUAL_STYLE_ID);
  const prompt = toText(shot.prompt || buildProductImagePrompt(showcase, shot));
  const neg = toText(shot.neg || buildProductNegativePrompt(showcase, shot));
  const context = {
    showcase,
    shot,
    prompt,
    neg,
    visualStyle,
    hasReference: !!toText(showcase.referenceImageUrl),
  };
  const checks = PRODUCT_PROMPT_QUALITY_CHECKS.map(check => {
    const passed = !!check.test(context);
    return {
      id: check.id,
      label: check.label,
      passed,
      issue: passed ? '' : check.issue,
      promptPatch: passed ? '' : check.promptPatch,
      negativePatch: passed ? '' : check.negativePatch,
      weight: check.weight,
    };
  });
  const maxScore = checks.reduce((sum, check) => sum + check.weight, 0);
  const passedScore = checks.reduce((sum, check) => sum + (check.passed ? check.weight : 0), 0);
  const score = maxScore ? Math.round((passedScore / maxScore) * 100) : 0;
  const missing = checks.filter(check => !check.passed);
  const criticalIds = new Set(['subject_identity', 'product_visibility', 'text_safety', 'style_control']);
  const criticalIssues = missing.filter(check => criticalIds.has(check.id));
  return {
    score,
    ready: score >= 82 && criticalIssues.length === 0,
    level: score >= 88 ? 'strong' : score >= 76 ? 'ready' : score >= 60 ? 'warn' : 'bad',
    label: score >= 88 ? 'Prompt strong' : score >= 76 ? 'Prompt ready' : score >= 60 ? 'Needs patch' : 'Weak prompt',
    checks,
    issues: criticalIssues.map(check => check.issue),
    warnings: missing.filter(check => !criticalIds.has(check.id)).map(check => check.issue),
    promptPatch: mergeCommaList(missing.map(check => check.promptPatch)),
    negativePatch: mergeCommaList(missing.map(check => check.negativePatch)),
  };
}

export function applyProductPromptOptimization(showcase = {}, shot = {}) {
  if (!toText(shot.prompt)) {
    shot.prompt = buildProductImagePrompt(showcase, shot);
  }
  if (!toText(shot.neg)) {
    shot.neg = buildProductNegativePrompt(showcase, shot);
  }
  const quality = evaluateProductPromptQuality(showcase, shot);
  if (quality.promptPatch) {
    shot.prompt = mergeCommaList([shot.prompt, quality.promptPatch]);
  }
  if (quality.negativePatch) {
    shot.neg = mergeCommaList([shot.neg, quality.negativePatch]);
  }
  shot.prompt = mergeCommaList([shot.prompt, PRODUCT_TEXT_SAFETY_PROMPT_PATCH]);
  shot.neg = mergeCommaList([shot.neg, PRODUCT_TEXT_SAFETY_NEGATIVE_PATCH]);
  const after = evaluateProductPromptQuality(showcase, shot);
  shot.promptQuality = {
    score: after.score,
    ready: after.ready,
    optimizedAt: Date.now(),
    missingCheckIds: after.checks.filter(check => !check.passed).map(check => check.id),
  };
  shot.updatedAt = Date.now();
  return after;
}

export function optimizeProductShowcasePrompts(showcase = {}) {
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  const before = shots.map(shot => evaluateProductPromptQuality(showcase, shot).score);
  const reports = shots.map(shot => applyProductPromptOptimization(showcase, shot));
  showcase.promptQualityVersion = 'product-prompt-quality-v1';
  showcase.updatedAt = Date.now();
  return {
    total: shots.length,
    optimized: reports.filter(report => report.ready).length,
    averageBefore: before.length ? Math.round(before.reduce((sum, score) => sum + score, 0) / before.length) : 0,
    averageAfter: reports.length ? Math.round(reports.reduce((sum, report) => sum + report.score, 0) / reports.length) : 0,
    reports,
  };
}

export function buildProductPromptQualityReport(project = {}) {
  const showcase = ensureProductShowcase(project);
  const shotReports = (showcase.shots || []).map((shot, index) => ({
    shotId: shot.id,
    index: index + 1,
    title: shot.title || getProductImageShotType(shot.typeId).title,
    ...evaluateProductPromptQuality(showcase, shot),
  }));
  const total = shotReports.length;
  const ready = shotReports.filter(report => report.ready).length;
  const averageScore = total
    ? Math.round(shotReports.reduce((sum, report) => sum + report.score, 0) / total)
    : 0;
  const weakShots = shotReports.filter(report => !report.ready);
  const issueCounts = new Map();
  for (const report of weakShots) {
    for (const check of report.checks.filter(item => !item.passed)) {
      issueCounts.set(check.id, {
        id: check.id,
        label: check.label,
        issue: check.issue,
        count: (issueCounts.get(check.id)?.count || 0) + 1,
      });
    }
  }
  const topIssues = Array.from(issueCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  return {
    ready: total > 0 && ready === total,
    score: averageScore,
    total,
    readyCount: ready,
    weakCount: weakShots.length,
    topIssues,
    shotReports,
    summary: !total
      ? 'Build a product image plan before batch generation.'
      : weakShots.length
      ? `${weakShots.length} product prompts need optimization before batch generation.`
      : 'All product prompts are ready for batch generation.',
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
  const isLineArt = ['manga_line_art', 'product_concept_line_drawing', 'clean_instruction_line_art'].includes(visualStyleId);
  const isIllustration = ['watercolor_illustration', 'flat_vector_illustration', 'isometric_illustration'].includes(visualStyleId);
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
  return {
    score,
    ready: score >= 70 && status === 'completed' && hasImage && !hasMockImage,
    downloadable: status === 'completed' && hasImage,
    hasMockImage,
    issues,
    warnings,
    checks,
    promptQuality,
    benchmark,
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
  const passedChecks = shotReports.reduce((sum, report) => sum + report.checks.filter(check => check.passed).length, 0);
  const totalChecks = shotReports.reduce((sum, report) => sum + report.checks.length, 0);
  const qualityCheckRate = totalChecks ? Math.round((passedChecks / totalChecks) * 100) : 0;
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
      qualityCheckRate,
    },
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

export function buildProductPortfolioSelection(project = {}, options = {}) {
  const showcase = ensureProductShowcase(project);
  const maxShots = Math.max(1, Number(options.maxShots) || 16);
  const minShots = Math.max(1, Number(options.minShots) || 6);
  const candidates = (showcase.shots || [])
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

export function buildProductRerunPlan(project = {}, options = {}) {
  const showcase = ensureProductShowcase(project);
  const threshold = Number(options.threshold) || 78;
  const items = (showcase.shots || [])
    .map((shot, index) => {
      const quality = evaluateProductShotQuality(shot, showcase);
      const reasons = [...quality.issues, ...quality.warnings];
      const needsRerun = shot.status === 'failed'
        || !quality.downloadable
        || quality.hasMockImage
        || quality.score < threshold
        || quality.checks.some(check => !check.passed);
      if (!needsRerun) return null;
      const isLineArt = ['manga_line_art', 'product_concept_line_drawing', 'clean_instruction_line_art'].includes(shot.visualStylePresetId);
      const isIllustration = ['watercolor_illustration', 'flat_vector_illustration', 'isometric_illustration'].includes(shot.visualStylePresetId);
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

export function buildProductClientDeliveryPackage(project = {}, options = {}) {
  const showcase = ensureProductShowcase(project);
  const manifest = buildProductDeliveryManifest(project);
  const portfolio = buildProductPortfolioSelection(project, options);
  const rerunPlan = buildProductRerunPlan(project);
  const serviceOffer = buildProductServiceOffer(showcase, portfolio);
  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    projectId: project.id || '',
    projectName: project.name || '',
    productName: showcase.productName || '',
    category: showcase.category || '',
    samplePackId: showcase.samplePackId || '',
    ready: portfolio.ready && rerunPlan.items.length === 0,
    portfolio,
    serviceOffer,
    rerunPlan,
    manifest,
    exportFiles: {
      manifest: `${showcase.productName || '商品图'}_商品图交付清单.json`,
      portfolio: `${showcase.productName || '商品图'}_客户作品集.md`,
    },
  };
}

export function renderProductClientDeliveryMarkdown(project = {}, options = {}) {
  const pack = buildProductClientDeliveryPackage(project, options);
  const selectedRows = pack.portfolio.selectedShots.map((item, index) => {
    const shot = item.shot;
    return `| ${index + 1} | ${shot.title || '商品图'} | ${item.purpose} | ${item.visualStyle.name} | ${item.quality.score} | ${shot.imageUrl || '未成图'} |`;
  }).join('\n');
  const packageRows = pack.serviceOffer.packages.map(item =>
    `| ${item.name} | ${item.priceLabel} | ${item.deliverableCount} 张左右 | ${item.includes.join('、')} |`
  ).join('\n');
  const rerunRows = pack.rerunPlan.items.map(item =>
    `| ${item.index} | ${item.title} | ${item.qualityScore} | ${item.reasons.slice(0, 3).join('、')} |`
  ).join('\n') || '| - | 暂无 | - | 当前没有必须重跑的商品图 |';
  return [
    `# ${pack.productName || '商品图'}客户交付包`,
    '',
    `- 品类：${pack.category || '未填写'}`,
    `- 推荐套餐：${pack.serviceOffer.recommendedPackage.name}（${pack.serviceOffer.recommendedPackage.priceLabel}）`,
    `- 作品集状态：${pack.portfolio.ready ? '可展示' : '待补齐'}`,
    `- 重跑建议：${pack.rerunPlan.summary}`,
    '',
    '## 我做什么 / 卖什么',
    '',
    pack.serviceOffer.sellWhat.map(item => `- ${item}`).join('\n'),
    '',
    '## 精选作品集',
    '',
    '| # | 标题 | 用途 | 风格 | 质量分 | 文件 |',
    '|---:|---|---|---|---:|---|',
    selectedRows || '| - | 暂无 | - | - | - | - |',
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
