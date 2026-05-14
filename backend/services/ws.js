// WebSocket service for real-time progress push (Phase 8)
// Manages client connections keyed by projectId + userId

import { WebSocketServer } from 'ws';
import { verifyToken } from './auth.js';

/** @type {Map<string, Set<import('ws').WebSocket>>} */
const rooms = new Map();

/**
 * Attach WebSocket server to an HTTP server
 * @param {import('http').Server} server
 * @param {{ verifyClient?: (info: any) => boolean }} [opts]
 */
function createWSServer(server, opts = {}) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url, 'http://localhost');
    const projectId = url.searchParams.get('project') || '*';
    const token = url.searchParams.get('token') || '';

    // Phase 14: Verify JWT token on WebSocket connection
    let userId = null;
    if (token) {
      try {
        const payload = verifyToken(token);
        userId = payload.sub || null;
      } catch (_) {
        // Invalid token — reject connection in production
        if (process.env.NODE_ENV === 'production') {
          ws.close(4001, 'authentication failed');
          return;
        }
      }
    } else if (process.env.NODE_ENV === 'production') {
      ws.close(4001, 'authentication required');
      return;
    }

    // Store connection in room
    if (!rooms.has(projectId)) rooms.set(projectId, new Set());
    rooms.get(projectId).add(ws);

    ws._wsProjectId = projectId;
    ws._wsUserId = userId;
    ws._wsConnectedAt = Date.now();

    // Send welcome message
    safeSend(ws, {
      type: 'connected',
      projectId,
      userId,
      ts: Date.now(),
    });

    ws.on('close', () => {
      const room = rooms.get(projectId);
      if (room) {
        room.delete(ws);
        if (room.size === 0) rooms.delete(projectId);
      }
    });

    ws.on('error', () => {
      const room = rooms.get(projectId);
      if (room) {
        room.delete(ws);
        if (room.size === 0) rooms.delete(projectId);
      }
    });
  });

  return wss;
}

/**
 * Send a message to one WebSocket, catching errors silently
 */
function safeSend(ws, data) {
  try {
    if (ws.readyState === 1) { // WebSocket.OPEN
      ws.send(JSON.stringify(data));
    }
  } catch (_) { /* connection already closing */ }
}

/**
 * Broadcast a progress message to all clients in a project room
 * @param {string} projectId
 * @param {object} payload
 */
function broadcast(projectId, payload) {
  // Send to project-specific room
  const room = rooms.get(projectId);
  if (room) {
    for (const ws of room) safeSend(ws, payload);
  }
  // Also send to wildcard room
  const wildcard = rooms.get('*');
  if (wildcard) {
    for (const ws of wildcard) safeSend(ws, payload);
  }
}

/**
 * Notify pipeline progress
 */
function notifyPipelineProgress(projectId, { pipelineId, stage, status, percent, message }) {
  broadcast(projectId, {
    type: 'pipeline_progress',
    pipelineId,
    stage,
    status,
    percent,
    message,
    ts: Date.now(),
  });
}

/**
 * Notify pipeline completion
 */
function notifyPipelineComplete(projectId, { pipelineId, results }) {
  broadcast(projectId, {
    type: 'pipeline_complete',
    pipelineId,
    results,
    ts: Date.now(),
  });
}

/**
 * Notify pipeline error
 */
function notifyPipelineError(projectId, { pipelineId, stage, error }) {
  broadcast(projectId, {
    type: 'pipeline_error',
    pipelineId,
    stage,
    error: typeof error === 'string' ? error : error?.message || 'unknown',
    ts: Date.now(),
  });
}

/**
 * Notify task queue progress
 */
function notifyTaskProgress(projectId, { queueId, completed, total, currentTask }) {
  broadcast(projectId, {
    type: 'task_progress',
    queueId,
    completed,
    total,
    currentTask,
    ts: Date.now(),
  });
}

/**
 * Get stats about active connections
 */
function getStats() {
  let total = 0;
  const byProject = {};
  for (const [pid, room] of rooms) {
    byProject[pid] = room.size;
    total += room.size;
  }
  return { total, rooms: byProject };
}

export { createWSServer, notifyPipelineProgress, notifyPipelineComplete, notifyPipelineError, notifyTaskProgress, getStats };
