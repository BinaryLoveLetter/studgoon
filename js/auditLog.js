const AUDIT_LOG_KEY = 'studgoon_audit_log';
const MAX_LOG_ENTRIES = 50;

function loadLogs() {
  try {
    const raw = localStorage.getItem(AUDIT_LOG_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function auditLog(action, target, success) {
  const entry = {
    time: Date.now(),
    action,
    target: String(target || ''),
    success: !!success,
  };
  const logs = loadLogs();
  logs.unshift(entry);
  if (logs.length > MAX_LOG_ENTRIES) logs.length = MAX_LOG_ENTRIES;
  try {
    localStorage.setItem(AUDIT_LOG_KEY, JSON.stringify(logs));
  } catch {}
  if (!success) {
    console.warn(`[审计错误] ${action} → ${target}`);
  }
}

export function getAuditLogs() {
  return loadLogs();
}

export function clearAuditLogs() {
  localStorage.removeItem(AUDIT_LOG_KEY);
}