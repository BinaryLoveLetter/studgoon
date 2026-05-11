import { describe, expect, it } from 'vitest';
import {
  applyProductSamplePack,
  applyProductServicePosterTemplate,
  applyProductDemoBrief,
  buildProductDeliveryManifest,
  buildProductClientDeliveryPackage,
  buildDefaultProductShotPlan,
  buildProductEndToEndAcceptance,
  buildProductImagePrompt,
  buildProductPromptQualityReport,
  buildProductPortfolioSelection,
  buildProductRerunPlan,
  buildProductServicePoster,
  buildProductServiceOffer,
  createDefaultProductShowcase,
  createProductImageTasks,
  createProductShot,
  createProductStyleComparisonShots,
  createProductShotFromPromptTemplate,
  ensureProductShowcase,
  evaluateProductOutputs,
  evaluateProductPromptQuality,
  evaluateProductShotQuality,
  evaluateProductShowcase,
  getProductRealSampleLibrary,
  optimizeProductShowcasePrompts,
  renderProductClientDeliveryMarkdown,
  getProductOutputFileName,
  refreshProductShotPrompts,
} from '../js/product/ProductImageWorkflow.js';
import {
  getProductImageBenchmarkSummary,
  getProductPromptTemplateBenchmark,
  getProductShotBenchmarkProfile,
} from '../js/product/ProductBenchmark.js';
import { PRODUCT_PROMPT_KNOWLEDGE_VERSION } from '../js/product/ProductPromptKnowledgeBase.js';
import {
  DEFAULT_PRODUCT_IMAGE_MODEL,
  PRODUCT_PROMPT_TEMPLATES,
  buildProductPromptTemplateLayers,
  getProductPromptTemplateGroup,
  listProductPromptTemplatesByGroup,
} from '../js/product/ProductPromptTemplates.js';
import { DEFAULT_PRODUCT_VISUAL_STYLE_ID, PRODUCT_VISUAL_STYLE_PRESETS } from '../js/product/ProductVisualStylePresets.js';
import {
  PRODUCT_SAMPLE_PACKS,
  PRODUCT_SHOWCASE_EXAMPLES,
  applyProductShowcaseExample,
} from '../js/product/ProductShowcaseExamples.js';

function makeProject() {
  return {
    id: 'proj-product',
    name: 'Product demo',
  };
}

describe('ProductImageWorkflow', () => {
  it('creates a default showcase on the project', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);

    expect(project.productShowcase).toBe(showcase);
    expect(showcase.shots).toEqual([]);
    expect(showcase.productName).toBe('');
    expect(showcase.serviceTitle).toBe('AI 商品图定制出图');
    expect(showcase.portfolioPresetId).toBe('starter_service_pack');
    expect(showcase.imageModel).toBe(DEFAULT_PRODUCT_IMAGE_MODEL);
    expect(showcase.imageModelCustom).toBe('');
    expect(showcase.promptTemplateId).toBe(PRODUCT_PROMPT_TEMPLATES[0].id);
    expect(showcase.visualStylePresetId).toBe(DEFAULT_PRODUCT_VISUAL_STYLE_ID);
  });

  it('builds commercial product prompts from the brief and shot plan', () => {
    const showcase = applyProductDemoBrief(createDefaultProductShowcase());
    const shot = buildDefaultProductShotPlan(showcase)[0];
    const prompt = buildProductImagePrompt(showcase, shot);

    expect(prompt).toContain('玻尿酸修护精华');
    expect(prompt).toContain('Packaging details');
    expect(prompt).toContain('Category template: 护肤品 / 美妆');
    expect(prompt).toContain('Target platform: 小红书');
    expect(prompt).toContain('frosted glass');
    expect(prompt).toContain('Visual style preset:');
    expect(prompt).toContain('Style instructions:');
    expect(prompt).toContain('realistic commercial product photography');
    expect(prompt).toContain('Xiaohongshu lifestyle cover aesthetic');
    expect(prompt).toContain('professional commercial product photography');
    expect(prompt).not.toMatch(/短剧|角色|分镜/);
  });

  it('builds a readable service poster contract for client-facing showcase images', () => {
    const showcase = applyProductDemoBrief(createDefaultProductShowcase());
    const poster = buildProductServicePoster(showcase);

    expect(poster.title).toBe('AI 商品图定制出图');
    expect(poster.deliverables).toContain('电商白底主图');
    expect(poster.process).toHaveLength(4);
    expect(poster.productLine).toContain('护肤品');
    expect(poster.callToAction).toContain('发送商品图');
  });

  it('enriches prompts and negative prompts from category and platform knowledge', () => {
    const showcase = {
      ...createDefaultProductShowcase(),
      productName: '冷萃咖啡瓶',
      category: '咖啡饮料',
      platformId: 'amazon',
      sellingPoints: '低糖, 冰爽, 咖啡豆冷萃',
      packageDetails: '透明玻璃瓶, 黑色瓶盖',
    };
    const shot = buildDefaultProductShotPlan(showcase)[0];
    const prompt = buildProductImagePrompt(showcase, shot);

    expect(shot.categoryTemplateId).toBe('coffee_tea');
    expect(shot.platformId).toBe('amazon');
    expect(shot.promptKnowledgeVersion).toBe(PRODUCT_PROMPT_KNOWLEDGE_VERSION);
    expect(prompt).toContain('Category template: 咖啡 / 茶饮');
    expect(prompt).toContain('Target platform: 亚马逊');
    expect(prompt).toContain('Amazon marketplace main image compliance');
    expect(shot.neg).toContain('spilled liquid');
    expect(shot.neg).toContain('non-white main background');
  });

  it('creates six portfolio shots with distinct commercial use cases', () => {
    const showcase = applyProductDemoBrief(createDefaultProductShowcase());
    const shots = buildDefaultProductShotPlan(showcase);

    expect(shots).toHaveLength(6);
    expect(shots.map(shot => shot.title)).toContain('白底主图');
    expect(new Set(shots.map(shot => shot.styleId)).size).toBeGreaterThanOrEqual(4);
    expect(shots.every(shot => shot.prompt.length > 80)).toBe(true);
  });

  it('creates product shots directly from reusable prompt templates', () => {
    const showcase = applyProductDemoBrief(createDefaultProductShowcase());
    showcase.visualStylePresetId = 'manga_line_art';
    const shot = createProductShotFromPromptTemplate(showcase, 'douyin_hook_cover');

    expect(shot.title).toBe('抖音视觉钩子');
    expect(shot.visualStylePresetId).toBe('manga_line_art');
    expect(shot.promptTemplateId).toBe('douyin_hook_cover');
    expect(shot.templatePrompt).toContain('bold short-video product cover visual');
    expect(shot.prompt).toContain('clean black and white manga line art');
    expect(shot.prompt).toContain('Template prompt');
    expect(shot.neg).toContain('photorealistic render');
    expect(shot.size).toBe('1024x1024');
  });

  it('applies selectable visual style presets to prompts and task metadata', () => {
    const project = makeProject();
    const showcase = applyProductDemoBrief(ensureProductShowcase(project));
    showcase.visualStylePresetId = 'product_concept_line_drawing';
    showcase.shots = [createProductShot(showcase, 'hero_white')];

    expect(showcase.shots[0].prompt).toContain('precise product concept line drawing');

    const tasks = createProductImageTasks(project);

    expect(tasks[0].prompt).toContain('precise product concept line drawing');
    expect(tasks[0].neg).toContain('shading');
    expect(tasks[0].meta.visualStylePresetId).toBe('product_concept_line_drawing');
  });

  it('refreshes shot prompts when the product brief changes', () => {
    const showcase = applyProductDemoBrief(createDefaultProductShowcase());
    showcase.shots = buildDefaultProductShotPlan(showcase);
    showcase.productName = '冷萃咖啡瓶';
    refreshProductShotPrompts(showcase);

    expect(showcase.shots[0].prompt).toContain('冷萃咖啡瓶');
    expect(showcase.shots[0].neg).toContain('medical claim text');
  });

  it('refreshes existing shot prompts when the global visual style changes', () => {
    const showcase = applyProductDemoBrief(createDefaultProductShowcase());
    showcase.visualStylePresetId = 'studio_packshot_high_key';
    showcase.shots = [createProductShot(showcase, 'hero_white')];

    showcase.visualStylePresetId = 'manga_line_art';
    refreshProductShotPrompts(showcase);

    expect(showcase.shots[0].visualStylePresetId).toBe('manga_line_art');
    expect(showcase.shots[0].prompt).toContain('clean black and white manga line art');
    expect(showcase.shots[0].neg).toContain('photorealistic render');
    expect(showcase.shots[0].neg).toContain('shading');
  });

  it('creates queue tasks for product shots without requiring character assets', () => {
    const project = makeProject();
    const showcase = applyProductDemoBrief(ensureProductShowcase(project));
    showcase.referenceImageUrl = 'data:image/png;base64,abc';
    showcase.shots = buildDefaultProductShotPlan(showcase);

    const tasks = createProductImageTasks(project);

    expect(tasks).toHaveLength(6);
    expect(tasks[0]).toMatchObject({
      source: 'product-showcase',
      productShotId: showcase.shots[0].id,
      projId: project.id,
      model: DEFAULT_PRODUCT_IMAGE_MODEL,
      referenceImageUrl: 'data:image/png;base64,abc',
      meta: {
        categoryTemplateId: 'skincare',
        platformId: 'xiaohongshu',
        promptKnowledgeVersion: PRODUCT_PROMPT_KNOWLEDGE_VERSION,
        promptQualityScore: expect.any(Number),
      },
    });
    expect(tasks[0].meta.promptQualityScore).toBeGreaterThanOrEqual(80);
    expect(showcase.shots.every(shot => shot.status === 'pending')).toBe(true);
  });

  it('preflights and patches weak product prompts before batch generation', () => {
    const project = makeProject();
    const showcase = applyProductDemoBrief(ensureProductShowcase(project));
    showcase.referenceImageUrl = 'data:image/png;base64,ref';
    showcase.shots = [
      createProductShot(showcase, 'hero_white', {
        id: 'weak-shot',
        prompt: 'nice bottle',
        neg: '',
      }),
    ];

    const before = evaluateProductPromptQuality(showcase, showcase.shots[0]);
    const result = optimizeProductShowcasePrompts(showcase);
    const after = evaluateProductPromptQuality(showcase, showcase.shots[0]);
    const report = buildProductPromptQualityReport(project);

    expect(before.ready).toBe(false);
    expect(result.averageAfter).toBeGreaterThan(result.averageBefore);
    expect(after.ready).toBe(true);
    expect(showcase.shots[0].prompt).toContain('full product visible');
    expect(showcase.shots[0].prompt).toContain('reference image');
    expect(showcase.shots[0].neg).toContain('cropped product');
    expect(showcase.shots[0].prompt).toContain('blank label area');
    expect(showcase.shots[0].neg).toContain('fake brand name');
    expect(report.ready).toBe(true);
  });

  it('exposes expanded product prompt templates and visual styles', () => {
    expect(PRODUCT_PROMPT_TEMPLATES.some(item => item.id === 'amazon_compliance_main')).toBe(true);
    expect(PRODUCT_PROMPT_TEMPLATES.some(item => item.id === 'jewelry_macro_detail')).toBe(true);
    expect(PRODUCT_PROMPT_TEMPLATES.some(item => item.id === 'food_texture_closeup')).toBe(true);
    expect(PRODUCT_PROMPT_TEMPLATES.some(item => item.id === 'instruction_line_detail')).toBe(true);
    expect(PRODUCT_VISUAL_STYLE_PRESETS.some(item => item.id === 'hard_shadow_graphic_photo')).toBe(true);
    expect(PRODUCT_VISUAL_STYLE_PRESETS.some(item => item.id === 'clean_instruction_line_art')).toBe(true);
  });

  it('organizes prompt templates into booking layers', () => {
    const layers = buildProductPromptTemplateLayers();
    const ecommerce = layers.find(layer => layer.id === 'ecommerce');
    const poster = layers.find(layer => layer.id === 'poster');

    expect(layers.length).toBeGreaterThanOrEqual(5);
    expect(ecommerce).toMatchObject({
      recommendedTemplate: expect.objectContaining({ id: 'white_main_clean' }),
      templateCount: listProductPromptTemplatesByGroup('ecommerce').length,
    });
    expect(ecommerce.stage).toBeTruthy();
    expect(ecommerce.channels.length).toBeGreaterThan(0);
    expect(ecommerce.sizePresets.length).toBeGreaterThan(0);
    expect(poster.recommendedTemplate.id).toBe('premium_vertical_ad');
    expect(getProductPromptTemplateGroup('unknown').id).toBe('ecommerce');
  });

  it('exposes live imge-2 benchmark status for templates and delivery metadata', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    const stableShot = createProductShotFromPromptTemplate(showcase, 'amazon_compliance_main');
    const reviewShot = createProductShotFromPromptTemplate(showcase, 'food_texture_closeup');
    const serviceShot = createProductShotFromPromptTemplate(showcase, 'benefit_scene_detail', {
      visualStylePresetId: 'flat_vector_illustration',
    });
    showcase.shots = [stableShot, reviewShot, serviceShot];

    const summary = getProductImageBenchmarkSummary();
    const stableBenchmark = getProductPromptTemplateBenchmark('amazon_compliance_main');
    const reviewBenchmark = getProductPromptTemplateBenchmark('food_texture_closeup');
    const serviceBenchmark = getProductShotBenchmarkProfile(serviceShot);
    const tasks = createProductImageTasks(project);
    const manifest = buildProductDeliveryManifest(project);

    expect(summary.successRate).toBe(100);
    expect(stableBenchmark.status).toBe('stable');
    expect(reviewBenchmark.status).toBe('review_required');
    expect(serviceBenchmark.status).toBe('review_required');
    expect(tasks[0].meta.imageBenchmarkVersion).toBe(summary.version);
    expect(tasks[0].meta.imageBenchmark.status).toBe('stable');
    expect(tasks[2].meta.imageBenchmark.status).toBe('review_required');
    expect(manifest.benchmark.success).toBe(18);
    expect(manifest.shots[1].benchmark.status).toBe('review_required');
    expect(JSON.stringify(manifest)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
  });

  it('scores the showcase as ready after enough completed outputs exist', () => {
    const project = makeProject();
    const showcase = applyProductDemoBrief(ensureProductShowcase(project));
    showcase.shots = buildDefaultProductShotPlan(showcase);
    showcase.shots.forEach((shot, index) => {
      shot.status = index < 4 ? 'completed' : 'draft';
      shot.imageUrl = index < 4 ? `image-${index}.png` : '';
    });

    const report = evaluateProductShowcase(project);

    expect(report.ready).toBe(true);
    expect(report.servicePosterReady).toBe(true);
    expect(report.metrics.completed).toBe(4);
    expect(report.metrics.servicePosterItems).toBeGreaterThanOrEqual(4);
    expect(report.score).toBeGreaterThanOrEqual(70);
  });

  it('scores product outputs and flags mock images for finished asset management', () => {
    const project = makeProject();
    const showcase = applyProductDemoBrief(ensureProductShowcase(project));
    showcase.shots = buildDefaultProductShotPlan(showcase);
    showcase.shots.forEach((shot, index) => {
      shot.status = index < 4 ? 'completed' : 'failed';
      shot.imageUrl = index < 4 ? `https://placehold.co/1024/abc/fff?text=${index}` : '';
    });

    const shotReport = evaluateProductShotQuality(showcase.shots[0]);
    const outputReport = evaluateProductOutputs(project);

    expect(shotReport.downloadable).toBe(true);
    expect(shotReport.hasMockImage).toBe(true);
    expect(outputReport.metrics.downloadable).toBe(4);
    expect(outputReport.metrics.failed).toBe(2);
    expect(outputReport.metrics.mockImages).toBe(4);
    expect(outputReport.issues.join(' ')).toContain('疑似占位图');
  });

  it('builds safe product output filenames for bulk downloads', () => {
    const showcase = {
      ...createDefaultProductShowcase(),
      productName: '香水/礼盒:测试*款',
    };
    const shot = createProductShot(showcase, 'premium_poster', {
      title: '高级海报<>',
      size: '1024x1536',
      imageUrl: 'data:image/png;base64,abc',
      status: 'completed',
    });

    expect(getProductOutputFileName(showcase, shot, 2)).toBe('香水-礼盒-测试-款_高级海报--_1024x1536_03.png');
  });

  it('applies product showcase examples and produces a six-shot portfolio plan', () => {
    const showcase = createDefaultProductShowcase();
    applyProductShowcaseExample(showcase, 'electronics_noise_canceling_earbuds');
    showcase.shots = buildDefaultProductShotPlan(showcase);

    expect(PRODUCT_SHOWCASE_EXAMPLES.length).toBeGreaterThanOrEqual(6);
    expect(showcase.showcaseExampleId).toBe('electronics_noise_canceling_earbuds');
    expect(showcase.productName).toBe('降噪蓝牙耳机');
    expect(showcase.categoryTemplateId).toBe('electronics');
    expect(showcase.platformId).toBe('jd');
    expect(showcase.promptTemplateId).toBe('marketplace_bundle');
    expect(showcase.visualStylePresetId).toBe('studio_packshot_high_key');
    expect(showcase.serviceTitle).toContain('数码商品图');
    expect(showcase.shots).toHaveLength(6);
    expect(showcase.shots[0].prompt).toContain('降噪蓝牙耳机');
  });

  it('applies a client sample pack with eight reusable showcase shots', () => {
    const showcase = createDefaultProductShowcase();
    applyProductSamplePack(showcase, 'electronics_marketplace_demo');

    expect(PRODUCT_SAMPLE_PACKS.length).toBeGreaterThanOrEqual(5);
    expect(showcase.samplePackId).toBe('electronics_marketplace_demo');
    expect(showcase.showcaseExampleId).toBe('electronics_noise_canceling_earbuds');
    expect(showcase.servicePosterTemplateId).toBe('clean_service');
    expect(showcase.shots).toHaveLength(8);
    expect(showcase.shots.some(shot => shot.visualStylePresetId === 'flat_vector_illustration')).toBe(true);
    expect(showcase.shots.some(shot => shot.samplePackRole === 'structure_line')).toBe(true);
    expect(showcase.shots.every(shot => shot.prompt.length > 120)).toBe(true);
  });

  it('creates visual style comparison shots for the same product brief', () => {
    const showcase = applyProductDemoBrief(createDefaultProductShowcase());
    const shots = createProductStyleComparisonShots(showcase, {
      visualStylePresetIds: ['commercial_photo_clean', 'watercolor_illustration', 'manga_line_art'],
    });

    expect(shots).toHaveLength(3);
    expect(shots.map(shot => shot.visualStylePresetId)).toEqual([
      'commercial_photo_clean',
      'watercolor_illustration',
      'manga_line_art',
    ]);
    expect(shots.every(shot => shot.samplePackRole === 'style_compare')).toBe(true);
    expect(shots[1].prompt).toContain('watercolor');
    expect(shots[2].neg).toContain('photorealistic render');
  });

  it('builds a safe delivery manifest with prompts, model and quality checks', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    showcase.shots.forEach((shot, index) => {
      shot.status = index < 5 ? 'completed' : 'draft';
      shot.imageUrl = index < 5 ? `image-${index}.png` : '';
    });

    const manifest = buildProductDeliveryManifest(project);

    expect(manifest.version).toBe(1);
    expect(manifest.samplePackId).toBe('skincare_client_demo');
    expect(manifest.summary.total).toBe(8);
    expect(manifest.summary.downloadable).toBe(5);
    expect(manifest.summary.qualityCheckRate).toBeGreaterThan(50);
    expect(manifest.summary.selectedPortfolioShots).toBeGreaterThan(0);
    expect(manifest.portfolio.recommendedPackageId).toBeTruthy();
    expect(manifest.serviceOffer.packages.length).toBeGreaterThanOrEqual(3);
    expect(manifest.rerunPlan.items.length).toBeGreaterThan(0);
    expect(manifest.shots[0]).toMatchObject({
      model: DEFAULT_PRODUCT_IMAGE_MODEL,
      status: 'completed',
    });
    expect(manifest.shots[0].prompt).toContain('Product:');
    expect(JSON.stringify(manifest)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
  });

  it('builds a client portfolio package with service offer and markdown export', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'fragrance_luxury_demo');
    showcase.imageModel = 'imge-2';
    showcase.shots.forEach((shot, index) => {
      shot.status = 'completed';
      shot.imageUrl = `fragrance-${index}.png`;
    });

    const portfolio = buildProductPortfolioSelection(project);
    const offer = buildProductServiceOffer(showcase, portfolio);
    const pack = buildProductClientDeliveryPackage(project);
    const markdown = renderProductClientDeliveryMarkdown(project);

    expect(portfolio.ready).toBe(true);
    expect(portfolio.selectedShots.length).toBeGreaterThanOrEqual(6);
    expect(portfolio.coverage.purposes.length).toBeGreaterThanOrEqual(4);
    expect(offer.recommendedPackage.id).toBeTruthy();
    expect(pack.ready).toBe(true);
    expect(markdown).toContain('客户交付包');
    expect(markdown).toContain('服务套餐');
    expect(JSON.stringify(pack)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
  });

  it('builds an end-to-end acceptance contract for product image delivery', () => {
    const draftProject = makeProject();
    const draftAcceptance = buildProductEndToEndAcceptance(draftProject);
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'fragrance_luxury_demo');
    showcase.imageModel = 'imge-2';
    showcase.shots.forEach((shot, index) => {
      shot.status = 'completed';
      shot.imageUrl = `fragrance-${index}.png`;
    });

    const acceptance = buildProductEndToEndAcceptance(project);

    expect(draftAcceptance.ready).toBe(false);
    expect(draftAcceptance.status).toBe('needs_work');
    expect(draftAcceptance.stages.find(stage => stage.id === 'brief').ready).toBe(false);
    expect(acceptance.ready).toBe(true);
    expect(acceptance.status).toBe('accepted');
    expect(acceptance.score).toBe(100);
    expect(acceptance.metrics.readyStages).toBe(acceptance.metrics.totalStages);
    expect(acceptance.metrics.completedShots).toBe(showcase.shots.length);
    expect(acceptance.stages.every(stage => stage.ready)).toBe(true);
    expect(acceptance.nextActions).toEqual([]);
    expect(JSON.stringify(acceptance)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
  });

  it('plans reruns for failed, mock and weak product shots', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'jewelry_premium_demo');
    showcase.shots.forEach((shot, index) => {
      shot.status = index === 0 ? 'failed' : 'completed';
      shot.imageUrl = index === 1 ? 'https://placehold.co/1024x1024' : `jewelry-${index}.png`;
    });
    showcase.shots[2].prompt = 'short';
    showcase.shots[2].neg = '';

    const plan = buildProductRerunPlan(project);

    expect(plan.ready).toBe(false);
    expect(plan.items.map(item => item.index)).toEqual(expect.arrayContaining([1, 2, 3]));
    expect(plan.items[0].recommendedModel).toBe(DEFAULT_PRODUCT_IMAGE_MODEL);
    expect(plan.items.some(item => item.promptPatch.includes('full product visible'))).toBe(true);
  });

  it('exposes a real sample library without embedding credentials', () => {
    const library = getProductRealSampleLibrary();

    expect(library.length).toBeGreaterThanOrEqual(5);
    expect(library[0].localDir).toContain('test-results/product-portfolio-imge-2-low');
    expect(JSON.stringify(library)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
  });

  it('applies service poster templates without touching product brief fields', () => {
    const showcase = applyProductDemoBrief(createDefaultProductShowcase());
    const productName = showcase.productName;
    applyProductServicePosterTemplate(showcase, 'price_menu');
    const poster = buildProductServicePoster(showcase);

    expect(showcase.productName).toBe(productName);
    expect(showcase.servicePosterTemplateId).toBe('price_menu');
    expect(showcase.servicePosterTheme).toBe('premium_gold');
    expect(poster.deliverables.join(',')).toContain('Prompt');
    expect(poster.callToAction).toContain('选择套餐');
  });
});
