import { html } from 'htm/preact';
import { useState, useEffect, useCallback, useRef } from 'preact/hooks';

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
              ⚠ 有 ${status.failed} 个任务失败，可点击重试
            </div>
          ` : null}
          ${status?.isComplete && !status?.hasFailed ? html`
            <div class="mt-2 text-[11px] text-emerald-400 bg-emerald-500/10 rounded px-2 py-1">
              ✓ 所有任务已完成！
            </div>
          ` : null}
        </div>
      ` : null}
    </div>
  `;
}

const TIMELINE_COLORS = [
  'bg-violet-500', 'bg-cyan-500', 'bg-emerald-500', 'bg-amber-500',
  'bg-pink-500', 'bg-blue-500', 'bg-teal-500', 'bg-orange-500',
  'bg-indigo-500', 'bg-lime-500', 'bg-rose-500', 'bg-sky-500',
];

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function SubtitleExportPanel({ panels, durations, onExportSrt, onExportVtt, onUpdatePanel }) {
  const [expanded, setExpanded] = useState(false);
  const [editingIdx, setEditingIdx] = useState(-1);
  const [editValues, setEditValues] = useState({});
  const timelineRef = useRef(null);

  const textPanels = (panels || []).map((p, i) => {
    const text = (p.description || p.dialogue || '').trim();
    return text ? { index: i, text, panel: p } : null;
  }).filter(Boolean);

  const panelDurations = durations || (panels || []).map(p => p.duration || 3);
  const totalDuration = panelDurations.reduce((a, b) => a + b, 0);

  const getSubtitleRange = (idx) => {
    const start = panelDurations.slice(0, idx).reduce((a, b) => a + b, 0);
    const duration = panelDurations[idx] || 3;
    return { start, end: start + duration, duration };
  };

  const startEditing = (idx) => {
    const range = getSubtitleRange(idx);
    setEditingIdx(idx);
    setEditValues({
      startTime: formatTime(range.start),
      endTime: formatTime(range.end),
      text: textPanels.find(t => t.index === idx)?.text || '',
    });
  };

  const saveEdit = () => {
    if (editingIdx < 0) return;
    if (onUpdatePanel) {
      onUpdatePanel(editingIdx, {
        description: editValues.text,
        customStartTime: editValues.startTime,
        customEndTime: editValues.endTime,
      });
    }
    setEditingIdx(-1);
    setEditValues({});
  };

  const cancelEdit = () => {
    setEditingIdx(-1);
    setEditValues({});
  };

  return html`
    <div class="glass rounded-xl border border-line overflow-hidden">
      <div class="p-3">
        <div class="flex items-center justify-between mb-2">
          <h4 class="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
            <span>📝</span> 字幕编辑
          </h4>
          <span class="text-[11px] text-gray-500">${textPanels.length} 条字幕 · 总时长 ${Math.round(totalDuration)}s</span>
        </div>

        <div class="flex items-center gap-2 mb-3">
          <button
            class="px-3 py-1 rounded-lg bg-bg-700 hover:bg-bg-600 text-xs text-gray-300 transition"
            onClick=${onExportSrt}
            disabled=${textPanels.length === 0}
          >导出 SRT</button>
          <button
            class="px-3 py-1 rounded-lg bg-bg-700 hover:bg-bg-600 text-xs text-gray-300 transition"
            onClick=${onExportVtt}
            disabled=${textPanels.length === 0}
          >导出 VTT</button>
          <button
            class="px-3 py-1 rounded-lg text-xs transition ${expanded ? 'bg-accent/20 text-accent' : 'bg-bg-700 text-gray-400 hover:text-gray-300'}"
            onClick=${() => setExpanded(!expanded)}
            disabled=${textPanels.length === 0}
          >
            ${expanded ? '收起时间轴 ▲' : '时间轴编辑 ▼'}
          </button>
        </div>

        ${expanded && textPanels.length > 0 ? html`
          <div class="border-t border-line/50 pt-3 space-y-2">
            <div class="text-[10px] text-gray-500 mb-1">总览：点击条目编辑时间与内容</div>

            <div ref=${timelineRef} class="relative h-8 bg-bg-700 rounded-lg overflow-hidden mb-2 flex">
              ${textPanels.map((tp) => {
                const range = getSubtitleRange(tp.index);
                const leftPct = totalDuration > 0 ? (range.start / totalDuration) * 100 : 0;
                const widthPct = totalDuration > 0 ? (range.duration / totalDuration) * 100 : 0;
                const colorClass = TIMELINE_COLORS[tp.index % TIMELINE_COLORS.length];
                return html`
                  <div
                    key=${tp.index}
                    class="${colorClass} h-full flex items-center justify-center text-[9px] text-white font-medium cursor-pointer hover:brightness-110 transition overflow-hidden whitespace-nowrap"
                    style="width:${Math.max(widthPct, 1)}%;position:absolute;left:${leftPct}%"
                    title="${tp.text.slice(0, 60)} (${formatTime(range.start)} → ${formatTime(range.end)})"
                    onClick=${() => startEditing(tp.index)}
                  >
                    ${widthPct > 5 ? `#${tp.index + 1}` : ''}
                  </div>
                `;
              })}
            </div>

            <div class="flex text-[9px] text-gray-500 justify-between px-1">
              <span>0:00.000</span>
              <span>${formatTime(totalDuration)}</span>
            </div>

            <div class="max-h-64 overflow-y-auto space-y-1.5 custom-scrollbar">
              ${textPanels.map((tp) => {
                const range = getSubtitleRange(tp.index);
                const isEditing = editingIdx === tp.index;
                const colorClass = TIMELINE_COLORS[tp.index % TIMELINE_COLORS.length];
                return html`
                  <div key=${tp.index} class="bg-bg-700 rounded-lg p-2 flex items-start gap-2 ${isEditing ? 'ring-1 ring-accent' : 'hover:bg-bg-600'} transition cursor-pointer" onClick=${() => !isEditing && startEditing(tp.index)}>
                    <div class="${colorClass} w-1 self-stretch rounded-full flex-shrink-0"></div>
                    ${isEditing ? html`
                      <div class="flex-1 space-y-1.5">
                        <div class="flex gap-2">
                          <input
                            class="bg-bg-800 border border-line rounded px-2 py-1 text-[11px] text-gray-200 w-20 font-mono"
                            value=${editValues.startTime}
                            onInput=${(e) => setEditValues({ ...editValues, startTime: e.target.value })}
                            placeholder="00:00.000"
                          />
                          <span class="text-gray-500 text-xs">→</span>
                          <input
                            class="bg-bg-800 border border-line rounded px-2 py-1 text-[11px] text-gray-200 w-20 font-mono"
                            value=${editValues.endTime}
                            onInput=${(e) => setEditValues({ ...editValues, endTime: e.target.value })}
                            placeholder="00:03.000"
                          />
                        </div>
                        <textarea
                          class="bg-bg-800 border border-line rounded px-2 py-1 text-[11px] text-gray-200 w-full resize-none"
                          rows="2"
                          value=${editValues.text}
                          onInput=${(e) => setEditValues({ ...editValues, text: e.target.value })}
                        />
                        <div class="flex gap-2">
                          <button class="px-3 py-1 rounded bg-accent text-white text-[11px] hover:bg-accent-hover transition" onClick=${saveEdit}>保存</button>
                          <button class="px-3 py-1 rounded bg-bg-600 text-gray-400 text-[11px] hover:text-gray-300 transition" onClick=${cancelEdit}>取消</button>
                        </div>
                      </div>
                    ` : html`
                      <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2">
                          <span class="text-[10px] font-mono text-gray-400">#${tp.index + 1}</span>
                          <span class="text-[10px] font-mono text-gray-500">${formatTime(range.start)} → ${formatTime(range.end)}</span>
                          <span class="text-[10px] text-gray-600">${range.duration.toFixed(1)}s</span>
                        </div>
                        <div class="text-[11px] text-gray-300 truncate mt-0.5">${tp.text.slice(0, 80)}</div>
                      </div>
                    `}
                  </div>
                `;
              })}
            </div>
          </div>
        ` : null}
      </div>
    </div>
  `;
}
