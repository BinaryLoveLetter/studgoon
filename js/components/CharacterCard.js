import { html } from 'htm/preact';
import { useState, useCallback } from 'preact/hooks';
import { escapeHtml } from '../utils.js';

export function CharacterCard({ character, isSelected, onSelect, onExport }) {
  const c = character;
  const handleClick = useCallback(() => onSelect?.(c.id), [c.id, onSelect]);

  return html`
    <div
      class="glass rounded-xl p-3 cursor-pointer transition hover:border-accent/50 ${isSelected ? 'border-accent ring-1 ring-accent/30' : 'border-line'}"
      onClick=${handleClick}
    >
      <div class="flex items-center gap-3 mb-2">
        ${c.avatarUrl
          ? html`<div class="w-10 h-10 rounded-lg overflow-hidden border border-accent/30 flex-shrink-0">
              <img src=${c.avatarUrl} class="w-full h-full object-cover" />
            </div>`
          : html`<div class="w-10 h-10 rounded-lg bg-gradient-to-br ${c.avatarColor || 'from-gray-400 to-gray-600'} flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              ${c.name?.slice(0, 1) || '?'}
            </div>`
        }
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5">
            <span class="text-sm font-semibold truncate">${c.name}</span>
            <span class="badge text-[11px]">${c.role}</span>
            ${c.visualLocked ? html`<span class="text-[11px] text-green-400">🔒</span>` : null}
          </div>
          <p class="text-[11px] text-gray-500 truncate">${c.desc || ''}</p>
        </div>
      </div>
      <div class="flex flex-wrap gap-1">
        ${(c.tags || []).slice(0, 4).map(t => html`<span class="badge text-[11px]">#${t}</span>`)}
        ${(c.referenceImages || []).length > 0
          ? html`<span class="text-[11px] px-1 py-0.5 rounded bg-violet-500/20 text-violet-400">📷${c.referenceImages.length}</span>`
          : null
        }
        ${c.voiceId
          ? html`<span class="text-[11px] px-1 py-0.5 rounded bg-pink-500/20 text-pink-400">🎙</span>`
          : null
        }
      </div>
    </div>
  `;
}

export function PanelCard({ panel, characters, index, onClick }) {
  const hasAssets = (panel.assetIds || []).length > 0;
  const hasPrompt = !!panel.prompt;
  const handleClick = useCallback(() => onClick?.(panel.id), [panel.id, onClick]);

  return html`
    <div
      class="glass rounded-lg p-3 border border-line hover:border-accent/40 transition cursor-pointer"
      onClick=${handleClick}
    >
      <div class="aspect-video rounded-md mb-2 flex items-center justify-center relative" style="background:linear-gradient(135deg, #1d222d, #11141b)">
        ${hasAssets
          ? html`<div class="absolute top-1 right-1 w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center">
              <svg width="8" height="8" viewBox="0 0 24 24" fill="white" stroke="none"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
            </div>`
          : null
        }
        <div class="absolute bottom-1 left-1 flex gap-1">
          <span class="text-[11px] px-1 py-0.5 rounded bg-black/50 text-gray-300">${panel.duration || 3}s</span>
        </div>
      </div>
      <div class="flex items-center gap-1 mb-1">
        <span class="badge text-[11px] bg-accent/20 text-accent border-accent/30">#${panel.order || index + 1}</span>
        <span class="text-[11px] text-gray-400">${panel.cameraAngle || ''}</span>
        ${!hasPrompt ? html`<span class="text-[11px] px-1 py-0.5 rounded bg-amber-500/20 text-amber-400 ml-auto">缺提示词</span>` : null}
      </div>
      <p class="text-xs text-gray-300 line-clamp-2">${panel.description || ''}</p>
    </div>
  `;
}

export function EmptyState({ icon, title, desc, actions = [] }) {
  return html`
    <div class="text-center py-12">
      <div class="text-4xl mb-3">${icon}</div>
      <h3 class="text-lg font-semibold text-gray-300 mb-1">${title}</h3>
      <p class="text-sm text-gray-500 mb-4">${desc}</p>
      ${actions.length > 0
        ? html`<div class="flex gap-2 justify-center">
            ${actions.map(a => html`<button id=${a.id} class="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition">${a.label}</button>`)}
          </div>`
        : null
      }
    </div>
  `;
}
