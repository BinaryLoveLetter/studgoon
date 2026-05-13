import { html } from '../lib/htm-preact.js';
import { useState, useEffect, useMemo, useCallback } from '../lib/preact.js';
import { getTaskQueue, waitForTaskQueueIdle } from '../automation.js';

export function BatchProgressPanel({ onAllComplete, onError }) {
  const [status, setStatus] = useState(null);
  const [expanded, setExpanded] = useState(false);

  const poll = useCallback(() => {
    const queue = getTaskQueue();
    if (queue) {
      setStatus(queue.getStatus());
    }
  }, []);

  useEffect(() => {
    poll();
    const interval = setInterval(poll, 800);
    return () => clearInterval(interval);
  }, [poll]);

  useEffect(() => {
    if (status?.isRunning) return;
    const queue = getTaskQueue();
    if (!queue) return;
    const off = queue.onChange((newStatus) => {
      if (newStatus.isComplete) {
        setStatus(queue.getStatus());
        if (onAllComplete) onAllComplete(queue.getStatus());
      }
    });
    return () => { if (off) off(); };
  }, [status?.isRunning, onAllComplete]);

  if (!status || status.total === 0) return null;

  const { total, completed, failed, pending, running, progress, currentTask, isRunning, isComplete } = status;

  return html`
    <div class="bg-bg-800/60 rounded-xl border border-line/30 overflow-hidden">
      <div class="p-3 flex items-center gap-3" onClick=${() => setExpanded(!expanded)} style="cursor:pointer">
        <span class="text-lg">${isComplete ? (failed > 0 ? '⚠️' : '✅') : '🎨'}</span>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 mb-1">
            <span class="text-xs font-medium text-gray-200">
              ${isComplete
                ? `批量生图完成：${completed}成功${failed > 0 ? ` ${failed}失败` : ''}`
                : isRunning
                  ? `批量生图中：${completed}/${total} 完成`
                  : `${total} 个任务等待中`}
            </span>
          </div>
          <div class="h-1.5 bg-bg-900 rounded-full overflow-hidden">
            <div class=${`h-full rounded-full transition-all duration-300 ${failed > 0 && isComplete ? 'bg-amber-500' : 'bg-gradient-to-r from-accent to-emerald-500'}`}
              style="width:${progress}%"></div>
          </div>
        </div>
        <div class="shrink-0 flex items-center gap-2">
          ${isRunning ? html`
            <span class="w-2 h-2 rounded-full bg-accent animate-pulse" title="运行中"></span>
          ` : null}
          <span class="text-[10px] font-mono text-gray-500 tabular-nums">${progress}%</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
            class=${`text-gray-500 transition-transform ${expanded ? 'rotate-180' : ''}`}>
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </div>
      </div>

      ${expanded ? html`
        <div class="border-t border-line/20 px-3 py-2">
          <div class="grid grid-cols-4 gap-2 text-center text-[10px] mb-2">
            <div class="rounded bg-bg-700/50 py-1">
              <div class="text-gray-400">等待</div>
              <div class="font-mono text-gray-300">${pending}</div>
            </div>
            <div class="rounded bg-accent/10 py-1">
              <div class="text-accent">运行中</div>
              <div class="font-mono text-accent">${running}</div>
            </div>
            <div class="rounded bg-emerald-500/10 py-1">
              <div class="text-emerald-400">完成</div>
              <div class="font-mono text-emerald-400">${completed}</div>
            </div>
            <div class=${`rounded py-1 ${failed > 0 ? 'bg-rose-500/10' : 'bg-bg-700/50'}`}>
              <div class=${failed > 0 ? 'text-rose-400' : 'text-gray-400'}>失败</div>
              <div class=${`font-mono ${failed > 0 ? 'text-rose-400' : 'text-gray-300'}`}>${failed}</div>
            </div>
          </div>

          ${currentTask ? html`
            <div class="flex items-center gap-2 text-[10px] text-gray-500 mb-2">
              <span class="text-accent">◉</span>
              <span>当前：${currentTask.type || '未知类型'}</span>
              ${currentTask.progress > 0 ? html`
                <span class="font-mono">${currentTask.progress}%</span>
              ` : null}
              ${currentTask.retryCount > 0 ? html`
                <span class="text-amber-400">(重试${currentTask.retryCount})</span>
              ` : null}
            </div>
          ` : null}

          ${isRunning ? html`
            <div class="flex justify-between text-[9px] text-gray-600">
              <span>${completed + failed}/${total} 处理完成</span>
              <span>${running} 个并行任务</span>
            </div>
          ` : null}

          ${!isRunning && failed > 0 ? html`
            <button class="w-full mt-2 px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 hover:bg-rose-500/20 transition"
              onClick=${(e) => {
                e.stopPropagation();
                const queue = getTaskQueue();
                if (queue) queue.retryAllFailed();
                setExpanded(true);
              }}>↻ 重试 ${failed} 个失败任务</button>
          ` : null}
        </div>
      ` : null}
    </div>
  `;
}