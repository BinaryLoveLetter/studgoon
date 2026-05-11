export const DEFAULT_PRODUCT_IMAGE_MODEL = 'gpt_image_2';

export const PRODUCT_PROMPT_TEMPLATE_GROUPS = [
  { id: 'ecommerce', name: '电商主图' },
  { id: 'poster', name: '广告海报' },
  { id: 'social', name: '社媒种草' },
  { id: 'detail', name: '详情页卖点' },
  { id: 'seasonal', name: '节日促销' },
];

export const PRODUCT_PROMPT_TEMPLATE_GROUP_META = {
  ecommerce: {
    stage: '成交入口',
    description: '用于白底主图、套装组合和平台合规首图，优先保证商品完整、干净、可上架。',
    recommendedTemplateId: 'white_main_clean',
    channels: ['淘宝/天猫', '京东', '亚马逊', '拼多多'],
  },
  poster: {
    stage: '视觉吸引',
    description: '用于高级广告、活动主视觉和作品集封面，强调光影、质感和留白。',
    recommendedTemplateId: 'premium_vertical_ad',
    channels: ['作品集', '朋友圈', '小红书', '品牌提案'],
  },
  social: {
    stage: '内容传播',
    description: '用于小红书、抖音封面和生活方式场景，突出真实使用感和点击钩子。',
    recommendedTemplateId: 'xiaohongshu_lifestyle',
    channels: ['小红书', '抖音', '朋友圈'],
  },
  detail: {
    stage: '说服转化',
    description: '用于材质特写、卖点场景、线稿说明和细节页补图，帮助客户理解产品价值。',
    recommendedTemplateId: 'material_macro',
    channels: ['详情页', '卖点图', '说明图'],
  },
  seasonal: {
    stage: '活动转化',
    description: '用于节日礼盒、季节氛围和促销场景，控制氛围但避免生成可读文案。',
    recommendedTemplateId: 'new_year_promo',
    channels: ['活动页', '节日海报', '社媒促销'],
  },
};

export const PRODUCT_PROMPT_TEMPLATES = [
  {
    id: 'white_main_clean',
    groupId: 'ecommerce',
    name: '白底主图',
    shotTypeId: 'hero_white',
    styleId: 'clean_ecommerce',
    size: '1024x1024',
    prompt: 'pure white background ecommerce hero image, product centered and upright, full product visible, accurate shape and color, crisp edges, soft contact shadow, no props, no text, no watermark, professional product photo',
    neg: 'cropped product, extra props, colored background, fake logo, readable text, watermark, distorted package',
  },
  {
    id: 'marketplace_bundle',
    groupId: 'ecommerce',
    name: '套装组合主图',
    shotTypeId: 'set_bundle',
    styleId: 'minimal_luxury',
    size: '1344x768',
    prompt: 'ecommerce bundle hero image, multiple product items arranged neatly, main product in front, secondary items visible, balanced spacing, clean neutral background, premium retail packshot, no text, no promotional badges',
    neg: 'missing item, overlapping packaging, wrong scale, chaotic layout, fake discount badge, unreadable text',
  },
  {
    id: 'amazon_compliance_main',
    groupId: 'ecommerce',
    name: 'Amazon compliance main',
    shotTypeId: 'hero_white',
    styleId: 'clean_ecommerce',
    size: '1024x1024',
    prompt: 'Amazon-compliant marketplace main image, product fills most of the frame, pure white background, full product visible, accurate scale and packaging, no props unless included in the product set, no badges, no readable promotional text',
    neg: 'colored background, lifestyle props, fake discount badge, extra accessories, cropped product, readable sale text, watermark, wrong package shape',
  },
  {
    id: 'premium_vertical_ad',
    groupId: 'poster',
    name: '高级竖版广告',
    shotTypeId: 'premium_poster',
    styleId: 'premium_ad',
    size: '1024x1536',
    prompt: 'premium vertical product advertising visual, product as the only hero, elegant studio lighting, refined reflections, cinematic shadow, luxury material texture, spacious composition for later layout, no readable text',
    neg: 'random poster typography, fake slogan, cluttered props, low-end stock photo look, watermark',
  },
  {
    id: 'luxury_reflection',
    groupId: 'poster',
    name: '质感倒影海报',
    shotTypeId: 'premium_poster',
    styleId: 'premium_ad',
    size: '1024x1536',
    prompt: 'premium product still life on reflective surface, subtle mirror reflection, controlled rim light, dark-to-neutral background, elegant highlights on packaging, high-end commercial retouching, no text',
    neg: 'dirty reflection, distorted product, messy background, fake label text, overexposed highlights',
  },
  {
    id: 'hard_shadow_social_poster',
    groupId: 'poster',
    name: 'Hard shadow campaign',
    shotTypeId: 'premium_poster',
    styleId: 'premium_ad',
    size: '1024x1536',
    prompt: 'graphic product campaign poster, full product visible, bold color plane, crisp hard cast shadow, strong product-background separation, modern premium composition, negative space reserved for later design, no generated text',
    neg: 'fake typography, sticker graphics, cropped product, muddy shadow, chaotic props, watermark, distorted packaging',
  },
  {
    id: 'xiaohongshu_lifestyle',
    groupId: 'social',
    name: '小红书生活方式',
    shotTypeId: 'lifestyle_scene',
    styleId: 'lifestyle',
    size: '1024x1024',
    prompt: 'Xiaohongshu lifestyle product cover, product placed naturally in a tasteful real-life scene, tactile props, warm natural light, premium but approachable mood, product clearly visible, no text',
    neg: 'generic influencer clutter, product too small, over-polished fake scene, unreadable note text, messy desk',
  },
  {
    id: 'douyin_hook_cover',
    groupId: 'social',
    name: '抖音视觉钩子',
    shotTypeId: 'social_square',
    styleId: 'social_cover',
    size: '1024x1024',
    prompt: 'bold short-video product cover visual, close product scale, high contrast background, strong center focal point, dynamic prop motion frozen in studio lighting, scroll-stopping commercial look, no text',
    neg: 'tiny product, weak contrast, motion blur, noisy background, fake livestream sticker, watermark',
  },
  {
    id: 'material_macro',
    groupId: 'detail',
    name: '材质细节特写',
    shotTypeId: 'macro_detail',
    styleId: 'detail_page',
    size: '1024x1024',
    prompt: 'macro commercial product detail, close-up on packaging material and texture, precise highlights, shallow depth of field, premium craftsmanship, clean ecommerce detail-page visual, product identity still recognizable, no readable text, no fake logo',
    neg: 'unrecognizable product, excessive blur, dirty surface, warped label, random text, fake logo, cropped beyond recognition, low quality',
  },
  {
    id: 'jewelry_macro_detail',
    groupId: 'detail',
    name: 'Jewelry macro detail',
    shotTypeId: 'macro_detail',
    styleId: 'detail_page',
    size: '1024x1024',
    prompt: 'fine jewelry macro detail image, crisp gemstone facets, polished metal edge highlight, controlled sparkle, velvet or marble support, premium ecommerce detail composition, product detail remains identifiable, no text',
    neg: 'dull metal, fake gemstone, bent ring, oversized scale, noisy reflection, fake engraving text, watermark',
  },
  {
    id: 'food_texture_closeup',
    groupId: 'detail',
    name: 'Food texture close-up',
    shotTypeId: 'macro_detail',
    styleId: 'detail_page',
    size: '1024x1024',
    prompt: 'appetizing packaged food close-up, package remains visible, edible texture cue shown cleanly, warm side light, fresh ingredients in controlled amount, detail-page ready composition, blank packaging label area, no brand name, no headline, no readable packaging copy, no nutrition text generation',
    neg: 'moldy food, messy crumbs everywhere, broken packaging, fake nutrition panel, fake brand name, readable package title, readable label text, slogan, unappetizing color, product unrecognizable',
  },
  {
    id: 'instruction_line_detail',
    groupId: 'detail',
    name: 'Instruction line detail',
    shotTypeId: 'macro_detail',
    styleId: 'detail_page',
    size: '1024x1024',
    prompt: 'clean instruction manual style product line drawing, precise black outline, simple step-diagram layout without labels or arrows with text, accurate proportions, white background, product structure clearly readable, no color fill, no shadows, no generated writing',
    neg: 'photorealistic render, gray wash, color fill, unreadable labels, fake arrows with text, generated writing, messy sketch, warped geometry',
  },
  {
    id: 'benefit_scene_detail',
    groupId: 'detail',
    name: '卖点场景图',
    shotTypeId: 'lifestyle_scene',
    styleId: 'detail_page',
    size: '1344x768',
    prompt: 'detail-page benefit scene, product shown with props that imply the key selling point, clean composition, product benefit visually clear without text, realistic commercial lighting, product remains hero, no UI panels, no icons with readable labels',
    neg: 'props covering product, fake infographic text, readable labels, confusing benefit, crowded scene, unrealistic scale, dashboard UI',
  },
  {
    id: 'new_year_promo',
    groupId: 'seasonal',
    name: '新年礼盒氛围',
    shotTypeId: 'premium_poster',
    styleId: 'premium_ad',
    size: '1024x1536',
    prompt: 'Chinese New Year premium product gift visual, elegant red and gold accents, festive but restrained props, product gift-box mood, warm studio lighting, clean premium composition, no readable text',
    neg: 'cheap festive stickers, too many decorations, fake Chinese characters, cluttered red background, watermark',
  },
  {
    id: 'summer_refreshing',
    groupId: 'seasonal',
    name: '夏日清爽氛围',
    shotTypeId: 'social_square',
    styleId: 'lifestyle',
    size: '1024x1024',
    prompt: 'summer refreshing product visual, cool light, water splash or condensation accents when suitable, airy bright background, product crisp and clean, refreshing commercial photography, full product visible, no readable text',
    neg: 'messy water spill, product deformation, overexposed background, fake label text, cropped product, low quality',
  },
];

const TEMPLATE_BY_ID = new Map(PRODUCT_PROMPT_TEMPLATES.map(template => [template.id, template]));
const GROUP_BY_ID = new Map(PRODUCT_PROMPT_TEMPLATE_GROUPS.map(group => [group.id, group]));

export function getProductPromptTemplate(templateId) {
  return TEMPLATE_BY_ID.get(templateId) || PRODUCT_PROMPT_TEMPLATES[0];
}

export function getProductPromptTemplateGroup(groupId) {
  const group = GROUP_BY_ID.get(groupId) || PRODUCT_PROMPT_TEMPLATE_GROUPS[0];
  return {
    ...group,
    ...(PRODUCT_PROMPT_TEMPLATE_GROUP_META[group.id] || {}),
  };
}

export function listProductPromptTemplatesByGroup(groupId) {
  return PRODUCT_PROMPT_TEMPLATES.filter(template => !groupId || template.groupId === groupId);
}

export function buildProductPromptTemplateLayers() {
  return PRODUCT_PROMPT_TEMPLATE_GROUPS.map(group => {
    const enrichedGroup = getProductPromptTemplateGroup(group.id);
    const templates = listProductPromptTemplatesByGroup(group.id);
    return {
      ...enrichedGroup,
      templates,
      recommendedTemplate: getProductPromptTemplate(enrichedGroup.recommendedTemplateId),
      templateCount: templates.length,
      sizePresets: [...new Set(templates.map(template => template.size).filter(Boolean))],
      shotTypeIds: [...new Set(templates.map(template => template.shotTypeId).filter(Boolean))],
    };
  });
}
