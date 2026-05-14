import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { createHash } from 'crypto';
import { readDb, updateDb, writeDb } from './store.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'dev_secret_change_me') {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET must be set to a secure random string in production');
  } else {
    console.warn('WARNING: Using default JWT_SECRET. Set JWT_SECRET env var for production.');
  }
}
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export async function registerUser(email, password, profile = {}) {
  const db = readDb();
  if (db.users.some(u => u.email === email)) throw new Error('邮箱已注册');
  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: `u_${Date.now()}`,
    email,
    passwordHash,
    profile,
    createdAt: Date.now(),
    plan: 'free',
  };
  await updateDb(d => d.users.push(user));
  return user;
}

export async function loginUser(email, password) {
  // Phase 15: Check lockout before attempting login
  if (isLoginLocked(email)) {
    throw new Error('账号已被临时锁定，请15分钟后再试');
  }
  const db = readDb();
  const user = db.users.find(u => u.email === email);
  if (!user) {
    recordFailedLogin(email);
    throw new Error('账号不存在');
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    recordFailedLogin(email);
    throw new Error('密码错误');
  }
  // Successful login — clear failures
  clearFailedLogins(email);
  const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
  await updateDb(d => d.sessions.push({ tokenHash: hashToken(token), userId: user.id, createdAt: Date.now() }));
  return { token, user };
}

export async function logoutUser(token) {
  const hash = hashToken(token);
  await updateDb(d => {
    const session = d.sessions.find(s => s.tokenHash === hash && !s.revokedAt);
    if (session) session.revokedAt = Date.now();
  });
}

export function verifyToken(token) {
  const payload = jwt.verify(token, JWT_SECRET);
  const hash = hashToken(token);
  const db = readDb();
  const session = db.sessions.find(s => s.tokenHash === hash);
  if (!session) throw new Error('invalid session');
  if (session?.revokedAt) throw new Error('token has been revoked');
  return payload;
}

export function getUserById(id) {
  return readDb().users.find(u => u.id === id) || null;
}

// --- Phase 15: Password Reset ---

const RESET_CODE_EXPIRY = 10 * 60 * 1000; // 10 minutes
const RESET_RATE_LIMIT = 3; // max 3 codes per hour per email

export function forgotPassword(email) {
  const db = readDb();
  const user = db.users.find(u => u.email === email);
  // Always return success to avoid leaking whether email exists
  if (!user) return { ok: true, message: 'If the email exists, a reset code has been sent.' };

  // Rate limit: max 3 codes per hour
  if (!db.passwordResets) db.passwordResets = [];
  const recentCodes = db.passwordResets.filter(
    r => r.email === email && Date.now() - r.createdAt < 3600_000
  );
  if (recentCodes.length >= RESET_RATE_LIMIT) {
    return { ok: false, message: 'Too many reset requests. Please wait an hour or contact support.' };
  }

  // Generate 6-digit code
  const code = String(Math.floor(100000 + Math.random() * 900000));
  db.passwordResets.push({ email, code, createdAt: Date.now(), used: false });
  writeDb(db);

  // In production, send via email. For now, return in response (dev mode).
  return {
    ok: true,
    message: 'Reset code generated.',
    code: process.env.NODE_ENV === 'production' ? undefined : code,
    expiresIn: RESET_CODE_EXPIRY / 1000,
  };
}

export function resetPassword(email, code, newPassword) {
  if (!newPassword || newPassword.length < 8) {
    return { ok: false, message: 'Password must be at least 8 characters.' };
  }
  const db = readDb();
  const resetEntry = (db.passwordResets || []).find(
    r => r.email === email && r.code === code && !r.used && Date.now() - r.createdAt < RESET_CODE_EXPIRY
  );
  if (!resetEntry) return { ok: false, message: 'Invalid or expired reset code.' };

  const user = db.users.find(u => u.email === email);
  if (!user) return { ok: false, message: 'User not found.' };

  // Hash new password and update (bcrypt imported at top of file)
  user.passwordHash = bcrypt.hashSync(newPassword, 10);
  resetEntry.used = true;

  // Clear all sessions for this user (force re-login)
  db.sessions = db.sessions.filter(s => s.userId !== user.id);

  writeDb(db);
  return { ok: true, message: 'Password reset successful. Please log in with your new password.' };
}

// --- Phase 15: Account Management ---

export async function changePassword(userId, oldPassword, newPassword) {
  if (!newPassword || newPassword.length < 8) {
    return { ok: false, message: 'New password must be at least 8 characters.' };
  }
  const db = readDb();
  const user = db.users.find(u => u.id === userId);
  if (!user) return { ok: false, message: 'User not found.' };

  // bcrypt is already imported at top of file
  const valid = await bcrypt.compare(oldPassword, user.passwordHash);
  if (!valid) return { ok: false, message: 'Current password is incorrect.' };

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  writeDb(db);
  return { ok: true, message: 'Password changed successfully.' };
}

export function updateProfile(userId, profile) {
  const db = readDb();
  const user = db.users.find(u => u.id === userId);
  if (!user) return { ok: false, message: 'User not found.' };
  user.profile = { ...user.profile, ...profile };
  writeDb(db);
  return { ok: true, user: { id: user.id, email: user.email, plan: user.plan, profile: user.profile, createdAt: user.createdAt } };
}

// --- Phase 15: Login Lockout ---

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes

function _getFailedLogins() {
  const db = readDb();
  if (!db.failedLogins) db.failedLogins = [];
  return db;
}

export function recordFailedLogin(email) {
  const db = _getFailedLogins();
  let entry = db.failedLogins.find(f => f.email === email);
  if (!entry) {
    entry = { email, count: 0, firstFailedAt: Date.now() };
    db.failedLogins.push(entry);
  }
  entry.count++;
  entry.lastFailedAt = Date.now();
  writeDb(db);
}

export function clearFailedLogins(email) {
  const db = readDb();
  db.failedLogins = (db.failedLogins || []).filter(f => f.email !== email);
  writeDb(db);
}

export function isLoginLocked(email) {
  const db = readDb();
  const entry = (db.failedLogins || []).find(f => f.email === email);
  if (!entry) return false;
  // Reset if lockout period has passed
  if (Date.now() - entry.firstFailedAt > LOCKOUT_DURATION) {
    db.failedLogins = db.failedLogins.filter(f => f.email !== email);
    writeDb(db);
    return false;
  }
  return entry.count >= MAX_FAILED_ATTEMPTS;
}

// --- Phase 15: Session Cleanup ---

const SESSION_MAX_AGE = 30 * 24 * 3600 * 1000; // 30 days

export function cleanExpiredSessions() {
  const db = readDb();
  const cutoff = Date.now() - SESSION_MAX_AGE;
  const before = db.sessions.length;
  db.sessions = db.sessions.filter(s => !s.revokedAt && s.createdAt > cutoff);
  // Also clean used reset codes older than 1 hour
  if (db.passwordResets) {
    db.passwordResets = db.passwordResets.filter(r => !r.used && Date.now() - r.createdAt < 3600_000);
  }
  writeDb(db);
  return { cleaned: before - db.sessions.length };
}

// Schedule cleanup every 24 hours
let _cleanupInterval = null;
export function startSessionCleanup() {
  if (_cleanupInterval) return;
  cleanExpiredSessions();
  _cleanupInterval = setInterval(cleanExpiredSessions, 24 * 3600_000);
}

