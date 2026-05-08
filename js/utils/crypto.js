const ENCRYPTION_PREFIX = 'enc_v1:';
const OBFUSCATION_KEY = 'studgoon_obf_2024';

let _warned = false;
const SECURITY_NOTICE = '安全提示：本地存储的密钥仅做了遮眼处理（非真正加密，key硬编码在源码中），攻击者可从JS bundle提取。建议不要在公共设备上保存敏感密钥。';

function warnOnce() {
  if (!_warned) {
    _warned = true;
    console.warn(SECURITY_NOTICE);
  }
}

const SENSITIVE_KEY_PATTERNS = [
  /apikey/i,
  /api_key/i,
  /api[_-]?secret/i,
  /secret/i,
  /token/i,
  /password/i,
  /credential/i,
  /runninghubapikey/i,
  /customapikey/i,
  /access[_-]?token/i,
];

export function isSensitiveKey(key) {
  return SENSITIVE_KEY_PATTERNS.some(pattern => pattern.test(key));
}

export function isEncrypted(value) {
  return typeof value === 'string' && value.startsWith(ENCRYPTION_PREFIX);
}

function xorObfuscate(input, key) {
  const inputBytes = new TextEncoder().encode(input);
  const keyBytes = new TextEncoder().encode(key);
  const result = new Uint8Array(inputBytes.length);
  for (let i = 0; i < inputBytes.length; i++) {
    result[i] = inputBytes[i] ^ keyBytes[i % keyBytes.length];
  }
  return result;
}

export function obfuscateSync(plaintext) {
  if (!plaintext) return '';
  try {
    const obfuscated = xorObfuscate(plaintext, OBFUSCATION_KEY);
    const encoded = btoa(String.fromCharCode(...obfuscated));
    return ENCRYPTION_PREFIX + encoded;
  } catch {
    return plaintext;
  }
}

export function deobfuscateSync(ciphertext) {
  if (!ciphertext || !isEncrypted(ciphertext)) return ciphertext;
  try {
    const encoded = ciphertext.slice(ENCRYPTION_PREFIX.length);
    const obfuscated = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const keyBytes = new TextEncoder().encode(OBFUSCATION_KEY);
    const result = new Uint8Array(obfuscated.length);
    for (let i = 0; i < obfuscated.length; i++) {
      result[i] = obfuscated[i] ^ keyBytes[i % keyBytes.length];
    }
    return new TextDecoder().decode(result);
  } catch {
    return ciphertext;
  }
}

export async function obfuscateAsync(plaintext) {
  if (!plaintext) return '';
  return obfuscateSync(plaintext);
}

export async function deobfuscateAsync(ciphertext) {
  return deobfuscateSync(ciphertext);
}

export function encryptSync(plaintext) {
  return obfuscateSync(plaintext);
}

export function decryptSync(ciphertext) {
  return deobfuscateSync(ciphertext);
}

export function encryptConfigSync(config) {
  warnOnce();
  const encrypted = { ...config };
  for (const key of Object.keys(encrypted)) {
    if (isSensitiveKey(key) && encrypted[key] && !isEncrypted(encrypted[key])) {
      encrypted[key] = obfuscateSync(encrypted[key]);
    }
  }
  return encrypted;
}

export function decryptConfigSync(config) {
  const decrypted = { ...config };
  for (const key of Object.keys(decrypted)) {
    if (isSensitiveKey(key) && decrypted[key] && isEncrypted(decrypted[key])) {
      decrypted[key] = deobfuscateSync(decrypted[key]);
    }
  }
  return decrypted;
}

export async function migrateUnencryptedStorage() {
  const keys = [
    'studgoon_api_config',
    'studgoon_llm_config',
    'studgoon_video_config',
    'studgoon_tts_config',
  ];
  let migrated = 0;
  for (const storageKey of keys) {
    const raw = localStorage.getItem(storageKey);
    if (!raw) continue;
    try {
      const config = JSON.parse(raw);
      let needsSave = false;
      for (const key of Object.keys(config)) {
        if (isSensitiveKey(key) && config[key] && !isEncrypted(config[key])) {
          config[key] = obfuscateSync(config[key]);
          needsSave = true;
        }
      }
      if (needsSave) {
        localStorage.setItem(storageKey, JSON.stringify(config));
        migrated++;
      }
    } catch {}
  }
  return migrated;
}
