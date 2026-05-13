import { describe, expect, it } from 'vitest';
import {
  ensureUsageStats,
  recordApiCall,
  getUsageSummary,
  buildUsageTrackerHtml,
} from '../js/product/ProductUsageTracker.js';
import { ensureProductShowcase } from '../js/product/ProductImageWorkflow.js';

function makeProject(overrides = {}) {
  return {
    id: 'proj-001',
    name: '测试项目',
    ...overrides,
  };
}

function initProject() {
  const project = makeProject();
  project.productShowcase = ensureProductShowcase(project);
  project.productShowcase.productName = '测试香水';
  return project;
}

describe('ProductUsageTracker', () => {
  describe('ensureUsageStats', () => {
    it('creates usage stats if missing', () => {
      const project = initProject();
      delete project.productShowcase.usageStats;
      const stats = ensureUsageStats(project);
      expect(stats.models).toBeDefined();
      expect(stats.totalCalls).toBe(0);
      expect(stats.totalImages).toBe(0);
      expect(stats.totalEstimatedCost).toBe(0);
    });

    it('returns existing stats', () => {
      const project = initProject();
      const existing = { models: { 'dall-e-3': { calls: 3 } } };
      project.productShowcase.usageStats = existing;
      const stats = ensureUsageStats(project);
      expect(stats).toBe(existing);
    });
  });

  describe('recordApiCall', () => {
    it('records a call with known model', () => {
      const project = initProject();
      recordApiCall(project, 'imge-2', 1);
      const summary = getUsageSummary(project);
      expect(summary.totalCalls).toBe(1);
      expect(summary.totalImages).toBe(1);
      expect(summary.totalEstimatedCost).toBeGreaterThan(0);
    });

    it('records batch call', () => {
      const project = initProject();
      recordApiCall(project, 'imge-2', 4);
      const summary = getUsageSummary(project);
      expect(summary.totalImages).toBe(4);
    });

    it('tracks multiple models separately', () => {
      const project = initProject();
      recordApiCall(project, 'imge-2', 2);
      recordApiCall(project, 'dall-e-3', 1);
      const summary = getUsageSummary(project);
      expect(summary.models.length).toBe(2);
      expect(summary.totalCalls).toBe(2);
    });

    it('accumulates calls for same model', () => {
      const project = initProject();
      recordApiCall(project, 'imge-2', 1);
      recordApiCall(project, 'imge-2', 1);
      recordApiCall(project, 'imge-2', 1);
      const summary = getUsageSummary(project);
      expect(summary.totalCalls).toBe(3);
      expect(summary.totalImages).toBe(3);
      const model = summary.models.find(m => m.modelKey === 'imge-2');
      expect(model.calls).toBe(3);
    });

    it('handles unknown model with default pricing', () => {
      const project = initProject();
      recordApiCall(project, 'unknown-model', 1);
      const summary = getUsageSummary(project);
      expect(summary.totalCalls).toBe(1);
      const model = summary.models.find(m => m.modelKey === 'unknown-model');
      expect(model.label).toBe('未知模型');
    });

    it('cost increases with batch size', () => {
      const p1 = initProject();
      recordApiCall(p1, 'imge-2', 1);
      const cost1 = getUsageSummary(p1).totalEstimatedCost;

      const p2 = initProject();
      recordApiCall(p2, 'imge-2', 4);
      const cost2 = getUsageSummary(p2).totalEstimatedCost;

      expect(cost2).toBeGreaterThan(cost1);
    });
  });

  describe('getUsageSummary', () => {
    it('returns empty models array when no calls', () => {
      const project = initProject();
      const summary = getUsageSummary(project);
      expect(summary.models).toEqual([]);
      expect(summary.totalCalls).toBe(0);
      expect(summary.totalEstimatedCost).toBe(0);
    });

    it('returns cheapest per image', () => {
      const project = initProject();
      recordApiCall(project, 'imge-2', 5);
      const summary = getUsageSummary(project);
      expect(summary.cheapestPerImage).toBeDefined();
      expect(parseFloat(summary.cheapestPerImage)).toBeGreaterThan(0);
    });

    it('sorts models by cost descending', () => {
      const project = initProject();
      recordApiCall(project, 'imge-2', 1);
      recordApiCall(project, 'dall-e-3', 5);
      const summary = getUsageSummary(project);
      expect(summary.models[0].estimatedCost).toBeGreaterThanOrEqual(summary.models[1].estimatedCost);
    });
  });

  describe('buildUsageTrackerHtml', () => {
    it('returns empty state when no calls', () => {
      const project = initProject();
      const html = buildUsageTrackerHtml(project);
      expect(html).toContain('暂无 API 消耗记录');
    });

    it('returns HTML with stats when calls exist', () => {
      const project = initProject();
      recordApiCall(project, 'imge-2', 2);
      const html = buildUsageTrackerHtml(project);
      expect(html).toContain('消耗统计');
      expect(html).toContain('GPT Image 2');
    });

    it('includes cost display', () => {
      const project = initProject();
      recordApiCall(project, 'dall-e-3', 1);
      const html = buildUsageTrackerHtml(project);
      expect(html).toContain('¥');
    });
  });
});