export { BaseAgent } from './BaseAgent.js';
export { DirectorAgent } from './DirectorAgent.js';
export { WriterAgent } from './WriterAgent.js';
export { StoryboardAgent } from './StoryboardAgent.js';

import { DirectorAgent } from './DirectorAgent.js';
import { WriterAgent } from './WriterAgent.js';
import { StoryboardAgent } from './StoryboardAgent.js';

const AGENTS = {
  director: () => new DirectorAgent(),
  writer: () => new WriterAgent(),
  storyboard: () => new StoryboardAgent(),
};

export function getAgent(name) {
  const factory = AGENTS[name];
  if (!factory) throw new Error(`Unknown agent: ${name}`);
  return factory();
}

export async function runFullAgentPipeline(concept, config = {}) {
  const director = getAgent('director');
  const writer = getAgent('writer');
  const storyboard = getAgent('storyboard');

  const beatSheet = await director.execute(concept, config);
  const script = await writer.execute(beatSheet, config);
  const panels = await storyboard.execute(script, beatSheet.characters || [], config);

  return {
    concept,
    beatSheet,
    script,
    panels,
    timestamp: Date.now(),
  };
}
