import { describe, it, expect } from 'vitest';
import {
  FULL_PIPELINE_STAGES,
  runFullProductionPipeline,
  clearPipelineState,
  hasSavedPipeline,
} from '../js/pipeline/ProductionPipeline.js';

describe('ProductionPipeline', () => {
  describe('FULL_PIPELINE_STAGES', () => {
    it('应该包含 8 个阶段', () => {
      expect(FULL_PIPELINE_STAGES).toHaveLength(8);
    });

    it('每个阶段应有 key/label/icon', () => {
      for (const stage of FULL_PIPELINE_STAGES) {
        expect(stage.key).toBeTruthy();
        expect(stage.label).toBeTruthy();
        expect(stage.icon).toBeTruthy();
      }
    });

    it('阶段顺序应为 Agent生成→质检→导入→预检→生图→合成→终检→导出', () => {
      const keys = FULL_PIPELINE_STAGES.map(s => s.key);
      expect(keys).toEqual([
        'agent_generate',
        'agent_quality',
        'project_import',
        'preflight',
        'batch_generate',
        'compose',
        'final_check',
        'export',
      ]);
    });
  });

  describe('runFullProductionPipeline 参数校验', () => {
    it('空 concept 应抛出错误', async () => {
      await expect(runFullProductionPipeline('')).rejects.toThrow('请输入故事概念');
      await expect(runFullProductionPipeline(null)).rejects.toThrow('请输入故事概念');
    });

    it('无 API Key 时应返回失败结果而非崩溃', async () => {
      clearPipelineState();
      const result = await runFullProductionPipeline('一个测试概念', { enforceQualityGate: false });
      expect(result.success).toBe(false);
      expect(result.error).toBeTruthy();
      expect(result.stages).toBeDefined();
      expect(result.stages.agent_generate.status).toBe('failed');
    }, 15000);
  });

  describe('hasSavedPipeline', () => {
    it('初始应为 false', () => {
      clearPipelineState();
      expect(hasSavedPipeline()).toBe(false);
    });
  });
});