import fs from 'fs';
import net from 'net';
import path from 'path';
import dns from 'dns/promises';
import { randomUUID } from 'crypto';

const STORAGE_ROOT = path.resolve(process.env.STUDGOON_STORAGE_ROOT || path.join(process.cwd(), 'backend/data/storage'));
const MAX_ARCHIVE_BYTES = Number(process.env.STUDGOON_STORAGE_MAX_ARCHIVE_BYTES || 50 * 1024 * 1024);
const ARCHIVE_FETCH_TIMEOUT_MS = Number(process.env.STUDGOON_STORAGE_ARCHIVE_TIMEOUT_MS || 30000);
const IMAGE_MIME_EXTENSIONS = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
};
const IMAGE_MIME_TYPES = new Set(Object.keys(IMAGE_MIME_EXTENSIONS));

function ensureStorageDir() {
  if (!fs.existsSync(STORAGE_ROOT)) fs.mkdirSync(STORAGE_ROOT, { recursive: true });
}

function createHttpError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function sanitizeOriginalName(key) {
  const fallback = 'upload.bin';
  const original = path.basename(String(key || fallback));
  return original.replace(/[<>:"|?*\x00-\x1F]/g, '_') || fallback;
}

function normalizeContentType(contentType = '') {
  return String(contentType || '').split(';')[0].trim().toLowerCase();
}

function isPrivateIpv4(ip) {
  const parts = ip.split('.').map(part => Number(part));
  if (parts.length !== 4 || parts.some(part => !Number.isInteger(part))) return false;
  const [a, b] = parts;
  return a === 10
    || a === 127
    || a === 0
    || (a === 169 && b === 254)
    || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && b === 168);
}

function isPrivateHostname(hostname = '') {
  const host = String(hostname || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  const ipType = net.isIP(host);
  if (ipType === 4) return isPrivateIpv4(host);
  if (ipType === 6) {
    return host === '::1' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80:');
  }
  return false;
}

async function assertSafeRemoteUrl(parsed) {
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw createHttpError('unsupported source url protocol', 400);
  }
  if (isPrivateHostname(parsed.hostname)) {
    throw createHttpError('private archive source is not allowed', 400);
  }

  const addresses = await dns.lookup(parsed.hostname, { all: true, verbatim: false });
  if (addresses.some(item => isPrivateHostname(item.address))) {
    throw createHttpError('private archive source is not allowed', 400);
  }
}

function assertArchiveContent(contentType, byteLength) {
  if (!IMAGE_MIME_TYPES.has(contentType)) {
    throw createHttpError(`unsupported archive content type: ${contentType || 'unknown'}`, 415);
  }
  if (byteLength > MAX_ARCHIVE_BYTES) {
    throw createHttpError(`archive image exceeds ${MAX_ARCHIVE_BYTES} bytes`, 413);
  }
}

function buildArchiveObjectName(originalName = '', contentType = 'image/png') {
  const clean = sanitizeOriginalName(originalName || 'product-image');
  const currentExt = path.extname(clean);
  const expectedExt = IMAGE_MIME_EXTENSIONS[contentType] || '.bin';
  return currentExt ? clean : `${clean}${expectedExt}`;
}

function decodeDataUrlImage(sourceUrl) {
  const match = String(sourceUrl || '').match(/^data:([^;,]+)(;base64)?,(.*)$/i);
  if (!match) throw createHttpError('invalid data url', 400);
  const contentType = normalizeContentType(match[1]);
  const isBase64 = !!match[2];
  const payload = match[3] || '';
  const buffer = isBase64
    ? Buffer.from(payload, 'base64')
    : Buffer.from(decodeURIComponent(payload), 'utf8');
  assertArchiveContent(contentType, buffer.length);
  return { buffer, contentType, sourceKind: 'data-url' };
}

async function fetchRemoteImage(sourceUrl) {
  let parsed;
  try {
    parsed = new URL(sourceUrl);
  } catch {
    throw createHttpError('invalid source url', 400);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ARCHIVE_FETCH_TIMEOUT_MS);
  try {
    let currentUrl = parsed;
    let response = null;
    for (let redirectCount = 0; redirectCount <= 5; redirectCount += 1) {
      await assertSafeRemoteUrl(currentUrl);
      response = await fetch(currentUrl, {
        redirect: 'manual',
        signal: controller.signal,
        headers: { Accept: [...IMAGE_MIME_TYPES].join(', ') },
      });
      if (![301, 302, 303, 307, 308].includes(response.status)) break;
      const location = response.headers.get('location');
      if (!location) throw createHttpError('archive source redirect missing location', 400);
      currentUrl = new URL(location, currentUrl);
      if (redirectCount === 5) throw createHttpError('archive source redirect limit exceeded', 400);
    }
    if (!response.ok) {
      throw createHttpError(`archive source fetch failed: ${response.status}`, response.status);
    }
    const contentType = normalizeContentType(response.headers.get('content-type') || '');
    const declaredLength = Number(response.headers.get('content-length') || 0);
    if (declaredLength) assertArchiveContent(contentType, declaredLength);
    const buffer = Buffer.from(await response.arrayBuffer());
    assertArchiveContent(contentType, buffer.length);
    return { buffer, contentType, sourceKind: 'remote-url' };
  } catch (err) {
    if (err.name === 'AbortError') throw createHttpError('archive source fetch timeout', 408);
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export function getLocalObjectPath(fileName) {
  const name = String(fileName || '');
  if (!name || name !== path.basename(name) || name.includes('..') || /[\\/]/.test(name)) {
    throw createHttpError('invalid file name', 400);
  }

  const resolved = path.resolve(STORAGE_ROOT, name);
  if (!resolved.startsWith(`${STORAGE_ROOT}${path.sep}`)) {
    throw createHttpError('invalid file path', 400);
  }
  if (!fs.existsSync(resolved)) throw createHttpError('not found', 404);
  return resolved;
}

export async function putObject(key, content) {
  if (String(key).includes('..')) throw new Error('invalid key: path traversal detected');
  ensureStorageDir();
  const originalName = sanitizeOriginalName(key);
  const ext = path.extname(originalName).slice(0, 16);
  const storedKey = `obj_${Date.now()}_${randomUUID()}${ext}`;
  const filepath = path.join(STORAGE_ROOT, storedKey);
  fs.writeFileSync(filepath, content);
  return {
    key,
    storedKey,
    url: `/api/storage/local/${encodeURIComponent(storedKey)}`,
    backend: process.env.OBJECT_STORAGE_BACKEND || 'local',
  };
}

export async function archiveRemoteObject(sourceUrl, options = {}) {
  const source = String(sourceUrl || '').trim();
  if (!source) throw createHttpError('missing source url', 400);

  const image = /^data:/i.test(source)
    ? decodeDataUrlImage(source)
    : await fetchRemoteImage(source);
  const objectName = buildArchiveObjectName(options.originalName || options.fileName, image.contentType);
  const stored = await putObject(objectName, image.buffer);

  return {
    ...stored,
    contentType: image.contentType,
    size: image.buffer.length,
    sourceKind: image.sourceKind,
    archivedAt: new Date().toISOString(),
  };
}

export async function migrateLocalToCloudHint() {
  return {
    status: 'planned',
    next: [
      'Switch OBJECT_STORAGE_BACKEND to s3 or r2',
      'Map signed URL generation',
      'Run background migration of local files',
    ],
  };
}
