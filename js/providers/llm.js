export const LLM_PROVIDERS = {
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    icon: '🔮',
    description: 'DeepSeek 大模型，性价比极高',
    baseUrl: 'https://api.deepseek.com',
    detectUrl: (url) => /deepseek/i.test(url),
    models: ['deepseek-chat', 'deepseek-reasoner'],
    defaultModel: 'deepseek-chat',
    chatEndpoint: '/v1/chat/completions',
  },
  glm: {
    id: 'glm',
    name: '智谱 GLM',
    icon: '🧠',
    description: '智谱 AI GLM-4 系列',
    baseUrl: 'https://open.bigmodel.cn/api/paas',
    detectUrl: (url) => /bigmodel|zhipu|glm/i.test(url),
    models: ['glm-4-flash', 'glm-4-plus', 'glm-4-air', 'glm-4-long'],
    defaultModel: 'glm-4-flash',
    chatEndpoint: '/v4/chat/completions',
  },
  qwen: {
    id: 'qwen',
    name: '通义千问',
    icon: '☁️',
    description: '阿里云通义千问大模型',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode',
    detectUrl: (url) => /dashscope|qwen|aliyun/i.test(url),
    models: ['qwen-turbo', 'qwen-plus', 'qwen-max', 'qwen-long'],
    defaultModel: 'qwen-turbo',
    chatEndpoint: '/v1/chat/completions',
  },
  moonshot: {
    id: 'moonshot',
    name: 'Moonshot',
    icon: '🌙',
    description: 'Kimi 大模型，长文本能力强',
    baseUrl: 'https://api.moonshot.cn',
    detectUrl: (url) => /moonshot|kimi/i.test(url),
    models: ['moonshot-v1-8k', 'moonshot-v1-32k', 'moonshot-v1-128k'],
    defaultModel: 'moonshot-v1-8k',
    chatEndpoint: '/v1/chat/completions',
  },
  openai_compat: {
    id: 'openai_compat',
    name: 'OpenAI 兼容',
    icon: '🤖',
    description: '任何 OpenAI 兼容 API（Ollama/vLLM/LocalAI 等）',
    baseUrl: 'https://api.openai.com',
    detectUrl: () => false,
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-3.5-turbo'],
    defaultModel: 'gpt-4o-mini',
    chatEndpoint: '/v1/chat/completions',
  },
  minimax: {
    id: 'minimax',
    name: 'MiniMax',
    icon: '🎯',
    description: 'MiniMax 大模型（M2.7/Text-01），国内版 api.minimaxi.com，国际版 api.minimax.io',
    baseUrl: 'https://api.minimaxi.com',
    detectUrl: (url) => /minimax/i.test(url),
    models: ['MiniMax-M2.7', 'MiniMax-M2.5', 'MiniMax-Text-01', 'abab6.5s-chat'],
    defaultModel: 'MiniMax-M2.7',
    chatEndpoint: '/v1/chat/completions',
  },
};

export function detectLlmProvider(url) {
  if (!url) return null;
  for (const key of Object.keys(LLM_PROVIDERS)) {
    if (LLM_PROVIDERS[key].detectUrl(url)) return LLM_PROVIDERS[key];
  }
  return LLM_PROVIDERS.openai_compat;
}

export function getAllLlmProviders() {
  return Object.values(LLM_PROVIDERS);
}

export function getLlmProviderInfo(providerId) {
  return LLM_PROVIDERS[providerId] || LLM_PROVIDERS.openai_compat;
}

export function detectLlmProviderFromUrl(url) {
  return detectLlmProvider(url);
}
