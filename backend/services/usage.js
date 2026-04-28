import { readDb, updateDb } from './store.js';

export const PLAN_LIMITS = {
  free: { bible: 3, arc: 5, episode: 20, asset: 50, projects: 3 },
  creator: { bible: 50, arc: 100, episode: 500, asset: 2000, projects: 20 },
  studio: { bible: 300, arc: 500, episode: 4000, asset: 10000, projects: 200 },
  platform: { bible: -1, arc: -1, episode: -1, asset: -1, projects: -1 },
};

function monthKey(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function getUsage(userId) {
  const db = readDb();
  const m = monthKey();
  const usage = db.usage[userId]?.[m] || { bible: 0, arc: 0, episode: 0, asset: 0, projects: 0 };
  return usage;
}

export async function incrementUsage(userId, key, amount = 1) {
  const m = monthKey();
  await updateDb(db => {
    if (!db.usage[userId]) db.usage[userId] = {};
    if (!db.usage[userId][m]) db.usage[userId][m] = { bible: 0, arc: 0, episode: 0, asset: 0, projects: 0 };
    db.usage[userId][m][key] = (db.usage[userId][m][key] || 0) + amount;
  });
  return getUsage(userId);
}

export function checkLimit(user, key) {
  const plan = user.plan || 'free';
  const limit = PLAN_LIMITS[plan]?.[key] ?? 0;
  if (limit === -1) return { allowed: true, remaining: -1 };
  const used = getUsage(user.id)[key] || 0;
  return { allowed: used < limit, remaining: Math.max(0, limit - used) };
}
