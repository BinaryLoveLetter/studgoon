import { afterEach, describe, expect, it } from 'vitest';
import {
  allowClientProxySecrets,
  getProxyEnvNames,
  resolveProxySecret,
  resolveProxyValue,
} from '../backend/services/proxySecrets.js';
import {
  getBackendAuthHeaders,
  getBackendConfig,
  loginBackend,
  pickProxyConfig,
  registerBackend,
  saveBackendConfig,
  testBackendHealth,
} from '../js/backendClient.js';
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
});
