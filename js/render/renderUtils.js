import { escapeHtml } from '../utils.js';

const $ = sel => document.querySelector(sel);
const $$ = sel => document.querySelectorAll(sel);

function emptyState({ icon, title, desc, actions = [] }) {
  const actionsHtml = actions.length
    ? `<div class="flex items-center justify-center gap-3 mt-4">${actions.map(a =>
        `<button class="${a.class || 'px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition'}" ${a.id ? `id="${escapeHtml(a.id)}"` : ''} ${a.dataAction ? `data-action="${escapeHtml(a.dataAction)}"` : ''}>${escapeHtml(a.label)}</button>`
      ).join('')}</div>`
    : '';
  return `<div class="empty-state glass rounded-2xl">
    <div class="empty-state-icon">${icon}</div>
    <div class="empty-state-title">${escapeHtml(title)}</div>
    <div class="empty-state-desc">${escapeHtml(desc)}</div>
    ${actionsHtml}
  </div>`;
}

export { $, $$, emptyState };