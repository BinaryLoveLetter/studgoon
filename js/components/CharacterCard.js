import { html } from 'htm/preact';

export function CharacterCard({ character, selected = false, onSelect, onDelete }) {
  const name = character?.name || 'Unnamed character';
  const role = character?.role || '';
  const assetCount = Array.isArray(character?.assets) ? character.assets.length : 0;

  return html`
    <article
      class=${`rounded-lg border p-3 transition ${selected ? 'border-accent bg-accent/10' : 'border-line bg-bg-800 hover:bg-bg-700'}`}
      role="button"
      tabIndex="0"
      onClick=${() => onSelect?.(character)}
      onKeyDown=${(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect?.(character);
        }
      }}
    >
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h3 class="truncate text-sm font-semibold text-gray-100">${name}</h3>
          ${role ? html`<p class="mt-1 truncate text-xs text-gray-400">${role}</p>` : null}
        </div>
        ${onDelete
          ? html`
            <button
              class="rounded-md px-2 py-1 text-xs text-gray-500 hover:bg-rose-500/10 hover:text-rose-400"
              type="button"
              onClick=${(event) => {
                event.stopPropagation();
                onDelete(character);
              }}
            >Delete</button>
          `
          : null}
      </div>
      <div class="mt-3 text-[11px] text-gray-500">${assetCount} assets</div>
    </article>
  `;
}

export function PanelCard({ panel, selected = false, onSelect }) {
  const title = panel?.description || panel?.prompt || `Panel ${panel?.order || ''}`.trim();

  return html`
    <article
      class=${`rounded-lg border p-3 transition ${selected ? 'border-accent bg-accent/10' : 'border-line bg-bg-800 hover:bg-bg-700'}`}
      role="button"
      tabIndex="0"
      onClick=${() => onSelect?.(panel)}
      onKeyDown=${(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect?.(panel);
        }
      }}
    >
      <div class="flex items-center justify-between gap-3">
        <h3 class="truncate text-sm font-semibold text-gray-100">${title || 'Untitled panel'}</h3>
        ${panel?.order ? html`<span class="text-[11px] text-gray-500">#${panel.order}</span>` : null}
      </div>
      ${panel?.cameraAngle ? html`<p class="mt-2 text-xs text-gray-400">${panel.cameraAngle}</p>` : null}
    </article>
  `;
}

export function EmptyState({ title = 'No items', description = '', action }) {
  return html`
    <div class="rounded-lg border border-dashed border-line p-6 text-center">
      <h3 class="text-sm font-semibold text-gray-300">${title}</h3>
      ${description ? html`<p class="mt-2 text-xs text-gray-500">${description}</p>` : null}
      ${action ? html`<div class="mt-4">${action}</div>` : null}
    </div>
  `;
}
