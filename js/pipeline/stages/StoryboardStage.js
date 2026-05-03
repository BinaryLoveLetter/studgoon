import { PipelineContext } from '../PipelineContext.js';
import { StoryboardAgent } from '../../agents/StoryboardAgent.js';
import { getCurrentProject, addStoryboard, addPanel } from '../../state.js';

export class StoryboardStage {
  name = 'storyboard';
  description = '拆分专业分镜';

  async execute(context) {
    const script = context.getStageResult('script');
    const beatSheet = context.getStageResult('concept');
    if (!script?.scenes) throw new Error('需要先完成剧本阶段');

    const storyboard = new StoryboardAgent();
    const result = await storyboard.execute(script, beatSheet?.characters || [], context.input.config || {});

    const proj = getCurrentProject();
    if (!proj) return result;

    let sb = proj.storyboards[0];
    if (!sb) {
      sb = addStoryboard({ name: '主分镜' });
    }

    for (const panelData of (result.panels || [])) {
      addPanel(sb.id, {
        sceneType: panelData.sceneType,
        visualDescription: panelData.visualDescription,
        cameraAngle: panelData.cameraParams?.position || '',
        cameraParams: panelData.cameraParams || {},
        characterIds: [],
        characterBindings: panelData.characterBindings || [],
        prompt: panelData.prompt || '',
        neg: panelData.neg || '',
        duration: panelData.timelineSegments?.reduce((s, seg) => s + (seg.endTime - 0), 0) || panelData.duration || 3,
        timelineSegments: panelData.timelineSegments || [],
        mustShow: panelData.mustShow || [],
        audioDesign: panelData.audioDesign || {},
        negativeConstraints: panelData.negativeConstraints || '',
        endingShot: panelData.endingShot || '',
        transition: '',
      });
    }

    return result;
  }
}
