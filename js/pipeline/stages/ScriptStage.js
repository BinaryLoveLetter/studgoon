import { PipelineContext } from '../PipelineContext.js';
import { WriterAgent } from '../../agents/WriterAgent.js';

export class ScriptStage {
  name = 'script';
  description = '生成剧本';

  async execute(context) {
    const beatSheet = context.getStageResult('concept');
    if (!beatSheet) throw new Error('需要先完成概念阶段');

    const writer = new WriterAgent();
    return await writer.execute(beatSheet, context.input.config || {});
  }
}
