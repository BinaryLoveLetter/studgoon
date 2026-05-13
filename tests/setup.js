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

const CANVAS_MEASURE_CACHE = new Map();

function createMockCanvasContext() {
  const state = {
    fillStyle: '#000',
    strokeStyle: '#000',
    font: '10px sans-serif',
    lineWidth: 1,
  };

  return {
    fillRect() {},
    strokeRect() {},
    clearRect() {},
    fillText() {},
    strokeText() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    arcTo() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    fill() {},
    stroke() {},
    clip() {},
    save() {},
    restore() {},
    translate() {},
    scale() {},
    rotate() {},
    setTransform() {},
    getTransform() { return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }; },
    createLinearGradient() {
      return {
        addColorStop() {},
      };
    },
    createRadialGradient() {
      return {
        addColorStop() {},
      };
    },
    createPattern() { return null; },
    measureText(text) {
      const key = `${state.font}::${text}`;
      if (CANVAS_MEASURE_CACHE.has(key)) return CANVAS_MEASURE_CACHE.get(key);
      const result = { width: text.length * 9 };
      CANVAS_MEASURE_CACHE.set(key, result);
      return result;
    },
    getImageData() { return { data: new Uint8ClampedArray(4) }; },
    putImageData() {},
    drawImage() {},
    createImageData() { return { data: new Uint8ClampedArray(4) }; },
    toDataURL() { return 'data:image/png;base64,'; },
    get fillStyle() { return state.fillStyle; },
    set fillStyle(v) { state.fillStyle = v; },
    get strokeStyle() { return state.strokeStyle; },
    set strokeStyle(v) { state.strokeStyle = v; },
    get font() { return state.font; },
    set font(v) { state.font = v; },
    get lineWidth() { return state.lineWidth; },
    set lineWidth(v) { state.lineWidth = v; },
  };
}

const originalGetContext = HTMLCanvasElement.prototype.getContext;

HTMLCanvasElement.prototype.getContext = function (contextType) {
  if (contextType === '2d') {
    if (!this.__mockContext) {
      this.__mockContext = createMockCanvasContext();
    }
    return this.__mockContext;
  }
  return originalGetContext.call(this, contextType);
};

HTMLCanvasElement.prototype.toBlob = function (callback) {
  callback(null);
  return undefined;
};

console.log('[Test Setup] ✅ 测试环境初始化完成');
