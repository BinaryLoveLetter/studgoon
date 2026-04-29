import { getState, getData, getPlanInfo } from '../state.js';
import { escapeHtml } from '../utils.js';
import { renderAssetView, renderCharacterList, renderSeriesSidebar } from './renderAssets.js';
import { renderScriptView } from './renderScripts.js';
import { renderStoryboardView } from './renderStoryboards.js';
import { renderTemplateView } from './renderTemplates.js';
import { renderSeriesView } from './renderSeries.js';
import { renderWorkflowView } from './renderWorkflow.js';
import { renderModal } from './renderModal.js';
import { renderComicView } from '../comic/comicEditor.js';

const $ = sel => document.querySelector(sel);
const $$ = sel => document.querySelectorAll(sel);

function modalShell(title, bodyHtml, confirmText = '创建', confirmClass = 'bg-accent hover:bg-accent-hover') {
  return `
    <div class="p-6">
      <h3 class="text-lg font-semibold mb-4">${title}</h3>
      <div class="space-y-3">${bodyHtml}</div>
      <div class="flex justify-end gap-2 mt-5">
        <button id="modalCancel" class="px-4 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 text-sm text-gray-300 transition">取消</button>
        <button id="modalConfirm" class="px-4 py-2 rounded-lg ${confirmClass} text-white text-sm font-medium transition">${confirmText}</button>
      </div>
    </div>
  `;
}

function inputField(id, label, opts = {}) {
  const { type = 'text', value = '', placeholder = '', rows, mono, multiple, size, accept, step } = opts;
  if (rows) {
    return `<div><label class="text-xs text-gray-400 mb-1 block">${label}</label><textarea id="${id}" rows="${rows}" class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent resize-none${mono ? ' font-mono' : ''}" placeholder="${placeholder}">${value}</textarea></div>`;
  }
  if (multiple) {
    return `<div><label class="text-xs text-gray-400 mb-1 block">${label}</label><select id="${id}" multiple class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" size="${size || 4}">${value}</select></div>`;
  }
  if (type === 'select') {
    return `<div><label class="text-xs text-gray-400 mb-1 block">${label}</label><select id="${id}" class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">${value}</select></div>`;
  }
  if (type === 'file') {
    return `<div><label class="text-xs text-gray-400 mb-1 block">${label}</label><input id="${id}" type="file" accept="${accept || 'image/*,video/*'}" class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200" /></div>`;
  }
  return `<div><label class="text-xs text-gray-400 mb-1 block">${label}</label><input id="${id}" type="${type}" value="${value}" class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" placeholder="${placeholder}"${step ? ` step="${step}"` : ''} /></div>`;
}

function gridRow(fields) {
  return `<div class="grid grid-cols-2 gap-3">${fields.join('')}</div>`;
}

import { renderAuditPanel } from './renderAudit.js';

export function renderAll() {
  renderProjectSelector();
  renderNavTabs();
  const view = getState().currentView;

  if (view === 'series') {
    renderSeriesSidebar();
  } else {
    renderCharacterList();
    const list = $('#characterList');
    const header = list?.parentElement?.querySelector('.text-xs.font-semibold');
    const newCharBtn = document.getElementById('btnNewChar');
    const deleteBtn = document.getElementById('btnDeleteProject');
    if (header) header.textContent = '角色列表';
    if (newCharBtn) newCharBtn.style.display = '';
    if (deleteBtn) deleteBtn.style.display = '';
  }
  const promptPanel = $('#promptPanel');
  const promptMobile = $('#btnPromptMobile');

  if (view === 'assets') {
    renderAssetView();
    if (promptPanel) promptPanel.style.display = '';
    if (promptMobile) promptMobile.style.display = '';
  } else {
    if (promptPanel) promptPanel.style.display = 'none';
    if (promptMobile) promptMobile.style.display = 'none';
    if (view === 'scripts') renderScriptView();
    else if (view === 'storyboards') renderStoryboardView();
    else if (view === 'comic') renderComicView();
    else if (view === 'templates') renderTemplateView();
    else if (view === 'series') renderSeriesView();
    else if (view === 'workflow') renderWorkflowView();
  }
  renderModal();
  renderAuditPanel();
}

export function renderUsageBar() {
  const el = $('#usageBar');
  if (!el) return;
  const { plan, limits, usage } = getPlanInfo();
  const isPro = plan !== 'free';
  const items = [
    { label: '圣经', used: usage.bibleCount, limit: limits.biblePerMonth },
    { label: '弧线', used: usage.arcCount, limit: limits.arcPerMonth },
    { label: '集数', used: usage.episodeCount, limit: limits.episodesPerMonth },
  ];
  el.innerHTML = `
    <div class="flex items-center justify-between mb-1.5">
      <span class="text-[10px] ${isPro ? 'text-accent' : 'text-gray-500'}">${isPro ? '⭐ 专业版' : '🆓 免费版'}</span>
      ${!isPro ? '<button id="btnUpgradePlan" class="text-[10px] text-accent hover:underline">升级</button>' : ''}
    </div>
    ${items.map(it => {
      const pct = it.limit === -1 ? 0 : Math.min(100, Math.round(it.used / it.limit * 100));
      const color = pct >= 90 ? 'bg-rose-500' : pct >= 60 ? 'bg-amber-500' : 'bg-accent/60';
      return `<div class="flex items-center gap-1.5 mb-1">
        <span class="text-[9px] text-gray-500 w-6">${it.label}</span>
        <div class="flex-1 h-1 rounded-full bg-bg-700 overflow-hidden"><div class="${color} h-full rounded-full transition-all" style="width:${it.limit === -1 ? 0 : pct}%"></div></div>
        <span class="text-[9px] text-gray-500">${it.limit === -1 ? '∞' : it.used + '/' + it.limit}</span>
      </div>`;
    }).join('')}
  `;
}

export function renderProjectSelector() {
  const data = getData();
  const state = getState();
  const sel = $('#projectSelect');
  if (!sel) return;
  sel.innerHTML = data.projects.map(p => {
    const info = [p.genre, p.style, p.duration].filter(Boolean).join(' · ');
    const label = info ? `${p.name}（${info}）` : p.name;
    return `<option value="${p.id}" ${p.id === state.currentProjectId ? 'selected' : ''}>${escapeHtml(label)}</option>`;
  }).join('');
}

export function renderNavTabs() {
  const state = getState();
  $$('.nav-tab').forEach(tab => {
    const v = tab.dataset.view;
    if (v === state.currentView) {
      tab.classList.add('active');
      tab.classList.remove('text-gray-400', 'hover:text-gray-200');
    } else {
      tab.classList.remove('active');
      tab.classList.add('text-gray-400', 'hover:text-gray-200');
    }
  });
}

function emptyState({ icon, title, desc, actions = [] }) {
  const actionsHtml = actions.length
    ? `<div class="flex items-center justify-center gap-3 mt-4">${actions.map(a =>
        `<button class="${a.class || 'px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition'}" ${a.id ? `id="${a.id}"` : ''} ${a.dataAction ? `data-action="${a.dataAction}"` : ''}>${a.label}</button>`
      ).join('')}</div>`
    : '';
  return `<div class="empty-state glass rounded-2xl">
    <div class="empty-state-icon">${icon}</div>
    <div class="empty-state-title">${title}</div>
    <div class="empty-state-desc">${desc}</div>
    ${actionsHtml}
  </div>`;
}

export { $, $$, modalShell, inputField, gridRow, emptyState };
export { renderSkeleton, renderLoadingOverlay, renderInlineLoading, renderProgressSteps, showLoading, hideLoading } from './skeleton.js';
