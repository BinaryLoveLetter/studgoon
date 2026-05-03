import { getCurrentProject, getPromptTemplates } from '../state.js';
import { escapeHtml } from '../utils.js';
import { $, emptyState } from './renderCommon.js';

export function renderTemplateView() {
  const proj = getCurrentProject();
  const container = $('#mainContent');
  if (!container) return;
  if (!proj) { container.innerHTML = '<div class="text-center text-gray-500 py-12">请先选择项目</div>'; return; }

  const templates = getPromptTemplates();

  let html = `
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-xl font-bold">提示词模板</h2>
      <button id="btnAddTemplate" class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        新建模板
      </button>
    </div>
    <div class="text-sm text-gray-400 mb-4">模板会追加到基础提示词后面，快速统一风格和质量参数。</div>
  `;

  if (templates.length === 0) {
    html += emptyState({ icon: '📋', title: '暂无提示词模板', desc: '模板可以快速统一风格和质量参数，追加到基础提示词后面使用。示例：创建"电影质感"模板，后缀填 masterpiece, cinematic lighting, 8k', actions: [{ label: '+ 新建模板', id: 'btnAddTemplateEmpty' }] });
  } else {
    html += '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">';
    templates.forEach((t, idx) => {
      html += `
        <div class="glass rounded-xl p-4 border border-line hover:border-accent/40 transition group slide-in-up stagger-${Math.min(idx % 6 + 1, 5)}">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-base font-semibold text-gray-100">${escapeHtml(t.name)}</h3>
            <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
              <button class="template-edit-btn p-1 rounded hover:bg-accent/20 text-gray-500 hover:text-accent transition" data-template-id="${t.id}" title="编辑模板">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button class="template-delete-btn p-1 rounded hover:bg-red-500/20 text-gray-500 hover:text-rose-400 transition" data-template-id="${t.id}" title="删除模板">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>
          ${t.category ? `<span class="badge bg-accent/20 text-accent border-accent/30 mb-2">${escapeHtml(t.category)}</span>` : ''}
          <div class="bg-bg-700/50 rounded-lg p-3 border border-line/50">
            <div class="text-[11px] text-gray-500 uppercase tracking-wider mb-1">提示词后缀</div>
            <p class="text-xs text-gray-300 font-mono line-clamp-4">${escapeHtml(t.suffix || '')}</p>
          </div>
          ${t.negSuffix ? `<div class="bg-bg-700/50 rounded-lg p-3 border border-line/50 mt-2">
            <div class="text-[11px] text-gray-500 uppercase tracking-wider mb-1">反向提示词</div>
            <p class="text-xs text-gray-300 font-mono line-clamp-2">${escapeHtml(t.negSuffix)}</p>
          </div>` : ''}
          <div class="flex items-center gap-2 mt-3 text-[11px] text-gray-500">
            ${t.defaultModel ? `<span>模型: ${escapeHtml(t.defaultModel)}</span>` : ''}
            ${t.defaultSize ? `<span>尺寸: ${escapeHtml(t.defaultSize)}</span>` : ''}
            ${t.defaultCfg ? `<span>CFG: ${escapeHtml(String(t.defaultCfg))}</span>` : ''}
          </div>
        </div>
      `;
    });
    html += '</div>';
  }

  container.innerHTML = html;
}
