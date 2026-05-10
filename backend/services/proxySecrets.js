const CLIENT_SECRET_FALLBACK_FLAG = 'STUDGOON_ALLOW_CLIENT_PROXY_SECRETS';

const PROVIDER_ALIASES = {
  openai_compat: ['openai'],
  runninghub_video: ['runninghub'],
  fal_video: ['fal'],
  replicate_video: ['replicate'],
  elevenlabs: ['eleven_labs'],
  fish_audio: ['fish'],
};

function normalizeEnvToken(value) {
  return String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function getProviderTokens(provider) {
  const token = normalizeEnvToken(provider);
  const aliases = PROVIDER_ALIASES[provider] || [];
  return unique([token, ...aliases.map(normalizeEnvToken)]);
}

function readFirstEnv(names, env = process.env) {
  for (const name of names) {
    const value = env[name];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

export function getProxyEnvNames(domain, provider, field = 'API_KEY') {
  const domainToken = normalizeEnvToken(domain);
  const fieldToken = normalizeEnvToken(field);
  const providerTokens = getProviderTokens(provider);
  const names = [];

  for (const providerToken of providerTokens) {
    names.push(
      `STUDGOON_${domainToken}_${providerToken}_${fieldToken}`,
      `${domainToken}_${providerToken}_${fieldToken}`,
      `STUDGOON_${providerToken}_${fieldToken}`,
      `${providerToken}_${fieldToken}`,
    );
  }

  names.push(
    `STUDGOON_${domainToken}_${fieldToken}`,
    `${domainToken}_${fieldToken}`,
  );

  return unique(names);
}

export function allowClientProxySecrets(env = process.env) {
  return /^(1|true|yes)$/i.test(String(env[CLIENT_SECRET_FALLBACK_FLAG] || '').trim());
}

export function resolveProxySecret({ domain, provider, clientValue = '', env = process.env }) {
  const envValue = readFirstEnv(getProxyEnvNames(domain, provider, 'API_KEY'), env);
  if (envValue) return { value: envValue, source: 'env' };
  if (clientValue && allowClientProxySecrets(env)) return { value: clientValue, source: 'client' };
  return { value: '', source: 'missing' };
}

export function resolveProxyValue({ domain, provider, field, clientValue = '', fallback = '', env = process.env }) {
  const envValue = readFirstEnv(getProxyEnvNames(domain, provider, field), env);
  return envValue || clientValue || fallback;
}
