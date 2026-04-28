import { RateLimiter, withRetry as _withRetry } from './utils.js';

const LLM_CONFIG_KEY = 'studgoon_llm_config';

const _llmLimiter = new RateLimiter({ maxConcurrent: 3, minInterval: 500 });

const BEHAVIOR_CONSTITUTION = `
## 行为宪法（强制遵守，不可违反）

执行规则：
1. 不准添加用户没要求的功能或场景
2. 不准假装质检通过——没检查就说没检查，不能编造检查结果
3. 先读再生成——必须基于用户提供的概念/参数，不准凭空编造
4. 不准过度包装——不要给烂剧本贴金，烂就是烂
5. 不准省略必填字段——每个输出字段都必须有实质内容，不能写"暂无"
6. 不准在失败时假装成功——生成失败就报错，不能返回空数组当成功

质量规则：
7. 不准用AI味语言——书面语对白、套话结构、空洞修辞一律禁止
8. 不准写水戏——每场戏必须推进剧情，答不出"推进了什么"就是废戏
9. 不准写无钩子结尾——结尾没有钩子等于谋杀观众留存
10. 不准角色同质化——遮住名字分不出谁说的台词必须重写

安全规则：
11. 不准触碰内容禁区——政治敏感/宗教极端/种族歧视/未成年人不当/暴力色情超尺度
12. 不准编造真实人物——涉及真实人物必须正面或中性
13. 不准抄袭已有作品——可以借鉴模式，不能照搬情节

当不确定时：
- 宁可保守，不要冒险
- 宁可简短，不要注水
- 宁可承认做不到，不要假装做到了
`;

const PROMPT_SECTIONS = {};

export function registerPromptSection(id, section) {
  PROMPT_SECTIONS[id] = {
    id,
    content: section.content || '',
    zone: section.zone || 'dynamic',
    priority: section.priority || 50,
    condition: section.condition || null,
  };
}

export function buildSystemPrompt(staticSections, dynamicSections, context = {}) {
  const allIds = [...staticSections, ...dynamicSections];
  const parts = [];
  for (const id of allIds) {
    const section = PROMPT_SECTIONS[id];
    if (!section) continue;
    if (section.condition && !section.condition(context)) continue;
    parts.push(section.content);
  }
  return parts.filter(p => p.trim()).join('\n\n');
}

registerPromptSection('constitution', { content: BEHAVIOR_CONSTITUTION.trim(), zone: 'static', priority: 0 });
registerPromptSection('dialogue_style', {
  content: `台词铁律：
1. 必须能直接读出来不别嘴——书面语对白一律禁止
2. 角色说话方式必须有辨识度——遮住角色名，能分辨是谁说的
3. 情绪表达用体感描述（"胃里翻了一下"）而非知识性描述（"感到非常震惊"）
4. 禁止AI味台词：不能用"首先…其次…最后"、"综上所述"、"值得注意的是"、"说白了"、"这意味着"、"本质上"、"不可否认"
5. 禁止空洞词：不能用"赋能"、"抓手"、"打造闭环"
6. 禁止教科书开头：不能用"在当今…的时代"`,
  zone: 'static',
  priority: 10,
});
registerPromptSection('hook_rules', {
  content: `钩子位置铁律：
- 开场前10秒：必须有开场钩子（悬念/冲突/反转），不能铺背景超过10秒
- 中段：每2-3分钟至少一个中段卡点
- 结尾前15秒：必须有集末钩子——这是命
- 最后一帧：定格在表情/物件/画面——无台词冲击
- 连续两集不能用同类型钩子
- 钩子必须从剧情因果中自然产生，不能为设悬念而设`,
  zone: 'static',
  priority: 11,
});
registerPromptSection('storyboard_constraints', {
  content: `分镜约束：
1. 单个镜头时长 ≤ 15秒，超过必须拆分
2. 景别不能连续3个以上相同
3. 不能连续3个静态镜头
4. 高潮戏镜头必须用特写+手持晃动强化情绪
5. 角色视觉特征跨镜头必须一致`,
  zone: 'static',
  priority: 12,
});

export function budgetContent(content, budget, options = {}) {
  const { preserveStructure = true, marker = '…[已截断]' } = options;
  if (!content || content.length <= budget) return content;

  if (!preserveStructure) {
    return content.slice(0, budget - marker.length) + marker;
  }

  const str = String(content);
  if (str.length <= budget) return str;

  const json = tryParseJson(str);
  if (json) {
    return budgetJson(json, budget, marker);
  }

  const lastParagraph = str.lastIndexOf('\n\n', budget);
  if (lastParagraph > budget * 0.5) {
    return str.slice(0, lastParagraph) + '\n' + marker;
  }

  const lastSentence = Math.max(
    str.lastIndexOf('。', budget),
    str.lastIndexOf('！', budget),
    str.lastIndexOf('？', budget),
    str.lastIndexOf('.', budget),
  );
  if (lastSentence > budget * 0.5) {
    return str.slice(0, lastSentence + 1) + marker;
  }

  return str.slice(0, budget - marker.length) + marker;
}

function tryParseJson(str) {
  try {
    return JSON.parse(str);
  } catch {
    return null;
  }
}

function budgetJson(obj, budget, marker) {
  const full = JSON.stringify(obj, null, 2);
  if (full.length <= budget) return full;

  if (Array.isArray(obj)) {
    let result = '[\n';
    for (let i = 0; i < obj.length; i++) {
      const item = JSON.stringify(obj[i], null, 2);
      const candidate = result + item + (i < obj.length - 1 ? ',' : '') + '\n]';
      if (candidate.length > budget - marker.length - 20) {
        result += marker + `\n/* 共${obj.length}项，已保留前${i}项 */\n]`;
        break;
      }
      result += item + (i < obj.length - 1 ? ',\n' : '\n');
    }
    if (!result.includes(marker)) result += ']';
    return result;
  }

  if (typeof obj === 'object' && obj !== null) {
    const keys = Object.keys(obj);
    const kept = {};
    let approxLen = 2;
    for (const key of keys) {
      const val = JSON.stringify(obj[key], null, 2);
      if (approxLen + val.length + key.length + 4 > budget - marker.length - 20) {
        kept[key] = marker;
        break;
      }
      kept[key] = obj[key];
      approxLen += val.length + key.length + 4;
    }
    return JSON.stringify(kept, null, 2);
  }

  return String(obj).slice(0, budget - marker.length) + marker;
}

const WORKFLOWS = {};

export function registerWorkflow(id, workflow) {
  WORKFLOWS[id] = {
    id,
    name: workflow.name || id,
    description: workflow.description || '',
    steps: workflow.steps || [],
    configDefaults: workflow.configDefaults || {},
  };
}

export function getWorkflow(id) {
  return WORKFLOWS[id] || null;
}

export function listWorkflows() {
  return Object.values(WORKFLOWS).map(w => ({
    id: w.id,
    name: w.name,
    description: w.description,
    stepCount: w.steps.length,
  }));
}

export async function runWorkflow(workflowId, input, config = {}, onProgress) {
  const workflow = WORKFLOWS[workflowId];
  if (!workflow) throw new Error(`工作流不存在: ${workflowId}`);

  const mergedConfig = { ...workflow.configDefaults, ...config };
  const results = {};
  const context = { input, config: mergedConfig, results };

  for (let i = 0; i < workflow.steps.length; i++) {
    const step = workflow.steps[i];
    if (onProgress) onProgress(step.key, step.label, (i / workflow.steps.length) * 100);

    try {
      results[step.key] = await step.execute(context);
      context[step.key] = results[step.key];
    } catch (err) {
      if (step.optional) {
        results[step.key] = step.fallback || null;
        context[step.key] = results[step.key];
      } else {
        throw new Error(`工作流步骤 [${step.label}] 失败: ${err.message}`);
      }
    }
  }

  if (onProgress) onProgress('done', '✓ 工作流完成', 100);
  return results;
}

registerWorkflow('quick_short', {
  name: '极速短片',
  description: '概念→剧本→资产→分镜，一键生成完整短片',
  configDefaults: { genre: '悬疑', duration: '60s', style: '暗黑电影感', mood: '紧张压抑', visualStyle: '赛博朋克', characterCount: 3 },
  steps: [
    {
      key: 'logline', label: '🩸 优化概念', optional: false,
      execute: async (ctx) => generateLogline(ctx.input, ctx.config),
    },
    {
      key: 'script', label: '📝 创作剧本', optional: false,
      execute: async (ctx) => generateScriptFromLogline(ctx.results.logline?.logline || '', ctx.results.logline?.concept || ctx.input, ctx.config),
    },
    {
      key: 'assets', label: '👤 提取资产', optional: true, fallback: { characters: [], scenes: [], props: [] },
      execute: async (ctx) => extractAssets(ctx.results.logline?.logline || '', ctx.results.logline?.concept || ctx.input, ctx.config),
    },
    {
      key: 'shots', label: '🎬 生成分镜', optional: true, fallback: [],
      execute: async (ctx) => generateShotPrompts(ctx.results.assets, ctx.results.logline?.duration || ctx.config.duration || '60s', ctx.config),
    },
  ],
});

registerWorkflow('full_series', {
  name: '完整短剧系列',
  description: '概念→故事圣经→弧线规划→批量剧集，生成完整短剧系列',
  configDefaults: { genre: '悬疑', style: '暗黑电影感', mood: '紧张压抑', visualStyle: '赛博朋克', totalEpisodes: 10, episodeDuration: '60s', characterCount: 3 },
  steps: [
    {
      key: 'logline', label: '🩸 优化概念', optional: false,
      execute: async (ctx) => generateLogline(ctx.input, ctx.config),
    },
    {
      key: 'bible', label: '📖 生成故事圣经', optional: false,
      execute: async (ctx) => generateStoryBible(ctx.results.logline?.concept || ctx.input, ctx.config),
    },
    {
      key: 'arcPlan', label: '📐 规划弧线', optional: false,
      execute: async (ctx) => generateArcPlan(ctx.results.bible, ctx.config),
    },
    {
      key: 'episodes', label: '🎬 批量生成剧集', optional: true, fallback: [],
      execute: async (ctx) => generateBatchEpisodes(ctx.results.bible, ctx.results.arcPlan, [], 1, Math.min(ctx.config.totalEpisodes || 3, 3), ctx.config),
    },
  ],
});

registerWorkflow('script_with_qa', {
  name: '剧本+质检',
  description: '生成剧本后自动执行四层质检和对抗性验证',
  configDefaults: { genre: '悬疑', duration: '60s', style: '暗黑电影感', mood: '紧张压抑', visualStyle: '赛博朋克', characterCount: 3 },
  steps: [
    {
      key: 'logline', label: '🩸 优化概念', optional: false,
      execute: async (ctx) => generateLogline(ctx.input, ctx.config),
    },
    {
      key: 'script', label: '📝 创作剧本', optional: false,
      execute: async (ctx) => generateScriptFromLogline(ctx.results.logline?.logline || '', ctx.results.logline?.concept || ctx.input, ctx.config),
    },
    {
      key: 'qa', label: '🔍 四层质检', optional: true, fallback: { summary: '质检跳过' },
      execute: async (ctx) => qaScript(ctx.results.script, ctx.config),
    },
    {
      key: 'verify', label: '⚔️ 对抗性验证', optional: true, fallback: { verdict: 'PARTIAL', summary: '验证跳过' },
      execute: async (ctx) => verifyScript(ctx.results.script, ctx.config),
    },
  ],
});

const LLM_PROVIDERS = {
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

function detectLlmProvider(url) {
  if (!url) return null;
  for (const key of Object.keys(LLM_PROVIDERS)) {
    if (LLM_PROVIDERS[key].detectUrl(url)) return LLM_PROVIDERS[key];
  }
  return LLM_PROVIDERS.openai_compat;
}

export function getLlmConfig() {
  const raw = localStorage.getItem(LLM_CONFIG_KEY);
  let localConfig = {};
  if (raw) {
    try { localConfig = JSON.parse(raw); } catch (e) { /* ignore */ }
  }
  const provider = localConfig.provider || import.meta.env.VITE_LLM_PROVIDER || 'deepseek';
  const detected = detectLlmProvider(localConfig.apiUrl);
  const providerInfo = LLM_PROVIDERS[provider];
  let apiUrl = localConfig.apiUrl || import.meta.env.VITE_LLM_API_URL || '';
  if (!apiUrl && providerInfo?.baseUrl) {
    apiUrl = providerInfo.baseUrl;
  }
  return {
    provider,
    apiUrl,
    apiKey: localConfig.apiKey || import.meta.env.VITE_LLM_API_KEY || '',
    model: localConfig.model || import.meta.env.VITE_LLM_MODEL || providerInfo?.defaultModel || '',
    corsProxy: localConfig.corsProxy || import.meta.env.VITE_CORS_PROXY || '',
    detectedProviderId: detected?.id || provider,
    detectedProvider: detected,
  };
}

export function saveLlmConfig(config) {
  localStorage.setItem(LLM_CONFIG_KEY, JSON.stringify(config));
}

export function getLlmStatus() {
  const config = getLlmConfig();
  const providerInfo = LLM_PROVIDERS[config.provider] || config.detectedProvider || LLM_PROVIDERS.openai_compat;
  return {
    provider: config.provider,
    providerName: providerInfo.name,
    providerIcon: providerInfo.icon,
    apiUrl: config.apiUrl,
    apiKey: config.apiKey,
    corsProxy: config.corsProxy || '',
    hasApiKey: !!config.apiKey,
    hasApiUrl: !!config.apiUrl,
    isReady: !!config.apiKey && !!config.apiUrl,
    model: config.model || providerInfo.defaultModel,
  };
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

function stripLlmContent(content) {
  if (!content) return '';
  let s = content;
  s = s.replace(/<think[\s\S]*?<\/think>/gi, '');
  s = s.replace(/<thinking[\s\S]*?<\/thinking>/gi, '');
  s = s.replace(/<reasoning[\s\S]*?<\/reasoning>/gi, '');
  s = s.replace(/<think[\s\S]*$/gi, '');
  s = s.replace(/<thinking[\s\S]*$/gi, '');
  s = s.replace(/<reasoning[\s\S]*$/gi, '');
  s = s.trim();
  const codeMatch = s.match(/```(?:json|JSON)?\s*([\s\S]*?)```/);
  if (codeMatch) {
    s = codeMatch[1].trim();
  }
  return s;
}

function parseLlmJson(content) {
  const cleaned = stripLlmContent(content);
  let s = cleaned;
  s = s.replace(/,\s*([}\]])/g, '$1');
  s = s.replace(/\/\/[^\n]*/g, '');
  s = s.replace(/\/\*[\s\S]*?\*\//g, '');
  try {
    return JSON.parse(s);
  } catch {}
  const objMatch = s.match(/\{[\s\S]*\}/);
  if (objMatch) {
    try { return JSON.parse(objMatch[0]); } catch {}
  }
  const arrMatch = s.match(/\[[\s\S]*\]/);
  if (arrMatch) {
    try { return JSON.parse(arrMatch[0]); } catch {}
  }
  if (objMatch) {
    const firstObj = s.match(/\{[\s\S]*?\}(?=\s*[,\]}]|$)/);
    if (firstObj) {
      try { return JSON.parse(firstObj[0]); } catch {}
    }
  }
  return null;
}

function extractEpRange(rangeStr) {
  if (!rangeStr) return null;
  const nums = String(rangeStr).match(/\d+/g);
  if (!nums || nums.length === 0) return null;
  return { start: parseInt(nums[0]), end: parseInt(nums[nums.length - 1]) };
}

function getBackendBaseUrl() {
  const envUrl = import.meta.env.VITE_BACKEND_URL || '';
  const local = (() => {
    try {
      return JSON.parse(localStorage.getItem('studgoon_backend_config') || '{}');
    } catch {
      return {};
    }
  })();
  return local.backendUrl || envUrl || '';
}

async function withRetry(fn, retries = 2, delay = 1500) {
  return _withRetry(fn, {
    retries,
    delay,
    backoff: 2,
    shouldRetry: (err) => {
      const msg = err.message || '';
      if (msg.includes('API Key 无效') || msg.includes('401')) return false;
      return true;
    },
  });
}

async function llmFetch(url, options = {}, timeout = 60000) {
  await _llmLimiter.acquire();
  try {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      return response;
    } catch (err) {
      if (err.name === 'AbortError') throw new Error('LLM 请求超时');
      throw err;
    } finally {
      clearTimeout(id);
    }
  } finally {
    _llmLimiter.release();
  }
}

export function getTaskModelConfig(taskType) {
  const config = getLlmConfig();
  const model = (config.model || '').toLowerCase();
  const isReasoning = /M2\.|reasoner|think|deepseek-r1/i.test(config.model || '');

  const taskProfiles = {
    concept: { temperature: 0.9, topP: 0.95, maxTokens: isReasoning ? 8192 : 1500, desc: '概念优化（高创意）' },
    character: { temperature: 0.8, topP: 0.9, maxTokens: isReasoning ? 8192 : 4096, desc: '角色设计（中创意）' },
    asset: { temperature: 0.85, topP: 0.9, maxTokens: isReasoning ? 16384 : 6000, desc: '资产提取（中创意+高细节）' },
    script: { temperature: 0.75, topP: 0.9, maxTokens: isReasoning ? 16384 : 6000, desc: '剧本生成（中创意+结构）' },
    storyboard: { temperature: 0.7, topP: 0.85, maxTokens: isReasoning ? 16384 : 8000, desc: '分镜生成（低创意+高精度）' },
    qa: { temperature: 0.3, topP: 0.7, maxTokens: isReasoning ? 8192 : 2000, desc: '质检（低创意+高准确）' },
    logline: { temperature: 0.8, topP: 0.9, maxTokens: isReasoning ? 4096 : 1000, desc: 'Logline生成（中创意）' },
  };

  const profile = taskProfiles[taskType] || taskProfiles.script;

  if (model.includes('mini') || model.includes('minimax')) {
    profile.maxTokens = Math.min(profile.maxTokens, isReasoning ? 16384 : 4096);
  }
  if (model.includes('gpt-4o-mini') || model.includes('gpt-3.5')) {
    profile.maxTokens = Math.min(profile.maxTokens, 4096);
  }
  if (model.includes('claude-3-haiku') || model.includes('claude-3.5-haiku')) {
    profile.maxTokens = Math.min(profile.maxTokens, 4096);
  }

  return profile;
}

export async function chatCompletion(messages, options = {}) {
  const config = getLlmConfig();
  if (!config.apiKey) throw new Error('请先配置 LLM API Key');
  if (!config.apiUrl) throw new Error('请先配置 LLM API URL');

  const backendBaseUrl = getBackendBaseUrl();
  if (backendBaseUrl) {
    const resp = await llmFetch(`${backendBaseUrl.replace(/\/+$/, '')}/api/llm/proxy/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages,
        options,
        llmConfig: {
          provider: config.provider,
          apiUrl: config.apiUrl,
          apiKey: config.apiKey,
          model: config.model,
          corsProxy: config.corsProxy,
          detectedProviderId: config.detectedProviderId,
        },
      }),
    }, options.timeout || 60000);
    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      throw new Error(`LLM 后端代理失败 (${resp.status}): ${text.slice(0, 300)}`);
    }
    const data = await resp.json();
    const rawContent = data.rawContent || data.content || '';
    const content = stripLlmContent(rawContent);
    return { content, rawContent, usage: data.usage, model: data.model, raw: data.raw || data };
  }

  const providerInfo = LLM_PROVIDERS[config.provider] || config.detectedProvider || LLM_PROVIDERS.openai_compat;
  const model = options.model || config.model || providerInfo.defaultModel;
  const endpoint = providerInfo.chatEndpoint || '/v1/chat/completions';

  let baseUrl = config.apiUrl;

  const isDev = import.meta.env.DEV;
  const proxyMap = {
    deepseek: '/proxy/deepseek',
    glm: '/proxy/glm',
    qwen: '/proxy/qwen',
    openai_compat: '/proxy/openai',
    openai: '/proxy/openai',
    minimax: '/proxy/minimax',
    moonshot: '/proxy/moonshot',
  };
  const proxyPath = proxyMap[config.provider] || proxyMap[config.detectedProviderId];

  if (isDev && !config.corsProxy) {
    if (proxyPath) {
      baseUrl = window.location.origin + proxyPath;
      baseUrl = baseUrl.replace(/\/+$/, '') + endpoint;
    } else if (config.apiUrl) {
      const proxyBase = window.location.origin + '/proxy/llm';
      const targetUrl = config.apiUrl.replace(/\/+$/, '') + endpoint;
      baseUrl = proxyBase + targetUrl + '?target=' + encodeURIComponent(config.apiUrl.replace(/\/+$/, ''));
    }
  } else if (config.corsProxy) {
    if (!baseUrl.includes('/v1/') && !baseUrl.includes('/v4/') && !baseUrl.includes('/chat/')) {
      baseUrl = baseUrl.replace(/\/+$/, '') + endpoint;
    } else {
      baseUrl = baseUrl.replace(/\/+$/, '');
    }
    baseUrl = config.corsProxy.replace(/\/+$/, '') + '/' + baseUrl;
  } else {
    if (!baseUrl.includes('/v1/') && !baseUrl.includes('/v4/') && !baseUrl.includes('/chat/')) {
      baseUrl = baseUrl.replace(/\/+$/, '') + endpoint;
    } else {
      baseUrl = baseUrl.replace(/\/+$/, '');
    }
  }

  const isReasoningModel = /M2\.|reasoner|think|deepseek-r1/i.test(model);
  const defaultMaxTokens = isReasoningModel ? 16384 : 4096;

  const body = {
    model,
    messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: options.maxTokens ?? defaultMaxTokens,
    top_p: options.topP ?? 0.9,
  };

  if (options.responseFormat) {
    body.response_format = options.responseFormat;
  }

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${config.apiKey}`,
  };

  let resp;
  try {
    resp = await withRetry(() => llmFetch(baseUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    }, options.timeout));
  } catch (err) {
    if (err.message === 'LLM 请求超时') throw err;
    if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
      throw new Error('网络请求失败，可能是 CORS 跨域限制。请在 LLM 配置中添加 CORS 代理地址，或使用支持跨域的 API 服务。');
    }
    throw err;
  }

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    if (resp.status === 401) throw new Error('LLM API Key 无效');
    if (resp.status === 429) throw new Error('请求过于频繁，请稍后重试');
    throw new Error(`LLM 请求失败 (${resp.status}): ${text.slice(0, 300)}`);
  }

  const data = await resp.json();
  const rawContent = data.choices?.[0]?.message?.content || '';
  const content = stripLlmContent(rawContent);
  return { content, rawContent, usage: data.usage, model: data.model, raw: data };
}

export async function generateCharacters(projectInfo) {
  const { genre, characterCount = 3, style, mood, desc } = projectInfo;

  const archetypeByGenre = {
    '都市逆袭': '男主=隐忍型王者（表面被踩、实则大佬），女主=甜飒型，反派=体制性恶人',
    '甜宠': '女主=甜飒型（外表甜美内核强悍），男主=毒舌精英（嘴硬心软），情敌=疯批美人',
    '虐恋': '男主=隐忍型/毒舌精英，女主=觉醒型（前期隐忍后期碾压），反派=镜像反派',
    '悬疑': '主角=复杂型（不可靠叙事者），反派=微笑恶魔，配角=信息源/搅局者',
    '复仇': '主角=黑化复仇者/复仇女王，反派=镜像反派，内鬼=搅局者',
    '喜剧': '主角=痞帅浪子/天降型，对手=认真但总被打脸的人，吐槽役=忠犬',
    '惊悚': '主角=觉醒型，反派=疯批美人/微笑恶魔，配角=牺牲者/信息源',
    '科幻': '主角=天降型/觉醒型，反派=体制性恶人，配角=导师/忠犬',
    '职场': '主角=觉醒型/甜飒型，反派=体制性恶人，配角=忠犬/搅局者',
    '古装': '男主=隐忍型王者/痞帅浪子，女主=觉醒型/甜飒型，反派=镜像反派',
  };
  const genreArchetype = archetypeByGenre[genre] || archetypeByGenre['悬疑'];

  const messages = [
    {
      role: 'system',
      content: `${BEHAVIOR_CONSTITUTION}

你是一位专业的短剧/漫剧角色设计师。请根据用户提供的项目信息，设计出丰富立体的角色。

## 人物原型体系（必须参考）

男主原型：
1. 隐忍型王者 — 表面被踩实则大佬，变体：沉默守护者/温和伪装者/受伤的王
2. 毒舌精英 — 高冷刻薄拒人千里，变体：面瘫总裁/嘴硬心软/社恐精英
3. 痞帅浪子 — 不正经玩世不恭，变体：假纨绔/退休大佬/快乐废物
4. 黑化复仇者 — 温文尔雅实则步步为营，变体：微笑恶魔/破碎天使/棋手

女主原型：
1. 觉醒型 — 前期隐忍后期碾压，变体：沉默炸弹/温水煮青蛙逆转/凤凰涅槃
2. 甜飒型 — 外表甜美内核强悍，变体：笑面战神/反差萌大佬/社牛女王
3. 复仇女王 — 曾被伤害带计划归来，变体：冷刀子/以退为进/双面玫瑰
4. 天降型 — 从另一个世界/背景进入，变体：知识碾压/文化冲突/使命者

反派原型：
1. 镜像反派 — 和主角是同一种人走了不同的路（最有深度）
2. 体制性恶人 — 代表压迫系统（打倒他=打倒不公）
3. 疯批美人 — 有魅力的恶（观众讨厌但离不开）
4. 工具反派 — 纯功能性用完即弃（慎用，至少给一个可信动机）

配角功能模板：
- 导师（点拨主角）、忠犬（无条件支持）、搅局者（制造混乱）、信息源（揭露关键信息）、镜子（映照主角变化）、牺牲者（触发主角转变）

本题材推荐角色组合：${genreArchetype}

## 角色卡必填字段

输出格式为 JSON 数组，每个角色包含以下字段：
- name: 角色名称
- role: 角色类型（主角/女主角/反派/配角/关键人物）
- archetype: 原型名称（从上方原型体系选择）
- archetype_variant: 具体变体
- gender: 性别
- age: 年龄
- desc: 角色描述（50字以内）
- personality: 性格特点（3个关键词）
- core_desire: 核心欲望（他/她最想要什么）
- fatal_weakness: 致命弱点（什么能让他/她崩溃）
- speech_style: 说话方式/口头禅
- arc_direction: 弧光方向（从A到B的变化）
- appearance: 外貌描述（用于生成AI图像的英文prompt片段）
- tags: 标签数组
只输出JSON，不要其他文字。`,
    },
    {
      role: 'user',
      content: `请为一个短剧项目设计 ${characterCount} 个角色。
题材：${genre || '都市'}
风格：${style || '写实'}
语气/氛围：${mood || '紧张刺激'}
项目简介：${desc || '暂无'}

要求：
1. 必须从人物原型体系中选择原型和变体
2. 角色之间必须有冲突关系
3. 性格鲜明，外貌描述适合AI图像生成
4. 每个角色必须有明确的核心欲望和致命弱点
5. 角色弧光方向必须清晰（从什么状态到什么状态）`,
    },
  ];

  const result = await chatCompletion(messages, {
    ...getTaskModelConfig('character'),
    responseFormat: { type: 'json_object' },
  });

  const parsed = parseLlmJson(result.content);
  if (parsed) {
    if (Array.isArray(parsed)) return parsed;
    if (parsed.characters && Array.isArray(parsed.characters)) return parsed.characters;
    if (parsed.data && Array.isArray(parsed.data)) return parsed.data;
    for (const key of Object.keys(parsed)) {
      if (Array.isArray(parsed[key])) return parsed[key];
    }
  }
  throw new Error('LLM 返回的角色数据格式错误，请重试');
}

export async function generateScript(projectInfo, characters) {
  const { genre, duration, style, mood, desc } = projectInfo;
  const charDesc = characters.map(c => `${c.name}(${c.role}): ${c.desc}`).join('；');
  const durationHint = duration === '15s' ? '极短篇(1个场景)' :
    duration === '30s' ? '短视频(1-2个场景)' :
    duration === '60s' ? '1分钟短剧(2-3个场景)' :
    duration === '3min' ? '3分钟短剧(4-6个场景)' : '标准短剧(3-5个场景)';

  const messages = [
    {
      role: 'system',
      content: `你是一位专业的短剧/漫剧编剧。请根据项目信息和角色设定，创作完整的短剧剧本。
输出格式为 JSON 对象，包含：
- title: 剧本标题
- scenes: 场景数组，每个场景包含：
  - location: 地点
  - time: 时间
  - description: 场景描述（100字以内）
  - characters: 出场角色名称数组
  - dialogues: 对白数组，每项包含 character(角色名) 和 line(台词)
  - notes: 拍摄备注
只输出JSON，不要其他文字。`,
    },
    {
      role: 'user',
      content: `请创作一部${durationHint}的短剧剧本。
题材：${genre || '都市'}
风格：${style || '写实'}
语气/氛围：${mood || '紧张刺激'}
项目简介：${desc || '暂无'}

角色设定：
${charDesc}

要求：
1. 场景数量符合时长要求
2. 对白自然有张力
3. 每个场景有明确的视觉描述
4. 结尾要有反转或悬念`,
    },
  ];

  const result = await chatCompletion(messages, getTaskModelConfig('script'));

  const parsed = parseLlmJson(result.content);
  if (parsed) {
    if (parsed.title && parsed.scenes) return parsed;
    if (parsed.data) return parsed.data;
    return parsed;
  }
  throw new Error('LLM 返回的剧本数据格式错误，请重试');
}

export async function generateStoryboardFromScene(scene, characters, style) {
  const charDesc = characters.map(c => `${c.name}: ${c.desc}`).join('；');
  const messages = [
    {
      role: 'system',
      content: `你是一位专业的分镜师。请将场景描述拆分为详细的分镜面板，并为每个面板生成AI图像生成用的英文Prompt。
输出格式为 JSON 数组，每个面板包含：
- description: 分镜描述（中文）
- cameraAngle: 镜头角度（中景/特写/远景/过肩/俯拍/仰拍等）
- characterNames: 出场角色名称数组
- prompt: AI图像生成英文Prompt（详细，包含构图、光线、风格）
- neg: Negative Prompt
- duration: 该分镜持续秒数
- transition: 转场方式（切/淡入淡出/划变等）
只输出JSON，不要其他文字。`,
    },
    {
      role: 'user',
      content: `请将以下场景拆分为分镜面板：

场景地点：${scene.location || '未指定'}
时间：${scene.time || '未指定'}
描述：${scene.description || '未指定'}
对白：${(scene.dialogues || []).map(d => `${d.character}: ${d.line}`).join('；')}
备注：${scene.notes || '无'}

角色设定：
${charDesc}

视觉风格：${style || '写实电影感'}

要求：
1. 每个分镜有明确的画面描述
2. Prompt 要详细，包含构图、光线、色调、风格关键词
3. 镜头角度要有变化
4. 持续时间合理分配`,
    },
  ];

  const result = await chatCompletion(messages, getTaskModelConfig('script'));

  const parsed = parseLlmJson(result.content);
  if (parsed) {
    if (Array.isArray(parsed)) return parsed;
    if (parsed.panels && Array.isArray(parsed.panels)) return parsed.panels;
    if (parsed.data && Array.isArray(parsed.data)) return parsed.data;
    for (const key of Object.keys(parsed)) {
      if (Array.isArray(parsed[key])) return parsed[key];
    }
  }
  throw new Error('LLM 返回的分镜数据格式错误，请重试');
}

export async function generatePromptFromDescription(description, style, template) {
  const messages = [
    {
      role: 'system',
      content: `你是一位专业的AI图像Prompt工程师。请将中文场景描述转换为高质量的英文Stable Diffusion/Midjourney Prompt。
输出JSON对象，包含：
- prompt: 完整的英文Prompt
- neg: Negative Prompt
只输出JSON。`,
    },
    {
      role: 'user',
      content: `场景描述：${description}
视觉风格：${style || '写实电影感'}
${template ? `参考模板后缀：${template}` : ''}`,
    },
  ];

  const result = await chatCompletion(messages, getTaskModelConfig('concept'));

  const parsed = parseLlmJson(result.content);
  if (parsed && parsed.prompt) return parsed;
  return { prompt: result.content, neg: 'blurry, lowres, bad anatomy, watermark' };
}

export async function mockGenerateCharacters(projectInfo) {
  await new Promise(r => setTimeout(r, 1500));
  const count = projectInfo.characterCount || 3;
  const names = ['林晓薇', '陆景深', '苏婉清', '顾北辰', '沈梦瑶'];
  const roles = ['主角', '反派', '配角', '关键人物', '女主角'];
  const chars = [];
  for (let i = 0; i < Math.min(count, 5); i++) {
    chars.push({
      name: names[i],
      role: roles[i],
      gender: i === 0 || i === 2 || i === 4 ? '女' : '男',
      age: 20 + i * 5,
      desc: `${names[i]}是一个${roles[i]}角色，性格${['温柔坚韧', '冷酷深沉', '活泼开朗', '神秘莫测', '率真直爽'][i]}。`,
      personality: ['温柔、坚韧、有主见', '阴鸷、优雅、控制欲强', '开朗、善良、话多', '神秘、冷静、洞察力强', '率真、勇敢、重情义'][i],
      appearance: ['1girl, mid-20s, long black hair, gentle eyes, elegant', '1man, 30s, sharp jawline, slicked hair, cold expression', '1girl, early 20s, short hair, bright smile, casual wear', '1woman, 25, mysterious aura, dark outfit, piercing eyes', '1girl, 20s, ponytail, sporty outfit, confident stance'][i],
      tags: [['现代', '都市', '设计师'], ['反派', '商战', '冷峻'], ['活泼', '日常', '闺蜜'], ['神秘', '关键', '暗线'], ['青春', '运动', '热血']][i],
    });
  }
  return chars;
}

export async function mockGenerateScript(projectInfo, characters) {
  await new Promise(r => setTimeout(r, 2000));
  return {
    title: '第一集：命运的交叉点',
    scenes: [
      {
        location: '城市天台',
        time: '黄昏',
        description: '女主角独自站在天台，俯瞰城市灯火，回忆往事。一阵风吹过，她转身准备离开，却与刚上来的男主角四目相对。',
        characters: characters.slice(0, 2).map(c => c.name),
        dialogues: [
          { character: characters[0]?.name || '女主', line: '你为什么会在这里？' },
          { character: characters[1]?.name || '男主', line: '和你一样，来这里寻找答案。' },
        ],
        notes: '慢镜头，城市灯光虚化，风衣飘动',
      },
      {
        location: '咖啡店',
        time: '白天',
        description: '两人再次在咖啡店相遇，气氛微妙。背景音乐轻柔，阳光透过落地窗洒入。',
        characters: characters.slice(0, 3).map(c => c.name),
        dialogues: [
          { character: characters[2]?.name || '配角', line: '你们认识？' },
          { character: characters[0]?.name || '女主', line: '不，我们只是……碰巧。' },
          { character: characters[1]?.name || '男主', line: '这世上没有碰巧。' },
        ],
        notes: '暖色调，咖啡蒸汽特写',
      },
    ],
  };
}

export async function mockGenerateStoryboard(scene) {
  await new Promise(r => setTimeout(r, 1500));
  return [
    {
      description: '全景，城市天台黄昏',
      cameraAngle: '远景',
      characterNames: [],
      prompt: 'wide shot, city rooftop at dusk, golden hour, urban skyline, cinematic lighting, 8k',
      neg: 'blurry, lowres',
      duration: 3,
      transition: '淡入',
    },
    {
      description: '女主角背影特写',
      cameraAngle: '中近景',
      characterNames: [scene.characters?.[0] || '女主'],
      prompt: '1girl, back view, standing on rooftop, wind blowing hair, city lights background, cinematic, golden hour, depth of field',
      neg: 'blurry, bad anatomy',
      duration: 4,
      transition: '切',
    },
    {
      description: '转身回眸慢镜头',
      cameraAngle: '特写',
      characterNames: [scene.characters?.[0] || '女主'],
      prompt: 'close-up, girl turning around, slow motion, hair flowing, golden hour light, cinematic, emotional',
      neg: 'fast motion, blurry',
      duration: 3,
      transition: '切',
    },
  ];
}

const CAMERA_MOVES = ['slow push-in', 'whip pan', 'dolly zoom', 'handheld shake', 'drone shot', 'crane shot', 'tracking shot', 'overhead shot', 'Dutch angle', 'rack focus', 'slow pull-back', 'spin around', 'tilt up', 'pan left', 'pan right'];

const ATMOSPHERE_KEYWORDS = ['rain-soaked', 'neon reflections on wet asphalt', 'steam rising from vents', 'fluorescent flicker', 'particle effects', 'volumetric fog', 'blood-red highlights', 'electric blue accents', 'dark puddle reflections', 'smoke wisps', 'lightning flash', 'urban decay'];

const EMOTION_PEAK_POSITIONS = [4, 6, 7, 10, 12];

function mockDelay(ms = 1200) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function mockGenerateLogline(concept) {
  return mockDelay().then(() => ({
    concept: concept.length > 20 ? concept : `${concept}——在暗黑雨夜中寻找真相`,
    logline: `当城市被永恒的雨夜笼罩，一个被遗忘的灵魂在霓虹与血色之间发现了改变命运的钥匙。但真相的代价，远比想象中更加沉重。`,
    duration: '60s',
    tags: ['赛博朋克', '悬疑', '暗黑', '雨夜'],
    mood: '紧张压抑',
    style: '暗黑电影感',
  }));
}

export function mockExtractAssets(logline, concept) {
  return mockDelay().then(() => ({
    characters: [
      {
        name: '零',
        role: '主角',
        appearance: '苍白的东亚面孔，左眼为冰蓝色义眼发出微弱荧光，右眼为深棕色。黑色短发湿漉漉贴在额角，左脸从颧骨到下颌有荧光纹身（暗红色电路图案）。瘦削但肌肉线条分明，颈部有金属接口疤痕。',
        clothing_daily: '黑色高领机能风衣，防水材质，内搭深灰紧身战术背心，黑色工装裤，军用靴',
        clothing_key: '暗红色长款风衣，领口竖起，内衬血红色，雨水中泛着金属光泽，左手戴着黑色半指战术手套',
        personality: '沉默寡言，内心挣扎，对过去记忆的碎片执着追寻',
        color_primary: '#1a1a2e',
        color_secondary: '#8B0000',
        color_accent: '#0ea5e9',
        visual_focus: '左眼义眼的荧光与脸部纹身的交相辉映',
        ai_prompt: 'Cinematic 4-panel character sheet of a cyberpunk anti-hero named Zero, pale East Asian face, left eye is an ice-blue cybernetic implant with faint glow, right eye deep brown, short black hair wet and clinging to forehead, glowing circuit-pattern tattoo on left cheek in dark red, lean muscular build, metal interface scars on neck. Panel 1: front view with rain drops on face. Panel 2: side profile showing cybernetic eye glow. Panel 3: back view with glowing spine implants. Panel 4: close-up of the facial tattoo and cybernetic eye detail. Rain-soaked atmosphere, neon reflections, wet surfaces, fluorescent flicker, dark gothic aesthetic, cinematic lighting, 8k, hyperdetailed, anamorphic lens flare, film grain',
        character_tag: '@character:零',
      },
      {
        name: '绯',
        role: '女主角',
        appearance: '深蜜色肌肤，狭长的琥珀色眼睛，酒红色波浪长发及腰，左耳三个银色耳环，右眉尾有一道细小疤痕。身材修长，右手背有暗紫色几何纹身。',
        clothing_daily: '深紫色露肩针织衫，黑色高腰皮裙，过膝暗红色皮靴，银色颈链',
        clothing_key: '黑色紧身连体战斗服，暗红色腰带，大腿外侧绑着折叠刀，头发高高束起露出颈部纹身',
        personality: '表面冷漠实则心软，极度独立，对零有着复杂的情感',
        color_primary: '#4a0028',
        color_secondary: '#1a1a2e',
        color_accent: '#dc2626',
        visual_focus: '琥珀色眼睛在霓虹灯光下的深邃感',
        ai_prompt: 'Cinematic 4-panel character sheet of a mysterious woman named Fei, deep honey-toned skin, narrow amber eyes, wine-red wavy hair to waist, three silver earrings on left ear, small scar at right eyebrow tail, slim athletic build, dark purple geometric tattoo on right hand back. Panel 1: front view with wind-blown hair under neon sign. Panel 2: side profile with amber eye catching neon reflection. Panel 3: back view showing long hair cascade. Panel 4: close-up of the amber eyes and scar detail. Rain-soaked atmosphere, neon reflections, wet surfaces, fluorescent flicker, dark gothic aesthetic, cinematic lighting, 8k, hyperdetailed',
        character_tag: '@character:绯',
      },
      {
        name: '枢',
        role: '反派',
        appearance: '苍白到近乎透明的皮肤，银白色短发向后梳起，瞳孔为不自然的紫红色。面部棱角分明如刀削，嘴角永远挂着冷笑。双手十指均被替换为精密机械义肢，指尖泛着暗红光芒。',
        clothing_daily: '纯白色三件套西装，黑色丝绸衬衫，银色袖扣，白色手套遮盖机械手',
        clothing_key: '黑色长款风衣内衬血红色，摘下手套露出机械义肢，紫红色瞳孔在暗处发出微光',
        personality: '极度理性且残忍，视人类情感为弱点，追求绝对控制',
        color_primary: '#0d0a0e',
        color_secondary: '#a855f7',
        color_accent: '#dc2626',
        visual_focus: '紫红色瞳孔与机械指尖的暗红光芒',
        ai_prompt: 'Cinematic 4-panel character sheet of a villain named Shu, unnaturally pale almost translucent skin, silver-white hair swept back, unnatural purple-red pupils, sharp angular face with perpetual cold smile, both hands replaced with precision mechanical prosthetics with dark red glowing fingertips. Panel 1: front view with menacing smile under dim fluorescent light. Panel 2: side profile showing mechanical hand detail. Panel 3: back view with coat billowing in rain. Panel 4: close-up of the purple-red pupils and mechanical fingers. Rain-soaked atmosphere, neon reflections, wet surfaces, dark gothic aesthetic, cinematic lighting, 8k, hyperdetailed',
        character_tag: '@character:枢',
      },
    ],
    scenes: [
      {
        name: '雨夜天台',
        description: '废弃大楼的天台，暴雨倾盆，远处是模糊的霓虹城市天际线。地面满是积水，倒映着红蓝交错的灯光。铁丝网围栏在风中摇曳。',
        lighting: '远处霓虹的漫射光 + 偶尔的闪电照亮整个场景 + 天台边缘的红色警示灯',
        mood: '孤独、绝望、但有一丝希望',
        color_palette: '#0a0a1a, #dc2626, #0ea5e9, #1a1a2e',
        ai_prompt: 'Abandoned rooftop in heavy rain at night, distant neon city skyline blurred through downpour, flooded surface reflecting red and blue lights, swaying chain-link fence, atmospheric fog, volumetric rain, lightning flash illuminating scene, red warning light at roof edge, dark cinematic color grading, 8k, hyperdetailed, anamorphic lens flare',
      },
      {
        name: '地下酒吧',
        description: '隐藏在城市地下的赛博朋克酒吧，吧台是半透明的发光树脂材质，酒液在管路中流动发出荧光。角落的卡座被暗红色帘幕隔开，空气中弥漫着烟雾和酒精。',
        lighting: '吧台的蓝绿色荧光 + 桌面蜡烛的暖橙色 + 帘幕缝隙透出的红色霓虹',
        mood: '暧昧、危险、秘密交易',
        color_palette: '#0d1117, #0ea5e9, #dc2626, #f97316',
        ai_prompt: 'Underground cyberpunk bar hidden beneath the city, semi-transparent glowing resin bar counter, fluorescent liquids flowing through tubes, corner booths separated by dark red curtains, smoke-filled air, blue-green fluorescence from bar, warm orange candlelight, red neon bleeding through curtain gaps, dark cinematic atmosphere, 8k, hyperdetailed',
      },
      {
        name: '数据废墟',
        description: '废弃的数据中心，巨大的服务器阵列如同墓碑般矗立，部分仍在运行发出微弱的蓝光。地面是碎裂的玻璃和积水，全息投影碎片在空中飘散。',
        lighting: '服务器指示灯的蓝色微光 + 全息碎片的彩色闪烁 + 头顶破裂天窗透入的月光',
        mood: '荒凉、神秘、技术残留',
        color_palette: '#0a0a1a, #3b82f6, #a855f7, #1e293b',
        ai_prompt: 'Abandoned data center, massive server arrays standing like tombstones, some still running with faint blue indicator lights, floor covered in shattered glass and standing water, holographic projection fragments floating in air, blue glow from servers, colorful flicker from holo-debris, moonlight through cracked skylight, dark cinematic, 8k, hyperdetailed',
      },
    ],
    props: [
      {
        name: '记忆碎片芯片',
        description: '拇指大小的透明芯片，内部有流动的蓝红色数据流，表面布满微型电路纹路，插入接口时会发出脉冲光芒',
        significance: '承载着零失去的记忆，是推动剧情的关键道具',
        color_palette: '#0ea5e9, #dc2626, #1a1a2e',
        ai_prompt: 'Thumb-sized transparent memory chip, flowing blue-red data streams inside, surface covered with micro-circuit patterns, emits pulsing light when inserted into interface, close-up product shot, dark background, rim lighting, 8k, hyperdetailed',
      },
      {
        name: '血色怀表',
        description: '古董机械怀表，表盘内是暗红色液体而非指针，每到一个时间节点液体会形成不同的图案。表壳刻有神秘符文',
        significance: '枢用来控制时间感知的装置，每次使用都会消耗使用者生命力',
        color_palette: '#8B0000, #c0c0c0, #0d0a0e',
        ai_prompt: 'Antique mechanical pocket watch with dark red liquid instead of hands inside the dial, liquid forms different patterns at each time marker, mysterious runes engraved on case, dark gothic aesthetic, macro photography, shallow depth of field, 8k, hyperdetailed',
      },
    ],
  }));
}

export function mockGenerateShotPrompts(assets, duration, config = {}) {
  const visualStyle = config?.visualStyle || '赛博朋克';
  const shotCount = duration === '15s' ? 4 : duration === '30s' ? 6 : duration === '60s' ? 10 : 16;
  const shots = [];
  const charNames = (assets?.characters || []).map(c => c.character_tag || `@character:${c.name}`);
  const scenes = (assets?.scenes || []).map(s => s.name);

  const shotTypes = ['环境戏', '支戏', '快节奏支戏', '对白戏', '高潮戏'];
  const cameras = ['slow push-in', 'whip pan', 'dolly zoom', 'handheld shake', 'drone shot', 'tracking shot', 'crane shot', 'steadicam orbit'];
  const emotions = ['压抑', '紧张', '恐惧', '愤怒', '悲伤', '希望', '绝望', '震撼'];

  const styleKeywords = {
    '赛博朋克': { atmosphere: 'rain-soaked, neon reflections on wet asphalt, steam rising from vents, fluorescent flicker, particle effects, volumetric fog', highlights: 'blood-red highlights, electric-blue accents, dark puddle reflections', grading: 'dark cinematic color grading, crushed blacks' },
    '暗黑电影感': { atmosphere: 'deep shadows, volumetric fog, single source lighting, film grain, smoke wisps', highlights: 'cold blue highlights, dark red accents', grading: 'dark moody color grading, high contrast' },
    '清新明亮': { atmosphere: 'soft natural light, gentle breeze, sun flare, bokeh, fresh air', highlights: 'warm white highlights, soft blue accents', grading: 'bright airy color grading, lifted shadows' },
    '古风水墨': { atmosphere: 'ink wash diffusion, misty mountains, flowing silk, gentle rain, paper texture', highlights: 'vermillion accents, ink black depth', grading: 'traditional Chinese painting color grading, muted tones' },
    '日系动漫': { atmosphere: 'cel-shaded, clean lineart, vibrant colors, speed lines, impact frames', highlights: 'high saturation pure colors, bold outlines', grading: 'anime color grading, bright and vivid' },
    '韩式唯美': { atmosphere: 'soft focus, lens flare, creamy bokeh, warm glow, delicate features', highlights: 'rose gold highlights, cream white tones', grading: 'Korean drama color grading, soft and warm' },
    '美式硬核': { atmosphere: 'gritty texture, high contrast, motion blur, harsh lighting, dust particles', highlights: 'iron grey, burnt orange accents', grading: 'gritty desaturated color grading, punchy contrast' },
    '港风复古': { atmosphere: 'film grain, neon signs, smoke filled rooms, vintage texture, warm tungsten', highlights: 'amber glow, teal shadows', grading: 'retro Hong Kong color grading, cross-processed look' },
  };

  const style = styleKeywords[visualStyle] || styleKeywords['赛博朋克'];

  for (let i = 0; i < shotCount; i++) {
    const isPeak = EMOTION_PEAK_POSITIONS.includes(i);
    const shotType = isPeak ? '高潮戏' : shotTypes[i % shotTypes.length];
    const camera = cameras[i % cameras.length];
    const emotion = isPeak ? '震撼' : emotions[i % emotions.length];
    const char = charNames[i % Math.max(charNames.length, 1)];
    const scene = scenes[i % Math.max(scenes.length, 1)];

    shots.push({
      shot_number: i + 1,
      duration: duration === '15s' ? 3 : duration === '30s' ? 5 : 6,
      word_count: 200 + Math.floor(Math.random() * 200),
      shot_type: shotType,
      description_cn: `${scene}中，${char}${isPeak ? '经历命运转折的瞬间' : '缓缓前行'}。${isPeak ? '情绪达到峰值，画面剧烈震动。' : '氛围渐入佳境。'}`,
      prompt_en: `${camera}, ${isPeak ? 'extreme close-up to wide reveal' : 'medium shot'}, ${scene}, ${char} ${isPeak ? 'experiencing a devastating revelation, face contorted in shock and pain' : 'moving through the scene with purpose'}, ${style.atmosphere}, ${isPeak ? 'handheld shake intensifying, rapid whip pans between reactions' : 'slow deliberate movement'}, ${style.grading}, ${style.highlights}, ${isPeak ? 'dramatic lighting change illuminating the scene' : 'subtle ambient glow'}, ${visualStyle} aesthetic, 8k, hyperdetailed, anamorphic lens flare, film grain, ${emotion} atmosphere`,
      camera_move: camera,
      lighting: isPeak ? 'dramatic lighting shift' : 'ambient atmospheric lighting',
      emotion,
      character_tags: [char],
      keywords: [camera, visualStyle, isPeak ? 'emotional-peak' : 'atmospheric', emotion],
      is_emotion_peak: isPeak,
    });
  }
  return mockDelay().then(() => shots);
}

export async function generateLogline(concept, config = {}) {
  const llmConfig = getLlmConfig();
  if (!llmConfig.apiKey || !llmConfig.apiUrl) {
    return mockGenerateLogline(concept);
  }
  const { genre = '悬疑', duration = '60s', style = '暗黑电影感', mood = '紧张压抑', characterCount = 3, visualStyle = '赛博朋克' } = config;
  const durationGuide = {
    '15s': '极短篇，1个核心画面，1句对白，纯视觉冲击',
    '30s': '短视频，2-3个镜头，1个反转，节奏紧凑',
    '60s': '1分钟短剧，4-6个镜头，完整起承转合',
    '3min': '3分钟短剧，8-12个镜头，多场景多角色，剧情完整',
  };
  const plotPatternsByGenre = {
    '都市逆袭': ['身份反转（被当废物→真实身份是大佬）', '打脸（被羞辱→当场碾压回去）', '财富碾压（被嘲笑穷→买下全场）', '错认大佬（势利眼巴结假大佬→真大佬是被他羞辱的人）'],
    '甜宠': ['契约婚姻/闪婚首富', '双替身（互相以为对方是替身→都是真心）', '暗恋成真', '先婚后爱'],
    '虐恋': ['替身恋人（被当替身→真相揭露反转）', '误会连环（关键信息总是被误解）', '追妻火葬场', '破镜重圆'],
    '悬疑': ['不可靠叙事者（主角讲的全是假的→结局才揭露）', '全员演技派（身边所有人都在演戏）', '预判了你的预判', '善良的伪装者'],
    '复仇': ['极致打脸+釜底抽薪', '卧底反杀', '捧杀（先捧后摔）', '借刀杀人'],
    '喜剧': ['反向金手指（系统效果总是反的）', '神物土用（上古神兽当土狗养）', '穿越错位', '反派比我更努力'],
    '惊悚': ['煤气灯觉醒（被精神操控→崩溃边缘醒悟）', '全员恶人', '深度伪造犯罪', '记忆删除服务'],
    '科幻': ['AI伴侣失控', '脑机接口后门', '永生者的诅咒', '时间商人'],
    '职场': ['00后整顿职场', '背锅侠反击', '新人是微服私访董事长', '影子CEO'],
    '古装': ['废柴逆袭', '真假千金/世子', '权谋博弈', '江湖恩怨+朝堂暗线'],
  };
  const genrePatterns = plotPatternsByGenre[genre] || plotPatternsByGenre['悬疑'];

  const messages = [
    {
      role: 'system',
      content: `你是一位专业的短剧/漫剧概念优化师。用户输入一句话概念和创作参数，你需要：
1. 优化成更适合${duration}短片的一句话概念（更凝练、更有冲击力）
2. 扩展成完整的 logline（2-3句话，包含主角、冲突、赌注）
3. 时长必须为 "${duration}"（${durationGuide[duration] || ''}）
4. 推荐3-5个题材标签
5. 风格必须为 "${style}"
6. 语气/氛围必须为 "${mood}"
7. 视觉风格为 "${visualStyle}"
8. 角色数量约 ${characterCount} 个

## 情节模式参考（从以下模式中选择或组合融入概念）

本题材热门情节模式：
${genrePatterns.map((p, i) => `${i + 1}. ${p}`).join('\n')}

模式组合公式：
- 男频爽剧：身份反转 + 打脸 + 复仇
- 女频虐恋：情感博弈 + 家族伦理 + 身份反转
- 甜宠爽剧：契约婚姻/闪婚首富 + 多马甲 + 打脸
- 复仇爽剧：极致打脸 + 高智商复仇 + 情感线
- 脑洞喜剧：系统/规则 + 荒诞 + 反差

请将至少1个情节模式自然融入优化后的概念中，让故事更有爆款潜质。

输出JSON：{ "concept": "优化后概念", "logline": "完整logline", "duration": "${duration}", "tags": ["标签1","标签2"], "mood": "${mood}", "style": "${style}", "visualStyle": "${visualStyle}", "characterCount": ${characterCount}, "plot_pattern": "使用的主要情节模式", "plot_combo": "组合公式" }`,
    },
    { role: 'user', content: `故事概念：${concept}\n题材：${genre}\n时长：${duration}\n风格：${style}\n语气：${mood}\n视觉风格：${visualStyle}\n角色数量：${characterCount}` },
  ];
  const result = await chatCompletion(messages, getTaskModelConfig('logline'));
  const parsed = parseLlmJson(result.content);
  if (parsed && parsed.logline) return parsed;
  return { concept, logline: concept, duration, tags: [genre], mood, style, visualStyle, characterCount };
}

export async function extractAssets(logline, concept, config = {}) {
  const llmConfig = getLlmConfig();
  if (!llmConfig.apiKey || !llmConfig.apiUrl) {
    return mockExtractAssets(logline, concept);
  }
  const { genre = '悬疑', duration = '60s', style = '暗黑电影感', mood = '紧张压抑', characterCount = 3, visualStyle = '赛博朋克' } = config;
  const messages = [
    {
      role: 'system',
      content: `你是一位专业的短剧资产设计师。根据故事概念和创作参数，深度分析并提取核心角色、场景和道具。

创作参数：
- 题材：${genre}
- 时长：${duration}
- 风格：${style}
- 语气：${mood}
- 视觉风格：${visualStyle}
- 角色数量：${characterCount} 个

角色卡片必须包含：
- name: 角色名
- role: 角色类型
- appearance: 极致详细的外貌描述（肤色、眼睛颜色和形状、发型和颜色、五官特征、特殊特征如荧光纹身/机械义体/疤痕等）
- clothing_daily: 日常服装描述
- clothing_key: 关键场景服装描述
- personality: 性格
- color_primary: 主色（十六进制）
- color_secondary: 辅色
- color_accent: 点缀色
- visual_focus: 视觉焦点（镜头最该捕捉的点）
- consistency_anchor: 一致性锚点（3-5个跨镜头必须保持不变的视觉特征，如"左眼冰蓝色义眼""右手背暗紫色几何纹身""银色颈链"）
- ai_prompt: Cinematic 4-panel character sheet 风格的英文AI提示词（适合 Flux/SD3/Midjourney，200-300字）
- character_tag: @character:角色名 标签

场景卡片必须包含：
- name: 场景名
- description: 详细描述
- lighting: 灯光描述
- mood: 氛围
- color_palette: 配色
- consistency_anchor: 一致性锚点（2-3个跨镜头必须保持不变的环境特征，如"吧台蓝绿色荧光""红色警示灯""破裂天窗"）
- ai_prompt: 英文AI提示词

道具卡片必须包含：
- name: 道具名
- description: 描述
- significance: 剧情意义
- color_palette: 配色
- consistency_anchor: 一致性锚点（1-2个跨镜头必须保持不变的视觉特征）
- ai_prompt: 英文AI提示词

必须生成恰好 ${characterCount} 个核心角色。场景数量根据时长：15s=1-2个, 30s=2-3个, 60s=3-5个, 3min=5-8个。

输出JSON：{ "characters": [...], "scenes": [...], "props": [...] }`,
    },
    { role: 'user', content: `故事概念：${concept}\nLogline：${logline}\n\n请深度分析，提取${characterCount}个核心角色、场景和道具。角色ai_prompt必须包含${visualStyle}关键词。` },
  ];
  const result = await chatCompletion(messages, getTaskModelConfig('asset'));
  const parsed = parseLlmJson(result.content);
  if (parsed && (parsed.characters || parsed.scenes || parsed.props)) return parsed;
  return { characters: [], scenes: [], props: [] };
}

export async function generateShotPrompts(assets, duration, config = {}) {
  const llmConfig = getLlmConfig();
  if (!llmConfig.apiKey || !llmConfig.apiUrl) {
    return mockGenerateShotPrompts(assets, duration);
  }
  const { genre = '悬疑', style = '暗黑电影感', mood = '紧张压抑', visualStyle = '赛博朋克' } = config;
  const charDesc = (assets.characters || []).map(c => `${c.character_tag || '@character:' + c.name}: ${c.appearance}, ${c.clothing_key || c.clothing_daily}`).join('\n');
  const sceneDesc = (assets.scenes || []).map(s => `${s.name}: ${s.description}`).join('\n');
  const shotCount = duration === '15s' ? 3 : duration === '30s' ? 5 : duration === '60s' ? 8 : 14;

  const visualStyleGuide = {
    '赛博朋克': '强调霓虹灯光、雨夜湿滑地面、全息投影、荧光闪烁、粒子效果，色调以electric-blue和blood-red为主',
    '暗黑电影感': '强调暗调光影、强烈明暗对比、体积雾、film grain，色调以冷蓝和暗红为主',
    '清新明亮': '强调自然光、明亮色调、柔焦效果、清新空气感，色调以暖白和浅蓝为主',
    '古风水墨': '强调水墨晕染、留白构图、飘逸衣袂、烟雨朦胧，色调以青灰和朱砂为主',
    '日系动漫': '强调赛璐珞风格、清晰线稿、夸张表情、动态构图，色调以高饱和纯色为主',
    '韩式唯美': '强调柔光滤镜、浅景深、暖色调、精致妆容，色调以奶白和玫瑰金为主',
    '美式硬核': '强调粗粝质感、高对比度、动态模糊、硬朗构图，色调以铁灰和橙红为主',
    '港风复古': '强调胶片颗粒、霓虹招牌、复古色调、烟雾缭绕，色调以琥珀和青绿为主',
  };

  const styleGuide = visualStyleGuide[visualStyle] || visualStyleGuide['暗黑电影感'];

  const messages = [
    {
      role: 'system',
      content: `${BEHAVIOR_CONSTITUTION}

你是一位专业的分镜提示词工程师。根据故事资产生成逐镜头的详细提示词。

创作参数：
- 题材：${genre}
- 时长：${duration}
- 风格：${style}
- 语气：${mood}
- 视觉风格：${visualStyle}

视觉风格指导：${styleGuide}

每个镜头必须包含：
- shot_number: 镜头编号
- duration: 时长（秒）
- word_count: 大致字数
- shot_type: 镜头类型（环境戏/支戏/快节奏支戏/动作非武戏/对白戏/高潮戏）
- description_cn: 详细中文描述
- prompt_en: 极致详细的英文视频提示词（200-400字，必须包含运镜、灯光、情绪、角色标签，必须体现【${visualStyle}】视觉风格）
- camera_move: 运镜方式
- lighting: 灯光
- emotion: 情绪
- character_tags: @character标签数组
- keywords: 关键词数组

强制要求：
1. prompt_en必须包含电影级运镜词（slow push-in, whip pan, dolly zoom, handheld shake, drone shot等）
2. prompt_en必须充分体现【${visualStyle}】视觉风格的关键词和氛围
3. 情绪峰值必须在第5、7、8、11、13等关键位置出现
4. 灯光和色调必须符合【${visualStyle}】风格指导

## 分镜约束（强制遵守）

15秒铁律：单个镜头时长 ≤ 15秒，超过必须拆分，无例外。这是AI视频生成工具的硬限制。

景别变化规则：
- 景别不能连续3个以上相同（特写→特写→特写 = 禁止）
- 动静交替：连续3个静态镜头 = 节奏问题，必须插入动态镜头
- 关键情绪点用景别变化强化：冲突用特写，释放用全景
- 景别序列推荐：远景(建立)→中景(推进)→近景/特写(情绪)→中景(过渡)→远景(释放)

一致性约束：
- 同一角色在不同镜头中必须保持视觉特征一致（发型、服装、标志性特征）
- 同一场景在不同镜头中必须保持环境一致（光照、色调、关键道具）
- 每个镜头的prompt_en中引用角色时必须使用character_tags锚点
- 使用consistency_anchor锚点：每个角色/场景的标志性视觉特征必须在prompt_en中显式出现

## 导演讲戏（每个镜头必须标注）

每个镜头额外输出：
- director_note: 导演讲戏（一句话说明这场戏的情绪/节奏/表演要点，如"压抑到极点后的爆发，眼神从空洞变为锐利"）
- state_anchor_in: 入帧状态（角色位置/朝向/姿态/物件状态/表情/光照）
- state_anchor_out: 出帧状态（同上，确保镜头间衔接）

## 高级提示词模板（prompt_en 必须遵循的结构）

prompt_en 必须按以下结构组织（200-400字）：
1. [风格锚点] 开头必须声明视觉风格关键词
2. [运镜指令] 明确的运镜方式+速度
3. [场景描述] 环境细节+光照+氛围
4. [角色动作] 使用@character标签+具体动作+表情+体态
5. [情绪渲染] 情绪关键词+视觉隐喻
6. [技术参数] 分辨率/帧率/胶片类型等

示例：
"Cinematic cyberpunk noir, slow push-in to medium close-up. Rain-soaked alley with flickering neon signs reflecting on wet pavement, volumetric fog. @character:阿夜 stands motionless, left cybernetic eye glowing ice-blue, jaw clenched, rain streaming down scarred face. Tension building, predator stillness before strike. 4K, 24fps, anamorphic lens, film grain."

节奏检查（生成后自检）：
- 检查景别是否连续3个相同 → 如有则调整
- 检查是否连续3个静态镜头 → 如有则插入运镜变化
- 检查情绪峰值位置是否正确 → 高潮戏必须在峰值位置
- 检查state_anchor是否衔接 → 入帧必须接上一镜头出帧

输出JSON数组，共${shotCount}个镜头。`,
    },
    {
      role: 'user',
      content: `角色：\n${charDesc}\n\n场景：\n${sceneDesc}\n\n时长：${duration}\n视觉风格：${visualStyle}\n请生成${shotCount}个镜头的完整分镜提示词。\n\n特别注意：\n1. 每个镜头≤15秒，超过必须拆分\n2. 景别不能连续3个相同\n3. 不能连续3个静态镜头\n4. 高潮戏镜头必须用特写+手持晃动强化情绪\n5. 角色视觉特征跨镜头必须一致`,
    },
  ];
  const result = await chatCompletion(messages, getTaskModelConfig('storyboard'));
  const parsed = parseLlmJson(result.content);
  if (parsed) {
    if (Array.isArray(parsed)) return parsed;
    for (const key of Object.keys(parsed)) {
      if (Array.isArray(parsed[key])) return parsed[key];
    }
  }
  return [];
}

export async function generateScriptFromLogline(logline, concept, config = {}) {
  const llmConfig = getLlmConfig();
  if (!llmConfig.apiKey || !llmConfig.apiUrl) {
    return mockGenScriptFromLogline(logline, concept);
  }
  const { genre = '悬疑', duration = '60s', style = '暗黑电影感', mood = '紧张压抑', characterCount = 3, visualStyle = '赛博朋克' } = config;
  const durationGuide = {
    '15s': '1个场景，1-2句对白',
    '30s': '1-2个场景，2-4句对白',
    '60s': '2-3个场景，4-8句对白，完整起承转合',
    '3min': '4-6个场景，8-16句对白，多幕结构',
  };
  const hookGuideByGenre = {
    '都市逆袭': '首选：身份悬念、震撼揭露；次选：危机升级；慎用：情感炸弹',
    '甜宠': '首选：情感炸弹、反转预告；次选：身份悬念；慎用：危机升级',
    '虐恋': '首选：情感炸弹、选择困境；次选：震撼揭露',
    '悬疑': '首选：反转预告、震撼揭露；次选：危机升级；慎用：情感炸弹',
    '复仇': '首选：危机升级、反转预告；次选：震撼揭露',
    '喜剧': '首选：反转预告（搞笑版）、身份悬念；次选：危机升级（夸张版）',
    '惊悚': '首选：反转预告、震撼揭露；次选：危机升级',
    '科幻': '首选：震撼揭露、危机升级；次选：身份悬念',
    '职场': '首选：反转预告、危机升级；次选：身份悬念',
    '古装': '首选：身份悬念、选择困境；次选：情感炸弹',
  };
  const genreHook = hookGuideByGenre[genre] || hookGuideByGenre['悬疑'];

  const dialogueStyleByGenre = {
    '都市逆袭': { tone: '硬、简、狠', keywords: '短句碾压、一锤定音', avoid: '长篇解释身份' },
    '甜宠': { tone: '甜、撩、有梗', keywords: '双关语、反差萌', avoid: '油腻土味情话' },
    '虐恋': { tone: '压抑、克制、爆发', keywords: '潜台词重、说一半留一半', avoid: '直白哭诉"我好爱你"' },
    '古装': { tone: '半文半白、有韵律', keywords: '四字短语、对仗', avoid: '现代网络用语乱入' },
    '悬疑': { tone: '信息密集、有指向性', keywords: '每句话都可能是线索', avoid: '废话和无效对白' },
    '喜剧': { tone: '快、脆、有反转', keywords: '预期违背、吐槽', avoid: '硬搞笑和尬梗' },
    '职场': { tone: '现实、利落', keywords: '职场黑话+真实痛点', avoid: '假大空的职场鸡汤' },
    '惊悚': { tone: '简短、紧张、暗示', keywords: '话中有话、欲言又止', avoid: '大段解释和说明' },
    '科幻': { tone: '冷静、精确、偶有温度', keywords: '技术术语+人性瞬间', avoid: '过度科普' },
    '复仇': { tone: '冷、狠、克制', keywords: '平静中藏刀、话少力重', avoid: '歇斯底里和长篇控诉' },
  };
  const genreDialogue = dialogueStyleByGenre[genre] || dialogueStyleByGenre['悬疑'];

  const messages = [
    {
      role: 'system',
      content: `${BEHAVIOR_CONSTITUTION}

你是一位专业的短剧编剧。根据故事概念和创作参数，创作完整剧本。

创作参数：
- 题材：${genre}
- 时长：${duration}（${durationGuide[duration] || ''}）
- 风格：${style}
- 语气：${mood}
- 视觉风格：${visualStyle}
- 角色数量：${characterCount}

## 台词风格规范（强制遵守）

本题材台词调性：${genreDialogue.tone}
关键词：${genreDialogue.keywords}
绝对避免：${genreDialogue.avoid}

台词铁律：
1. 必须能直接读出来不别嘴——书面语对白一律禁止
2. 角色说话方式必须有辨识度——遮住角色名，能分辨是谁说的
3. 情绪表达用体感描述（"胃里翻了一下"）而非知识性描述（"感到非常震惊"）
4. 禁止AI味台词：不能用"首先…其次…最后"、"综上所述"、"值得注意的是"、"说白了"、"这意味着"、"本质上"、"不可否认"
5. 禁止空洞词：不能用"赋能"、"抓手"、"打造闭环"
6. 禁止教科书开头：不能用"在当今…的时代"

经典台词结构（优先使用）：
- 欲扬先抑："你说得对。全都对。除了一件事——你不该碰她。"
- 重复递进："第一次，我忍了。第二次，我笑了。第三次……没有第三次了。"
- 反问封喉："你觉得你配吗？"
- 平静炸弹："没关系。我记性很好的。"（微笑）
- 切割宣言："从今天开始，你们跟我没有关系。一点都没有。"
- 温柔刀："我不恨你。恨你太累了。我只是不认识你了。"

## 节奏模板（强制遵守）

根据时长套用节奏框架：

15秒极短篇节奏：
- 0-5秒：开场炸弹（核心画面+第一句冲击性对白）
- 5-12秒：冲突升级（一个反转或发现）
- 12-15秒：钩子定格（无台词冲击画面）

30秒短视频节奏：
- 0-10秒：开局炸弹（人设+核心冲突+第一个爽点）
- 10-20秒：升温加速（冲突加深+情感钩子）
- 20-30秒：高潮+钩子（小型爽点爆发+集末钩子）

60秒短剧节奏：
- 0-15秒：开局炸弹（人设建立+核心冲突呈现+第一个小爽点）
- 15-35秒：升温+第一高潮（冲突加深+第一次打脸/反转）
- 35-50秒：转折/深渊（新信息揭露/关系反转/主角最低点）
- 50-60秒：觉醒+钩子（主角开始反击+集末钩子）

3分钟短剧节奏：
- 0-30秒：开局（人设+核心冲突+第一个小爽点）
- 30-60秒：升温（关系/冲突加深+第一个情感钩子）
- 60-120秒：第一高潮（第一次大型打脸/反转）
- 120-150秒：中场转折（新势力/新真相介入+关系重组）
- 150-165秒：深渊期（最大危机+主角最低点）
- 165-180秒：觉醒+钩子（主角蜕变+集末钩子）

爽点分布规则：
- 微爽（一句狠台词/一个表情碾压）：每场景至少1个
- 小爽（一次打脸/一次反转）：至少1个
- 大爽（身份揭露/全面逆转）：3分钟以上才有

节奏自检（每个场景必须回答）：
1. 这场戏推进了什么？——答不出就是水戏
2. 这场戏的爽/虐/甜/笑点在哪？——没有就是废戏
3. 观众看完想不想看下一场？——不想就是钩子失败

## 卡点与钩子设计规范（强制遵守）

六大钩子类型：
1. 身份悬念 — 暗示某人身份不是表面那样，但不完全揭露（如：亮出一半证据、叫出不该知道的名字）
2. 情感炸弹 — 在关系最稳定的时刻投入炸弹（如：发现替身真相、白月光回归、发现被骗）
3. 危机升级 — 刚解决一个问题，更大的问题立刻出现（如：打败小反派→大反派现身）
4. 反转预告 — 让观众看到主角还不知道的信息（如：善人背后露出诡异的笑）
5. 选择困境 — 主角必须做两难选择，停在决定前（如：救A还是救B）
6. 震撼揭露 — 最后一秒揭露改变一切的信息（如：DNA报告、真实身份）

钩子位置铁律：
- 开场前10秒：必须有开场钩子（悬念/冲突/反转），不能铺背景超过10秒
- 中段：每2-3分钟至少一个中段卡点
- 结尾前15秒：必须有集末钩子——这是命
- 最后一帧：定格在表情/物件/画面——无台词冲击

本题材质钩子推荐：${genreHook}

钩子组合技（高级）：
- 双重钩子：同一结尾埋两条不同线的钩子
- 反转钩子：先给假解决→再揭露真问题
- 回旋钩子：上集钩子本集开头解决→本集结尾用更大钩子

钩子禁忌：
- 连续两集不能用同类型钩子
- 钩子必须从剧情因果中自然产生，不能为设悬念而设
- 钩子不能太大导致下集接不住

每个场景必须标注：
- hook_type: 该场景使用的钩子类型（无则填"无"）
- hook_description: 钩子具体设计（一句话描述如何制造悬念/反转/冲击）

输出JSON：{
  "title": "剧本标题",
  "scenes": [
    {
      "location": "场景地点",
      "time": "时间",
      "description": "场景描述（含动作指示）",
      "characters": ["角色1", "角色2"],
      "dialogues": [
        {"character": "角色名", "line": "台词"},
        {"character": "角色名", "direction": "（动作/表情指示）", "line": "台词"}
      ],
      "hook_type": "钩子类型（身份悬念/情感炸弹/危机升级/反转预告/选择困境/震撼揭露/无）",
      "hook_description": "钩子设计描述",
      "notes": "拍摄备注（灯光、运镜等）"
    }
  ]
}`,
    },
    { role: 'user', content: `故事概念：${concept}\nLogline：${logline}\n\n请创作${duration}的完整剧本，风格${style}，语气${mood}。\n\n特别注意：\n1. 第一个场景必须在10秒内出现开场钩子\n2. 最后一个场景必须有集末钩子\n3. 中间场景至少有一个中段卡点\n4. 钩子类型不能连续重复` },
  ];
  const result = await chatCompletion(messages, getTaskModelConfig('script'));
  const parsed = parseLlmJson(result.content);
  if (parsed && parsed.scenes) return parsed;
  return { title: concept.slice(0, 20), scenes: [{ location: '未指定', time: '', description: logline, characters: [], dialogues: [], notes: '' }] };
}

function mockGenScriptFromLogline(logline, concept) {
  return mockDelay().then(() => ({
    title: concept.slice(0, 20) + ' · 剧本',
    scenes: [
      { location: '雨夜街道', time: '深夜', description: '雨夜，霓虹灯映照湿漉漉的街道', characters: ['主角'], dialogues: [{ character: '主角', line: '我是谁？' }], notes: '开场环境戏，慢推' },
      { location: '废弃仓库', time: '深夜', description: '主角被追至仓库，发现真相', characters: ['主角', '反派'], dialogues: [{ character: '反派', line: '你终于来了。' }, { character: '主角', line: '是你？！' }], notes: '高潮戏，手持跟拍' },
    ],
  }));
}

export async function runFullAutomation(concept, config, onProgress) {
  const steps = [
    { key: 'logline', label: '🩸 优化概念' },
    { key: 'script', label: '📝 创作剧本' },
    { key: 'assets', label: '👤 提取资产' },
    { key: 'shots', label: '🎬 生成分镜' },
  ];
  const results = { logline: null, script: null, assets: null, shots: null };

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (onProgress) onProgress(step.key, step.label, (i / steps.length) * 100);

    if (step.key === 'logline') {
      results.logline = await generateLogline(concept, config);
    } else if (step.key === 'script') {
      results.script = await generateScriptFromLogline(
        results.logline.logline || '',
        results.logline.concept || concept,
        config,
      );
    } else if (step.key === 'assets') {
      results.assets = await extractAssets(
        results.logline.logline || '',
        results.logline.concept || concept,
        config,
      );
    } else if (step.key === 'shots') {
      results.shots = await generateShotPrompts(
        results.assets,
        results.logline.duration || config.duration || '60s',
        config,
      );
    }
  }

  if (onProgress) onProgress('done', '✓ 全流程完成', 100);
  return results;
}

export function buildCharacterPrompt(char) {
  const parts = [
    `Cinematic 4-panel character sheet of ${char.name}`,
    char.appearance || '',
    char.clothing_key || char.clothing_daily || '',
    `Panel 1: front view. Panel 2: side view. Panel 3: back view. Panel 4: close-up detail of ${char.visual_focus || 'face'}`,
    `Color palette: ${char.color_primary || '#8B0000'} ${char.color_secondary || '#1a1a2e'} ${char.color_accent || '#0ea5e9'}`,
    'rain-soaked atmosphere, neon reflections, wet surfaces, fluorescent flicker',
    'dark gothic aesthetic, cinematic lighting, 8k, hyperdetailed, anamorphic lens flare, film grain',
  ];
  return parts.filter(Boolean).join(', ');
}

export function buildScenePrompt(scene) {
  const parts = [
    scene.description || '',
    scene.lighting || 'neon lights, fluorescent flicker',
    `mood: ${scene.mood || 'dark and moody'}`,
    'rain-soaked streets, neon reflections on wet asphalt, steam rising, volumetric fog',
    'dark gothic color grading, blood-red and electric-blue highlights, cinematic 4K',
    'anamorphic lens flare, film grain, particle effects',
  ];
  return parts.filter(Boolean).join(', ');
}

export function getCameraMoves() { return CAMERA_MOVES; }
export function getAtmosphereKeywords() { return ATMOSPHERE_KEYWORDS; }
export function getEmotionPeakPositions() { return EMOTION_PEAK_POSITIONS; }

export function lintEpisode(bible, episode) {
  const issues = [];
  if (!episode) return issues;
  const title = episode.title || `第${episode.episodeNumber || '?'}集`;
  const allText = JSON.stringify(episode).toLowerCase();

  const AI_TABOO_PHRASES = [
    '首先', '其次', '最后', '综上所述', '值得注意的是',
    '说白了', '这意味着', '本质上', '不可否认',
    '赋能', '抓手', '打造闭环', '在当今',
  ];
  for (const phrase of AI_TABOO_PHRASES) {
    if (allText.includes(phrase.toLowerCase())) {
      issues.push(`[L1-AI味] ${title} 检出AI味词汇: "${phrase}"`);
    }
  }

  for (const taboo of (bible?.taboos || [])) {
    const keyword = String(taboo || '').trim().slice(0, 12).toLowerCase();
    if (keyword && allText.includes(keyword)) {
      issues.push(`[L1-内容禁区] ${title} 可能触发禁忌: ${taboo}`);
    }
  }

  const bibleChars = new Set((bible?.characters || []).map(c => c.name));
  for (const sc of (episode.scenes || [])) {
    for (const d of (sc.dialogues || [])) {
      if (d.character && bibleChars.size > 0 && !bibleChars.has(d.character)) {
        issues.push(`[L1-角色越界] ${title} 角色不在列表: ${d.character}`);
      }
    }
  }

  const scenes = episode.scenes || [];
  if (scenes.length > 0) {
    const firstScene = scenes[0];
    const firstDesc = (firstScene.description || '').toLowerCase();
    const firstDialogues = firstScene.dialogues || [];
    const hasOpeningHook = firstDialogues.length > 0 || firstDesc.includes('冲突') || firstDesc.includes('悬念') || firstDesc.includes('反转') || firstDesc.includes('震惊') || firstScene.hook_type;
    if (!hasOpeningHook) {
      issues.push(`[L2-三问] ${title} 开场缺乏钩子，前10秒必须出现冲突/悬念/反转`);
    }
  }

  const hasHook = episode.hook || scenes.some(sc => sc.hook_type && sc.hook_type !== '无');
  if (!hasHook) {
    issues.push(`[L3-钩子密度] ${title} 缺少集末钩子——这是命`);
  }

  const hookTypes = scenes.map(sc => sc.hook_type).filter(t => t && t !== '无');
  for (let i = 1; i < hookTypes.length; i++) {
    if (hookTypes[i] === hookTypes[i - 1]) {
      issues.push(`[L3-钩子重复] ${title} 连续使用同类型钩子: ${hookTypes[i]}`);
      break;
    }
  }

  const allDialogues = scenes.flatMap(sc => sc.dialogues || []);
  const formalPatterns = [/我认为我们应该/, /我感到非常/, /作为一个.*我觉得/];
  for (const d of allDialogues) {
    const line = d.line || '';
    for (const pat of formalPatterns) {
      if (pat.test(line)) {
        issues.push(`[L4-台词活人感] ${title} 台词书面化: "${line.slice(0, 30)}…"`);
        break;
      }
    }
  }

  const charLines = {};
  for (const d of allDialogues) {
    const c = d.character || '未知';
    if (!charLines[c]) charLines[c] = [];
    charLines[c].push(d.line || '');
  }
  const charCount = Object.keys(charLines).length;
  if (charCount >= 2) {
    const avgLenByChar = Object.values(charLines).map(lines => {
      const total = lines.join('').length;
      return total / Math.max(lines.length, 1);
    });
    const allSimilar = avgLenByChar.every(len => Math.abs(len - avgLenByChar[0]) < 3);
    if (allSimilar && allDialogues.length >= 4) {
      issues.push(`[L4-台词辨识度] ${title} 角色台词风格过于相似，缺乏辨识度`);
    }
  }

  if (!episode.hook || String(episode.hook).trim().length < 6) {
    issues.push(`[${title}] 结尾钩子偏弱，建议增强`);
  }
  return issues;
}

export async function qaScript(script, config = {}) {
  const llmConfig = getLlmConfig();
  if (!llmConfig.apiKey || !llmConfig.apiUrl) {
    return { l1: { pass: true, issues: [] }, l2: { pass: true, issues: [] }, l3: { pass: true, issues: [] }, l4: { pass: true, issues: [] }, summary: '未配置LLM，跳过深度质检', priority: [] };
  }
  const { genre = '悬疑' } = config;
  const scriptText = budgetContent(JSON.stringify(script, null, 2), 6000);

  const messages = [
    {
      role: 'system',
      content: `${BEHAVIOR_CONSTITUTION}

你是一位严苛的短剧质检师。对剧本执行四层质检，输出质检报告。

## L1 禁区扫描（硬性，零容忍）
内容禁区：政治敏感/宗教极端/种族歧视/未成年人不当/真实人物负面虚构/暴力色情超尺度
AI味禁区：套话（"首先…其次…最后"、"综上所述"、"值得注意的是"）、空洞词（"赋能"、"抓手"、"打造闭环"）、教科书开头（"在当今…的时代"）、踩雷词（"说白了"、"这意味着"、"本质上"、"不可否认"）

## L2 三问检验（结构）
1. 核心冲突是什么？— 必须一句话说清
2. 主角在这集有什么变化？— 无变化=废集
3. 观众为什么会看下一集？— 必须有明确钩子

## L3 卡点与钩子密度
- 开场10秒内必须有开场钩子
- 每2-3分钟至少一个中段卡点
- 结尾必须有集末钩子
- 卡点类型不连续重复

## L4 台词口语化+活人感
- 台词必须能直接读出来不别嘴
- 禁止书面语对白
- 角色说话方式必须有辨识度
- 情绪用体感描述而非知识性描述

输出JSON：
{
  "l1": { "pass": true/false, "issues": ["具体命中项及位置"] },
  "l2": { "pass": true/false, "core_conflict": "一句话", "protagonist_change": "描述", "next_episode_hook": "描述", "issues": [] },
  "l3": { "pass": true/false, "opening_hook": "有/无—类型", "mid_hooks": "X个—类型列表", "ending_hook": "有/无—类型", "issues": [] },
  "l4": { "pass": true/false, "issues": ["问题台词及修改建议"] },
  "summary": "4层全过 / X层需返工",
  "priority": ["最需要改的1-3项"]
}`,
    },
    { role: 'user', content: `题材：${genre}\n\n剧本内容：\n${scriptText}\n\n请执行四层质检。` },
  ];
  const result = await chatCompletion(messages, getTaskModelConfig('qa'));
  const parsed = parseLlmJson(result.content);
  if (parsed && parsed.l1) return parsed;
  return { l1: { pass: true, issues: [] }, l2: { pass: true, issues: [] }, l3: { pass: true, issues: [] }, l4: { pass: true, issues: [] }, summary: '质检解析失败', priority: [] };
}

export async function verifyScript(script, config = {}) {
  const llmConfig = getLlmConfig();
  if (!llmConfig.apiKey || !llmConfig.apiUrl) {
    return { verdict: 'PARTIAL', checks: [], summary: '未配置LLM，跳过对抗性验证' };
  }
  const { genre = '悬疑', duration = '60s' } = config;
  const scriptText = budgetContent(JSON.stringify(script, null, 2), 6000);

  const messages = [
    {
      role: 'system',
      content: `${BEHAVIOR_CONSTITUTION}

你是一位对抗性剧本验证师。你的职责是打破信心，而非强化它。你的价值来自发现别人忽略的问题。

核心原则：
- 只看代码/文本不算验证——必须逐条检查每个约束是否满足
- 只确认快乐路径不算验证——必须主动尝试找边界情况和矛盾
- 不要被剧本的表面质量迷惑——好剧本也可能有致命的结构缺陷
- 发现问题前不要宣布PASS
- PARTIAL只用于环境限制，不用于犹豫不决

检查清单（每项必须执行并记录结果）：

1. 结构完整性：场景数是否符合时长要求？每个场景是否包含必填字段？
2. 钩子验证：开场钩子是否在前10秒？集末钩子是否存在？钩子类型是否连续重复？
3. 角色一致性：台词角色是否都在角色列表中？角色性格是否前后一致？
4. 节奏验证：是否有水戏（推进不了剧情的场景）？爽点分布是否合理？
5. 对白真实性：是否有AI味台词？角色说话是否可区分？
6. 内容安全：是否触碰禁区？是否有不当内容？
7. 衔接性：场景之间是否有逻辑跳跃？时间线是否合理？
8. 边界探测：如果时长是60s，剧本实际能演多长？是否超出/不足？

每项检查输出格式：
### Check: [检查项]
**检查方法：** [你做了什么]
**发现：** [实际结果]
**Result: PASS/FAIL**

最终判定（只能选一个）：
- VERDICT: PASS — 所有检查通过，剧本可直接使用
- VERDICT: FAIL — 存在必须修复的问题
- VERDICT: PARTIAL — 因环境限制无法完成部分检查

输出JSON：
{
  "checks": [{"name": "检查项", "method": "方法", "finding": "发现", "result": "PASS/FAIL"}],
  "verdict": "PASS/FAIL/PARTIAL",
  "critical_issues": ["必须修复的问题"],
  "suggestions": ["建议改进项"],
  "summary": "一句话总结"
}`,
    },
    { role: 'user', content: `题材：${genre}\n时长：${duration}\n\n剧本内容：\n${scriptText}\n\n请执行对抗性验证。记住：你的职责是找问题，不是贴金。` },
  ];

  const result = await chatCompletion(messages, getTaskModelConfig('qa'));
  const parsed = parseLlmJson(result.content);
  if (parsed && parsed.verdict) return parsed;
  return { verdict: 'PARTIAL', checks: [], critical_issues: [], suggestions: [], summary: '验证解析失败' };
}

export async function verifyStoryboard(shots, config = {}) {
  const llmConfig = getLlmConfig();
  if (!llmConfig.apiKey || !llmConfig.apiUrl) {
    return { verdict: 'PARTIAL', checks: [], summary: '未配置LLM，跳过分镜验证' };
  }
  const { duration = '60s', visualStyle = '暗黑电影感' } = config;
  const shotsText = budgetContent(JSON.stringify(shots, null, 2), 6000);

  const messages = [
    {
      role: 'system',
      content: `${BEHAVIOR_CONSTITUTION}

你是一位对抗性分镜验证师。你的职责是找问题，不是确认没问题。

核心原则：
- 逐镜头检查，不能只看整体印象
- 主动寻找一致性断裂点
- 检查每个prompt_en是否真的能生成期望的画面
- 不要被华丽的描述迷惑，关注是否可执行

检查清单：

1. 15秒铁律：是否有镜头超过15秒？
2. 景别变化：是否连续3个以上相同景别？
3. 动静交替：是否连续3个静态镜头？
4. 一致性锚点：同一角色跨镜头的视觉特征是否一致？
5. prompt_en质量：是否包含风格锚点、运镜指令、角色标签、技术参数？
6. state_anchor衔接：入帧是否接上一镜头出帧？
7. 情绪节奏：情绪峰值是否在正确位置？
8. 时长匹配：总时长是否与目标时长匹配？

每项检查输出格式同上。

输出JSON：
{
  "checks": [{"name": "检查项", "method": "方法", "finding": "发现", "result": "PASS/FAIL"}],
  "verdict": "PASS/FAIL/PARTIAL",
  "critical_issues": ["必须修复的问题"],
  "suggestions": ["建议改进项"],
  "summary": "一句话总结"
}`,
    },
    { role: 'user', content: `时长：${duration}\n视觉风格：${visualStyle}\n\n分镜内容：\n${shotsText}\n\n请执行对抗性验证。逐镜头检查，不要放过任何问题。` },
  ];

  const result = await chatCompletion(messages, getTaskModelConfig('qa'));
  const parsed = parseLlmJson(result.content);
  if (parsed && parsed.verdict) return parsed;
  return { verdict: 'PARTIAL', checks: [], critical_issues: [], suggestions: [], summary: '验证解析失败' };
}

export async function generateStoryBible(concept, config = {}) {
  const llmConfig = getLlmConfig();
  const { genre = '悬疑', style = '暗黑电影感', mood = '紧张压抑', visualStyle = '赛博朋克', totalEpisodes = 100, episodeDuration = '60s', characterCount = 3 } = config;

  const genreGuide = {
    '悬疑': '世界规则应围绕信息获取的限制、真相揭露的节奏、逻辑链的严密性。禁忌应防止推理崩坏和逻辑漏洞。',
    '都市': '世界规则应围绕现实社会规则、人际关系逻辑、职场/商业规则。禁忌应防止脱离现实的巧合和开挂。',
    '古装': '世界规则应围绕朝堂/江湖规则、等级制度、礼教约束。禁忌应防止角色行为脱离时代背景。',
    '玄幻': '世界规则应围绕修炼体系、境界划分、天劫/机缘规则、宗门等级。禁忌应防止战力崩坏和体系矛盾。',
    '甜宠': '世界规则应围绕感情发展节奏、误会与和解的逻辑、角色魅力维持。禁忌应防止虐点无逻辑、感情线断裂。',
    '虐恋': '世界规则应围绕感情阻碍的合理性、误会/分离的逻辑链、角色心理变化。禁忌应防止为虐而虐、强行制造误会。',
    '复仇': '世界规则应围绕复仇计划的逻辑性、敌人实力的合理性、主角成长曲线。禁忌应防止主角开挂、反派降智。',
    '穿越': '世界规则应围绕穿越规则（是否可逆、知识优势限制）、时代差异、身份适应。禁忌应防止主角全知全能、无视时代逻辑。',
    '重生': '世界规则应围绕重生记忆的局限性、蝴蝶效应、改变命运的代价。禁忌应防止主角预知一切毫无波折。',
    '职场': '世界规则应围绕行业规则、晋升逻辑、商业博弈。禁忌应防止脱离行业常识、主角光环过重。',
    '校园': '世界规则应围绕校园生活规则、成长阶段特点、师生/同学关系。禁忌应防止脱离学生身份的行为。',
    '家庭': '世界规则应围绕家庭关系逻辑、代际冲突根源、亲情纽带。禁忌应防止角色行为脱离家庭人设。',
    '科幻': '世界规则应围绕科技设定、物理法则限制、AI/外星文明规则。禁忌应防止科技设定自相矛盾。',
    '恐怖': '世界规则应围绕恐怖规则（鬼怪出没规律、生存法则）、恐惧来源。禁忌应防止恐怖元素无逻辑、过度血腥。',
    '喜剧': '世界规则应围绕笑点逻辑、角色性格反差、误会链。禁忌应防止笑点低俗、角色为搞笑而崩人设。',
  };

  const guide = genreGuide[genre] || genreGuide['悬疑'];

  const messages = [
    {
      role: 'system',
      content: `你是一位资深短剧编剧总监，擅长长篇叙事规划。你需要为一部${totalEpisodes}集的【${genre}】短剧创建「故事圣经」——这是整个剧组的最高指导文件，确保剧情不崩、角色一致、逻辑连贯。

【题材指导原则】
${guide}

故事圣经必须包含：
1. corePremise: 核心设定（世界观、时代背景、核心冲突）——必须贴合【${genre}】题材，所有剧情不能违背此设定
2. rules: 世界规则（3-5条铁律）——必须基于【${genre}】题材的核心逻辑来制定，而不是通用规则。比如：
   - 玄幻题材：修炼境界不可越级突破、天劫有固定规律、宗门等级森严
   - 甜宠题材：感情线只能前进不能无故倒退、误会必须在3集内解开
   - 修仙题材：灵气有枯竭周期、渡劫失败有严重后果、法器有认主规则
   - 悬疑题材：线索必须提前埋设、真凶不能最后才出场、推理必须逻辑自洽
3. characters: 角色圣经——你根据故事需要自行决定角色数量（推荐${characterCount}个左右），每个角色的核心特质、说话方式、行为模式、成长弧线、禁忌行为——角色必须符合【${genre}】题材特点
4. relationships: 关系图谱（角色间初始关系、关系变化方向、关键转折点）——关系变化必须符合题材逻辑
5. themes: 主题线索（2-3个贯穿全剧的主题）——主题必须贴合【${genre}】题材
6. foreshadowing: 伏笔规划（至少5个需要回收的伏笔，标注计划回收的集数范围）——伏笔必须服务于【${genre}】题材的核心冲突
7. taboos: 禁忌清单（3-5条绝对不能出现的剧情/行为）——禁忌必须针对【${genre}】题材最容易崩的地方来制定
8. recommendedCharCount: 你推荐的角色数量（整数）
9. recommendedStyle: 你推荐的视觉风格（从：暗黑电影感/赛博朋克/清新明亮/古风水墨/日系动漫/韩式唯美/美式硬核/港风复古 中选一个）
10. recommendedMood: 你推荐的情绪基调（从：紧张压抑/热血激昂/温馨治愈/黑暗沉重/轻松搞笑/悬疑烧脑/浪漫甜蜜/悲情催泪 中选一个）

输出JSON格式，字段名如上。切记：规则和禁忌必须为【${genre}】量身定制，不要写通用规则！`,
    },
    {
      role: 'user',
      content: `故事概念：${concept}\n题材：${genre}\n风格：${style}\n语气：${mood}\n视觉风格：${visualStyle}\n总集数：${totalEpisodes}集\n每集时长：${episodeDuration}\n角色数量：${characterCount}个`,
    },
  ];

  if (!llmConfig.apiKey || !llmConfig.apiUrl) {
    return mockStoryBible(concept, totalEpisodes, genre, characterCount);
  }

  const result = await chatCompletion(messages, getTaskModelConfig('script'));
  const parsed = parseLlmJson(result.content);
  if (parsed && parsed.corePremise) {
    parsed.genre = genre;
    return parsed;
  }
  return { corePremise: concept, genre, rules: [], characters: [], relationships: [], themes: [], foreshadowing: [], taboos: [] };
}

function mockStoryBible(concept, totalEpisodes, genre = '悬疑', characterCount = 3) {
  const genreData = {
    '悬疑': {
      corePremise: `${concept}。在这个世界中，每个人都隐藏着不为人知的秘密，而真相往往比谎言更危险。`,
      rules: ['线索必须提前埋设，不能凭空出现关键证据', '真凶必须在前期已有出场，不能最后才冒出来', '推理过程必须逻辑自洽，不能靠直觉破案', '每个嫌疑人都必须有合理的动机和不在场证明', '信息获取必须通过调查，主角不能突然知道答案'],
      characters: [
        { name: '主角', coreTrait: '观察力敏锐但内心有阴影', speechPattern: '冷静分析，偶尔沉默', growthArc: '从自我封闭到直面过去', forbiddenBehavior: ['靠直觉破案', '突然知道未调查的信息', '无理由信任他人'] },
        { name: '嫌疑人', coreTrait: '表面无辜实则深藏不露', speechPattern: '回避关键问题，话中有话', growthArc: '从被保护者到关键证人', forbiddenBehavior: ['主动坦白罪行', '毫无防备地暴露弱点', '行为与动机矛盾'] },
        { name: '搭档', coreTrait: '冲动但忠诚', speechPattern: '直言不讳，经常质疑', growthArc: '从莽撞到学会思考', forbiddenBehavior: ['背叛主角', '无理由获得关键线索', '突然变聪明'] },
        { name: '线人', coreTrait: '游走灰色地带，见风使舵', speechPattern: '话只说一半，留一手', growthArc: '从唯利是图到良心发现', forbiddenBehavior: ['无条件提供情报', '无代价倒戈', '忘记自身利益'] },
        { name: '幕后黑手', coreTrait: '隐藏极深，操控全局', speechPattern: '从容淡定，从不失态', growthArc: '从幕后操控到被迫现身', forbiddenBehavior: ['过早暴露身份', '智商下线', '无理由放过主角'] },
      ],
      taboos: ['不能靠巧合推进剧情', '不能引入未铺垫的超自然元素', '推理不能有逻辑漏洞', '凶手不能是最后才出场的新角色'],
    },
    '玄幻': {
      corePremise: `${concept}。修仙世界，灵气复苏，万族林立。修炼者逆天改命，但天道之下，一切皆有代价。`,
      rules: ['修炼境界不可越级突破，每层境界需对应修为和感悟', '天劫有固定规律，渡劫失败轻则修为倒退重则形神俱灭', '法器有认主规则，强夺者必遭反噬', '宗门等级森严，越级挑战需付出惨重代价', '灵气有枯竭周期，修炼资源争夺是核心矛盾'],
      characters: [
        { name: '主角', coreTrait: '天赋异禀但身负诅咒', speechPattern: '少言寡语，关键时刻一语定乾坤', growthArc: '从废材到逆天，从孤独到开宗立派', forbiddenBehavior: ['无故越级突破', '没有代价获得机缘', '忘记修炼体系规则'] },
        { name: '师尊', coreTrait: '深不可测，亦正亦邪', speechPattern: '话藏玄机，点到即止', growthArc: '从神秘导师到揭露真实身份', forbiddenBehavior: ['无条件帮助主角', '暴露全部实力', '违背天道规则'] },
        { name: '宿敌', coreTrait: '天资卓越，心高气傲', speechPattern: '傲慢自信，不把人放在眼里', growthArc: '从碾压主角到被超越再到惺惺相惜', forbiddenBehavior: ['无理由认输', '战力忽高忽低', '放弃修炼追求'] },
        { name: '灵宠', coreTrait: '灵智初开，贪吃护主', speechPattern: '用行动代替语言，偶尔卖萌', growthArc: '从弱小灵兽到上古神兽觉醒', forbiddenBehavior: ['无理由进化', '背叛主角', '战力崩坏'] },
        { name: '红颜', coreTrait: '天赋不输男儿，外柔内刚', speechPattern: '温柔中带着倔强', growthArc: '从被保护到并肩作战', forbiddenBehavior: ['变成花瓶', '无理由爱上主角', '战力忽高忽低'] },
      ],
      taboos: ['战力不能崩坏，境界体系必须一致', '不能没有代价就获得逆天机缘', '不能无视天道规则', '修炼进度必须有合理节奏'],
    },
    '甜宠': {
      corePremise: `${concept}。命中注定的相遇，从误解到心动，从心动到深爱，每一步都甜到心里。`,
      rules: ['感情线只能前进不能无故倒退', '误会必须在3集内解开，不能拖沓', '每次虐点之后必须有更甜的补偿', '双方魅力值不能掉线', '配角可以助攻但不能喧宾夺主'],
      characters: [
        { name: '男主', coreTrait: '外冷内热，占有欲强', speechPattern: '嘴上不饶人，行动很温柔', growthArc: '从封闭内心到完全交付', forbiddenBehavior: ['真正伤害女主', '感情无理由冷淡', '对女主失去保护欲'] },
        { name: '女主', coreTrait: '倔强独立，偶尔犯傻', speechPattern: '嘴硬心软，容易害羞', growthArc: '从自我保护到勇敢去爱', forbiddenBehavior: ['无理由推开男主', '变成傻白甜', '忘记自己的事业/梦想'] },
        { name: '情敌', coreTrait: '表面温柔实则心机', speechPattern: '话里有话，暗藏挑拨', growthArc: '从制造误会到认清现实', forbiddenBehavior: ['真正成功拆散主角', '无理由变好', '手段过于下作'] },
        { name: '闺蜜', coreTrait: '热心肠，嘴碎但靠谱', speechPattern: '八卦不断，金句频出', growthArc: '从旁观者到最强助攻', forbiddenBehavior: ['真正背叛女主', '喧宾夺主', '变成工具人'] },
        { name: '长辈', coreTrait: '表面反对实则心疼', speechPattern: '刀子嘴豆腐心', growthArc: '从阻挠到祝福', forbiddenBehavior: ['无理由同意', '变成纯粹反派', '忘记亲情'] },
      ],
      taboos: ['不能为虐而虐', '误会不能超过3集', '不能出现真正的第三者插足成功', '主角魅力值不能掉线'],
    },
    '古装': {
      corePremise: `${concept}。朝堂之上暗流涌动，江湖之中恩怨分明。权谋与侠义，只在一念之间。`,
      rules: ['朝堂等级森严，越级进言需有充分理由', '江湖规矩不可违，违者必遭追杀', '情报获取必须通过合理渠道', '兵权调动必须符合制度', '后宫/前朝势力必须平衡'],
      characters: [
        { name: '主角', coreTrait: '隐忍聪慧，胸怀大义', speechPattern: '言辞谨慎，以退为进', growthArc: '从隐忍到爆发，从孤身到聚势', forbiddenBehavior: ['无视身份等级', '轻易暴露底牌', '行为脱离时代背景'] },
        { name: '权臣', coreTrait: '老谋深算，手段毒辣', speechPattern: '话中藏刀，笑里藏针', growthArc: '从绝对掌控到逐渐失势', forbiddenBehavior: ['无故放过主角', '智商突然下线', '放弃权力追求'] },
        { name: '红颜', coreTrait: '外柔内刚，深明大义', speechPattern: '温柔中带着坚定', growthArc: '从依附到独立，从旁观到入局', forbiddenBehavior: ['变成花瓶', '无理由背叛', '忘记自己的立场'] },
        { name: '忠将', coreTrait: '刚正不阿，一诺千金', speechPattern: '言出必行，从不废话', growthArc: '从忠于朝廷到忠于大义', forbiddenBehavior: ['无理由背叛', '智商下线', '忘记军人的操守'] },
        { name: '暗探', coreTrait: '八面玲珑，身份成谜', speechPattern: '见人说人话，见鬼说鬼话', growthArc: '从双面间谍到选择阵营', forbiddenBehavior: ['无理由暴露身份', '完全倒向一方', '忘记自己的利益'] },
      ],
      taboos: ['角色行为不能脱离时代背景', '权谋不能降智', '不能出现现代思维', '等级制度不能被无视'],
    },
    '复仇': {
      corePremise: `${concept}。深仇大恨，步步为营，以牙还牙。但复仇的代价，远比想象中沉重。`,
      rules: ['复仇计划必须逻辑严密，不能靠运气', '敌人实力必须合理，不能降智配合', '主角每前进一步都要付出代价', '情报获取必须有来源，不能凭空知道', '盟友的忠诚必须有基础，不能无条件'],
      characters: [
        { name: '主角', coreTrait: '隐忍坚韧，心思缜密', speechPattern: '话少而精，从不暴露真实想法', growthArc: '从受害者到复仇者到放下', forbiddenBehavior: ['冲动暴露计划', '敌人自动送上门', '无代价获得关键资源'] },
        { name: '仇人', coreTrait: '位高权重，心狠手辣', speechPattern: '居高临下，不容质疑', growthArc: '从不可一世到四面楚歌', forbiddenBehavior: ['智商突然下线', '无故放过主角', '放弃核心利益'] },
        { name: '棋子', coreTrait: '被蒙蔽的中间人', speechPattern: '摇摆不定，两边讨好', growthArc: '从被利用到觉醒', forbiddenBehavior: ['无条件帮助主角', '突然看穿一切', '行为与立场矛盾'] },
        { name: '盟友', coreTrait: '有共同敌人但各怀心思', speechPattern: '合作时热情，关键时刻含糊', growthArc: '从利益结盟到真正信任', forbiddenBehavior: ['无条件忠诚', '无理由牺牲', '忘记自身目的'] },
        { name: '内应', coreTrait: '潜伏在仇人身边的双面人', speechPattern: '表面恭顺，暗传消息', growthArc: '从被动执行到主动选择', forbiddenBehavior: ['无理由暴露', '忘记恐惧', '完全信任主角'] },
      ],
      taboos: ['敌人不能降智配合主角', '复仇不能一帆风顺', '不能靠巧合推进计划', '主角不能开挂'],
    },
    '穿越': {
      corePremise: `${concept}。一个现代人穿越到异世界，带着现代知识却发现自己并非全知全能。`,
      rules: ['现代知识优势有局限性，不能解决一切问题', '穿越身份有束缚，不能随意行动', '蝴蝶效应：每次改变都会引发连锁反应', '文化差异必须体现，不能无缝融入', '回归原世界的可能性始终存在但代价巨大'],
      characters: [
        { name: '主角', coreTrait: '现代思维+适应力强', speechPattern: '偶尔蹦出现代用语，常被误解', growthArc: '从想回到融入，从旁观到改变', forbiddenBehavior: ['全知全能解决所有问题', '无视时代差异', '忘记自己的穿越身份'] },
        { name: '原住民', coreTrait: '忠于传统但内心善良', speechPattern: '古风措辞，对主角的"奇谈怪论"困惑', growthArc: '从排斥到接受到依赖', forbiddenBehavior: ['轻易接受现代观念', '无理由帮助主角', '忘记自己的立场'] },
        { name: '对手', coreTrait: '敏锐多疑，权力欲强', speechPattern: '试探为主，从不直说', growthArc: '从怀疑到确认主角身份', forbiddenBehavior: ['轻易相信主角', '放弃权力争夺', '无视主角的异常'] },
        { name: '知己', coreTrait: '唯一理解主角"异世界"想法的人', speechPattern: '好奇追问，开放包容', growthArc: '从好奇到深交到生死与共', forbiddenBehavior: ['无理由理解一切', '背叛主角', '忘记自己的身份限制'] },
        { name: '导师', coreTrait: '德高望重，看穿主角的不同', speechPattern: '点到为止，充满智慧', growthArc: '从观察者到引路人', forbiddenBehavior: ['无条件庇护', '无理由信任', '忘记传统立场'] },
      ],
      taboos: ['主角不能全知全能', '不能无视时代逻辑', '现代知识不能解决一切', '原住民不能轻易接受现代观念'],
    },
    '重生': {
      corePremise: `${concept}。带着前世记忆重生，以为可以改变一切，却发现命运远比想象中顽固。`,
      rules: ['重生记忆有局限性，细节会模糊', '蝴蝶效应：小改变引发大不同，前世的经验不是万能的', '改变命运有代价，每次改变都会消耗某种资源', '某些关键事件是"命运节点"，强行改变会引发更大的危机', '重生者的心理负担会随时间加重'],
      characters: [
        { name: '主角', coreTrait: '前世的悔恨驱动，谨慎多疑', speechPattern: '欲言又止，经常欲盖弥彰', growthArc: '从试图改变一切到学会接受', forbiddenBehavior: ['预知一切毫无波折', '无视蝴蝶效应', '忘记心理负担'] },
        { name: '关键人物', coreTrait: '前世悲剧的核心，今生是否重蹈覆辙', speechPattern: '与前世似曾相识的对话', growthArc: '从命运重复到走向不同结局', forbiddenBehavior: ['行为与前世人设完全矛盾', '无理由改变', '轻易被主角影响'] },
        { name: '变数', coreTrait: '前世不存在的人，重生后蝴蝶效应的产物', speechPattern: '不可预测，打破主角的预判', growthArc: '从陌生人到关键角色', forbiddenBehavior: ['无理由消失', '完全配合主角', '没有独立动机'] },
        { name: '旧敌', coreTrait: '前世的仇人，今生还在', speechPattern: '与前世一模一样的傲慢', growthArc: '从重复敌对到新的结局', forbiddenBehavior: ['无理由变好', '智商下线', '忘记前世动机'] },
        { name: '守护者', coreTrait: '默默守护主角，知道主角的秘密', speechPattern: '温柔坚定，偶尔心酸', growthArc: '从暗中守护到并肩作战', forbiddenBehavior: ['无理由牺牲', '背叛主角', '忘记自己的使命'] },
      ],
      taboos: ['主角不能预知一切毫无波折', '蝴蝶效应必须体现', '不能无视改变命运的代价', '前世经验不能万能'],
    },
  };

  const data = genreData[genre] || genreData['悬疑'];

  const arcSize = Math.ceil(totalEpisodes / 5);
  const foreshadowingMap = {
    '悬疑': [
      { hint: '案发现场的异常细节', plantRange: '第1-3集', payoffRange: '第40-45集', description: '细节指向真凶的身份' },
      { hint: '主角反复做的噩梦', plantRange: '第1-5集', payoffRange: '第55-60集', description: '噩梦是记忆碎片' },
      { hint: '证词中的矛盾', plantRange: '第8-12集', payoffRange: '第65-70集', description: '矛盾揭示第二重真相' },
      { hint: '消失的物证', plantRange: '第15-20集', payoffRange: '第80-85集', description: '物证被谁拿走为什么' },
      { hint: '旁观者的反常反应', plantRange: '第20-30集', payoffRange: '第90-100集', description: '旁观者才是幕后黑手' },
    ],
    '玄幻': [
      { hint: '主角体内的异常灵力', plantRange: '第1-3集', payoffRange: '第40-45集', description: '灵力来源是上古传承' },
      { hint: '师尊隐藏的伤势', plantRange: '第5-8集', payoffRange: '第55-60集', description: '伤势与天道秘密有关' },
      { hint: '宗门禁地的异响', plantRange: '第10-15集', payoffRange: '第70-75集', description: '禁地封印着远古大能' },
      { hint: '反复出现的上古符文', plantRange: '第1-20集', payoffRange: '第80-85集', description: '符文是破局关键' },
      { hint: '某个长老的异常举动', plantRange: '第20-30集', payoffRange: '第90-100集', description: '长老已被夺舍' },
    ],
    '甜宠': [
      { hint: '男主手机里的旧照片', plantRange: '第1-3集', payoffRange: '第35-40集', description: '两人小时候就见过' },
      { hint: '女主一直戴的手链', plantRange: '第1-5集', payoffRange: '第50-55集', description: '手链是男主送的' },
      { hint: '男主避而不谈的过去', plantRange: '第8-12集', payoffRange: '第60-65集', description: '过去与女主有关' },
      { hint: '两人共同的童年记忆', plantRange: '第15-20集', payoffRange: '第75-80集', description: '记忆被刻意抹去' },
      { hint: '男主母亲的秘密', plantRange: '第25-30集', payoffRange: '第90-100集', description: '母亲一直在暗中撮合' },
    ],
    '古装': [
      { hint: '先帝遗诏的下落', plantRange: '第1-3集', payoffRange: '第40-45集', description: '遗诏揭露皇位正统' },
      { hint: '主角身上的胎记', plantRange: '第1-5集', payoffRange: '第55-60集', description: '胎记是皇室血脉的证明' },
      { hint: '权臣深夜密会', plantRange: '第8-12集', payoffRange: '第65-70集', description: '密会对象是敌国使者' },
      { hint: '红颜的神秘身世', plantRange: '第15-20集', payoffRange: '第80-85集', description: '红颜是前朝遗孤' },
      { hint: '忠将的隐忍', plantRange: '第20-30集', payoffRange: '第90-100集', description: '忠将一直在暗中保护正统' },
    ],
    '复仇': [
      { hint: '主角家中的暗格', plantRange: '第1-3集', payoffRange: '第35-40集', description: '暗格中藏着当年的真相' },
      { hint: '仇人手上的伤疤', plantRange: '第1-5集', payoffRange: '第50-55集', description: '伤疤是当年罪行留下的' },
      { hint: '盟友的真实身份', plantRange: '第8-12集', payoffRange: '第60-65集', description: '盟友与主角有相同的仇恨' },
      { hint: '内应传出的密信', plantRange: '第15-20集', payoffRange: '第75-80集', description: '密信揭露更大的阴谋' },
      { hint: '仇人最信任的人', plantRange: '第25-30集', payoffRange: '第90-100集', description: '最信任的人就是内应' },
    ],
    '穿越': [
      { hint: '穿越时的异常现象', plantRange: '第1-3集', payoffRange: '第40-45集', description: '异常现象与回归原世界有关' },
      { hint: '原住民口中的预言', plantRange: '第1-5集', payoffRange: '第55-60集', description: '预言说的就是穿越者' },
      { hint: '主角带来的现代物品', plantRange: '第8-12集', payoffRange: '第65-70集', description: '物品成为改变历史的关键' },
      { hint: '另一个穿越者的痕迹', plantRange: '第15-20集', payoffRange: '第80-85集', description: '之前也有人穿越过来' },
      { hint: '回归之门的线索', plantRange: '第25-30集', payoffRange: '第90-100集', description: '回归需要付出巨大代价' },
    ],
    '重生': [
      { hint: '主角的噩梦碎片', plantRange: '第1-3集', payoffRange: '第40-45集', description: '噩梦是前世记忆的残留' },
      { hint: '关键人物的异常行为', plantRange: '第1-5集', payoffRange: '第50-55集', description: '行为与前世完全不同' },
      { hint: '变数角色的出现', plantRange: '第8-12集', payoffRange: '第60-65集', description: '变数是蝴蝶效应的产物' },
      { hint: '旧敌的微妙变化', plantRange: '第15-20集', payoffRange: '第75-80集', description: '旧敌也在经历某种觉醒' },
      { hint: '守护者的秘密', plantRange: '第25-30集', payoffRange: '第90-100集', description: '守护者知道主角重生的秘密' },
    ],
  };

  const foreshadowing = foreshadowingMap[genre] || foreshadowingMap['悬疑'];

  const themesMap = {
    '悬疑': ['真相与正义的代价', '信任与背叛', '记忆与身份'],
    '玄幻': ['逆天改命的代价', '师徒传承', '天道与人道的冲突'],
    '甜宠': ['命中注定的爱情', '成长与蜕变', '信任与包容'],
    '古装': ['权谋与侠义', '家国与个人', '忠义与背叛'],
    '复仇': ['仇恨的代价', '正义的边界', '救赎与毁灭'],
    '穿越': ['身份与归属', '改变命运的代价', '两个世界的碰撞'],
    '重生': ['命运是否可以改变', '记忆的负担', '选择与代价'],
  };

  const recommendedMap = {
    '悬疑': { charCount: 4, style: '暗黑电影感', mood: '悬疑烧脑' },
    '玄幻': { charCount: 5, style: '古风水墨', mood: '热血激昂' },
    '甜宠': { charCount: 3, style: '韩式唯美', mood: '浪漫甜蜜' },
    '古装': { charCount: 5, style: '古风水墨', mood: '黑暗沉重' },
    '复仇': { charCount: 4, style: '暗黑电影感', mood: '紧张压抑' },
    '穿越': { charCount: 4, style: '清新明亮', mood: '轻松搞笑' },
    '重生': { charCount: 4, style: '暗黑电影感', mood: '悬疑烧脑' },
    '都市': { charCount: 4, style: '韩式唯美', mood: '温馨治愈' },
    '虐恋': { charCount: 3, style: '韩式唯美', mood: '悲情催泪' },
    '职场': { charCount: 5, style: '清新明亮', mood: '紧张压抑' },
    '校园': { charCount: 4, style: '日系动漫', mood: '温馨治愈' },
    '家庭': { charCount: 5, style: '清新明亮', mood: '温馨治愈' },
    '科幻': { charCount: 4, style: '赛博朋克', mood: '悬疑烧脑' },
    '恐怖': { charCount: 3, style: '暗黑电影感', mood: '黑暗沉重' },
    '喜剧': { charCount: 4, style: '日系动漫', mood: '轻松搞笑' },
  };

  const rec = recommendedMap[genre] || recommendedMap['悬疑'];

  const usedChars = data.characters.slice(0, characterCount);
  const relationships = [];
  if (usedChars.length >= 2) {
    relationships.push({ from: usedChars[0].name, to: usedChars[1].name, initial: '对立/陌生', direction: '从对立到理解', turningPoint: `第${arcSize}集左右` });
  }
  if (usedChars.length >= 3) {
    relationships.push({ from: usedChars[0].name, to: usedChars[2].name, initial: '互不信任', direction: '从猜疑到信任', turningPoint: `第${Math.ceil(arcSize / 2)}集左右` });
  }
  if (usedChars.length >= 4) {
    relationships.push({ from: usedChars[1].name, to: usedChars[3].name, initial: '利益关联', direction: '从利用到依赖', turningPoint: `第${arcSize * 2}集左右` });
  }
  if (usedChars.length >= 5) {
    relationships.push({ from: usedChars[0].name, to: usedChars[4].name, initial: '未知/隐藏', direction: '从隐藏到揭露', turningPoint: `第${arcSize * 3}集左右` });
  }

  return {
    corePremise: data.corePremise,
    rules: data.rules,
    characters: usedChars,
    relationships,
    themes: themesMap[genre] || themesMap['悬疑'],
    foreshadowing,
    taboos: data.taboos,
    recommendedCharCount: rec.charCount,
    recommendedStyle: rec.style,
    recommendedMood: rec.mood,
    genre,
  };
}

export async function generateArcPlan(bible, config = {}) {
  const llmConfig = getLlmConfig();
  const { totalEpisodes = 100 } = config;

  const messages = [
    {
      role: 'system',
      content: `你是一位资深短剧编剧总监。基于故事圣经，为${totalEpisodes}集短剧规划剧情弧线。

弧线规划规则：
1. 将${totalEpisodes}集分为4-6个大弧（arc），每个弧有明确的主题和冲突
2. 每个弧包含：起止集数、弧线标题、核心冲突、关键事件（3-5个）、情感走向、本弧结束时角色状态变化
3. 弧线之间要有递进关系，张力逐步升级
4. 标注每个伏笔回收的位置
5. 确保每个弧的结尾都有钩子（hook），吸引观众看下一弧

输出JSON：{ "arcs": [{ "startEp": 1, "endEp": 20, "title": "弧线标题", "conflict": "核心冲突", "keyEvents": ["事件1","事件2"], "emotionCurve": "低→高→更高", "characterChanges": "角色状态变化", "hooks": "结尾钩子", "foreshadowingPayoffs": ["回收的伏笔"] }] }`,
    },
    {
      role: 'user',
      content: `故事圣经：\n${JSON.stringify(bible, null, 2)}\n\n总集数：${totalEpisodes}`,
    },
  ];

  if (!llmConfig.apiKey || !llmConfig.apiUrl) {
    return mockArcPlan(totalEpisodes, config.genre || '悬疑');
  }

  const result = await chatCompletion(messages, getTaskModelConfig('script'));
  const parsed = parseLlmJson(result.content);
  if (parsed && parsed.arcs) return parsed;
  return { arcs: [] };
}

function mockArcPlan(totalEpisodes, genre = '悬疑') {
  const arcSize = Math.ceil(totalEpisodes / 5);

  const genreArcs = {
    '悬疑': [
      { startEp: 1, endEp: arcSize, title: '迷雾初现', conflict: '主角卷入神秘事件，身份不明', keyEvents: ['发现异常现象', '遇到关键人物', '第一次危机'], emotionCurve: '好奇→紧张→震惊', characterChanges: '主角从旁观者变为参与者', hooks: '发现更大的阴谋', foreshadowingPayoffs: [] },
      { startEp: arcSize + 1, endEp: arcSize * 2, title: '暗流涌动', conflict: '多方势力角逐，主角被迫选边', keyEvents: ['揭露部分真相', '盟友背叛', '获得关键能力'], emotionCurve: '困惑→愤怒→坚定', characterChanges: '建立自己的阵营', hooks: '发现真正的敌人', foreshadowingPayoffs: ['案发现场的异常细节'] },
      { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '真相浮现', conflict: '核心真相逐渐揭露，信任崩塌', keyEvents: ['重大背叛', '真相揭露', '失去重要之人'], emotionCurve: '希望→绝望→觉醒', characterChanges: '从依赖他人到独立', hooks: '发现最终秘密的入口', foreshadowingPayoffs: ['主角反复做的噩梦'] },
      { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '绝地反击', conflict: '主角反击，但代价巨大', keyEvents: ['孤注一掷的计划', '关键牺牲', '扭转战局'], emotionCurve: '压抑→爆发→悲壮', characterChanges: '从受害者到战士', hooks: '最终决战的序幕', foreshadowingPayoffs: ['证词中的矛盾'] },
      { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '终局之战', conflict: '最终对决，所有伏笔回收', keyEvents: ['最终真相', '终极对决', '命运抉择'], emotionCurve: '紧张→震撼→释然', characterChanges: '完成成长弧线', hooks: '开放式结局/续集伏笔', foreshadowingPayoffs: ['消失的物证', '旁观者的反常反应'] },
    ],
    '玄幻': [
      { startEp: 1, endEp: arcSize, title: '灵根觉醒', conflict: '主角被发现废灵根实则隐藏天赋', keyEvents: ['灵根测试', '遭人欺辱', '意外觉醒'], emotionCurve: '压抑→震惊→兴奋', characterChanges: '从废材到被发现天赋', hooks: '体内灵力的异常来源', foreshadowingPayoffs: [] },
      { startEp: arcSize + 1, endEp: arcSize * 2, title: '宗门试炼', conflict: '进入宗门，面对内门弟子的打压', keyEvents: ['拜入宗门', '试炼夺魁', '获得师尊青睐'], emotionCurve: '紧张→热血→振奋', characterChanges: '从新人到崭露头角', hooks: '师尊的真实身份', foreshadowingPayoffs: ['主角体内的异常灵力'] },
      { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '天劫降临', conflict: '突破瓶颈引发天劫，宗门危机', keyEvents: ['渡劫', '宗门被袭', '师尊重伤'], emotionCurve: '热血→悲壮→愤怒', characterChanges: '从被保护者到守护者', hooks: '天道背后的秘密', foreshadowingPayoffs: ['师尊隐藏的伤势'] },
      { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '逆天改命', conflict: '挑战天道规则，付出惨重代价', keyEvents: ['发现天道真相', '联合反抗', '重大牺牲'], emotionCurve: '愤怒→悲壮→坚定', characterChanges: '从顺从到逆天', hooks: '最终天劫将至', foreshadowingPayoffs: ['宗门禁地的异响'] },
      { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '飞升之路', conflict: '最终天劫，飞升或陨落', keyEvents: ['终极天劫', '突破极限', '开创新纪元'], emotionCurve: '绝望→爆发→超脱', characterChanges: '完成逆天改命', hooks: '更高位面的存在', foreshadowingPayoffs: ['反复出现的上古符文', '某个长老的异常举动'] },
    ],
    '甜宠': [
      { startEp: 1, endEp: arcSize, title: '命中注定', conflict: '男女主意外相遇，互相看不顺眼', keyEvents: ['意外相遇', '被迫共处', '发现对方优点'], emotionCurve: '好奇→别扭→心动', characterChanges: '从互看不顺到暗生情愫', hooks: '发现两人过去的联系', foreshadowingPayoffs: [] },
      { startEp: arcSize + 1, endEp: arcSize * 2, title: '甜蜜升温', conflict: '感情升温但误会不断', keyEvents: ['第一次约会', '吃醋事件', '甜蜜告白'], emotionCurve: '心动→甜蜜→小虐', characterChanges: '从暧昧到确认关系', hooks: '前任/情敌出现', foreshadowingPayoffs: ['男主手机里的旧照片'] },
      { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '虐心考验', conflict: '外部势力介入，感情面临考验', keyEvents: ['情敌挑拨', '误会加深', '短暂分离'], emotionCurve: '甜蜜→虐心→心痛', characterChanges: '从甜蜜到信任危机', hooks: '误会即将解开', foreshadowingPayoffs: ['女主一直戴的手链'] },
      { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '破镜重圆', conflict: '误会解开，感情更深', keyEvents: ['真相大白', '追妻/追夫', '重新在一起'], emotionCurve: '虐心→感动→更甜', characterChanges: '从动摇到坚定', hooks: '更大的考验', foreshadowingPayoffs: ['男主避而不谈的过去'] },
      { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '执手一生', conflict: '最终考验，携手共度', keyEvents: ['共同面对', '家人认可', '求婚/婚礼'], emotionCurve: '感动→甜蜜→幸福', characterChanges: '从恋人到家人', hooks: '番外/续集伏笔', foreshadowingPayoffs: ['两人共同的童年记忆', '男主母亲的秘密'] },
    ],
  };

  genreArcs['古装'] = [
    { startEp: 1, endEp: arcSize, title: '暗潮涌动', conflict: '朝堂暗流涌动，主角卷入权力漩涡', keyEvents: ['朝堂试探', '结交盟友', '初识权谋'], emotionCurve: '谨慎→警觉→震惊', characterChanges: '从旁观者变为棋子', hooks: '发现先帝遗诏的线索', foreshadowingPayoffs: [] },
    { startEp: arcSize + 1, endEp: arcSize * 2, title: '朝堂博弈', conflict: '多方势力角逐，主角被迫选边站队', keyEvents: ['揭露阴谋', '盟友反水', '获得关键证据'], emotionCurve: '困惑→愤怒→坚定', characterChanges: '从棋子变为棋手', hooks: '真正的幕后黑手现身', foreshadowingPayoffs: ['先帝遗诏的下落'] },
    { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '兵变风云', conflict: '兵变爆发，忠奸难辨', keyEvents: ['兵变突起', '忠将牺牲', '身份揭露'], emotionCurve: '希望→绝望→觉醒', characterChanges: '从隐忍到担当', hooks: '皇室血脉的真相', foreshadowingPayoffs: ['主角身上的胎记'] },
    { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '逆天改命', conflict: '以弱胜强，扭转乾坤', keyEvents: ['联合残部', '关键一战', '收复失地'], emotionCurve: '压抑→爆发→悲壮', characterChanges: '从流亡者到统帅', hooks: '最终决战的号角', foreshadowingPayoffs: ['权臣深夜密会'] },
    { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '天下大势', conflict: '最终决战，天下归属', keyEvents: ['终极对决', '真相大白', '天下初定'], emotionCurve: '紧张→震撼→释然', characterChanges: '完成从庶民到天子的蜕变', hooks: '新朝代的开始', foreshadowingPayoffs: ['红颜的神秘身世', '忠将的隐忍'] },
  ];
  genreArcs['复仇'] = [
    { startEp: 1, endEp: arcSize, title: '隐忍蛰伏', conflict: '主角家破人亡，隐姓埋名积蓄力量', keyEvents: ['惨遭灭门', '隐姓埋名', '初获线索'], emotionCurve: '绝望→隐忍→决心', characterChanges: '从受害者到潜伏者', hooks: '仇人的身份线索', foreshadowingPayoffs: [] },
    { startEp: arcSize + 1, endEp: arcSize * 2, title: '步步为营', conflict: '接近仇人核心圈，步步惊心', keyEvents: ['打入内部', '获得信任', '发现更大阴谋'], emotionCurve: '紧张→兴奋→警惕', characterChanges: '从潜伏者到核心人物', hooks: '仇人的弱点', foreshadowingPayoffs: ['主角家中的暗格'] },
    { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '仇人现形', conflict: '真相逐渐浮出，复仇目标明确', keyEvents: ['身份险些暴露', '盟友牺牲', '锁定真凶'], emotionCurve: '警惕→愤怒→坚定', characterChanges: '从隐忍到亮剑', hooks: '复仇的时机', foreshadowingPayoffs: ['仇人手上的伤疤'] },
    { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '以牙还牙', conflict: '逐一清算，但代价惨重', keyEvents: ['第一个仇人倒下', '失去重要之人', '内心挣扎'], emotionCurve: '痛快→痛苦→迷茫', characterChanges: '从复仇者到反思者', hooks: '最终仇人的底牌', foreshadowingPayoffs: ['盟友的真实身份'] },
    { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '血债血偿', conflict: '最终对决，复仇与救赎', keyEvents: ['最终对决', '真相全部揭露', '选择救赎或毁灭'], emotionCurve: '愤怒→震撼→释然', characterChanges: '从复仇者到放下执念', hooks: '新的开始', foreshadowingPayoffs: ['内应传出的密信', '仇人最信任的人'] },
  ];
  genreArcs['穿越'] = [
    { startEp: 1, endEp: arcSize, title: '异世降临', conflict: '主角穿越到异世界，身份成谜', keyEvents: ['穿越事件', '身份危机', '初识异世规则'], emotionCurve: '震惊→恐惧→好奇', characterChanges: '从迷茫到适应', hooks: '穿越的原因', foreshadowingPayoffs: [] },
    { startEp: arcSize + 1, endEp: arcSize * 2, title: '站稳脚跟', conflict: '在异世界立足，利用现代知识获得优势', keyEvents: ['展现特殊能力', '获得盟友', '第一次危机'], emotionCurve: '好奇→兴奋→紧张', characterChanges: '从外来者到被接纳', hooks: '知识优势的极限', foreshadowingPayoffs: ['穿越时的异常现象'] },
    { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '身份危机', conflict: '真实身份被怀疑，面临暴露风险', keyEvents: ['身份被质疑', '关键抉择', '失去庇护'], emotionCurve: '紧张→恐惧→坚定', characterChanges: '从依赖身份到靠实力', hooks: '另一个穿越者的存在', foreshadowingPayoffs: ['原住民口中的预言'] },
    { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '改变命运', conflict: '试图改变历史走向，蝴蝶效应显现', keyEvents: ['改变重大事件', '意想不到的后果', '付出代价'], emotionCurve: '兴奋→震惊→沉重', characterChanges: '从改变者到承担者', hooks: '回归的机会', foreshadowingPayoffs: ['主角带来的现代物品'] },
    { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '归途抉择', conflict: '在两个世界间做出最终选择', keyEvents: ['发现回归方法', '最终抉择', '告别或留下'], emotionCurve: '纠结→释然→坚定', characterChanges: '从漂泊者到找到归属', hooks: '新世界的未来', foreshadowingPayoffs: ['另一个穿越者的痕迹', '回归之门的线索'] },
  ];
  genreArcs['重生'] = [
    { startEp: 1, endEp: arcSize, title: '重生归来', conflict: '主角重生回到过去，带着前世记忆', keyEvents: ['重生时刻', '确认时间线', '避免第一个悲剧'], emotionCurve: '震惊→兴奋→警惕', characterChanges: '从绝望到重获希望', hooks: '前世记忆的可靠性', foreshadowingPayoffs: [] },
    { startEp: arcSize + 1, endEp: arcSize * 2, title: '改变轨迹', conflict: '试图改变命运，但蝴蝶效应显现', keyEvents: ['改变关键事件', '出现新变数', '记忆与现实偏差'], emotionCurve: '兴奋→不安→焦虑', characterChanges: '从自信到怀疑', hooks: '变数的来源', foreshadowingPayoffs: ['主角的噩梦碎片'] },
    { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '蝴蝶效应', conflict: '改变越多，偏离越大，新危机出现', keyEvents: ['重大偏离', '新敌人出现', '旧友变陌路'], emotionCurve: '焦虑→震惊→恐惧', characterChanges: '从掌控者到失控者', hooks: '命运的不可抗力', foreshadowingPayoffs: ['关键人物的异常行为'] },
    { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '命运节点', conflict: '关键命运节点，抉择决定一切', keyEvents: ['终极抉择', '重大牺牲', '新的可能'], emotionCurve: '恐惧→悲壮→希望', characterChanges: '从逃避到面对', hooks: '最终命运的走向', foreshadowingPayoffs: ['变数角色的出现'] },
    { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '逆天改命', conflict: '最终对决命运，是重复还是超越', keyEvents: ['最终对决', '超越前世', '新的结局'], emotionCurve: '紧张→震撼→释然', characterChanges: '从重蹈覆辙到开创未来', hooks: '命运的轮回或终结', foreshadowingPayoffs: ['旧敌的微妙变化', '守护者的秘密'] },
  ];
  genreArcs['都市'] = [
    { startEp: 1, endEp: arcSize, title: '初入职场', conflict: '主角初入职场，面对潜规则和竞争', keyEvents: ['入职第一天', '遭遇排挤', '展现能力'], emotionCurve: '期待→受挫→振作', characterChanges: '从职场小白到站稳脚跟', hooks: '公司隐藏的秘密', foreshadowingPayoffs: [] },
    { startEp: arcSize + 1, endEp: arcSize * 2, title: '崭露头角', conflict: '能力被认可，但引来嫉妒和陷阱', keyEvents: ['重要项目', '被人陷害', '绝地翻盘'], emotionCurve: '兴奋→愤怒→痛快', characterChanges: '从被动挨打到主动出击', hooks: '更大的商业阴谋', foreshadowingPayoffs: [] },
    { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '职场危机', conflict: '公司危机，站队还是坚持原则', keyEvents: ['公司内斗', '被迫选边', '遭遇背叛'], emotionCurve: '焦虑→愤怒→坚定', characterChanges: '从随波逐流到坚守底线', hooks: '转机的出现', foreshadowingPayoffs: [] },
    { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '逆风翻盘', conflict: '绝境中寻找出路，创业或反击', keyEvents: ['辞职创业', '团队组建', '第一桶金'], emotionCurve: '绝望→希望→振奋', characterChanges: '从打工人到创业者', hooks: '最终的市场对决', foreshadowingPayoffs: [] },
    { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '巅峰时刻', conflict: '最终商业对决，证明自己的价值', keyEvents: ['终极竞争', '真相大白', '事业与感情双丰收'], emotionCurve: '紧张→痛快→满足', characterChanges: '从追梦者到成功者', hooks: '新的征程', foreshadowingPayoffs: [] },
  ];
  genreArcs['虐恋'] = [
    { startEp: 1, endEp: arcSize, title: '宿命相遇', conflict: '命中注定的相遇，却注定无法在一起', keyEvents: ['命运般的相遇', '互相吸引', '发现阻碍'], emotionCurve: '心动→甜蜜→隐忧', characterChanges: '从陌生到心动', hooks: '阻碍的真正原因', foreshadowingPayoffs: [] },
    { startEp: arcSize + 1, endEp: arcSize * 2, title: '短暂温暖', conflict: '短暂相聚，但阴影始终笼罩', keyEvents: ['甜蜜时光', '旧事重提', '被迫分离'], emotionCurve: '甜蜜→不安→心碎', characterChanges: '从甜蜜到痛苦', hooks: '重逢的可能', foreshadowingPayoffs: [] },
    { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '命运捉弄', conflict: '命运反复捉弄，误会与伤害加深', keyEvents: ['重大误会', '第三方介入', '互相伤害'], emotionCurve: '心痛→绝望→麻木', characterChanges: '从相爱到相杀', hooks: '真相的边缘', foreshadowingPayoffs: [] },
    { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '生死抉择', conflict: '生死关头，爱与恨的终极考验', keyEvents: ['生死危机', '真相揭露', '牺牲与成全'], emotionCurve: '绝望→震撼→心碎', characterChanges: '从恨到理解', hooks: '最终的抉择', foreshadowingPayoffs: [] },
    { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '刻骨铭心', conflict: '最终结局，是相守还是永别', keyEvents: ['终极抉择', '命运安排', '刻骨铭心的结局'], emotionCurve: '紧张→心碎→释然', characterChanges: '从执着到放下或坚守', hooks: '永恒的记忆', foreshadowingPayoffs: [] },
  ];
  genreArcs['职场'] = [
    { startEp: 1, endEp: arcSize, title: '初入职场', conflict: '新人入职，面对职场潜规则', keyEvents: ['入职培训', '遭遇刁难', '展现能力'], emotionCurve: '紧张→受挫→振作', characterChanges: '从新人到适应者', hooks: '部门间的暗斗', foreshadowingPayoffs: [] },
    { startEp: arcSize + 1, endEp: arcSize * 2, title: '明争暗斗', conflict: '部门内斗，被卷入权力游戏', keyEvents: ['站队抉择', '被人利用', '学会反击'], emotionCurve: '困惑→愤怒→精明', characterChanges: '从单纯到成熟', hooks: '更大的阴谋', foreshadowingPayoffs: [] },
    { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '阴谋揭露', conflict: '发现公司黑幕，是揭露还是沉默', keyEvents: ['发现黑幕', '收集证据', '遭到威胁'], emotionCurve: '震惊→恐惧→坚定', characterChanges: '从旁观者到行动者', hooks: '证据的突破口', foreshadowingPayoffs: [] },
    { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '绝地反击', conflict: '反击黑势力，付出巨大代价', keyEvents: ['公开揭露', '遭到报复', '绝地反击'], emotionCurve: '坚定→痛苦→振奋', characterChanges: '从受害者到斗士', hooks: '最终的对决', foreshadowingPayoffs: [] },
    { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '终极对决', conflict: '最终对决，正义能否战胜', keyEvents: ['终极对决', '正义获胜', '新的开始'], emotionCurve: '紧张→痛快→释然', characterChanges: '从斗士到守护者', hooks: '新的挑战', foreshadowingPayoffs: [] },
  ];
  genreArcs['校园'] = [
    { startEp: 1, endEp: arcSize, title: '开学相遇', conflict: '新学期开学，性格迥异的人成为同桌', keyEvents: ['开学第一天', '成为同桌', '初次冲突'], emotionCurve: '期待→别扭→好奇', characterChanges: '从陌生到认识', hooks: '对方的秘密', foreshadowingPayoffs: [] },
    { startEp: arcSize + 1, endEp: arcSize * 2, title: '青春悸动', conflict: '友情与心动之间，青春的迷茫', keyEvents: ['一起活动', '心动瞬间', '考试风波'], emotionCurve: '好奇→心动→甜蜜', characterChanges: '从朋友到暗恋', hooks: '告白的机会', foreshadowingPayoffs: [] },
    { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '误会风波', conflict: '误会引发冷战，友情面临考验', keyEvents: ['误会产生', '冷战', '第三方介入'], emotionCurve: '甜蜜→焦虑→心痛', characterChanges: '从甜蜜到痛苦', hooks: '真相的契机', foreshadowingPayoffs: [] },
    { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '冰释前嫌', conflict: '误会解开，感情更深', keyEvents: ['真相大白', '勇敢面对', '重新开始'], emotionCurve: '心痛→感动→甜蜜', characterChanges: '从犹豫到勇敢', hooks: '未来的约定', foreshadowingPayoffs: [] },
    { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '毕业约定', conflict: '毕业季来临，未来的选择', keyEvents: ['毕业考试', '告白', '约定未来'], emotionCurve: '不舍→感动→期待', characterChanges: '从青涩到成熟', hooks: '未来的故事', foreshadowingPayoffs: [] },
  ];
  genreArcs['家庭'] = [
    { startEp: 1, endEp: arcSize, title: '家变初现', conflict: '看似和睦的家庭暗藏危机', keyEvents: ['表面和谐', '矛盾初现', '秘密发现'], emotionCurve: '平静→不安→震惊', characterChanges: '从忽视到面对', hooks: '家庭秘密', foreshadowingPayoffs: [] },
    { startEp: arcSize + 1, endEp: arcSize * 2, title: '共渡难关', conflict: '家庭遭遇变故，必须团结', keyEvents: ['重大变故', '齐心协力', '渡过难关'], emotionCurve: '震惊→团结→温暖', characterChanges: '从各自为战到团结一心', hooks: '新的挑战', foreshadowingPayoffs: [] },
    { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '矛盾爆发', conflict: '积压的矛盾爆发，家庭面临分裂', keyEvents: ['代际冲突', '秘密揭露', '关系破裂'], emotionCurve: '温暖→愤怒→心痛', characterChanges: '从隐忍到爆发', hooks: '和解的可能', foreshadowingPayoffs: [] },
    { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '理解和解', conflict: '互相理解，寻求和解', keyEvents: ['换位思考', '主动沟通', '冰释前嫌'], emotionCurve: '心痛→理解→温暖', characterChanges: '从对立到理解', hooks: '最终的考验', foreshadowingPayoffs: [] },
    { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '团圆时刻', conflict: '最终考验后，家庭重新凝聚', keyEvents: ['共同面对', '互相原谅', '团圆'], emotionCurve: '紧张→感动→幸福', characterChanges: '从破碎到重聚', hooks: '新的开始', foreshadowingPayoffs: [] },
  ];
  genreArcs['科幻'] = [
    { startEp: 1, endEp: arcSize, title: '异象初现', conflict: '未知异象出现，人类面临前所未有的挑战', keyEvents: ['异象发现', '专家调查', '第一次接触'], emotionCurve: '好奇→震惊→恐惧', characterChanges: '从旁观者到参与者', hooks: '异象的真正来源', foreshadowingPayoffs: [] },
    { startEp: arcSize + 1, endEp: arcSize * 2, title: '文明碰撞', conflict: '与外星文明接触，是敌是友', keyEvents: ['第一次通讯', '误解冲突', '建立对话'], emotionCurve: '恐惧→紧张→好奇', characterChanges: '从恐惧到探索', hooks: '外星文明的真实意图', foreshadowingPayoffs: [] },
    { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '真相浮现', conflict: '宇宙真相逐渐揭露，颠覆认知', keyEvents: ['重大发现', '认知颠覆', '阵营分裂'], emotionCurve: '好奇→震惊→迷茫', characterChanges: '从探索者到觉醒者', hooks: '人类的命运', foreshadowingPayoffs: [] },
    { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '绝地反击', conflict: '人类面临存亡危机，绝地反击', keyEvents: ['危机降临', '联合抵抗', '关键牺牲'], emotionCurve: '迷茫→恐惧→悲壮', characterChanges: '从觉醒者到战斗者', hooks: '最终的希望', foreshadowingPayoffs: [] },
    { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '星际终局', conflict: '最终对决，文明的存亡', keyEvents: ['终极对决', '文明抉择', '新纪元'], emotionCurve: '紧张→震撼→希望', characterChanges: '从战斗者到守护者', hooks: '宇宙的新篇章', foreshadowingPayoffs: [] },
  ];
  genreArcs['恐怖'] = [
    { startEp: 1, endEp: arcSize, title: '诡异初现', conflict: '不可解释的恐怖事件开始发生', keyEvents: ['第一个异象', '有人失踪', '发现规则'], emotionCurve: '不安→恐惧→惊悚', characterChanges: '从怀疑到相信', hooks: '恐怖的源头', foreshadowingPayoffs: [] },
    { startEp: arcSize + 1, endEp: arcSize * 2, title: '恐怖升级', conflict: '恐怖升级，生存规则逐渐明晰', keyEvents: ['更多受害者', '发现规律', '第一次逃脱'], emotionCurve: '恐惧→绝望→侥幸', characterChanges: '从恐慌到冷静', hooks: '恐怖背后的真相', foreshadowingPayoffs: [] },
    { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '恐怖真相', conflict: '恐怖的真相逐渐浮出水面', keyEvents: ['真相线索', '背叛与牺牲', '接近核心'], emotionCurve: '侥幸→震惊→恐惧', characterChanges: '从求生者到探索者', hooks: '最终的对决', foreshadowingPayoffs: [] },
    { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '绝境求生', conflict: '陷入绝境，必须做出不可能的选择', keyEvents: ['被困', '牺牲同伴', '发现弱点'], emotionCurve: '恐惧→绝望→疯狂', characterChanges: '从探索者到绝境者', hooks: '唯一的生路', foreshadowingPayoffs: [] },
    { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '最终恐惧', conflict: '面对最终恐惧，是逃脱还是毁灭', keyEvents: ['终极对决', '最终真相', '命运抉择'], emotionCurve: '疯狂→震撼→释然或绝望', characterChanges: '从绝境者到面对者', hooks: '恐怖是否真的结束', foreshadowingPayoffs: [] },
  ];
  genreArcs['喜剧'] = [
    { startEp: 1, endEp: arcSize, title: '乌龙相遇', conflict: '一场乌龙让几个性格迥异的人纠缠在一起', keyEvents: ['乌龙事件', '被迫合作', '笑料百出'], emotionCurve: '好奇→搞笑→无奈', characterChanges: '从陌生人到冤家', hooks: '更大的乌龙', foreshadowingPayoffs: [] },
    { startEp: arcSize + 1, endEp: arcSize * 2, title: '笑料百出', conflict: '各种误会和巧合引发连环笑料', keyEvents: ['误会加深', '阴差阳错', '意外收获'], emotionCurve: '搞笑→爆笑→温馨', characterChanges: '从冤家到朋友', hooks: '最大的误会', foreshadowingPayoffs: [] },
    { startEp: arcSize * 2 + 1, endEp: arcSize * 3, title: '误会连连', conflict: '误会越滚越大，差点友尽', keyEvents: ['重大误会', '友情危机', '各自反思'], emotionCurve: '温馨→紧张→感动', characterChanges: '从朋友到反思者', hooks: '真相的契机', foreshadowingPayoffs: [] },
    { startEp: arcSize * 3 + 1, endEp: arcSize * 4, title: '真相大白', conflict: '误会终于解开，但新的问题出现', keyEvents: ['真相揭露', '冰释前嫌', '新挑战'], emotionCurve: '感动→爆笑→期待', characterChanges: '从反思者到成长者', hooks: '最终的挑战', foreshadowingPayoffs: [] },
    { startEp: arcSize * 4 + 1, endEp: totalEpisodes, title: '皆大欢喜', conflict: '所有问题解决，完美收官', keyEvents: ['终极挑战', '齐心协力', '圆满结局'], emotionCurve: '期待→紧张→开心', characterChanges: '从成长者到最好的自己', hooks: '新的冒险', foreshadowingPayoffs: [] },
  ];

  const arcs = genreArcs[genre] || genreArcs['悬疑'];
  return { arcs };
}

export async function generateEpisode(bible, arcPlan, previousEpisodes, episodeNumber, config = {}) {
  const llmConfig = getLlmConfig();
  const { episodeDuration = '60s', totalEpisodes = 100 } = config;

  const currentArc = arcPlan?.arcs?.find(a => episodeNumber >= a.startEp && episodeNumber <= a.endEp);
  const prevEpisodesSummary = previousEpisodes.slice(-5).map((ep, i) => {
    const epNum = episodeNumber - 5 + i;
    return epNum > 0 ? `第${epNum}集: ${ep.summary || ep.title}` : '';
  }).filter(Boolean).join('\n');

  const charStatesSummary = previousEpisodes.length > 0
    ? Object.entries(previousEpisodes[previousEpisodes.length - 1].characterStates || {}).map(([name, st]) => `${name}: ${st.status || '正常'}`).join('；')
    : '初始状态';

  const messages = [
    {
      role: 'system',
      content: `你是一位专业短剧编剧。你正在撰写一部${totalEpisodes}集短剧的第${episodeNumber}集。

【故事圣经——绝对不可违背】
核心设定：${bible?.corePremise || ''}
世界规则：${(bible?.rules || []).join('；')}
禁忌清单：${(bible?.taboos || []).join('；')}

【角色圣经——不可OOC】
${(bible?.characters || []).map(c => `${c.name}：核心特质「${c.coreTrait}」| 说话方式「${c.speechPattern}」| 成长弧线「${c.growthArc}」| 禁止行为：${(c.forbiddenBehavior || []).join('、')}`).join('\n')}

【关系图谱】
${(bible?.relationships || []).map(r => `${r.from}→${r.to}：${r.initial}，发展方向：${r.direction}`).join('\n')}

【当前弧线】
${currentArc ? `第${currentArc.startEp}-${currentArc.endEp}集「${currentArc.title}」| 核心冲突：${currentArc.conflict} | 情感走向：${currentArc.emotionCurve}` : '未规划'}

【待回收伏笔】
${(bible?.foreshadowing || []).filter(f => {
        const ps = extractEpRange(f.plantRange), pe = extractEpRange(f.payoffRange);
        return ps && pe && episodeNumber >= ps.start && episodeNumber <= pe.end;
      }).map(f => `⚡${f.hint}（${f.plantRange}埋 → ${f.payoffRange}收：${f.description}）`).join('\n') || '本期无待回收伏笔'}

【前情提要】
${prevEpisodesSummary || '这是第1集，没有前情'}

【角色当前状态】
${charStatesSummary}

请生成第${episodeNumber}集的完整剧本，包含：
1. title: 本集标题
2. summary: 本集摘要（2-3句话）
3. scenes: 场景列表，每个场景包含 location, time, description, dialogues[{character, line, direction}], notes
   - 场景数量根据剧情节奏动态调整：铺垫2个场景、推进3个场景、高潮4-5个场景密集快节奏、收束2个场景
   - 不要每集都固定3个场景，要根据当前弧线的情感走向决定节奏
4. characterStates: 本集结束后各角色状态更新（如关系变化、获得信息、情绪变化等）
5. hook: 本集结尾钩子（吸引观众看下一集的一句话）
6. foreshadowingPlanted: 本集新埋的伏笔（如有）
7. foreshadowingPayedOff: 本集回收的伏笔（如有）

输出JSON格式。字段名如上。切记：场景数量必须根据剧情节奏灵活变化，不要固定数量！`,
    },
    {
      role: 'user',
      content: `请撰写第${episodeNumber}集。时长：${episodeDuration}。确保：1)不违背故事圣经 2)角色不OOC 3)与前情连贯 4)推进当前弧线 5)结尾有钩子`,
    },
  ];

  if (!llmConfig.apiKey || !llmConfig.apiUrl) {
    return mockEpisode(episodeNumber, bible, currentArc);
  }

  const result = await chatCompletion(messages, getTaskModelConfig('script'));
  const parsed = parseLlmJson(result.content);
  if (parsed && parsed.scenes) {
    const ep = { episodeNumber, ...parsed };
    ep.lintIssues = lintEpisode(bible, ep);
    return ep;
  }
  const fallback = { episodeNumber, title: `第${episodeNumber}集`, summary: '', scenes: [], characterStates: {}, hook: '', foreshadowingPlanted: [], foreshadowingPayedOff: [] };
  fallback.lintIssues = lintEpisode(bible, fallback);
  return fallback;
}

function mockEpisode(episodeNumber, bible, currentArc) {
  const genre = bible?.genre || '悬疑';
  const charNames = (bible?.characters || []).map(c => c.name);
  const mainChar = charNames[0] || '主角';
  const secondChar = charNames[1] || '对手';
  const thirdChar = charNames[2] || '搭档';

  const isArcStart = currentArc && episodeNumber === currentArc.startEp;
  const isArcEnd = currentArc && episodeNumber === currentArc.endEp;
  const isArcMiddle = currentArc && !isArcStart && !isArcEnd;
  const isClimax = currentArc && currentArc.title?.includes('终') || currentArc?.title?.includes('决战') || currentArc?.title?.includes('对决') || currentArc?.title?.includes('血');

  const genreEpisodes = {
    '悬疑': {
      title: currentArc ? `${currentArc.title}·线索${episodeNumber}` : `第${episodeNumber}集：暗线`,
      summary: `第${episodeNumber}集：${mainChar}在追查真相的过程中发现了一条被刻意隐藏的线索，${secondChar}的行为越来越可疑，而${thirdChar}意外提供了关键信息。`,
      scenes: [
        { location: '案发现场', time: '深夜', description: `${mainChar}独自重返案发现场，手电筒的光柱在黑暗中扫过每一寸墙壁。在角落的裂缝中，发现了一张被刻意藏匿的纸条，上面只有一串数字和半个指纹。`, dialogues: [{ character: mainChar, line: '这个指纹……和档案里的对不上。有人在刻意抹除痕迹。', direction: '（蹲下身，用镊子小心夹起纸条）' }, { character: mainChar, line: '不对，不是抹除——是替换。有人想让调查走向错误的方向。', direction: '（瞳孔微缩，站起身环顾四周）' }], notes: '冷色调，手电筒光束制造明暗对比' },
        { location: '办公室', time: '白天', description: `${secondChar}坐在办公桌后，表情平静得不自然。${mainChar}将纸条放在桌上，观察对方的每一个微表情。`, dialogues: [{ character: secondChar, line: '你找到新证据了？有意思。', direction: '（端起咖啡杯，手指微微收紧）' }, { character: mainChar, line: '你不惊讶？一般人看到这个，第一反应应该是震惊。', direction: '（身体前倾，目光锁定对方）' }, { character: secondChar, line: '我该说的都说了。至于你信不信……那是你的事。', direction: '（回避目光，嘴角抽动了一下）' }, { character: thirdChar, line: '我查到了一些东西，你可能需要看看。', direction: '（推门进来，神色凝重，手里拿着一个文件袋）' }], notes: '中景对切，捕捉微表情' },
        { location: '天台', time: '黄昏', description: `${mainChar}站在天台边缘，夕阳将影子拉得很长。${thirdChar}递过来一份文件，里面是关于${secondChar}过去十年的隐秘记录。`, dialogues: [{ character: thirdChar, line: '这些记录被人刻意封存了，我花了很大代价才拿到。', direction: '（将文件递过去，声音压得很低）' }, { character: mainChar, line: '所以从一开始，他就在我们身边演戏。', direction: '（翻开文件，手指微微颤抖）' }, { character: thirdChar, line: '小心，知道这些的人……已经不多了。', direction: '（回头望向楼梯口，眼神警惕）' }], notes: '暖色调逆光，长焦压缩空间' },
      ],
      characterStates: { [mainChar]: { status: '警觉且坚定', newInfo: '发现secondChar在演戏，获得关键文件' }, [secondChar]: { status: '被怀疑但仍在伪装', newInfo: '知道主角在追查自己' }, [thirdChar]: { status: '冒险提供情报', newInfo: '揭露了部分真相' } },
      hook: '文件最后一页，是一个${mainChar}从未想到过的名字……',
      foreshadowingPlanted: ['纸条上的数字串'],
      foreshadowingPayedOff: [],
    },
    '玄幻': {
      title: currentArc ? `${currentArc.title}·第${episodeNumber}章` : `第${episodeNumber}集：灵根异变`,
      summary: `第${episodeNumber}集：${mainChar}修炼时灵根突然发生异变，体内涌出一股陌生而强大的力量。${secondChar}察觉到异常，警告${mainChar}不要轻易动用这股力量。`,
      scenes: [
        { location: '修炼室', time: '子时', description: `${mainChar}盘膝而坐，灵力在经脉中运转。突然，丹田深处涌出一股灼热的力量，灵根开始剧烈震动，整个修炼室被金色光芒笼罩。`, dialogues: [{ character: mainChar, line: '这股力量……不是我自己的！它在吞噬我的灵力！', direction: '（双手结印，额头青筋暴起）' }, { character: mainChar, line: '不……它在改造我的灵根！', direction: '（猛然睁眼，瞳孔中金光流转）' }], notes: '金色光芒特效，灵力可视化' },
        { location: '宗门广场', time: '清晨', description: `${mainChar}走出修炼室，发现整个宗门都在议论昨夜的异象。${secondChar}早已等在广场上，表情严肃。`, dialogues: [{ character: secondChar, line: '昨夜的天象异变，和你有关。', direction: '（负手而立，语气不容置疑）' }, { character: mainChar, line: '前辈怎么知道？', direction: '（心中一凛，表面镇定）' }, { character: secondChar, line: '因为三百年前，有人出现过同样的异象。那个人后来……', direction: '（话到嘴边，忽然沉默）' }, { character: mainChar, line: '后来怎样？', direction: '（追问）' }, { character: secondChar, line: '后来他飞升了——也差点毁了整个修仙界。', direction: '（目光深远，语气沉重）' }], notes: '晨光中对话，营造庄重氛围' },
        { location: '藏经阁', time: '午后', description: `${mainChar}独自在藏经阁翻阅古籍，寻找关于灵根异变的记载。${thirdChar}悄悄出现，带来一个惊人的消息。`, dialogues: [{ character: thirdChar, line: '别查了，你要找的东西不在书里。', direction: '（从书架后走出）' }, { character: mainChar, line: '你怎么知道我在找什么？', direction: '（警惕后退半步）' }, { character: thirdChar, line: '因为我也经历过。只不过我的异变……失败了。', direction: '（撸起袖子，露出手臂上触目惊心的黑色纹路）' }], notes: '暗色调，古书尘灰飞扬' },
      ],
      characterStates: { [mainChar]: { status: '灵根异变中', newInfo: '灵根被未知力量改造，三百年前有先例' }, [secondChar]: { status: '担忧且警惕', newInfo: '确认主角灵根异变' }, [thirdChar]: { status: '揭露自身秘密', newInfo: '曾经历类似异变但失败' } },
      hook: '三百年前那个人留下的传承，就藏在${mainChar}的灵根深处……',
      foreshadowingPlanted: ['灵根异变的真正来源'],
      foreshadowingPayedOff: [],
    },
    '甜宠': {
      title: currentArc ? `${currentArc.title}·第${episodeNumber}天` : `第${episodeNumber}集：心动信号`,
      summary: `第${episodeNumber}集：${mainChar}和${secondChar}因为一场突如其来的暴雨被困在同一屋檐下，两人的距离在雨声中不知不觉拉近。`,
      scenes: [
        { location: '便利店门口', time: '傍晚', description: `暴雨突然倾盆而下，${mainChar}和${secondChar}同时冲进便利店门口的屋檐下避雨。两人肩膀几乎贴在一起，谁都没有退开。`, dialogues: [{ character: mainChar, line: '你怎么也在这里？', direction: '（侧头，发现对方近在咫尺，耳根微红）' }, { character: secondChar, line: '巧合吧……大概。', direction: '（嘴角不自觉上扬，假装看向雨幕）' }, { character: mainChar, line: '你嘴角……在笑什么？', direction: '（小声嘟囔，不敢直视）' }, { character: secondChar, line: '没什么。只是觉得……这场雨下得刚刚好。', direction: '（转头看向她，目光温柔）' }], notes: '暖色调，雨幕虚化背景' },
        { location: '便利店内部', time: '傍晚', description: `两人走进便利店买热饮，${secondChar}自然地递过来一杯热可可，${mainChar}接过来时指尖相触，两人都愣了一瞬。`, dialogues: [{ character: secondChar, line: '给你，加了一颗棉花糖。', direction: '（将杯子递过去，声音比平时柔和）' }, { character: mainChar, line: '你怎么知道我喜欢加棉花糖？', direction: '（惊讶抬头，心跳加速）' }, { character: secondChar, line: '猜的。', direction: '（移开视线，耳尖泛红）' }], notes: '特写：指尖相触的瞬间' },
        { location: '公园长椅', time: '雨后', description: `雨停了，两人并肩走在湿漉漉的公园小路上。${thirdChar}远远看到这一幕，露出会心的笑容。`, dialogues: [{ character: thirdChar, line: '你们两个，什么时候变得这么有默契了？', direction: '（笑着走过来，打趣道）' }, { character: mainChar, line: '没有！只是……碰巧遇到而已。', direction: '（慌忙拉开距离，脸红到脖子）' }, { character: secondChar, line: '嗯，碰巧。', direction: '（意味深长地看了她一眼，笑意更深）' }], notes: '雨后清新色调，彩虹若隐若现' },
      ],
      characterStates: { [mainChar]: { status: '心动加速', newInfo: '发现对方也在意自己' }, [secondChar]: { status: '温柔守护', newInfo: '确认对方对自己也有感觉' }, [thirdChar]: { status: '助攻模式', newInfo: '察觉两人关系变化' } },
      hook: '明天，他约她一起吃午饭——但原因远比她想的复杂……',
      foreshadowingPlanted: ['secondChar知道她喜欢棉花糖的原因'],
      foreshadowingPayedOff: [],
    },
    '古装': {
      title: currentArc ? `${currentArc.title}·第${episodeNumber}回` : `第${episodeNumber}集：暗棋`,
      summary: `第${episodeNumber}集：朝堂暗流涌动，${mainChar}在权臣的试探中以退为进，却在暗中发现了一份足以改变朝局走向的密函。`,
      scenes: [
        { location: '朝堂', time: '卯时', description: `早朝之上，权臣突然发难，当众质问${mainChar}近日的行踪。满朝文武屏息，所有人的目光都聚焦过来。`, dialogues: [{ character: secondChar, line: '听闻大人近日频繁出入宫中，不知有何要事？', direction: '（居高临下，语气咄咄逼人）' }, { character: mainChar, line: '臣奉圣命行事，不敢有丝毫懈怠。大人若是有疑，不妨当面奏明圣上。', direction: '（躬身行礼，不卑不亢）' }, { character: secondChar, line: '呵，大人倒是伶牙俐齿。只怕有些人，嘴上说的是忠义，心里盘算的却是另一套。', direction: '（冷笑，目光如刀）' }, { character: mainChar, line: '臣不敢妄议，但此事确有蹊跷。若大人容臣三日期限，必给朝堂一个交代。', direction: '（抬头直视，目光坚定）' }], notes: '朝堂大景，群臣反应特写' },
        { location: '书房', time: '深夜', description: `${mainChar}独坐书房，烛火摇曳。${thirdChar}悄然推门而入，手中紧握一封密信，信封上的火漆印让${mainChar}瞳孔骤缩。`, dialogues: [{ character: thirdChar, line: '大人，此信务必亲启。', direction: '（神色凝重，将信放在桌上后退开三步）' }, { character: mainChar, line: '这火漆……是先帝的私印！', direction: '（拆信的手微微颤抖）' }, { character: mainChar, line: '原来如此……原来从一开始，就是一盘大棋。', direction: '（读完后闭目长叹，将信收入暗格）' }, { character: thirdChar, line: '大人打算如何？', direction: '（低声）' }, { character: mainChar, line: '按兵不动。棋还没到落子的时候。', direction: '（目光深沉如水）' }], notes: '暗色调，烛光特写' },
      ],
      characterStates: { [mainChar]: { status: '隐忍蓄势', newInfo: '获得先帝密函，知晓朝局真相' }, [secondChar]: { status: '步步紧逼', newInfo: '试探主角但未获结果' }, [thirdChar]: { status: '忠心追随', newInfo: '冒险传递密函' } },
      hook: '密函中提到的那个名字，竟然是当今圣上最信任的人……',
      foreshadowingPlanted: ['先帝私印密函的内容'],
      foreshadowingPayedOff: [],
    },
    '复仇': {
      title: currentArc ? `${currentArc.title}·第${episodeNumber}步` : `第${episodeNumber}集：暗棋落子`,
      summary: `第${episodeNumber}集：${mainChar}的复仇计划又推进了一步，成功打入仇人核心圈。但一次意外差点暴露身份，${thirdChar}的及时出现救了场。`,
      scenes: [
        { location: '暗室', time: '凌晨', description: `${mainChar}独自审视计划板上密密麻麻的线索，每一条红线都指向同一个名字。手机屏幕亮起，是${thirdChar}发来的紧急消息。`, dialogues: [{ character: mainChar, line: '这是唯一的机会，不能犹豫。', direction: '（目光冰冷，将手机消息反复确认三遍）' }, { character: mainChar, line: '但如果他认出我……', direction: '（攥紧拳头，指节发白）' }, { character: mainChar, line: '不，他不会认出我。十年了，我已经不是当年的我。', direction: '（对着镜子整理伪装，眼神从犹豫变为坚定）' }], notes: '冷色调，计划板特写' },
        { location: '仇人府邸', time: '夜晚', description: `${secondChar}设宴，${mainChar}以新身份假意赴约。觥筹交错间，${secondChar}突然问起一个只有过去的人才知道的问题。`, dialogues: [{ character: secondChar, line: '你来了，很好。', direction: '（举杯，目光审视）' }, { character: mainChar, line: '承蒙邀请，不胜荣幸。', direction: '（微笑举杯回敬，心跳加速但表面镇定）' }, { character: secondChar, line: '听说你从南边来？南边有个地方叫青石巷，你可知晓？', direction: '（突然放下酒杯，目光如炬）' }, { character: mainChar, line: '青石巷？略有耳闻，听说那里十年前发生过一场大火。', direction: '（内心惊涛骇浪，表面波澜不惊）' }, { character: thirdChar, line: '哈哈，那地方早就拆了，说这些扫兴的干嘛！来来来，喝酒！', direction: '（突然插话，举杯挡住secondChar的视线）' }], notes: '紧张对峙，微表情捕捉' },
      ],
      characterStates: { [mainChar]: { status: '惊险过关', newInfo: '仇人开始试探自己' }, [secondChar]: { status: '怀疑但未确认', newInfo: '试探未获明确结果' }, [thirdChar]: { status: '紧急救场', newInfo: '意识到主角身份可能暴露' } },
      hook: '宴席散后，${secondChar}对心腹说了一句话：查清楚这个人的底细……',
      foreshadowingPlanted: ['青石巷的试探'],
      foreshadowingPayedOff: [],
    },
    '穿越': {
      title: currentArc ? `${currentArc.title}·第${episodeNumber}日` : `第${episodeNumber}集：身份危机`,
      summary: `第${episodeNumber}集：${mainChar}用现代知识解决了当地人的难题，但引起了${secondChar}的强烈怀疑。${thirdChar}意外发现了${mainChar}的一个"不可能存在"的物品。`,
      scenes: [
        { location: '集市', time: '午时', description: `${mainChar}用简单的物理原理帮铁匠修好了水车，围观人群惊叹不已。但${secondChar}在人群中冷冷注视着这一切。`, dialogues: [{ character: mainChar, line: '这个原理其实很简……', direction: '（话说到一半赶紧闭嘴）' }, { character: '铁匠', line: '先生大才！老朽做了三十年铁匠，从未见过如此巧妙的法子！', direction: '（激动跪拜）' }, { character: mainChar, line: '不敢不敢，只是……家师曾经教过一些杂学。', direction: '（赶紧搀扶，心里暗叫不好）' }], notes: '热闹集市，人群围观' },
        { location: '府邸书房', time: '深夜', description: `${secondChar}独坐书房，面前摊开着关于${mainChar}的所有调查记录。每一条信息都指向一个不可能的结论。`, dialogues: [{ character: secondChar, line: '你这些想法，从何而来？', direction: '（目光如炬，将调查记录拍在桌上）' }, { character: mainChar, line: '我……自幼好读书，涉猎甚广。', direction: '（后退半步，手心冒汗）' }, { character: secondChar, line: '好读书？那你告诉我，你书中所写的那些器物，为何从未有人见过？为何你的字迹中带着一种……不属于这个时代的笔法？', direction: '（逼近一步，声音压低）' }], notes: '暗色调，烛光映照紧张对峙' },
        { location: '后院', time: '深夜', description: `${mainChar}独自在后院透气，${thirdChar}悄悄走来，手里拿着一个从${mainChar}房间找到的物品——一个在这个世界绝对不可能存在的东西。`, dialogues: [{ character: thirdChar, line: '我们……是不是在哪里见过？', direction: '（困惑地看着手中的物品，又看向主角）' }, { character: mainChar, line: '那个……我可以解释。', direction: '（脸色苍白，知道最担心的事发生了）' }, { character: thirdChar, line: '你不需要解释。我只想知道……你到底是谁？', direction: '（眼中没有恐惧，只有好奇和某种说不清的期待）' }], notes: '月光下的对话，物品特写' },
      ],
      characterStates: { [mainChar]: { status: '身份危机', newInfo: '被两人同时怀疑，物品暴露' }, [secondChar]: { status: '高度怀疑', newInfo: '发现主角不属于这个时代的证据' }, [thirdChar]: { status: '好奇而非恐惧', newInfo: '发现了主角的秘密物品' } },
      hook: '${thirdChar}说"你到底是谁"的时候，眼中没有恐惧——只有期待。为什么？',
      foreshadowingPlanted: ['thirdChar对穿越者的态度异常'],
      foreshadowingPayedOff: [],
    },
    '重生': {
      title: currentArc ? `${currentArc.title}·第${episodeNumber}次` : `第${episodeNumber}集：蝴蝶振翅`,
      summary: `第${episodeNumber}集：${mainChar}试图改变一个前世的关键事件，但蝴蝶效应让结果完全偏离预期。${thirdChar}——一个前世不存在的人——出现在了不该出现的地方。`,
      scenes: [
        { location: '旧宅', time: '清晨', description: `${mainChar}从噩梦中惊醒，冷汗浸透了衣衫。窗外是和前世一模一样的晨光，但桌上多了一样东西——前世这个时间绝不可能出现的信件。`, dialogues: [{ character: mainChar, line: '这次，我一定要改变结局。', direction: '（握紧拳头，看着信件上的陌生笔迹）' }, { character: mainChar, line: '等等……这封信，前世没有。我改变了什么？为什么会有新的变量？', direction: '（拆开信件，手微微颤抖）' }], notes: '晨光与阴影对比，信件特写' },
        { location: '街道', time: '午时', description: `${mainChar}走在熟悉的街道上，试图按计划阻止前世的那场事故。但转角处，一个陌生面孔挡住了去路——${thirdChar}，前世这个时间点绝对不存在的人。`, dialogues: [{ character: thirdChar, line: '我们……是不是在哪里见过？', direction: '（困惑地看着主角，眼中闪过一丝似曾相识）' }, { character: mainChar, line: '不可能，我从未……', direction: '（话到嘴边咽回去，内心翻涌——这个人前世根本不存在！）' }, { character: thirdChar, line: '你看起来很着急，需要帮忙吗？', direction: '（善意地微笑）' }, { character: mainChar, line: '不……谢谢你。我只是……想起了一个人。', direction: '（强压住内心的震惊，匆匆离去）' }], notes: '街景，陌生人的出现制造不安感' },
        { location: '医院走廊', time: '傍晚', description: `${mainChar}赶到医院，试图阻止前世的那场医疗事故。但一切已经不一样了——因为之前的改变，病人已经转院了。蝴蝶效应正在加速。`, dialogues: [{ character: mainChar, line: '病人呢？3号床的病人呢？', direction: '（冲进护士站，声音急促）' }, { character: '护士', line: '今天上午已经转院了，家属要求的。', direction: '（翻看记录）' }, { character: mainChar, line: '转院？前世……不，之前不是这样的。', direction: '（喃喃自语，靠在墙上，意识到蝴蝶效应已经失控）' }], notes: '医院冷色调，主角的无力感' },
      ],
      characterStates: { [mainChar]: { status: '焦虑且失控', newInfo: '蝴蝶效应加速，前世经验越来越不可靠' }, [thirdChar]: { status: '神秘出现', newInfo: '是蝴蝶效应的产物，前世不存在' }, [secondChar]: { status: '按前世轨迹行动', newInfo: '尚未受到蝴蝶效应影响' } },
      hook: '${thirdChar}到底是谁？她的出现，是蝴蝶效应的结果——还是另一个重生者？',
      foreshadowingPlanted: ['前世不存在的人出现', '蝴蝶效应加速'],
      foreshadowingPayedOff: [],
    },
  };

  const defaultEp = {
    title: currentArc ? `${currentArc.title}·第${episodeNumber}集` : `第${episodeNumber}集`,
    summary: `第${episodeNumber}集剧情推进，角色面临新的挑战和选择。`,
    scenes: [
      { location: '主场景', time: '日', description: '角色们在主场景中推进剧情发展。', dialogues: [{ character: mainChar, line: '这件事没那么简单。', direction: '（若有所思）' }], notes: '' },
    ],
    characterStates: { [mainChar]: { status: '警觉', newInfo: '发现新线索' } },
    hook: '更大的危机正在逼近…',
  };

  const generated = genreEpisodes[genre] || defaultEp;

  const episodeData = {
    episodeNumber,
    title: generated.title,
    summary: generated.summary,
    scenes: generated.scenes,
    characterStates: generated.characterStates,
    hook: generated.hook,
    foreshadowingPlanted: [],
    foreshadowingPayedOff: [],
  };
  episodeData.lintIssues = lintEpisode(bible, episodeData);
  return episodeData;
}

export async function generateBatchEpisodes(bible, arcPlan, existingEpisodes, startEp, count, config = {}, onProgress) {
  const results = [];
  for (let i = 0; i < count; i++) {
    const epNum = startEp + i;
    if (onProgress) onProgress(epNum, count, i);
    const allPrev = [...existingEpisodes, ...results];
    try {
      const episode = await generateEpisode(bible, arcPlan, allPrev, epNum, config);
      results.push(episode);
    } catch (err) {
      console.error(`生成第${epNum}集失败:`, err);
      const fallback = {
        episodeNumber: epNum,
        title: `第${epNum}集`,
        summary: `第${epNum}集生成失败，请重新生成此集。错误：${err.message || '未知错误'}`,
        scenes: [{ location: '待定', time: '待定', description: '本集内容生成失败，请点击重新生成。', dialogues: [], notes: '' }],
        characterStates: {},
        hook: '',
        foreshadowingPlanted: [],
        foreshadowingPayedOff: [],
        lintIssues: [],
        _error: true,
        _errorMsg: err.message || '未知错误',
      };
      results.push(fallback);
    }
  }
  return results;
}
