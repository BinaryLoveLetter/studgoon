import { describe, expect, it } from 'vitest';
import {
  PRODUCT_IMAGE_BENCHMARK_CASES,
  PRODUCT_COMMERCIAL_BENCHMARK_TARGETS,
  getProductBenchmarkGalleryItems,
  getProductCommercialBenchmarkPlan,
  getProductImageBenchmarkSummary,
  getProductPromptTemplateBenchmark,
  getProductShotBenchmarkProfile,
} from '../js/product/ProductBenchmark.js';

describe('ProductBenchmark', () => {
  it('summarizes the live imge-2 product benchmark without credentials', () => {
    const summary = getProductImageBenchmarkSummary();

    expect(PRODUCT_IMAGE_BENCHMARK_CASES).toHaveLength(10);
    expect(summary).toMatchObject({
      model: 'imge-2',
      total: 10,
      success: 10,
      promptReady: 10,
      successRate: 100,
      promptReadyRate: 100,
    });
    expect(JSON.stringify(summary)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
  });

  it('tracks the commercial benchmark expansion plan separately from live outputs', () => {
    const plan = getProductCommercialBenchmarkPlan();

    expect(PRODUCT_COMMERCIAL_BENCHMARK_TARGETS).toHaveLength(18);
    expect(plan).toMatchObject({
      total: 18,
      liveTargets: 10,
      showcaseReady: 7,
      reviewRequired: 3,
      needsLive: 8,
    });
    expect(plan.coverageRate).toBe(56);
    expect(plan.nextLiveCaseIds).toEqual(expect.arrayContaining([
      'coffee_tea_summer_refreshing',
      'electronics_douyin_hook_cover',
      'skincare_premium_vertical_ad',
    ]));
    expect(plan.targets.find(item => item.id === 'flat_vector_service')).toMatchObject({
      status: 'review_required',
      manualReview: true,
    });
    expect(JSON.stringify(plan)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
  });

  it('builds a reusable client showcase gallery from live benchmark outputs', () => {
    const gallery = getProductBenchmarkGalleryItems();
    const food = gallery.find(item => item.id === 'food_texture_closeup');
    const service = gallery.find(item => item.id === 'flat_vector_service');

    expect(gallery).toHaveLength(10);
    expect(gallery.every(item => item.imageUrl.startsWith('/local-artifacts/product-benchmark-imge-2-next/20260511-live10/'))).toBe(true);
    expect(gallery.every(item => item.model === 'imge-2')).toBe(true);
    expect(gallery.every(item => item.promptQualityScore === 100)).toBe(true);
    expect(food).toMatchObject({
      categoryLabel: '食品饮品',
      reviewRequired: true,
      reviewLabel: '交付前复核',
    });
    expect(service).toMatchObject({
      title: '服务说明图',
      benchmarkStatus: 'stable',
      readyForShowcase: true,
    });
    expect(JSON.stringify(gallery)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
  });

  it('classifies stable, review and rerun-required templates', () => {
    expect(getProductPromptTemplateBenchmark('amazon_compliance_main')).toMatchObject({
      status: 'stable',
      success: 2,
      total: 2,
    });
    expect(getProductPromptTemplateBenchmark('food_texture_closeup')).toMatchObject({
      status: 'review_required',
      success: 1,
      total: 1,
    });
    expect(getProductPromptTemplateBenchmark('benefit_scene_detail')).toMatchObject({
      status: 'stable',
      success: 1,
      total: 1,
    });
    expect(getProductPromptTemplateBenchmark('douyin_hook_cover')).toMatchObject({
      status: 'untested',
      total: 0,
      plannedTotal: 1,
    });
  });

  it('adds visual-style risk to line-art shot profiles', () => {
    const profile = getProductShotBenchmarkProfile({
      promptTemplateId: 'instruction_line_detail',
      visualStylePresetId: 'clean_instruction_line_art',
    });

    expect(profile.status).toBe('review_required');
    expect(profile.visualStyleRisk).toBe('line_art_review');
    expect(profile.readyForBatch).toBe(false);
    expect(profile.warnings.join(' ')).toContain('Line-art');
  });
});
