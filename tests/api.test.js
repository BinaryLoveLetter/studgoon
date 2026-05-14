import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

// Mock fetch
const mockFetch = vi.fn();
globalThis.fetch = mockFetch;

// Mock localStorage
const store = {};
globalThis.localStorage = {
  getItem: vi.fn((k) => store[k] ?? null),
  setItem: vi.fn((k, v) => { store[k] = v; }),
  removeItem: vi.fn((k) => { delete store[k]; }),
};
globalThis.navigator = { onLine: true };

// Mock backendClient
vi.mock('../js/backendClient.js', () => ({
  getBackendBaseUrl: vi.fn(() => 'http://localhost:3001'),
  getBackendJsonHeaders: vi.fn(() => ({ 'Content-Type': 'application/json' })),
  hasBackendProxy: vi.fn(() => false),
  pickProxyConfig: vi.fn((c) => c),
}));

// Mock crypto module
vi.mock('../js/utils/crypto.js', () => ({
  encryptConfigSync: vi.fn((c) => c),
  decryptConfigSync: vi.fn((c) => c),
}));

const api = await import('../js/api.js');

function resetStore() {
  Object.keys(store).forEach(k => delete store[k]);
  vi.clearAllMocks();
  mockFetch.mockReset();
}

describe('api.js — Core API Layer', () => {
  beforeEach(resetStore);
  afterEach(resetStore);

  // ==================== Configuration ====================
  describe('getApiConfig()', () => {
    it('returns default config when nothing is stored', () => {
      const cfg = api.getApiConfig();
      expect(cfg).toBeDefined();
      expect(cfg.provider).toBeTruthy();
      expect(cfg.apiMode).toBeTruthy(); // default from env
    });

    it('respects stored config in localStorage', () => {
      store['studgoon_api_config'] = JSON.stringify({
        provider: 'siliconflow',
        customApiUrl: 'https://custom.api',
        corsProxy: 'https://proxy.example.com',
        apiMode: 'live',
        runninghubApiKey: 'test-rh-key',
      });
      const cfg = api.getApiConfig();
      expect(cfg.provider).toBe('siliconflow');
      expect(cfg.customApiUrl).toBe('https://custom.api');
      expect(cfg.apiMode).toBe('live');
    });
  });

  describe('saveApiConfig()', () => {
    it('persists config to localStorage', () => {
      api.saveApiConfig({ provider: 'fal', apiMode: 'live' });
      const raw = store['studgoon_api_config'];
      expect(raw).toBeTruthy();
      const parsed = JSON.parse(raw);
      expect(parsed.provider).toBe('fal');
    });
  });

  describe('isMockMode()', () => {
    it('returns true when apiMode is mock', () => {
      store['studgoon_api_config'] = JSON.stringify({ apiMode: 'mock' });
      expect(api.isMockMode()).toBe(true);
    });

    it('returns false when apiMode is live', () => {
      store['studgoon_api_config'] = JSON.stringify({ apiMode: 'live' });
      expect(api.isMockMode()).toBe(false);
    });
  });

  describe('getApiStatus()', () => {
    it('returns status with mode/provider/hasKey/hasUrl', () => {
      store['studgoon_api_config'] = JSON.stringify({
        provider: 'runninghub',
        apiMode: 'live',
        runninghubApiKey: 'test-key',
      });
      const status = api.getApiStatus();
      expect(status).toHaveProperty('mode');
      expect(status).toHaveProperty('provider');
      expect(typeof status.mode).toBe('string');
      expect(typeof status.provider).toBe('string');
    });
  });

  describe('getClientCredentialStorageStatus()', () => {
    it('reports credential storage state', () => {
      store['studgoon_api_config'] = JSON.stringify({ apiMode: 'live' });
      const status = api.getClientCredentialStorageStatus();
      expect(status).toHaveProperty('status');
      expect(status).toHaveProperty('level');
      expect(status).toHaveProperty('message');
      expect(typeof status.status).toBe('string');
    });

    it('detects client-stored keys', () => {
      store['studgoon_api_config'] = JSON.stringify({
        apiMode: 'live',
        runninghubApiKey: 'test-rh-key',
      });
      const status = api.getClientCredentialStorageStatus();
      expect(status.status).toBe('client_stored');
      expect(status.level).toBe('warn');
    });
  });

  // ==================== Mock Mode ====================
  describe('submitTask() — Mock Mode', () => {
    it('returns a mock result when apiMode is mock', async () => {
      store['studgoon_api_config'] = JSON.stringify({
        apiMode: 'mock',
        provider: 'siliconflow',
      });
      const result = await api.submitTask('a test prompt');
      expect(result).toBeDefined();
      expect(result.taskId).toBeTruthy();
    });

    it('rejects empty prompts', async () => {
      store['studgoon_api_config'] = JSON.stringify({ apiMode: 'mock' });
      await expect(api.submitTask('')).rejects.toThrow('提示词不能为空');
    });

    it('rejects overly long prompts', async () => {
      store['studgoon_api_config'] = JSON.stringify({ apiMode: 'mock' });
      const long = 'x'.repeat(10001);
      await expect(api.submitTask(long)).rejects.toThrow('过长');
    });

    it('accepts prompts at the boundary (9999 chars)', async () => {
      store['studgoon_api_config'] = JSON.stringify({ apiMode: 'mock' });
      const ok = 'a'.repeat(9999);
      const result = await api.submitTask(ok);
      expect(result).toBeDefined();
    });
  });

  // ==================== getTaskStatus ====================
  describe('getTaskStatus()', () => {
    it('returns mock status in mock mode', async () => {
      store['studgoon_api_config'] = JSON.stringify({ apiMode: 'mock' });
      const status = await api.getTaskStatus('mock-task-123');
      expect(status).toBeDefined();
      expect(status.taskId).toBe('mock-task-123');
    });
  });

  // ==================== pollTaskUntilDone ====================
  describe('pollTaskUntilDone()', () => {
    it('resolves immediately in mock mode', async () => {
      store['studgoon_api_config'] = JSON.stringify({ apiMode: 'mock' });
      const result = await api.pollTaskUntilDone('mock-task-456', null, 5);
      expect(result).toBeDefined();
      expect(result.status).toBe('completed');
    });

    it('respects maxAttempts limit', async () => {
      store['studgoon_api_config'] = JSON.stringify({
        apiMode: 'live',
        provider: 'runninghub',
        runninghubApiKey: 'test-key',
      });

      // Mock fetch to always return 'processing'
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ status: 'processing', taskId: 'running' }),
      });

      await expect(
        api.pollTaskUntilDone('running-task', null, 2)
      ).rejects.toThrow();
    }, 15000);
  });

  // ==================== submitAndPoll ====================
  describe('submitAndPoll()', () => {
    it('returns result in mock mode', async () => {
      store['studgoon_api_config'] = JSON.stringify({ apiMode: 'mock' });
      const result = await api.submitAndPoll('test prompt', {});
      expect(result).toBeDefined();
      expect(result.taskId).toBeTruthy();
    }, 10000);
  });

  // ==================== downloadImage ====================
  describe('downloadImage()', () => {
    it('handles data: URIs directly', async () => {
      const dataUri = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjwvc3ZnPg==';
      const result = await api.downloadImage(dataUri);
      expect(result).toBe(dataUri);
    });

    it('returns original URL on network failure', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));
      const result = await api.downloadImage('https://example.com/expired-image.png');
      expect(result).toBe('https://example.com/expired-image.png');
    });
  });

  // ==================== CircuitBreaker ====================
  describe('CircuitBreaker integration', () => {
    it('throws circuit breaker error after repeated failures', async () => {
      store['studgoon_api_config'] = JSON.stringify({
        apiMode: 'live',
        provider: 'siliconflow',
        customApiUrl: 'https://api.test',
      });

      mockFetch.mockRejectedValue(new Error('429 请求频繁'));

      // Fail 3+ times to open circuit
      for (let i = 0; i < 4; i++) {
        try { await api.submitTask('circuit breaker test'); } catch (e) {}
      }

      // Circuit should now be open (breaker throws before reaching fetch)
      await expect(api.submitTask('should be rejected')).rejects.toThrow('熔断');
    });
  });

  // ==================== Video ====================
  describe('Video configuration', () => {
    it('getVideoConfig returns defaults', () => {
      const cfg = api.getVideoConfig();
      expect(cfg).toBeDefined();
      expect(cfg).toHaveProperty('provider');
    });

    it('saveVideoConfig / getVideoConfig round-trips', () => {
      api.saveVideoConfig({ provider: 'kling' });
      const cfg = api.getVideoConfig();
      expect(cfg.provider).toBe('kling');
    });

    it('getVideoStatus returns provider info', () => {
      store['studgoon_video_config'] = JSON.stringify({ provider: 'runway' });
      const status = api.getVideoStatus();
      expect(status).toHaveProperty('provider');
    });
  });

  // ==================== TTS ====================
  describe('TTS configuration', () => {
    it('getTTSConfig returns defaults', () => {
      const cfg = api.getTTSConfig();
      expect(cfg).toBeDefined();
      expect(cfg).toHaveProperty('provider');
    });

    it('saveTTSConfig / getTTSConfig round-trips', () => {
      api.saveTTSConfig({ provider: 'azure' });
      const cfg = api.getTTSConfig();
      expect(cfg.provider).toBe('azure');
    });

    it('getTTSStatus returns provider info', () => {
      store['studgoon_tts_config'] = JSON.stringify({ provider: 'elevenlabs' });
      const status = api.getTTSStatus();
      expect(status).toHaveProperty('provider');
    });
  });

  // ==================== Provider re-exports ====================
  describe('Provider metadata re-exports', () => {
    it('getAllProviders returns non-empty list', () => {
      const providers = api.getAllProviders();
      expect(Array.isArray(providers)).toBe(true);
      expect(providers.length).toBeGreaterThan(0);
    });

    it('getProviderInfo returns correct provider', () => {
      const info = api.getProviderInfo('siliconflow');
      expect(info).toBeDefined();
      expect(info.id).toBe('siliconflow');
    });

    it('detectProviderFromUrl works for siliconflow', () => {
      const detected = api.detectProviderFromUrl('https://api.siliconflow.cn/v1');
      expect(detected).toBeDefined();
    });

    it('getAllVideoProviders returns non-empty list', () => {
      const providers = api.getAllVideoProviders();
      expect(Array.isArray(providers)).toBe(true);
      expect(providers.length).toBeGreaterThan(0);
    });

    it('getAllTTSProviders returns non-empty list', () => {
      const providers = api.getAllTTSProviders();
      expect(Array.isArray(providers)).toBe(true);
      expect(providers.length).toBeGreaterThan(0);
    });

    it('getProviderInfo for unknown returns generic', () => {
      const info = api.getProviderInfo('nonexistent');
      expect(info).toBeDefined();
    });
  });
});
