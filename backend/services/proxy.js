import { resolveProxySecret, resolveProxyValue } from './proxySecrets.js';

const REQUEST_TIMEOUT = 30000;

function requireProxySecret(domain, provider, clientValue, label) {
  const resolved = resolveProxySecret({ domain, provider, clientValue });
  if (!resolved.value) {
    throw new Error(`后端未配置${label}服务密钥`);
  }
  return resolved.value;
}

function getRunningHubAspectRatio(options = {}) {
  const sizeToRatio = {
    '1024x1024': '1:1',
    '1024x1536': '2:3',
    '1536x1024': '3:2',
    '1344x768': '16:9',
    '768x1024': '3:4',
    '2048x512': '4:1',
    '512x2048': '1:4',
  };
  return options.aspectRatio || sizeToRatio[options.size] || '1:1';
}

function getRunningHubImageEndpoint(modelId = '', options = {}) {
  if (options.referenceImageUrl || options.imageUrl || options.cref) {
    const i2i = {
      gpt_image_2_i2i: '/openapi/v2/rhart-image-g-2-official/image-to-image',
      gpt_image_2_low_i2i: '/openapi/v2/rhart-image-g-2/image-to-image',
      rhart_v1_i2i: '/openapi/v2/rhart-image-v1-official/image-to-image',
      rhart_v2_flash: '/openapi/v2/rhart-image-n-g31-flash/image-to-image',
      rhart_pro_edit: '/openapi/v2/rhart-image-n-pro-official/edit',
    };
    if (i2i[modelId]) return i2i[modelId];
  }

  const t2i = {
    'imge-2': '/openapi/v2/rhart-image-g-2-official/text-to-image',
    gpt_image_2: '/openapi/v2/rhart-image-g-2-official/text-to-image',
    gpt_image_2_low: '/openapi/v2/rhart-image-g-2/text-to-image',
    youchuan_v6: '/openapi/v2/youchuan/text-to-image-v6',
    rhart_v1_t2i: '/openapi/v2/rhart-image-v1-official/text-to-image',
    rhart_pro_t2i: '/openapi/v2/rhart-image-n-pro-official/text-to-image',
    rhart_pro_ultra: '/openapi/v2/rhart-image-n-pro-official/text-to-image-ultra',
  };
  return t2i[modelId] || t2i.gpt_image_2;
}

function buildRunningHubImagePayload(prompt, modelId, options = {}) {
  const aspectRatio = getRunningHubAspectRatio(options);
  const body = { prompt, aspectRatio, resolution: options.resolution || '1k' };
  if (options.neg) body.negativePrompt = options.neg;
  if (['imge-2', 'gpt_image_2', 'gpt_image_2_i2i'].includes(modelId)) {
    body.quality = options.quality || 'medium';
  }

  if (modelId === 'youchuan_v6') {
    if (options.cref) { body.cref = options.cref; body.cw = options.cw || 100; }
    if (options.sref) { body.sref = options.sref; body.sw = options.sw || 100; }
    if (options.imageUrl) { body.imageUrl = options.imageUrl; body.iw = options.iw || 1; }
    return body;
  }

  const referenceUrls = options.referenceImageUrl
    ? [options.referenceImageUrl]
    : (options.imageUrl ? [options.imageUrl] : []);
  if (referenceUrls.length) body.imageUrls = referenceUrls;
  return body;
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

async function fetchWithTimeout(url, options = {}, timeout = REQUEST_TIMEOUT) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

export async function proxyChat({ llmConfig, messages, options = {} }) {
  const provider = llmConfig.provider || llmConfig.detectedProviderId || 'openai_compat';
  const apiKey = requireProxySecret('LLM', provider, llmConfig.apiKey || '', 'LLM');
  const apiUrl = resolveProxyValue({
    domain: 'LLM',
    provider,
    field: 'API_URL',
    clientValue: llmConfig.apiUrl || '',
  });
  if (!apiUrl) throw new Error('后端未配置 LLM API URL');

  const model = resolveProxyValue({
    domain: 'LLM',
    provider,
    field: 'MODEL',
    clientValue: options.model || llmConfig.model || '',
    fallback: 'gpt-4o-mini',
  });
  const endpoint = `${String(apiUrl).replace(/\/+$/, '')}/v1/chat/completions`;
  const resp = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 4096,
      top_p: options.topP ?? 0.9,
      response_format: options.responseFormat,
    }),
  }, options.timeout || REQUEST_TIMEOUT);
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`LLM 代理失败 (${resp.status}): ${text.slice(0, 300)}`);
  }
  const raw = await resp.json();
  return {
    content: raw.choices?.[0]?.message?.content || '',
    rawContent: raw.choices?.[0]?.message?.content || '',
    usage: raw.usage,
    model: raw.model,
    raw,
  };
}

export async function proxyImageSubmit({ config, prompt, options = {} }) {
  const provider = config.detectedProviderId || config.provider;
  const clientKey = provider === 'runninghub' ? config.runninghubApiKey : config.customApiKey;
  const apiKey = requireProxySecret('IMAGE', provider, clientKey || '', '图像');
  const customApiUrl = resolveProxyValue({
    domain: 'IMAGE',
    provider,
    field: 'API_URL',
    clientValue: config.customApiUrl || '',
    fallback: provider === 'openai' ? 'https://api.openai.com' : '',
  });

  if (provider === 'openai') {
    if (!customApiUrl) throw new Error('后端未配置图像 API URL');
    const url = `${String(customApiUrl).replace(/\/+$/, '')}/v1/images/generations`;
    const resp = await fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: options.model || 'gpt-image-1',
        prompt,
        size: `${options.width || 1024}x${options.height || 1024}`,
        n: 1,
      }),
    });
    if (!resp.ok) throw new Error(`图像代理失败 (${resp.status})`);
    const data = await resp.json();
    return { taskId: `openai_${Date.now()}`, status: 'completed', images: data.data || [] };
  }

  if (provider === 'runninghub') {
    const modelId = options.model || config.imageModel || 'gpt_image_2';
    const endpoint = getRunningHubImageEndpoint(modelId, options);
    const url = `https://www.runninghub.ai${endpoint}`;
    const resp = await fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(buildRunningHubImagePayload(prompt, modelId, options)),
    }, options.timeout || 120000);
    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      throw new Error(`RunningHub 图像代理失败 (${resp.status}): ${text.slice(0, 300)}`);
    }
    return parseRunningHubV2Submit(await resp.json());
  }

  const apiUrl = `${String(customApiUrl || '').replace(/\/+$/, '')}/v1/images/generations`;
  if (provider !== 'runninghub' && !customApiUrl) throw new Error('后端未配置图像 API URL');
  const payload = {
    prompt,
    negative_prompt: options.neg || '',
    width: Number(options.width) || 1024,
    height: Number(options.height) || 1024,
  };
  const resp = await fetchWithTimeout(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey || ''}`,
    },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) throw new Error(`图像代理失败 (${resp.status})`);
  const data = await resp.json();
  const d = data.data || data;
  return {
    taskId: d.taskId || d.id || `task_${Date.now()}`,
    status: d.images?.length ? 'completed' : 'processing',
    images: d.images || [],
    outputs: d.outputs || [],
  };
}

export async function proxyImageStatus({ config, taskId }) {
  const provider = config.detectedProviderId || config.provider;
  if (provider === 'runninghub') {
    const apiKey = requireProxySecret('IMAGE', provider, config.runninghubApiKey || '', '图像');
    const url = 'https://www.runninghub.ai/openapi/v2/query';
    const resp = await fetchWithTimeout(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ taskId }),
    });
    if (!resp.ok) throw new Error(`图像状态代理失败 (${resp.status})`);
    const data = await resp.json();
    const result = data.data || data;
    const images = (result.results || result.outputs || [])
      .filter(o => o.url || typeof o === 'string')
      .map(o => ({ url: o.url || o }));
    return {
      taskId,
      status: result.status === 'SUCCESS' ? 'completed' : result.status === 'FAILED' ? 'failed' : 'processing',
      outputs: result.outputs || result.results || [],
      images,
      _v2Mode: true,
    };
  }
  return { taskId, status: 'completed', images: [] };
}

export async function proxyVideoSubmit({ prompt, options = {}, config = {} }) {
  const provider = config.provider || 'runninghub_video';
  const apiKey = provider === 'browser'
    ? ''
    : requireProxySecret('VIDEO', provider, config.apiKey || config.runninghubApiKey || '', '视频');
  if (!apiKey && provider !== 'browser') throw new Error('视频 API Key 未配置');

  if (provider === 'runninghub_video') {
    const url = 'https://www.runninghub.cn/task/openapi/ai-app/run';
    const resp = await fetchWithTimeout(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        apiKey,
        webappId: options.webappId || options.model || '',
        nodeInfoList: [
          { nodeId: '1', fieldName: 'prompt', fieldType: 'STRING', fieldValue: prompt, description: '提示词' },
          ...(options.imageUrl ? [{ nodeId: '2', fieldName: 'image', fieldType: 'IMAGE', fieldValue: options.imageUrl, description: '参考图' }] : []),
        ],
      }),
    }, 60000);
    if (!resp.ok) throw new Error(`视频代理失败 (${resp.status})`);
    const data = await resp.json();
    const d = data.data || data;
    return { taskId: d.taskId || d.id || `vid_${Date.now()}`, status: 'processing' };
  }

  const apiUrlBase = resolveProxyValue({
    domain: 'VIDEO',
    provider,
    field: 'API_URL',
    clientValue: config.apiUrl || config.customApiUrl || '',
  });
  if (!apiUrlBase) throw new Error('后端未配置视频 API URL');
  const apiUrl = `${String(apiUrlBase).replace(/\/+$/, '')}/v1/videos/generations`;
  const resp = await fetchWithTimeout(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ prompt, model: options.model, image_url: options.imageUrl, ...options }),
  }, 60000);
  if (!resp.ok) throw new Error(`视频代理失败 (${resp.status})`);
  const data = await resp.json();
  const d = data.data || data;
  return { taskId: d.id || d.taskId || `vid_${Date.now()}`, status: 'processing' };
}

export async function proxyVideoStatus({ config = {}, taskId, provider }) {
  const pid = provider || config.provider || 'runninghub_video';
  const apiKey = requireProxySecret('VIDEO', pid, config.apiKey || config.runninghubApiKey || '', '视频');

  if (pid === 'runninghub_video') {
    const url = `https://www.runninghub.cn/task/openapi/output/${encodeURIComponent(taskId)}`;
    const resp = await fetchWithTimeout(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!resp.ok) throw new Error(`视频状态代理失败 (${resp.status})`);
    const data = await resp.json();
    const result = data.data || data;
    return {
      taskId,
      status: result.status === 'SUCCESS' ? 'completed' : result.status === 'FAILED' ? 'failed' : 'processing',
      outputs: result.outputs || [],
      videos: (result.outputs || []).filter(o => o.url).map(o => ({ url: o.url })),
    };
  }

  return { taskId, status: 'processing' };
}

export async function proxyTTS({ text, options = {}, config = {} }) {
  const provider = config.provider || 'browser';
  const apiKey = provider === 'browser'
    ? ''
    : requireProxySecret('TTS', provider, config.apiKey || '', 'TTS');

  if (provider === 'elevenlabs') {
    const voiceId = options.voiceId || config.voiceId || '21m00Tcm4TlvDq8ikWAM';
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;
    const resp = await fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': apiKey,
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: options.modelId || 'eleven_multilingual_v2',
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
    }, 60000);
    if (!resp.ok) throw new Error(`TTS 代理失败 (${resp.status})`);
    const buffer = Buffer.from(await resp.arrayBuffer());
    return { buffer, contentType: 'audio/mpeg' };
  }

  if (provider === 'fish_audio') {
    const url = 'https://api.fish.audio/v1/tts';
    const resp = await fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        text,
        reference_id: options.referenceId || config.voiceId || '',
      }),
    }, 60000);
    if (!resp.ok) throw new Error(`TTS 代理失败 (${resp.status})`);
    const buffer = Buffer.from(await resp.arrayBuffer());
    return { buffer, contentType: resp.headers.get('content-type') || 'audio/mpeg' };
  }

  throw new Error(`后端 TTS 代理不支持供应商: ${provider}，请使用浏览器内置 TTS`);
}
