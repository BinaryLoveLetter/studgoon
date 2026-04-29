const USAGE_KEY = 'studgoon_usage';

const PLAN_LIMITS = {
  free: { biblePerMonth: 3, arcPerMonth: 5, episodesPerMonth: 20, assetsPerMonth: 50, maxProjects: 3 },
  pro: { biblePerMonth: -1, arcPerMonth: -1, episodesPerMonth: -1, assetsPerMonth: -1, maxProjects: -1 },
  enterprise: { biblePerMonth: -1, arcPerMonth: -1, episodesPerMonth: -1, assetsPerMonth: -1, maxProjects: -1 },
};

function loadUsage() {
  try {
    const raw = localStorage.getItem(USAGE_KEY);
    if (raw) {
      const u = JSON.parse(raw);
      const now = new Date();
      const saved = new Date(u.resetDate);
      if (now.getFullYear() !== saved.getFullYear() || now.getMonth() !== saved.getMonth()) {
        return resetUsage();
      }
      return u;
    }
  } catch {}
  return resetUsage();
}

function resetUsage() {
  const u = { bibleCount: 0, arcCount: 0, episodeCount: 0, assetCount: 0, resetDate: new Date().toISOString(), plan: 'free' };
  localStorage.setItem(USAGE_KEY, JSON.stringify(u));
  return u;
}

export function getUsage() {
  return loadUsage();
}

export function incrementUsage(type) {
  const u = loadUsage();
  if (type === 'bible') u.bibleCount++;
  else if (type === 'arc') u.arcCount++;
  else if (type === 'episode') u.episodeCount++;
  else if (type === 'asset') u.assetCount++;
  localStorage.setItem(USAGE_KEY, JSON.stringify(u));
  return u;
}

export function checkLimit(type, projectCount) {
  const u = loadUsage();
  const plan = u.plan || 'free';
  const limits = PLAN_LIMITS[plan];
  if (!limits) return true;
  const key = type === 'bible' ? 'biblePerMonth' : type === 'arc' ? 'arcPerMonth' : type === 'episode' ? 'episodesPerMonth' : type === 'asset' ? 'assetsPerMonth' : 'maxProjects';
  const limit = limits[key];
  if (limit === -1) return true;
  const used = type === 'bible' ? u.bibleCount : type === 'arc' ? u.arcCount : type === 'episode' ? u.episodeCount : type === 'asset' ? u.assetCount : (projectCount || 0);
  return used < limit;
}

export function getRemainingCount(type, projectCount) {
  const u = loadUsage();
  const plan = u.plan || 'free';
  const limits = PLAN_LIMITS[plan];
  if (!limits) return -1;
  const key = type === 'bible' ? 'biblePerMonth' : type === 'arc' ? 'arcPerMonth' : type === 'episode' ? 'episodesPerMonth' : type === 'asset' ? 'assetsPerMonth' : 'maxProjects';
  const limit = limits[key];
  if (limit === -1) return -1;
  const used = type === 'bible' ? u.bibleCount : type === 'arc' ? u.arcCount : type === 'episode' ? u.episodeCount : type === 'asset' ? u.assetCount : (projectCount || 0);
  return Math.max(0, limit - used);
}

export function getPlanInfo() {
  const u = loadUsage();
  const plan = u.plan || 'free';
  const limits = PLAN_LIMITS[plan];
  return { plan, limits, usage: u };
}

export function setPlan(plan) {
  const u = loadUsage();
  u.plan = plan;
  localStorage.setItem(USAGE_KEY, JSON.stringify(u));
}

export { PLAN_LIMITS };
