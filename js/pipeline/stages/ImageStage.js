import { PipelineContext } from '../PipelineContext.js';
import { getTaskQueue, batchGenerateFromStoryboard } from '../../automation.js';
import { getCurrentProject } from '../../state.js';

export class ImageStage {
  name = 'images';
  description = '批量生成图片';

  async execute(context) {
    const project = getCurrentProject();
    const storyboard = context?.storyboard || project?.storyboard || null;
    const count = batchGenerateFromStoryboard(storyboard);
    const queue = getTaskQueue();
    return { generated: count, queueStatus: queue.getStatus() };
  }
}
