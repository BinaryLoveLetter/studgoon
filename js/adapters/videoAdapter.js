import { VIDEO_PROVIDERS } from '../providers/video.js';

const VIDEO_CONFIG_KEY = 'studgoon_video_config';

export function getVideoConfig() {
  const raw = localStorage.getItem(VIDEO_CONFIG_KEY);
  let localConfig = {};
  if (raw) {
    try { localConfig = JSON.parse(raw); } catch (e) {}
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
  localStorage.setItem(VIDEO_CONFIG_KEY, JSON.stringify({ ...current, ...config }));
}

export function getVideoStatus() {
  const config = getVideoConfig();
  const provider = config.provider ? VIDEO_PROVIDERS[config.provider] : null;
  return {
    configured: !!(config.provider && config.apiKey),
    provider: config.provider,
    providerName: provider?.name || '未配置',
    providerIcon: provider?.icon || '❓',
    model: config.model || provider?.defaultModel || '',
    capabilities: provider?.capabilities || [],
  };
}

function buildHeaders(config, provider) {
  const headers = { 'Content-Type': 'application/json' };
  const authType = provider.authType || 'bearer';
  if (authType === 'bearer' && config.apiKey) {
    headers['Authorization'] = `Bearer ${config.apiKey}`;
  } else if (authType === 'token' && config.apiKey) {
    headers['Authorization'] = `Token ${config.apiKey}`;
  } else if (authType === 'apiKey' && config.apiKey) {
    headers['Authorization'] = `Bearer ${config.apiKey}`;
  }
  if (config.provider === 'runway') {
    headers['X-Runway-Version'] = '2024-11-06';
  }
  return headers;
}

function buildUrl(baseUrl, endpoint, corsProxy) {
  const url = `${baseUrl}${endpoint}`.replace(/\/+/g, (m, offset) => offset === 0 ? m : '/');
  if (corsProxy) return `${corsProxy}${encodeURIComponent(url)}`;
  return url;
}

const VIDEO_ADAPTERS = {
  runway: {
    buildSubmitBody(prompt, options, config, provider) {
      const isImageToVideo = !!options.imageUrl;
      const endpoint = isImageToVideo ? provider.apiEndpoints.imageToVideo : provider.apiEndpoints.textToVideo;
      const body = {
        model: config.model || provider.defaultModel,
        promptText: prompt,
        ratio: options.ratio || '1280:720',
        duration: options.duration || 5,
      };
      if (isImageToVideo) body.promptImage = options.imageUrl;
      if (options.seed !== undefined) body.seed = options.seed;
      return { endpoint, body };
    },
    extractTaskId(data) { return data.id; },
    buildStatusEndpoint(taskId) { return `/v1/tasks/${taskId}`; },
    parseStatus(data) {
      const status = data.status === 'SUCCEEDED' ? 'completed' : data.status === 'FAILED' ? 'failed' : 'processing';
      const videos = data.output ? [{ url: data.output[0] || data.output }] : [];
      return { status, videos };
    },
  },
  kling: {
    buildSubmitBody(prompt, options, config, provider) {
      const isImageToVideo = !!options.imageUrl;
      const endpoint = isImageToVideo ? provider.apiEndpoints.imageToVideo : provider.apiEndpoints.textToVideo;
      const body = {
        model: config.model || provider.defaultModel,
        prompt,
        duration: options.duration || '5',
        aspect_ratio: options.aspectRatio || '16:9',
      };
      if (isImageToVideo) { body.image = options.imageUrl; body.image_type = 'url'; }
      if (options.neg) body.negative_prompt = options.neg;
      if (options.cfg !== undefined) body.cfg_scale = options.cfg;
      if (options.mode) body.mode = options.mode;
      if (options.seed !== undefined) body.seed = options.seed;
      return { endpoint, body };
    },
    extractTaskId(data) { return data.data?.task_id || data.data?.id || data.task_id; },
    buildStatusEndpoint(taskId) { return `/v1/videos/${taskId}`; },
    parseStatus(data) {
      const taskData = data.data || data;
      const status = taskData.task_status === 'succeed' ? 'completed' : taskData.task_status === 'failed' ? 'failed' : 'processing';
      const videos = (taskData.task_result?.videos || []).map(v => ({ url: v.url, duration: v.duration }));
      return { status, videos };
    },
  },
  sora: {
    buildSubmitBody(prompt, options, config, provider) {
      const endpoint = provider.apiEndpoints.createVideo;
      const body = {
        model: config.model || provider.defaultModel,
        prompt,
        size: options.size || '1280x720',
        duration: options.duration || 5,
      };
      if (options.imageUrl) body.image_url = options.imageUrl;
      return { endpoint, body };
    },
    extractTaskId(data) { return data.id; },
    buildStatusEndpoint(taskId) { return `/v1/videos/${taskId}`; },
    parseStatus(data) {
      const status = data.status === 'completed' ? 'completed' : data.status === 'failed' ? 'failed' : 'processing';
      const videos = data.url ? [{ url: data.url }] : [];
      return { status, videos };
    },
  },
  pika: {
    buildSubmitBody(prompt, options, config, provider) {
      const endpoint = provider.apiEndpoints.generate;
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
      return { endpoint, body };
    },
    extractTaskId(data) { return data.pikaJobId || data.id; },
    buildStatusEndpoint(taskId) { return `/web/jobs/${taskId}`; },
    parseStatus(data) {
      const status = data.status === 'completed' ? 'completed' : data.status === 'failed' ? 'failed' : 'processing';
      const videos = data.result?.url ? [{ url: data.result.url }] : [];
      return { status, videos };
    },
  },
  seedance: {
    buildSubmitBody(prompt, options, config, provider) {
      const endpoint = options.imageUrl ? provider.apiEndpoints.imageToVideo : provider.apiEndpoints.textToVideo;
      const body = {
        model: config.model || provider.defaultModel,
        prompt,
        duration: options.duration || 5,
        aspect_ratio: options.aspectRatio || '16:9',
      };
      if (options.imageUrl) body.image_url = options.imageUrl;
      if (options.seed !== undefined) body.seed = options.seed;
      return { endpoint, body };
    },
    extractTaskId(data) { return data.data?.task_id || data.task_id; },
    buildStatusEndpoint(taskId) { return `/v1/video/task/${taskId}`; },
    parseStatus(data) {
      const taskData = data.data || data;
      const status = taskData.status === 'completed' || taskData.status === 'success' ? 'completed' : taskData.status === 'failed' ? 'failed' : 'processing';
      const videos = taskData.video_url ? [{ url: taskData.video_url }] : taskData.videos || [];
      return { status, videos };
    },
  },
  hailuo: {
    buildSubmitBody(prompt, options, config, provider) {
      const endpoint = options.imageUrl ? provider.apiEndpoints.imageToVideo : provider.apiEndpoints.textToVideo;
      const body = {
        model: config.model || provider.defaultModel,
        prompt,
        duration: options.duration || 6,
      };
      if (options.imageUrl) body.image_url = options.imageUrl;
      return { endpoint, body };
    },
    extractTaskId(data) { return data.data?.task_id || data.task_id; },
    buildStatusEndpoint(taskId) { return `/v1/video/task/${taskId}`; },
    parseStatus(data) {
      const taskData = data.data || data;
      const status = taskData.status === 'completed' || taskData.status === 'success' ? 'completed' : taskData.status === 'failed' ? 'failed' : 'processing';
      const videos = taskData.video_url ? [{ url: taskData.video_url }] : taskData.videos || [];
      return { status, videos };
    },
  },
  vidu: {
    buildSubmitBody(prompt, options, config, provider) {
      const endpoint = provider.apiEndpoints.create;
      const body = {
        model: config.model || provider.defaultModel,
        prompt,
        duration: options.duration || 4,
        resolution: options.resolution || '1080p',
      };
      if (options.imageUrl) body.image_url = options.imageUrl;
      if (options.endImageUrl) body.end_image_url = options.endImageUrl;
      return { endpoint, body };
    },
    extractTaskId(data) { return data.data?.task_id || data.task_id; },
    buildStatusEndpoint(taskId) { return `/v1/video/task/${taskId}`; },
    parseStatus(data) {
      const taskData = data.data || data;
      const status = taskData.status === 'completed' ? 'completed' : taskData.status === 'failed' ? 'failed' : 'processing';
      const videos = taskData.url ? [{ url: taskData.url }] : [];
      return { status, videos };
    },
  },
  replicate_video: {
    buildSubmitBody(prompt, options, config, provider) {
      const endpoint = provider.apiEndpoints.predictions;
      const body = {
        model: config.model || provider.defaultModel,
        input: { prompt },
      };
      if (options.imageUrl) body.input.image = options.imageUrl;
      if (options.duration) body.input.duration = options.duration;
      return { endpoint, body };
    },
    extractTaskId(data) { return data.id; },
    buildStatusEndpoint(taskId) { return `/v1/predictions/${taskId}`; },
    parseStatus(data) {
      const status = data.status === 'succeeded' ? 'completed' : data.status === 'failed' ? 'failed' : 'processing';
      const videos = data.output ? (Array.isArray(data.output) ? data.output.map(u => ({ url: u })) : [{ url: data.output }]) : [];
      return { status, videos };
    },
  },
  fal_video: {
    buildSubmitBody(prompt, options, config, provider) {
      const modelId = config.model || provider.defaultModel;
      const endpoint = `/${modelId}`;
      const body = { prompt };
      if (options.imageUrl) body.image_url = options.imageUrl;
      if (options.duration) body.duration = `${options.duration}`;
      if (options.aspectRatio) body.aspect_ratio = options.aspectRatio;
      return { endpoint, body };
    },
    extractTaskId(data) { return data.request_id; },
    buildStatusEndpoint(taskId, config, provider) {
      const modelId = config.model || provider.defaultModel;
      return `/${modelId}/requests/${taskId}/status`;
    },
    parseStatus(data) {
      const status = data.status === 'COMPLETED' ? 'completed' : data.status === 'FAILED' ? 'failed' : 'processing';
      return { status, videos: [], needsResultFetch: data.status === 'COMPLETED' };
    },
    buildResultEndpoint(taskId, config, provider) {
      const modelId = config.model || provider.defaultModel;
      return `/${modelId}/requests/${taskId}`;
    },
    parseResult(data) {
      const videos = data.video ? [{ url: data.video.url }] : [];
      return { status: 'completed', videos };
    },
  },
  runninghub_video: {
    buildSubmitBody(prompt, options, config, provider) {
      const endpoint = options.webappId ? provider.apiEndpoints.runAiApp : provider.apiEndpoints.runComfyui;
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
      return { endpoint, body };
    },
    extractTaskId(data) {
      const result = data.data || data;
      return result.taskId || result.task_id;
    },
    buildStatusEndpoint(taskId, config, provider) {
      return `${provider.apiEndpoints.getTaskOutput}/${taskId}`;
    },
    parseStatus(data) {
      const result = data.data || data;
      const status = result.status === 'SUCCESS' ? 'completed' : result.status === 'FAILED' ? 'failed' : 'processing';
      const videos = (result.outputs || []).map(o => ({ url: o.url || o }));
      return { status, videos };
    },
  },
};

export async function submitVideoTask(prompt, options = {}, fetchFn) {
  const config = getVideoConfig();
  if (!config.provider) throw new Error('请先配置视频 API 供应商');
  const provider = VIDEO_PROVIDERS[config.provider];
  if (!provider) throw new Error(`未知的视频供应商: ${config.provider}`);

  const noKeyNeeded = provider.authType === 'none';
  if (!config.apiKey && !noKeyNeeded && config.provider !== 'runninghub_video') {
    throw new Error('请先配置视频 API Key');
  }

  const adapter = VIDEO_ADAPTERS[config.provider];
  if (!adapter) throw new Error(`暂不支持的视频供应商: ${config.provider}`);

  const { endpoint, body } = adapter.buildSubmitBody(prompt, options, config, provider);
  const headers = buildHeaders(config, provider);
  const url = buildUrl(config.apiUrl || provider.baseUrl, endpoint, config.corsProxy);

  const resp = await fetchFn(url, { method: 'POST', headers, body: JSON.stringify(body) }, 30000);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`${provider.name} 请求失败 (${resp.status}): ${text.slice(0, 200)}`);
  }
  const data = await resp.json();
  const taskId = adapter.extractTaskId(data);
  return { taskId, status: 'processing', provider: config.provider };
}

export async function getVideoTaskStatus(taskId, providerId, fetchFn) {
  const config = getVideoConfig();
  const pid = providerId || config.provider;
  const provider = VIDEO_PROVIDERS[pid];
  if (!provider) return { taskId, status: 'processing', videos: [] };

  const adapter = VIDEO_ADAPTERS[pid];
  if (!adapter) return { taskId, status: 'processing', videos: [] };

  const headers = buildHeaders(config, provider);
  const statusEndpoint = adapter.buildStatusEndpoint(taskId, config, provider);
  const url = buildUrl(config.apiUrl || provider.baseUrl, statusEndpoint, config.corsProxy);

  const resp = await fetchFn(url, { method: 'GET', headers }, 15000);
  if (!resp.ok) throw new Error(`查询 ${provider.name} 任务失败 (${resp.status})`);
  const data = await resp.json();
  const parsed = adapter.parseStatus(data);

  if (parsed.needsResultFetch && adapter.buildResultEndpoint) {
    const resultEndpoint = adapter.buildResultEndpoint(taskId, config, provider);
    const resultUrl = buildUrl(config.apiUrl || provider.baseUrl, resultEndpoint, config.corsProxy);
    const resultResp = await fetchFn(resultUrl, { method: 'GET', headers }, 15000);
    if (resultResp.ok) {
      const resultData = await resultResp.json();
      return { taskId, ...adapter.parseResult(resultData) };
    }
  }

  return { taskId, ...parsed };
}

export async function pollVideoTaskUntilDone(taskId, providerId, fetchFn, onProgress, maxAttempts = 120) {
  for (let i = 0; i < maxAttempts; i++) {
    const result = await getVideoTaskStatus(taskId, providerId, fetchFn);
    if (result.status === 'completed' || result.status === 'success') return result;
    if (result.status === 'failed' || result.status === 'error') throw new Error(result.message || '视频生成任务失败');
    if (onProgress) onProgress(result, i);
    await new Promise(r => setTimeout(r, 5000));
  }
  throw new Error('视频生成任务超时');
}

export async function submitVideoAndPoll(prompt, options, fetchFn, onProgress) {
  const submitResult = await submitVideoTask(prompt, options, fetchFn);
  const taskId = submitResult.taskId || submitResult.task_id;
  if (!taskId) throw new Error('未获取到视频任务 ID');
  if (submitResult.status === 'completed' && submitResult.videos?.length > 0) return submitResult;
  return pollVideoTaskUntilDone(taskId, submitResult.provider, fetchFn, onProgress);
}

export { VIDEO_ADAPTERS, VIDEO_CONFIG_KEY };
