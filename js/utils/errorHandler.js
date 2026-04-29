const ERROR_REPORT_KEY = 'studgoon_error_log';
const MAX_ERROR_LOG = 50;

const ERROR_LEVELS = {
  critical: 0,
  error: 1,
  warning: 2,
  info: 3,
};

function loadErrorLog() {
  try {
    const raw = localStorage.getItem(ERROR_REPORT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveErrorLog(log) {
  try {
    localStorage.setItem(ERROR_REPORT_KEY, JSON.stringify(log.slice(-MAX_ERROR_LOG)));
  } catch {}
}

export function logError(level, message, context = {}) {
  const entry = {
    level,
    message: String(message).slice(0, 500),
    context: {
      url: typeof location !== 'undefined' ? location.href : '',
      timestamp: Date.now(),
      ...context,
    },
  };
  const log = loadErrorLog();
  log.push(entry);
  saveErrorLog(log);

  if (level === 'critical' || level === 'error') {
    console.error(`[Studgoon ${level.toUpperCase()}]`, message, context);
  } else if (level === 'warning') {
    console.warn(`[Studgoon WARNING]`, message, context);
  }
}

export function getErrorLog() {
  return loadErrorLog();
}

export function clearErrorLog() {
  localStorage.removeItem(ERROR_REPORT_KEY);
}

function sanitizeMessage(msg) {
  if (typeof msg !== 'string') msg = String(msg);
  msg = msg.replace(/sk-[a-zA-Z0-9]{20,}/g, 'sk-***REDACTED***');
  msg = msg.replace(/api[_-]?key[=:]\s*\S+/gi, 'apikey=***REDACTED***');
  msg = msg.replace(/Bearer\s+\S+/gi, 'Bearer ***REDACTED***');
  msg = msg.replace(/Token\s+\S+/gi, 'Token ***REDACTED***');
  return msg;
}

export function setupGlobalErrorHandler() {
  window.addEventListener('error', (event) => {
    const msg = sanitizeMessage(event.message || 'Unknown error');
    logError('error', msg, {
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      type: 'runtime',
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg = sanitizeMessage(reason?.message || String(reason));
    logError('error', msg, {
      type: 'unhandled_promise',
      stack: reason?.stack ? sanitizeMessage(reason.stack).slice(0, 1000) : '',
    });
  });
}

export function safeExecute(fn, fallback = null, context = '') {
  try {
    const result = fn();
    if (result && typeof result.catch === 'function') {
      return result.catch((err) => {
        logError('error', sanitizeMessage(err.message || String(err)), {
          context,
          type: 'async_error',
        });
        return fallback;
      });
    }
    return result;
  } catch (err) {
    logError('error', sanitizeMessage(err.message || String(err)), {
      context,
      type: 'sync_error',
    });
    return fallback;
  }
}

export function createErrorBoundary(componentName) {
  return function wrap(fn) {
    return function wrapped(...args) {
      try {
        const result = fn.apply(this, args);
        if (result && typeof result.catch === 'function') {
          return result.catch((err) => {
            logError('error', sanitizeMessage(err.message || String(err)), {
              component: componentName,
              type: 'component_async_error',
            });
            return null;
          });
        }
        return result;
      } catch (err) {
        logError('error', sanitizeMessage(err.message || String(err)), {
          component: componentName,
          type: 'component_error',
        });
        return null;
      }
    };
  };
}

const CONTENT_SECURITY = {
  prohibitedPatterns: [
    /<script\b[^>]*>/gi,
    /javascript\s*:/gi,
    /on\w+\s*=/gi,
    /data\s*:\s*text\/html/gi,
  ],
};

export function sanitizeHtml(input) {
  if (typeof input !== 'string') return '';
  let sanitized = input;
  for (const pattern of CONTENT_SECURITY.prohibitedPatterns) {
    sanitized = sanitized.replace(pattern, '');
  }
  return sanitized;
}

export function validateInput(input, maxLength = 10000) {
  if (typeof input !== 'string') return { valid: false, reason: '输入必须是字符串' };
  if (input.length > maxLength) return { valid: false, reason: `输入长度超过限制 (${maxLength})` };
  for (const pattern of CONTENT_SECURITY.prohibitedPatterns) {
    if (pattern.test(input)) return { valid: false, reason: '输入包含不安全内容' };
  }
  return { valid: true };
}
