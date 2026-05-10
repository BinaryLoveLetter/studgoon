import { describe, expect, it } from 'vitest';
import {
  buildProductBatchActionSummary,
  buildProductRerunPlan,
  evaluateProductOutputs,
  evaluateProductShotQuality,
  getProductOutputFileName,
} from '../js/product/ProductQuality.js';
import {
  applyProductSamplePack,
  createProductShot,
  ensureProductShowcase,
} from '../js/product/ProductImageWorkflow.js';

function makeProject() {
  return {
    id: 'proj-product-quality',
    name: 'Product quality demo',
  };
}

describe('ProductQuality', () => {
  it('scores product outputs and keeps rerun planning independent from workflow orchestration', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'jewelry_premium_demo');
    showcase.shots.forEach((shot, index) => {
      shot.status = index === 0 ? 'failed' : 'completed';
      shot.imageUrl = index === 1 ? 'https://placehold.co/1024x1024' : `jewelry-${index}.png`;
    });
    showcase.shots[2].prompt = 'short';
    showcase.shots[2].neg = '';

    const outputReport = evaluateProductOutputs(project);
    const rerunPlan = buildProductRerunPlan(project);

    expect(outputReport.metrics.failed).toBe(1);
    expect(outputReport.metrics.mockImages).toBe(1);
    expect(outputReport.issues.join(' ')).toContain('疑似占位图');
    expect(rerunPlan.ready).toBe(false);
    expect(rerunPlan.items.map(item => item.index)).toEqual(expect.arrayContaining([1, 2, 3]));
    expect(rerunPlan.items.some(item => item.promptPatch.includes('full product visible'))).toBe(true);
  });

  it('summarizes batch generation groups for missing, risk and ready shots', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    showcase.imageModel = 'imge-2';
    showcase.shots.forEach((shot, index) => {
      shot.status = index < 3 ? 'completed' : 'draft';
      shot.imageUrl = index < 3 ? `image-${index}.png` : '';
    });
    showcase.shots[1].imageUrl = 'https://placehold.co/1024x1024';

    const summary = buildProductBatchActionSummary(project);

    expect(summary.modelMode.id).toBe('low_cost');
    expect(summary.groups.missingIds.length).toBeGreaterThan(0);
    expect(summary.groups.rerunIds.length).toBeGreaterThan(0);
    expect(summary.metrics.missing).toBe(summary.groups.missingIds.length);
    expect(summary.rerunBrief).toContain('prompt patch');
  });

  it('builds shot quality reports and safe filenames without delivery dependencies', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    showcase.productName = '香水/礼盒:测试*款';
    const shot = createProductShot(showcase, 'premium_poster', {
      title: '高级海报<>',
      size: '1024x1536',
      imageUrl: 'data:image/png;base64,abc',
      status: 'completed',
    });

    const quality = evaluateProductShotQuality(shot, showcase);

    expect(quality.downloadable).toBe(true);
    expect(quality.score).toBeGreaterThan(60);
    expect(getProductOutputFileName(showcase, shot, 2)).toBe('香水-礼盒-测试-款_高级海报--_1024x1536_03.png');
  });
});
