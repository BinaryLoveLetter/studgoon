const DEFAULT_DEV_APP_URL = 'http://localhost:3000';

function firstOrigin(value) {
  return String(value || '').split(',')[0].trim();
}

export function normalizePublicUrl(value, { requireHttps = false } = {}) {
  const raw = firstOrigin(value);
  if (!raw) return '';

  const url = new URL(raw);
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('PUBLIC_APP_URL/CORS_ORIGIN must use http or https');
  }
  if (url.username || url.password) {
    throw new Error('PUBLIC_APP_URL/CORS_ORIGIN must not include credentials');
  }
  if (requireHttps && url.protocol !== 'https:') {
    throw new Error('PUBLIC_APP_URL/CORS_ORIGIN must use https in production');
  }

  url.hash = '';
  url.search = '';
  return url.toString().replace(/\/$/, '');
}

export function resolvePublicAppUrl(env = process.env) {
  const isProduction = env.NODE_ENV === 'production';
  const configured = env.PUBLIC_APP_URL || env.CORS_ORIGIN;

  if (!configured) {
    if (isProduction) {
      throw new Error('PUBLIC_APP_URL or CORS_ORIGIN must be configured in production');
    }
    return DEFAULT_DEV_APP_URL;
  }

  return normalizePublicUrl(configured, { requireHttps: isProduction });
}

export function resolveCorsOrigin(env = process.env) {
  if (env.CORS_ORIGIN) {
    normalizePublicUrl(env.CORS_ORIGIN, { requireHttps: env.NODE_ENV === 'production' });
    return env.CORS_ORIGIN;
  }
  return resolvePublicAppUrl(env);
}

export function buildPublicAppUrl(pathAndQuery = '/', env = process.env) {
  const baseUrl = resolvePublicAppUrl(env);
  return new URL(pathAndQuery, `${baseUrl}/`).toString();
}
