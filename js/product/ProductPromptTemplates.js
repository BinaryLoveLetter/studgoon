export const DEFAULT_PRODUCT_IMAGE_MODEL = 'gpt_image_2';

export const PRODUCT_PROMPT_TEMPLATE_GROUPS = [
  { id: 'ecommerce', name: '电商主图' },
  { id: 'poster', name: '广告海报' },
  { id: 'social', name: '社媒种草' },
  { id: 'detail', name: '详情页卖点' },
  { id: 'seasonal', name: '节日促销' },
];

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
    prompt: 'macro commercial product detail, close-up on packaging material and texture, precise highlights, shallow depth of field, premium craftsmanship, clean ecommerce detail-page visual, no text',
    neg: 'unrecognizable product, excessive blur, dirty surface, warped label, random text, low quality',
  },
  {
    id: 'benefit_scene_detail',
    groupId: 'detail',
    name: '卖点场景图',
    shotTypeId: 'lifestyle_scene',
    styleId: 'detail_page',
    size: '1344x768',
    prompt: 'detail-page benefit scene, product shown with props that imply the key selling point, clean composition, product benefit visually clear without text, realistic commercial lighting, product remains hero',
    neg: 'props covering product, fake infographic text, confusing benefit, crowded scene, unrealistic scale',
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
    prompt: 'summer refreshing product visual, cool light, water splash or condensation accents when suitable, airy bright background, product crisp and clean, refreshing commercial photography, no text',
    neg: 'messy water spill, product deformation, overexposed background, fake label text, low quality',
  },
];

const TEMPLATE_BY_ID = new Map(PRODUCT_PROMPT_TEMPLATES.map(template => [template.id, template]));

export function getProductPromptTemplate(templateId) {
  return TEMPLATE_BY_ID.get(templateId) || PRODUCT_PROMPT_TEMPLATES[0];
}

export function getProductPromptTemplateGroup(groupId) {
  return PRODUCT_PROMPT_TEMPLATE_GROUPS.find(group => group.id === groupId) || PRODUCT_PROMPT_TEMPLATE_GROUPS[0];
}

export function listProductPromptTemplatesByGroup(groupId) {
  return PRODUCT_PROMPT_TEMPLATES.filter(template => !groupId || template.groupId === groupId);
}
