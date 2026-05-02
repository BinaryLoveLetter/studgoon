import { html } from 'htm/preact';
import { useCallback } from 'preact/hooks';

export function TimelineBar({ panels, currentIndex, onSelect, onPlay, isPlaying, duration }) {
  const totalDuration = panels.reduce((sum, p) => sum + (p.duration || 3), 0);
  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handlePlay = useCallback(() => onPlay?.(), [onPlay]);
  const handleSelect = useCallback((idx) => onSelect?.(idx), [onSelect]);

  return html`
    <div class="glass rounded-xl p-3 border border-line">
      <div class="flex items-center gap-3 mb-2">
        <button
          class="w-8 h-8 rounded-full bg-accent hover:bg-accent-hover flex items-center justify-center text-white transition"
          onClick=${handlePlay}
          title=${isPlaying ? '暂停' : '播放'}
        >
          ${isPlaying
            ? html`<svg width="14" height="14" viewBox="0 0 24 24" fill="white"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`
            : html`<svg width="14" height="14" viewBox="0 0 24 24" fill="white"><polygon points="5,3 19,12 5,21"/></svg>`
          }
        </button>
        <span class="text-xs text-gray-400 font-mono">${formatTime(currentIndex * (duration || 3))} / ${formatTime(totalDuration)}</span>
        <span class="text-[11px] text-gray-500 ml-auto">${panels.length} 个镜头</span>
      </div>
      <div class="flex gap-0.5 h-6 rounded-md overflow-hidden bg-bg-700">
        ${panels.map((panel, idx) => {
          const pct = ((panel.duration || 3) / totalDuration) * 100;
          const isActive = idx === currentIndex;
          return html`
            <div
              class="cursor-pointer transition-all ${isActive ? 'bg-accent' : 'bg-bg-600 hover:bg-bg-500'}"
              style="width:${pct}%"
              onClick=${() => handleSelect(idx)}
              title=${`#${idx + 1} ${panel.description?.slice(0, 20) || ''}`}
            />
          `;
        })}
      </div>
    </div>
  `;
}
