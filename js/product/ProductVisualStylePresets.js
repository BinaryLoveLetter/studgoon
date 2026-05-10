export const DEFAULT_PRODUCT_VISUAL_STYLE_ID = 'commercial_photo_clean';

export const PRODUCT_VISUAL_STYLE_PRESET_GROUPS = [
  { id: 'photography', name: '摄影风格' },
  { id: 'lighting', name: '光影氛围' },
  { id: 'illustration', name: '插画风格' },
  { id: 'line_art', name: '线稿 / 结构稿' },
];

export const PRODUCT_VISUAL_STYLE_PRESETS = [
  {
    id: 'commercial_photo_clean',
    groupId: 'photography',
    name: '真实商业摄影',
    description: '适合大多数商品主图、海报和接单展示，保持产品比例真实。',
    prompt: 'neutral realistic commercial product photography, accurate product geometry, true-to-life material texture, clean professional retouching, controlled soft studio light, simple neutral background, no illustration look, no dramatic colored glow',
    example: 'Premium ecommerce photo of a matte black wireless earbud case, clean studio surface, realistic plastic texture, accurate shape, no text.',
  },
  {
    id: 'studio_packshot_high_key',
    groupId: 'photography',
    name: '高调棚拍',
    description: '明亮、干净、白底或浅色背景，适合电商主图和详情页首屏。',
    prompt: 'high-key studio packshot photography, bright even softbox lighting, seamless white or light gray background, front three-quarter product view, crisp product edges, soft contact shadow, catalog-ready product clarity',
    example: 'White skincare bottle centered on a seamless light gray background, high-key studio light, crisp edges, soft shadow.',
  },
  {
    id: 'editorial_lifestyle_photo',
    groupId: 'photography',
    name: '杂志生活方式',
    description: '更像品牌杂志大片，适合小红书、作品集和高客单商品展示。',
    prompt: 'editorial lifestyle product photography, tasteful contextual props, magazine-style composition, believable real environment, natural depth of field, product remains the hero, premium but not over-staged',
    example: 'Ceramic coffee cup product on a breakfast table, editorial magazine composition, warm natural props, product clearly visible.',
  },
  {
    id: 'macro_material_photo',
    groupId: 'photography',
    name: '材质微距摄影',
    description: '突出包装、纹理、金属、玻璃、皮革、食品表面等细节。',
    prompt: 'macro product photography, close-up material texture, 85mm to 100mm macro lens look, shallow depth of field, precise specular highlights, tactile surface detail, premium craftsmanship, product detail still identifiable',
    example: 'Close-up of a perfume bottle cap and glass edge, macro lens, shallow depth of field, precise highlight on material texture.',
  },
  {
    id: 'jewelry_sparkle_macro',
    groupId: 'photography',
    name: 'Jewelry sparkle macro',
    description: 'Fine jewelry and accessories macro look with controlled sparkle, clean metal edges and premium scale cues.',
    prompt: 'fine jewelry macro product photography, controlled sparkle highlights, crisp gemstone facets, polished metal edges, velvet or marble support, premium scale cues, clean luxury retouching, no fake brand engraving',
    example: 'Macro photo of a silver ring on dark velvet, crisp gemstone facets, controlled sparkle, premium retouching.',
  },
  {
    id: 'food_appetite_closeup',
    groupId: 'photography',
    name: 'Food appetite close-up',
    description: 'Packaged food, coffee and drink close-up style with appetizing texture, clean packaging and believable freshness.',
    prompt: 'appetizing food and beverage product photography, close packaging hero with edible texture cues, clean crumbs or ingredient accents, warm side light, realistic freshness, product label area kept clean, no fake nutrition text',
    example: 'Packaged cookies beside a few clean crumbs and ingredients, warm side light, appetizing close-up, package remains hero.',
  },
  {
    id: 'soft_window_light',
    groupId: 'lighting',
    name: '自然窗光',
    description: '柔和、真实、有生活感，适合食品、咖啡、家居、护肤品种草图。',
    prompt: 'soft natural window light from one side, gentle realistic shadows, airy atmosphere, warm daylight color, calm lifestyle mood, clean uncluttered surface, product silhouette remains clear',
    example: 'Glass cold brew coffee bottle beside a window, soft daylight, gentle shadow, airy lifestyle mood, no text.',
  },
  {
    id: 'low_key_studio',
    groupId: 'lighting',
    name: '低调暗调光影',
    description: '强对比、高级感，适合香水、首饰、数码、礼盒海报。',
    prompt: 'low-key studio lighting, dark refined background, controlled rim light on product edges, deep clean shadows, premium dramatic contrast, luxury advertising mood, restrained accent light, no neon overkill',
    example: 'Black perfume bottle on a dark reflective surface, rim light on bottle edges, deep shadow, luxury ad mood.',
  },
  {
    id: 'cinematic_shadow',
    groupId: 'lighting',
    name: '电影感明暗',
    description: '更有故事和空间层次，适合社媒封面、品牌海报和氛围图。',
    prompt: 'cinematic chiaroscuro lighting, directional key light, layered shadows, atmospheric depth, refined color grading, dramatic product hero composition, 35mm editorial advertising feel, no film still characters',
    example: 'Wireless headphones on a desk with cinematic side light, layered shadows, refined color grading, product as hero.',
  },
  {
    id: 'hard_shadow_graphic_photo',
    groupId: 'lighting',
    name: 'Graphic hard shadow',
    description: 'Bold sunlight or hard studio shadow for posters, social covers and high-impact marketplace visuals.',
    prompt: 'graphic hard-shadow product photography, sharp directional light, clean geometric cast shadow, bold background color plane, high product-background separation, modern campaign composition, no text, no sticker graphics',
    example: 'Sunscreen tube on a clean color plane with crisp hard shadow, modern social campaign composition.',
  },
  {
    id: 'watercolor_illustration',
    groupId: 'illustration',
    name: '水彩插画',
    description: '柔和手绘质感，适合礼品、文创、生活方式周边展示。',
    prompt: 'delicate watercolor illustration style, visible cold-press paper texture, gentle pigment bleeding, hand-painted product rendering, light ink outline, clean premium composition, not photorealistic',
    example: 'Watercolor illustration of a tea gift box with soft paper texture, gentle warm palette, clean product-centered composition.',
  },
  {
    id: 'flat_vector_illustration',
    groupId: 'illustration',
    name: '扁平矢量插画',
    description: '干净、图形化，适合信息图、服务说明和轻量社媒视觉。',
    prompt: 'pure 2D flat vector illustration, simplified product silhouette, crisp geometric shapes, solid color blocks, minimal cel-style shadow, poster graphic design, no gradients, no realistic lighting, no 3D render, no photorealism',
    example: 'Flat vector illustration of a skincare bottle set, clean color blocks, simple geometric props, modern ecommerce graphic style.',
  },
  {
    id: 'isometric_illustration',
    groupId: 'illustration',
    name: '等距商业插画',
    description: '适合包装组合、服务流程、数码配件和工具类商品展示。',
    prompt: 'isometric commercial illustration, clean 30-degree geometric perspective, simplified product shapes, consistent vector-like edges, controlled flat shadows, organized layout, modern tech-friendly style, no camera realism',
    example: 'Isometric illustration of wireless earbuds, charging case and accessories, clean geometric perspective, organized layout.',
  },
  {
    id: 'manga_line_art',
    groupId: 'line_art',
    name: '漫画线稿',
    description: '黑白线条、清晰轮廓，适合做漫剧风格商品、贴纸、包装插图草案。',
    prompt: 'clean black and white manga line art, crisp contour lines, controlled hatching, pure white background, no grayscale fill, no color, product silhouette clearly readable, print-ready ink drawing',
    example: 'Manga line art of a perfume bottle, crisp contour lines, clean hatching, centered product silhouette, white background.',
  },
  {
    id: 'product_concept_line_drawing',
    groupId: 'line_art',
    name: '产品结构线稿',
    description: '偏设计稿/结构稿，可用于说明产品外形、包装结构和卖点草图。',
    prompt: 'precise product concept line drawing, clean technical sketch, accurate proportions, thin consistent strokes, orthographic product design feel, minimal annotation space, pure white background, no shading, no color',
    example: 'Technical line drawing of a foldable gift box package, accurate proportions, clean thin strokes, white background.',
  },
  {
    id: 'clean_instruction_line_art',
    groupId: 'line_art',
    name: 'Instruction line art',
    description: 'Clean manual-style line art for product structure, usage steps and detail-page explanation images.',
    prompt: 'clean instruction manual line art, precise black outline, simple step-diagram composition, accurate product proportions, consistent stroke weight, white background, no labels, no color fill, no realistic shading',
    example: 'Instruction-style line drawing of a refill bottle and cap structure, precise outline, clean white background.',
  },
];

const VISUAL_STYLE_BY_ID = new Map(PRODUCT_VISUAL_STYLE_PRESETS.map(preset => [preset.id, preset]));

export function getProductVisualStylePreset(presetId) {
  return VISUAL_STYLE_BY_ID.get(presetId) || PRODUCT_VISUAL_STYLE_PRESETS[0];
}

export function getProductVisualStylePresetGroup(groupId) {
  return PRODUCT_VISUAL_STYLE_PRESET_GROUPS.find(group => group.id === groupId) || PRODUCT_VISUAL_STYLE_PRESET_GROUPS[0];
}
