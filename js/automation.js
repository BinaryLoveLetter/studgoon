import { getData, getCurrentProject, updateAsset, addAsset } from './state.js';
import { submitAndPoll, isMockMode } from './api.js';
import { saveData } from './data.js';
import { injectCharacterAppearance } from './llm.js';

const TASK_QUEUE_KEY = 'studgoon_task_queue';
const MAX_RETRIES = 3;
const CONCURRENT_LIMIT = 2;

const PRIORITY = { CRITICAL: 0, HIGH: 1, NORMAL: 2, LOW: 3 };

class TaskQueue {
  constructor() {
    this.tasks = [];
    this._seenKeys = new Set();
    this.running = 0;
    this.listeners = new Set();
    this._load();
    this._recoverInterruptedTasks();
    this._rebuildSeenKeys();
    this._tryRunNext();
  }

  _taskKey(task) {
    return task.assetId
      ? `${task.type}:${task.projId}:${task.assetId}`
      : `${task.type}:${task.prompt?.slice(0, 64)}`;
  }

  _rebuildSeenKeys() {
    this._seenKeys.clear();
    for (const task of this.tasks) {
      this._seenKeys.add(this._taskKey(task));
    }
  }

  _isDuplicate(task) {
    return this._seenKeys.has(this._taskKey(task));
  }

  _load() {
    try {
      const raw = localStorage.getItem(TASK_QUEUE_KEY);
      if (raw) this.tasks = JSON.parse(raw);
    } catch (e) { this.tasks = []; }
  }

  _save() {
    localStorage.setItem(TASK_QUEUE_KEY, JSON.stringify(this.tasks));
    this._notify();
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _notify() {
    const status = this.getStatus();
    this.listeners.forEach(fn => { try { fn(status); } catch (e) {} });
  }

  _recoverInterruptedTasks() {
    let changed = false;
    for (const task of this.tasks) {
      if (task.status === 'running') {
        task.status = 'pending';
        task.progress = 0;
        task.error = '任务在页面刷新后已恢复';
        changed = true;
      }
    }
    if (changed) this._save();
  }

  add(task) {
    const newTask = {
      id: task.id || `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      type: task.type || 'generate-image',
      assetId: task.assetId,
      charId: task.charId,
      projId: task.projId,
      prompt: task.prompt || '',
      neg: task.neg || '',
      model: task.model || '',
      size: task.size || '1024x1024',
      referenceImageUrl: task.referenceImageUrl || '',
      loraId: task.loraId || '',
      seedLock: !!task.seedLock,
      priority: task.priority ?? PRIORITY.NORMAL,
      status: 'pending',
      progress: 0,
      retryCount: 0,
      error: '',
      createdAt: Date.now(),
      startedAt: null,
      completedAt: null,
      resultUrl: '',
    };

    if (this._isDuplicate(newTask)) return;
    this._seenKeys.add(this._taskKey(newTask));
    this.tasks.push(newTask);
    this._sortPending();
    this._save();
    this._tryRunNext();
  }

  addBatch(tasks) {
    for (const task of tasks) {
      const newTask = {
        id: task.id || `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        type: task.type || 'generate-image',
        assetId: task.assetId,
        charId: task.charId,
        projId: task.projId,
        prompt: task.prompt || '',
        neg: task.neg || '',
        model: task.model || '',
        size: task.size || '1024x1024',
        referenceImageUrl: task.referenceImageUrl || '',
        loraId: task.loraId || '',
        seedLock: !!task.seedLock,
        priority: task.priority ?? PRIORITY.NORMAL,
        status: 'pending',
        progress: 0,
        retryCount: 0,
        error: '',
        createdAt: Date.now(),
        startedAt: null,
        completedAt: null,
        resultUrl: '',
      };

      if (this._isDuplicate(newTask)) continue;
      this._seenKeys.add(this._taskKey(newTask));
      this.tasks.push(newTask);
    }
    this._sortPending();
    this._save();
    this._tryRunNext();
  }

  _sortPending() {
    const pending = this.tasks.filter(t => t.status === 'pending');
    const others = this.tasks.filter(t => t.status !== 'pending');
    pending.sort((a, b) => (a.priority ?? PRIORITY.NORMAL) - (b.priority ?? PRIORITY.NORMAL));
    this.tasks = [...others.filter(t => t.status === 'running'), ...pending, ...others.filter(t => t.status !== 'running' && t.status !== 'pending')];
  }

  retry(taskId) {
    const task = this.tasks.find(t => t.id === taskId);
    if (!task) return;
    if (task.retryCount >= MAX_RETRIES) return;
    task.status = 'pending';
    task.progress = 0;
    task.error = '';
    task.retryCount++;
    this._sortPending();
    this._save();
    this._tryRunNext();
  }

  retryAllFailed() {
    let count = 0;
    for (const task of this.tasks) {
      if (task.status === 'failed' && task.retryCount < MAX_RETRIES) {
        task.status = 'pending';
        task.progress = 0;
        task.error = '';
        task.retryCount++;
        count++;
      }
    }
    this._sortPending();
    this._save();
    if (count > 0) this._tryRunNext();
    return count;
  }

  remove(taskId) {
    const idx = this.tasks.findIndex(t => t.id === taskId);
    if (idx !== -1) {
      const removed = this.tasks[idx];
      this._seenKeys.delete(this._taskKey(removed));
      this.tasks.splice(idx, 1);
      this._save();
    }
  }

  clearCompleted() {
    const toRemove = this.tasks.filter(t => t.status === 'completed');
    for (const t of toRemove) this._seenKeys.delete(this._taskKey(t));
    this.tasks = this.tasks.filter(t => t.status !== 'completed');
    this._save();
  }

  getStatus() {
    const total = this.tasks.length;
    const pending = this.tasks.filter(t => t.status === 'pending').length;
    const running = this.tasks.filter(t => t.status === 'running').length;
    const completed = this.tasks.filter(t => t.status === 'completed').length;
    const failed = this.tasks.filter(t => t.status === 'failed').length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, pending, running, completed, failed, progress };
  }

  async _tryRunNext() {
    if (this.running >= CONCURRENT_LIMIT) return;
    const next = this.tasks.find(t => t.status === 'pending');
    if (!next) return;

    this.running++;
    next.status = 'running';
    next.startedAt = Date.now();
    this._save();

    try {
      const mock = isMockMode();
      if (mock) {
        await this._runMockTask(next);
      } else {
        await this._runLiveTask(next);
      }
      next.status = 'completed';
      next.progress = 100;
      next.completedAt = Date.now();
      this._save();

      if (next.assetId && next.charId) {
        updateAsset(next.charId, next.assetId, {
          status: 'completed',
          imageUrl: next.resultUrl,
          taskId: next.id,
        });
      }
    } catch (err) {
      next.status = 'failed';
      next.error = err.message || 'Unknown error';
      next.completedAt = Date.now();
      this._save();

      if (next.assetId && next.charId) {
        updateAsset(next.charId, next.assetId, {
          status: 'failed',
          taskId: next.id,
        });
      }
    } finally {
      this.running--;
      this._tryRunNext();
    }
  }

  async _runMockTask(task) {
    const steps = 10;
    for (let i = 1; i <= steps; i++) {
      await new Promise(r => setTimeout(r, 300));
      task.progress = Math.round((i / steps) * 100);
      this._save();
    }
    const colors = ['e74c3c', '3498db', '2ecc71', 'f39c12', '9b59b6', '1abc9c', 'e67e22'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    task.resultUrl = `https://placehold.co/${task.size.replace('x', '/')}/${color}/ffffff?text=${encodeURIComponent(task.type === 'generate-video' ? 'Video' : 'Image')}`;
  }

  async _runLiveTask(task) {
    const proj = getCurrentProject();
    const characters = proj?.characters || [];
    const enhancedPrompt = injectCharacterAppearance(task.prompt, characters);

    let refImageUrl = task.referenceImageUrl || '';
    if (!refImageUrl) {
      const lockedChar = characters.find(c =>
        c.visualLocked && c.referenceImages && c.referenceImages.length > 0
      );
      if (lockedChar) {
        refImageUrl = lockedChar.referenceImages[0].url;
      }
    }

    const options = {
      neg: task.neg,
      width: task.size.split('x')[0] || '1024',
      height: task.size.split('x')[1] || '1024',
      model: task.model || undefined,
      referenceImageUrl: refImageUrl,
      loraId: task.loraId || '',
      seedLock: !!task.seedLock,
    };

    const result = await submitAndPoll(enhancedPrompt, options, (status, attempt) => {
      task.progress = Math.min(10 + attempt * 5, 95);
      this._save();
    });

    if (result.outputs && result.outputs.length > 0) {
      task.resultUrl = result.outputs[0].url || result.outputs[0];
    } else if (result.images && result.images.length > 0) {
      task.resultUrl = result.images[0].url || result.images[0];
    } else if (result.imageUrl) {
      task.resultUrl = result.imageUrl;
    }

    if (!task.resultUrl) {
      throw new Error('生成完成但未返回可用结果');
    }
  }
}

let _queue = null;

export { PRIORITY };

export function getTaskQueue() {
  if (!_queue) _queue = new TaskQueue();
  return _queue;
}

export function batchGenerateFromProject() {
  const proj = getCurrentProject();
  if (!proj) return 0;

  const queue = getTaskQueue();
  const tasks = [];

  for (const char of proj.characters) {
    for (const asset of char.assets) {
      if (asset.status === 'pending' && asset.prompt) {
        tasks.push({
          type: asset.type === 'video' ? 'generate-video' : 'generate-image',
          assetId: asset.id,
          charId: char.id,
          projId: proj.id,
          prompt: asset.prompt,
          neg: asset.neg || '',
          model: asset.model || '',
          size: asset.size || '1024x1024',
          referenceImageUrl: asset.referenceImageUrl || '',
          loraId: asset.loraId || '',
          seedLock: !!asset.seedLock,
        });
      }
    }
  }

  if (tasks.length > 0) queue.addBatch(tasks);
  return tasks.length;
}

export function batchGenerateFromStoryboard() {
  const proj = getCurrentProject();
  if (!proj) return 0;

  const queue = getTaskQueue();
  const tasks = [];
  let linkedCount = 0;

  for (const sb of proj.storyboards) {
    for (const panel of sb.panels) {
      if (panel.prompt && !panel.assetIds?.length) {
        const targetCharId = panel.characterIds?.[0] || proj.characters[0]?.id;
        if (targetCharId) {
          const targetChar = proj.characters.find(c => c.id === targetCharId);
          if (!targetChar) continue;
          const asset = addAsset(targetChar.id, {
            type: 'image',
            title: `分镜#${panel.order}`,
            prompt: panel.prompt,
            neg: panel.neg || '',
            model: panel.model || '',
            size: panel.size || '1024x576',
            status: 'pending',
            referenceImageUrl: targetChar.assets?.[0]?.imageUrl || '',
            loraId: targetChar.assets?.[0]?.loraId || '',
            seedLock: true,
          });
          if (!asset) continue;
          if (!Array.isArray(panel.assetIds)) panel.assetIds = [];
          panel.assetIds.push(asset.id);
          linkedCount++;
          tasks.push({
            type: 'generate-image',
            assetId: asset.id,
            charId: targetChar.id,
            projId: proj.id,
            prompt: panel.prompt,
            neg: panel.neg || '',
            model: panel.model || '',
            size: panel.size || '1024x576',
            referenceImageUrl: targetChar.assets?.[0]?.imageUrl || '',
            loraId: targetChar.assets?.[0]?.loraId || '',
            seedLock: true,
          });
        }
      }
    }
  }

  if (linkedCount > 0) {
    saveData(getData());
  }
  if (tasks.length > 0) queue.addBatch(tasks);
  return tasks.length;
}
