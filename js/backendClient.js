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

export function hasBackendProxy(envUrl = import.meta.env?.VITE_BACKEND_URL || '') {
  return !!getBackendBaseUrl(envUrl);
}

export function getBackendAuthHeaders() {
  const token = localStorage.getItem(AUTH_TOKEN_KEY) || '';
  return token ? { Authorization: `Bearer ${token}` } : {};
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
