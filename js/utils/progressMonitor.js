// Real-time progress monitor via WebSocket (Phase 8)
// Falls back to local callbacks when backend is unavailable

const RECONNECT_BASE_MS = 1000;
const RECONNECT_MAX_MS = 30000;

export class ProgressMonitor {
  /**
   * @param {object} [opts]
   * @param {string} [opts.projectId] - project to subscribe to
   * @param {string} [opts.backendUrl] - WebSocket server base URL
   */
  constructor(opts = {}) {
    this._projectId = opts.projectId || '';
    this._backendUrl = opts.backendUrl || '';
    this._ws = null;
    this._handlers = { progress: [], complete: [], error: [], connected: [], disconnected: [] };
    this._reconnectTimer = null;
    this._reconnectDelay = RECONNECT_BASE_MS;
    this._intentionalClose = false;
    this._connected = false;
  }

  // --- Public API ---

  /**
   * Set project ID to subscribe to
   */
  setProjectId(id) {
    this._projectId = id;
  }

  /**
   * Start monitoring. Connects WebSocket if backend URL is available.
   */
  connect(backendUrl) {
    if (backendUrl) this._backendUrl = backendUrl;
    this._intentionalClose = false;
    this._connect();
  }

  /**
   * Stop monitoring and close WebSocket
   */
  disconnect() {
    this._intentionalClose = true;
    this._clearReconnect();
    this._closeWS();
  }

  /**
   * Register a progress callback
   * @param {(data: {type, pipelineId?, stage?, status?, percent?, message?, ts}) => void} fn
   * @returns {() => void} unsubscribe
   */
  onProgress(fn) {
    this._handlers.progress.push(fn);
    return () => this._off('progress', fn);
  }

  /**
   * Register a completion callback
   * @param {(data: {type, pipelineId?, results?, ts}) => void} fn
   * @returns {() => void} unsubscribe
   */
  onComplete(fn) {
    this._handlers.complete.push(fn);
    return () => this._off('complete', fn);
  }

  /**
   * Register an error callback
   * @param {(data: {type, stage?, error?, ts}) => void} fn
   * @returns {() => void} unsubscribe
   */
  onError(fn) {
    this._handlers.error.push(fn);
    return () => this._off('error', fn);
  }

  /**
   * Register a connection status callback
   * @param {(connected: boolean) => void} fn
   * @returns {() => void} unsubscribe
   */
  onConnectionChange(fn) {
    this._handlers.connected.push(fn);
    return () => this._off('connected', fn);
  }

  /** Whether WebSocket is currently connected */
  get connected() {
    return this._connected;
  }

  /**
   * Dispatch a progress event locally (for pipeline-driven notifications without WebSocket).
   * Called by ProductionPipeline.notify() to bridge local callbacks to monitor subscribers.
   */
  dispatchLocal(data) {
    this._dispatch(data);
  }

  // --- Internal ---

  _connect() {
    if (!this._backendUrl) return;
    this._clearReconnect();

    const base = this._backendUrl.replace(/^http/, 'ws').replace(/\/+$/, '');
    const params = new URLSearchParams();
    if (this._projectId) params.set('project', this._projectId);
    const url = `${base}/ws?${params.toString()}`;

    try {
      this._ws = new WebSocket(url);
    } catch (e) {
      this._scheduleReconnect();
      return;
    }

    this._ws.onopen = () => {
      this._connected = true;
      this._reconnectDelay = RECONNECT_BASE_MS;
      for (const fn of this._handlers.connected) {
        try { fn(true); } catch (_) {}
      }
    };

    this._ws.onmessage = (event) => {
      let data;
      try { data = JSON.parse(event.data); } catch (_) { return; }
      this._dispatch(data);
    };

    this._ws.onclose = () => {
      this._connected = false;
      for (const fn of this._handlers.connected) {
        try { fn(false); } catch (_) {}
      }
      if (!this._intentionalClose) this._scheduleReconnect();
    };

    this._ws.onerror = () => {
      // onclose will fire after this; let onclose handle reconnection
    };
  }

  _dispatch(data) {
    const type = data?.type || '';
    const handlers = this._handlers;

    switch (type) {
      case 'pipeline_progress':
      case 'task_progress':
        for (const fn of handlers.progress) {
          try { fn(data); } catch (_) {}
        }
        break;
      case 'pipeline_complete':
        for (const fn of handlers.complete) {
          try { fn(data); } catch (_) {}
        }
        break;
      case 'pipeline_error':
        for (const fn of handlers.error) {
          try { fn(data); } catch (_) {}
        }
        break;
      default:
        // connected / unknown — quietly ignore
        break;
    }
  }

  _closeWS() {
    if (this._ws) {
      try { this._ws.close(); } catch (_) {}
      this._ws = null;
    }
    this._connected = false;
  }

  _scheduleReconnect() {
    this._clearReconnect();
    if (this._intentionalClose) return;
    this._reconnectTimer = setTimeout(() => {
      this._reconnectDelay = Math.min(this._reconnectDelay * 2, RECONNECT_MAX_MS);
      this._connect();
    }, this._reconnectDelay);
  }

  _clearReconnect() {
    if (this._reconnectTimer) {
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = null;
    }
  }

  _off(type, fn) {
    const arr = this._handlers[type];
    if (arr) {
      const idx = arr.indexOf(fn);
      if (idx !== -1) arr.splice(idx, 1);
    }
  }
}

/** Singleton instance */
let _instance = null;

export function getProgressMonitor() {
  if (!_instance) _instance = new ProgressMonitor();
  return _instance;
}

export function resetProgressMonitor() {
  if (_instance) {
    _instance.disconnect();
    _instance = null;
  }
}
