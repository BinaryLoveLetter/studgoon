import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { createHash } from 'crypto';
import { readDb, updateDb } from './store.js';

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
  const db = readDb();
  const user = db.users.find(u => u.email === email);
  if (!user) throw new Error('账号不存在');
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw new Error('密码错误');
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
