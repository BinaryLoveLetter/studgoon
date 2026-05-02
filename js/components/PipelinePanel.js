import { html } from 'htm/preact';
import { useState, useEffect, useCallback } from 'preact/hooks';

export function PipelinePanel({ onStart, onRefresh, status }) {
  const [expanded, setExpanded] = useState(false);

  const isRunning = status?.isRunning;
  const total = (status?.pending || 0) + (status?.running || 0) + (status?.completed || 0) + (status?.failed || 0);
  const completedPct = total > 0 ? Math.round(((status?.completed || 0) / total) * 100) : 0;

  return html`
    <div class="glass rounded-xl border border-line overflow-hidden">
      <div class="p-3 flex items-center gap-3">
        <button
          class="px-4 py-2 rounded-lg ${isRunning ? 'bg-amber-500/20 text-amber-400 cursor-wait' : 'bg-accent hover:bg-accent-hover text-white'} text-sm font-medium transition"
          onClick=${isRunning ? undefined : onStart}
          disabled=${isRunning}
        >
          ${isRunning ? '⏳ 生成中...' : '🚀 一键全流程'}
        </button>

        ${total > 0 ? html`
          <div class="flex-1">
            <div class="flex items-center justify-between text-[11px] text-gray-400 mb-1">
              <span>${status?.completed || 0}/${total} 完成</span>
              <span>${completedPct}%</span>
            </div>
            <div class="h-1.5 bg-bg-700 rounded-full overflow-hidden">
              <div class="h-full bg-accent rounded-full transition-all duration-300" style="width:${completedPct}%"></div>
            </div>
          </div>
        ` : null}

        <button
          class="text-gray-500 hover:text-gray-300 transition text-xs"
          onClick=${() => setExpanded(!expanded)}
          title="展开详情"
        >
          ${expanded ? '▼' : '▶'}
        </button>

        ${isRunning ? html`
          <button class="text-xs text-gray-500 hover:text-accent transition" onClick=${onRefresh}>🔄</button>
        ` : null}
      </div>

      ${expanded && total > 0 ? html`
        <div class="px-3 pb-3 border-t border-line/50 pt-2">
          <div class="grid grid-cols-4 gap-2 text-center">
            <div class="bg-bg-700 rounded-lg p-2">
              <div class="text-lg font-bold text-amber-400">${status?.pending || 0}</div>
              <div class="text-[11px] text-gray-500">等待中</div>
            </div>
            <div class="bg-bg-700 rounded-lg p-2">
              <div class="text-lg font-bold text-blue-400">${status?.running || 0}</div>
              <div class="text-[11px] text-gray-500">生成中</div>
            </div>
            <div class="bg-bg-700 rounded-lg p-2">
              <div class="text-lg font-bold text-emerald-400">${status?.completed || 0}</div>
              <div class="text-[11px] text-gray-500">已完成</div>
            </div>
            <div class="bg-bg-700 rounded-lg p-2">
              <div class="text-lg font-bold text-rose-400">${status?.failed || 0}</div>
              <div class="text-[11px] text-gray-500">失败</div>
            </div>
          </div>
          ${status?.hasFailed ? html`
            <div class="mt-2 text-[11px] text-rose-400 bg-rose-500/10 rounded px-2 py-1">
              ⚠️ 有 ${status.failed} 个任务失败，可点击重试
            </div>
          ` : null}
          ${status?.isComplete && !status?.hasFailed ? html`
            <div class="mt-2 text-[11px] text-emerald-400 bg-emerald-500/10 rounded px-2 py-1">
              ✅ 所有任务已完成！
            </div>
          ` : null}
        </div>
      ` : null}
    </div>
  `;
}

export function SubtitleExportPanel({ panels, onExportSrt, onExportVtt }) {
  const panelCount = panels?.filter(p => p.description || p.dialogue).length || 0;

  return html`
    <div class="glass rounded-xl p-3 border border-line">
      <h4 class="text-xs font-semibold text-gray-300 mb-2 flex items-center gap-1.5">
        <span>📝</span> 字幕导出
      </h4>
      <div class="flex items-center gap-2">
        <span class="text-[11px] text-gray-500">${panelCount} 个含文本镜头</span>
        <button
          class="px-3 py-1 rounded-lg bg-bg-700 hover:bg-bg-600 text-xs text-gray-300 transition"
          onClick=${onExportSrt}
          disabled=${panelCount === 0}
        >导出 SRT</button>
        <button
          class="px-3 py-1 rounded-lg bg-bg-700 hover:bg-bg-600 text-xs text-gray-300 transition"
          onClick=${onExportVtt}
          disabled=${panelCount === 0}
        >导出 VTT</button>
      </div>
    </div>
  `;
}
