export const PROVIDERS = {
  runninghub: {
    id: 'runninghub',
    name: 'RunningHub',
    icon: '🚀',
    description: '云端 ComfyUI 工作流平台，支持图像/视频/音频生成',
    baseUrl: 'https://www.runninghub.cn',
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
    description: '通用 OpenAI 兼容 API 接口，支持 /v1/images/generations 格式',
    baseUrl: '',
    detectUrl: () => false,
    authType: 'bearer',
    authLabel: 'API Key',
    authPlaceholder: '输入 API Key',
    capabilities: ['text-to-image'],
    apiEndpoints: {
      textToImage: '/v1/images/generations',
    },
  },
};

export function detectProvider(url) {
  if (!url) return null;
  for (const key of Object.keys(PROVIDERS)) {
    if (key === 'generic') continue;
    if (PROVIDERS[key].detectUrl(url)) return PROVIDERS[key];
  }
  return PROVIDERS.generic;
}

export function getAllProviders() {
  return Object.values(PROVIDERS);
}

export function getProviderInfo(providerId) {
  return PROVIDERS[providerId] || PROVIDERS.generic;
}

export function detectProviderFromUrl(url) {
  return detectProvider(url);
}
