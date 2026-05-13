const BACKEND_CONFIG_KEY = 'studgoon_backend_config';
const AUTH_TOKEN_KEY = 'studgoon_auth_token';

const SECRET_CONFIG_FIELDS = new Set([
  'apiKey',
  'apiSecret',
  'customApiKey',
  'runninghubApiKey',
  'token',
  'secret',
  'password',
]);

function readBackendConfig() {
  try {
    return JSON.parse(localStorage.getItem(BACKEND_CONFIG_KEY) || '{}');
  } catch {
    return {};
  }
}

export function getBackendBaseUrl(envUrl = import.meta.env?.VITE_BACKEND_URL || '') {
  const local = readBackendConfig();
  return local.backendUrl || envUrl || '';
}

export function getBackendConfig(envUrl = import.meta.env?.VITE_BACKEND_URL || '') {
  return {
    backendUrl: getBackendBaseUrl(envUrl),
    hasAuthToken: !!localStorage.getItem(AUTH_TOKEN_KEY),
  };
}

export function saveBackendConfig(config = {}) {
  const current = readBackendConfig();
  const next = {
    ...current,
    backendUrl: String(config.backendUrl || '').trim().replace(/\/+$/, ''),
  };
  localStorage.setItem(BACKEND_CONFIG_KEY, JSON.stringify(next));
  return next;
}

export function getBackendAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY) || '';
}

export function saveBackendAuthToken(token) {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  }
}

export function clearBackendAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
}

export function hasBackendProxy(envUrl = import.meta.env?.VITE_BACKEND_URL || '') {
  return !!getBackendBaseUrl(envUrl);
}

export function getBackendAuthHeaders() {
  const token = localStorage.getItem(AUTH_TOKEN_KEY) || '';
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function hasBackendAuthToken() {
  return !!localStorage.getItem(AUTH_TOKEN_KEY);
}

export function getBackendJsonHeaders() {
  return {
    'Content-Type': 'application/json',
    ...getBackendAuthHeaders(),
  };
}

export function pickProxyConfig(config = {}, allowedFields = []) {
  const picked = {};
  for (const field of allowedFields) {
    if (SECRET_CONFIG_FIELDS.has(field)) continue;
    if (Object.prototype.hasOwnProperty.call(config, field)) {
      picked[field] = config[field];
    }
  }
  return picked;
}

function normalizeBackendUrl(backendUrl = getBackendBaseUrl()) {
  const url = String(backendUrl || '').trim().replace(/\/+$/, '');
  if (!url) throw new Error('请先配置后端地址');
  return url;
}

async function requestBackendJson(path, {
  backendUrl,
  method = 'GET',
  body,
  auth = true,
} = {}) {
  const base = normalizeBackendUrl(backendUrl);
  const headers = {
    'Content-Type': 'application/json',
    ...(auth ? getBackendAuthHeaders() : {}),
  };
  const resp = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await resp.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text };
  }
  if (!resp.ok) {
    throw new Error(data.error || `后端请求失败 (${resp.status})`);
  }
  return data;
}

export async function testBackendHealth(backendUrl = getBackendBaseUrl()) {
  return requestBackendJson('/api/health', { backendUrl, auth: false });
}

export async function registerBackend({ backendUrl, email, password }) {
  const data = await requestBackendJson('/api/auth/register', {
    backendUrl,
    method: 'POST',
    auth: false,
    body: { email, password },
  });
  saveBackendConfig({ backendUrl });
  return data;
}

export async function loginBackend({ backendUrl, email, password }) {
  const data = await requestBackendJson('/api/auth/login', {
    backendUrl,
    method: 'POST',
    auth: false,
    body: { email, password },
  });
  saveBackendConfig({ backendUrl });
  saveBackendAuthToken(data.token);
  return data;
}

export async function archiveRemoteStorageObject({ sourceUrl, fileName, backendUrl } = {}) {
  const base = normalizeBackendUrl(backendUrl);
  const resp = await fetch(`${base}/api/storage/archive-url`, {
    method: 'POST',
    headers: getBackendJsonHeaders(),
    body: JSON.stringify({ sourceUrl, fileName }),
  });
  const text = await resp.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text };
  }
  if (!resp.ok) {
    throw new Error(data.error || `归档图片失败 (${resp.status})`);
  }
  return {
    ...data,
    url: data.url && data.url.startsWith('/api/')
      ? `${base}${data.url}`
      : data.url,
  };
}
