import { getCurrentProject } from '../state.js';
import { escapeHtml } from '../utils.js';
import { getTaskQueue } from '../automation.js';
import { $, emptyState } from './renderCommon.js';

export function renderScriptView() {
  const proj = getCurrentProject();
  const container = $('#mainContent');
  if (!container) return;
  if (!proj) { container.innerHTML = '<div class="text-center text-gray-500 py-12">请先选择项目</div>'; return; }

  let html = `
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-xl font-bold">剧本管理</h2>
      <button id="btnAddScript" class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        新建剧本
      </button>
    </div>
  `;

  if (proj.scripts.length === 0) {
    html += emptyState({ icon: '📝', title: '暂无剧本', desc: '创建剧本开始你的短剧创作之旅，或前往「⚡ 工作台」让 AI 自动生成', actions: [{ label: '+ 新建剧本', id: 'btnNewScriptEmpty' }] });
  } else {
    proj.scripts.forEach((script, sIdx) => {
      html += `
        <div class="glass rounded-xl p-4 mb-4 slide-in-up stagger-${Math.min(sIdx + 1, 5)}">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-lg font-semibold">${escapeHtml(script.title)}</h3>
            <div class="flex items-center gap-2">
              <button class="btn-add-scene px-3 py-1.5 rounded-lg bg-bg-700 hover:bg-bg-600 text-sm text-gray-300 transition" data-script-id="${script.id}">+ 添加场景</button>
              <button class="btn-delete-script p-1.5 rounded-lg hover:bg-red-500/20 text-gray-500 hover:text-rose-400 transition" data-script-id="${script.id}" title="删除剧本">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </div>
          </div>
      `;
      if (script.scenes.length === 0) {
        html += emptyState({ icon: '🎬', title: '暂无场景', desc: '在剧本中添加场景' });
      } else {
        script.scenes.forEach(scene => {
          html += `
            <div class="bg-bg-700/50 rounded-lg p-3 mb-2 border border-line">
              <div class="flex items-center justify-between mb-2">
                <div class="flex items-center gap-2">
                  <span class="badge bg-accent/20 text-accent border-accent/30">场景 ${scene.order}</span>
                  <span class="text-sm text-gray-300">${escapeHtml(scene.location || '未指定地点')}</span>
                  <span class="text-xs text-gray-500">${escapeHtml(scene.time || '')}</span>
                </div>
                <div class="flex items-center gap-1">
                  <button class="btn-add-dialogue p-1 rounded hover:bg-accent/20 text-gray-500 hover:text-accent transition" data-script-id="${script.id}" data-scene-id="${scene.id}" title="添加对白">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="10" y1="10" x2="14" y2="10"/></svg>
                  </button>
                  <button class="btn-delete-scene p-1 rounded hover:bg-red-500/20 text-gray-500 hover:text-rose-400 transition" data-script-id="${script.id}" data-scene-id="${scene.id}" title="删除场景">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>
              </div>
              <p class="text-sm text-gray-300 mb-2">${escapeHtml(scene.description)}</p>
              ${scene.characters.length > 0 ? `<div class="flex flex-wrap gap-1 mb-2">${scene.characters.map(cid => {
                const ch = proj.characters.find(c => c.id === cid);
                return ch ? `<span class="badge bg-bg-600 text-gray-300">${escapeHtml(ch.name)}</span>` : '';
              }).join('')}</div>` : ''}
              ${scene.dialogues.length > 0 ? `<div class="space-y-1 mt-2 border-t border-line/50 pt-2">${scene.dialogues.map((d, di) => {
                const ch = proj.characters.find(c => c.id === d.characterId);
                return `<div class="text-sm flex items-start gap-1 group/dlg">
                  <span class="text-accent font-medium shrink-0">${escapeHtml(ch?.name || '未知')}</span><span class="text-gray-500 shrink-0">：</span>
                  <span class="text-gray-300 flex-1">${escapeHtml(d.line)}</span>
                  <button class="btn-del-dialogue opacity-0 group-hover/dlg:opacity-100 p-0.5 rounded hover:bg-red-500/20 text-gray-600 hover:text-rose-400 transition shrink-0" data-script-id="${script.id}" data-scene-id="${scene.id}" data-dlg-idx="${di}" title="删除对白">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>`;
              }).join('')}</div>` : ''}
              ${scene.notes ? `<div class="text-xs text-gray-500 mt-2 italic">📝 ${escapeHtml(scene.notes)}</div>` : ''}
            </div>
          `;
        });
      }
      html += '</div>';
    });
  }
  container.innerHTML = html;

  const queue = getTaskQueue();
  const queueStatus = queue.getStatus();
  const statusEl = document.getElementById('taskQueueStatus');
  if (statusEl) {
    if (queueStatus.total === 0) {
      statusEl.innerHTML = '<div class="text-xs text-gray-500 text-center py-4">暂无任务。点击「批量生成资产」开始</div>';
    } else {
      const recentTasks = queue.tasks.slice(-10).reverse();
      const storageLabel = queueStatus.storageBackend === 'indexeddb'
        ? 'IndexedDB'
        : queueStatus.storageBackend === 'initializing'
          ? '初始化'
          : 'localStorage 兜底';
      const storageWarning = queueStatus.storageFallbackRisk
        ? '队列正在使用 localStorage 兜底，批量任务过多时建议保持页面稳定并尽快恢复 IndexedDB。'
        : queueStatus.storageLargeQueue
          ? '当前队列体积较大，建议分批提交并及时清理已完成任务。'
          : '';
      statusEl.innerHTML = `
        <div class="flex items-center gap-3 mb-3">
          <div class="flex-1">
            <div class="progress-bar"><div class="progress-bar-fill" style="width: ${queueStatus.progress}%"></div></div>
          </div>
          <span class="text-xs text-gray-400">${queueStatus.progress}%</span>
        </div>
        <div class="flex gap-3 text-xs mb-3">
          <span class="text-gray-400">总计 ${queueStatus.total}</span>
          <span class="text-blue-400">运行 ${queueStatus.running}</span>
          <span class="text-emerald-400">完成 ${queueStatus.completed}</span>
          <span class="text-rose-400">失败 ${queueStatus.failed}</span>
          <span class="text-gray-500">等待 ${queueStatus.pending}</span>
        </div>
        <div class="flex items-center justify-between gap-2 text-[11px] mb-3">
          <span class="text-gray-500">存储 ${escapeHtml(storageLabel)} · 约 ${queueStatus.storageApproxKb || 0} KB</span>
          ${queueStatus.storageReady ? '<span class="text-emerald-500">已同步</span>' : '<span class="text-amber-400">同步中</span>'}
        </div>
        ${storageWarning ? `<div class="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300">${escapeHtml(storageWarning)}</div>` : ''}
        ${queueStatus.failed > 0 || queueStatus.completed > 0 ? `<div class="flex gap-2 mb-3">
          ${queueStatus.failed > 0 ? '<button id="btnRetryAllFailed" class="px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs transition border border-amber-500/20">🔄 重试全部失败</button>' : ''}
          ${queueStatus.completed > 0 ? '<button id="btnClearCompleted" class="px-3 py-1.5 rounded-lg bg-bg-700 hover:bg-bg-600 text-gray-400 text-xs transition border border-line">🗑️ 清除已完成</button>' : ''}
        </div>` : ''}
        <div class="space-y-1 max-h-40 overflow-y-auto">
          ${recentTasks.map(t => `
            <div class="flex items-center gap-2 p-1.5 rounded bg-bg-700/50 text-[11px]">
              <span class="${t.status === 'completed' ? 'text-emerald-400' : t.status === 'failed' ? 'text-rose-400' : t.status === 'running' ? 'text-blue-400' : 'text-gray-500'}">${t.status === 'completed' ? '✓' : t.status === 'failed' ? '✗' : t.status === 'running' ? '⏳' : '⏸️'}</span>
              <span class="text-gray-300 truncate flex-1">${escapeHtml(t.prompt.slice(0, 60))}...</span>
              ${t.status === 'failed' ? `<button class="retry-task text-amber-400 hover:underline" data-task-id="${t.id}">重试</button>` : ''}
            </div>
          `).join('')}
        </div>
      `;
    }
  }
}
