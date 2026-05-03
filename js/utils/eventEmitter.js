export class EventEmitter {
  constructor() {
    this._listeners = new Map();
    this._onceListeners = new Map();
    this._maxListeners = 50;
  }

  on(event, fn) {
    if (typeof fn !== 'function') throw new TypeError('Listener must be a function');
    if (!this._listeners.has(event)) this._listeners.set(event, []);
    const list = this._listeners.get(event);
    if (list.length >= this._maxListeners) {
      console.warn(`[EventEmitter] Max listeners (${this._maxListeners}) exceeded for event "${event}"`);
    }
    list.push(fn);
    return this;
  }

  once(event, fn) {
    if (typeof fn !== 'function') throw new TypeError('Listener must be a function');
    if (!this._onceListeners.has(event)) this._onceListeners.set(event, []);
    this._onceListeners.get(event).push(fn);
    return this;
  }

  off(event, fn) {
    if (fn) {
      const list = this._listeners.get(event);
      if (list) {
        const idx = list.indexOf(fn);
        if (idx !== -1) list.splice(idx, 1);
      }
      const onceList = this._onceListeners.get(event);
      if (onceList) {
        const idx = onceList.indexOf(fn);
        if (idx !== -1) onceList.splice(idx, 1);
      }
    } else {
      this._listeners.delete(event);
      this._onceListeners.delete(event);
    }
    return this;
  }

  emit(event, ...args) {
    let fired = false;

    const list = this._listeners.get(event);
    if (list) {
      for (const fn of [...list]) {
        try { fn(...args); } catch (e) { console.error(`[EventEmitter] Error in "${event}" listener:`, e); }
        fired = true;
      }
    }

    const onceList = this._onceListeners.get(event);
    if (onceList && onceList.length > 0) {
      this._onceListeners.delete(event);
      for (const fn of onceList) {
        try { fn(...args); } catch (e) { console.error(`[EventEmitter] Error in once "${event}" listener:`, e); }
        fired = true;
      }
    }

    return fired;
  }

  listenerCount(event) {
    const regular = (this._listeners.get(event) || []).length;
    const once = (this._onceListeners.get(event) || []).length;
    return regular + once;
  }

  removeAllListeners(event) {
    if (event) {
      this._listeners.delete(event);
      this._onceListeners.delete(event);
    } else {
      this._listeners.clear();
      this._onceListeners.clear();
    }
    return this;
  }
}
