export const PRODUCT_PROMPT_KNOWLEDGE_VERSION = 'product-prompt-kb-v1';

export const DEFAULT_PRODUCT_PLATFORM_ID = 'portfolio';

export const PRODUCT_CATEGORY_TEMPLATES = [
  {
    id: 'general',
    name: '通用品类',
    aliases: ['商品', '产品', '通用', '其他'],
    prompt: 'versatile commercial product photography with accurate product shape, believable scale, clean merchandising logic',
    materials: 'realistic surface finish, correct edge definition, faithful color and proportion',
    props: 'minimal supporting props that do not compete with the product',
    lighting: 'large softbox key light, soft shadow, clean rim light when needed',
    negative: 'incorrect scale, unrealistic material, random props, distorted product geometry',
  },
  {
    id: 'skincare',
    name: '护肤品 / 美妆',
    aliases: ['护肤', '护肤品', '美妆', '化妆品', '精华', '面霜', '乳液', '口红', '彩妆'],
    prompt: 'cosmetic skincare product photography, clean laboratory freshness, hydrated glow, premium beauty packaging',
    materials: 'frosted glass, clear acrylic, glossy cap, translucent liquid, smooth label surface',
    props: 'water droplets, glass tray, soft botanical accent, sterile lab-inspired props',
    lighting: 'bright diffused beauty lighting, clean highlights, gentle rim light on bottle edges',
    negative: 'medical claim text, fake ingredient label, leaking bottle, dirty cap, warped cosmetic container',
  },
  {
    id: 'fragrance',
    name: '香水 / 香氛',
    aliases: ['香水', '香氛', '香薰', '扩香', '蜡烛', '香氛蜡烛'],
    prompt: 'luxury fragrance still life, sculptural bottle silhouette, sensory atmosphere, elegant reflective surfaces',
    materials: 'clear glass, faceted glass, metal cap, amber liquid, glossy reflections',
    props: 'silk fabric, flowers, marble, shallow water reflection, elegant shadow pattern',
    lighting: 'dramatic side light, controlled specular highlights, premium rim lighting',
    negative: 'cheap plastic look, broken atomizer, unreadable fake perfume label, cluttered perfume counter',
  },
  {
    id: 'coffee_tea',
    name: '咖啡 / 茶饮',
    aliases: ['咖啡', '茶', '茶饮', '饮料', '冷萃', '拿铁', '奶茶', '豆子', '茶包'],
    prompt: 'beverage product photography, appetizing freshness, craft drink texture, clean cafe commercial mood',
    materials: 'condensation on bottle, roasted beans, tea leaves, paper cup texture, glass liquid transparency',
    props: 'coffee beans, tea leaves, ice cubes, ceramic cup, linen, wood or stone tabletop',
    lighting: 'natural window light mixed with soft fill, visible refreshing highlights',
    negative: 'spilled liquid, dirty cup rim, incorrect beverage color, fake nutrition facts, messy cafe background',
  },
  {
    id: 'jewelry',
    name: '首饰 / 配饰',
    aliases: ['首饰', '珠宝', '戒指', '项链', '耳环', '手链', '银饰', '黄金'],
    prompt: 'fine jewelry commercial photography, precise sparkle, premium craftsmanship, elegant scale cues',
    materials: 'polished metal, gemstone facets, pearl luster, brushed metal, velvet or satin texture',
    props: 'velvet tray, marble plinth, mirror surface, minimal floral detail, jewelry stand',
    lighting: 'small controlled highlights, dark flag contrast, crisp specular sparkle, soft fill',
    negative: 'dull metal, fake gemstone, oversized jewelry, bent ring, extra chain, noisy reflections',
  },
  {
    id: 'electronics',
    name: '耳机 / 数码',
    aliases: ['耳机', '数码', '电子', '手机壳', '键盘', '鼠标', '音箱', '充电器', '数据线', '智能设备'],
    prompt: 'consumer electronics product photography, precise industrial design, clean tech aesthetic, functional clarity',
    materials: 'matte plastic, brushed metal, silicone texture, glossy screen or lens surface, precise seams',
    props: 'minimal desk setup, cable detail, charging case, neutral tech props, subtle LED glow when appropriate',
    lighting: 'controlled studio strip lights, clean edge highlights, crisp shadow separation',
    negative: 'fake UI text, broken cable, extra buttons, melted plastic, wrong port, distorted device shape',
  },
  {
    id: 'home_living',
    name: '家居 / 生活',
    aliases: ['家居', '家具', '杯子', '餐具', '收纳', '香薰机', '灯具', '床品', '家纺'],
    prompt: 'home lifestyle product photography, warm lived-in scene, practical scale, comfortable interior styling',
    materials: 'ceramic, linen, wood grain, woven fabric, matte painted metal, soft upholstery',
    props: 'clean tabletop, books, plant, linen, neutral interior elements, functional usage context',
    lighting: 'soft natural window light, warm ambient fill, realistic interior shadows',
    negative: 'messy room, unrealistic furniture scale, dirty fabric, crowded background, warped table lines',
  },
  {
    id: 'apparel',
    name: '服装 / 鞋包',
    aliases: ['服装', '衣服', '鞋', '包', '箱包', '帽子', '裙子', '外套', '穿搭'],
    prompt: 'fashion ecommerce and editorial product photography, garment shape clarity, fabric texture, premium styling',
    materials: 'cotton weave, leather grain, knit texture, satin sheen, rubber sole, metal zipper detail',
    props: 'hanger, mannequin-free flat lay, clean studio block, wardrobe context, simple styling accessories',
    lighting: 'large softbox lighting, controlled fabric shadows, color-accurate studio light',
    negative: 'extra limbs, distorted clothing shape, wrinkled dirty fabric, wrong size relation, fake brand logo',
  },
  {
    id: 'packaged_food',
    name: '食品 / 零食',
    aliases: ['食品', '零食', '饼干', '糖果', '坚果', '巧克力', '面包', '糕点', '调味品'],
    prompt: 'packaged food commercial photography, appetizing freshness, clean packaging hero, credible food texture',
    materials: 'matte pouch, glossy wrapper, paper box, crumb texture, sauce sheen, crisp snack surface',
    props: 'ingredient scatter, plate, napkin, kitchen surface, fresh raw ingredients in controlled amounts',
    lighting: 'soft appetizing side light, warm highlights, clean shadow under packaging',
    negative: 'moldy food, messy crumbs everywhere, fake nutrition panel, broken packaging, unappetizing color',
  },
];

export const PRODUCT_PLATFORM_GUIDES = [
  {
    id: DEFAULT_PRODUCT_PLATFORM_ID,
    name: '接单展示',
    prompt: 'portfolio-ready showcase image, demonstrates agency-level product retouching, clean enough to impress clients',
    negative: 'template-looking layout, low-end stock photo feel, random campaign slogans',
  },
  {
    id: 'taobao',
    name: '淘宝 / 天猫',
    prompt: 'Chinese ecommerce main-image clarity, product dominant in frame, clean sale-ready composition, white or simple background when suitable',
    negative: 'busy marketplace collage, fake discount badges, unreadable Chinese sale text, excessive props',
  },
  {
    id: 'jd',
    name: '京东',
    prompt: 'JD-style clean commercial product image, trustworthy retail presentation, accurate packaging and high product visibility',
    negative: 'overly decorative scene, poor product scale, fake certification badges, cluttered shelf background',
  },
  {
    id: 'pinduoduo',
    name: '拼多多',
    prompt: 'high-impact ecommerce product visual, large subject, simple benefit-focused composition, clear color contrast',
    negative: 'tiny product, chaotic background, fake price stickers, unreadable promotional text',
  },
  {
    id: 'xiaohongshu',
    name: '小红书',
    prompt: 'Xiaohongshu lifestyle cover aesthetic, tactile real-life scene, premium but approachable, strong product texture and shareable mood',
    negative: 'over-polished fake scene, generic influencer clutter, unreadable notes-style text, weak focal point',
  },
  {
    id: 'douyin',
    name: '抖音',
    prompt: 'short video cover product visual, bold focal point, high contrast, close product scale, immediate scroll-stopping hook',
    negative: 'small distant product, low contrast, fake livestream stickers, motion blur, noisy background',
  },
  {
    id: 'amazon',
    name: '亚马逊',
    prompt: 'Amazon marketplace main image compliance, product fully visible, accurate scale, pure white background for hero shots, no added text',
    negative: 'non-white main background, extra accessories not included, badges, watermarks, readable promotional copy',
  },
];

export const PRODUCT_SHOT_PROMPT_GUIDES = {
  hero_white: {
    prompt: 'main product image rules, front-facing three-quarter angle when useful, product occupies most of the frame, complete silhouette visible',
    negative: 'cropped edges, decorative props, colored background, tilted product that hides key details',
  },
  premium_poster: {
    prompt: 'campaign key visual, refined composition with controlled negative space for optional later layout, cinematic material highlights',
    negative: 'random poster typography, fake slogan, overcrowded composition, unreadable ad copy',
  },
  lifestyle_scene: {
    prompt: 'usage-context scene, props must explain the product benefit, real scale relationship, product remains the hero',
    negative: 'props covering product, unrealistic usage, irrelevant room decor, background busier than product',
  },
  social_square: {
    prompt: 'square social cover crop, strong center of interest, simple graphic read, clear product-background separation',
    negative: 'weak focal point, text-heavy layout, product too small, crowded composition',
  },
  macro_detail: {
    prompt: 'macro texture and material detail, close enough to show craftsmanship or ingredient cue, premium shallow depth of field',
    negative: 'unrecognizable product, excessive blur, dirty surface, fake label detail, distorted close-up',
  },
  set_bundle: {
    prompt: 'bundle arrangement with clear hierarchy, every item visible, balanced spacing, premium retail set presentation',
    negative: 'missing bundle item, overlapping products, confusing scale, messy flat lay',
  },
};

export const PRODUCT_PHOTOGRAPHY_TERMS = {
  quality: [
    'professional commercial product photography',
    'realistic materials',
    'sharp focus',
    'clean composition',
    'premium retouching',
    '8k detail',
  ],
  restrictions: [
    'full product visible',
    'do not invent readable labels',
    'blank label area when no brand artwork is supplied',
    'no generated package copy',
    'no watermark',
    'no fake logo overlay',
    'brand marks only if supplied in the brief or reference image',
  ],
};

const CATEGORY_BY_ID = new Map(PRODUCT_CATEGORY_TEMPLATES.map(item => [item.id, item]));
const PLATFORM_BY_ID = new Map(PRODUCT_PLATFORM_GUIDES.map(item => [item.id, item]));

function toText(value) {
  return String(value ?? '').trim();
}

function normalize(value) {
  return toText(value).toLowerCase();
}

function splitCommaParts(value) {
  return toText(value)
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

function uniqueCommaList(values) {
  const seen = new Set();
  const items = values
    .flatMap(splitCommaParts)
    .map(item => item.trim())
    .filter(Boolean)
    .filter(item => {
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  return items.join(', ');
}

export function getProductCategoryTemplate(categoryOrId) {
  const raw = toText(categoryOrId);
  const byId = CATEGORY_BY_ID.get(raw);
  if (byId) return byId;

  const normalized = normalize(raw);
  if (!normalized) return CATEGORY_BY_ID.get('general');

  return PRODUCT_CATEGORY_TEMPLATES.find(template =>
    template.id !== 'general'
    && (
      normalized.includes(template.name.toLowerCase())
      || template.aliases.some(alias => normalized.includes(alias.toLowerCase()))
    )
  ) || CATEGORY_BY_ID.get('general');
}

export function getResolvedProductCategoryTemplate(showcase = {}) {
  const explicit = CATEGORY_BY_ID.get(toText(showcase.categoryTemplateId));
  if (explicit) return explicit;
  return getProductCategoryTemplate(showcase.category);
}

export function getProductPlatformGuide(platformId) {
  return PLATFORM_BY_ID.get(toText(platformId)) || PLATFORM_BY_ID.get(DEFAULT_PRODUCT_PLATFORM_ID);
}

export function getProductShotPromptGuide(typeId) {
  return PRODUCT_SHOT_PROMPT_GUIDES[toText(typeId)] || null;
}

export function buildProductPromptKnowledgeBlocks(showcase = {}, shot = {}) {
  const category = getResolvedProductCategoryTemplate(showcase);
  const platform = getProductPlatformGuide(showcase.platformId);
  const shotGuide = getProductShotPromptGuide(shot.typeId);

  return [
    `Category visual language: ${category.prompt}`,
    `Material cues: ${category.materials}`,
    `Lighting cues: ${category.lighting}`,
    `Prop strategy: ${category.props}`,
    shotGuide ? `Use-case guidance: ${shotGuide.prompt}` : '',
    `Platform guidance: ${platform.prompt}`,
    `Commercial quality: ${PRODUCT_PHOTOGRAPHY_TERMS.quality.join(', ')}`,
    `Restrictions: ${PRODUCT_PHOTOGRAPHY_TERMS.restrictions.join(', ')}`,
  ].filter(Boolean);
}

export function buildProductNegativePrompt(showcase = {}, shot = {}) {
  const category = getResolvedProductCategoryTemplate(showcase);
  const platform = getProductPlatformGuide(showcase.platformId);
  const shotGuide = getProductShotPromptGuide(shot.typeId);
  const styleId = toText(shot.visualStylePresetId || showcase.visualStylePresetId);
  const isIllustration = ['watercolor_illustration', 'flat_vector_illustration', 'isometric_illustration'].includes(styleId);
  const isLineArt = ['manga_line_art', 'product_concept_line_drawing', 'clean_instruction_line_art'].includes(styleId);
  const styleNegative = isLineArt
    ? 'photorealistic render, 3d render, color fill, gray wash, shading, painterly texture, realistic lighting, complex background'
    : isIllustration
      ? 'photorealistic product photo, 3d render, lens blur, studio photography, realistic reflections'
      : 'cartoon, anime, vector icon, watercolor paint, line art sketch, 3d icon';

  return uniqueCommaList([
    'low quality, blurry, deformed product, wrong packaging, broken label, extra objects, messy background, watermark, readable text, generated package copy, fake brand name, fake slogan, logo overlay, cropped product',
    category.negative,
    platform.negative,
    shotGuide?.negative || '',
    styleNegative,
    shot.extraNegative || '',
    'fake brand mark, misspelled label, duplicated product, distorted perspective, inconsistent material finish',
  ]);
}
