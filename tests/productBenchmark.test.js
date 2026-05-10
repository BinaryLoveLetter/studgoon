import { describe, expect, it } from 'vitest';
import {
  PRODUCT_IMAGE_BENCHMARK_CASES,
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
      success: 9,
      promptReady: 10,
      successRate: 90,
      promptReadyRate: 100,
    });
    expect(JSON.stringify(summary)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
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
      status: 'rerun_required',
      success: 0,
      total: 1,
    });
    expect(getProductPromptTemplateBenchmark('douyin_hook_cover')).toMatchObject({
      status: 'untested',
      total: 0,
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
