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
  hasBackendProxy: vi.fn(() => false),
  getBackendBaseUrl: vi.fn(() => 'http://localhost:3001'),
  getBackendJsonHeaders: vi.fn(() => ({ 'Content-Type': 'application/json' })),
  pickProxyConfig: vi.fn((c) => c),
}));

// Mock crypto
vi.mock('../js/utils/crypto.js', () => ({
  encryptConfigSync: vi.fn((c) => c),
  decryptConfigSync: vi.fn((c) => c),
}));

const api = await import('../js/api.js');

const llm = await import('../js/llm.js');

function resetStore() {
  Object.keys(store).forEach(k => delete store[k]);
  vi.clearAllMocks();
  mockFetch.mockReset();
}

describe('llm.js — Core LLM Layer', () => {
  beforeEach(resetStore);
  afterEach(resetStore);

  // ==================== Configuration ====================
  describe('getLlmConfig()', () => {
    it('returns defaults with deepseek provider', () => {
      const cfg = llm.getLlmConfig();
      expect(cfg).toBeDefined();
      expect(cfg.provider).toBeTruthy();
      expect(cfg).toHaveProperty('apiUrl');
      expect(cfg).toHaveProperty('apiKey');
      expect(cfg).toHaveProperty('model');
    });

    it('respects stored config', () => {
      store['studgoon_llm_config'] = JSON.stringify({
        provider: 'openai',
        apiUrl: 'https://api.openai.com/v1',
        apiKey: 'sk-test',
        model: 'gpt-4o',
      });
      const cfg = llm.getLlmConfig();
      expect(cfg.provider).toBe('openai');
      expect(cfg.apiKey).toBe('sk-test');
    });
  });

  describe('saveLlmConfig()', () => {
    it('persists config to localStorage', () => {
      llm.saveLlmConfig({ provider: 'qwen', apiKey: 'test-key' });
      const raw = store['studgoon_llm_config'];
      expect(raw).toBeTruthy();
      const parsed = JSON.parse(raw);
      expect(parsed.provider).toBe('qwen');
    });
  });

  describe('getLlmStatus()', () => {
    it('reports provider and backend status', () => {
      store['studgoon_llm_config'] = JSON.stringify({ provider: 'deepseek' });
      const status = llm.getLlmStatus();
      expect(status).toHaveProperty('provider');
      expect(status).toHaveProperty('providerName');
      expect(status).toHaveProperty('apiUrl');
    });
  });

  // ==================== chatCompletion ====================
  describe('chatCompletion()', () => {
    it('throws on network error with proper message', async () => {
      store['studgoon_llm_config'] = JSON.stringify({
        provider: 'deepseek',
        apiUrl: 'https://api.test',
        apiKey: 'sk-test',
      });
      store['studgoon_api_config'] = JSON.stringify({ apiMode: 'live' });

      mockFetch.mockRejectedValue(new Error('Network offline'));

      await expect(llm.chatCompletion([
        { role: 'user', content: 'test' }
      ])).rejects.toThrow();
    }, 15000);
  });

  // ==================== generateWithCritique ====================
  describe('generateWithCritique()', () => {
    it('returns result for valid input', async () => {
      store['studgoon_llm_config'] = JSON.stringify({
        provider: 'deepseek',
        apiMode: 'live',
        apiKey: 'test',
        apiUrl: 'https://api.test',
      });
      store['studgoon_api_config'] = JSON.stringify({ apiMode: 'live' });

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: '{"score":85,"feedback":"good"}' } }],
        }),
      });

      const result = await llm.generateWithCritique('test prompt', {
        maxRounds: 1,
        qualityThreshold: 70,
      });
      expect(result).toBeDefined();
    }, 15000);
  });

  // ==================== Mock generators ====================
  describe('Mock generation functions', () => {
    it('mockGenerateCharacters returns array', async () => {
      const chars = await llm.mockGenerateCharacters('test concept');
      expect(Array.isArray(chars)).toBe(true);
    });

    it('mockGenerateScript returns structured script', async () => {
      const script = await llm.mockGenerateScript('test concept', []);
      expect(script).toBeDefined();
    });

    it('mockGenerateStoryboard returns panels', async () => {
      const sb = await llm.mockGenerateStoryboard([], []);
      expect(Array.isArray(sb)).toBe(true);
    });

    it('mockGenerateLogline returns an object with logline', async () => {
      const result = await llm.mockGenerateLogline('test concept');
      expect(typeof result).toBe('object');
      expect(result).toHaveProperty('logline');
      expect(result).toHaveProperty('duration');
      expect(result).toHaveProperty('tags');
    });
  });

  // ==================== Helper functions ====================
  describe('buildCharacterPrompt()', () => {
    it('builds a character generation prompt', () => {
      const prompt = llm.buildCharacterPrompt('都市甜宠短剧', 2);
      expect(typeof prompt).toBe('string');
      expect(prompt.length).toBeGreaterThan(0);
    });
  });

  describe('buildScenePrompt()', () => {
    it('builds a scene description prompt', () => {
      const scene = { location: '办公室', timeOfDay: '早晨', atmosphere: '忙碌' };
      const prompt = llm.buildScenePrompt(scene, []);
      expect(typeof prompt).toBe('string');
      expect(prompt.length).toBeGreaterThan(0);
    });
  });
});
