import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { readDb, updateDb } from './store.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'dev_secret_change_me') {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET must be set to a secure random string in production');
  } else {
    console.warn('WARNING: Using default JWT_SECRET. Set JWT_SECRET env var for production.');
  }
}
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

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
  await updateDb(d => d.sessions.push({ token, userId: user.id, createdAt: Date.now() }));
  return { token, user };
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export function getUserById(id) {
  return readDb().users.find(u => u.id === id) || null;
}
