import { describe, expect, it } from 'vitest';
import {
  applyProductDemoBrief,
  buildDefaultProductShotPlan,
  buildProductImagePrompt,
  buildProductServicePoster,
  createDefaultProductShowcase,
  createProductImageTasks,
  createProductShotFromPromptTemplate,
  ensureProductShowcase,
  evaluateProductShowcase,
  refreshProductShotPrompts,
} from '../js/product/ProductImageWorkflow.js';
import { PRODUCT_PROMPT_KNOWLEDGE_VERSION } from '../js/product/ProductPromptKnowledgeBase.js';
import { DEFAULT_PRODUCT_IMAGE_MODEL, PRODUCT_PROMPT_TEMPLATES } from '../js/product/ProductPromptTemplates.js';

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
    const shot = createProductShotFromPromptTemplate(showcase, 'douyin_hook_cover');

    expect(shot.title).toBe('抖音视觉钩子');
    expect(shot.promptTemplateId).toBe('douyin_hook_cover');
    expect(shot.templatePrompt).toContain('bold short-video product cover visual');
    expect(shot.prompt).toContain('Template prompt');
    expect(shot.size).toBe('1024x1024');
  });

  it('refreshes shot prompts when the product brief changes', () => {
    const showcase = applyProductDemoBrief(createDefaultProductShowcase());
    showcase.shots = buildDefaultProductShotPlan(showcase);
    showcase.productName = '冷萃咖啡瓶';
    refreshProductShotPrompts(showcase);

    expect(showcase.shots[0].prompt).toContain('冷萃咖啡瓶');
    expect(showcase.shots[0].neg).toContain('medical claim text');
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
      },
    });
    expect(showcase.shots.every(shot => shot.status === 'pending')).toBe(true);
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
});
