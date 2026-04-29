export const TTS_PROVIDERS = {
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
  edge_tts: {
    id: 'edge_tts',
    name: 'Edge TTS (免费)',
    icon: '🌐',
    description: '微软 Edge 浏览器 TTS 接口，免费使用，中文效果优秀',
    baseUrl: 'https://speech.platform.bing.com',
    detectUrl: (url) => /bing\.com|edge.*tts/i.test(url),
    authType: 'none',
    authLabel: '',
    authPlaceholder: '无需 API Key（免费）',
    capabilities: ['text-to-speech', 'multi-language'],
    apiEndpoints: {},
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

export function getAllTTSProviders() {
  return Object.values(TTS_PROVIDERS);
}

export function getTTSProviderInfo(providerId) {
  return TTS_PROVIDERS[providerId] || null;
}

export function detectTTSProviderFromUrl(url) {
  if (!url) return null;
  for (const key of Object.keys(TTS_PROVIDERS)) {
    if (TTS_PROVIDERS[key].detectUrl(url)) return TTS_PROVIDERS[key];
  }
  return null;
}
