import { PipelineContext } from '../PipelineContext.js';
import { DirectorAgent } from '../../agents/DirectorAgent.js';

export class ConceptStage {
  name = 'concept';
  description = '优化故事概念';

  async execute(context) {
    const director = new DirectorAgent();
    const concept = context.input.concept || context.input;
    const config = context.input.config || {};
    return await director.execute(concept, config);
  }
}
