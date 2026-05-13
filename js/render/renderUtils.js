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

function modalShell(title, bodyHtml, confirmText = '创建', confirmClass = 'bg-accent hover:bg-accent-hover') {
  return `
    <div class="relative p-6">
      <button id="modalClose" class="absolute top-4 right-4 w-8 h-8 rounded-lg bg-bg-700 hover:bg-bg-600 text-gray-400 hover:text-gray-200 flex items-center justify-center transition" title="关闭">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
      <h3 class="text-lg font-semibold mb-4 pr-8">${escapeHtml(title)}</h3>
      <div class="space-y-3">${bodyHtml}</div>
      <div class="flex justify-end gap-2 mt-5">
        <button id="modalCancel" class="px-4 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 text-sm text-gray-300 transition">取消</button>
        <button id="modalConfirm" class="px-4 py-2 rounded-lg ${confirmClass} text-white text-sm font-medium transition">${escapeHtml(confirmText)}</button>
      </div>
    </div>
  `;
}

function inputField(id, label, opts = {}) {
  const { type = 'text', value = '', placeholder = '', rows, mono, multiple, size, accept, step } = opts;
  const eid = escapeHtml(id);
  const elabel = escapeHtml(label);
  const eplaceholder = escapeHtml(placeholder);
  if (rows) {
    return `<div><label class="text-xs text-gray-400 mb-1 block">${elabel}</label><textarea id="${eid}" rows="${rows}" class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent resize-none${mono ? ' font-mono' : ''}" placeholder="${eplaceholder}">${escapeHtml(value)}</textarea></div>`;
  }
  if (multiple) {
    return `<div><label class="text-xs text-gray-400 mb-1 block">${elabel}</label><select id="${eid}" multiple class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" size="${size || 4}">${value}</select></div>`;
  }
  if (type === 'select') {
    return `<div><label class="text-xs text-gray-400 mb-1 block">${elabel}</label><select id="${eid}" class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">${value}</select></div>`;
  }
  if (type === 'file') {
    return `<div><label class="text-xs text-gray-400 mb-1 block">${elabel}</label><input id="${eid}" type="file" accept="${accept || 'image/*,video/*'}" class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200" /></div>`;
  }
  return `<div><label class="text-xs text-gray-400 mb-1 block">${elabel}</label><input id="${eid}" type="${type}" value="${escapeHtml(value)}" class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" placeholder="${eplaceholder}"${step ? ` step="${step}"` : ''} /></div>`;
}

function gridRow(fields) {
  return `<div class="grid grid-cols-2 gap-3">${fields.join('')}</div>`;
}

export { $, $$, emptyState, modalShell, inputField, gridRow };