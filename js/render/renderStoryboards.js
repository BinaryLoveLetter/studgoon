import { getCurrentProject, getProjectComments, getProjectVersions } from '../state.js';
import { escapeHtml } from '../utils.js';
import { $, emptyState } from './renderCommon.js';

export function renderStoryboardView() {
  const proj = getCurrentProject();
  const container = $('#mainContent');
  if (!proj) { container.innerHTML = '<div class="text-center text-gray-500 py-12">请先选择项目</div>'; return; }
  const comments = getProjectComments();
  const versions = getProjectVersions();

  let html = `
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-xl font-bold">分镜板</h2>
      <button id="btnAddStoryboard" class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        新建分镜板
      </button>
    </div>
    <div class="mb-4 text-xs text-gray-400">工作室协作：评论 ${comments.length} 条 · 版本快照 ${versions.length} 个</div>
  `;

  if (proj.storyboards.length === 0) {
    html += emptyState({ icon: '🎬', title: '暂无分镜板', desc: '创建分镜板将剧本拆解为可视化画面，或前往「⚡ 工作台」AI 自动生成分镜', actions: [{ label: '+ 新建分镜板', id: 'btnNewStoryboardEmpty' }] });
  } else {
    proj.storyboards.forEach((sb, sbIdx) => {
      const script = proj.scripts.find(s => s.id === sb.scriptId);
      html += `
        <div class="glass rounded-xl p-4 mb-4 slide-in-up stagger-${Math.min(sbIdx + 1, 5)}">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-lg font-semibold">分镜板${script ? ` — ${escapeHtml(script.title)}` : ''}</h3>
            <div class="flex items-center gap-2">
              <button class="btn-add-panel px-3 py-1.5 rounded-lg bg-bg-700 hover:bg-bg-600 text-sm text-gray-300 transition" data-sb-id="${sb.id}">+ 添加分镜</button>
              <button class="btn-generate-prompts px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-sm text-emerald-400 transition" data-sb-id="${sb.id}">⚡ 批量生成提示词</button>
              <button class="btn-batch-gen-storyboard px-3 py-1.5 rounded-lg bg-accent/20 hover:bg-accent/30 text-sm text-accent transition">🖼 分镜批量生图</button>
            </div>
          </div>
      `;
      if (sb.panels.length === 0) {
        html += '<div class="text-sm text-gray-500 py-4 text-center">暂无分镜</div>';
      } else {
        html += '<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">';
        sb.panels.forEach(panel => {
          const hasAssets = (panel.assetIds || []).length > 0;
          const hasPrompt = !!panel.prompt;
          html += `
            <div class="glass rounded-lg p-3 border border-line hover:border-accent/40 transition cursor-pointer panel-card" data-sb-id="${sb.id}" data-panel-id="${panel.id}">
              <div class="aspect-video rounded-md mb-2 flex items-center justify-center relative" style="background:linear-gradient(135deg, #1d222d, #11141b)">
                ${hasAssets ? '<div class="absolute top-1 right-1 w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center"><svg width="8" height="8" viewBox="0 0 24 24" fill="white" stroke="none"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg></div>' : ''}
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5" opacity="0.3"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
                <div class="absolute bottom-1 left-1 flex gap-1">
                  <span class="text-[9px] px-1 py-0.5 rounded bg-black/50 text-gray-300">${panel.duration || 3}s</span>
                  ${panel.transition ? `<span class="text-[9px] px-1 py-0.5 rounded bg-black/50 text-gray-400">${escapeHtml(panel.transition)}</span>` : ''}
                </div>
              </div>
              <div class="flex items-center gap-1 mb-1">
                <span class="badge text-[10px] bg-accent/20 text-accent border-accent/30">#${panel.order}</span>
                <span class="text-[11px] text-gray-400">${escapeHtml(panel.cameraAngle || '')}</span>
                ${!hasPrompt ? '<span class="text-[9px] px-1 py-0.5 rounded bg-amber-500/20 text-amber-400 ml-auto">缺提示词</span>' : ''}
              </div>
              <p class="text-xs text-gray-300 line-clamp-2">${escapeHtml(panel.description)}</p>
              ${panel.prompt ? `<p class="text-[10px] text-gray-500 mt-1 line-clamp-2 font-mono">${escapeHtml(panel.prompt.slice(0, 80))}${panel.prompt.length > 80 ? '...' : ''}</p>` : ''}
              <div class="flex items-center gap-1 mt-2">
                ${panel.characterIds.map(cid => {
                  const ch = proj.characters.find(c => c.id === cid);
                  return ch ? `<span class="text-[9px] px-1.5 py-0.5 rounded bg-bg-600 text-gray-400">${escapeHtml(ch.name.slice(0, 2))}</span>` : '';
                }).join('')}
                <button class="btn-copy-panel-prompt ml-auto p-1 rounded hover:bg-accent/20 text-gray-500 hover:text-accent transition" data-panel-prompt="${escapeHtml(panel.prompt || '')}" title="复制提示词">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                </button>
              </div>
            </div>
          `;
        });
        html += '</div>';
      }
      html += '</div>';
    });
  }
  container.innerHTML = html;
}
