import { describe, expect, it } from 'vitest';
import {
  PRODUCT_STRESS_TEST_SCENARIOS,
  runStressTestDryRun,
  buildStressTestReport,
  buildStressTestWorkbenchHtml,
  getStressTestPipelineSteps,
} from '../js/product/ProductStressTest.js';

describe('ProductStressTest', () => {
  describe('Scenario definitions', () => {
    it('has 8 stress test scenarios', () => {
      expect(PRODUCT_STRESS_TEST_SCENARIOS).toHaveLength(8);
    });

    it('each scenario has required fields', () => {
      for (const scenario of PRODUCT_STRESS_TEST_SCENARIOS) {
        expect(scenario.id).toBeTruthy();
        expect(scenario.name).toBeTruthy();
        expect(scenario.exampleId).toBeTruthy();
        expect(scenario.category).toBeTruthy();
      }
    });

    it('scenario IDs are unique', () => {
      const ids = PRODUCT_STRESS_TEST_SCENARIOS.map(s => s.id);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });

  describe('Pipeline steps', () => {
    it('has 7 pipeline steps', () => {
      const steps = getStressTestPipelineSteps();
      expect(steps).toHaveLength(7);
      expect(steps[0].key).toBe('fill_brief');
      expect(steps[1].key).toBe('apply_template');
      expect(steps[2].key).toBe('build_shot_plan');
      expect(steps[3].key).toBe('prompt_quality');
      expect(steps[4].key).toBe('safety_check');
      expect(steps[5].key).toBe('delivery_readiness');
      expect(steps[6].key).toBe('generate_report');
    });
  });

  describe('runStressTestDryRun', () => {
    it('returns a report for a valid scenario', () => {
      const report = runStressTestDryRun('stress_skincare');
      expect(report.scenarioId).toBe('stress_skincare');
      expect(report.scenarioName).toContain('护肤品');
      expect(typeof report.overallPassed).toBe('boolean');
      expect(typeof report.passedSteps).toBe('number');
      expect(typeof report.totalSteps).toBe('number');
      expect(Array.isArray(report.stepResults)).toBe(true);
      expect(typeof report.totalDurationMs).toBe('number');
    });

    it('falls back to first scenario for invalid id', () => {
      const report = runStressTestDryRun('nonexistent_id');
      expect(report.scenarioId).toBe('stress_skincare');
    });

    it('runs all 8 scenarios successfully', () => {
      for (const scenario of PRODUCT_STRESS_TEST_SCENARIOS) {
        const report = runStressTestDryRun(scenario.id);
        expect(report.scenarioId).toBe(scenario.id);
        expect(report.stepResults.length).toBeGreaterThan(0);
      }
    }, 30000);

    it('generates bottlenecks when steps fail', () => {
      const report = runStressTestDryRun('stress_skincare');
      if (!report.overallPassed) {
        expect(report.bottlenecks.length).toBeGreaterThan(0);
        expect(report.bottlenecks[0].step).toBeTruthy();
        expect(report.bottlenecks[0].suggestion).toBeTruthy();
      }
    });
  });

  describe('buildStressTestReport', () => {
    it('builds report with risk level low for all-pass', () => {
      const stepResults = [
        { key: 'fill_brief', passed: true, detail: 'ok', durationMs: 0 },
        { key: 'apply_template', passed: true, detail: 'ok', durationMs: 0 },
        { key: 'build_shot_plan', passed: true, detail: 'ok', durationMs: 0 },
        { key: 'prompt_quality', passed: true, detail: 'ok', durationMs: 0 },
        { key: 'safety_check', passed: true, detail: 'ok', durationMs: 0 },
        { key: 'delivery_readiness', passed: true, detail: 'ok', durationMs: 0 },
        { key: 'generate_report', passed: true, detail: 'ok', durationMs: 0 },
      ];
      const scenario = PRODUCT_STRESS_TEST_SCENARIOS[0];
      const report = buildStressTestReport(scenario, stepResults, Date.now());
      expect(report.riskLevel).toBe('low');
      expect(report.passedSteps).toBe(7);
    });

    it('sets risk level high when many steps fail', () => {
      const stepResults = [
        { key: 'fill_brief', passed: false, detail: 'fail', durationMs: 0 },
        { key: 'apply_template', passed: false, detail: 'fail', durationMs: 0 },
        { key: 'build_shot_plan', passed: false, detail: 'fail', durationMs: 0 },
        { key: 'prompt_quality', passed: false, detail: 'fail', durationMs: 0 },
        { key: 'safety_check', passed: false, detail: 'fail', durationMs: 0 },
        { key: 'delivery_readiness', passed: false, detail: 'fail', durationMs: 0 },
        { key: 'generate_report', passed: false, detail: 'fail', durationMs: 0 },
      ];
      const scenario = PRODUCT_STRESS_TEST_SCENARIOS[0];
      const report = buildStressTestReport(scenario, stepResults, Date.now());
      expect(report.riskLevel).toBe('high');
    });
  });

  describe('buildStressTestWorkbenchHtml', () => {
    it('returns workbench HTML with scenario buttons', () => {
      const html = buildStressTestWorkbenchHtml([]);
      expect(html).toContain('商品接单模拟压测工作台');
      expect(html).toContain('stress-test-dryrun-btn');
      expect(html).toContain('干运行测试');
    });

    it('displays reports when runs exist', () => {
      const report = runStressTestDryRun('stress_skincare');
      const html = buildStressTestWorkbenchHtml([report]);
      expect(html).toContain('stress_skincare');
      expect(html).toContain('压测汇总');
    });
  });
});