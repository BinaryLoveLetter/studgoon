import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';

// Mock localStorage
const store = {};
globalThis.localStorage = {
  getItem: vi.fn((k) => store[k] ?? null),
  setItem: vi.fn((k, v) => { store[k] = v; }),
  removeItem: vi.fn((k) => { delete store[k]; }),
};

const client = await import('../js/backendClient.js');

function resetStore() {
  Object.keys(store).forEach(k => delete store[k]);
  vi.clearAllMocks();
}

describe('backendClient.js — Backend Communication Layer', () => {
  beforeEach(resetStore);
  afterEach(resetStore);

  // ==================== Base URL ====================
  describe('getBackendBaseUrl()', () => {
    it('returns empty string when nothing is configured', () => {
      expect(client.getBackendBaseUrl()).toBe('');
    });

    it('respects stored backend URL', () => {
      store['studgoon_backend_config'] = JSON.stringify({
        backendUrl: 'https://api.studgoon.com',
      });
      expect(client.getBackendBaseUrl()).toBe('https://api.studgoon.com');
    });
  });

  // ==================== Backend Config ====================
  describe('getBackendConfig()', () => {
    it('returns defaults when nothing stored', () => {
      const cfg = client.getBackendConfig();
      expect(cfg).toBeDefined();
      expect(cfg).toHaveProperty('backendUrl');
      expect(cfg).toHaveProperty('hasAuthToken');
    });

    it('returns stored config', () => {
      store['studgoon_backend_config'] = JSON.stringify({
        backendUrl: 'https://custom.backend',
      });
      const cfg = client.getBackendConfig();
      expect(cfg.backendUrl).toBe('https://custom.backend');
    });
  });

  describe('saveBackendConfig()', () => {
    it('persists backendUrl config', () => {
      client.saveBackendConfig({ backendUrl: 'https://new.backend:3001/api' });
      const raw = store['studgoon_backend_config'];
      const parsed = JSON.parse(raw);
      // saveBackendConfig strips trailing slashes
      expect(parsed.backendUrl).toBe('https://new.backend:3001/api');
    });

    it('strips trailing slashes', () => {
      client.saveBackendConfig({ backendUrl: 'https://example.com///' });
      const raw = store['studgoon_backend_config'];
      const parsed = JSON.parse(raw);
      expect(parsed.backendUrl).toBe('https://example.com');
    });
  });

  // ==================== Auth Token ====================
  describe('Auth token management', () => {
    it('getBackendAuthToken returns empty string when no token stored', () => {
      expect(client.getBackendAuthToken()).toBe('');
    });

    it('saveBackendAuthToken / getBackendAuthToken round-trips', () => {
      client.saveBackendAuthToken('test-jwt-token-abc123');
      expect(client.getBackendAuthToken()).toBe('test-jwt-token-abc123');
    });

    it('clearBackendAuthToken removes the token', () => {
      client.saveBackendAuthToken('temp-token');
      client.clearBackendAuthToken();
      expect(client.getBackendAuthToken()).toBe('');
    });

    it('hasBackendAuthToken returns correct boolean', () => {
      expect(client.hasBackendAuthToken()).toBe(false);
      client.saveBackendAuthToken('some-token');
      expect(client.hasBackendAuthToken()).toBe(true);
      client.clearBackendAuthToken();
      expect(client.hasBackendAuthToken()).toBe(false);
    });
  });

  // ==================== Headers ====================
  describe('getBackendAuthHeaders()', () => {
    it('returns Authorization header with Bearer token', () => {
      client.saveBackendAuthToken('jwt-token-xyz');
      const headers = client.getBackendAuthHeaders();
      expect(headers).toHaveProperty('Authorization');
      expect(headers['Authorization']).toBe('Bearer jwt-token-xyz');
    });

    it('returns empty object without token', () => {
      client.clearBackendAuthToken();
      expect(client.getBackendAuthHeaders()).toEqual({});
    });
  });

  describe('getBackendJsonHeaders()', () => {
    it('always returns JSON content-type', () => {
      const headers = client.getBackendJsonHeaders();
      expect(headers['Content-Type']).toBe('application/json');
    });

    it('includes auth token when available', () => {
      client.saveBackendAuthToken('json-token');
      const headers = client.getBackendJsonHeaders();
      expect(headers['Content-Type']).toBe('application/json');
      expect(headers).toHaveProperty('Authorization');
    });
  });

  // ==================== hasBackendProxy ====================
  describe('hasBackendProxy()', () => {
    it('returns false by default (no backendUrl configured)', () => {
      expect(client.hasBackendProxy()).toBe(false);
    });

    it('returns true when backendUrl is configured', () => {
      client.saveBackendConfig({ backendUrl: 'https://backend.example.com' });
      expect(client.hasBackendProxy()).toBe(true);
    });
  });

  // ==================== pickProxyConfig ====================
  describe('pickProxyConfig()', () => {
    it('filters config to specified keys', () => {
      const full = { provider: 'test', apiKey: 'secret', corsProxy: 'proxy', extra: 'noise' };
      const picked = client.pickProxyConfig(full, ['provider', 'corsProxy']);
      expect(picked).toEqual({ provider: 'test', corsProxy: 'proxy' });
      expect(picked).not.toHaveProperty('apiKey');
      expect(picked).not.toHaveProperty('extra');
    });

    it('returns empty object for empty keys', () => {
      const picked = client.pickProxyConfig({ a: 1 }, []);
      expect(picked).toEqual({});
    });
  });
});
