import { RateLimiter, withRetry } from './utils.js';
import { getAllProviders, getProviderInfo, detectProviderFromUrl } from './providers/image.js';
import { getAllVideoProviders, getVideoProviderInfo, detectVideoProviderFromUrl } from './providers/video.js';
import { getAllTTSProviders, getTTSProviderInfo, detectTTSProviderFromUrl } from './providers/tts.js';
import { encryptConfigSync, decryptConfigSync } from './utils/crypto.js';
import { getBackendBaseUrl, getBackendJsonHeaders, hasBackendProxy, pickProxyConfig } from './backendClient.js';

export { getAllProviders, getProviderInfo, detectProviderFromUrl };
export { getAllVideoProviders, getVideoProviderInfo, detectVideoProviderFromUrl };
export { getAllTTSProviders, getTTSProviderInfo, detectTTSProviderFromUrl };

const API_CONFIG_KEY = 'studgoon_api_config';
const REQUEST_TIMEOUT = 30000;
const POLL_INTERVAL = 3000;
const POLL_MAX_ATTEMPTS = 120;
const MOCK_DELAY = 1500;

const _apiLimiter = new RateLimiter({ maxConcurrent: 5, minInterval: 200 });

const RETRY_CONFIG = {
  retries: 2,
  delay: 1500,
  backoff: 2,
  shouldRetry: (err) => {
    const msg = err.message || '';
    if (msg.includes('401') || msg.includes('API Key 无效')) return false;
    if (msg.includes('超时')) return true;
    if (msg.includes('429') || msg.includes('频繁')) return true;
    if (msg.includes('网络')) return true;
    return false;
  },
};

const MOCK_IMAGES = [
  'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#1a1a2e"/><rect x="50" y="80" width="412" height="352" rx="16" fill="#16213e"/><circle cx="256" cy="220" r="60" fill="#7c5cff" opacity="0.6"/><rect x="100" y="310" width="312" height="8" rx="4" fill="#262b38"/><rect x="140" y="335" width="232" height="6" rx="3" fill="#1d222d"/><text x="256" y="420" text-anchor="middle" fill="#4a5568" font-size="14" font-family="sans-serif">Mock Image 1</text></svg>`),
  'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#0f0f1a"/><rect x="40" y="60" width="432" height="392" rx="12" fill="#1a1a2e"/><polygon points="256,140 340,300 172,300" fill="#7c5cff" opacity="0.5"/><rect x="80" y="330" width="352" height="8" rx="4" fill="#262b38"/><text x="256" y="420" text-anchor="middle" fill="#4a5568" font-size="14" font-family="sans-serif">Mock Image 2</text></svg>`),
  'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#121225"/><rect x="60" y="90" width="392" height="332" rx="20" fill="#1d1d35"/><circle cx="180" cy="230" r="40" fill="#ec4899" opacity="0.4"/><circle cx="332" cy="230" r="40" fill="#7c5cff" opacity="0.4"/><rect x="120" y="310" width="272" height="6" rx="3" fill="#262b38"/><text x="256" y="400" text-anchor="middle" fill="#4a5568" font-size="14" font-family="sans-serif">Mock Image 3</text></svg>`),
];

const PROVIDERS = {
  siliconflow: {
    id: 'siliconflow',
    name: '硅基流动 SiliconFlow',
    icon: '🔥',
    description: '国内可直连！支持 FLUX.2-pro / FLUX.1-dev / FLUX.1-schnell 等顶级模型',
    baseUrl: 'https://api.siliconflow.cn',
    detectUrl: (url) => /siliconflow/i.test(url),
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: 'sk-...（硅基流动 API Key）',
    capabilities: ['text-to-image', 'image-to-image'],
    recommended: true,
    recommendedReason: '国内直连 · FLUX.2 Pro · 新用户送额度',
    apiEndpoints: {
      images: '/v1/images/generations',
      models: '/v1/models',
    },
    defaultModel: 'black-forest-labs/FLUX.1-schnell',
    models: [
      { id: 'black-forest-labs/FLUX.2-pro', name: 'FLUX.2 Pro', desc: '2025最强写实，Elo 1265' },
      { id: 'black-forest-labs/FLUX.1-dev', name: 'FLUX.1 Dev', desc: '开源旗舰，Elo 1245' },
      { id: 'black-forest-labs/FLUX.1-schnell', name: 'FLUX.1 Schnell', desc: '极速版，2秒出图' },
      { id: 'stabilityai/stable-diffusion-3-5-large', name: 'SD 3.5 Large', desc: 'Stability AI 旗舰' },
      { id: 'ByteDance/Seedream-3', name: 'Seedream 3', desc: '字节跳动美学模型' },
    ],
  },
  fal: {
    id: 'fal',
    name: 'fal.ai',
    icon: '⚡',
    description: 'FLUX 系列官方 API 平台，支持 FLUX Pro/Ultra/Schnell 全系列',
    baseUrl: 'https://queue.fal.run',
    detectUrl: (url) => /fal\.ai/i.test(url),
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: 'fal-...（fal.ai API Key）',
    capabilities: ['text-to-image', 'image-to-image'],
    recommended: true,
    recommendedReason: 'FLUX官方 · 最高画质 · $0.04/MP',
    apiEndpoints: {
      submit: '/fal-ai/flux-pro/v1.1',
      status: '/fal-ai/flux-pro/v1.1/status',
      result: '/fal-ai/flux-pro/v1.1/result',
    },
    defaultModel: 'fal-ai/flux-pro/v1.1',
    models: [
      { id: 'fal-ai/flux-pro/v1.1', name: 'FLUX 1.1 Pro', desc: 'Elo 1265，6x速度提升' },
      { id: 'fal-ai/flux-pro', name: 'FLUX 1.0 Pro', desc: '原始旗舰版' },
      { id: 'fal-ai/flux/schnell', name: 'FLUX Schnell', desc: '极速版，1-2秒' },
      { id: 'fal-ai/flux/dev', name: 'FLUX Dev', desc: '开源开发版' },
    ],
  },
  runninghub: {
    id: 'runninghub',
    name: 'RunningHub',
    icon: '🚀',
    description: '云端 ComfyUI 工作流平台，支持图像/视频/音频生成',
    baseUrl: 'https://www.runninghub.ai',
    detectUrl: (url) => /runninghub\.(cn|ai)/i.test(url),
    authType: 'apiKey',
    authLabel: 'API Key',
    authPlaceholder: '输入 RunningHub API Key',
    capabilities: ['text-to-image', 'image-to-image', 'text-to-video', 'image-to-video', 'audio'],
    apiEndpoints: {
      getApiDemo: '/api/webapp/apiCallDemo',
      runAiApp: '/task/openapi/ai-app/run',
      runQuickAiApp: '/task/openapi/quick-ai-app/run',
      runComfyui: '/task/openapi/comfyui/run',
      getPublicModels: '/api/webapp/publicModel',
      getTaskOutput: '/task/openapi/output',
      getTaskStatus: '/task/openapi/status',
      cancelTask: '/task/openapi/cancel',
      uploadFile: '/task/openapi/upload',
      getAccountInfo: '/api/webapp/accountInfo',
    },
  },
  openai: {
    id: 'openai',
    name: 'OpenAI 兼容',
    icon: '🤖',
    description: 'OpenAI API 兼容接口（DALL-E / GPT-Image 等）',
    baseUrl: 'https://api.openai.com',
    detectUrl: (url) => /openai\.com/i.test(url),
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: 'sk-...',
    capabilities: ['text-to-image', 'image-to-image'],
    apiEndpoints: {
      models: '/v1/models',
      images: '/v1/images/generations',
      imagesEdit: '/v1/images/edits',
    },
  },
  stability: {
    id: 'stability',
    name: 'Stability AI',
    icon: '🎨',
    description: 'Stable Diffusion 官方 API',
    baseUrl: 'https://api.stability.ai',
    detectUrl: (url) => /stability\.ai/i.test(url),
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: 'sk-...',
    capabilities: ['text-to-image', 'image-to-image', 'upscale'],
    apiEndpoints: {
      models: '/v1/engines/list',
      textToImage: '/v1/generation/{engine}/text-to-image',
      imageToImage: '/v1/generation/{engine}/image-to-image',
    },
  },
  replicate: {
    id: 'replicate',
    name: 'Replicate',
    icon: '🔄',
    description: 'Replicate 云端模型推理平台',
    baseUrl: 'https://api.replicate.com',
    detectUrl: (url) => /replicate\.com/i.test(url),
    authType: 'token',
    authLabel: 'API Token',
    authPlaceholder: 'r8_...',
    capabilities: ['text-to-image', 'image-to-image', 'text-to-video'],
    apiEndpoints: {
      models: '/v1/models',
      predictions: '/v1/predictions',
      prediction: '/v1/predictions/{id}',
    },
  },
  comfyui_local: {
    id: 'comfyui_local',
    name: 'ComfyUI 本地',
    icon: '🖥️',
    description: '本地 ComfyUI 实例（需开启 --listen）',
    baseUrl: 'http://127.0.0.1:8188',
    detectUrl: (url) => /localhost|127\.0\.0\.1/i.test(url) && /8188|8189/.test(url),
    authType: 'none',
    authLabel: '',
    authPlaceholder: '无需 API Key',
    capabilities: ['text-to-image', 'image-to-image', 'text-to-video'],
    apiEndpoints: {
      prompt: '/prompt',
      history: '/history',
      uploadImage: '/upload/image',
      objectInfo: '/object_info',
    },
  },
  generic: {
    id: 'generic',
    name: '自定义 API',
    icon: '🔗',
    description: '通用 API 接口，支持自定义请求格式',
    baseUrl: '',
    detectUrl: () => false,
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: '输入 API Key',
    capabilities: ['text-to-image'],
    apiEndpoints: {},
  },
};

const VIDEO_PROVIDERS = {
  runway: {
    id: 'runway',
    name: 'Runway',
    icon: '🎬',
    description: 'Runway Gen-4/4.5 视频生成，支持文生视频和图生视频',
    baseUrl: 'https://api.dev.runwayml.com',
    detectUrl: (url) => /runwayml\.com/i.test(url),
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: '输入 Runway API Key',
    capabilities: ['text-to-video', 'image-to-video'],
    apiEndpoints: {
      textToVideo: '/v1/text_to_video',
      imageToVideo: '/v1/image_to_video',
      getTask: '/v1/tasks/{id}',
    },
    defaultModel: 'gen4_turbo',
    models: ['gen4.5', 'gen4_turbo', 'gen3a_turbo', 'veo3.1', 'veo3.1_fast', 'veo3'],
  },
  kling: {
    id: 'kling',
    name: '可灵 Kling AI',
    icon: '🎥',
    description: '快手可灵 AI，支持文生视频/图生视频/口型同步，中文场景优化',
    baseUrl: 'https://api.klingai.com',
    detectUrl: (url) => /klingai\.(com|cn)/i.test(url),
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: '输入 Kling API Key',
    capabilities: ['text-to-video', 'image-to-video', 'lip-sync', 'voice-bind'],
    apiEndpoints: {
      textToVideo: '/v1/videos/text2video',
      imageToVideo: '/v1/videos/image2video',
      lipSync: '/v1/videos/lip-sync',
      getTask: '/v1/videos/{id}',
      listTasks: '/v1/videos',
      createElement: '/v1/elements',
    },
    defaultModel: 'kling-v3',
    models: ['kling-v3', 'kling-v3-omni', 'kling-v2-1-master', 'kling-v2-6', 'kling-v2-1', 'kling-v1-6'],
  },
  pika: {
    id: 'pika',
    name: 'Pika (实验性)',
    icon: '⚡',
    description: 'Pika 视频生成（实验性，API 可能不稳定）',
    baseUrl: 'https://api.pikapikapika.io',
    detectUrl: (url) => /pikapika/i.test(url),
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: '输入 Pika API Key',
    capabilities: ['text-to-video', 'image-to-video', 'video-effects'],
    apiEndpoints: {
      generate: '/web/generate',
      lipSync: '/web/lipSync',
      extend: '/web/extend',
      upscale: '/web/upscale',
      getJob: '/web/jobs/{id}',
    },
    defaultModel: '2.2',
    models: ['2.2', '2.1', '2.0', '1.5', 'Turbo', 'Pro'],
  },
  seedance: {
    id: 'seedance',
    name: '豆包 Seedance',
    icon: '🌱',
    description: '字节跳动 Seedance 视频生成，支持多镜头叙事和口型同步',
    baseUrl: 'https://api.seedance.ai',
    detectUrl: (url) => /seedance/i.test(url),
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: '输入 Seedance API Key',
    capabilities: ['text-to-video', 'image-to-video', 'lip-sync', 'multi-shot'],
    apiEndpoints: {
      textToVideo: '/v1/video/generate',
      imageToVideo: '/v1/video/generate',
      getTask: '/v1/video/task/{id}',
    },
    defaultModel: 'seedance-2.0',
    models: ['seedance-2.0', 'seedance-2.0-fast', 'seedance-1.5-pro'],
  },
  hailuo: {
    id: 'hailuo',
    name: '海螺 AI Hailuo',
    icon: '🐚',
    description: 'MiniMax 海螺 AI 视频生成，性价比高，支持文生/图生视频',
    baseUrl: 'https://api.hailuo.ai',
    detectUrl: (url) => /hailuo\.(ai|com)/i.test(url),
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: '输入 Hailuo API Key',
    capabilities: ['text-to-video', 'image-to-video'],
    apiEndpoints: {
      textToVideo: '/v1/video/generate',
      imageToVideo: '/v1/video/generate',
      getTask: '/v1/video/task/{id}',
    },
    defaultModel: 'hailuo-2.3',
    models: ['hailuo-2.3', 'hailuo-2.3-fast', 'hailuo-2.1'],
  },
  vidu: {
    id: 'vidu',
    name: 'Vidu',
    icon: '🎯',
    description: 'Vidu 视频生成，支持首尾帧控制和 4K 输出',
    baseUrl: 'https://api.vidu.ai',
    detectUrl: (url) => /vidu\.(ai|com)/i.test(url),
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: '输入 Vidu API Key',
    capabilities: ['text-to-video', 'image-to-video', 'start-end-frame'],
    apiEndpoints: {
      create: '/v1/video/create',
      getTask: '/v1/video/task/{id}',
    },
    defaultModel: 'vidu-q3-pro',
    models: ['vidu-q3-pro', 'vidu-q3-turbo'],
  },
  replicate_video: {
    id: 'replicate_video',
    name: 'Replicate 视频',
    icon: '🔄',
    description: 'Replicate 云端视频模型推理（Wan/Kling/AnimateDiff 等）',
    baseUrl: 'https://api.replicate.com',
    detectUrl: (url) => /replicate\.com/i.test(url),
    authType: 'token',
    authLabel: 'API Token',
    authPlaceholder: 'r8_...',
    capabilities: ['text-to-video', 'image-to-video'],
    apiEndpoints: {
      predictions: '/v1/predictions',
      prediction: '/v1/predictions/{id}',
    },
    defaultModel: 'wan-ai/wan2.1-t2v-14b',
  },
  fal_video: {
    id: 'fal_video',
    name: 'fal.ai 视频',
    icon: '⚡',
    description: 'fal.ai 云端视频生成（Kling/Pika/Wan 等模型）',
    baseUrl: 'https://queue.fal.run',
    detectUrl: (url) => /fal\.ai|fal\.run/i.test(url),
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: '输入 fal.ai API Key',
    capabilities: ['text-to-video', 'image-to-video'],
    apiEndpoints: {
      submit: '/{model_id}',
      status: '/{model_id}/requests/{id}/status',
      result: '/{model_id}/requests/{id}',
    },
    defaultModel: 'fal-ai/kling-video/v1/standard/text-to-video',
  },
  runninghub_video: {
    id: 'runninghub_video',
    name: 'RunningHub 视频',
    icon: '🚀',
    description: 'RunningHub 云端 ComfyUI 视频工作流',
    baseUrl: 'https://www.runninghub.ai',
    detectUrl: (url) => /runninghub\.(cn|ai)/i.test(url),
    authType: 'apiKey',
    authLabel: 'API Key',
    authPlaceholder: '输入 RunningHub API Key',
    capabilities: ['text-to-video', 'image-to-video'],
    apiEndpoints: {
      runAiApp: '/task/openapi/ai-app/run',
      runComfyui: '/task/openapi/comfyui/run',
      getTaskOutput: '/task/openapi/output',
      getTaskStatus: '/task/openapi/status',
    },
  },
};

const TTS_PROVIDERS = {
  elevenlabs: {
    id: 'elevenlabs',
    name: 'ElevenLabs',
    icon: '🎙️',
    description: '顶级 AI 语音合成，1200+ 音色，5 秒声音克隆，70+ 语言',
    baseUrl: 'https://api.elevenlabs.io',
    detectUrl: (url) => /elevenlabs\.(io|com)/i.test(url),
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: '输入 ElevenLabs API Key',
    capabilities: ['text-to-speech', 'voice-clone', 'multi-language'],
    apiEndpoints: {
      voices: '/v1/voices',
      textToSpeech: '/v1/text-to-speech/{voice_id}',
      models: '/v1/models',
      voiceSettings: '/v1/voices/settings/default',
    },
    defaultVoice: '21m00Tcm4TlvDq8ikWAM',
    defaultModel: 'eleven_multilingual_v2',
  },
  fish_audio: {
    id: 'fish_audio',
    name: 'Fish Audio',
    icon: '🐟',
    description: '国产开源 TTS，30 秒声音克隆，13 种语言，支持二次元音色',
    baseUrl: 'https://api.fish.audio',
    detectUrl: (url) => /fish\.audio/i.test(url),
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: '输入 Fish Audio API Key',
    capabilities: ['text-to-speech', 'voice-clone', 'multi-language'],
    apiEndpoints: {
      tts: '/v1/tts',
      voices: '/v1/voice',
      models: '/v1/model',
    },
    defaultModel: 'fish-speech-1.5',
  },
  xfyun: {
    id: 'xfyun',
    name: '讯飞语音',
    icon: '🔊',
    description: '科大讯飞 TTS，中文识别领先，40+ 方言，情绪细腻',
    baseUrl: 'https://tts-api.xfyun.cn',
    detectUrl: (url) => /xfyun\.(cn|com)/i.test(url),
    authType: 'custom',
    authLabel: 'API Key (APPID:APIKey:APISecret)',
    authPlaceholder: 'APPID:APIKey:APISecret',
    capabilities: ['text-to-speech', 'chinese-dialects'],
    apiEndpoints: {
      tts: '/v2/tts',
    },
    defaultVoice: 'xiaoyan',
  },
  azure: {
    id: 'azure',
    name: 'Azure AI Speech',
    icon: '☁️',
    description: '微软 Azure 语音服务，400+ 音色，SSML 情感控制，全球节点',
    baseUrl: 'https://{region}.api.cognitive.microsoft.com',
    detectUrl: (url) => /cognitive\.microsoft/i.test(url),
    authType: 'bearer',
    authLabel: 'Subscription Key',
    authPlaceholder: '输入 Azure Speech Key',
    capabilities: ['text-to-speech', 'ssml', 'multi-language'],
    apiEndpoints: {
      tts: '/cognitiveservices/v1',
      voices: '/cognitiveservices/voices/list',
    },
    defaultVoice: 'zh-CN-XiaoxiaoNeural',
  },
  volcengine: {
    id: 'volcengine',
    name: '火山引擎',
    icon: '🌋',
    description: '字节跳动火山引擎 TTS，中文韵律自然，支持音色定制',
    baseUrl: 'https://openspeech.bytedance.com',
    detectUrl: (url) => /bytedance|volcengine/i.test(url),
    authType: 'bearer',
    authLabel: 'Access Token',
    authPlaceholder: '输入火山引擎 Access Token',
    capabilities: ['text-to-speech', 'voice-clone', 'chinese-optimized'],
    apiEndpoints: {
      tts: '/api/v1/tts',
    },
    defaultVoice: 'zh_female_cancan',
  },
  cosyvoice: {
    id: 'cosyvoice',
    name: 'CosyVoice',
    icon: '🎧',
    description: '阿里开源 TTS，中文韵律自然，零样本克隆，支持开源训练',
    baseUrl: 'http://127.0.0.1:50000',
    detectUrl: (url) => /cosyvoice|50000/i.test(url),
    authType: 'none',
    authLabel: '',
    authPlaceholder: '本地部署无需 API Key',
    capabilities: ['text-to-speech', 'voice-clone', 'open-source'],
    apiEndpoints: {
      tts: '/api/tts',
      voices: '/api/voices',
    },
    defaultVoice: 'default',
  },
  browser: {
    id: 'browser',
    name: '浏览器内置 (免费)',
    icon: '💻',
    description: '使用浏览器 Web Speech API，免费但音色有限',
    baseUrl: '',
    detectUrl: () => false,
    authType: 'none',
    authLabel: '',
    authPlaceholder: '无需 API Key（浏览器内置）',
    capabilities: ['text-to-speech'],
    apiEndpoints: {},
    defaultVoice: '',
  },
};

function detectProvider(url) {
  if (!url) return null;
  for (const key of Object.keys(PROVIDERS)) {
    if (key === 'generic') continue;
    if (PROVIDERS[key].detectUrl(url)) return PROVIDERS[key];
  }
  return PROVIDERS.generic;
}

function getEnvConfig() {
  return {
    provider: import.meta.env.VITE_API_PROVIDER || '',
    customApiUrl: import.meta.env.VITE_CUSTOM_API_URL || '',
    customApiKey: import.meta.env.VITE_CUSTOM_API_KEY || '',
    corsProxy: import.meta.env.VITE_CORS_PROXY || '',
    apiMode: import.meta.env.VITE_API_MODE || 'mock',
    backendUrl: import.meta.env.VITE_BACKEND_URL || '',
  };
}

export function getApiConfig() {
  const envConfig = getEnvConfig();
  const raw = localStorage.getItem(API_CONFIG_KEY);
  let localConfig = {};
  if (raw) {
    try { localConfig = decryptConfigSync(JSON.parse(raw)); } catch (e) { /* ignore */ }
  }
  const provider = localConfig.provider || envConfig.provider || 'runninghub';
  const detectedProvider = provider === 'custom' ? detectProvider(localConfig.customApiUrl || envConfig.customApiUrl) : PROVIDERS[provider];
  return {
    provider,
    detectedProviderId: detectedProvider?.id || provider,
    runninghubApiKey: localConfig.runninghubApiKey || '',
    customApiUrl: localConfig.customApiUrl || envConfig.customApiUrl,
    customApiKey: localConfig.customApiKey || envConfig.customApiKey,
    corsProxy: localConfig.corsProxy || envConfig.corsProxy,
    apiMode: localConfig.apiMode || envConfig.apiMode,
    scannedModels: localConfig.scannedModels || [],
    lastScanTime: localConfig.lastScanTime || null,
    imageModel: localConfig.imageModel || '',
  };
}

function getStoredApiConfig() {
  const raw = localStorage.getItem(API_CONFIG_KEY);
  if (!raw) return {};
  try {
    return decryptConfigSync(JSON.parse(raw)) || {};
  } catch (e) {
    return {};
  }
}

export function saveApiConfig(config) {
  const stored = getStoredApiConfig();
  const current = {
    ...getApiConfig(),
    runninghubApiKey: stored.runninghubApiKey || '',
    customApiKey: stored.customApiKey || '',
  };
  const merged = {
    ...current,
    ...config,
    apiMode: config.apiMode || current.apiMode,
    scannedModels: config.scannedModels || current.scannedModels || [],
    lastScanTime: config.lastScanTime || current.lastScanTime || null,
  };
  if (hasBackendProxy()) {
    if (Object.prototype.hasOwnProperty.call(config, 'runninghubApiKey') && !config.runninghubApiKey) {
      merged.runninghubApiKey = '';
    }
    if (Object.prototype.hasOwnProperty.call(config, 'customApiKey') && !config.customApiKey) {
      merged.customApiKey = '';
    }
  }
  localStorage.setItem(API_CONFIG_KEY, JSON.stringify(encryptConfigSync(merged)));
}

export function getClientCredentialStorageStatus() {
  const stored = getStoredApiConfig();
  const envConfig = getEnvConfig();
  const backendProxy = hasBackendProxy();
  const fields = [];
  if (stored.runninghubApiKey) fields.push('runninghubApiKey');
  if (stored.customApiKey) fields.push('customApiKey');
  const hasClientStoredKey = fields.length > 0;
  const hasBuildTimeClientKey = !!envConfig.customApiKey;
  let status = 'not_configured';
  let level = 'neutral';
  let message = '未检测到浏览器端保存的生图密钥。';

  if (hasClientStoredKey) {
    status = 'client_stored';
    level = 'warn';
    message = '浏览器端已保存供应商密钥；该值只做本地混淆，生产接单建议迁移到后端环境变量。';
  } else if (hasBuildTimeClientKey) {
    status = 'build_time_client_key';
    level = 'warn';
    message = '检测到前端构建环境注入了供应商密钥；生产环境不建议把密钥打进浏览器包。';
  } else if (backendProxy) {
    status = 'server_managed';
    level = 'safe';
    message = '当前由后端代理读取供应商密钥，浏览器端无需保存 API Key。';
  }

  return {
    backendProxy,
    hasClientStoredKey,
    hasBuildTimeClientKey,
    fields,
    status,
    level,
    message,
  };
}

export function isMockMode() {
  return getApiConfig().apiMode === 'mock';
}

export function getApiStatus() {
  const config = getApiConfig();
  const isRunningHub = config.provider === 'runninghub' || config.provider === '';
  const backendProxy = hasBackendProxy();
  const hasKey = backendProxy || (isRunningHub ? !!config.runninghubApiKey : !!config.customApiKey);
  const hasUrl = isRunningHub ? true : !!config.customApiUrl;
  return {
    mode: config.apiMode || 'mock',
    provider: config.provider || 'runninghub',
    providerName: PROVIDERS[config.detectedProviderId]?.name || config.provider,
    providerIcon: PROVIDERS[config.detectedProviderId]?.icon || '🔗',
    hasApiKey: hasKey,
    hasApiUrl: hasUrl,
    isReady: config.apiMode === 'mock' || (hasKey && hasUrl),
    backendProxy,
    scannedModels: config.scannedModels || [],
    lastScanTime: config.lastScanTime,
  };
}

async function handleHttpError(resp, providerName, statusMessages = {}) {
  const text = await resp.text().catch(() => '');
  const customMsg = statusMessages[resp.status];
  if (customMsg) throw new Error(customMsg);
  throw new Error(`${providerName}请求失败 (${resp.status}): ${text.slice(0, 200)}`);
}

async function fetchWithTimeout(url, options = {}, timeout = REQUEST_TIMEOUT) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('网络不可用，请检查网络连接');
  }
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    return response;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('请求超时，请检查网络连接');
    throw err;
  } finally {
    clearTimeout(id);
  }
}

async function rateLimitedFetch(url, options = {}, timeout = REQUEST_TIMEOUT) {
  await _apiLimiter.acquire();
  try {
    return await withRetry(
      () => fetchWithTimeout(url, options, timeout),
      RETRY_CONFIG,
    );
  } finally {
    _apiLimiter.release();
  }
}

function buildUrl(base, path, corsProxy) {
  const url = corsProxy ? `${corsProxy}${base}` : base;
  return `${url}${path}`;
}

function buildHeaders(config, provider) {
  const headers = { 'Content-Type': 'application/json' };
  const key = config.provider === 'runninghub' || !config.provider
    ? config.runninghubApiKey
    : config.customApiKey;
  if (!key) return headers;
  if (provider.authType === 'apiKey') {
    headers['Authorization'] = `Bearer ${key}`;
  } else if (provider.authType === 'bearer') {
    headers['Authorization'] = `Bearer ${key}`;
  } else if (provider.authType === 'token') {
    headers['Authorization'] = `Token ${key}`;
  }
  return headers;
}

export async function scanRunningHubModels() {
  const config = getApiConfig();
  if (!config.runninghubApiKey) {
    throw new Error('请先输入 RunningHub API Key');
  }
  const provider = PROVIDERS.runninghub;
  const headers = buildHeaders(config, provider);
  const baseUrl = config.corsProxy
    ? `${config.corsProxy}${provider.baseUrl}`
    : provider.baseUrl;

  const models = [];
  const errors = [];

  try {
    const accountUrl = buildUrl(provider.baseUrl, provider.apiEndpoints.getAccountInfo, config.corsProxy);
    const accountResp = await fetchWithTimeout(accountUrl, { method: 'GET', headers }, 10000);
    if (!accountResp.ok) {
      errors.push(`账户信息获取失败 (${accountResp.status})`);
    }
  } catch (e) {
    errors.push(`账户信息获取失败: ${e.message}`);
  }

  const imageCategories = [
    { code: 'text-to-image', name: '文生图', type: 'image' },
    { code: 'image-to-image', name: '图生图', type: 'image' },
  ];
  const videoCategories = [
    { code: 'text-to-video', name: '文生视频', type: 'video' },
    { code: 'image-to-video', name: '图生视频', type: 'video' },
  ];
  const audioCategories = [
    { code: 'text-to-audio', name: '文生音频', type: 'audio' },
  ];

  const allCategories = [...imageCategories, ...videoCategories, ...audioCategories];

  for (const cat of allCategories) {
    try {
      const url = buildUrl(provider.baseUrl, `/api/webapp/publicModel?category=${cat.code}&page=1&size=50`, config.corsProxy);
      const resp = await fetchWithTimeout(url, { method: 'GET', headers }, 15000);
      if (resp.ok) {
        const data = await resp.json();
        const items = data?.data?.records || data?.data?.list || data?.data || [];
        for (const item of (Array.isArray(items) ? items : [])) {
          models.push({
            id: item.webappId || item.id || item.workflowId,
            name: item.webappName || item.name || item.title || cat.name,
            category: cat.code,
            categoryLabel: cat.name,
            type: cat.type,
            provider: 'runninghub',
            useCount: item.statisticsInfo?.useCount || item.useCount || 0,
            likeCount: item.statisticsInfo?.likeCount || item.likeCount || 0,
            coverUrl: item.covers?.[0]?.thumbnailUri || item.covers?.[0]?.url || item.coverUrl || '',
            tags: (item.tags || []).map(t => t.name || t).filter(Boolean),
          });
        }
      }
    } catch (e) {
      errors.push(`${cat.name}扫描失败: ${e.message}`);
    }
  }

  const config2 = getApiConfig();
  config2.scannedModels = models;
  config2.lastScanTime = Date.now();
  saveApiConfig(config2);

  return { models, errors, total: models.length };
}

export async function scanCustomProviderModels() {
  const config = getApiConfig();
  if (!config.customApiUrl) throw new Error('请先输入 API URL');
  if (!config.customApiKey) throw new Error('请先输入 API Key');

  const provider = detectProvider(config.customApiUrl);
  const headers = buildHeaders(config, provider);
  const models = [];

  if (provider.id === 'openai') {
    try {
      const url = buildUrl(config.customApiUrl, '/v1/models', config.corsProxy);
      const resp = await fetchWithTimeout(url, { method: 'GET', headers }, 15000);
      if (resp.ok) {
        const data = await resp.json();
        const items = data?.data || [];
        for (const item of items) {
          const name = item.id || item.name || '';
          const isImage = /dall|image|img|flux|sd|stable|midjourney/i.test(name);
          const isVideo = /video|vid|animate|cogvideo|kling/i.test(name);
          models.push({
            id: item.id || name,
            name,
            category: isVideo ? 'text-to-video' : isImage ? 'text-to-image' : 'unknown',
            categoryLabel: isVideo ? '视频模型' : isImage ? '图像模型' : '其他模型',
            type: isVideo ? 'video' : isImage ? 'image' : 'unknown',
            provider: 'openai',
          });
        }
      }
    } catch (e) {
      throw new Error(`扫描模型失败: ${e.message}`);
    }
  } else if (provider.id === 'stability') {
    try {
      const url = buildUrl(config.customApiUrl, '/v1/engines/list', config.corsProxy);
      const resp = await fetchWithTimeout(url, { method: 'GET', headers }, 15000);
      if (resp.ok) {
        const items = await resp.json();
        for (const item of items) {
          models.push({
            id: item.id,
            name: item.name || item.id,
            category: 'text-to-image',
            categoryLabel: '图像模型',
            type: 'image',
            provider: 'stability',
          });
        }
      }
    } catch (e) {
      throw new Error(`扫描模型失败: ${e.message}`);
    }
  } else if (provider.id === 'comfyui_local') {
    try {
      const url = buildUrl(config.customApiUrl, '/object_info', config.corsProxy);
      const resp = await fetchWithTimeout(url, { method: 'GET' }, 15000);
      if (resp.ok) {
        const data = await resp.json();
        const nodeTypes = Object.keys(data || {});
        models.push({
          id: 'comfyui_local',
          name: `ComfyUI 本地 (${nodeTypes.length} 节点可用)`,
          category: 'text-to-image',
          categoryLabel: '本地工作流',
          type: 'image',
          provider: 'comfyui_local',
          nodeCount: nodeTypes.length,
        });
      }
    } catch (e) {
      throw new Error(`连接本地 ComfyUI 失败: ${e.message}`);
    }
  } else {
    try {
      const url = buildUrl(config.customApiUrl, '/v1/models', config.corsProxy);
      const resp = await fetchWithTimeout(url, { method: 'GET', headers }, 15000);
      if (resp.ok) {
        const data = await resp.json();
        const items = data?.data || [];
        for (const item of items) {
          models.push({
            id: item.id || item.name,
            name: item.id || item.name || '未知模型',
            category: 'text-to-image',
            categoryLabel: '图像模型',
            type: 'image',
            provider: provider.id,
          });
        }
      }
    } catch (e) {
      models.push({
        id: 'custom',
        name: `自定义 API (${config.customApiUrl})`,
        category: 'text-to-image',
        categoryLabel: '自定义',
        type: 'image',
        provider: provider.id,
      });
    }
  }

  const config2 = getApiConfig();
  config2.scannedModels = models;
  config2.lastScanTime = Date.now();
  saveApiConfig(config2);

  return { models, errors: [], total: models.length };
}

export async function scanModels() {
  const config = getApiConfig();
  if (config.provider === 'runninghub' || !config.provider) {
    return scanRunningHubModels();
  }
  return scanCustomProviderModels();
}

async function mockSubmitTask(prompt, options = {}) {
  await new Promise(r => setTimeout(r, MOCK_DELAY));
  const taskId = `mock_task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  return { taskId, status: 'processing', message: 'Mock 任务已提交' };
}

async function mockGetTaskStatus(taskId) {
  return {
    taskId,
    status: 'completed',
    message: 'Mock 任务已完成',
    images: [{ url: MOCK_IMAGES[Math.floor(Math.random() * MOCK_IMAGES.length)] }],
  };
}

function parseRunningHubV2Submit(data) {
  const taskId = data?.taskId || data?.task_id || data?.data?.taskId || data?.data?.task_id;
  if (taskId) return { taskId, status: 'processing', _v2Mode: true };

  const errorCode = data?.errorCode || data?.code || data?.data?.errorCode || data?.data?.code;
  const errorMessage = data?.errorMessage || data?.msg || data?.message || data?.data?.errorMessage || data?.data?.msg;
  if (errorCode || errorMessage) {
    throw new Error(`RunningHub 提交失败${errorCode ? ` (${errorCode})` : ''}: ${errorMessage || '未返回 taskId'}`);
  }
  throw new Error('RunningHub 提交失败：未返回 taskId');
}

function applyRunningHubGptImage2Quality(body, modelId, options = {}) {
  if (['gpt_image_2', 'gpt_image_2_i2i'].includes(modelId)) {
    body.quality = options.quality || 'medium';
  }
  return body;
}

async function submitRunningHubTask(prompt, options = {}) {
  const config = getApiConfig();
  if (!config.runninghubApiKey) throw new Error('请先配置 RunningHub API Key');

  const rhBase = '/proxy/runninghub';
  const v2Headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${config.runninghubApiKey}` };

  const modelId = options.model || config.imageModel || 'gpt_image_2';
  const rhProvider = getProviderInfo('runninghub');
  const modelInfo = rhProvider?.models?.find(m => m.id === modelId);

  if (modelInfo && modelInfo.type === 'ai-app' && !options.webappId) {
    const webappId = modelInfo.webappId;
    if (webappId) {
      options.webappId = webappId;
      options.promptNodeId = '1';
      options.promptFieldName = 'prompt';
    }
  }

  if (options.webappId) {
    const provider = getProviderInfo('runninghub');
    const headers = buildHeaders(config, provider);
    const body = {
      apiKey: config.runninghubApiKey,
      webappId: options.webappId,
      nodeInfoList: [
        {
          nodeId: options.promptNodeId || '1',
          fieldName: options.promptFieldName || 'prompt',
          fieldType: 'STRING',
          fieldValue: prompt,
          description: '提示词',
        },
      ],
    };
    if (options.neg) {
      body.nodeInfoList.push({
        nodeId: options.negNodeId || '2',
        fieldName: options.negFieldName || 'negative_prompt',
        fieldType: 'STRING',
        fieldValue: options.neg,
        description: '负面提示词',
      });
    }
    if (options.referenceImageUrl) body.referenceImageUrl = options.referenceImageUrl;
    if (options.loraId) body.loraId = options.loraId;
    if (options.seedLock) body.seedLock = true;
    const url = `${rhBase}/task/openapi/ai-app/run`;
    const resp = await rateLimitedFetch(url, { method: 'POST', headers, body: JSON.stringify(body) }, 120000);
    return handleRunningHubResponse(resp);
  }

  const sizeToRatio = {
    '1024x1024': '1:1',
    '1024x1536': '2:3',
    '1536x1024': '3:2',
    '1344x768': '16:9',
    '768x1024': '3:4',
    '2048x512': '4:1',
    '512x2048': '1:4',
  };
  const aspectRatio = options.aspectRatio || sizeToRatio[options.size] || '1:1';

  const textEndpointMap = {
    'imge-2': '/openapi/v2/rhart-image-g-2/text-to-image',
    gpt_image_2: '/openapi/v2/rhart-image-g-2-official/text-to-image',
    gpt_image_2_low: '/openapi/v2/rhart-image-g-2/text-to-image',
    youchuan_v6: '/openapi/v2/youchuan/text-to-image-v6',
    rhart_v1_t2i: '/openapi/v2/rhart-image-v1-official/text-to-image',
    rhart_pro_t2i: '/openapi/v2/rhart-image-n-pro-official/text-to-image',
    rhart_pro_ultra: '/openapi/v2/rhart-image-n-pro-official/text-to-image-ultra',
  };
  const textEndpoint = textEndpointMap[modelId];
  if (textEndpoint && (!modelInfo || modelInfo.type === 'text-to-image')) {
    const body = applyRunningHubGptImage2Quality({ prompt, aspectRatio, resolution: options.resolution || '1k' }, modelId, options);
    if (options.neg) body.negativePrompt = options.neg;
    if (modelId === 'youchuan_v6') {
      if (options.cref) { body.cref = options.cref; body.cw = options.cw || 100; }
      if (options.sref) { body.sref = options.sref; body.sw = options.sw || 100; }
      if (options.imageUrl) { body.imageUrl = options.imageUrl; body.iw = options.iw || 1; }
    }
    const url = `${rhBase}${textEndpoint}`;
    const resp = await rateLimitedFetch(url, { method: 'POST', headers: v2Headers, body: JSON.stringify(body) }, 120000);
    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      if (resp.status === 401) throw new Error('RunningHub API Key 无效');
      throw new Error(`RunningHub 文生图请求失败 (${resp.status}): ${text.slice(0, 200)}`);
    }
    const data = await resp.json();
    return parseRunningHubV2Submit(data);
  }

  if (modelInfo && modelInfo.type === 'image-to-image') {
    const endpointMap = {
      gpt_image_2_i2i: '/openapi/v2/rhart-image-g-2-official/image-to-image',
      gpt_image_2_low_i2i: '/openapi/v2/rhart-image-g-2/image-to-image',
      rhart_v1_i2i: '/openapi/v2/rhart-image-v1-official/image-to-image',
      rhart_v2_flash: '/openapi/v2/rhart-image-n-g31-flash/image-to-image',
      rhart_pro_edit: '/openapi/v2/rhart-image-n-pro-official/edit',
    };
    const endpoint = endpointMap[modelId];
    if (endpoint && (options.referenceImageUrl || options.cref || options.imageUrl)) {
      const body = applyRunningHubGptImage2Quality({
        imageUrls: options.referenceImageUrl ? [options.referenceImageUrl] : (options.imageUrl ? [options.imageUrl] : []),
        prompt,
        aspectRatio,
        resolution: options.resolution || '1k',
      }, modelId, options);
      if (options.neg) body.negativePrompt = options.neg;
      const url = `${rhBase}${endpoint}`;
      const resp = await rateLimitedFetch(url, { method: 'POST', headers: v2Headers, body: JSON.stringify(body) }, 120000);
      if (!resp.ok) {
        const text = await resp.text().catch(() => '');
        if (resp.status === 401) throw new Error('RunningHub API Key 无效');
        throw new Error(`RunningHub 图生图请求失败 (${resp.status}): ${text.slice(0, 200)}`);
      }
      const data = await resp.json();
      return parseRunningHubV2Submit(data);
    }
  }

  const body = { prompt, aspectRatio, resolution: options.resolution || '1k', quality: options.quality || 'medium' };
  if (options.neg) body.negativePrompt = options.neg;
  const url = `${rhBase}/openapi/v2/rhart-image-g-2-official/text-to-image`;
  const resp = await rateLimitedFetch(url, { method: 'POST', headers: v2Headers, body: JSON.stringify(body) }, 120000);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    if (resp.status === 401) throw new Error('RunningHub API Key 无效');
    throw new Error(`RunningHub 文生图请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  return parseRunningHubV2Submit(data);
}

async function handleRunningHubResponse(resp) {
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    if (resp.status === 401) throw new Error('API Key 无效或已过期');
    if (resp.status === 403) throw new Error('访问被拒绝，可能是 CORS 限制，请配置代理');
    if (resp.status === 429) throw new Error('请求过于频繁，请稍后重试');
    throw new Error(`API 请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  if (data.code !== 0 && data.code !== undefined) {
    throw new Error(data.msg || `API 返回错误 (code: ${data.code})`);
  }
  return data.data || data;
}

async function submitSiliconFlowTask(prompt, options = {}) {
  const config = getApiConfig();
  if (!config.customApiKey) throw new Error('请先配置硅基流动 API Key');
  const provider = PROVIDERS.siliconflow;
  const baseUrl = config.customApiUrl || provider.baseUrl;
  const url = buildUrl(baseUrl, '/v1/images/generations', config.corsProxy);
  const sizeMap = {
    '1024x1024': '1024x1024',
    '1024x1536': '768x1024',
    '1536x1024': '1024x768',
    '1344x768': '1344x768',
    '768x1024': '768x1024',
    '2048x512': '2048x512',
  };
  const body = {
    model: options.model || provider.defaultModel,
    prompt,
    n: 1,
    image_size: sizeMap[options.size] || options.size || '1024x1024',
  };
  if (options.neg) body.negative_prompt = options.neg;
  if (options.seed) body.seed = parseInt(options.seed);
  const resp = await rateLimitedFetch(url, {
    method: 'POST',
    headers: buildHeaders(config, provider),
    body: JSON.stringify(body),
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    if (resp.status === 401) throw new Error('硅基流动 API Key 无效');
    if (resp.status === 402) throw new Error('硅基流动余额不足，请充值');
    throw new Error(`硅基流动请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  const images = (data.images || data.data || []).map(img => ({ url: img.url || img.b64_json ? `data:image/png;base64,${img.b64_json}` : img.url }));
  return { taskId: `sf_${Date.now()}`, status: 'completed', images };
}

async function submitFalImageTask(prompt, options = {}) {
  const config = getApiConfig();
  if (!config.customApiKey) throw new Error('请先配置 fal.ai API Key');
  const provider = PROVIDERS.fal;
  const baseUrl = config.customApiUrl || provider.baseUrl;
  const modelId = options.model || provider.defaultModel;
  const submitUrl = buildUrl(baseUrl, modelId, config.corsProxy);
  const sizeMap = {
    '1024x1024': { width: 1024, height: 1024 },
    '1024x1536': { width: 768, height: 1024 },
    '1536x1024': { width: 1024, height: 768 },
    '1344x768': { width: 1344, height: 768 },
    '768x1024': { width: 768, height: 1024 },
    '2048x512': { width: 2048, height: 512 },
  };
  const imageSize = sizeMap[options.size] || { width: 1024, height: 1024 };
  const body = {
    prompt,
    image_size: imageSize,
    num_images: 1,
    sync_mode: true,
  };
  if (options.seed) body.seed = parseInt(options.seed);
  const resp = await rateLimitedFetch(submitUrl, {
    method: 'POST',
    headers: buildHeaders(config, provider),
    body: JSON.stringify(body),
  }, 60000);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    if (resp.status === 401) throw new Error('fal.ai API Key 无效');
    throw new Error(`fal.ai 请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  if (data.request_id && !data.images) {
    return { taskId: `fal_${data.request_id}`, status: 'processing', request_id: data.request_id };
  }
  const images = (data.images || []).map(img => ({ url: img.url }));
  return { taskId: `fal_${data.request_id || Date.now()}`, status: 'completed', images };
}

async function submitOpenAITask(prompt, options = {}) {
  const config = getApiConfig();
  if (!config.customApiKey) throw new Error('请先配置 API Key');

  const url = buildUrl(config.customApiUrl, '/v1/images/generations', config.corsProxy);
  const body = {
    model: options.model || 'dall-e-3',
    prompt,
    n: 1,
    size: `${options.width || 1024}x${options.height || 1024}`,
    quality: options.quality || 'standard',
  };

  const resp = await rateLimitedFetch(url, {
    method: 'POST',
    headers: buildHeaders(config, PROVIDERS.openai),
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    if (resp.status === 401) throw new Error('API Key 无效');
    throw new Error(`请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }

  const data = await resp.json();
  const images = (data.data || []).map(img => ({ url: img.url || img.b64_json }));
  return { taskId: `openai_${Date.now()}`, status: 'completed', images };
}

async function submitStabilityTask(prompt, options = {}) {
  const config = getApiConfig();
  if (!config.customApiKey) throw new Error('请先配置 API Key');

  const engine = options.model || 'stable-diffusion-xl-1024-v1-0';
  const url = buildUrl(config.customApiUrl, `/v1/generation/${engine}/text-to-image`, config.corsProxy);
  const body = {
    text_prompts: [{ text: prompt, weight: 1 }],
    cfg_scale: parseFloat(options.cfg) || 7,
    steps: parseInt(options.steps) || 30,
    width: parseInt(options.width) || 1024,
    height: parseInt(options.height) || 1024,
  };
  if (options.neg) {
    body.text_prompts.push({ text: options.neg, weight: -1 });
  }

  const headers = buildHeaders(config, PROVIDERS.stability);
  headers['Accept'] = 'application/json';

  const resp = await rateLimitedFetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }

  const data = await resp.json();
  const images = (data.artifacts || []).map(a => ({ url: `data:image/png;base64,${a.base64}` }));
  return { taskId: `stability_${Date.now()}`, status: 'completed', images };
}

async function submitComfyUILocalTask(prompt, options = {}) {
  const config = getApiConfig();
  const url = buildUrl(config.customApiUrl, '/prompt', config.corsProxy);
  const body = {
    prompt: options.workflow || {},
    client_id: `studgoon_${Date.now()}`,
  };

  const resp = await rateLimitedFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!resp.ok) throw new Error(`ComfyUI 请求失败 (${resp.status})`);
  const data = await resp.json();
  return { taskId: data.prompt_id, status: 'processing' };
}

async function submitGenericTask(prompt, options = {}) {
  const config = getApiConfig();
  if (!config.customApiUrl) throw new Error('请先配置 API URL');
  if (!config.customApiKey) throw new Error('请先配置 API Key');

  const headers = buildHeaders(config, PROVIDERS.generic);
  const body = {
    prompt,
    negative_prompt: options.neg || '',
    width: parseInt(options.width) || 1024,
    height: parseInt(options.height) || 1024,
    cfg_scale: parseFloat(options.cfg) || 7,
    steps: parseInt(options.steps) || 20,
    ...options.extraParams,
    reference_image: options.referenceImageUrl || '',
    lora_id: options.loraId || '',
    seed_lock: !!options.seedLock,
  };

  const endpoint = options.endpoint || '/v1/images/generations';
  const url = buildUrl(config.customApiUrl, endpoint, config.corsProxy);

  const resp = await rateLimitedFetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }

  const data = await resp.json();
  const images = [];
  if (data.data) {
    for (const img of (Array.isArray(data.data) ? data.data : [data.data])) {
      images.push({ url: img.url || img.b64_json || img });
    }
  } else if (data.images) {
    for (const img of data.images) {
      images.push({ url: img.url || img });
    }
  } else if (data.output) {
    images.push({ url: data.output });
  }

  return {
    taskId: data.taskId || data.task_id || data.id || `gen_${Date.now()}`,
    status: images.length > 0 ? 'completed' : 'processing',
    images,
  };
}

export async function submitTask(prompt, options = {}) {
  if (!prompt || !prompt.trim()) throw new Error('提示词不能为空');
  if (prompt.length > 10000) throw new Error('提示词过长（超过10000字符），请精简后重试');
  const config = getApiConfig();

  if (config.apiMode === 'mock') return mockSubmitTask(prompt, options);

  if (hasBackendProxy()) {
    const backend = getBackendBaseUrl().replace(/\/+$/, '');
    const resp = await rateLimitedFetch(`${backend}/api/image/proxy/submit`, {
      method: 'POST',
      headers: getBackendJsonHeaders(),
      body: JSON.stringify({
        prompt,
        options,
        config: pickProxyConfig(config, ['provider', 'detectedProviderId', 'customApiUrl', 'corsProxy', 'imageModel']),
      }),
    }, REQUEST_TIMEOUT);
    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      throw new Error(`后端图像代理失败 (${resp.status}): ${text.slice(0, 200)}`);
    }
    return resp.json();
  }

  const providerId = config.detectedProviderId || config.provider;

  switch (providerId) {
    case 'siliconflow':
      return submitSiliconFlowTask(prompt, options);
    case 'fal':
      return submitFalImageTask(prompt, options);
    case 'runninghub':
      return submitRunningHubTask(prompt, options);
    case 'openai':
      return submitOpenAITask(prompt, options);
    case 'stability':
      return submitStabilityTask(prompt, options);
    case 'comfyui_local':
      return submitComfyUILocalTask(prompt, options);
    default:
      return submitGenericTask(prompt, options);
  }
}

export async function getTaskStatus(taskId) {
  const config = getApiConfig();
  if (config.apiMode === 'mock') return mockGetTaskStatus(taskId);

  if (hasBackendProxy()) {
    const backend = getBackendBaseUrl().replace(/\/+$/, '');
    const resp = await rateLimitedFetch(`${backend}/api/image/proxy/status/${encodeURIComponent(taskId)}`, {
      method: 'POST',
      headers: getBackendJsonHeaders(),
      body: JSON.stringify({
        config: pickProxyConfig(config, ['provider', 'detectedProviderId', 'customApiUrl', 'corsProxy', 'imageModel']),
      }),
    }, REQUEST_TIMEOUT);
    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      throw new Error(`后端状态代理失败 (${resp.status}): ${text.slice(0, 200)}`);
    }
    return resp.json();
  }

  const providerId = config.detectedProviderId || config.provider;

  if (providerId === 'runninghub') {
    if (!config.runninghubApiKey) throw new Error('请先配置 API Key');
    const v2Headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${config.runninghubApiKey}` };
    const v2Url = '/proxy/runninghub/openapi/v2/query';
    const v2Resp = await rateLimitedFetch(v2Url, {
      method: 'POST',
      headers: v2Headers,
      body: JSON.stringify({ taskId }),
    }, 10000);
    if (v2Resp.ok) {
      const v2Data = await v2Resp.json();
      if (v2Data.taskId || v2Data.status) {
        const status = v2Data.status === 'SUCCESS' ? 'completed'
          : v2Data.status === 'FAILED' ? 'failed'
          : 'processing';
        const images = (v2Data.results || []).filter(r => r.url).map(r => ({ url: r.url }));
        return { taskId, status, images, _v2Mode: true };
      }
    }
    const provider = PROVIDERS.runninghub;
    const headers = buildHeaders(config, provider);
    const url = `/proxy/runninghub${provider.apiEndpoints.getTaskOutput}/${taskId}`;
    const resp = await rateLimitedFetch(url, { method: 'GET', headers });
    if (!resp.ok) throw new Error(`查询任务状态失败 (${resp.status})`);
    const data = await resp.json();
    const result = data.data || data;
    const status = result.status === 'SUCCESS' ? 'completed'
      : result.status === 'FAILED' ? 'failed'
      : 'processing';
    const images = (result.outputs || []).map(o => ({ url: o.url || o }));
    return { taskId, status, images, ...result };
  }

  if (providerId === 'comfyui_local') {
    const url = buildUrl(config.customApiUrl, `/history/${taskId}`, config.corsProxy);
    const resp = await rateLimitedFetch(url, { method: 'GET' }, 10000);
    if (!resp.ok) throw new Error(`查询任务状态失败 (${resp.status})`);
    const data = await resp.json();
    const hist = data[taskId];
    if (!hist) return { taskId, status: 'processing' };
    const status = hist.status?.completed ? 'completed' : hist.status?.status_str === 'error' ? 'failed' : 'processing';
    const images = [];
    if (hist.outputs) {
      for (const nodeOutput of Object.values(hist.outputs)) {
        if (nodeOutput.images) {
          for (const img of nodeOutput.images) {
            images.push({ url: `${config.customApiUrl}/view?filename=${img.filename}&subfolder=${img.subfolder || ''}&type=${img.type || 'output'}` });
          }
        }
      }
    }
    return { taskId, status, images };
  }

  if (providerId === 'replicate') {
    const url = buildUrl(config.customApiUrl, `/v1/predictions/${taskId}`, config.corsProxy);
    const headers = buildHeaders(config, PROVIDERS.replicate);
    const resp = await rateLimitedFetch(url, { method: 'GET', headers });
    if (!resp.ok) throw new Error(`查询任务状态失败 (${resp.status})`);
    const data = await resp.json();
    const status = data.status === 'succeeded' ? 'completed' : data.status === 'failed' ? 'failed' : 'processing';
    const images = (data.output || []).map(url => ({ url }));
    return { taskId, status, images };
  }

  return { taskId, status: 'completed', images: [] };
}

export async function pollTaskUntilDone(taskId, onProgress, maxAttempts = POLL_MAX_ATTEMPTS, signal) {
  const config = getApiConfig();

  if (config.apiMode === 'mock') {
    for (let i = 0; i < 3; i++) {
      if (signal?.aborted) throw new Error('任务已取消');
      await new Promise(r => setTimeout(r, MOCK_DELAY));
      if (onProgress) onProgress({ status: 'processing', progress: (i + 1) * 33 }, i);
    }
    return mockGetTaskStatus(taskId);
  }

  for (let i = 0; i < maxAttempts; i++) {
    if (signal?.aborted) throw new Error('任务已取消');
    const result = await getTaskStatus(taskId);
    if (result.status === 'completed' || result.status === 'success') return result;
    if (result.status === 'failed' || result.status === 'error') throw new Error(result.message || '任务执行失败');
    if (onProgress) onProgress(result, i);
    await new Promise(r => setTimeout(r, POLL_INTERVAL));
  }

  throw new Error('任务超时，请稍后在资产库中查看结果');
}

export async function submitAndPoll(prompt, options = {}, onProgress) {
  const submitResult = await submitTask(prompt, options);
  const taskId = submitResult.taskId || submitResult.task_id;
  if (!taskId) throw new Error('未获取到任务 ID，API 返回格式可能已变更');

  if (submitResult.status === 'completed' && submitResult.images?.length > 0) {
    return submitResult;
  }

  return pollTaskUntilDone(taskId, onProgress);
}

export async function downloadImage(url) {
  if (url.startsWith('data:')) return url;
  if (!url) return '';
  const config = getApiConfig();
  const fetchUrl = config.corsProxy && !url.includes(config.corsProxy) ? `${config.corsProxy}${encodeURIComponent(url)}` : url;
  try {
    const response = await fetchWithTimeout(fetchUrl, {}, 60000);
    if (!response.ok) throw new Error(`下载图片失败 (${response.status})`);
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = () => reject(new Error('图片读取失败'));
      reader.readAsDataURL(blob);
    });
  } catch (err) {
    if (fetchUrl !== url) {
      try {
        const response = await fetchWithTimeout(url, {}, 60000);
        if (!response.ok) throw new Error(`下载图片失败 (${response.status})`);
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target.result);
          reader.onerror = () => reject(new Error('图片读取失败'));
          reader.readAsDataURL(blob);
        });
      } catch {}
    }
    console.warn('图片下载失败(24h后链接失效):', err.message);
    return url;
  }
}

const VIDEO_CONFIG_KEY = 'studgoon_video_config';

export function getVideoConfig() {
  const raw = localStorage.getItem(VIDEO_CONFIG_KEY);
  let localConfig = {};
  if (raw) {
    try { localConfig = decryptConfigSync(JSON.parse(raw)); } catch (e) {}
  }
  return {
    provider: localConfig.provider || '',
    apiKey: localConfig.apiKey || '',
    apiUrl: localConfig.apiUrl || '',
    model: localConfig.model || '',
    corsProxy: localConfig.corsProxy || '',
    ...localConfig,
  };
}

export function saveVideoConfig(config) {
  const current = getVideoConfig();
  localStorage.setItem(VIDEO_CONFIG_KEY, JSON.stringify(encryptConfigSync({ ...current, ...config })));
}

export function getVideoStatus() {
  const config = getVideoConfig();
  const provider = config.provider ? VIDEO_PROVIDERS[config.provider] : null;
  const backendProxy = hasBackendProxy();
  return {
    configured: !!config.provider && (!!config.apiKey || backendProxy),
    provider: config.provider,
    providerName: provider?.name || '未配置',
    providerIcon: provider?.icon || '❓',
    model: config.model || provider?.defaultModel || '',
    capabilities: provider?.capabilities || [],
    backendProxy,
  };
}

async function submitRunwayVideoTask(prompt, options = {}) {
  const config = getVideoConfig();
  const provider = VIDEO_PROVIDERS.runway;
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
    'X-Runway-Version': '2024-11-06',
  };

  const isImageToVideo = !!options.imageUrl;
  const endpoint = isImageToVideo ? provider.apiEndpoints.imageToVideo : provider.apiEndpoints.textToVideo;
  const url = buildUrl(config.apiUrl || provider.baseUrl, endpoint, config.corsProxy);

  const body = {
    model: config.model || provider.defaultModel,
    promptText: prompt,
    ratio: options.ratio || '1280:720',
    duration: options.duration || 5,
  };
  if (isImageToVideo) {
    body.promptImage = options.imageUrl;
  }
  if (options.seed !== undefined) body.seed = options.seed;

  const resp = await rateLimitedFetch(url, { method: 'POST', headers, body: JSON.stringify(body) }, 30000);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`Runway 请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  return { taskId: data.id, status: 'processing', provider: 'runway' };
}

async function submitKlingVideoTask(prompt, options = {}) {
  const config = getVideoConfig();
  const provider = VIDEO_PROVIDERS.kling;
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const isImageToVideo = !!options.imageUrl;
  const endpoint = isImageToVideo ? provider.apiEndpoints.imageToVideo : provider.apiEndpoints.textToVideo;
  const url = buildUrl(config.apiUrl || provider.baseUrl, endpoint, config.corsProxy);

  const body = {
    model: config.model || provider.defaultModel,
    prompt: prompt,
    duration: options.duration || '5',
    aspect_ratio: options.aspectRatio || '16:9',
  };
  if (isImageToVideo) {
    body.image = options.imageUrl;
    body.image_type = 'url';
  }
  if (options.neg) body.negative_prompt = options.neg;
  if (options.cfg !== undefined) body.cfg_scale = options.cfg;
  if (options.mode) body.mode = options.mode;
  if (options.seed !== undefined) body.seed = options.seed;

  const resp = await rateLimitedFetch(url, { method: 'POST', headers, body: JSON.stringify(body) }, 30000);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`Kling 请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  const taskId = data.data?.task_id || data.data?.id || data.task_id;
  return { taskId, status: 'processing', provider: 'kling' };
}

async function submitPikaVideoTask(prompt, options = {}) {
  const config = getVideoConfig();
  const provider = VIDEO_PROVIDERS.pika;
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.generate, config.corsProxy);
  const body = {
    promptText: prompt,
    model: config.model || provider.defaultModel,
    options: {
      parameters: {
        motion: options.motion || 2,
        guidanceScale: options.guidanceScale || 12,
        negativePrompt: options.neg || '',
      },
      frameRate: options.fps || 24,
      aspectRatio: options.aspectRatio || '16:9',
    },
  };
  if (options.imageUrl) body.image = options.imageUrl;

  const resp = await rateLimitedFetch(url, { method: 'POST', headers, body: JSON.stringify(body) }, 30000);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`Pika 请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  return { taskId: data.pikaJobId || data.id, status: 'processing', provider: 'pika' };
}

async function submitSeedanceVideoTask(prompt, options = {}) {
  const config = getVideoConfig();
  const provider = VIDEO_PROVIDERS.seedance;
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const endpoint = options.imageUrl ? provider.apiEndpoints.imageToVideo : provider.apiEndpoints.textToVideo;
  const url = buildUrl(config.apiUrl || provider.baseUrl, endpoint, config.corsProxy);

  const body = {
    model: config.model || provider.defaultModel,
    prompt,
    duration: options.duration || 5,
    aspect_ratio: options.aspectRatio || '16:9',
  };
  if (options.imageUrl) body.image_url = options.imageUrl;
  if (options.seed !== undefined) body.seed = options.seed;

  const resp = await rateLimitedFetch(url, { method: 'POST', headers, body: JSON.stringify(body) }, 30000);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`Seedance 请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  return { taskId: data.data?.task_id || data.task_id, status: 'processing', provider: 'seedance' };
}

async function submitHailuoVideoTask(prompt, options = {}) {
  const config = getVideoConfig();
  const provider = VIDEO_PROVIDERS.hailuo;
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const endpoint = options.imageUrl ? provider.apiEndpoints.imageToVideo : provider.apiEndpoints.textToVideo;
  const url = buildUrl(config.apiUrl || provider.baseUrl, endpoint, config.corsProxy);

  const body = {
    model: config.model || provider.defaultModel,
    prompt,
    duration: options.duration || 6,
  };
  if (options.imageUrl) body.image_url = options.imageUrl;

  const resp = await rateLimitedFetch(url, { method: 'POST', headers, body: JSON.stringify(body) }, 30000);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`Hailuo 请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  return { taskId: data.data?.task_id || data.task_id, status: 'processing', provider: 'hailuo' };
}

async function submitViduVideoTask(prompt, options = {}) {
  const config = getVideoConfig();
  const provider = VIDEO_PROVIDERS.vidu;
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.create, config.corsProxy);
  const body = {
    model: config.model || provider.defaultModel,
    prompt,
    duration: options.duration || 4,
    resolution: options.resolution || '1080p',
  };
  if (options.imageUrl) body.image_url = options.imageUrl;
  if (options.endImageUrl) body.end_image_url = options.endImageUrl;

  const resp = await rateLimitedFetch(url, { method: 'POST', headers, body: JSON.stringify(body) }, 30000);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`Vidu 请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  return { taskId: data.data?.task_id || data.task_id, status: 'processing', provider: 'vidu' };
}

async function submitReplicateVideoTask(prompt, options = {}) {
  const config = getVideoConfig();
  const provider = VIDEO_PROVIDERS.replicate_video;
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Token ${config.apiKey}`,
  };

  const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.predictions, config.corsProxy);
  const body = {
    model: config.model || provider.defaultModel,
    input: {
      prompt,
    },
  };
  if (options.imageUrl) body.input.image = options.imageUrl;
  if (options.duration) body.input.duration = options.duration;

  const resp = await rateLimitedFetch(url, { method: 'POST', headers, body: JSON.stringify(body) }, 30000);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`Replicate 请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  return { taskId: data.id, status: 'processing', provider: 'replicate_video' };
}

async function submitFalVideoTask(prompt, options = {}) {
  const config = getVideoConfig();
  const provider = VIDEO_PROVIDERS.fal_video;
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Key ${config.apiKey}`,
  };

  const modelId = config.model || provider.defaultModel;
  const url = buildUrl(config.apiUrl || provider.baseUrl, `/${modelId}`, config.corsProxy);
  const body = {
    prompt,
  };
  if (options.imageUrl) body.image_url = options.imageUrl;
  if (options.duration) body.duration = `${options.duration}`;
  if (options.aspectRatio) body.aspect_ratio = options.aspectRatio;

  const resp = await rateLimitedFetch(url, { method: 'POST', headers, body: JSON.stringify(body) }, 30000);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`fal.ai 请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  return { taskId: data.request_id, status: 'processing', provider: 'fal_video' };
}

async function submitRunningHubVideoTask(prompt, options = {}) {
  const config = getVideoConfig();
  const provider = VIDEO_PROVIDERS.runninghub_video;
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const endpoint = options.webappId ? provider.apiEndpoints.runAiApp : provider.apiEndpoints.runComfyui;
  const url = buildUrl(config.apiUrl || provider.baseUrl, endpoint, config.corsProxy);

  const body = {
    apiKey: config.apiKey,
    nodeInfoList: [
      {
        nodeId: options.promptNodeId || '1',
        fieldName: options.promptFieldName || 'prompt',
        fieldType: 'STRING',
        fieldValue: prompt,
      },
    ],
  };
  if (options.webappId) body.webappId = options.webappId;
  if (options.workflow) body.workflow = options.workflow;

  const resp = await rateLimitedFetch(url, { method: 'POST', headers, body: JSON.stringify(body) }, 30000);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`RunningHub 视频请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  const result = data.data || data;
  return { taskId: result.taskId || result.task_id, status: 'processing', provider: 'runninghub_video' };
}

export async function submitVideoTask(prompt, options = {}) {
  const config = getVideoConfig();
  if (!config.provider) throw new Error('请先配置视频 API 供应商');

  if (hasBackendProxy()) {
    const backend = getBackendBaseUrl().replace(/\/+$/, '');
    const resp = await rateLimitedFetch(`${backend}/api/video/proxy/submit`, {
      method: 'POST',
      headers: getBackendJsonHeaders(),
      body: JSON.stringify({
        prompt,
        options,
        config: pickProxyConfig(config, ['provider', 'apiUrl', 'customApiUrl', 'model', 'corsProxy']),
      }),
    }, 30000);
    if (!resp.ok) throw new Error(`后端视频代理失败 (${resp.status})`);
    return resp.json();
  }

  if (!config.apiKey && config.provider !== 'runninghub_video') throw new Error('请先配置视频 API Key');

  switch (config.provider) {
    case 'runway': return submitRunwayVideoTask(prompt, options);
    case 'kling': return submitKlingVideoTask(prompt, options);
    case 'pika': return submitPikaVideoTask(prompt, options);
    case 'seedance': return submitSeedanceVideoTask(prompt, options);
    case 'hailuo': return submitHailuoVideoTask(prompt, options);
    case 'vidu': return submitViduVideoTask(prompt, options);
    case 'replicate_video': return submitReplicateVideoTask(prompt, options);
    case 'fal_video': return submitFalVideoTask(prompt, options);
    case 'runninghub_video': return submitRunningHubVideoTask(prompt, options);
    default: throw new Error(`不支持的视频供应商: ${config.provider}`);
  }
}

export async function getVideoTaskStatus(taskId, providerId) {
  const config = getVideoConfig();
  const pid = providerId || config.provider;

  if (hasBackendProxy()) {
    const backend = getBackendBaseUrl().replace(/\/+$/, '');
    const resp = await rateLimitedFetch(`${backend}/api/video/proxy/status/${encodeURIComponent(taskId)}`, {
      method: 'POST',
      headers: getBackendJsonHeaders(),
      body: JSON.stringify({
        provider: pid,
        config: pickProxyConfig(config, ['provider', 'apiUrl', 'customApiUrl', 'model', 'corsProxy']),
      }),
    }, 15000);
    if (!resp.ok) throw new Error(`后端视频状态代理失败 (${resp.status})`);
    return resp.json();
  }

  switch (pid) {
    case 'runway': {
      const provider = VIDEO_PROVIDERS.runway;
      const headers = {
        'Authorization': `Bearer ${config.apiKey}`,
        'X-Runway-Version': '2024-11-06',
      };
      const url = buildUrl(config.apiUrl || provider.baseUrl, `/v1/tasks/${taskId}`, config.corsProxy);
      const resp = await rateLimitedFetch(url, { method: 'GET', headers }, 15000);
      if (!resp.ok) throw new Error(`查询 Runway 任务失败 (${resp.status})`);
      const data = await resp.json();
      const status = data.status === 'SUCCEEDED' ? 'completed' : data.status === 'FAILED' ? 'failed' : 'processing';
      const videos = data.output ? [{ url: data.output[0] || data.output }] : [];
      return { taskId, status, videos, ...data };
    }
    case 'kling': {
      const provider = VIDEO_PROVIDERS.kling;
      const headers = { 'Authorization': `Bearer ${config.apiKey}` };
      const url = buildUrl(config.apiUrl || provider.baseUrl, `/v1/videos/${taskId}`, config.corsProxy);
      const resp = await rateLimitedFetch(url, { method: 'GET', headers }, 15000);
      if (!resp.ok) throw new Error(`查询 Kling 任务失败 (${resp.status})`);
      const data = await resp.json();
      const taskData = data.data || data;
      const status = taskData.task_status === 'succeed' ? 'completed' : taskData.task_status === 'failed' ? 'failed' : 'processing';
      const videos = (taskData.task_result?.videos || []).map(v => ({ url: v.url, duration: v.duration }));
      return { taskId, status, videos };
    }
    case 'pika': {
      const provider = VIDEO_PROVIDERS.pika;
      const headers = { 'Authorization': `Bearer ${config.apiKey}` };
      const url = buildUrl(config.apiUrl || provider.baseUrl, `/web/jobs/${taskId}`, config.corsProxy);
      const resp = await rateLimitedFetch(url, { method: 'GET', headers }, 15000);
      if (!resp.ok) throw new Error(`查询 Pika 任务失败 (${resp.status})`);
      const data = await resp.json();
      const status = data.status === 'completed' ? 'completed' : data.status === 'failed' ? 'failed' : 'processing';
      const videos = data.result?.url ? [{ url: data.result.url }] : [];
      return { taskId, status, videos };
    }
    case 'seedance':
    case 'hailuo': {
      const provider = VIDEO_PROVIDERS[pid];
      const headers = { 'Authorization': `Bearer ${config.apiKey}` };
      const url = buildUrl(config.apiUrl || provider.baseUrl, `/v1/video/task/${taskId}`, config.corsProxy);
      const resp = await rateLimitedFetch(url, { method: 'GET', headers }, 15000);
      if (!resp.ok) throw new Error(`查询 ${provider.name} 任务失败 (${resp.status})`);
      const data = await resp.json();
      const taskData = data.data || data;
      const status = taskData.status === 'completed' || taskData.status === 'success' ? 'completed' : taskData.status === 'failed' ? 'failed' : 'processing';
      const videos = taskData.video_url ? [{ url: taskData.video_url }] : taskData.videos || [];
      return { taskId, status, videos };
    }
    case 'vidu': {
      const provider = VIDEO_PROVIDERS.vidu;
      const headers = { 'Authorization': `Bearer ${config.apiKey}` };
      const url = buildUrl(config.apiUrl || provider.baseUrl, `/v1/video/task/${taskId}`, config.corsProxy);
      const resp = await rateLimitedFetch(url, { method: 'GET', headers }, 15000);
      if (!resp.ok) throw new Error(`查询 Vidu 任务失败 (${resp.status})`);
      const data = await resp.json();
      const taskData = data.data || data;
      const status = taskData.status === 'completed' ? 'completed' : taskData.status === 'failed' ? 'failed' : 'processing';
      const videos = taskData.url ? [{ url: taskData.url }] : [];
      return { taskId, status, videos };
    }
    case 'replicate_video': {
      const provider = VIDEO_PROVIDERS.replicate_video;
      const headers = { 'Authorization': `Token ${config.apiKey}` };
      const url = buildUrl(config.apiUrl || provider.baseUrl, `/v1/predictions/${taskId}`, config.corsProxy);
      const resp = await rateLimitedFetch(url, { method: 'GET', headers }, 15000);
      if (!resp.ok) throw new Error(`查询 Replicate 任务失败 (${resp.status})`);
      const data = await resp.json();
      const status = data.status === 'succeeded' ? 'completed' : data.status === 'failed' ? 'failed' : 'processing';
      const videos = data.output ? (Array.isArray(data.output) ? data.output.map(u => ({ url: u })) : [{ url: data.output }]) : [];
      return { taskId, status, videos };
    }
    case 'fal_video': {
      const provider = VIDEO_PROVIDERS.fal_video;
      const modelId = config.model || provider.defaultModel;
      const headers = { 'Authorization': `Key ${config.apiKey}` };
      const url = buildUrl(config.apiUrl || provider.baseUrl, `/${modelId}/requests/${taskId}/status`, config.corsProxy);
      const resp = await rateLimitedFetch(url, { method: 'GET', headers }, 15000);
      if (!resp.ok) throw new Error(`查询 fal.ai 任务失败 (${resp.status})`);
      const data = await resp.json();
      if (data.status === 'COMPLETED') {
        const resultUrl = buildUrl(config.apiUrl || provider.baseUrl, `/${modelId}/requests/${taskId}`, config.corsProxy);
        const resultResp = await rateLimitedFetch(resultUrl, { method: 'GET', headers }, 15000);
        if (resultResp.ok) {
          const resultData = await resultResp.json();
          const videos = resultData.video ? [{ url: resultData.video.url }] : [];
          return { taskId, status: 'completed', videos };
        }
      }
      const status = data.status === 'COMPLETED' ? 'completed' : data.status === 'FAILED' ? 'failed' : 'processing';
      return { taskId, status, videos: [] };
    }
    case 'runninghub_video': {
      const provider = VIDEO_PROVIDERS.runninghub_video;
      const headers = { 'Authorization': `Bearer ${config.apiKey}` };
      const url = buildUrl(config.apiUrl || provider.baseUrl, `${provider.apiEndpoints.getTaskOutput}/${taskId}`, config.corsProxy);
      const resp = await rateLimitedFetch(url, { method: 'GET', headers }, 15000);
      if (!resp.ok) throw new Error(`查询 RunningHub 视频任务失败 (${resp.status})`);
      const data = await resp.json();
      const result = data.data || data;
      const status = result.status === 'SUCCESS' ? 'completed' : result.status === 'FAILED' ? 'failed' : 'processing';
      const videos = (result.outputs || []).map(o => ({ url: o.url || o }));
      return { taskId, status, videos };
    }
    default:
      return { taskId, status: 'processing', videos: [] };
  }
}

export async function pollVideoTaskUntilDone(taskId, providerId, onProgress, maxAttempts = 120) {
  for (let i = 0; i < maxAttempts; i++) {
    const result = await getVideoTaskStatus(taskId, providerId);
    if (result.status === 'completed' || result.status === 'success') return result;
    if (result.status === 'failed' || result.status === 'error') throw new Error(result.message || '视频生成任务失败');
    if (onProgress) onProgress(result, i);
    await new Promise(r => setTimeout(r, 5000));
  }
  throw new Error('视频生成任务超时');
}

export async function submitVideoAndPoll(prompt, options = {}, onProgress) {
  const submitResult = await submitVideoTask(prompt, options);
  const taskId = submitResult.taskId || submitResult.task_id;
  if (!taskId) throw new Error('未获取到视频任务 ID');
  if (submitResult.status === 'completed' && submitResult.videos?.length > 0) return submitResult;
  return pollVideoTaskUntilDone(taskId, submitResult.provider, onProgress);
}

const TTS_CONFIG_KEY = 'studgoon_tts_config';

export function getTTSConfig() {
  const raw = localStorage.getItem(TTS_CONFIG_KEY);
  let localConfig = {};
  if (raw) {
    try { localConfig = decryptConfigSync(JSON.parse(raw)); } catch (e) {}
  }
  return {
    provider: localConfig.provider || 'browser',
    apiKey: localConfig.apiKey || '',
    apiUrl: localConfig.apiUrl || '',
    voice: localConfig.voice || '',
    model: localConfig.model || '',
    corsProxy: localConfig.corsProxy || '',
    ...localConfig,
  };
}

export function saveTTSConfig(config) {
  const current = getTTSConfig();
  localStorage.setItem(TTS_CONFIG_KEY, JSON.stringify(encryptConfigSync({ ...current, ...config })));
}

export function getTTSStatus() {
  const config = getTTSConfig();
  const provider = TTS_PROVIDERS[config.provider] || TTS_PROVIDERS.browser;
  const backendProxy = hasBackendProxy();
  return {
    configured: config.provider === 'browser' || !!config.apiKey || backendProxy,
    provider: config.provider,
    providerName: provider.name,
    providerIcon: provider.icon,
    voice: config.voice || provider.defaultVoice,
    capabilities: provider.capabilities,
    backendProxy,
  };
}

async function submitElevenLabsTTS(text, options = {}) {
  const config = getTTSConfig();
  const provider = TTS_PROVIDERS.elevenlabs;
  const voiceId = config.voice || provider.defaultVoice;
  const endpoint = provider.apiEndpoints.textToSpeech.replace('{voice_id}', voiceId);
  const url = buildUrl(config.apiUrl || provider.baseUrl, endpoint, config.corsProxy);

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const body = {
    text,
    model_id: config.model || provider.defaultModel,
    voice_settings: {
      stability: options.stability ?? 0.5,
      similarity_boost: options.similarityBoost ?? 0.75,
      style: options.style ?? 0,
      use_speaker_boost: true,
    },
  };

  const resp = await fetchWithTimeout(url, { method: 'POST', headers, body: JSON.stringify(body) }, 60000);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`ElevenLabs TTS 失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const blob = await resp.blob();
  return { audioBlob: blob, format: 'mp3', provider: 'elevenlabs' };
}

async function submitFishAudioTTS(text, options = {}) {
  const config = getTTSConfig();
  const provider = TTS_PROVIDERS.fish_audio;
  const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.tts, config.corsProxy);

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const body = {
    text,
    model_id: config.model || provider.defaultModel,
    voice_id: config.voice || '',
    format: options.format || 'mp3',
    bitrate: options.bitrate || '128k',
  };
  if (options.speed) body.speed = options.speed;

  const resp = await fetchWithTimeout(url, { method: 'POST', headers, body: JSON.stringify(body) }, 60000);
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Fish Audio TTS 失败 (${resp.status}): ${errText.slice(0, 200)}`);
  }
  const blob = await resp.blob();
  return { audioBlob: blob, format: 'mp3', provider: 'fish_audio' };
}

async function submitXfyunTTS(text, options = {}) {
  const config = getTTSConfig();
  const provider = TTS_PROVIDERS.xfyun;
  const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.tts, config.corsProxy);

  const parts = (config.apiKey || '').split(':');
  if (parts.length < 3) throw new Error('讯飞 API Key 格式应为 APPID:APIKey:APISecret');

  const [appId, apiKey, apiSecret] = parts;
  const headers = { 'Content-Type': 'application/json' };

  const body = {
    app_id: appId,
    text,
    speaker: config.voice || provider.defaultVoice,
    format: options.format || 'mp3',
    speed: options.speed || 50,
    volume: options.volume || 50,
    pitch: options.pitch || 50,
  };

  const resp = await fetchWithTimeout(url, { method: 'POST', headers, body: JSON.stringify(body) }, 60000);
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`讯飞 TTS 失败 (${resp.status}): ${errText.slice(0, 200)}`);
  }
  const blob = await resp.blob();
  return { audioBlob: blob, format: 'mp3', provider: 'xfyun' };
}

async function submitAzureTTS(text, options = {}) {
  const config = getTTSConfig();
  const provider = TTS_PROVIDERS.azure;
  const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.tts, config.corsProxy);

  const headers = {
    'Content-Type': 'application/ssml+xml',
    'X-Microsoft-OutputFormat': options.format || 'audio-16khz-128kbitrate-mono-mp3',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const voice = config.voice || provider.defaultVoice;
  const ssml = options.ssml || `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='zh-CN'>
    <voice name='${voice}'>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</voice>
  </speak>`;

  const resp = await fetchWithTimeout(url, { method: 'POST', headers, body: ssml }, 60000);
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Azure TTS 失败 (${resp.status}): ${errText.slice(0, 200)}`);
  }
  const blob = await resp.blob();
  return { audioBlob: blob, format: 'mp3', provider: 'azure' };
}

async function submitVolcengineTTS(text, options = {}) {
  const config = getTTSConfig();
  const provider = TTS_PROVIDERS.volcengine;
  const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.tts, config.corsProxy);

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  const body = {
    text,
    speaker: config.voice || provider.defaultVoice,
    audio_config: {
      format: options.format || 'mp3',
      speed: options.speed || 1.0,
      volume: options.volume || 1.0,
    },
  };

  const resp = await fetchWithTimeout(url, { method: 'POST', headers, body: JSON.stringify(body) }, 60000);
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`火山引擎 TTS 失败 (${resp.status}): ${errText.slice(0, 200)}`);
  }
  const blob = await resp.blob();
  return { audioBlob: blob, format: 'mp3', provider: 'volcengine' };
}

async function submitCosyVoiceTTS(text, options = {}) {
  const config = getTTSConfig();
  const provider = TTS_PROVIDERS.cosyvoice;
  const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.tts, config.corsProxy);

  const headers = { 'Content-Type': 'application/json' };

  const body = {
    text,
    speaker: config.voice || provider.defaultVoice,
    speed: options.speed || 1.0,
  };
  if (options.referenceAudio) body.reference_audio = options.referenceAudio;

  const resp = await fetchWithTimeout(url, { method: 'POST', headers, body: JSON.stringify(body) }, 60000);
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`CosyVoice TTS 失败 (${resp.status}): ${errText.slice(0, 200)}`);
  }
  const blob = await resp.blob();
  return { audioBlob: blob, format: 'wav', provider: 'cosyvoice' };
}

async function submitBrowserTTS(text, options = {}) {
  return new Promise((resolve, reject) => {
    if (!('speechSynthesis' in window)) {
      reject(new Error('浏览器不支持语音合成'));
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = options.lang || 'zh-CN';
    utterance.rate = options.speed || 1.0;
    utterance.pitch = options.pitch || 1.0;

    if (options.voice) {
      const voices = window.speechSynthesis.getVoices();
      const found = voices.find(v => v.name === options.voice || v.voiceURI === options.voice);
      if (found) utterance.voice = found;
    }

    utterance.onend = () => resolve({ audioBlob: null, format: 'live', provider: 'browser' });
    utterance.onerror = (e) => reject(new Error('浏览器 TTS 失败: ' + e.error));
    window.speechSynthesis.speak(utterance);
  });
}

export async function submitTTSTask(text, options = {}) {
  const config = getTTSConfig();

  if (hasBackendProxy() && config.provider !== 'browser') {
    const backend = getBackendBaseUrl().replace(/\/+$/, '');
    const resp = await rateLimitedFetch(`${backend}/api/tts/proxy`, {
      method: 'POST',
      headers: getBackendJsonHeaders(),
      body: JSON.stringify({
        text,
        options,
        config: pickProxyConfig(config, ['provider', 'apiUrl', 'voice', 'voiceId', 'model', 'corsProxy']),
      }),
    }, 60000);
    if (!resp.ok) throw new Error(`后端 TTS 代理失败 (${resp.status})`);
    const blob = await resp.blob();
    return { audioBlob: blob, format: 'mp3', provider: config.provider };
  }

  switch (config.provider) {
    case 'elevenlabs': return submitElevenLabsTTS(text, options);
    case 'fish_audio': return submitFishAudioTTS(text, options);
    case 'xfyun': return submitXfyunTTS(text, options);
    case 'azure': return submitAzureTTS(text, options);
    case 'volcengine': return submitVolcengineTTS(text, options);
    case 'cosyvoice': return submitCosyVoiceTTS(text, options);
    case 'browser': return submitBrowserTTS(text, options);
    default: return submitBrowserTTS(text, options);
  }
}

export async function getTTSVoices(providerId) {
  const config = getTTSConfig();
  const pid = providerId || config.provider;

  switch (pid) {
    case 'elevenlabs': {
      const provider = TTS_PROVIDERS.elevenlabs;
      const headers = { 'Authorization': `Bearer ${config.apiKey}` };
      const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.voices, config.corsProxy);
      const resp = await fetchWithTimeout(url, { method: 'GET', headers }, 15000);
      if (!resp.ok) throw new Error('获取 ElevenLabs 音色列表失败');
      const data = await resp.json();
      return (data.voices || []).map(v => ({ id: v.voice_id, name: v.name, labels: v.labels }));
    }
    case 'fish_audio': {
      const provider = TTS_PROVIDERS.fish_audio;
      const headers = { 'Authorization': `Bearer ${config.apiKey}` };
      const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.voices, config.corsProxy);
      const resp = await fetchWithTimeout(url, { method: 'GET', headers }, 15000);
      if (!resp.ok) throw new Error('获取 Fish Audio 音色列表失败');
      const data = await resp.json();
      return (data.items || data || []).map(v => ({ id: v.id || v.voice_id, name: v.title || v.name }));
    }
    case 'azure': {
      const provider = TTS_PROVIDERS.azure;
      const headers = { 'Ocp-Apim-Subscription-Key': config.apiKey };
      const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.voices, config.corsProxy);
      const resp = await fetchWithTimeout(url, { method: 'GET', headers }, 15000);
      if (!resp.ok) throw new Error('获取 Azure 音色列表失败');
      const data = await resp.json();
      return data.map(v => ({ id: v.ShortName, name: `${v.DisplayName} (${v.Locale})`, gender: v.Gender, locale: v.Locale }));
    }
    case 'cosyvoice': {
      const provider = TTS_PROVIDERS.cosyvoice;
      const url = buildUrl(config.apiUrl || provider.baseUrl, provider.apiEndpoints.voices, config.corsProxy);
      const resp = await fetchWithTimeout(url, { method: 'GET' }, 15000);
      if (!resp.ok) throw new Error('获取 CosyVoice 音色列表失败');
      const data = await resp.json();
      return (data.voices || data || []).map(v => ({ id: v.id || v, name: v.name || v }));
    }
    case 'browser': {
      if (!('speechSynthesis' in window)) return [];
      const voices = window.speechSynthesis.getVoices();
      return voices.map(v => ({ id: v.voiceURI, name: `${v.name} (${v.lang})`, lang: v.lang }));
    }
    default:
      return [];
  }
}
