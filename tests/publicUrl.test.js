import { describe, expect, it } from 'vitest';
import { buildPublicAppUrl, normalizePublicUrl, resolveCorsOrigin, resolvePublicAppUrl } from '../backend/utils/publicUrl.js';

describe('public app URL helpers', () => {
  it('uses localhost only for unconfigured development', () => {
    expect(resolvePublicAppUrl({ NODE_ENV: 'development' })).toBe('http://localhost:3000');
    expect(resolveCorsOrigin({ NODE_ENV: 'development' })).toBe('http://localhost:3000');
  });

  it('requires a configured https app URL in production', () => {
    expect(() => resolvePublicAppUrl({ NODE_ENV: 'production' })).toThrow('must be configured');
    expect(() => resolvePublicAppUrl({ NODE_ENV: 'production', PUBLIC_APP_URL: 'http://example.com' })).toThrow('https');
    expect(resolvePublicAppUrl({ NODE_ENV: 'production', PUBLIC_APP_URL: 'https://app.example.com/' })).toBe('https://app.example.com');
    expect(() => resolveCorsOrigin({ NODE_ENV: 'production', PUBLIC_APP_URL: 'https://app.example.com', CORS_ORIGIN: 'http://example.com' })).toThrow('https');
  });

  it('builds checkout redirect URLs from the configured app URL', () => {
    const env = { NODE_ENV: 'production', PUBLIC_APP_URL: 'https://app.example.com' };

    expect(buildPublicAppUrl('/?checkout=success', env)).toBe('https://app.example.com/?checkout=success');
  });

  it('rejects public URLs with embedded credentials', () => {
    expect(() => normalizePublicUrl('https://user:pass@app.example.com')).toThrow('credentials');
  });
});
