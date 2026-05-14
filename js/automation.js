import { getData, getCurrentProject, updateAsset, addAsset, getState, lockCharacterSeed, unlockCharacterSeed } from './state.js';
import { generateAppearancePrompt } from './utils/characterTemplate.js';
import { submitAndPoll, isMockMode, getApiStatus } from './api.js';
import { saveData } from './data.js';
import { injectCharacterAppearance } from './llm.js';
import { composeVideo, exportProjectAsVideoViaBackend, getComposeState } from './compose.js';
import { evaluateProductionQuality } from './pipeline/ProductionQualityGate.js';
import { evaluateProductionDelivery } from './pipeline/ProductionDeliveryCheck.js';
import { ensureProductionComicDelivery } from './pipeline/ProductionComicDelivery.js';
import { evaluateProductionReadiness } from './pipeline/ProductionReadinessReport.js';
import {
  PRE_PRODUCTION_FIX_STAGES,
  getProductionQualityLoopStatus,
  runProductionQualityLoop,
} from './pipeline/QualityAutoFix.js';
import { ensureProductShowcase } from './product/ProductImageWorkflow.js';
import {
  buildTaskQueueStorageMeta,
  loadLegacyTaskQueue,
  loadPersistedTaskQueue,
  savePersistedTaskQueue,
  saveTaskQueueMeta,
} from './store/taskQueueStore.js';
import { EventEmitter } from './utils/eventEmitter.js';
import { createTask } from './utils/taskFactory.js';
import { recordTemplateRun } from './product/ProductTemplateSuccessRate.js';
import { recordApiCall } from './product/ProductUsageTracker.js';
import { archiveRemoteStorageObject, hasBackendAuthToken, hasBackendProxy } from './backendClient.js';
import { getProductOutputFileName } from './product/ProductQuality.js';

const MAX_RETRIES = 3;
const CONCURRENT_LIMIT = 3;
const AUTO_RETRY_DELAY = 2000;

const PRIORITY = { CRITICAL: 0, HIGH: 1, NORMAL: 2, LOW: 3 };

function shouldArchiveProductResult(url = '') {
  const value = String(url || '').trim();
  if (!value) return false;
  if (/^https?:\/\/placehold\.co\//i.test(value)) return false;
  if (/^data:image\/svg\+xml/i.test(value)) return false;
  return /^https?:\/\//i.test(value) || /^data:image\/(?:png|jpe?g|webp|gif);/i.test(value);
}

function resolveDeliveryMode(options = {}) {
  if (options.deliveryMode === 'video') return 'video';
  if (options.deliveryMode === 'comic') return 'comic';
  return options.autoCompose === true ? 'video' : 'comic';
}

class TaskQueue {
  constructor() {
    this.tasks = [];
    this._seenKeys = new Set();
    this.running = 0;
    this.events = new EventEmitter();
    this.storageBackend = 'initializing';
    this.storageReady = false;
    this.storageMeta = buildTaskQueueStorageMeta([], this.storageBackend);
    this._mutationVersion = 0;
    this._savePromise = Promise.resolve();
    this._load();
    this._recoverInterruptedTasks();
    this._rebuildSeenKeys();
    this._hydrateFromIndexedDB();
  }

  _taskKey(task) {
    if (task.productShotId) return `${task.type}:${task.projId}:product:${task.productShotId}`;
    return task.assetId
      ? `${task.type}:${task.projId}:${task.assetId}`
      : `${task.type}:${task.prompt?.slice(0, 64)}`;
  }

  _createTask(task) {
    return createTask(task);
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
    this.tasks = loadLegacyTaskQueue();
    this.storageBackend = this.tasks.length ? 'localStorage' : 'initializing';
    this.storageMeta = buildTaskQueueStorageMeta(this.tasks, this.storageBackend);
  }

  _save() {
    this._mutationVersion++;
    const snapshot = this.tasks.map(task => ({ ...task }));
    this.storageMeta = saveTaskQueueMeta(snapshot, this.storageBackend);
    this._savePromise = this._savePromise
      .catch(() => undefined)
      .then(() => savePersistedTaskQueue(snapshot))
      .then(result => {
        this.storageBackend = result.storageBackend || this.storageBackend;
        this.storageMeta = result.meta || buildTaskQueueStorageMeta(snapshot, this.storageBackend);
        this._notify();
        return result;
      })
      .catch(err => {
        this.storageBackend = 'localStorage-fallback';
        this.storageMeta = buildTaskQueueStorageMeta(snapshot, this.storageBackend);
        this._notify();
        return { storageBackend: this.storageBackend, error: err?.message || String(err) };
      });
    this._notify();
  }

  async whenStorageReady() {
    await this._hydratePromise;
    await this._savePromise.catch(() => undefined);
    return {
      storageBackend: this.storageBackend,
      tasks: this.tasks,
    };
  }

  async _hydrateFromIndexedDB() {
    const startVersion = this._mutationVersion;
    this._hydratePromise = loadPersistedTaskQueue()
      .then(({ tasks, storageBackend }) => {
        if (Array.isArray(tasks) && tasks.length > 0) {
          this.tasks = this._mutationVersion === startVersion
            ? tasks
            : this._mergeTaskSnapshots(tasks, this.tasks);
          this._recoverInterruptedTasks();
          this._rebuildSeenKeys();
        }
        this.storageBackend = storageBackend || 'indexeddb';
        this.storageReady = true;
        this.storageMeta = saveTaskQueueMeta(this.tasks, this.storageBackend);
        this._notify();
        if (storageBackend === 'localStorage') {
          this._save();
        }
        this._tryRunNext();
      })
      .catch(() => {
        this.storageBackend = 'localStorage-fallback';
        this.storageReady = true;
        this.storageMeta = buildTaskQueueStorageMeta(this.tasks, this.storageBackend);
        this._notify();
      });
    return this._hydratePromise;
  }

  _mergeTaskSnapshots(persistedTasks, liveTasks) {
    const merged = new Map();
    for (const task of persistedTasks || []) {
      if (task?.id) merged.set(task.id, task);
    }
    for (const task of liveTasks || []) {
      if (task?.id) merged.set(task.id, { ...(merged.get(task.id) || {}), ...task });
    }
    return [...merged.values()].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  }

  onChange(fn) {
    this.events.on('change', fn);
    return () => this.events.off('change', fn);
  }

  _notify() {
    const status = this.getStatus();
    this.events.emit('change', status);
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
    const newTask = this._createTask(task);

    if (this._isDuplicate(newTask)) return;
    this._seenKeys.add(this._taskKey(newTask));
    this.tasks.push(newTask);
    this._sortPending();
    this._save();
    this._tryRunNext();
  }

  addBatch(tasks) {
    for (const task of tasks) {
      const newTask = this._createTask(task);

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
    const storageMeta = this.storageMeta || buildTaskQueueStorageMeta(this.tasks, this.storageBackend);
    const total = this.tasks.length;
    const pending = this.tasks.filter(t => t.status === 'pending').length;
    const running = this.tasks.filter(t => t.status === 'running').length;
    const completed = this.tasks.filter(t => t.status === 'completed').length;
    const failed = this.tasks.filter(t => t.status === 'failed').length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

    const currentTask = this.tasks.find(t => t.status === 'running');
    const currentTaskInfo = currentTask ? {
      id: currentTask.id,
      type: currentTask.type,
      progress: currentTask.progress || 0,
      retryCount: currentTask.retryCount || 0,
      assetId: currentTask.assetId || '',
      charId: currentTask.charId || '',
      projId: currentTask.projId || '',
    } : null;

    const recentTasks = [...this.tasks]
      .sort((a, b) => (b.startedAt || b.createdAt || 0) - (a.startedAt || a.createdAt || 0))
      .slice(0, 8)
      .map(task => ({
        id: task.id,
        type: task.type,
        status: task.status,
        progress: task.progress,
        retryCount: task.retryCount,
        assetId: task.assetId || '',
        charId: task.charId || '',
        error: task.error || '',
        createdAt: task.createdAt,
        startedAt: task.startedAt,
        completedAt: task.completedAt,
      }));
    return {
      total,
      pending,
      running,
      completed,
      failed,
      progress,
      currentTask: currentTaskInfo,
      recentTasks,
      storageBackend: this.storageBackend,
      storageReady: this.storageReady,
      storageApproxBytes: storageMeta.approxBytes || 0,
      storageApproxKb: storageMeta.approxKb || 0,
      storageLargeQueue: !!storageMeta.largeQueue,
      storageFallbackRisk: !!storageMeta.fallbackRisk,
      storageMeta,
      isRunning: pending > 0 || running > 0,
      isComplete: pending === 0 && running === 0,
      hasFailed: failed > 0,
    };
  }

  async _tryRunNext() {
    if (this.running >= CONCURRENT_LIMIT) return;
    const next = this.tasks.find(t => t.status === 'pending');
    if (!next) return;

    this.running++;
    next.status = 'running';
    next.startedAt = Date.now();
    this._save();
    if (next.productShotId) {
      updateProductShotFromTask(next, {
        status: 'running',
        taskId: next.id,
      });
    }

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
      } else if (next.productShotId) {
        const archive = await archiveProductTaskResult(next);
        updateProductShotFromTask(next, {
          status: 'completed',
          imageUrl: next.resultUrl,
          ...(archive ? {
            archivedImageUrl: archive.url,
            archivedStorageKey: archive.storedKey || '',
            imageArchiveStatus: archive.status,
            imageArchiveError: archive.error || '',
            imageArchivedAt: archive.archivedAt || Date.now(),
          } : {}),
          taskId: next.id,
        });
      }
    } catch (err) {
      next.error = err.message || 'Unknown error';
      next.completedAt = Date.now();

      if (next.retryCount < MAX_RETRIES) {
        next.status = 'pending';
        next.progress = 0;
        next.retryCount++;
        this._save();
        const delay = Math.min(AUTO_RETRY_DELAY * Math.pow(2, next.retryCount - 1), 60000);
        setTimeout(() => this._tryRunNext(), delay);
      } else {
        next.status = 'failed';
        this._save();
        if (next.assetId && next.charId) {
          updateAsset(next.charId, next.assetId, {
            status: 'failed',
            taskId: next.id,
          });
        } else if (next.productShotId) {
          updateProductShotFromTask(next, {
            status: 'failed',
            taskId: next.id,
            error: next.error,
          });
        }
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
    const isProductTask = task.source === 'product-showcase' || !!task.productShotId;
    const enhancedPrompt = isProductTask ? task.prompt : injectCharacterAppearance(task.prompt, characters);

    let refImageUrl = task.referenceImageUrl || '';
    if (!refImageUrl && task.referenceImages?.length > 0) {
      refImageUrl = task.referenceImages[0];
    }
    if (!refImageUrl && !isProductTask) {
      const lockedChar = characters.find(c =>
        c.visualLocked && c.referenceImages && c.referenceImages.length > 0
      );
      if (lockedChar) {
        refImageUrl = lockedChar.referenceImages[0];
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

    if (task.lockedSeed) {
      options.seed = task.lockedSeed;
    }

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

    if (result.seed && task.charId && task.seedLock) {
      const char = characters.find(c => c.id === task.charId);
      if (char && !char.lockedSeed) {
        lockCharacterSeed(task.charId, String(result.seed));
      }
    }
  }
}

let _queue = null;

export { PRIORITY };

export function getTaskQueue() {
  if (!_queue) _queue = new TaskQueue();
  return _queue;
}

function updateProductShotFromTask(task, updates) {
  const data = getData();
  const project = data.projects.find(item => item.id === task.projId) || getCurrentProject();
  if (!project) return null;
  const showcase = ensureProductShowcase(project);
  const shot = showcase.shots.find(item => item.id === task.productShotId);
  if (!shot) return null;
  Object.assign(shot, {
    ...updates,
    updatedAt: Date.now(),
  });
  showcase.updatedAt = Date.now();

  if (updates.status === 'completed' || updates.status === 'failed') {
    const templateId = shot.promptTemplateId || '';
    if (templateId) {
      recordTemplateRun(project, templateId, shot.id, updates.status);
    }
    if (updates.status === 'completed') {
      const model = project.productShowcase?.imageModelCustom || project.productShowcase?.imageModel || 'gpt-image-2';
      recordApiCall(project, model, task.compositeCount || 1);
    }
  }

  saveData(data);
  return shot;
}

async function archiveProductTaskResult(task) {
  if (!task?.productShotId || !shouldArchiveProductResult(task.resultUrl)) return null;
  if (!hasBackendProxy() || !hasBackendAuthToken()) {
    return {
      status: 'skipped',
      error: 'backend_not_configured',
      url: '',
      archivedAt: Date.now(),
    };
  }

  const data = getData();
  const project = data.projects.find(item => item.id === task.projId) || getCurrentProject();
  const showcase = project ? ensureProductShowcase(project) : {};
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  const shot = shots.find(item => item.id === task.productShotId) || {};
  const index = Math.max(0, shots.findIndex(item => item.id === task.productShotId));
  const fileName = getProductOutputFileName(showcase, shot, index >= 0 ? index : 0);

  try {
    const archived = await archiveRemoteStorageObject({
      sourceUrl: task.resultUrl,
      fileName,
    });
    return {
      status: 'archived',
      url: archived.url,
      storedKey: archived.storedKey || '',
      size: archived.size || 0,
      contentType: archived.contentType || '',
      sourceKind: archived.sourceKind || '',
      archivedAt: archived.archivedAt || new Date().toISOString(),
    };
  } catch (err) {
    return {
      status: 'failed',
      error: err.message || 'archive_failed',
      url: '',
      archivedAt: Date.now(),
    };
  }
}

export async function waitForTaskQueueIdle(options = {}) {
  const queue = getTaskQueue();
  const timeoutMs = options.timeoutMs ?? 60 * 60 * 1000;
  const pollMs = options.pollMs ?? 1000;

  const isIdle = status => status.pending === 0 && status.running === 0;

  return new Promise((resolve, reject) => {
    let done = false;
    let intervalId = null;
    let timeoutId = null;
    let offChange = null;

    const cleanup = () => {
      if (intervalId) clearInterval(intervalId);
      if (timeoutId) clearTimeout(timeoutId);
      if (offChange) offChange();
    };

    const finish = status => {
      if (done) return;
      done = true;
      cleanup();
      resolve(status);
    };

    const fail = err => {
      if (done) return;
      done = true;
      cleanup();
      reject(err);
    };

    const check = () => {
      const status = queue.getStatus();
      if (isIdle(status)) finish(status);
      else options.onProgress?.(status);
    };

    offChange = queue.onChange(status => {
      if (isIdle(status)) finish(status);
      else options.onProgress?.(status);
    });

    intervalId = setInterval(check, Math.max(250, pollMs));
    timeoutId = setTimeout(() => fail(new Error(`等待任务队列完成超时（${Math.round(timeoutMs / 1000)} 秒）`)), timeoutMs);

    check();
  });
}

export function batchGenerateFromProject() {
  const proj = getCurrentProject();
  if (!proj) return 0;

  const queue = getTaskQueue();
  const tasks = [];

  for (const char of proj.characters) {
    for (const asset of char.assets) {
      if (asset.status === 'pending' && asset.prompt) {
        const enhancedPrompt = enhancePromptWithBible(asset.prompt, char);
        const refImages = collectReferenceImages(char);
        tasks.push({
          type: asset.type === 'video' ? 'generate-video' : 'generate-image',
          assetId: asset.id,
          charId: char.id,
          projId: proj.id,
          prompt: enhancedPrompt,
          neg: asset.neg || '',
          model: asset.model || '',
          size: asset.size || '1024x1024',
          referenceImageUrl: refImages[0] || asset.referenceImageUrl || '',
          referenceImages: refImages,
          loraId: asset.loraId || '',
          seedLock: !!asset.seedLock || !!char.lockedSeed,
          lockedSeed: char.lockedSeed || null,
        });
      }
    }
  }

  if (tasks.length > 0) queue.addBatch(tasks);
  return tasks.length;
}

function shouldQueueStoryboardPanel(sb, panel, options = {}) {
  if (options.sourceImportId && sb.sourceImportId !== options.sourceImportId && panel.sourceImportId !== options.sourceImportId) return false;
  if (options.storyboardId && sb.id !== options.storyboardId) return false;
  if (options.panelIds?.length && !options.panelIds.includes(panel.id)) return false;
  return true;
}

export function batchGenerateFromStoryboard(options = {}) {
  const proj = getCurrentProject();
  if (!proj) return 0;

  const queue = getTaskQueue();
  const tasks = [];
  let linkedCount = 0;

  for (const sb of proj.storyboards) {
    for (const panel of sb.panels) {
      if (!shouldQueueStoryboardPanel(sb, panel, options)) continue;
      if (panel.prompt && !hasStoryboardRenderAsset(panel, proj)) {
        const charIds = panel.characterIds?.length ? panel.characterIds : (proj.characters[0] ? [proj.characters[0].id] : []);
        const targetCharId = charIds[0];
        if (!targetCharId) continue;
        const targetChar = proj.characters.find(c => c.id === targetCharId);
        if (!targetChar) continue;

        if (!targetChar.lockedSeed && !targetChar.visualLocked) {
          const seedStr = [
            targetChar.name || '',
            targetChar.bible?.appearance || '',
            targetChar.bible?.styleHint || '',
            ...(targetChar.consistencyAnchors || []).map(a => a.description || ''),
          ].filter(Boolean).join('|');
          const seed = simpleHash(seedStr || targetCharId);
          lockCharacterSeed(targetCharId, seed);
        }

        const { promptSuffix, referenceImages: charRefImages } = buildMultiRefInjection(charIds, proj);
        const enhancedPrompt = promptSuffix ? `${panel.prompt}, ${promptSuffix}` : panel.prompt;
        const refImages = collectReferenceImages(targetChar);
        const allRefs = [...new Set([...charRefImages, ...refImages])];

        const asset = addAsset(targetChar.id, {
          type: 'image',
          title: `分镜#${panel.order}`,
          prompt: enhancedPrompt,
          neg: panel.neg || '',
          model: panel.model || '',
          size: panel.size || '1024x576',
          status: 'pending',
          referenceImageUrl: allRefs[0] || '',
          loraId: targetChar.assets?.[0]?.loraId || '',
          seedLock: true,
          source: 'storyboard',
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
          prompt: enhancedPrompt,
          neg: panel.neg || '',
          model: panel.model || '',
          size: panel.size || '1024x576',
          referenceImageUrl: allRefs[0] || '',
          referenceImages: allRefs,
          loraId: targetChar.assets?.[0]?.loraId || '',
          seedLock: true,
          lockedSeed: targetChar.lockedSeed || null,
        });
      }
    }
  }

  if (linkedCount > 0) {
    saveData(getData());
  }
  if (tasks.length > 0) queue.addBatch(tasks);
  return tasks.length;
}

function enhancePromptWithBible(prompt, char) {
  const parts = [prompt];

  // Phase 9: Prefer structured characterTemplate over raw bible fields
  const template = char.characterTemplate;
  if (template) {
    try {
      const appearancePrompt = generateAppearancePrompt(template);
      if (appearancePrompt && !prompt.includes(appearancePrompt.substring(0, 30))) {
        parts.push(appearancePrompt);
      }
      // Also inject consistency anchors from template
      const anchors = template.visual_identity?.consistency_anchors || [];
      for (const anchor of anchors.slice(0, 2)) {
        if (anchor && !prompt.includes(anchor.substring(0, 20))) {
          parts.push(anchor);
        }
      }
      return parts.join(', ');
    } catch (_) { /* fall through to bible-based logic */ }
  }

  // Fallback: existing bible-based enhancement
  const bible = char.bible || {};
  if (bible.consistencyAnchor && !prompt.includes(bible.consistencyAnchor)) {
    parts.push(bible.consistencyAnchor);
  }
  if (char.consistencyAnchors?.length > 0) {
    const anchorDescs = char.consistencyAnchors.slice(0, 3).map(a => a.description).filter(Boolean);
    for (const desc of anchorDescs) {
      if (!prompt.includes(desc)) parts.push(desc);
    }
  }
  if (bible.appearance && !prompt.includes(bible.appearance)) {
    parts.push(`character appearance: ${bible.appearance}`);
  }
  return parts.join(', ');
}

function simpleHash(str) {
  let h1 = 5381;
  let h2 = 52711;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = (((h1 << 5) + h1) + c) | 0;
    h2 = (((h2 << 6) + h2) + c) | 0;
  }
  return Math.abs(h1 ^ h2);
}

function collectReferenceImages(char) {
  const refs = [...(char.referenceImages || [])];
  for (const asset of char.assets || []) {
    if (asset.imageUrl && asset.status === 'done' && !refs.includes(asset.imageUrl)) {
      refs.push(asset.imageUrl);
    }
  }
  return refs.slice(0, 5);
}

function buildMultiRefInjection(characterIds, proj) {
  const promptParts = [];
  const refImages = [];
  for (const cid of characterIds) {
    const char = proj.characters.find(c => c.id === cid);
    if (!char) continue;
    const bible = char.bible || {};
    if (bible.appearance || char.appearance) {
      promptParts.push(`@character:${char.name} ${bible.appearance || char.appearance}`);
    }
    if (bible.consistencyAnchor) {
      promptParts.push(`@anchor:${char.name} ${bible.consistencyAnchor}`);
    }
    const charRefs = collectReferenceImages(char);
    for (const img of charRefs) {
      if (!refImages.includes(img)) refImages.push(img);
    }
  }
  return {
    promptSuffix: promptParts.join(', '),
    referenceImages: refImages,
  };
}

function findAssetById(proj, assetId) {
  for (const char of proj?.characters || []) {
    const asset = (char.assets || []).find(item => item.id === assetId);
    if (asset) return asset;
  }
  return null;
}

function isStoryboardRenderAsset(asset) {
  if (!asset) return false;
  const title = String(asset.title || '');
  return title.startsWith('分镜#')
    || title.includes('镜头')
    || asset.source === 'storyboard';
}

function hasStoryboardRenderAsset(panel, proj) {
  if (panel?.imageUrl) return true;
  return (panel?.assetIds || []).some(assetId => {
    const asset = findAssetById(proj, assetId);
    return isStoryboardRenderAsset(asset)
      && ['pending', 'running', 'completed'].includes(asset.status);
  });
}

export function preflightStoryboardGeneration(project = null, options = {}) {
  const proj = project || getCurrentProject();
  const sourceImportId = options.sourceImportId || '';
  const boards = proj?.storyboards || [];
  const panels = boards.flatMap(sb => (sb.panels || []).map(panel => ({ board: sb, panel })));
  const scopedPanels = sourceImportId
    ? panels.filter(({ board, panel }) => board.sourceImportId === sourceImportId || panel.sourceImportId === sourceImportId)
    : panels;
  const summary = {
    total: scopedPanels.length,
    ready: 0,
    queuedOrDone: 0,
    missingPrompt: 0,
    missingCharacter: 0,
    blocked: 0,
    readyPanelIds: [],
    blockedPanelIds: [],
    sourceImportId,
  };

  if (!proj) return summary;

  for (const { panel } of scopedPanels) {
    const panelId = panel.id || '';
    if (!panel.prompt) {
      summary.missingPrompt++;
      summary.blocked++;
      if (panelId) summary.blockedPanelIds.push(panelId);
      continue;
    }

    if (hasStoryboardRenderAsset(panel, proj)) {
      summary.queuedOrDone++;
      continue;
    }

    const charIds = panel.characterIds?.length
      ? panel.characterIds
      : (proj.characters[0] ? [proj.characters[0].id] : []);
    const hasCharacter = charIds.some(cid => proj.characters.some(char => char.id === cid));
    if (!hasCharacter) {
      summary.missingCharacter++;
      summary.blocked++;
      if (panelId) summary.blockedPanelIds.push(panelId);
      continue;
    }

    summary.ready++;
    if (panelId) summary.readyPanelIds.push(panelId);
  }

  return summary;
}

export function queueStoryboardGeneration(options = {}) {
  const proj = options.project || getCurrentProject();
  const before = preflightStoryboardGeneration(proj, options);
  const queued = before.ready > 0 ? batchGenerateFromStoryboard(options) : 0;
  // Compute after from before instead of re-scanning (Issue #10)
  const after = {
    ...before,
    ready: Math.max(0, before.ready - queued),
    queuedOrDone: before.queuedOrDone + queued,
    readyPanelIds: before.readyPanelIds.slice(queued),
  };
  return {
    before,
    after,
    queued,
    queueStatus: getTaskQueue().getStatus(),
    sourceImportId: options.sourceImportId || '',
  };
}

function safeDeliveryFileName(name) {
  return String(name || 'studgoon').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'studgoon';
}

function buildDeliveryMeta(project, output, extra = {}) {
  const panels = (project?.storyboards || []).flatMap(sb => sb.panels || []);
  return {
    createdAt: Date.now(),
    fileName: `${safeDeliveryFileName(project?.name)}_output.mp4`,
    mimeType: output?.type || extra.mimeType || 'video/mp4',
    size: output?.size || 0,
    panels: panels.length,
    duration: panels.reduce((sum, panel) => sum + (Number(panel.duration || 0) || 3), 0),
    profile: extra.profile || 'creator',
    jobId: extra.jobId || '',
    status: extra.status || 'completed',
  };
}

async function downloadDeliveryBlob(project, blob, deliveryMeta) {
  if (!blob || typeof URL === 'undefined' || typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = deliveryMeta.fileName || `${project?.name || 'studgoon'}_output.mp4`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function autoComposeDelivery(onProgress, options = {}) {
  const project = getCurrentProject();
  if (!project) throw new Error('请先选择项目');

  onProgress?.('compose', '正在合成最终成片...', 96);
  const composeState = getComposeState();
  const outputProfile = options.outputProfile || composeState.outputProfile || 'creator';

  if (outputProfile === 'backend') {
    const job = await exportProjectAsVideoViaBackend((message, pct) => {
      const progress = Math.min(99, 96 + Math.round(((pct || 0) / 100) * 3));
      onProgress?.('compose-progress', message, progress, { composeProgress: pct });
    });

    if (job?.status !== 'completed') {
      throw new Error(job?.message || '云端渲染尚未完成');
    }

    const deliveryMeta = buildDeliveryMeta(project, null, {
      profile: 'backend',
      jobId: job.id || '',
      status: job.status,
    });
    project.lastDelivery = deliveryMeta;
    saveData(getData());
    return { blob: null, deliveryMeta, renderJob: job };
  }

  const blob = await composeVideo(project.id, (message, pct) => {
    const progress = Math.min(99, 96 + Math.round(((pct || 0) / 100) * 3));
    onProgress?.('compose-progress', message, progress, { composeProgress: pct });
  });

  const deliveryMeta = buildDeliveryMeta(project, blob, { profile: outputProfile });
  project.lastDelivery = deliveryMeta;
  saveData(getData());

  if (options.download !== false) {
    await downloadDeliveryBlob(project, blob, deliveryMeta);
  }

  return { blob, deliveryMeta };
}

export async function oneClickPipeline(onProgress, options = {}) {
  const proj = getCurrentProject();
  if (!proj) { onProgress?.('error', '请先选择项目', 0); return null; }

  const results = { characters: 0, scenes: 0, panels: 0, videos: 0, queued: 0, qualityLoop: null, blocked: false };
  const maxQualityIterations = options.maxQualityIterations ?? 6;
  onProgress?.('quality', '正在执行质量门循环...', 2);
  const qualityLoop = await runProductionQualityLoop({
    maxIterations: maxQualityIterations,
    stages: PRE_PRODUCTION_FIX_STAGES,
    fixWarnings: options.fixWarnings ?? true,
    onProgress: event => {
      if (event.status === 'fixing') {
        const pct = Math.min(55, 4 + event.iteration * Math.max(6, Math.floor(46 / maxQualityIterations)));
        onProgress?.('quality', `质量门循环 ${event.iteration}/${event.maxIterations}：修复 ${event.stage}`, pct, event);
      } else if (event.status === 'reviewing') {
        const pct = Math.min(60, 8 + event.iteration * Math.max(7, Math.floor(48 / maxQualityIterations)));
        onProgress?.('quality', `质量门复评：${event.fixResult?.message || event.stage}`, pct, event);
      } else if (event.status === 'ready') {
        onProgress?.('quality', event.loop?.message || '前置质量门已通过', 62, event);
      }
    },
  });
  const quality = qualityLoop.report;
  const loopStatus = getProductionQualityLoopStatus(quality, {
    stages: PRE_PRODUCTION_FIX_STAGES,
    fixWarnings: options.fixWarnings ?? true,
  });
  results.qualityLoop = qualityLoop;
  results.quality = quality;

  if (!loopStatus.ready) {
    const first = loopStatus.nextStageReport;
    results.blocked = true;
    onProgress?.('blocked', `质量门循环未通过：${first?.label || loopStatus.nextStage} - ${first?.issues?.[0] || '需要人工复审'}`, 62);
    return results;
  }

  onProgress?.('step', '正在收集待生成任务...', 65);
  const queue = getTaskQueue();

  for (const char of proj.characters) {
    if (char.bible?.aiPrompt && !char.assets?.length) {
      const asset = addAsset(char.id, {
        type: 'image',
        title: `${char.name} 角色立绘`,
        prompt: char.bible.aiPrompt,
        neg: 'blurry, lowres, bad anatomy, extra fingers, watermark',
        size: '1024x1536',
        status: 'pending',
        seedLock: true,
      });
      if (asset) results.characters++;
    }
    for (const asset of char.assets) {
      if (asset.status === 'pending' && asset.prompt) {
        results.characters++;
      }
    }
  }

  batchGenerateFromProject();

  for (const sb of proj.storyboards) {
    for (const panel of sb.panels) {
      if (panel.prompt && !hasStoryboardRenderAsset(panel, proj)) {
        results.panels++;
      }
    }
  }

  batchGenerateFromStoryboard();

  const totalTasks = results.characters + results.panels;
  results.queued = totalTasks;
  if (totalTasks === 0) {
    onProgress?.('step', '没有待生成的任务，正在检查交付条件', 78);
    return results;
  }

  onProgress?.('step', `已提交 ${totalTasks} 个任务到队列`, 75);
  return results;
}

export async function runProductionDelivery(onProgress, options = {}) {
  const project = getCurrentProject();
  if (!project) { onProgress?.('error', '请先选择项目', 0); return null; }

  const deliveryMode = resolveDeliveryMode(options);
  const apiStatus = options.apiStatus || getApiStatus();
  const finalQueueStatus = options.queueStatus || getTaskQueue().getStatus();
  const finalQuality = options.qualityReport || evaluateProductionQuality(project);
  const deliveryCheck = options.deliveryCheck || evaluateProductionDelivery(project, finalQueueStatus, {
    qualityReport: finalQuality,
    deliveryMode,
    requirePanelMedia: options.requirePanelMedia,
    requireSubtitles: options.requireSubtitles,
    requireDurations: options.requireDurations,
  });

  if (!finalQuality.ready || !deliveryCheck.ready) {
    const readinessReport = evaluateProductionReadiness(project, {
      ...options,
      apiStatus,
      queueStatus: finalQueueStatus,
      qualityReport: finalQuality,
      deliveryCheck,
      deliveryMode,
    });

    return {
      ready: false,
      delivered: false,
      composeReady: false,
      deliveryMode,
      finalQueueStatus,
      finalQuality,
      deliveryCheck,
      readinessReport,
      message: deliveryCheck.message || '交付检查未通过',
    };
  }

  onProgress?.('comic', '正在自动排版漫剧页...', 94);
  const comicDelivery = ensureProductionComicDelivery(project, {
    requirePanelMedia: options.requirePanelMedia,
    requireText: options.requireComicText,
  });
  saveData(getData());

  const finalDeliveryCheck = evaluateProductionDelivery(project, finalQueueStatus, {
    qualityReport: finalQuality,
    deliveryMode,
    requirePanelMedia: options.requirePanelMedia,
    requireSubtitles: options.requireSubtitles,
    requireDurations: options.requireDurations,
  });
  const readinessReport = evaluateProductionReadiness(project, {
    ...options,
    apiStatus,
    queueStatus: finalQueueStatus,
    qualityReport: finalQuality,
    deliveryCheck: finalDeliveryCheck,
    comicDelivery,
    deliveryMode,
  });

  if (deliveryMode === 'comic') {
    return {
      ready: true,
      delivered: !!comicDelivery.delivered,
      composeReady: true,
      deliveryMode,
      finalQueueStatus,
      finalQuality,
      deliveryCheck: finalDeliveryCheck,
      comicDelivery,
      readinessReport,
      message: comicDelivery.message || '图文/漫剧交付已完成，可导出 PNG/PDF',
      outputReady: true,
    };
  }

  if (options.autoCompose === false) {
    return {
      ready: true,
      delivered: false,
      composeReady: true,
      deliveryMode,
      finalQueueStatus,
      finalQuality,
      deliveryCheck: finalDeliveryCheck,
      comicDelivery,
      readinessReport,
      message: '视频交付检查已通过，漫剧页已自动排版，可进入合成',
      outputReady: true,
    };
  }

  try {
    const { blob, deliveryMeta, renderJob } = await autoComposeDelivery(onProgress, options);
    const deliveredCheck = evaluateProductionDelivery(project, finalQueueStatus, {
      qualityReport: finalQuality,
      deliveryMode,
      requirePanelMedia: options.requirePanelMedia,
      requireSubtitles: options.requireSubtitles,
      requireDurations: options.requireDurations,
    });
    const deliveredReadinessReport = evaluateProductionReadiness(project, {
      ...options,
      apiStatus,
      queueStatus: finalQueueStatus,
      qualityReport: finalQuality,
      deliveryCheck: deliveredCheck,
      comicDelivery,
      deliveryMode,
    });

    return {
      ready: true,
      delivered: true,
      composeReady: true,
      deliveryMode,
      finalQueueStatus,
      finalQuality,
      deliveryCheck: deliveredCheck,
      comicDelivery,
      readinessReport: deliveredReadinessReport,
      deliveryMeta,
      videoBlob: blob,
      renderJob,
      message: options.download === false
        ? '全流程自动制片已完成，成片 Blob 已生成'
        : '全流程自动制片已完成，成片已开始下载',
    };
  } catch (err) {
    const message = err?.message || '自动合成失败';
    return {
      ready: false,
      delivered: false,
      composeReady: true,
      deliveryMode,
      finalQueueStatus,
      finalQuality,
      deliveryCheck: finalDeliveryCheck,
      comicDelivery,
      readinessReport,
      deliveryError: message,
      message: `素材已就绪，但自动合成失败：${message}`,
    };
  }
}

export async function runProductionAutomationFlow(onProgress, options = {}) {
  const startResult = await oneClickPipeline(onProgress, options);
  if (!startResult) return null;

  const finalQueueStatusNow = getTaskQueue().getStatus();
  if (startResult.blocked || startResult.queued === 0 || options.waitForQueue === false) {
    const finalQuality = startResult.quality || evaluateProductionQuality(getCurrentProject());
    const deliveryResult = await runProductionDelivery(onProgress, {
      ...options,
      queueStatus: finalQueueStatusNow,
      qualityReport: finalQuality,
    });

    const result = {
      ...startResult,
      waitedForQueue: false,
      finalQueueStatus: finalQueueStatusNow,
      finalQuality,
      deliveryCheck: deliveryResult?.deliveryCheck || null,
      comicDelivery: deliveryResult?.comicDelivery || null,
      readinessReport: deliveryResult?.readinessReport || null,
      deliveryMode: deliveryResult?.deliveryMode || 'comic',
      deliveryMeta: deliveryResult?.deliveryMeta || null,
      deliveryError: deliveryResult?.deliveryError || '',
      videoBlob: deliveryResult?.videoBlob || null,
      outputReady: !!deliveryResult?.outputReady,
      delivered: !!deliveryResult?.delivered,
      composeReady: !!deliveryResult?.composeReady && !startResult.blocked,
      ready: !!deliveryResult?.ready && !startResult.blocked,
      message: startResult.blocked
        ? (startResult.qualityLoop?.message || '质量门仍未通过，需要人工复审')
        : (deliveryResult?.message || '前置质检已通过，当前没有待生成任务'),
    };

    onProgress?.(
      result.ready ? 'done' : 'blocked',
      result.message,
      result.ready ? 100 : 98,
      result,
    );

    return result;
  }

  onProgress?.(
    'queue-wait',
    `正在等待素材队列完成（剩余 ${finalQueueStatusNow.pending + finalQueueStatusNow.running} 个任务）`,
    80,
    finalQueueStatusNow,
  );

  const finalQueueStatus = await waitForTaskQueueIdle({
    timeoutMs: options.queueTimeoutMs ?? 60 * 60 * 1000,
    onProgress: status => {
      const total = Math.max(1, status.total || 0);
      const pct = Math.min(95, 80 + Math.round((status.completed / total) * 15));
      onProgress?.('queue-progress', `队列进度 ${status.completed}/${total}`, pct, status);
    },
  });

  const finalQuality = evaluateProductionQuality(getCurrentProject());
  const deliveryResult = await runProductionDelivery(onProgress, {
    ...options,
    queueStatus: finalQueueStatus,
    qualityReport: finalQuality,
  });
  const composeReady = !!deliveryResult?.composeReady;
  const delivered = !!deliveryResult?.delivered;
  const result = {
    ...startResult,
    waitedForQueue: true,
    finalQueueStatus,
    finalQuality,
    deliveryCheck: deliveryResult?.deliveryCheck || null,
    comicDelivery: deliveryResult?.comicDelivery || null,
    readinessReport: deliveryResult?.readinessReport || null,
    deliveryMode: deliveryResult?.deliveryMode || 'comic',
    deliveryMeta: deliveryResult?.deliveryMeta || null,
    deliveryError: deliveryResult?.deliveryError || '',
    videoBlob: deliveryResult?.videoBlob || null,
    outputReady: !!deliveryResult?.outputReady,
    delivered,
    composeReady,
    ready: !!deliveryResult?.ready,
    message: deliveryResult?.message || '队列已完成，但仍有阻断项需要处理',
  };

  onProgress?.(
    result.ready ? 'done' : 'blocked',
    result.message,
    result.ready ? 100 : 98,
    result,
  );

  return result;
}

export function getPipelineStatus() {
  const queue = getTaskQueue();
  const status = queue.getStatus();
  return {
    ...status,
    isRunning: status.running > 0 || status.pending > 0,
    isComplete: status.pending === 0 && status.running === 0,
    hasFailed: status.failed > 0,
  };
}
