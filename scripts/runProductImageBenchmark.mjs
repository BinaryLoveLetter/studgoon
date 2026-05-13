import fs from 'node:fs/promises';
import path from 'node:path';

import {
  applyProductPromptOptimization,
  createDefaultProductShowcase,
  createProductShotFromPromptTemplate,
  evaluateProductPromptQuality,
} from '../js/product/ProductImageWorkflow.js';

const RUNNINGHUB_SUBMIT_ENDPOINT = 'https://www.runninghub.ai/openapi/v2/rhart-image-g-2/text-to-image';
const RUNNINGHUB_QUERY_ENDPOINT = 'https://www.runninghub.ai/openapi/v2/query';
const DEFAULT_OUT_DIR = 'test-results/product-benchmark-imge-2';
const DEFAULT_POLL_COUNT = 50;

const CASES = [
  {
    id: 'skincare_white_main',
    categoryTemplateId: 'skincare',
    platformId: 'amazon',
    templateId: 'amazon_compliance_main',
    productName: 'Barrier Repair Serum Bottle',
    category: 'skincare serum',
    sellingPoints: 'barrier repair, lightweight hydration, clean clinical packaging',
    packageDetails: 'frosted glass bottle, silver pump, pale blue blank label area, 30ml',
    colorPalette: 'frosted glass, pale blue, silver, white',
  },
  {
    id: 'skincare_hard_shadow',
    categoryTemplateId: 'skincare',
    platformId: 'xiaohongshu',
    templateId: 'hard_shadow_social_poster',
    productName: 'Daily Sunscreen Tube',
    category: 'skincare sunscreen',
    sellingPoints: 'lightweight daily protection, fresh summer mood, clean packaging',
    packageDetails: 'white cosmetic tube, pale yellow accent, blank front label, flip cap',
    colorPalette: 'warm yellow, white, cream',
  },
  {
    id: 'fragrance_luxury_poster',
    categoryTemplateId: 'fragrance',
    platformId: 'portfolio',
    templateId: 'luxury_reflection',
    productName: 'Amber Eau de Parfum',
    category: 'luxury fragrance',
    sellingPoints: 'amber scent, sculptural glass bottle, high-end gift mood',
    packageDetails: 'clear rectangular glass bottle, metal cap, blank label plate',
    colorPalette: 'amber, black, champagne gold',
  },
  {
    id: 'food_texture_closeup',
    categoryTemplateId: 'packaged_food',
    platformId: 'xiaohongshu',
    templateId: 'food_texture_closeup',
    productName: 'Premium Butter Cookies Pouch',
    category: 'packaged food',
    sellingPoints: 'buttery texture, gift-ready pouch, appetizing handmade mood',
    packageDetails: 'matte cream pouch with blank label area, cookies visible nearby',
    colorPalette: 'cream, butter yellow, warm wood',
  },
  {
    id: 'jewelry_macro',
    categoryTemplateId: 'jewelry',
    platformId: 'portfolio',
    templateId: 'jewelry_macro_detail',
    productName: 'Silver Gemstone Ring',
    category: 'fine jewelry',
    sellingPoints: 'polished silver, clear gemstone sparkle, delicate craftsmanship',
    packageDetails: 'single slim ring, small clear gemstone, no brand engraving',
    colorPalette: 'silver, clear gemstone, black velvet',
  },
  {
    id: 'electronics_amazon_main',
    categoryTemplateId: 'electronics',
    platformId: 'amazon',
    templateId: 'amazon_compliance_main',
    productName: 'Noise Cancelling Earbuds Case',
    category: 'consumer electronics',
    sellingPoints: 'matte finish, compact charging case, precise industrial design',
    packageDetails: 'matte black case open with two earbuds visible, no logo',
    colorPalette: 'matte black, white background',
  },
  {
    id: 'home_window_light',
    categoryTemplateId: 'home_living',
    platformId: 'xiaohongshu',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Ceramic Aroma Diffuser',
    category: 'home living product',
    sellingPoints: 'calm home mood, ceramic texture, soft fragrance atmosphere',
    packageDetails: 'matte white ceramic diffuser, small wood base, no label',
    colorPalette: 'white ceramic, light wood, soft beige',
  },
  {
    id: 'apparel_bundle',
    categoryTemplateId: 'apparel',
    platformId: 'taobao',
    templateId: 'marketplace_bundle',
    productName: 'Canvas Tote Bag Set',
    category: 'fashion accessory',
    sellingPoints: 'durable canvas, clean daily style, practical set',
    packageDetails: 'natural canvas tote bag, matching pouch, no brand mark',
    colorPalette: 'natural canvas, olive green, light gray',
  },
  {
    id: 'instruction_line_detail',
    categoryTemplateId: 'skincare',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Refillable Cosmetic Pump Bottle',
    category: 'skincare packaging',
    sellingPoints: 'refillable pump structure, clean instruction visual, precise product outline',
    packageDetails: 'cylindrical pump bottle, removable cap, refill bottle, no labels',
    colorPalette: 'black line, white background',
  },
  {
    id: 'flat_vector_service',
    categoryTemplateId: 'general',
    platformId: 'portfolio',
    templateId: 'benefit_scene_detail',
    productName: 'Product Image Service Diagram',
    category: 'service explanation image',
    sellingPoints: 'main image service, poster service, detail page service, social cover service',
    packageDetails: 'four simple abstract product-image service tiles, no readable labels, no UI text',
    colorPalette: 'soft blue, white, charcoal accent',
    visualStylePresetId: 'flat_vector_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'coffee_tea_summer_refreshing',
    categoryTemplateId: 'coffee_tea',
    platformId: 'xiaohongshu',
    templateId: 'summer_refreshing',
    productName: 'Cold Brew Coffee Bottle',
    category: 'ready-to-drink coffee',
    sellingPoints: 'refreshing cold brew, clean cafe mood, chilled summer drink',
    packageDetails: 'clear plastic bottle with dark coffee liquid, blank cream label area, black cap, no brand text',
    colorPalette: 'coffee brown, cream, ice blue, white',
  },
  {
    id: 'coffee_tea_material_macro',
    categoryTemplateId: 'coffee_tea',
    platformId: 'portfolio',
    templateId: 'material_macro',
    productName: 'Premium Tea Tin',
    category: 'loose leaf tea packaging',
    sellingPoints: 'brushed metal tin, tea leaf texture, premium gift packaging',
    packageDetails: 'round matte metal tea tin, blank label plate, loose tea leaves nearby, no readable text',
    colorPalette: 'deep green, brushed silver, warm tea brown',
  },
  {
    id: 'electronics_douyin_hook_cover',
    categoryTemplateId: 'electronics',
    platformId: 'douyin',
    templateId: 'douyin_hook_cover',
    productName: 'Portable Bluetooth Speaker',
    category: 'consumer electronics',
    sellingPoints: 'compact speaker, punchy sound mood, modern tech lifestyle',
    packageDetails: 'small matte graphite cylindrical speaker, fabric mesh texture, no logo',
    colorPalette: 'graphite, electric blue, black',
  },
  {
    id: 'packaged_food_white_main',
    categoryTemplateId: 'packaged_food',
    platformId: 'amazon',
    templateId: 'white_main_clean',
    productName: 'Almond Snack Pouch',
    category: 'packaged snack',
    sellingPoints: 'clean resealable pouch, healthy snack, marketplace-ready main image',
    packageDetails: 'matte white stand-up pouch with blank label area, a few almonds beside it, no nutrition text',
    colorPalette: 'white, almond beige, light gray',
  },
  {
    id: 'home_living_bundle',
    categoryTemplateId: 'home_living',
    platformId: 'taobao',
    templateId: 'marketplace_bundle',
    productName: 'Ceramic Dinnerware Set',
    category: 'home dining set',
    sellingPoints: 'minimal ceramic set, clean tableware bundle, warm home style',
    packageDetails: 'stacked ceramic plates, bowl, mug and small saucer, matte off-white glaze, no logo',
    colorPalette: 'off-white ceramic, light wood, warm gray',
  },
  {
    id: 'apparel_material_macro',
    categoryTemplateId: 'apparel',
    platformId: 'portfolio',
    templateId: 'material_macro',
    productName: 'Waterproof Canvas Backpack',
    category: 'fashion accessory',
    sellingPoints: 'durable canvas texture, water-resistant fabric, premium zipper detail',
    packageDetails: 'olive canvas backpack corner detail with zipper pull, no brand patch or logo',
    colorPalette: 'olive canvas, brass zipper, neutral gray',
  },
  {
    id: 'fragrance_new_year_promo',
    categoryTemplateId: 'fragrance',
    platformId: 'xiaohongshu',
    templateId: 'new_year_promo',
    productName: 'Rose Fragrance Gift Box',
    category: 'fragrance gift set',
    sellingPoints: 'festival gift mood, elegant fragrance bottle, premium red gift box',
    packageDetails: 'clear perfume bottle beside red gift box, blank label plate, no Chinese characters',
    colorPalette: 'deep red, champagne gold, clear glass',
  },
  {
    id: 'skincare_premium_vertical_ad',
    categoryTemplateId: 'skincare',
    platformId: 'portfolio',
    templateId: 'premium_vertical_ad',
    productName: 'Brightening Cream Jar',
    category: 'skincare cream',
    sellingPoints: 'premium cream texture, clean beauty mood, polished hero advertising visual',
    packageDetails: 'white ceramic cream jar with silver lid, blank label area, no text',
    colorPalette: 'white, silver, soft pearl, pale blue',
  },
  {
    id: 'skincare_lifestyle',
    categoryTemplateId: 'skincare',
    platformId: 'xiaohongshu',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Vitamin C Serum Bottle',
    category: 'skincare serum',
    sellingPoints: 'brightening vitamin C, fresh citrus mood, clean beauty daily ritual',
    packageDetails: 'amber glass dropper bottle, white label area, 30ml, no text',
    colorPalette: 'amber, fresh orange, white, warm beige',
  },
  {
    id: 'skincare_benefit_scene',
    categoryTemplateId: 'skincare',
    platformId: 'portfolio',
    templateId: 'benefit_scene_detail',
    productName: 'Hydrating Face Mist Spray',
    category: 'skincare mist',
    sellingPoints: 'instant hydration, fine mist, refreshing on-the-go skincare',
    packageDetails: 'clear plastic spray bottle with fine mist nozzle, blank label, no text',
    colorPalette: 'clear blue, white, soft aqua, silver nozzle',
  },
  {
    id: 'fragrance_white_main',
    categoryTemplateId: 'fragrance',
    platformId: 'amazon',
    templateId: 'amazon_compliance_main',
    productName: 'Citrus Unisex Cologne',
    category: 'luxury fragrance',
    sellingPoints: 'fresh citrus top note, unisex daily scent, clean minimal bottle',
    packageDetails: 'clear cylindrical glass bottle, brushed silver cap, blank label, 50ml',
    colorPalette: 'clear glass, silver, pale yellow, white',
  },
  {
    id: 'fragrance_instruction',
    categoryTemplateId: 'fragrance',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Perfume Atomizer Structure',
    category: 'fragrance packaging',
    sellingPoints: 'refillable atomizer, clean structure visual, precise packaging design',
    packageDetails: 'cylindrical atomizer bottle, removable spray head, refill port, no labels',
    colorPalette: 'black line, white background',
  },
  {
    id: 'jewelry_luxury_reflection',
    categoryTemplateId: 'jewelry',
    platformId: 'portfolio',
    templateId: 'luxury_reflection',
    productName: 'Gold Chain Bracelet',
    category: 'fine jewelry',
    sellingPoints: 'polished gold links, elegant chain drape, premium gift accessory',
    packageDetails: 'slim gold chain bracelet laid on reflective surface, no clasp engraving',
    colorPalette: 'yellow gold, black, champagne reflection',
  },
  {
    id: 'jewelry_premium_ad',
    categoryTemplateId: 'jewelry',
    platformId: 'portfolio',
    templateId: 'premium_vertical_ad',
    productName: 'Diamond Stud Earrings',
    category: 'fine jewelry',
    sellingPoints: 'brilliant-cut diamond sparkle, timeless elegance, luxury gift presentation',
    packageDetails: 'pair of round diamond stud earrings on a velvet pad, no engraving',
    colorPalette: 'diamond white, platinum silver, deep navy, soft sparkle',
  },
  {
    id: 'electronics_benefit_scene',
    categoryTemplateId: 'electronics',
    platformId: 'portfolio',
    templateId: 'benefit_scene_detail',
    productName: 'Fitness Smart Watch',
    category: 'consumer electronics',
    sellingPoints: 'health tracking, waterproof design, always-on display, sporty lifestyle',
    packageDetails: 'black smart watch with silicone strap, blank display face, no UI text, no logo',
    colorPalette: 'matte black, graphite, electric green accent',
  },
  {
    id: 'home_material_macro',
    categoryTemplateId: 'home_living',
    platformId: 'portfolio',
    templateId: 'material_macro',
    productName: 'Linen Cushion Cover',
    category: 'home textile',
    sellingPoints: 'natural linen texture, breathable fabric, soft home accent',
    packageDetails: 'natural beige linen cushion cover corner, visible weave texture, no label',
    colorPalette: 'natural linen beige, warm gray, soft white',
  },
  {
    id: 'packaged_food_new_year',
    categoryTemplateId: 'packaged_food',
    platformId: 'portfolio',
    templateId: 'new_year_promo',
    productName: 'Premium Chocolate Gift Box',
    category: 'packaged confectionery',
    sellingPoints: 'artisan chocolate, festive gift presentation, elegant gold packaging',
    packageDetails: 'dark red gift box with gold ribbon, open lid revealing chocolate pieces, no readable text',
    colorPalette: 'deep red, gold, dark chocolate brown, cream',
  },
  {
    id: 'coffee_tea_douyin_cover',
    categoryTemplateId: 'coffee_tea',
    platformId: 'douyin',
    templateId: 'douyin_hook_cover',
    productName: 'Matcha Latte Bottle',
    category: 'ready-to-drink tea',
    sellingPoints: 'vibrant matcha green, creamy latte swirl, trendy grab-and-go drink',
    packageDetails: 'clear glass bottle with layered green matcha and milk, blank cream label, silver cap',
    colorPalette: 'matcha green, cream white, silver, dark background',
  },
  {
    id: 'coffee_tea_white_main',
    categoryTemplateId: 'coffee_tea',
    platformId: 'amazon',
    templateId: 'amazon_compliance_main',
    productName: 'Instant Coffee Glass Jar',
    category: 'instant coffee',
    sellingPoints: 'freeze-dried coffee crystals, resealable glass jar, clean pantry staple',
    packageDetails: 'clear glass jar with dark coffee granules visible, blank label area, metal screw lid',
    colorPalette: 'clear glass, dark roast brown, silver lid, white',
  },
  {
    id: 'apparel_lifestyle',
    categoryTemplateId: 'apparel',
    platformId: 'xiaohongshu',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Cashmere Blend Scarf',
    category: 'fashion accessory',
    sellingPoints: 'soft cashmere touch, cozy winter mood, versatile neutral tone',
    packageDetails: 'folded oatmeal cashmere scarf draped over a chair, no brand tag visible',
    colorPalette: 'oatmeal beige, warm cream, soft gray, natural wood',
  },
  {
    id: 'style_01_commercial_photo',
    categoryTemplateId: 'skincare',
    platformId: 'portfolio',
    templateId: 'white_main_clean',
    productName: 'Hydrating Gel Moisturizer Jar',
    category: 'skincare',
    sellingPoints: 'lightweight gel texture, clean clinical look, premium skincare',
    packageDetails: 'frosted glass jar with silver lid, pale turquoise gel visible, blank label, no text',
    colorPalette: 'pale turquoise, silver, frosted white',
    visualStylePresetId: 'commercial_photo_clean',
    aspectRatio: '1:1',
  },
  {
    id: 'style_02_studio_high_key',
    categoryTemplateId: 'electronics',
    platformId: 'amazon',
    templateId: 'amazon_compliance_main',
    productName: 'Wireless Mouse',
    category: 'computer accessory',
    sellingPoints: 'ergonomic design, silent click, clean minimal workspace',
    packageDetails: 'matte white ergonomic mouse, gray scroll wheel, no logo, no LED visible',
    colorPalette: 'matte white, light gray, soft shadow',
    visualStylePresetId: 'studio_packshot_high_key',
    aspectRatio: '1:1',
  },
  {
    id: 'style_03_editorial_lifestyle',
    categoryTemplateId: 'coffee_tea',
    platformId: 'xiaohongshu',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Ceramic Pour-Over Coffee Set',
    category: 'coffee equipment',
    sellingPoints: 'artisan coffee ritual, warm morning mood, minimalist kitchen',
    packageDetails: 'white ceramic dripper, glass carafe with dark coffee, linen cloth nearby, no text',
    colorPalette: 'warm beige, dark coffee brown, white ceramic, soft cream',
    visualStylePresetId: 'editorial_lifestyle_photo',
    aspectRatio: '1:1',
  },
  {
    id: 'style_04_macro_material',
    categoryTemplateId: 'apparel',
    platformId: 'portfolio',
    templateId: 'material_macro',
    productName: 'Leather Passport Holder',
    category: 'leather accessory',
    sellingPoints: 'full-grain leather, hand stitching, patina texture',
    packageDetails: 'brown leather passport holder corner, visible grain and stitch detail, no logo',
    colorPalette: 'rich cognac brown, cream stitch, warm tan',
    visualStylePresetId: 'macro_material_photo',
    aspectRatio: '1:1',
  },
  {
    id: 'style_05_jewelry_sparkle',
    categoryTemplateId: 'jewelry',
    platformId: 'portfolio',
    templateId: 'jewelry_macro_detail',
    productName: 'Sapphire Pendant Necklace',
    category: 'fine jewelry',
    sellingPoints: 'deep blue sapphire, delicate silver chain, heirloom quality',
    packageDetails: 'single sapphire pendant on fine silver chain, black velvet backdrop, no engraving',
    colorPalette: 'deep sapphire blue, sterling silver, black velvet',
    visualStylePresetId: 'jewelry_sparkle_macro',
    aspectRatio: '1:1',
  },
  {
    id: 'style_06_food_closeup',
    categoryTemplateId: 'packaged_food',
    platformId: 'portfolio',
    templateId: 'food_texture_closeup',
    productName: 'Artisan Sourdough Bread',
    category: 'bakery',
    sellingPoints: 'crispy golden crust, airy crumb, rustic artisan bake',
    packageDetails: 'round sourdough loaf on parchment paper, scored crust pattern, few flour dust specks, no text',
    colorPalette: 'golden brown, cream crumb, parchment beige, warm amber',
    visualStylePresetId: 'food_appetite_closeup',
    aspectRatio: '1:1',
  },
  {
    id: 'style_07_window_light',
    categoryTemplateId: 'home_living',
    platformId: 'xiaohongshu',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Handmade Soy Candle',
    category: 'home fragrance',
    sellingPoints: 'natural soy wax, gentle lavender scent, cozy home mood',
    packageDetails: 'clear glass candle jar with cream wax, wooden wick, beside a small linen cloth, no label',
    colorPalette: 'cream wax, clear glass, soft lavender, warm beige',
    visualStylePresetId: 'soft_window_light',
    aspectRatio: '1:1',
  },
  {
    id: 'style_08_low_key_studio',
    categoryTemplateId: 'fragrance',
    platformId: 'portfolio',
    templateId: 'luxury_reflection',
    productName: 'Oud Wood Parfum',
    category: 'luxury fragrance',
    sellingPoints: 'deep oud scent, sculptural black bottle, ultra-luxury mood',
    packageDetails: 'matte black sculptural perfume bottle, dark reflective surface, minimal light rim, no text',
    colorPalette: 'matte black, deep charcoal, subtle gold rim light',
    visualStylePresetId: 'low_key_studio',
    aspectRatio: '2:3',
  },
  {
    id: 'style_09_cinematic_shadow',
    categoryTemplateId: 'jewelry',
    platformId: 'portfolio',
    templateId: 'premium_vertical_ad',
    productName: 'Minimalist Steel Watch',
    category: 'wristwatch',
    sellingPoints: 'Swiss movement, brushed steel, timeless Bauhaus dial',
    packageDetails: 'brushed stainless steel watch with clean white dial, leather strap, dramatic side light, no text',
    colorPalette: 'brushed steel, matte black leather, crisp white dial',
    visualStylePresetId: 'cinematic_shadow',
    aspectRatio: '2:3',
  },
  {
    id: 'style_10_hard_shadow',
    categoryTemplateId: 'apparel',
    platformId: 'portfolio',
    templateId: 'hard_shadow_social_poster',
    productName: 'Retro Sneakers',
    category: 'footwear',
    sellingPoints: 'vintage runner silhouette, bold color block, street style',
    packageDetails: 'single retro sneaker, suede and mesh panels, crisp hard shadow on color plane, no logo text',
    colorPalette: 'mustard yellow, navy blue suede, cream midsole, electric blue background',
    visualStylePresetId: 'hard_shadow_graphic_photo',
    aspectRatio: '2:3',
  },
  {
    id: 'style_11_watercolor',
    categoryTemplateId: 'coffee_tea',
    platformId: 'portfolio',
    templateId: 'benefit_scene_detail',
    productName: 'Floral Tea Gift Set',
    category: 'tea gift',
    sellingPoints: 'hand-painted watercolor feel, botanical tea blend, artisanal gift',
    packageDetails: 'tea tin and dried flowers arranged softly, watercolor paper texture background, no text',
    colorPalette: 'soft rose pink, sage green, warm gold, cream paper',
    visualStylePresetId: 'watercolor_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_12_flat_vector',
    categoryTemplateId: 'skincare',
    platformId: 'portfolio',
    templateId: 'benefit_scene_detail',
    productName: 'Daily Skincare Routine Set',
    category: 'skincare set',
    sellingPoints: 'clean flat graphic, modern beauty icons, minimalist aesthetic',
    packageDetails: 'three simplified skincare bottles in flat 2D, geometric shapes, solid color blocks, no text',
    colorPalette: 'soft mint, coral pink, pale yellow, white',
    visualStylePresetId: 'flat_vector_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_13_isometric',
    categoryTemplateId: 'electronics',
    platformId: 'portfolio',
    templateId: 'marketplace_bundle',
    productName: 'Smart Home Hub Kit',
    category: 'smart home',
    sellingPoints: 'isometric tech layout, clean gadget visualization, modern IoT setup',
    packageDetails: 'smart hub, sensor, and remote arranged in clean isometric grid, vector-like edges, no UI text',
    colorPalette: 'warm white, soft gray, charcoal accent, mint green',
    visualStylePresetId: 'isometric_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_14_manga_line',
    categoryTemplateId: 'fragrance',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Perfume Bottle Ink Sketch',
    category: 'fragrance illustration',
    sellingPoints: 'manga-style ink drawing, bold contour lines, artistic perfume study',
    packageDetails: 'single perfume bottle in black ink line art, crisp hatching, white background, no color',
    colorPalette: 'black ink, pure white',
    visualStylePresetId: 'manga_line_art',
    aspectRatio: '1:1',
  },
  {
    id: 'style_15_concept_line',
    categoryTemplateId: 'home_living',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Minimalist Desk Lamp Blueprint',
    category: 'product design',
    sellingPoints: 'technical concept drawing, clean orthographic view, industrial design sketch',
    packageDetails: 'articulated desk lamp in precise thin line drawing, no shading, white background, no labels',
    colorPalette: 'technical black line, pure white',
    visualStylePresetId: 'product_concept_line_drawing',
    aspectRatio: '1:1',
  },
  {
    id: 'style_16_instruction_art',
    categoryTemplateId: 'electronics',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Mechanical Keyboard Switch Diagram',
    category: 'tech illustration',
    sellingPoints: 'clean instruction manual style, exploded switch mechanism, precise engineering visual',
    packageDetails: 'keyboard switch cap and stem shown in clean instruction line art, step-diagram layout, no labels',
    colorPalette: 'black outline, white background',
    visualStylePresetId: 'clean_instruction_line_art',
    aspectRatio: '1:1',
  },
  {
    id: 'style_17_studio_packshot_jewelry',
    categoryTemplateId: 'jewelry',
    platformId: 'amazon',
    templateId: 'amazon_compliance_main',
    productName: 'Rose Gold Hoop Earrings',
    category: 'fashion jewelry',
    sellingPoints: 'polished rose gold, classic hoop shape, everyday elegance',
    packageDetails: 'pair of medium rose gold hoop earrings, white background, soft contact shadow, no engraving',
    colorPalette: 'rose gold, white, subtle warm reflection',
    visualStylePresetId: 'studio_packshot_high_key',
    aspectRatio: '1:1',
  },
  {
    id: 'style_18_lifestyle_stationery',
    categoryTemplateId: 'home_living',
    platformId: 'xiaohongshu',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Leather Journal Notebook Set',
    category: 'stationery',
    sellingPoints: 'hand-bound leather journal, brass pen, creative workspace mood',
    packageDetails: 'open leather journal with blank cream pages, brass fountain pen, warm desk scene, no text',
    colorPalette: 'cognac leather, cream paper, warm brass, soft wood',
    visualStylePresetId: 'editorial_lifestyle_photo',
    aspectRatio: '1:1',
  },
  {
    id: 'style_19_cinematic_headphones',
    categoryTemplateId: 'electronics',
    platformId: 'portfolio',
    templateId: 'premium_vertical_ad',
    productName: 'Studio Monitor Headphones',
    category: 'audio equipment',
    sellingPoints: 'professional studio sound, over-ear comfort, dramatic audio mood',
    packageDetails: 'black over-ear headphones on dark surface, dramatic side lighting, coiled cable visible, no logo',
    colorPalette: 'deep black, warm amber accent, dark charcoal, subtle copper',
    visualStylePresetId: 'cinematic_shadow',
    aspectRatio: '2:3',
  },
  {
    id: 'style_20_watercolor_bouquet',
    categoryTemplateId: 'home_living',
    platformId: 'portfolio',
    templateId: 'benefit_scene_detail',
    productName: 'Wildflower Bouquet Wrap',
    category: 'floral gift',
    sellingPoints: 'hand-tied wildflower bouquet, delicate watercolor texture, natural gift mood',
    packageDetails: 'mixed wildflowers wrapped in kraft paper, watercolor paper texture, soft pigment bleeding, no text',
    colorPalette: 'soft lavender, butter yellow, sage green, kraft brown, blush pink',
    visualStylePresetId: 'watercolor_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_21_commercial_tablet',
    categoryTemplateId: 'electronics',
    platformId: 'amazon',
    templateId: 'amazon_compliance_main',
    productName: 'Slim Tablet Stand',
    category: 'electronics accessory',
    sellingPoints: 'adjustable aluminum stand, foldable portable design, clean workspace',
    packageDetails: 'folded aluminum tablet stand on white, smooth brushed metal, no logo, no text',
    colorPalette: 'brushed silver, matte black hinge, white background',
    visualStylePresetId: 'commercial_photo_clean',
    aspectRatio: '1:1',
  },
  {
    id: 'style_22_studio_skincare',
    categoryTemplateId: 'skincare',
    platformId: 'amazon',
    templateId: 'white_main_clean',
    productName: 'Gentle Face Wash Tube',
    category: 'skincare cleanser',
    sellingPoints: 'gentle foaming, soap-free formula, soft pastel packaging',
    packageDetails: 'pale pink cosmetic tube with white cap, frosted texture, blank label area, no text',
    colorPalette: 'pale pink, white cap, soft pearl reflection',
    visualStylePresetId: 'studio_packshot_high_key',
    aspectRatio: '1:1',
  },
  {
    id: 'style_23_lifestyle_granola',
    categoryTemplateId: 'packaged_food',
    platformId: 'xiaohongshu',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Honey Almond Granola Pouch',
    category: 'breakfast food',
    sellingPoints: 'crunchy honey granola, healthy breakfast, cozy kitchen scene',
    packageDetails: 'kraft paper granola pouch with clear window, almonds and oats visible, ceramic bowl beside it, no text',
    colorPalette: 'kraft brown, honey gold, cream bowl, warm wood table',
    visualStylePresetId: 'editorial_lifestyle_photo',
    aspectRatio: '1:1',
  },
  {
    id: 'style_24_macro_lipstick',
    categoryTemplateId: 'skincare',
    platformId: 'portfolio',
    templateId: 'material_macro',
    productName: 'Matte Lipstick Bullet',
    category: 'makeup',
    sellingPoints: 'creamy matte texture, precise bullet shape, rich pigment color',
    packageDetails: 'deep burgundy lipstick bullet fully twisted up, metallic case edge, macro texture of creamy surface, no logo',
    colorPalette: 'deep burgundy, rose gold case, cream beige background',
    visualStylePresetId: 'macro_material_photo',
    aspectRatio: '1:1',
  },
  {
    id: 'style_25_jewelry_pearl',
    categoryTemplateId: 'jewelry',
    platformId: 'portfolio',
    templateId: 'jewelry_macro_detail',
    productName: 'Freshwater Pearl Earrings',
    category: 'fine jewelry',
    sellingPoints: 'lustrous pearl surface, delicate silver hook, natural iridescence',
    packageDetails: 'single pearl earring on silver hook, silk-lined tray, soft directional light, no engraving',
    colorPalette: 'pearl white with pink overtone, sterling silver, cream silk',
    visualStylePresetId: 'jewelry_sparkle_macro',
    aspectRatio: '1:1',
  },
  {
    id: 'style_26_food_coffee',
    categoryTemplateId: 'coffee_tea',
    platformId: 'portfolio',
    templateId: 'food_texture_closeup',
    productName: 'Single Origin Coffee Beans Bag',
    category: 'coffee beans',
    sellingPoints: 'fresh roasted Arabica, rich oil sheen, artisanal coffee craft',
    packageDetails: 'craft paper coffee bag with valve, roasted beans scattered nearby, warm textured surface, no text on bag',
    colorPalette: 'dark roast brown, kraft paper tan, warm amber, charcoal',
    visualStylePresetId: 'food_appetite_closeup',
    aspectRatio: '1:1',
  },
  {
    id: 'style_27_window_matcha',
    categoryTemplateId: 'coffee_tea',
    platformId: 'xiaohongshu',
    templateId: 'summer_refreshing',
    productName: 'Iced Matcha Latte Glass',
    category: 'iced tea drink',
    sellingPoints: 'vibrant ceremonial matcha, creamy oat milk, refreshing summer drink',
    packageDetails: 'tall clear glass with layered matcha green and oat milk, ice cubes, soft window light, no text',
    colorPalette: 'vibrant matcha green, oat milk white, ice blue, warm beige',
    visualStylePresetId: 'soft_window_light',
    aspectRatio: '1:1',
  },
  {
    id: 'style_28_lowkey_headset',
    categoryTemplateId: 'electronics',
    platformId: 'portfolio',
    templateId: 'luxury_reflection',
    productName: 'RGB Gaming Headset',
    category: 'gaming accessory',
    sellingPoints: 'immersive 7.1 surround, RGB lighting, memory foam comfort',
    packageDetails: 'black gaming headset on dark reflective surface, subtle RGB glow on ear cups, no logo, no text',
    colorPalette: 'matte black, deep purple RGB glow, charcoal reflection',
    visualStylePresetId: 'low_key_studio',
    aspectRatio: '2:3',
  },
  {
    id: 'style_29_cinematic_perfume',
    categoryTemplateId: 'fragrance',
    platformId: 'portfolio',
    templateId: 'premium_vertical_ad',
    productName: 'Crystal Rose Parfum',
    category: 'luxury fragrance',
    sellingPoints: 'crystal-clear faceted bottle, rose petals floating inside, ultra-premium presentation',
    packageDetails: 'faceted crystal perfume bottle with rose gold collar, single rose petal beside bottle, dramatic light, no text',
    colorPalette: 'clear crystal, rose gold, soft pink, warm amber backlight',
    visualStylePresetId: 'cinematic_shadow',
    aspectRatio: '2:3',
  },
  {
    id: 'style_30_hard_shadow_cookies',
    categoryTemplateId: 'packaged_food',
    platformId: 'portfolio',
    templateId: 'hard_shadow_social_poster',
    productName: 'Butter Cookies Gift Tin',
    category: 'gift cookies',
    sellingPoints: 'elegant gold tin, crisp butter cookies, premium gift presentation',
    packageDetails: 'gold decorative cookie tin with embossed pattern, bold color backplane, crisp hard shadow, no text',
    colorPalette: 'gold metallic, deep crimson background, cream cookie, warm amber',
    visualStylePresetId: 'hard_shadow_graphic_photo',
    aspectRatio: '2:3',
  },
  {
    id: 'style_31_watercolor_vase',
    categoryTemplateId: 'home_living',
    platformId: 'xiaohongshu',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Hand-thrown Ceramic Vase',
    category: 'home decor',
    sellingPoints: 'handmade pottery, organic glaze texture, minimalist wabi-sabi aesthetic',
    packageDetails: 'irregular organic ceramic vase with speckled glaze, dried pampas grass, soft ambient scene, no text',
    colorPalette: 'speckled cream glaze, warm terracotta, dried beige pampas, soft sage',
    visualStylePresetId: 'watercolor_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_32_vector_teabox',
    categoryTemplateId: 'coffee_tea',
    platformId: 'portfolio',
    templateId: 'benefit_scene_detail',
    productName: 'Assorted Tea Gift Box',
    category: 'tea gift set',
    sellingPoints: 'flat modern vector style, colorful tea variety, clean graphic packaging',
    packageDetails: 'square tea box with four flavor tiles in flat 2D, simplified tea tag icons, geometric layout, no text',
    colorPalette: 'sage green, warm ochre, soft peach, cream white',
    visualStylePresetId: 'flat_vector_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_33_isometric_snack',
    categoryTemplateId: 'packaged_food',
    platformId: 'portfolio',
    templateId: 'marketplace_bundle',
    productName: 'Healthy Snack Trio Pack',
    category: 'snack bundle',
    sellingPoints: 'protein bar, dried fruit, nut mix arranged in clean isometric view',
    packageDetails: 'three snack packages in isometric grid layout, simplified vector edges, solid color blocks, no text',
    colorPalette: 'earthy green, warm coral, sand beige, charcoal',
    visualStylePresetId: 'isometric_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_34_manga_chair',
    categoryTemplateId: 'home_living',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Wishbone Chair Ink Drawing',
    category: 'furniture illustration',
    sellingPoints: 'iconic chair silhouette, manga cross-hatching, mid-century design study',
    packageDetails: 'classic wishbone chair in bold manga line art, crisp contour and hatching, white background, no color',
    colorPalette: 'black ink stroke, pure white',
    visualStylePresetId: 'manga_line_art',
    aspectRatio: '1:1',
  },
  {
    id: 'style_35_concept_drone',
    categoryTemplateId: 'electronics',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Foldable Drone Blueprint',
    category: 'tech product design',
    sellingPoints: 'orthographic drone sketch, clean technical lines, engineering concept',
    packageDetails: 'foldable drone in precise thin technical line drawing, four rotor arms extended, no shading, no labels',
    colorPalette: 'technical black line, pure white',
    visualStylePresetId: 'product_concept_line_drawing',
    aspectRatio: '1:1',
  },
  {
    id: 'style_36_instruction_lipbalm',
    categoryTemplateId: 'skincare',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Lip Balm Twist Mechanism',
    category: 'packaging diagram',
    sellingPoints: 'exploded tube diagram, precise step-diagram layout, clean manual style',
    packageDetails: 'lip balm tube and twist base in instruction manual line art, cap separated, no shading, no labels',
    colorPalette: 'black outline, white background',
    visualStylePresetId: 'clean_instruction_line_art',
    aspectRatio: '1:1',
  },
  {
    id: 'style_37_commercial_vase',
    categoryTemplateId: 'home_living',
    platformId: 'portfolio',
    templateId: 'white_main_clean',
    productName: 'Matte White Planter Pot',
    category: 'home planter',
    sellingPoints: 'modern geometric planter, matte ceramic finish, clean interior design',
    packageDetails: 'matte white geometric planter centered on white, soft diffused light, clean contact shadow, no text',
    colorPalette: 'matte white, warm light gray shadow, soft sage interior',
    visualStylePresetId: 'commercial_photo_clean',
    aspectRatio: '1:1',
  },
  {
    id: 'style_38_studio_honey',
    categoryTemplateId: 'packaged_food',
    platformId: 'amazon',
    templateId: 'amazon_compliance_main',
    productName: 'Raw Honey Squeeze Jar',
    category: 'natural sweetener',
    sellingPoints: 'pure raw honey, bear-shaped squeeze jar, pantry essential',
    packageDetails: 'clear plastic honey bear jar with green cap, golden honey visible, white background, no text on label',
    colorPalette: 'golden honey amber, clear plastic, green cap, white',
    visualStylePresetId: 'studio_packshot_high_key',
    aspectRatio: '1:1',
  },
  {
    id: 'style_39_lifestyle_scarf',
    categoryTemplateId: 'apparel',
    platformId: 'xiaohongshu',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Silk Square Scarf',
    category: 'fashion accessory',
    sellingPoints: 'pure mulberry silk, botanical print, elegant feminine styling',
    packageDetails: 'cream silk scarf with botanical pattern loosely draped over a rattan chair, soft natural light, no tag',
    colorPalette: 'cream silk, sage leaf pattern, warm rattan, soft beige',
    visualStylePresetId: 'editorial_lifestyle_photo',
    aspectRatio: '1:1',
  },
  {
    id: 'style_40_cinematic_speaker',
    categoryTemplateId: 'electronics',
    platformId: 'portfolio',
    templateId: 'premium_vertical_ad',
    productName: 'Premium Smart Speaker',
    category: 'smart audio',
    sellingPoints: '360-degree sound, premium fabric finish, ambient LED ring',
    packageDetails: 'cylindrical smart speaker with fabric mesh, subtle ambient LED glow at base, dramatic dark mood, no logo',
    colorPalette: 'charcoal fabric, warm amber LED ring, deep black background, soft copper',
    visualStylePresetId: 'cinematic_shadow',
    aspectRatio: '2:3',
  },
  {
    id: 'style_41_fitness_water_bottle',
    categoryTemplateId: 'home_living',
    platformId: 'portfolio',
    templateId: 'white_main_clean',
    productName: 'Insulated Sports Water Bottle',
    category: 'fitness accessory',
    sellingPoints: 'double-wall vacuum insulated, leak-proof lid, sleek gym essential',
    packageDetails: 'matte powder-coated stainless steel bottle with bamboo cap, white background, no logo, no text',
    colorPalette: 'powder blue matte, natural bamboo, white',
    visualStylePresetId: 'commercial_photo_clean',
    aspectRatio: '1:1',
  },
  {
    id: 'style_42_candle_tin_set',
    categoryTemplateId: 'home_living',
    platformId: 'amazon',
    templateId: 'marketplace_bundle',
    productName: 'Scented Candle Tin Trio',
    category: 'home fragrance gift',
    sellingPoints: 'three seasonal scents, travel tin size, soy wax, clean gift packaging',
    packageDetails: 'three matte aluminum candle tins in blush, sage, and cream, arranged neatly, no text labels',
    colorPalette: 'blush pink tin, sage green tin, cream tin, warm gray background',
    visualStylePresetId: 'studio_packshot_high_key',
    aspectRatio: '16:9',
  },
  {
    id: 'style_43_silk_pillowcase',
    categoryTemplateId: 'apparel',
    platformId: 'xiaohongshu',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Mulberry Silk Pillowcase',
    category: 'bedding accessory',
    sellingPoints: '22 momme pure silk, gentle on hair and skin, elegant bedroom mood',
    packageDetails: 'champagne silk pillowcase draped on a plush white bed, soft morning light, no tag visible',
    colorPalette: 'champagne silk, cloud white bedding, warm beige, soft gold',
    visualStylePresetId: 'editorial_lifestyle_photo',
    aspectRatio: '1:1',
  },
  {
    id: 'style_44_macro_watch_dial',
    categoryTemplateId: 'jewelry',
    platformId: 'portfolio',
    templateId: 'material_macro',
    productName: 'Automatic Watch Dial Close-Up',
    category: 'luxury watch detail',
    sellingPoints: 'guilloche engraved dial, applied indices, sapphire crystal reflection',
    packageDetails: 'macro of deep blue sunburst watch dial, polished applied markers, subtle reflection, no brand text',
    colorPalette: 'deep navy sunburst, silver indices, subtle crystal reflection',
    visualStylePresetId: 'macro_material_photo',
    aspectRatio: '1:1',
  },
  {
    id: 'style_45_jewelry_gold_ring',
    categoryTemplateId: 'jewelry',
    platformId: 'portfolio',
    templateId: 'jewelry_macro_detail',
    productName: 'Hammered Gold Wedding Band',
    category: 'fine jewelry',
    sellingPoints: 'hand-hammered 14k gold, organic texture, timeless wedding ring',
    packageDetails: 'single hammered gold band on dark slate surface, directional sparkle highlights, no engraving',
    colorPalette: 'warm 14k gold, dark slate gray, soft champagne sparkle',
    visualStylePresetId: 'jewelry_sparkle_macro',
    aspectRatio: '1:1',
  },
  {
    id: 'style_46_food_pasta',
    categoryTemplateId: 'packaged_food',
    platformId: 'portfolio',
    templateId: 'food_texture_closeup',
    productName: 'Artisan Dry Pasta Bundle',
    category: 'gourmet pasta',
    sellingPoints: 'bronze-die extruded, rustic semolina texture, slow-dried quality',
    packageDetails: 'tied bundle of golden dry spaghetti in kraft paper wrap, scattered semolina dust, warm rustic surface, no text',
    colorPalette: 'golden semolina yellow, kraft paper tan, warm cream dust',
    visualStylePresetId: 'food_appetite_closeup',
    aspectRatio: '1:1',
  },
  {
    id: 'style_47_window_ceramic_mug',
    categoryTemplateId: 'home_living',
    platformId: 'xiaohongshu',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Handmade Stoneware Coffee Mug',
    category: 'ceramic tableware',
    sellingPoints: 'speckled glaze finish, comfortable handle, artisan morning ritual',
    packageDetails: 'single speckled beige ceramic mug on a wooden table, steam rising, soft window light, no logo',
    colorPalette: 'speckled stoneware beige, warm wood table, soft morning light',
    visualStylePresetId: 'soft_window_light',
    aspectRatio: '1:1',
  },
  {
    id: 'style_48_lowkey_gin_bottle',
    categoryTemplateId: 'fragrance',
    platformId: 'portfolio',
    templateId: 'luxury_reflection',
    productName: 'Craft Gin Bottle',
    category: 'spirits packaging',
    sellingPoints: 'botanical-infused gin, apothecary-style bottle, premium craft spirits',
    packageDetails: 'dark glass gin bottle with cork stopper on reflective dark surface, subtle botanical accent, no label text',
    colorPalette: 'deep olive glass, copper cork detail, dark reflection, amber rim light',
    visualStylePresetId: 'low_key_studio',
    aspectRatio: '2:3',
  },
  {
    id: 'style_49_cinematic_bracelet',
    categoryTemplateId: 'jewelry',
    platformId: 'portfolio',
    templateId: 'premium_vertical_ad',
    productName: 'Tennis Bracelet Stack',
    category: 'luxury jewelry',
    sellingPoints: 'lab-grown diamond line, prong-set brilliance, red-carpet sparkle',
    packageDetails: 'single diamond tennis bracelet draped elegantly on dark velvet, dramatic spot light, no text',
    colorPalette: 'platinum silver, brilliant diamond white, deep midnight blue velvet, soft sparkle',
    visualStylePresetId: 'cinematic_shadow',
    aspectRatio: '2:3',
  },
  {
    id: 'style_50_hard_shadow_bag',
    categoryTemplateId: 'apparel',
    platformId: 'portfolio',
    templateId: 'hard_shadow_social_poster',
    productName: 'Minimal Crossbody Bag',
    category: 'fashion bag',
    sellingPoints: 'structured leather silhouette, geometric flap design, modern street look',
    packageDetails: 'single structured crossbody bag in bold color, crisp geometric shadow on contrast plane, no logo',
    colorPalette: 'terracotta orange leather, crisp shadow, soft sage background plane',
    visualStylePresetId: 'hard_shadow_graphic_photo',
    aspectRatio: '2:3',
  },
  {
    id: 'style_51_watercolor_cookie',
    categoryTemplateId: 'packaged_food',
    platformId: 'portfolio',
    templateId: 'benefit_scene_detail',
    productName: 'Macaron Box Illustration',
    category: 'patisserie',
    sellingPoints: 'delicate French macarons, pastel watercolor feel, elegant gift depiction',
    packageDetails: 'assorted pastel macarons in a clear gift box, watercolor paper texture, soft pigment wash, no text',
    colorPalette: 'pistachio green, rose pink, lavender, cream paper, soft gold',
    visualStylePresetId: 'watercolor_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_52_vector_candle',
    categoryTemplateId: 'home_living',
    platformId: 'portfolio',
    templateId: 'benefit_scene_detail',
    productName: 'Aromatherapy Candle Collection',
    category: 'home fragrance set',
    sellingPoints: 'clean flat graphic, three signature scents, minimal beauty branding',
    packageDetails: 'three simplified candle jars in flat 2D, color-coded scent tiles, geometric layout, no text',
    colorPalette: 'dusty rose, eucalyptus green, warm vanilla, cream background',
    visualStylePresetId: 'flat_vector_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_53_isometric_perfume',
    categoryTemplateId: 'fragrance',
    platformId: 'portfolio',
    templateId: 'marketplace_bundle',
    productName: 'Luxury Perfume Trio Set',
    category: 'fragrance gift',
    sellingPoints: 'three travel sizes in isometric layout, clean commercial visualization',
    packageDetails: 'three perfume bottles in isometric 30-degree grid, simplified geometric shapes, no text',
    colorPalette: 'clear glass, rose gold accent, deep purple, soft cream',
    visualStylePresetId: 'isometric_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_54_manga_kettle',
    categoryTemplateId: 'home_living',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Gooseneck Kettle Ink Study',
    category: 'kitchenware illustration',
    sellingPoints: 'precision pour kettle, bold manga contour, kitchen design sketch',
    packageDetails: 'stainless steel gooseneck kettle in black ink line art, crisp hatching, steam suggestion lines, no color',
    colorPalette: 'black ink, pure white',
    visualStylePresetId: 'manga_line_art',
    aspectRatio: '1:1',
  },
  {
    id: 'style_55_concept_bag',
    categoryTemplateId: 'apparel',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Backpack Technical Sketch',
    category: 'product design',
    sellingPoints: 'orthographic backpack drawing, panel construction detail, outdoor gear blueprint',
    packageDetails: 'technical front and side view of a hiking backpack, precise thin lines, strap detail, no shading, no labels',
    colorPalette: 'technical black line, pure white',
    visualStylePresetId: 'product_concept_line_drawing',
    aspectRatio: '1:1',
  },
  {
    id: 'style_56_instruction_coffee',
    categoryTemplateId: 'coffee_tea',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Pour-Over Brewing Steps Diagram',
    category: 'instructional diagram',
    sellingPoints: 'clean step-diagram, pouring sequence, specialty coffee education visual',
    packageDetails: 'three-step pour-over sequence in clean line art, dripper, filter, carafe, coffee bed, no labels',
    colorPalette: 'black outline, white background',
    visualStylePresetId: 'clean_instruction_line_art',
    aspectRatio: '1:1',
  },
  {
    id: 'style_57_commercial_skincare_set',
    categoryTemplateId: 'skincare',
    platformId: 'amazon',
    templateId: 'amazon_compliance_main',
    productName: 'Complete Skincare Gift Set',
    category: 'skincare bundle',
    sellingPoints: 'cleanser, toner, moisturizer trio, clean beauty regimen, gift-ready box',
    packageDetails: 'three coordinated skincare bottles in a white gift box, clean front-facing arrangement, no text on labels',
    colorPalette: 'soft lavender bottles, white box, silver pumps, clean white background',
    visualStylePresetId: 'commercial_photo_clean',
    aspectRatio: '1:1',
  },
  {
    id: 'style_58_studio_headphones',
    categoryTemplateId: 'electronics',
    platformId: 'amazon',
    templateId: 'amazon_compliance_main',
    productName: 'Wireless Earbuds Charging Case',
    category: 'audio accessory',
    sellingPoints: 'true wireless, compact case, USB-C charging, clean modern tech',
    packageDetails: 'matte black rounded charging case with earbuds visible inside, white background, no logo, no text',
    colorPalette: 'matte black case, white eartips, clean white background',
    visualStylePresetId: 'studio_packshot_high_key',
    aspectRatio: '1:1',
  },
  {
    id: 'style_59_lifestyle_incense',
    categoryTemplateId: 'home_living',
    platformId: 'xiaohongshu',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Japanese Incense Stick Set',
    category: 'wellness ritual',
    sellingPoints: 'traditional sandalwood incense, ceramic holder, zen meditation mood',
    packageDetails: 'thin incense sticks in a kraft box, smoke tendril rising from a ceramic holder, warm ambient scene, no text',
    colorPalette: 'sandalwood beige, cream ceramic, wisp gray smoke, warm tatami tone',
    visualStylePresetId: 'editorial_lifestyle_photo',
    aspectRatio: '1:1',
  },
  {
    id: 'style_60_macro_denim',
    categoryTemplateId: 'apparel',
    platformId: 'portfolio',
    templateId: 'material_macro',
    productName: 'Raw Selvedge Denim Detail',
    category: 'fabric texture',
    sellingPoints: 'Japanese selvedge, indigo twill weave, heritage craftsmanship',
    packageDetails: 'close-up of dark indigo denim with red selvedge edge, twill weave visible, brass rivet detail, no logo',
    colorPalette: 'deep indigo blue, red selvedge line, brass rivet gold',
    visualStylePresetId: 'macro_material_photo',
    aspectRatio: '1:1',
  },
  {
    id: 'style_61_jewelry_emerald_ring',
    categoryTemplateId: 'jewelry',
    platformId: 'portfolio',
    templateId: 'premium_vertical_ad',
    productName: 'Colombian Emerald Cocktail Ring',
    category: 'fine jewelry',
    sellingPoints: 'vivid green emerald, diamond halo, platinum setting, heirloom design',
    packageDetails: 'emerald center stone ring with diamond halo on dark velvet, dramatic side sparkle, no engraving',
    colorPalette: 'vivid emerald green, platinum white, diamond sparkle, black velvet',
    visualStylePresetId: 'jewelry_sparkle_macro',
    aspectRatio: '2:3',
  },
  {
    id: 'style_62_food_cheese',
    categoryTemplateId: 'packaged_food',
    platformId: 'portfolio',
    templateId: 'food_texture_closeup',
    productName: 'Aged Parmesan Cheese Wedge',
    category: 'gourmet cheese',
    sellingPoints: '24-month aged, crystalline texture, authentic Italian hard cheese',
    packageDetails: 'wedge of aged parmesan with visible tyrosine crystals, cheese knife beside, rustic wooden board, no text',
    colorPalette: 'pale golden parmesan, crystalline white flecks, warm wood, dark slate',
    visualStylePresetId: 'food_appetite_closeup',
    aspectRatio: '1:1',
  },
  {
    id: 'style_63_window_plants',
    categoryTemplateId: 'home_living',
    platformId: 'xiaohongshu',
    templateId: 'summer_refreshing',
    productName: 'Mini Succulent Pot Set',
    category: 'indoor plant decor',
    sellingPoints: 'three mini succulents in ceramic pots, air-purifying, boho windowsill charm',
    packageDetails: 'three small ceramic pots with succulents on a white windowsill, soft daylight streaming, no text on pots',
    colorPalette: 'terracotta pot, sage green succulent, cream pot, soft window light',
    visualStylePresetId: 'soft_window_light',
    aspectRatio: '1:1',
  },
  {
    id: 'style_64_lowkey_whiskey',
    categoryTemplateId: 'home_living',
    platformId: 'portfolio',
    templateId: 'luxury_reflection',
    productName: 'Single Malt Whiskey Decanter',
    category: 'barware luxury',
    sellingPoints: 'heavy crystal decanter, amber whiskey glow, gentleman bar aesthetic',
    packageDetails: 'crystal decanter with amber whiskey, two crystal glasses, dark reflective tray, low rim light, no text',
    colorPalette: 'crystal clear, warm amber liquid, deep mahogany, gold rim light',
    visualStylePresetId: 'low_key_studio',
    aspectRatio: '2:3',
  },
  {
    id: 'style_65_cinematic_cologne',
    categoryTemplateId: 'fragrance',
    platformId: 'portfolio',
    templateId: 'hard_shadow_social_poster',
    productName: 'Bold Vetiver Cologne',
    category: 'masculine fragrance',
    sellingPoints: 'earthy vetiver, modern masculine, confident campaign visual',
    packageDetails: 'dark green heavy glass bottle with wood cap, bold color plane, crisp hard shadow, no text',
    colorPalette: 'deep forest green bottle, raw wood cap, warm amber background, sharp shadow',
    visualStylePresetId: 'hard_shadow_graphic_photo',
    aspectRatio: '2:3',
  },
  {
    id: 'style_66_watercolor_perfume',
    categoryTemplateId: 'fragrance',
    platformId: 'portfolio',
    templateId: 'benefit_scene_detail',
    productName: 'Lavender Perfume Illustration',
    category: 'fragrance art',
    sellingPoints: 'delicate watercolor perfume study, lavender field mood, artistic scent visual',
    packageDetails: 'clear perfume bottle surrounded by watercolor lavender sprigs, paper texture, soft bleeding pigment, no text',
    colorPalette: 'soft lavender purple, sage botanical green, cream paper, pale silver bottle',
    visualStylePresetId: 'watercolor_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_67_vector_notebook',
    categoryTemplateId: 'home_living',
    platformId: 'portfolio',
    templateId: 'benefit_scene_detail',
    productName: 'Productivity Notebook Set',
    category: 'stationery set',
    sellingPoints: 'bullet journal, washi tape, gel pen flat vector style, modern planner aesthetic',
    packageDetails: 'notebook, pen, and tape in clean flat 2D style, solid color blocks, geometric composition, no text',
    colorPalette: 'mustard yellow, dusty rose, mint green, cream white, charcoal',
    visualStylePresetId: 'flat_vector_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_68_isometric_skincare',
    categoryTemplateId: 'skincare',
    platformId: 'portfolio',
    templateId: 'marketplace_bundle',
    productName: 'K-Beauty Routine Set',
    category: 'skincare kit',
    sellingPoints: '10-step Korean skincare in isometric visual, clean product lineup',
    packageDetails: 'skincare bottles, jars, and tools in isometric 30-degree grid, simplified vector edges, no text',
    colorPalette: 'soft pink, pearl white, mint blue, pale gold',
    visualStylePresetId: 'isometric_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_69_manga_shoe',
    categoryTemplateId: 'apparel',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Chelsea Boot Ink Sketch',
    category: 'footwear illustration',
    sellingPoints: 'classic Chelsea boot silhouette, manga-style ink rendering, fashion study',
    packageDetails: 'single Chelsea boot in bold manga line art, elastic panel detail, clean hatching, white background, no color',
    colorPalette: 'black ink stroke, pure white',
    visualStylePresetId: 'manga_line_art',
    aspectRatio: '1:1',
  },
  {
    id: 'style_70_concept_bike',
    categoryTemplateId: 'electronics',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Electric Scooter Blueprint',
    category: 'mobility design',
    sellingPoints: 'foldable e-scooter technical sketch, precise engineering proportions',
    packageDetails: 'side-view e-scooter in precise thin technical line drawing, folding mechanism detail, no shading, no labels',
    colorPalette: 'technical black line, pure white',
    visualStylePresetId: 'product_concept_line_drawing',
    aspectRatio: '1:1',
  },
  {
    id: 'style_71_instruction_lock',
    categoryTemplateId: 'home_living',
    platformId: 'portfolio',
    templateId: 'instruction_line_detail',
    productName: 'Smart Door Lock Mechanism',
    category: 'hardware diagram',
    sellingPoints: 'exploded lock cylinder diagram, precise engineering visual, security hardware',
    packageDetails: 'smart lock cylinder and keyway shown in clean instruction line art, separated components, no labels',
    colorPalette: 'black outline, white background',
    visualStylePresetId: 'clean_instruction_line_art',
    aspectRatio: '1:1',
  },
  {
    id: 'style_72_commercial_controller',
    categoryTemplateId: 'electronics',
    platformId: 'amazon',
    templateId: 'amazon_compliance_main',
    productName: 'Wireless Gaming Controller',
    category: 'gaming hardware',
    sellingPoints: 'ergonomic grip, Hall effect joysticks, cross-platform compatible',
    packageDetails: 'matte white wireless game controller centered on white, subtle gray thumbsticks, no logo, no text',
    colorPalette: 'matte white shell, dark gray thumbsticks, soft gray shadow',
    visualStylePresetId: 'commercial_photo_clean',
    aspectRatio: '1:1',
  },
  {
    id: 'style_73_studio_ceramic',
    categoryTemplateId: 'home_living',
    platformId: 'amazon',
    templateId: 'white_main_clean',
    productName: 'Matte Black Dinner Plate',
    category: 'tableware',
    sellingPoints: 'minimal matte stoneware, dishwasher safe, modern dining aesthetic',
    packageDetails: 'single matte black dinner plate centered on white, subtle rim detail, soft shadow, no text',
    colorPalette: 'matte black plate, crisp white background, soft gray shadow',
    visualStylePresetId: 'studio_packshot_high_key',
    aspectRatio: '1:1',
  },
  {
    id: 'style_74_lifestyle_towel',
    categoryTemplateId: 'apparel',
    platformId: 'xiaohongshu',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Organic Cotton Bath Towel Set',
    category: 'bath linen',
    sellingPoints: 'plush Turkish cotton, spa-quality softness, minimalist bathroom mood',
    packageDetails: 'two folded cream bath towels stacked on a wooden stool, soft spa-like setting, no tag, no text',
    colorPalette: 'cream cotton, warm wood stool, soft beige, spa green accent',
    visualStylePresetId: 'editorial_lifestyle_photo',
    aspectRatio: '1:1',
  },
  {
    id: 'style_75_macro_chocolate',
    categoryTemplateId: 'packaged_food',
    platformId: 'portfolio',
    templateId: 'material_macro',
    productName: 'Single Origin Chocolate Bar',
    category: 'craft chocolate',
    sellingPoints: 'bean-to-bar, visible cocoa butter sheen, artisan snap texture',
    packageDetails: 'broken dark chocolate bar piece showing smooth temper and cocoa nibs, kraft wrapper edge, macro detail, no text',
    colorPalette: 'deep cocoa brown, golden cocoa butter sheen, kraft paper tan',
    visualStylePresetId: 'macro_material_photo',
    aspectRatio: '1:1',
  },
  {
    id: 'style_76_lowkey_lamp',
    categoryTemplateId: 'home_living',
    platformId: 'portfolio',
    templateId: 'luxury_reflection',
    productName: 'Designer Table Lamp',
    category: 'lighting design',
    sellingPoints: 'architectural brass arm, frosted glass shade, mid-century modern icon',
    packageDetails: 'brass articulated table lamp on dark reflective surface, frosted orb shade glowing warmly, no text',
    colorPalette: 'brushed brass, frosted white glow, deep charcoal background, warm light',
    visualStylePresetId: 'low_key_studio',
    aspectRatio: '2:3',
  },
  {
    id: 'style_77_cinematic_keyboard',
    categoryTemplateId: 'electronics',
    platformId: 'portfolio',
    templateId: 'premium_vertical_ad',
    productName: 'Custom Mechanical Keyboard',
    category: 'keyboard enthusiast',
    sellingPoints: 'aluminum CNC case, custom keycaps, artisan desk aesthetic',
    packageDetails: 'aluminum mechanical keyboard with custom keycaps on dark desk, dramatic side light, subtle RGB glow, no text',
    colorPalette: 'anodized dark gray aluminum, cream keycaps, warm amber RGB underglow',
    visualStylePresetId: 'cinematic_shadow',
    aspectRatio: '2:3',
  },
  {
    id: 'style_78_watercolor_herbs',
    categoryTemplateId: 'packaged_food',
    platformId: 'portfolio',
    templateId: 'xiaohongshu_lifestyle',
    productName: 'Herbal Tea Blend Jar',
    category: 'herbal wellness',
    sellingPoints: 'loose herbal tea, chamomile and mint, botanical illustration style',
    packageDetails: 'glass jar with dried chamomile and mint, watercolor botanical sprigs around, soft paper texture, no text',
    colorPalette: 'chamomile yellow, mint green, glass clear, cream paper, warm beige',
    visualStylePresetId: 'watercolor_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_79_vector_pet',
    categoryTemplateId: 'home_living',
    platformId: 'portfolio',
    templateId: 'benefit_scene_detail',
    productName: 'Pet Grooming Kit',
    category: 'pet supplies',
    sellingPoints: 'flat vector pet care, brush, shampoo, nail clipper in clean graphic style',
    packageDetails: 'pet brush, bottle, and clipper in flat 2D, simplified shapes, pastel color blocks, no text',
    colorPalette: 'soft peach, mint green, warm gray, cream background, charcoal accent',
    visualStylePresetId: 'flat_vector_illustration',
    aspectRatio: '1:1',
  },
  {
    id: 'style_80_hard_shadow_sunglasses',
    categoryTemplateId: 'apparel',
    platformId: 'portfolio',
    templateId: 'douyin_hook_cover',
    productName: 'Classic Aviator Sunglasses',
    category: 'eyewear',
    sellingPoints: 'gold-tone metal frame, polarized lens, bold campaign graphic',
    packageDetails: 'single pair of aviator sunglasses, bold color plane background, crisp geometric shadow, no logo',
    colorPalette: 'gold metal frame, dark green lens, coral orange background, sharp shadow',
    visualStylePresetId: 'hard_shadow_graphic_photo',
    aspectRatio: '1:1',
  },
];

function getArg(name, fallback = '') {
  const prefix = `--${name}=`;
  const hit = process.argv.find(arg => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

function getFlag(name) {
  return process.argv.includes(`--${name}`);
}

function getNumberArg(name, fallback = 0) {
  const value = Number(getArg(name, ''));
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function splitListArg(value = '') {
  return value
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

function getApiKey() {
  return process.env.RUNNINGHUB_API_KEY
    || process.env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY
    || process.env.IMAGE_RUNNINGHUB_API_KEY
    || '';
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function pathExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

function timestampSlug(date = new Date()) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\..+$/, '').replace('T', '-');
}

function getSizeAspectRatio(size = '') {
  const map = {
    '1024x1024': '1:1',
    '1024x1536': '2:3',
    '1536x1024': '3:2',
    '1344x768': '16:9',
    '768x1024': '3:4',
  };
  return map[size] || '1:1';
}

function extractTaskId(data) {
  return data?.taskId || data?.task_id || data?.data?.taskId || data?.data?.task_id || '';
}

function normalizeStatus(data) {
  const result = data?.data || data || {};
  const status = String(result.status || result.taskStatus || data?.status || '').toUpperCase();
  const outputs = result.results || result.outputs || result.output || data?.outputs || [];
  const imageUrls = [];
  for (const item of Array.isArray(outputs) ? outputs : [outputs]) {
    if (typeof item === 'string' && /^https?:\/\//i.test(item)) imageUrls.push(item);
    if (item?.url) imageUrls.push(item.url);
    if (item?.fileUrl) imageUrls.push(item.fileUrl);
    if (item?.imageUrl) imageUrls.push(item.imageUrl);
  }
  return { status, outputs, imageUrls };
}

async function submitCase(apiKey, item) {
  const response = await fetch(RUNNINGHUB_SUBMIT_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      prompt: item.prompt,
      negativePrompt: item.negativePrompt,
      aspectRatio: item.aspectRatio,
      resolution: item.resolution || '1k',
    }),
  });
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { rawText: text };
  }
  if (!response.ok) {
    throw new Error(`submit failed ${response.status}: ${text.slice(0, 240)}`);
  }
  const taskId = extractTaskId(data);
  if (!taskId) {
    throw new Error(`submit returned no taskId: ${text.slice(0, 240)}`);
  }
  return taskId;
}

async function pollTask(apiKey, taskId, pollCount = 50) {
  for (let index = 0; index < pollCount; index += 1) {
    await sleep(index < 4 ? 3000 : 5000);
    const response = await fetch(RUNNINGHUB_QUERY_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ taskId }),
    });
    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { rawText: text };
    }
    if (!response.ok) {
      throw new Error(`query failed ${response.status}: ${text.slice(0, 240)}`);
    }
    const normalized = normalizeStatus(data);
    if (normalized.status === 'SUCCESS' || normalized.imageUrls.length) return normalized;
    if (normalized.status === 'FAILED' || normalized.status === 'FAIL') return normalized;
  }
  return { status: 'TIMEOUT', outputs: [], imageUrls: [] };
}

async function downloadImage(url, filePath) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`download failed ${response.status}`);
  }
  await fs.writeFile(filePath, Buffer.from(await response.arrayBuffer()));
}

function createBenchmarkShot(caseDef) {
  const showcase = createDefaultProductShowcase();
  Object.assign(showcase, {
    productName: caseDef.productName,
    category: caseDef.category,
    categoryTemplateId: caseDef.categoryTemplateId,
    platformId: caseDef.platformId,
    sellingPoints: caseDef.sellingPoints,
    packageDetails: caseDef.packageDetails,
    colorPalette: caseDef.colorPalette,
    brandStyle: caseDef.brandStyle || 'premium, clean, accurate commercial product image',
    audience: caseDef.audience || 'ecommerce buyers and client portfolio viewers',
    visualStylePresetId: caseDef.visualStylePresetId || showcase.visualStylePresetId,
  });
  const shot = createProductShotFromPromptTemplate(showcase, caseDef.templateId, {
    visualStylePresetId: caseDef.visualStylePresetId || showcase.visualStylePresetId,
  });
  applyProductPromptOptimization(showcase, shot);
  const quality = evaluateProductPromptQuality(showcase, shot);
  return {
    showcase,
    shot,
    prompt: shot.prompt,
    negativePrompt: shot.neg,
    promptQuality: quality,
    aspectRatio: caseDef.aspectRatio || getSizeAspectRatio(shot.size),
  };
}

function classifyResult(result) {
  const notes = [];
  if (result.dryRun) {
    notes.push('Dry run only: prompt and negative prompt generated without submitting to the API.');
    const status = result.promptQualityScore >= 90 ? 'prompt_ready' : 'prompt_review_required';
    return { status, score: result.promptQualityScore, notes };
  }
  let score = 60;
  if (result.success) score += 20;
  if (result.promptQualityScore >= 90) score += 8;
  if (result.status === 'TIMEOUT') {
    notes.push('API timeout: rerun this case alone with --only or increase --poll-count.');
  }
  if (result.status === 'ERROR' && result.error) {
    notes.push(`API error: ${String(result.error).slice(0, 160)}`);
  }
  if (result.templateId === 'food_texture_closeup') {
    notes.push('Manual review required: packaged food can still generate readable package text.');
  }
  if (result.templateId === 'instruction_line_detail') {
    notes.push('Check that line art remains label-free and usable as an explanation graphic.');
  }
  const status = score >= 82 ? 'deliverable_candidate' : score >= 70 ? 'review_required' : 'rerun_required';
  return { status, score, notes };
}

function selectCases(limit = CASES.length, only = '') {
  const requestedIds = splitListArg(only);
  let selected = CASES;
  if (requestedIds.length) {
    const caseById = new Map(CASES.map(item => [item.id, item]));
    const missing = requestedIds.filter(id => !caseById.has(id));
    if (missing.length) {
      throw new Error(`Unknown benchmark case id(s): ${missing.join(', ')}`);
    }
    selected = requestedIds.map(id => caseById.get(id));
  }
  const safeLimit = Math.max(1, Math.min(limit || selected.length, selected.length));
  return selected.slice(0, safeLimit);
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function writeReports(outDir, report) {
  await fs.writeFile(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  const md = [
    '# imge-2 Product Image Benchmark',
    '',
    `- Mode: ${report.mode}`,
    `- Model: ${report.model}`,
    `- Generated images: ${report.success}/${report.total}`,
    `- Prompt ready: ${report.promptReady}/${report.total}`,
    `- Generated: ${report.generatedAt}`,
    '',
    '| Case | Category | Template | Prompt score | API | Review | File |',
    '|---|---|---|---:|---|---|---|',
    ...report.results.map(item => `| ${item.id} | ${item.categoryTemplateId} | ${item.templateId} | ${item.promptQualityScore} | ${item.status} | ${item.review.status} | ${item.imageFile || '-'} |`),
    '',
    '## Notes',
    '',
    ...report.results.flatMap(item => item.review.notes.map(note => `- ${item.id}: ${note}`)),
    '',
  ].join('\n');
  await fs.writeFile(path.join(outDir, 'report.md'), md);

  const cards = report.results.map(item => `
    <article class="card">
      <h2>${escapeHtml(item.id)}</h2>
      <div class="meta">${escapeHtml(item.categoryTemplateId)} / ${escapeHtml(item.templateId)} / prompt ${item.promptQualityScore}</div>
      ${item.imageFile ? `<img src="${escapeHtml(item.imageFile)}" alt="${escapeHtml(item.id)}">` : '<div class="empty">No image</div>'}
      <p>${escapeHtml(item.review.status)}</p>
    </article>
  `).join('');
  const html = `<!doctype html>
<meta charset="utf-8">
<title>imge-2 Product Image Benchmark</title>
<style>
body{font-family:Arial,sans-serif;background:#111;color:#eee;margin:24px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
.card{border:1px solid #333;padding:12px;border-radius:8px;background:#181818}
.meta{font-size:12px;color:#aaa;margin:6px 0 10px}
img{width:100%;aspect-ratio:1/1;object-fit:contain;border-radius:6px;background:#222}
.empty{height:220px;display:flex;align-items:center;justify-content:center;background:#222;color:#777;border-radius:6px}
</style>
<h1>imge-2 Product Image Benchmark</h1>
<p>Generated images ${report.success}/${report.total}; prompt ready ${report.promptReady}/${report.total}</p>
<div class="grid">${cards}</div>`;
  await fs.writeFile(path.join(outDir, 'contact-sheet.html'), html);
}

function buildReport({ dryRun, selectedCases, results }) {
  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    mode: dryRun ? 'dry-run' : 'live',
    model: 'imge-2',
    endpoint: '/openapi/v2/rhart-image-g-2/text-to-image',
    total: results.length,
    targetTotal: selectedCases.length,
    success: results.filter(item => item.success).length,
    promptReady: results.filter(item => item.promptQualityScore >= 90).length,
    selectedCaseIds: selectedCases.map(item => item.id),
    results,
  };
}

async function main() {
  const dryRun = getFlag('dry-run');
  const reuseExisting = getFlag('reuse-existing');
  const apiKey = getApiKey();
  if (!dryRun && !apiKey) {
    throw new Error('Missing RUNNINGHUB_API_KEY or STUDGOON_IMAGE_RUNNINGHUB_API_KEY');
  }
  const limit = getNumberArg('limit', CASES.length);
  const pollCount = getNumberArg('poll-count', DEFAULT_POLL_COUNT);
  const only = getArg('only', '');
  const outRoot = getArg('out', DEFAULT_OUT_DIR);
  const runId = getArg('run-id', '');
  const outDir = path.resolve(outRoot, runId || timestampSlug());
  await fs.mkdir(outDir, { recursive: true });

  const selectedCases = selectCases(limit, only);
  const results = [];
  for (const caseDef of selectedCases) {
    const startedAt = new Date().toISOString();
    const prepared = createBenchmarkShot(caseDef);
    const item = {
      ...caseDef,
      prompt: prepared.prompt,
      negativePrompt: prepared.negativePrompt,
      aspectRatio: prepared.aspectRatio,
      promptQualityScore: prepared.promptQuality.score,
    };
    const existingImageFile = `${caseDef.id}.png`;
    const existingImagePath = path.join(outDir, existingImageFile);
    if (!dryRun && reuseExisting && await pathExists(existingImagePath)) {
      const baseResult = {
        id: caseDef.id,
        categoryTemplateId: caseDef.categoryTemplateId,
        platformId: caseDef.platformId,
        templateId: caseDef.templateId,
        status: 'SUCCESS',
        success: true,
        reusedExisting: true,
        imageFile: existingImageFile,
        imageUrl: '',
        promptQualityScore: item.promptQualityScore,
        aspectRatio: item.aspectRatio,
        startedAt,
        completedAt: new Date().toISOString(),
        prompt: item.prompt,
        negativePrompt: item.negativePrompt,
        outputCount: 1,
      };
      results.push({ ...baseResult, review: classifyResult(baseResult) });
      await writeReports(outDir, buildReport({ dryRun, selectedCases, results }));
      console.log(`${caseDef.id}: REUSED`);
      continue;
    }
    if (dryRun) {
      const baseResult = {
        id: caseDef.id,
        categoryTemplateId: caseDef.categoryTemplateId,
        platformId: caseDef.platformId,
        templateId: caseDef.templateId,
        status: 'DRY_RUN',
        success: false,
        dryRun: true,
        imageFile: '',
        imageUrl: '',
        promptQualityScore: item.promptQualityScore,
        aspectRatio: item.aspectRatio,
        startedAt,
        completedAt: new Date().toISOString(),
        prompt: item.prompt,
        negativePrompt: item.negativePrompt,
      };
      results.push({ ...baseResult, review: classifyResult(baseResult) });
      await writeReports(outDir, buildReport({ dryRun, selectedCases, results }));
      console.log(`${caseDef.id}: DRY_RUN prompt ${item.promptQualityScore}`);
      continue;
    }
    try {
      const taskId = await submitCase(apiKey, item);
      console.log(`${caseDef.id}: submitted`);
      const status = await pollTask(apiKey, taskId, pollCount);
      const imageUrl = status.imageUrls[0] || '';
      const imageFile = imageUrl ? `${caseDef.id}.png` : '';
      if (imageUrl) {
        await downloadImage(imageUrl, path.join(outDir, imageFile));
      }
      const baseResult = {
        id: caseDef.id,
        categoryTemplateId: caseDef.categoryTemplateId,
        platformId: caseDef.platformId,
        templateId: caseDef.templateId,
        status: imageUrl ? 'SUCCESS' : status.status,
        success: !!imageUrl,
        taskId,
        imageFile,
        imageUrl,
        promptQualityScore: item.promptQualityScore,
        aspectRatio: item.aspectRatio,
        startedAt,
        completedAt: new Date().toISOString(),
        prompt: item.prompt,
        negativePrompt: item.negativePrompt,
        outputCount: status.imageUrls.length,
      };
      results.push({ ...baseResult, review: classifyResult(baseResult) });
      await writeReports(outDir, buildReport({ dryRun, selectedCases, results }));
      console.log(`${caseDef.id}: ${imageUrl ? 'SUCCESS' : status.status}`);
    } catch (error) {
      const baseResult = {
        id: caseDef.id,
        categoryTemplateId: caseDef.categoryTemplateId,
        platformId: caseDef.platformId,
        templateId: caseDef.templateId,
        status: 'ERROR',
        success: false,
        error: String(error.message || error),
        promptQualityScore: item.promptQualityScore,
        aspectRatio: item.aspectRatio,
        startedAt,
        completedAt: new Date().toISOString(),
        prompt: item.prompt,
        negativePrompt: item.negativePrompt,
      };
      results.push({ ...baseResult, review: classifyResult(baseResult) });
      await writeReports(outDir, buildReport({ dryRun, selectedCases, results }));
      console.log(`${caseDef.id}: ERROR`);
    }
  }

  const report = buildReport({ dryRun, selectedCases, results });
  await writeReports(outDir, report);
  console.log(`REPORT_DIR ${outDir}`);
  console.log(`SUCCESS ${report.success}/${report.total}`);
}

main().catch(error => {
  console.error(error.message || error);
  process.exitCode = 1;
});
