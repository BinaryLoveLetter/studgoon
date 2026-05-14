// Video generation API module — re-exports from api.js for domain-specific imports.

export {
  submitVideoTask,
  getVideoTaskStatus,
  pollVideoTaskUntilDone,
  submitVideoAndPoll,
  getVideoConfig,
  saveVideoConfig,
  getVideoStatus,
} from '../api.js';
