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

export function getProductImageStyle(styleId) {
  return PRODUCT_IMAGE_STYLES.find(style => style.id === styleId) || PRODUCT_IMAGE_STYLES[0];
}

export function getProductImageShotType(typeId) {
  return PRODUCT_IMAGE_SHOT_TYPES.find(type => type.id === typeId) || PRODUCT_IMAGE_SHOT_TYPES[0];
}
