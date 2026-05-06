const ENCRYPTION_PREFIX = 'enc_v1:';
const OBFUSCATION_KEY = 'studgoon_obf_2024';

const SECURITY_NOTICE = '注意：本地存储的API Key仅做了混淆处理（非真加密），请勿在公共设备上保存敏感密钥。';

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

export function encryptSync(plaintext) {
  if (!plaintext) return '';
  try {
    const obfuscated = xorObfuscate(plaintext, OBFUSCATION_KEY);
    const encoded = btoa(String.fromCharCode(...obfuscated));
    return ENCRYPTION_PREFIX + encoded;
  } catch {
    return plaintext;
  }
}

export function decryptSync(ciphertext) {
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

const AES_KEY = 'studgoon_aes_v1';
const AES_SALT = 'studgoon_salt_2024';

async function deriveAesKey(password, salt) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptAsync(plaintext) {
  if (!plaintext) return '';
  try {
    const encoder = new TextEncoder();
    const key = await deriveAesKey(AES_KEY, AES_SALT);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encoder.encode(plaintext),
    );
    const combined = new Uint8Array(iv.length + encrypted.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(encrypted), iv.length);
    return ENCRYPTION_PREFIX + btoa(String.fromCharCode(...combined));
  } catch {
    return encryptSync(plaintext);
  }
}

export async function decryptAsync(ciphertext) {
  if (!ciphertext || !isEncrypted(ciphertext)) return ciphertext;
  try {
    const encoded = ciphertext.slice(ENCRYPTION_PREFIX.length);
    const combined = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    if (combined.length <= 12) return decryptSync(ciphertext);
    const iv = combined.slice(0, 12);
    const data = combined.slice(12);
    const key = await deriveAesKey(AES_KEY, AES_SALT);
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      data,
    );
    return new TextDecoder().decode(decrypted);
  } catch {
    return decryptSync(ciphertext);
  }
}

export function encryptConfigSync(config) {
  console.warn(SECURITY_NOTICE);
  const encrypted = { ...config };
  for (const key of Object.keys(encrypted)) {
    if (isSensitiveKey(key) && encrypted[key] && !isEncrypted(encrypted[key])) {
      encrypted[key] = encryptSync(encrypted[key]);
    }
  }
  return encrypted;
}

export function decryptConfigSync(config) {
  const decrypted = { ...config };
  for (const key of Object.keys(decrypted)) {
    if (isSensitiveKey(key) && decrypted[key] && isEncrypted(decrypted[key])) {
      decrypted[key] = decryptSync(decrypted[key]);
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
          config[key] = encryptSync(config[key]);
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
