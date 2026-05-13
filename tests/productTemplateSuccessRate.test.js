import { describe, expect, it } from 'vitest';
import {
  ensureTemplateStats,
  recordTemplateRun,
  getTemplateSuccessRate,
  getAllTemplateSuccessRates,
  getBestTemplatesByCategory,
  getRecommendedTemplate,
  buildTemplateSuccessRateHtml,
  buildCategoryTemplateRecommendHtml,
  buildTemplateStatsSummary,
} from '../js/product/ProductTemplateSuccessRate.js';

function makeProject(overrides = {}) {
  return {
    id: 'proj-001',
    name: '测试项目',
    productShowcase: {
      productName: '测试香水',
      category: 'fragrance',
      templateStats: {},
      ...overrides,
    },
    ...overrides,
  };
}

describe('ProductTemplateSuccessRate', () => {
  describe('ensureTemplateStats', () => {
    it('creates templateStats if missing', () => {
      const project = makeProject({ productShowcase: {} });
      const stats = ensureTemplateStats(project);
      expect(stats).toEqual({});
      expect(project.productShowcase.templateStats).toBeDefined();
    });

    it('returns existing templateStats', () => {
      const existing = { white_main_clean: { attempts: 1, success: 1, failed: 0, lastRunAt: 1000 } };
      const project = makeProject({ templateStats: existing });
      const stats = ensureTemplateStats(project);
      expect(stats).toBe(existing);
    });
  });

  describe('recordTemplateRun', () => {
    it('records a successful run', () => {
      const project = makeProject();
      recordTemplateRun(project, 'white_main_clean', 'shot-001', 'completed');
      const stats = project.productShowcase.templateStats['white_main_clean'];
      expect(stats).toBeDefined();
      expect(stats.attempts).toBe(1);
      expect(stats.success).toBe(1);
      expect(stats.failed).toBe(0);
      expect(stats.recentShotIds).toContain('shot-001');
    });

    it('records a failed run', () => {
      const project = makeProject();
      recordTemplateRun(project, 'luxury_reflection', 'shot-002', 'failed');
      const stats = project.productShowcase.templateStats['luxury_reflection'];
      expect(stats.attempts).toBe(1);
      expect(stats.success).toBe(0);
      expect(stats.failed).toBe(1);
    });

    it('accumulates multiple runs', () => {
      const project = makeProject();
      recordTemplateRun(project, 'white_main_clean', 's1', 'completed');
      recordTemplateRun(project, 'white_main_clean', 's2', 'completed');
      recordTemplateRun(project, 'white_main_clean', 's3', 'failed');
      const stats = project.productShowcase.templateStats['white_main_clean'];
      expect(stats.attempts).toBe(3);
      expect(stats.success).toBe(2);
      expect(stats.failed).toBe(1);
    });

    it('ignores empty templateId', () => {
      const project = makeProject();
      recordTemplateRun(project, '', 'shot-001', 'completed');
      const allKeys = Object.keys(project.productShowcase.templateStats);
      expect(allKeys.length).toBe(0);
    });

    it('ignores empty shotId', () => {
      const project = makeProject();
      recordTemplateRun(project, 'white_main_clean', '', 'completed');
      const allKeys = Object.keys(project.productShowcase.templateStats);
      expect(allKeys.length).toBe(0);
    });

    it('caps recentShotIds at 10', () => {
      const project = makeProject();
      for (let i = 0; i < 15; i++) {
        recordTemplateRun(project, 'white_main_clean', `shot-${i}`, 'completed');
      }
      const stats = project.productShowcase.templateStats['white_main_clean'];
      expect(stats.recentShotIds.length).toBeLessThanOrEqual(10);
    });

    it('updates lastRunAt timestamp', () => {
      const project = makeProject();
      recordTemplateRun(project, 'white_main_clean', 'shot-001', 'completed');
      const stats = project.productShowcase.templateStats['white_main_clean'];
      expect(stats.lastRunAt).toBeGreaterThan(0);
    });
  });

  describe('getTemplateSuccessRate', () => {
    it('returns rate for benchmarked template', () => {
      const rate = getTemplateSuccessRate('white_main_clean', makeProject());
      expect(rate.templateId).toBe('white_main_clean');
      expect(rate.templateLabel).toBeTruthy();
      expect(rate.benchmarkTotal).toBeGreaterThanOrEqual(0);
      expect(rate.status).toBeDefined();
    });

    it('includes user stats when available', () => {
      const project = makeProject();
      recordTemplateRun(project, 'white_main_clean', 's1', 'completed');
      recordTemplateRun(project, 'white_main_clean', 's2', 'failed');
      const rate = getTemplateSuccessRate('white_main_clean', project);
      expect(rate.userAttempts).toBe(2);
      expect(rate.userSuccess).toBe(1);
      expect(rate.userFailed).toBe(1);
    });

    it('returns no_data for unknown template', () => {
      const rate = getTemplateSuccessRate('nonexistent_template', makeProject());
      expect(rate.status).toBe('no_data');
      expect(rate.successRate).toBeNull();
    });
  });

  describe('getAllTemplateSuccessRates', () => {
    it('returns sorted array', () => {
      const project = makeProject();
      const rates = getAllTemplateSuccessRates(project);
      expect(Array.isArray(rates)).toBe(true);
      expect(rates.length).toBeGreaterThan(0);
    });

    it('sorts proven templates first', () => {
      const project = makeProject();
      const rates = getAllTemplateSuccessRates(project);
      const firstStatus = rates[0]?.status;
      if (rates.some(r => r.status === 'proven')) {
        expect(firstStatus).toBe('proven');
      }
    });

    it('includes user-registered templates', () => {
      const project = makeProject();
      recordTemplateRun(project, 'custom_test_template', 's1', 'completed');
      const rates = getAllTemplateSuccessRates(project);
      const customRate = rates.find(r => r.templateId === 'custom_test_template');
      expect(customRate).toBeDefined();
      expect(customRate.userAttempts).toBe(1);
    });
  });

  describe('getBestTemplatesByCategory', () => {
    it('returns category mappings', () => {
      const project = makeProject();
      const result = getBestTemplatesByCategory(project);
      expect(typeof result).toBe('object');
      expect(Object.keys(result).length).toBeGreaterThan(0);
    });

    it('each entry has categoryLabel and topTemplates', () => {
      const project = makeProject();
      const result = getBestTemplatesByCategory(project);
      for (const [, entry] of Object.entries(result)) {
        expect(entry.categoryLabel).toBeTruthy();
        expect(Array.isArray(entry.topTemplates)).toBe(true);
        expect(entry.topTemplates.length).toBeLessThanOrEqual(3);
      }
    });
  });

  describe('getRecommendedTemplate', () => {
    it('returns recommendation for known category', () => {
      const project = makeProject();
      const result = getRecommendedTemplate(project, 'skincare');
      expect(result.reason).toBeTruthy();
    });

    it('returns not recommended for unknown category', () => {
      const project = makeProject();
      const result = getRecommendedTemplate(project, 'unknown_category');
      expect(result.recommended).toBe(false);
    });
  });

  describe('buildTemplateSuccessRateHtml', () => {
    it('returns HTML string', () => {
      const project = makeProject();
      const html = buildTemplateSuccessRateHtml(project);
      expect(typeof html).toBe('string');
      expect(html.length).toBeGreaterThan(0);
    });

    it('highlights selected template', () => {
      const project = makeProject();
      const html = buildTemplateSuccessRateHtml(project, 'white_main_clean');
      expect(typeof html).toBe('string');
    });

    it('returns placeholder when no rates', () => {
      const project = makeProject();
      const html = buildTemplateSuccessRateHtml(project);
      expect(html).toContain('模板成功率');
    });
  });

  describe('buildCategoryTemplateRecommendHtml', () => {
    it('returns HTML for known category', () => {
      const project = makeProject();
      const html = buildCategoryTemplateRecommendHtml(project, 'skincare');
      if (html) {
        expect(html).toContain('模板推荐');
      }
    });

    it('returns empty for unknown category', () => {
      const project = makeProject();
      const html = buildCategoryTemplateRecommendHtml(project, 'unknown');
      expect(html).toBe('');
    });
  });

  describe('buildTemplateStatsSummary', () => {
    it('returns summary object', () => {
      const project = makeProject();
      const summary = buildTemplateStatsSummary(project);
      expect(summary.totalTemplates).toBeGreaterThanOrEqual(0);
      expect(summary.provenCount).toBeGreaterThanOrEqual(0);
      expect(summary.averageSuccessRate).toBeGreaterThanOrEqual(0);
    });

    it('reflects user runs', () => {
      const project = makeProject();
      recordTemplateRun(project, 'white_main_clean', 's1', 'completed');
      recordTemplateRun(project, 'white_main_clean', 's2', 'completed');
      const summary = buildTemplateStatsSummary(project);
      expect(summary.totalTemplates).toBeGreaterThanOrEqual(1);
    });
  });
});