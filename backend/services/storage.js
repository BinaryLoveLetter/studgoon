import fs from 'fs';
import path from 'path';

const STORAGE_ROOT = path.resolve(process.cwd(), 'backend/data/storage');

function ensureStorageDir() {
  if (!fs.existsSync(STORAGE_ROOT)) fs.mkdirSync(STORAGE_ROOT, { recursive: true });
}

export async function putObject(key, content) {
  if (key.includes('..')) throw new Error('invalid key: path traversal detected');
  ensureStorageDir();
  const filepath = path.join(STORAGE_ROOT, key.replace(/[\\/]/g, '_'));
  fs.writeFileSync(filepath, content);
  return {
    key,
    url: `/api/storage/local/${encodeURIComponent(path.basename(filepath))}`,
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
