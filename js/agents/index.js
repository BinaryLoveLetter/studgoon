import { DirectorAgent } from './DirectorAgent.js';
import { WriterAgent } from './WriterAgent.js';
import { StoryboardAgent } from './StoryboardAgent.js';

export { DirectorAgent, WriterAgent, StoryboardAgent };

export async function runShortDramaPipeline(concept, config = {}, onProgress = null) {
  const director = new DirectorAgent(config.directorOptions);
  const writer = new WriterAgent(config.writerOptions);
  const storyboard = new StoryboardAgent(config.storyboardOptions);

  const progress = (stage, data) => {
    director.emit('progress', { stage, ...data });
    if (onProgress) onProgress(stage, data);
  };

  progress('director:start', { concept });
  const beatSheet = await director.execute(concept, config);
  progress('director:done', { beatSheet });

  progress('writer:start', { beatCount: beatSheet.beats?.length || 0 });
  const script = await writer.execute(beatSheet, config);
  progress('writer:done', { episodeCount: script?.episodes?.length || 0 });

  progress('storyboard:start', { episodeCount: script?.episodes?.length || 0 });
  const storyboardOutput = await storyboard.execute(script, beatSheet.characters || [], config);
  progress('storyboard:done', { panelCount: storyboardOutput?.panels?.length || 0 });

  progress('pipeline:complete', {
    beatCount: beatSheet.beats?.length || 0,
    episodeCount: script?.episodes?.length || 0,
    panelCount: storyboardOutput?.panels?.length || 0,
  });

  return {
    concept,
    beatSheet,
    script,
    storyboard: storyboardOutput,
    summary: {
      episodes: beatSheet.episodes || script?.episodes?.length || 0,
      characters: (beatSheet.characters || []).length,
      panels: storyboardOutput?.panels?.length || 0,
      style: beatSheet.style || null,
    },
  };
}