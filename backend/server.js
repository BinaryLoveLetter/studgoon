import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import multer from 'multer';
import { registerUser, loginUser, verifyToken, logoutUser, getUserById, forgotPassword, resetPassword, changePassword, updateProfile, startSessionCleanup } from './services/auth.js';
import { getUsage, incrementUsage, checkLimit } from './services/usage.js';
import { createStripeCheckout, handleStripeWebhookEvent, verifyAndParseWebhook, createMockChinaCheckout } from './services/billing.js';
import { proxyChat, proxyImageStatus, proxyImageSubmit, proxyVideoSubmit, proxyVideoStatus, proxyTTS } from './services/proxy.js';
import { addComment, getComments, getVersions, listProjects, saveProject } from './services/projects.js';
import { enqueueRenderJob, getRenderJob } from './services/render.js';
import { listMarketplaceItems, publishMarketplaceItem } from './services/marketplace.js';
import { enqueueLoraTraining, enqueueVoiceClone, getAiJob, runContinuityCheck } from './services/aiAssets.js';
import { archiveRemoteObject, getLocalObjectPath, migrateLocalToCloudHint, putObject } from './services/storage.js';
import { initPostgresSchema } from './services/postgres.js';
import { validateRegistration, validateProjectSave, validateMarketplaceItem, validateRenderJob } from './middleware/validate.js';
import { rateLimit } from './middleware/rateLimit.js';
import { createWSServer, getStats as getWSStats } from './services/ws.js';
import { buildPublicAppUrl, resolveCorsOrigin, resolvePublicAppUrl } from './utils/publicUrl.js';

const app = express();

// Phase 14: Production security hardening
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: false, // CSP managed by frontend meta/CSP headers
  crossOriginEmbedderPolicy: false,
}));

const ALLOWED_MIME_TYPES = [
  'image/png', 'image/jpeg', 'image/webp', 'image/gif',
  'video/mp4', 'video/webm',
  'audio/mpeg', 'audio/wav',
  'application/json',
];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(new Error(`File type ${file.mimetype} not allowed`));
  },
});

const port = Number(process.env.BACKEND_PORT || 8787);

const publicAppUrl = resolvePublicAppUrl();
app.use(cors({ origin: resolveCorsOrigin(), credentials: true }));

app.post('/api/billing/webhook/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const sig = req.headers['stripe-signature'];
    if (!sig) return res.status(400).json({ error: 'missing stripe-signature header' });
    const event = verifyAndParseWebhook(req.body, sig);
    await handleStripeWebhookEvent(event);
    res.json({ received: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.use(express.json({ limit: '20mb' }));

function authGuard(req, res, next) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'missing token' });
  try {
    const payload = verifyToken(token);
    const user = getUserById(payload.sub);
    if (!user) return res.status(401).json({ error: 'invalid user' });
    req.user = user;
    next();
  } catch (err) {
    res.status(401).json({ error: err.message });
  }
}

const authRateLimit = rateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 10, keyFn: req => req.body?.email || req.ip });
const proxyRateLimit = rateLimit({ windowMs: 60 * 1000, maxRequests: 30 });
const publicRateLimit = rateLimit({ windowMs: 60 * 1000, maxRequests: 100 });

function sendServiceError(res, err) {
  const status = Number(err.statusCode || err.status || 400);
  res.status(status).json({ error: err.message });
}

app.get('/api/health', (_req, res) => {
  // Phase 14: Enhanced health check with dependency status
  const wsStats = getWSStats();
  res.json({
    ok: true,
    service: 'studgoon-backend',
    uptime: Math.floor(process.uptime()),
    websocket: wsStats,
    env: process.env.NODE_ENV || 'development',
    ts: Date.now(),
  });
});

// Phase 16: Client error reporting (no auth, heavily rate-limited)
const errorReportLimit = rateLimit({ windowMs: 60 * 1000, maxRequests: 10 });
app.post('/api/errors/report', errorReportLimit, async (req, res) => {
  try {
    const { updateDb } = await import('./services/store.js');
    await updateDb(db => {
      if (!db.errors) db.errors = [];
      db.errors.push({ ...req.body, receivedAt: Date.now() });
      // Keep only last 500 errors
      if (db.errors.length > 500) db.errors = db.errors.slice(-500);
    });
  } catch (_) { /* never fail due to error reporting */ }
  res.json({ ok: true });
});

app.post('/api/auth/register', authRateLimit, validateRegistration, async (req, res) => {
  try {
    const user = await registerUser(req.body.email, req.body.password, req.body.profile || {});
    res.json({ id: user.id, email: user.email, plan: user.plan });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/auth/login', authRateLimit, async (req, res) => {
  try {
    const { token, user } = await loginUser(req.body.email, req.body.password);
    res.json({ token, user: { id: user.id, email: user.email, plan: user.plan } });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/auth/logout', authGuard, async (req, res) => {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  await logoutUser(token);
  res.json({ ok: true });
});

// Phase 15: Password reset (no auth required)
app.post('/api/auth/forgot-password', authRateLimit, (req, res) => {
  const result = forgotPassword(req.body.email);
  res.json(result);
});

app.post('/api/auth/reset-password', authRateLimit, (req, res) => {
  try {
    const result = resetPassword(req.body.email, req.body.code, req.body.newPassword);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Phase 15: Account management (auth required)
app.get('/api/auth/me', authGuard, (req, res) => {
  const user = getUserById(req.user.id);
  if (!user) return res.status(404).json({ error: 'user not found' });
  res.json({ id: user.id, email: user.email, plan: user.plan, profile: user.profile, createdAt: user.createdAt });
});

app.put('/api/auth/password', authGuard, async (req, res) => {
  try {
    const result = await changePassword(req.user.id, req.body.oldPassword, req.body.newPassword);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/auth/profile', authGuard, (req, res) => {
  const result = updateProfile(req.user.id, req.body.profile || {});
  res.json(result);
});

// Phase 15: Stripe Customer Portal
app.post('/api/billing/portal', authGuard, async (req, res) => {
  try {
    const { createPortalSession } = await import('./services/billing.js');
    const session = await createPortalSession(req.user.id, req.body.returnUrl || publicAppUrl);
    res.json({ url: session.url });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/billing/checkout/stripe', authGuard, async (req, res) => {
  try {
    const session = await createStripeCheckout({
      customerEmail: req.user.email,
      priceId: req.body.priceId || process.env.STRIPE_PRICE_ID || '',
      successUrl: req.body.successUrl || buildPublicAppUrl('/?checkout=success'),
      cancelUrl: req.body.cancelUrl || buildPublicAppUrl('/?checkout=cancel'),
    });
    res.json({ url: session.url, id: session.id });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/billing/checkout/china', authGuard, (req, res) => {
  res.json(createMockChinaCheckout({
    provider: req.body.provider || 'alipay',
    amount: req.body.amount || 39,
    currency: req.body.currency || 'CNY',
  }));
});

app.get('/api/usage', authGuard, (req, res) => {
  res.json({
    usage: getUsage(req.user.id),
    plan: req.user.plan,
  });
});

app.post('/api/usage/increment', authGuard, async (req, res) => {
  const key = req.body.key;
  const amount = Number(req.body.amount || 1);
  const gate = checkLimit(req.user, key);
  if (!gate.allowed) return res.status(403).json({ error: 'quota exceeded', remaining: gate.remaining });
  const usage = await incrementUsage(req.user.id, key, amount);
  res.json({ usage });
});

app.post('/api/llm/proxy/chat', authGuard, proxyRateLimit, async (req, res) => {
  try {
    const data = await proxyChat(req.body);
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/image/proxy/submit', authGuard, proxyRateLimit, async (req, res) => {
  try {
    const data = await proxyImageSubmit(req.body);
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/image/proxy/status/:taskId', authGuard, proxyRateLimit, async (req, res) => {
  try {
    const data = await proxyImageStatus({ config: req.body.config || {}, taskId: req.params.taskId });
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/video/proxy/submit', authGuard, proxyRateLimit, async (req, res) => {
  try {
    const data = await proxyVideoSubmit(req.body);
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/video/proxy/status/:taskId', authGuard, proxyRateLimit, async (req, res) => {
  try {
    const data = await proxyVideoStatus({ config: req.body.config || {}, taskId: req.params.taskId, provider: req.body.provider });
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/tts/proxy', authGuard, proxyRateLimit, async (req, res) => {
  try {
    const result = await proxyTTS(req.body);
    res.setHeader('Content-Type', result.contentType || 'audio/mpeg');
    res.send(result.buffer);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/projects', authGuard, (req, res) => {
  res.json({ projects: listProjects(req.user.id) });
});

app.post('/api/projects', authGuard, validateProjectSave, async (req, res) => {
  const saved = await saveProject(req.user.id, req.body.project);
  res.json({ project: saved });
});

app.post('/api/storage/upload', authGuard, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'missing file' });
  const obj = await putObject(req.file.originalname, req.file.buffer);
  res.json(obj);
});

app.post('/api/storage/archive-url', authGuard, async (req, res) => {
  try {
    const obj = await archiveRemoteObject(req.body?.sourceUrl, {
      originalName: req.body?.fileName || req.body?.originalName,
    });
    res.json(obj);
  } catch (err) {
    sendServiceError(res, err);
  }
});

app.get('/api/storage/local/:fileName', publicRateLimit, (req, res) => {
  try {
    const filepath = getLocalObjectPath(req.params.fileName);
    res.sendFile(filepath, err => {
      if (err && !res.headersSent) sendServiceError(res, err);
    });
  } catch (err) {
    sendServiceError(res, err);
  }
});

app.get('/api/storage/migrate-plan', authGuard, async (_req, res) => {
  res.json(await migrateLocalToCloudHint());
});

app.post('/api/storage/migrate-postgres/init', authGuard, async (_req, res) => {
  try {
    res.json(await initPostgresSchema());
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/studio/projects/:projectId/comments', authGuard, async (req, res) => {
  try {
    await addComment(req.user.id, req.params.projectId, req.body);
    res.json({ ok: true });
  } catch (err) {
    sendServiceError(res, err);
  }
});

app.get('/api/studio/projects/:projectId/comments', authGuard, (req, res) => {
  try {
    res.json({ comments: getComments(req.user.id, req.params.projectId) });
  } catch (err) {
    sendServiceError(res, err);
  }
});

app.get('/api/studio/projects/:projectId/versions', authGuard, (req, res) => {
  res.json({ versions: getVersions(req.user.id, req.params.projectId) });
});

app.post('/api/render/jobs', authGuard, validateRenderJob, async (req, res) => {
  res.json({ job: await enqueueRenderJob(req.user.id, req.body) });
});

app.get('/api/render/jobs/:jobId', authGuard, (req, res) => {
  const job = getRenderJob(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'not found' });
  if (job.userId !== req.user.id) return res.status(403).json({ error: 'forbidden' });
  res.json({ job });
});

app.get('/api/marketplace/items', publicRateLimit, (_req, res) => {
  res.json({ items: listMarketplaceItems() });
});

app.post('/api/marketplace/items', authGuard, validateMarketplaceItem, async (req, res) => {
  res.json({ item: await publishMarketplaceItem(req.user.id, req.body) });
});

app.post('/api/ai/lora/train', authGuard, upload.any(), async (req, res) => {
  res.json({ job: await enqueueLoraTraining(req.user.id, { body: req.body, files: req.files?.map(f => f.originalname) || [] }) });
});

app.post('/api/ai/voice/clone', authGuard, upload.any(), async (req, res) => {
  res.json({ job: await enqueueVoiceClone(req.user.id, { body: req.body, files: req.files?.map(f => f.originalname) || [] }) });
});

app.get('/api/ai/jobs/:jobId', authGuard, (req, res) => {
  const job = getAiJob(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'not found' });
  if (job.userId !== req.user.id) return res.status(403).json({ error: 'forbidden' });
  res.json({ job });
});

app.post('/api/ai/continuity/check', authGuard, (req, res) => {
  res.json(runContinuityCheck(req.body || {}));
});

// Phase 14: Serve built frontend in production
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, '..', 'dist');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(distPath, { maxAge: '1d', etag: true }));
  // SPA fallback: non-API routes return index.html
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distPath, 'index.html'), err => { if (err) next(); });
  });
}

const server = http.createServer(app);

// Attach WebSocket server for real-time progress (Phase 8)
createWSServer(server);

// Health-check route for WebSocket stats
app.get('/api/ws/stats', (req, res) => {
  res.json(getWSStats());
});

// Phase 14: Graceful shutdown
let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${signal} received — shutting down gracefully...`);
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
  // Force exit after 10s
  setTimeout(() => { console.log('Forced exit after timeout.'); process.exit(1); }, 10000);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Phase 15: Start periodic session cleanup
startSessionCleanup();

server.listen(port, () => {
  console.log(`StudGoon backend running at http://localhost:${port}`);
  console.log(`WebSocket server attached at ws://localhost:${port}/ws`);
  if (process.env.NODE_ENV === 'production') console.log(`Serving static files from ${distPath}`);
});
