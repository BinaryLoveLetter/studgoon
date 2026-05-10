import { describe, expect, it } from 'vitest';
import {
  PRODUCT_IMAGE_SHOT_TYPES,
  PRODUCT_IMAGE_STYLES,
  getProductImageShotType,
  getProductImageStyle,
} from '../js/product/ProductImageCatalog.js';
import {
  PRODUCT_PROMPT_QUALITY_CHECKS,
  buildProductImagePrompt,
  buildProductPromptQualityReportForShowcase,
  evaluateProductPromptQuality,
  optimizeProductShowcasePrompts,
} from '../js/product/ProductPromptEngine.js';
import {
  applyProductDemoBrief,
  createDefaultProductShowcase,
  createProductShot,
} from '../js/product/ProductImageWorkflow.js';

describe('ProductPromptEngine', () => {
  it('keeps the product shot and style catalog independently addressable', () => {
    expect(PRODUCT_IMAGE_SHOT_TYPES).toHaveLength(6);
    expect(PRODUCT_IMAGE_STYLES).toHaveLength(6);
    expect(getProductImageShotType('missing').id).toBe('hero_white');
    expect(getProductImageStyle('social_cover').tone).toContain('scroll-stopping');
  });

  it('builds prompts without depending on the workflow module internals', () => {
    const showcase = applyProductDemoBrief(createDefaultProductShowcase());
    const shot = createProductShot(showcase, 'hero_white');
    const prompt = buildProductImagePrompt(showcase, shot);

    expect(prompt).toContain('Product:');
    expect(prompt).toContain('Category template:');
    expect(prompt).toContain('Target platform:');
    expect(prompt).toContain('Style instructions:');
    expect(prompt).toContain('professional commercial product photography');
  });

  it('optimizes weak prompts and reports showcase-level prompt readiness', () => {
    const showcase = applyProductDemoBrief(createDefaultProductShowcase());
    showcase.referenceImageUrl = 'data:image/png;base64,ref';
    showcase.shots = [
      createProductShot(showcase, 'hero_white', {
        id: 'weak-direct-engine-shot',
        prompt: 'nice bottle',
        neg: '',
      }),
    ];

    const before = evaluateProductPromptQuality(showcase, showcase.shots[0]);
    const result = optimizeProductShowcasePrompts(showcase);
    const report = buildProductPromptQualityReportForShowcase(showcase);

    expect(PRODUCT_PROMPT_QUALITY_CHECKS.some(check => check.id === 'text_safety')).toBe(true);
    expect(before.ready).toBe(false);
    expect(result.averageAfter).toBeGreaterThan(result.averageBefore);
    expect(report.ready).toBe(true);
    expect(showcase.shots[0].prompt).toContain('full product visible');
    expect(showcase.shots[0].prompt).toContain('reference image');
    expect(showcase.shots[0].neg).toContain('fake brand name');
  });
});
