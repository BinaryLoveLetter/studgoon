const _toastContainerId = '__toast_container__';

function _ensureToastContainer() {
  let c = document.getElementById(_toastContainerId);
  if (!c) {
    c = document.createElement('div');
    c.id = _toastContainerId;
    c.style.cssText = 'position:fixed;top:5rem;left:50%;transform:translateX(-50%);z-index:9999;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;';
    document.body.appendChild(c);
  }
  return c;
}

const _TOAST_STYLES = {
  success: { bg: 'bg-emerald-500/90', icon: '✓' },
  error:   { bg: 'bg-rose-500/90',    icon: '✕' },
  warning: { bg: 'bg-amber-500/90',   icon: '⚠' },
  info:    { bg: 'bg-sky-500/90',     icon: 'ℹ' },
};

export function showToast(msg, type = 'success') {
  const ok = type === true ? 'success' : type === false ? 'error' : type;
  const style = _TOAST_STYLES[ok] || _TOAST_STYLES.success;
  const container = _ensureToastContainer();

  const el = document.createElement('div');
  el.className = `px-4 py-2 rounded-lg text-white text-sm shadow-lg ${style.bg} toast-enter pointer-events-auto flex items-center gap-2 max-w-sm`;
  el.innerHTML = `<span class="text-base leading-none">${style.icon}</span><span>${escapeHtml(String(msg))}</span>`;
  container.appendChild(el);

  setTimeout(() => {
    el.classList.remove('toast-enter');
    el.classList.add('toast-exit');
    setTimeout(() => el.remove(), 300);
  }, 2200);
}

export function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } finally { document.body.removeChild(ta); }
  return Promise.resolve();
}

export function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

const AVATAR_COLORS = [
  'from-pink-400 to-rose-500',
  'from-zinc-500 to-slate-700',
  'from-amber-400 to-orange-500',
  'from-sky-400 to-blue-500',
  'from-violet-500 to-fuchsia-600',
  'from-emerald-400 to-teal-500',
  'from-red-400 to-pink-500',
  'from-cyan-400 to-blue-500',
  'from-lime-400 to-green-500',
  'from-indigo-400 to-purple-500',
];

export function randomAvatarColor() {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

export function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

export function debounce(fn, ms = 300) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), ms);
  };
}

export function throttle(fn, ms = 300) {
  let last = 0;
  let timer;
  return function (...args) {
    const now = Date.now();
    const remaining = ms - (now - last);
    clearTimeout(timer);
    if (remaining <= 0) {
      last = now;
      fn.apply(this, args);
    } else {
      timer = setTimeout(() => {
        last = Date.now();
        fn.apply(this, args);
      }, remaining);
    }
  };
}

export class RateLimiter {
  constructor(options = {}) {
    this._maxConcurrent = options.maxConcurrent || 5;
    this._minInterval = options.minInterval || 0;
    this._running = 0;
    this._queue = [];
    this._lastRun = 0;
  }

  async acquire() {
    if (this._running < this._maxConcurrent) {
      const now = Date.now();
      const wait = this._minInterval - (now - this._lastRun);
      if (wait > 0) await new Promise(r => setTimeout(r, wait));
      this._running++;
      this._lastRun = Date.now();
      return;
    }
    return new Promise(resolve => this._queue.push(resolve));
  }

  release() {
    this._running = Math.max(0, this._running - 1);
    if (this._queue.length > 0) {
      const next = this._queue.shift();
      const now = Date.now();
      const wait = this._minInterval - (now - this._lastRun);
      if (wait > 0) {
        setTimeout(() => {
          this._running++;
          this._lastRun = Date.now();
          next();
        }, wait);
      } else {
        this._running++;
        this._lastRun = Date.now();
        next();
      }
    }
  }

  get pending() { return this._queue.length; }
  get running() { return this._running; }
}

export async function withRetry(fn, options = {}) {
  const { retries = 2, delay = 1000, backoff = 2, shouldRetry = () => true } = options;
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i === retries || !shouldRetry(err)) throw err;
      const waitMs = delay * Math.pow(backoff, i);
      await new Promise(r => setTimeout(r, waitMs));
    }
  }
  throw lastErr;
}

export class CircuitBreaker {
  constructor(options = {}) {
    this._failureThreshold = options.failureThreshold || 3;
    this._cooldownMs = options.cooldownMs || 30000;
    this._failureCount = 0;
    this._lastFailureTime = 0;
    this._state = 'closed'; // closed | open | halfOpen
  }

  get isOpen() {
    if (this._state === 'closed') return false;
    if (this._state === 'halfOpen') return false;
    // Check if cooldown has elapsed
    if (Date.now() - this._lastFailureTime >= this._cooldownMs) {
      this._state = 'halfOpen';
      return false;
    }
    return true;
  }

  recordSuccess() {
    this._failureCount = 0;
    this._state = 'closed';
  }

  recordFailure(err) {
    this._failureCount++;
    this._lastFailureTime = Date.now();
    if (this._state === 'halfOpen') {
      this._state = 'open';
    } else if (this._failureCount >= this._failureThreshold) {
      this._state = 'open';
    }
  }

  async execute(fn) {
    if (this.isOpen) {
      throw new Error('服务暂时不可用，请稍后重试（熔断保护）');
    }
    try {
      const result = await fn();
      this.recordSuccess();
      return result;
    } catch (err) {
      this.recordFailure(err);
      throw err;
    }
  }
}

export function formatDuration(ms) {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  const min = Math.floor(ms / 60000);
  const sec = Math.floor((ms % 60000) / 1000);
  return `${min}m${sec}s`;
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function deepClone(obj) {
  try {
    return structuredClone(obj);
  } catch {
    return JSON.parse(JSON.stringify(obj));
  }
}

export function handleActionError(err, fallbackMsg = '操作失败', { hideLoadingFn, afterFn } = {}) {
  if (hideLoadingFn) hideLoadingFn();
  if (afterFn) afterFn();
  showToast(err?.message || fallbackMsg, false);
}

export function renderSkeleton(type = 'card', count = 3) {
  const items = [];
  for (let i = 0; i < count; i++) {
    if (type === 'card') {
      items.push(`<div class="glass rounded-xl p-4 shimmer" style="animation-delay:${i * 0.1}s">
        <div class="h-4 w-3/4 rounded bg-bg-600 mb-3"></div>
        <div class="h-3 w-1/2 rounded bg-bg-600 mb-2"></div>
        <div class="h-3 w-5/6 rounded bg-bg-600"></div>
      </div>`);
    } else if (type === 'list') {
      items.push(`<div class="flex items-center gap-3 p-2 shimmer" style="animation-delay:${i * 0.08}s">
        <div class="w-10 h-10 rounded-full bg-bg-600 shrink-0"></div>
        <div class="flex-1">
          <div class="h-3 w-2/3 rounded bg-bg-600 mb-2"></div>
          <div class="h-2 w-1/3 rounded bg-bg-600"></div>
        </div>
      </div>`);
    } else if (type === 'grid') {
      items.push(`<div class="aspect-square rounded-xl bg-bg-700 shimmer" style="animation-delay:${i * 0.06}s"></div>`);
    }
  }
  return items.join('');
}

const _shortcutHandlers = new Map();
let _shortcutBound = false;

function _handleShortcut(e) {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
  const parts = [];
  if (e.ctrlKey || e.metaKey) parts.push('mod');
  if (e.shiftKey) parts.push('shift');
  if (e.altKey) parts.push('alt');
  parts.push(e.key.toLowerCase());
  const combo = parts.join('+');
  const handler = _shortcutHandlers.get(combo);
  if (handler) {
    e.preventDefault();
    handler(e);
  }
}

export function registerShortcut(combo, handler) {
  _shortcutHandlers.set(combo, handler);
  if (!_shortcutBound) {
    document.addEventListener('keydown', _handleShortcut);
    _shortcutBound = true;
  }
}

export function unregisterShortcut(combo) {
  _shortcutHandlers.delete(combo);
}

export function lazyImage(src, alt = '', extraClass = '') {
  return `<img src="" data-src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" class="lazy-img ${extraClass}" loading="lazy" />`;
}

export function initLazyImages(root = document) {
  const imgs = root.querySelectorAll('img.lazy-img[data-src]');
  if (!imgs.length) return;
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src;
          img.removeAttribute('data-src');
          img.classList.remove('lazy-img');
          obs.unobserve(img);
        }
      }
    }, { rootMargin: '200px' });
    imgs.forEach(img => obs.observe(img));
  } else {
    imgs.forEach(img => {
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
      img.classList.remove('lazy-img');
    });
  }
}

export function initSortable(container, opts = {}) {
  const { handle = '[data-drag-handle]', onReorder, axis = 'y' } = opts;
  let dragEl = null;
  let placeholder = null;

  container.addEventListener('pointerdown', (e) => {
    const handleEl = e.target.closest(handle);
    if (!handleEl) return;
    const item = handleEl.closest('[data-drag-id]');
    if (!item) return;

    e.preventDefault();
    dragEl = item;
    const rect = dragEl.getBoundingClientRect();

    placeholder = document.createElement('div');
    placeholder.className = dragEl.className;
    placeholder.style.cssText = `opacity:0.3;border:2px dashed rgba(220,38,38,0.4);border-radius:8px;height:${rect.height}px;pointer-events:none;`;
    dragEl.parentNode.insertBefore(placeholder, dragEl.nextSibling);

    dragEl.style.cssText = `position:fixed;z-index:9999;width:${rect.width}px;height:${rect.height}px;left:${rect.left}px;top:${rect.top}px;opacity:0.85;pointer-events:none;box-shadow:0 8px 32px rgba(220,38,38,0.3);border-radius:8px;`;

    const offsetX = e.clientX - rect.left;
    const offsetY = e.clientY - rect.top;

    function onMove(ev) {
      const x = ev.clientX - offsetX;
      const y = ev.clientY - offsetY;
      dragEl.style.left = x + 'px';
      dragEl.style.top = y + 'px';

      const siblings = [...container.children].filter(c => c !== dragEl && c !== placeholder && c.hasAttribute('data-drag-id'));
      for (const sib of siblings) {
        const sibRect = sib.getBoundingClientRect();
        const mid = axis === 'y' ? sibRect.top + sibRect.height / 2 : sibRect.left + sibRect.width / 2;
        const pos = axis === 'y' ? ev.clientY : ev.clientX;
        if (pos < mid) {
          container.insertBefore(placeholder, sib);
          return;
        }
      }
      container.appendChild(placeholder);
    }

    function onUp() {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);

      dragEl.style.cssText = '';
      if (placeholder.parentNode) {
        container.insertBefore(dragEl, placeholder);
        placeholder.remove();
      }

      const order = [...container.querySelectorAll('[data-drag-id]')].map(el => el.dataset.dragId);
      if (onReorder) onReorder(order);
      dragEl = null;
      placeholder = null;
    }

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  });
}
