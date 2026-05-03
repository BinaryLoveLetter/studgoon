import '@testing-library/jest-dom';

global.ResizeObserver = class ResizeObserver {
  constructor(callback) {
    this.callback = callback;
  }
  observe() {}
  unobserve() {}
  disconnect() {}
};

global.IntersectionObserver = class IntersectionObserver {
  constructor(callback, options) {
    this.callback = callback;
    this.options = options;
  }
  observe() {}
  unobserve() {}
  disconnect() {}
  takeEntries() {
    return [];
  }
};

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

window.structuredClone = (obj) => JSON.parse(JSON.stringify(obj));

class MockEventEmitter {
  constructor() {
    this._listeners = new Map();
  }

  on(event, fn) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, []);
    }
    this._listeners.get(event).push(fn);
    return this;
  }

  off(event, fn) {
    if (fn && this._listeners.has(event)) {
      const list = this._listeners.get(event);
      const idx = list.indexOf(fn);
      if (idx !== -1) list.splice(idx, 1);
    } else {
      this._listeners.delete(event);
    }
    return this;
  }

  emit(event, ...args) {
    const list = this._listeners.get(event);
    if (list) {
      for (const fn of list) {
        fn(...args);
      }
    }
  }
}

global.MockEventEmitter = MockEventEmitter;

console.log('[Test Setup] ✅ 测试环境初始化完成');
