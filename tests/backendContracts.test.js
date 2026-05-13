import fs from 'fs';
import os from 'os';
import path from 'path';
import jwt from 'jsonwebtoken';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const JWT_SECRET = 'test_secret_do_not_use';

let tempDir;
let oldDbFile;
let oldJwtSecret;
let oldStorageRoot;

async function loadBackendModules() {
  vi.resetModules();
  const [auth, projects, render, aiAssets, storage] = await Promise.all([
    import('../backend/services/auth.js'),
    import('../backend/services/projects.js'),
    import('../backend/services/render.js'),
    import('../backend/services/aiAssets.js'),
    import('../backend/services/storage.js'),
  ]);
  return { auth, projects, render, aiAssets, storage };
}

beforeEach(() => {
  oldDbFile = process.env.STUDGOON_DB_FILE;
  oldJwtSecret = process.env.JWT_SECRET;
  oldStorageRoot = process.env.STUDGOON_STORAGE_ROOT;
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'studgoon-backend-'));
  process.env.STUDGOON_DB_FILE = path.join(tempDir, 'db.json');
  process.env.STUDGOON_STORAGE_ROOT = path.join(tempDir, 'storage');
  process.env.JWT_SECRET = JWT_SECRET;
});

afterEach(() => {
  if (oldDbFile === undefined) delete process.env.STUDGOON_DB_FILE;
  else process.env.STUDGOON_DB_FILE = oldDbFile;
  if (oldJwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = oldJwtSecret;
  if (oldStorageRoot === undefined) delete process.env.STUDGOON_STORAGE_ROOT;
  else process.env.STUDGOON_STORAGE_ROOT = oldStorageRoot;
  fs.rmSync(tempDir, { recursive: true, force: true });
  vi.resetModules();
});

describe('backend auth contracts', () => {
  it('rejects signed JWTs that do not have a persisted session', async () => {
    const { auth } = await loadBackendModules();
    const forgedToken = jwt.sign({ sub: 'u_forged', email: 'forged@example.test' }, JWT_SECRET);

    expect(() => auth.verifyToken(forgedToken)).toThrow('invalid session');
  });

  it('accepts active login sessions and rejects revoked sessions', async () => {
    const { auth } = await loadBackendModules();
    const user = await auth.registerUser('owner@example.test', 'password123');
    const { token } = await auth.loginUser(user.email, 'password123');

    expect(auth.verifyToken(token).sub).toBe(user.id);

    await auth.logoutUser(token);
    expect(() => auth.verifyToken(token)).toThrow('token has been revoked');
  });
});

describe('backend project collaboration contracts', () => {
  it('keeps comments scoped to the authenticated project owner', async () => {
    const { projects } = await loadBackendModules();

    await projects.saveProject('u_owner', { id: 'proj_shared', name: 'Owner project' });
    await projects.saveProject('u_other', { id: 'proj_shared', name: 'Other project' });

    await projects.addComment('u_owner', 'proj_shared', { body: 'owner note' });
    await projects.addComment('u_other', 'proj_shared', { body: 'other note' });

    expect(projects.getComments('u_owner', 'proj_shared').map(item => item.body)).toEqual(['owner note']);
    expect(projects.getComments('u_other', 'proj_shared').map(item => item.body)).toEqual(['other note']);
    await expect(projects.addComment('u_missing', 'proj_shared', { body: 'blocked' })).rejects.toThrow('project not found');
    await expect(projects.saveProject('u_owner', { id: 'proj_after_error', name: 'Still writable' })).resolves.toMatchObject({
      id: 'proj_after_error',
    });
  });
});

describe('backend job persistence contracts', () => {
  it('persists render jobs for later lookup', async () => {
    const { render } = await loadBackendModules();

    const job = await render.enqueueRenderJob('u_owner', { format: 'mp4' });

    expect(render.getRenderJob(job.id)).toMatchObject({
      id: job.id,
      userId: 'u_owner',
      payload: { format: 'mp4' },
    });
  });

  it('persists AI asset jobs for later lookup', async () => {
    const { aiAssets } = await loadBackendModules();

    const lora = await aiAssets.enqueueLoraTraining('u_owner', { files: ['a.png'] });
    const voice = await aiAssets.enqueueVoiceClone('u_owner', { files: ['a.wav'] });

    expect(aiAssets.getAiJob(lora.id)).toMatchObject({ id: lora.id, userId: 'u_owner' });
    expect(aiAssets.getAiJob(voice.id)).toMatchObject({ id: voice.id, userId: 'u_owner' });
  });
});

describe('backend storage contracts', () => {
  it('stores uploads behind safe local object names', async () => {
    const { storage } = await loadBackendModules();

    const object = await storage.putObject('product/photo.png', Buffer.from('image-bytes'));
    const localPath = storage.getLocalObjectPath(object.storedKey);

    expect(object.key).toBe('product/photo.png');
    expect(object.storedKey).toMatch(/^obj_\d+_.+\.png$/);
    expect(object.url).toBe(`/api/storage/local/${encodeURIComponent(object.storedKey)}`);
    expect(fs.readFileSync(localPath, 'utf8')).toBe('image-bytes');
    expect(() => storage.getLocalObjectPath('../db.json')).toThrow('invalid file name');
  });

  it('archives image data URLs into local storage objects', async () => {
    const { storage } = await loadBackendModules();

    const object = await storage.archiveRemoteObject('data:image/png;base64,aW1hZ2UtYnl0ZXM=', {
      originalName: 'product-shot',
    });
    const localPath = storage.getLocalObjectPath(object.storedKey);

    expect(object.key).toBe('product-shot.png');
    expect(object.contentType).toBe('image/png');
    expect(object.sourceKind).toBe('data-url');
    expect(object.url).toBe(`/api/storage/local/${encodeURIComponent(object.storedKey)}`);
    expect(fs.readFileSync(localPath, 'utf8')).toBe('image-bytes');
  });

  it('rejects private archive source URLs before fetching', async () => {
    const { storage } = await loadBackendModules();

    await expect(storage.archiveRemoteObject('http://localhost:8787/private.png', {
      originalName: 'blocked.png',
    })).rejects.toThrow('private archive source is not allowed');
  });

  it('mounts Stripe webhooks before the global JSON parser', () => {
    const serverPath = path.resolve(process.cwd(), 'backend/server.js');
    const source = fs.readFileSync(serverPath, 'utf8');

    expect(source.indexOf("app.post('/api/billing/webhook/stripe'")).toBeGreaterThan(-1);
    expect(source.indexOf("app.post('/api/billing/webhook/stripe'")).toBeLessThan(
      source.indexOf("app.use(express.json({ limit: '20mb' }))"),
    );
  });
});
