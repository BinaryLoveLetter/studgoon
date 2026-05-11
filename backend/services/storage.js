import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';

const STORAGE_ROOT = path.resolve(process.env.STUDGOON_STORAGE_ROOT || path.join(process.cwd(), 'backend/data/storage'));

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
