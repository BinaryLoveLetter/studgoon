import { PipelineContext } from '../PipelineContext.js';
import { getTaskQueue, batchGenerateFromStoryboard } from '../../automation.js';

export class ImageStage {
  name = 'images';
  description = '批量生成图片';

  async execute(context) {
    const count = batchGenerateFromStoryboard();
    const queue = getTaskQueue();
    return { generated: count, queueStatus: queue.getStatus() };
  }
}
