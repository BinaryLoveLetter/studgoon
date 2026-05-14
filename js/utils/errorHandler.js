const ERROR_LEVELS = { INFO: 'info', WARN: 'warn', ERROR: 'error', FATAL: 'fatal' };

class ErrorHandler {
  constructor() {
    this.errors = [];
    this.listeners = [];
    this.maxHistory = 100;
  }

  handle(error, context = {}) {
    const entry = {
      id: `err_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      level: error.level || ERROR_LEVELS.ERROR,
      code: error.code || 'UNKNOWN',
      message: error.message || String(error),
      source: error.source || 'unknown',
      timestamp: Date.now(),
      context,
      stack: error.stack || null,
      recoverable: error.recoverable !== false,
    };

    this.errors.push(entry);
    if (this.errors.length > this.maxHistory) {
      this.errors = this.errors.slice(-this.maxHistory);
    }

    this.listeners.forEach(fn => {
      try { fn(entry); } catch (e) {}
    });

    if (entry.level === ERROR_LEVELS.FATAL) {
      console.error('[ErrorHandler] FATAL:', entry);
    } else if (entry.level === ERROR_LEVELS.ERROR) {
      console.error('[ErrorHandler]', entry.message);
    }

    // Phase 16: Report errors to backend (fire-and-forget, never blocks)
    if (entry.level === ERROR_LEVELS.ERROR || entry.level === ERROR_LEVELS.FATAL) {
      reportToBackend(entry);
    }

    return entry;
  }

  on_error(fn) {
    this.listeners.push(fn);
    return () => {
      const idx = this.listeners.indexOf(fn);
      if (idx !== -1) this.listeners.splice(idx, 1);
    };
  }

  getRecent(count = 10) {
    return this.errors.slice(-count);
  }

  getByLevel(level) {
    return this.errors.filter(e => e.level === level);
  }

  clear() {
    this.errors = [];
  }

  static create(source, code, message, recoverable = true, extra = {}) {
    return { source, code, message, recoverable, ...extra };
  }
}

export const errorHandler = new ErrorHandler();

export function createError(source, code, message, recoverable = true) {
  return ErrorHandler.create(source, code, message, recoverable);
}

export function setupGlobalErrorHandler() {
  window.addEventListener('error', (e) => {
    errorHandler.handle(createError('Global', 'UNCAUGHT_ERROR', e.message || 'Unknown error'));
  });

  window.addEventListener('unhandledrejection', (e) => {
    errorHandler.handle(createError('Global', 'UNHANDLED_REJECTION', e.reason?.message || String(e.reason)));
  });
}

// Phase 16: Lightweight error reporting to backend
let _lastReport = 0;
function reportToBackend(entry) {
  // Throttle: max 1 report per 10s
  if (Date.now() - _lastReport < 10000) return;
  _lastReport = Date.now();
  try {
    const backendUrl = localStorage.getItem('studgoon_backend_url') || '';
    if (!backendUrl) return;
    navigator.sendBeacon(
      `${backendUrl}/api/errors/report`,
      JSON.stringify({
        level: entry.level,
        code: entry.code,
        message: entry.message,
        source: entry.source,
        stack: entry.stack?.slice(0, 500) || '',
        context: JSON.stringify(entry.context).slice(0, 200),
        userAgent: navigator.userAgent?.slice(0, 200) || '',
        ts: entry.timestamp,
      })
    );
  } catch (_) { /* never throw from error reporter */ }
}

export { ERROR_LEVELS };
