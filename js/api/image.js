// Image generation API module — re-exports from api.js for domain-specific imports.
// New code: import { submitAndPoll } from './api/image.js';
// Existing code: import { submitAndPoll } from './api.js'; (still works)

export {
  submitTask,
  getTaskStatus,
  pollTaskUntilDone,
  submitAndPoll,
  downloadImage,
  scanModels,
  scanRunningHubModels,
  scanCustomProviderModels,
} from '../api.js';
