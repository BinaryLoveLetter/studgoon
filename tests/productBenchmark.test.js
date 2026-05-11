import { describe, expect, it } from 'vitest';
import {
  PRODUCT_IMAGE_BENCHMARK_CASES,
  PRODUCT_COMMERCIAL_BENCHMARK_TARGETS,
  getProductBenchmarkGalleryFilters,
  getProductBenchmarkGalleryItems,
  getProductCommercialBenchmarkPlan,
  getProductImageBenchmarkSummary,
  getProductPromptTemplateBenchmark,
  getProductShotBenchmarkProfile,
} from '../js/product/ProductBenchmark.js';

describe('ProductBenchmark', () => {
  it('summarizes the live imge-2 product benchmark without credentials', () => {
    const summary = getProductImageBenchmarkSummary();

    expect(PRODUCT_IMAGE_BENCHMARK_CASES).toHaveLength(18);
    expect(summary).toMatchObject({
      model: 'imge-2',
      total: 18,
      success: 18,
      promptReady: 18,
      successRate: 100,
      promptReadyRate: 100,
    });
    expect(summary.reportDirs).toEqual(expect.arrayContaining([
      'local-artifacts/product-benchmark-imge-2-next/20260511-live10',
      'local-artifacts/product-commercial-quality-v1/live-v2/20260511-145938',
    ]));
    expect(JSON.stringify(summary)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
  });

  it('tracks the commercial benchmark expansion plan separately from live outputs', () => {
    const plan = getProductCommercialBenchmarkPlan();

    expect(PRODUCT_COMMERCIAL_BENCHMARK_TARGETS).toHaveLength(18);
    expect(plan).toMatchObject({
      total: 18,
      liveTargets: 18,
      showcaseReady: 14,
      reviewRequired: 4,
      needsLive: 0,
    });
    expect(plan.coverageRate).toBe(100);
    expect(plan.nextLiveCaseIds).toEqual([]);
    expect(plan.targets.find(item => item.id === 'flat_vector_service')).toMatchObject({
      status: 'review_required',
      manualReview: true,
    });
    expect(JSON.stringify(plan)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
  });

  it('builds a reusable client showcase gallery from live benchmark outputs', () => {
    const gallery = getProductBenchmarkGalleryItems();
    const filters = getProductBenchmarkGalleryFilters();
    const food = gallery.find(item => item.id === 'food_texture_closeup');
    const service = gallery.find(item => item.id === 'flat_vector_service');
    const coffee = gallery.find(item => item.id === 'coffee_tea_summer_refreshing');

    expect(gallery).toHaveLength(18);
    expect(filters.total).toBe(18);
    expect(filters.statusOptions.map(item => item.id)).toEqual(expect.arrayContaining(['showcase_ready', 'review_required']));
    expect(filters.counts.byStatus.showcase_ready).toBe(14);
    expect(filters.counts.byStatus.review_required).toBe(4);
    expect(filters.categoryOptions.length).toBeGreaterThan(1);
    expect(filters.templateOptions.length).toBeGreaterThan(1);
    expect(gallery.every(item => item.imageUrl.startsWith('/local-artifacts/'))).toBe(true);
    expect(gallery.every(item => item.model === 'imge-2')).toBe(true);
    expect(gallery.every(item => item.promptQualityScore === 100)).toBe(true);
    expect(food).toMatchObject({
      categoryLabel: '食品饮品',
      showcaseStatus: 'review_required',
      reviewRequired: true,
      reviewLabel: '交付前复核',
    });
    expect(service).toMatchObject({
      title: '服务说明图',
      benchmarkStatus: 'review_required',
      showcaseStatus: 'review_required',
      readyForShowcase: false,
    });
    expect(coffee).toMatchObject({
      categoryLabel: '咖啡茶饮',
      benchmarkStatus: 'stable',
      showcaseStatus: 'showcase_ready',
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
      status: 'review_required',
      success: 1,
      total: 1,
    });
    expect(getProductPromptTemplateBenchmark('douyin_hook_cover')).toMatchObject({
      status: 'stable',
      success: 1,
      total: 1,
      plannedTotal: 1,
    });
    expect(getProductPromptTemplateBenchmark('white_main_clean')).toMatchObject({
      status: 'review_required',
      success: 1,
      total: 1,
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
