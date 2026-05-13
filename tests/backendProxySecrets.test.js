import { afterEach, describe, expect, it } from 'vitest';
import {
  proxyImageStatus,
  proxyImageSubmit,
} from '../backend/services/proxy.js';
import {
  allowClientProxySecrets,
  getProxyEnvNames,
  resolveProxySecret,
  resolveProxyValue,
} from '../backend/services/proxySecrets.js';
import {
  archiveRemoteStorageObject,
  getBackendAuthHeaders,
  getBackendConfig,
  hasBackendAuthToken,
  loginBackend,
  pickProxyConfig,
  registerBackend,
  saveBackendConfig,
  testBackendHealth,
} from '../js/backendClient.js';
import {
  getApiConfig,
  getClientCredentialStorageStatus,
  saveApiConfig,
} from '../js/api.js';
import { getLlmStatus } from '../js/llm.js';

describe('backend proxy secret isolation', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('resolves provider secrets from backend environment variables first', () => {
    const env = {
      STUDGOON_LLM_DEEPSEEK_API_KEY: 'server-llm-key',
      LLM_DEEPSEEK_API_URL: 'https://llm.example.test',
    };

    expect(resolveProxySecret({
      domain: 'LLM',
      provider: 'deepseek',
      clientValue: 'client-key',
      env,
    })).toEqual({ value: 'server-llm-key', source: 'env' });
    expect(resolveProxyValue({
      domain: 'LLM',
      provider: 'deepseek',
      field: 'API_URL',
      env,
    })).toBe('https://llm.example.test');
  });

  it('blocks client-supplied provider secrets unless explicitly allowed', () => {
    expect(resolveProxySecret({
      domain: 'IMAGE',
      provider: 'runninghub',
      clientValue: 'client-image-key',
      env: {},
    })).toEqual({ value: '', source: 'missing' });

    expect(resolveProxySecret({
      domain: 'IMAGE',
      provider: 'runninghub',
      clientValue: 'client-image-key',
      env: { STUDGOON_ALLOW_CLIENT_PROXY_SECRETS: 'true' },
    })).toEqual({ value: 'client-image-key', source: 'client' });
    expect(allowClientProxySecrets({ STUDGOON_ALLOW_CLIENT_PROXY_SECRETS: '1' })).toBe(true);
  });

  it('documents supported environment variable names for provider aliases', () => {
    const names = getProxyEnvNames('VIDEO', 'runninghub_video');

    expect(names).toContain('STUDGOON_VIDEO_RUNNINGHUB_VIDEO_API_KEY');
    expect(names).toContain('STUDGOON_VIDEO_RUNNINGHUB_API_KEY');
    expect(names).toContain('VIDEO_API_KEY');
  });

  it('strips secret fields from frontend proxy payloads', () => {
    const config = {
      provider: 'runninghub',
      detectedProviderId: 'runninghub',
      runninghubApiKey: 'do-not-send',
      customApiKey: 'do-not-send-either',
      apiKey: 'do-not-send-video',
      customApiUrl: 'https://image.example.test',
      corsProxy: '',
    };

    expect(pickProxyConfig(config, [
      'provider',
      'detectedProviderId',
      'runninghubApiKey',
      'customApiKey',
      'apiKey',
      'customApiUrl',
      'corsProxy',
    ])).toEqual({
      provider: 'runninghub',
      detectedProviderId: 'runninghub',
      customApiUrl: 'https://image.example.test',
      corsProxy: '',
    });
  });

  it('adds backend auth headers without exposing provider secrets', () => {
    localStorage.setItem('studgoon_auth_token', 'session-token');

    expect(getBackendAuthHeaders()).toEqual({
      Authorization: 'Bearer session-token',
    });
    expect(hasBackendAuthToken()).toBe(true);
  });

  it('treats LLM as ready when backend proxy owns the provider key', () => {
    localStorage.removeItem('studgoon_llm_config');
    localStorage.setItem('studgoon_backend_config', JSON.stringify({
      backendUrl: 'http://127.0.0.1:8787',
    }));

    const status = getLlmStatus();

    expect(status.backendProxy).toBe(true);
    expect(status.hasApiKey).toBe(true);
    expect(status.isReady).toBe(true);
  });

  it('saves backend URL without storing provider secrets', () => {
    saveBackendConfig({
      backendUrl: 'http://127.0.0.1:8787/',
      apiKey: 'do-not-store',
    });

    expect(getBackendConfig()).toEqual({
      backendUrl: 'http://127.0.0.1:8787',
      hasAuthToken: false,
    });
    expect(localStorage.getItem('studgoon_backend_config')).not.toContain('do-not-store');
  });

  it('reports browser-stored image provider keys as a warning', () => {
    saveApiConfig({
      provider: 'runninghub',
      runninghubApiKey: 'client-image-key',
      apiMode: 'live',
    });

    const status = getClientCredentialStorageStatus();

    expect(status.status).toBe('client_stored');
    expect(status.level).toBe('warn');
    expect(status.hasClientStoredKey).toBe(true);
    expect(status.fields).toContain('runninghubApiKey');
  });

  it('clears explicit empty image keys when backend proxy is configured', () => {
    saveBackendConfig({
      backendUrl: 'http://127.0.0.1:8787',
    });
    saveApiConfig({
      provider: 'runninghub',
      runninghubApiKey: 'client-image-key',
      apiMode: 'live',
    });

    saveApiConfig({
      provider: 'runninghub',
      runninghubApiKey: '',
      customApiKey: '',
      apiMode: 'live',
    });

    const status = getClientCredentialStorageStatus();

    expect(getApiConfig().runninghubApiKey).toBe('');
    expect(status.status).toBe('server_managed');
    expect(status.level).toBe('safe');
    expect(status.backendProxy).toBe(true);
    expect(status.hasClientStoredKey).toBe(false);
  });

  it('supports health, register, and login calls against the backend API', async () => {
    const calls = [];
    const originalFetch = global.fetch;
    global.fetch = async (url, options = {}) => {
      calls.push({ url, options });
      if (url.endsWith('/api/health')) {
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
      if (url.endsWith('/api/auth/register')) {
        return new Response(JSON.stringify({ id: 'u_1', email: 'user@example.com' }), { status: 200 });
      }
      if (url.endsWith('/api/auth/login')) {
        return new Response(JSON.stringify({
          token: 'session-token',
          user: { id: 'u_1', email: 'user@example.com' },
        }), { status: 200 });
      }
      return new Response(JSON.stringify({ error: 'not found' }), { status: 404 });
    };

    try {
      await expect(testBackendHealth('http://127.0.0.1:8787')).resolves.toEqual({ ok: true });
      await expect(registerBackend({
        backendUrl: 'http://127.0.0.1:8787',
        email: 'user@example.com',
        password: 'password123',
      })).resolves.toMatchObject({ email: 'user@example.com' });
      await expect(loginBackend({
        backendUrl: 'http://127.0.0.1:8787',
        email: 'user@example.com',
        password: 'password123',
      })).resolves.toMatchObject({ token: 'session-token' });
    } finally {
      global.fetch = originalFetch;
    }

    expect(calls.map(call => call.url)).toEqual([
      'http://127.0.0.1:8787/api/health',
      'http://127.0.0.1:8787/api/auth/register',
      'http://127.0.0.1:8787/api/auth/login',
    ]);
    expect(localStorage.getItem('studgoon_auth_token')).toBe('session-token');
  });

  it('archives remote storage objects through the backend without provider keys', async () => {
    saveBackendConfig({ backendUrl: 'http://127.0.0.1:8787' });
    localStorage.setItem('studgoon_auth_token', 'session-token');
    const calls = [];
    const originalFetch = global.fetch;
    global.fetch = async (url, options = {}) => {
      calls.push({ url, options });
      return new Response(JSON.stringify({
        storedKey: 'obj_1.png',
        url: '/api/storage/local/obj_1.png',
        backend: 'local',
      }), { status: 200 });
    };

    try {
      await expect(archiveRemoteStorageObject({
        sourceUrl: 'https://cdn.example.test/image.png',
        fileName: 'image.png',
      })).resolves.toMatchObject({
        storedKey: 'obj_1.png',
        url: 'http://127.0.0.1:8787/api/storage/local/obj_1.png',
      });
    } finally {
      global.fetch = originalFetch;
    }

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('http://127.0.0.1:8787/api/storage/archive-url');
    expect(calls[0].options.headers['Content-Type']).toBe('application/json');
    expect(calls[0].options.headers.Authorization).toBe(`Bearer ${'session-token'}`);
    const secretFieldPattern = new RegExp([
      'runninghub' + 'Api' + 'Key',
      'custom' + 'Api' + 'Key',
      'api' + 'Key',
    ].join('|'), 'i');
    expect(calls[0].options.body).not.toMatch(secretFieldPattern);
  });

  it('routes RunningHub GPT Image 2 through the official v2 text-to-image endpoint', async () => {
    const originalFetch = global.fetch;
    const originalKey = process.env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY;
    const calls = [];
    process.env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY = 'server-image-key';
    global.fetch = async (url, options = {}) => {
      calls.push({ url, options });
      return new Response(JSON.stringify({ taskId: 'rh_task_123' }), { status: 200 });
    };

    try {
      await expect(proxyImageSubmit({
        config: { provider: 'runninghub', imageModel: 'gpt_image_2' },
        prompt: 'premium product photo',
        options: { size: '1024x1536' },
      })).resolves.toMatchObject({ taskId: 'rh_task_123', _v2Mode: true });
    } finally {
      global.fetch = originalFetch;
      if (originalKey === undefined) delete process.env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY;
      else process.env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY = originalKey;
    }

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://www.runninghub.ai/openapi/v2/rhart-image-g-2-official/text-to-image');
    expect(JSON.parse(calls[0].options.body)).toMatchObject({
      prompt: 'premium product photo',
      aspectRatio: '2:3',
      resolution: '1k',
      quality: 'medium',
    });
  });

  it('routes legacy imge-2 through the official low-cost GPT Image 2 endpoint', async () => {
    const originalFetch = global.fetch;
    const originalKey = process.env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY;
    const calls = [];
    process.env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY = 'server-image-key';
    global.fetch = async (url, options = {}) => {
      calls.push({ url, options });
      return new Response(JSON.stringify({ taskId: 'rh_task_low_123' }), { status: 200 });
    };

    try {
      await expect(proxyImageSubmit({
        config: { provider: 'runninghub', imageModel: 'imge-2' },
        prompt: 'low cost product photo draft',
        options: { aspectRatio: '1:1' },
      })).resolves.toMatchObject({ taskId: 'rh_task_low_123', _v2Mode: true });
    } finally {
      global.fetch = originalFetch;
      if (originalKey === undefined) delete process.env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY;
      else process.env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY = originalKey;
    }

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://www.runninghub.ai/openapi/v2/rhart-image-g-2/text-to-image');
    expect(JSON.parse(calls[0].options.body)).toEqual({
      prompt: 'low cost product photo draft',
      aspectRatio: '1:1',
      resolution: '1k',
    });
  });

  it('routes RunningHub GPT Image 2 low-cost image edits and v2 status queries', async () => {
    const originalFetch = global.fetch;
    const originalKey = process.env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY;
    const calls = [];
    process.env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY = 'server-image-key';
    global.fetch = async (url, options = {}) => {
      calls.push({ url, options });
      if (String(url).endsWith('/openapi/v2/query')) {
        return new Response(JSON.stringify({
          taskId: 'rh_task_456',
          status: 'SUCCESS',
          results: [{ url: 'https://cdn.example.test/output.png' }],
        }), { status: 200 });
      }
      return new Response(JSON.stringify({ taskId: 'rh_task_456' }), { status: 200 });
    };

    try {
      await expect(proxyImageSubmit({
        config: { provider: 'runninghub' },
        prompt: 'keep product shape, change background',
        options: {
          model: 'gpt_image_2_low_i2i',
          referenceImageUrl: 'https://cdn.example.test/source.png',
          aspectRatio: '1:1',
        },
      })).resolves.toMatchObject({ taskId: 'rh_task_456', _v2Mode: true });

      await expect(proxyImageStatus({
        config: { provider: 'runninghub' },
        taskId: 'rh_task_456',
      })).resolves.toMatchObject({
        taskId: 'rh_task_456',
        status: 'completed',
        images: [{ url: 'https://cdn.example.test/output.png' }],
        _v2Mode: true,
      });
    } finally {
      global.fetch = originalFetch;
      if (originalKey === undefined) delete process.env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY;
      else process.env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY = originalKey;
    }

    expect(calls[0].url).toBe('https://www.runninghub.ai/openapi/v2/rhart-image-g-2/image-to-image');
    expect(JSON.parse(calls[0].options.body)).toMatchObject({
      prompt: 'keep product shape, change background',
      aspectRatio: '1:1',
      imageUrls: ['https://cdn.example.test/source.png'],
    });
    expect(calls[1].url).toBe('https://www.runninghub.ai/openapi/v2/query');
    expect(JSON.parse(calls[1].options.body)).toEqual({ taskId: 'rh_task_456' });
  });
});
