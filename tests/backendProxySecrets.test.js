import { afterEach, describe, expect, it } from 'vitest';
import {
  allowClientProxySecrets,
  getProxyEnvNames,
  resolveProxySecret,
  resolveProxyValue,
} from '../backend/services/proxySecrets.js';
import { getBackendAuthHeaders, pickProxyConfig } from '../js/backendClient.js';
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
});
