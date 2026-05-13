import { getCurrentProject, getData } from '../state.js';
import { saveData } from '../data.js';
import { escapeHtml } from '../utils.js';
import { $, emptyState } from '../render/renderUtils.js';
import {
  getPanelLayouts, getBubbleTypes, getBubblePositions, getComicFonts,
  getLayoutCSS, getPanelGridArea, getBubbleCSS,
} from './comicConfig.js';
import { buildProductionComicPages } from '../pipeline/ProductionComicDelivery.js';

let comicPages = [];
let comicProjectId = null;
let selectedPageId = null;
let selectedPanelId = null;
let editingBubbleId = null;

export function getComicPages() { return comicPages; }
export function setComicPages(pages, options = {}) {
  comicPages = Array.isArray(pages) ? pages : [];
  const proj = getCurrentProject();
  if (proj) {
    comicProjectId = proj.id;
    proj.comicPages = comicPages;
    if (options.persist !== false) {
      saveData(getData());
    }
  }
}
export function getSelectedPageId() { return selectedPageId; }
export function setSelectedPageId(id) { selectedPageId = id; }
export function getSelectedPanelId() { return selectedPanelId; }
export function setSelectedPanelId(id) { selectedPanelId = id; }

export function initComicPagesFromProject() {
  const proj = getCurrentProject();
  if (!proj || !proj.storyboards || proj.storyboards.length === 0) {
    comicPages = [];
    comicProjectId = proj?.id || null;
    return;
  }

  comicProjectId = proj.id;

  if (Array.isArray(proj.comicPages) && proj.comicPages.length > 0) {
    comicPages = proj.comicPages;
  } else {
    comicPages = buildProductionComicPages(proj);
    if (comicPages.length > 0) {
      proj.comicPages = comicPages;
      saveData(getData());
    }
  }

  if (comicPages.length > 0) {
    selectedPageId = comicPages.some(page => page.id === selectedPageId) ? selectedPageId : comicPages[0].id;
  }
}

export function renderComicView() {
  const proj = getCurrentProject();
  const container = $('#mainContent');
  if (!proj) {
    container.innerHTML = '<div class="text-center text-gray-500 py-12">请先选择项目</div>';
    return;
  }

  if (comicProjectId !== proj.id || comicPages.length === 0) {
    initComicPagesFromProject();
  }

  let html = `
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-xl font-bold">漫剧编辑器</h2>
      <div class="flex items-center gap-2">
        <button id="btnComicAddPage" class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          新建漫剧页
        </button>
        <button id="btnComicAutoLayout" class="px-4 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-sm text-emerald-400 transition">
          ⚡ 自动排版
        </button>
        <button id="btnComicPreview" class="px-4 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 text-sm text-gray-300 transition">
          👁 预览
        </button>
        <button id="btnComicThumbnailGrid" class="px-4 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 text-sm text-gray-300 transition">
          🗂 缩略图
        </button>
        <button id="btnComicExportPNG" class="px-4 py-2 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 text-sm text-violet-400 transition">
          📷 导出PNG
        </button>
        <button id="btnComicExportPDF" class="px-4 py-2 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 text-sm text-amber-400 transition">
          📄 导出PDF
        </button>
      </div>
    </div>
  `;

  if (comicPages.length === 0) {
    html += emptyState({
      icon: '🖼',
      title: '暂无漫剧页',
      desc: '创建漫剧页将分镜转换为漫画分格布局，支持拖拽排版、字幕/旁白叠加',
      actions: [
        { label: '+ 新建漫剧页', id: 'btnComicAddPageEmpty' },
        { label: '⚡ 自动排版', id: 'btnComicAutoLayoutEmpty' },
      ],
    });
  } else {
    html += renderComicToolbar();
    html += renderComicPagesList();
    html += renderComicEditor();
  }

  container.innerHTML = html;

  initPageSortable();
}

function initPageSortable() {
  const listEl = document.getElementById('comicPagesList');
  if (!listEl) return;

  import('../utils/sortable.js').then(({ makeSortable }) => {
    makeSortable(listEl, {
      handle: '[data-drag-handle]',
      item: '[data-drag-item]',
      axis: 'x',
      onReorder: (ids) => {
        const pages = getComicPages();
        const reordered = ids.map(id => pages.find(p => p.id === id)).filter(Boolean);
        setComicPages(reordered);
      },
    });
  }).catch(() => {});
}

function renderComicToolbar() {
  const layouts = getPanelLayouts();
  const fonts = getComicFonts();
  const currentPage = comicPages.find(p => p.id === selectedPageId);

  return `
    <div class="glass rounded-xl p-3 mb-4 flex items-center gap-4 flex-wrap">
      <div class="flex items-center gap-2">
        <span class="text-xs text-gray-400">布局:</span>
        <div class="flex gap-1">
          ${Object.entries(layouts).map(([id, l]) => `
            <button class="comic-layout-btn px-2 py-1 rounded text-xs transition ${currentPage?.layoutId === id ? 'bg-accent text-white' : 'bg-bg-700 text-gray-400 hover:text-gray-200'}" data-layout="${id}" title="${l.name}">
              ${l.icon}
            </button>
          `).join('')}
        </div>
      </div>
      <div class="w-px h-6 bg-line"></div>
      <div class="flex items-center gap-2">
        <span class="text-xs text-gray-400">字体:</span>
        <select id="comicFontSelect" class="bg-bg-700 border border-line rounded px-2 py-1 text-xs text-gray-200">
          ${fonts.map(f => `<option value="${f.id}" ${currentPage?.fontId === f.id ? 'selected' : ''}>${f.name}</option>`).join('')}
        </select>
      </div>
      <div class="w-px h-6 bg-line"></div>
      <div class="flex items-center gap-2">
        <span class="text-xs text-gray-400">边框:</span>
        <input id="comicBorderWidth" type="range" min="1" max="8" value="${currentPage?.borderWidth || 3}" class="w-16 accent-accent" />
      </div>
      <div class="w-px h-6 bg-line"></div>
      <div class="flex items-center gap-2">
        <span class="text-xs text-gray-400">间距:</span>
        <input id="comicGap" type="range" min="0" max="12" value="${currentPage?.gap || 4}" class="w-16 accent-accent" />
      </div>
    </div>
  `;
}

function renderComicPagesList() {
  return `
    <div class="flex gap-2 mb-4 overflow-x-auto pb-2" id="comicPagesList">
      ${comicPages.map((page, i) => `
        <div class="flex-shrink-0 flex items-center gap-1" data-drag-item="${page.id}">
          <span class="cursor-grab active:cursor-grabbing text-gray-600 hover:text-gray-400 text-xs px-1" data-drag-handle title="拖拽排序">⠿</span>
          <button class="comic-page-tab px-3 py-2 rounded-lg text-xs font-medium transition ${page.id === selectedPageId ? 'bg-accent text-white' : 'bg-bg-700 text-gray-400 hover:text-gray-200'}" data-page-id="${page.id}">
            P${i + 1}
            <span class="ml-1 text-[11px] opacity-60">(${page.panels.length}格)</span>
          </button>
        </div>
      `).join('')}
    </div>
  `;
}

function renderComicEditor() {
  const page = comicPages.find(p => p.id === selectedPageId);
  if (!page) return '<div class="text-center text-gray-500 py-8">请选择漫剧页</div>';

  const layoutCSS = getLayoutCSS(page.layoutId);
  const layoutStyle = Object.entries(layoutCSS).map(([k, v]) => `${k.replace(/([A-Z])/g, '-$1').toLowerCase()}:${v}`).join(';');
  const font = getComicFonts().find(f => f.id === page.fontId) || getComicFonts()[0];

  return `
    <div class="glass rounded-xl p-4 mb-4">
      <div class="comic-page-container mx-auto" style="max-width:800px; aspect-ratio:3/4; background:${page.backgroundColor}; border:${page.borderWidth}px solid ${page.borderColor}; border-radius:8px; padding:${page.padding}px; ${layoutStyle}; font-family:${font.family};">
        ${page.panels.map((panel, i) => renderComicPanel(panel, i, page)).join('')}
      </div>
    </div>
    ${selectedPanelId ? renderPanelEditor(page) : ''}
  `;
}

function renderComicPanel(panel, index, page) {
  const gridArea = getPanelGridArea(page.layoutId, index);
  const areaStyle = gridArea ? `grid-area:${gridArea};` : '';
  const hasImage = !!panel.imageUrl;
  const bubblesHtml = panel.bubbles.map(b => renderBubble(b)).join('');

  return `
    <div class="comic-panel relative overflow-hidden rounded cursor-pointer transition hover:ring-2 hover:ring-accent/50 ${panel.id === selectedPanelId ? 'ring-2 ring-accent' : ''}"
         style="background:linear-gradient(135deg, #1d222d, #11141b); min-height:80px; ${areaStyle}"
         data-comic-panel-id="${panel.id}">
      ${hasImage
        ? `<img src="${escapeHtml(panel.imageUrl)}" class="w-full h-full object-cover" alt="" loading="lazy" />`
        : `<div class="w-full h-full flex flex-col items-center justify-center p-2">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5" opacity="0.2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
            <span class="text-[11px] text-gray-600 mt-1">#${panel.order}</span>
          </div>`
      }
      ${bubblesHtml}
      <div class="absolute bottom-1 left-1 flex gap-1">
        <span class="text-[8px] px-1 py-0.5 rounded bg-black/60 text-gray-300">${panel.duration || 3}s</span>
      </div>
    </div>
  `;
}

function renderBubble(bubble) {
  const css = getBubbleCSS(bubble);
  const cssStr = Object.entries(css).map(([k, v]) => `${k.replace(/([A-Z])/g, '-$1').toLowerCase()}:${v}`).join(';');
  const type = getBubbleTypes()[bubble.type] || getBubbleTypes().subtitle;
  const nameTag = bubble.characterName
    ? `<span style="font-size:10px;font-weight:bold;display:block;margin-bottom:2px;opacity:0.6;">${escapeHtml(bubble.characterName)}</span>`
    : '';

  return `
    <div class="comic-text-overlay" style="${cssStr}" data-bubble-id="${bubble.id}">
      ${nameTag}
      ${escapeHtml(bubble.text)}
    </div>
  `;
}

function renderPanelEditor(page) {
  const panel = page.panels.find(p => p.id === selectedPanelId);
  if (!panel) return '';

  const proj = getCurrentProject();
  const bubbleTypes = getBubbleTypes();
  const positions = getBubblePositions();

  return `
    <div class="glass rounded-xl p-4">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-semibold">分格编辑 · #${panel.order}</h3>
        <div class="flex items-center gap-2">
          <button id="btnComicAddBubble" class="px-3 py-1.5 rounded-lg bg-accent/20 hover:bg-accent/30 text-xs text-accent transition">+ 添加文本</button>
          <button id="btnComicDeletePanel" class="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs text-rose-400 transition">删除分格</button>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label class="text-xs text-gray-400 mb-1 block">画面描述</label>
          <textarea id="comicPanelDesc" rows="2" class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-accent resize-none">${escapeHtml(panel.description)}</textarea>
        </div>
        <div>
          <label class="text-xs text-gray-400 mb-1 block">提示词</label>
          <textarea id="comicPanelPrompt" rows="2" class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-accent resize-none font-mono">${escapeHtml(panel.prompt)}</textarea>
        </div>
      </div>

      <div class="mb-3">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs text-gray-400">文本叠加 (${panel.bubbles.length})</span>
        </div>
        ${panel.bubbles.length === 0
          ? '<div class="text-xs text-gray-600 py-2 text-center">暂无文本，点击上方按钮添加字幕/旁白/标注</div>'
          : panel.bubbles.map(bubble => renderBubbleEditor(bubble, proj, bubbleTypes, positions)).join('')
        }
      </div>
    </div>
  `;
}

function renderBubbleEditor(bubble, proj, bubbleTypes, positions) {
  const charOptions = (proj?.characters || []).map(c =>
    `<option value="${c.id}" ${c.id === bubble.characterId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`
  ).join('');

  return `
    <div class="bg-bg-800 rounded-lg p-3 mb-2 border border-line/50" data-bubble-editor-id="${bubble.id}">
      <div class="grid grid-cols-3 gap-2 mb-2">
        <div>
          <label class="text-[11px] text-gray-500 mb-0.5 block">类型</label>
          <select class="bubble-type-select w-full bg-bg-700 border border-line rounded px-2 py-1 text-[11px] text-gray-200" data-bubble-id="${bubble.id}">
            ${Object.entries(bubbleTypes).map(([id, t]) =>
              `<option value="${id}" ${id === bubble.type ? 'selected' : ''}>${t.icon} ${t.name}</option>`
            ).join('')}
          </select>
        </div>
        <div>
          <label class="text-[11px] text-gray-500 mb-0.5 block">角色</label>
          <select class="bubble-char-select w-full bg-bg-700 border border-line rounded px-2 py-1 text-[11px] text-gray-200" data-bubble-id="${bubble.id}">
            <option value="">无</option>
            ${charOptions}
          </select>
        </div>
        <div>
          <label class="text-[11px] text-gray-500 mb-0.5 block">位置</label>
          <select class="bubble-pos-select w-full bg-bg-700 border border-line rounded px-2 py-1 text-[11px] text-gray-200" data-bubble-id="${bubble.id}">
            ${positions.map(pos =>
              `<option value="${pos}" ${pos === bubble.position ? 'selected' : ''}>${pos}</option>`
            ).join('')}
          </select>
        </div>
      </div>
      <div class="flex gap-2">
        <textarea class="bubble-text-input flex-1 bg-bg-700 border border-line rounded px-2 py-1 text-[11px] text-gray-200 resize-none" rows="1" data-bubble-id="${bubble.id}" placeholder="输入文本内容...">${escapeHtml(bubble.text)}</textarea>
        <button class="bubble-delete-btn px-2 py-1 rounded hover:bg-red-500/20 text-gray-500 hover:text-rose-400 transition text-xs" data-bubble-id="${bubble.id}" title="删除">✕</button>
      </div>
    </div>
  `;
}

export function renderComicPreview() {
  const proj = getCurrentProject();
  if (!proj || comicPages.length === 0) return '';

  let html = '';
  comicPages.forEach((page, pageIdx) => {
    const layoutCSS = getLayoutCSS(page.layoutId);
    const layoutStyle = Object.entries(layoutCSS).map(([k, v]) => `${k.replace(/([A-Z])/g, '-$1').toLowerCase()}:${v}`).join(';');
    const font = getComicFonts().find(f => f.id === page.fontId) || getComicFonts()[0];

    html += `
      <div class="comic-preview-page mb-6" style="max-width:600px; margin:0 auto; aspect-ratio:3/4; background:${page.backgroundColor}; border:${page.borderWidth}px solid ${page.borderColor}; border-radius:8px; padding:${page.padding}px; ${layoutStyle}; font-family:${font.family};">
        ${page.panels.map((panel, i) => {
          const gridArea = getPanelGridArea(page.layoutId, i);
          const areaStyle = gridArea ? `grid-area:${gridArea};` : '';
          const hasImage = !!panel.imageUrl;
          const bubblesHtml = panel.bubbles.map(b => renderBubble(b)).join('');
          return `
            <div class="relative overflow-hidden" style="background:linear-gradient(135deg, #1d222d, #11141b); min-height:80px; ${areaStyle}">
              ${hasImage
                ? `<img src="${escapeHtml(panel.imageUrl)}" class="w-full h-full object-cover" alt="" />`
                : `<div class="w-full h-full flex items-center justify-center p-2">
                    <span class="text-xs text-gray-600">#${panel.order} ${escapeHtml(panel.description.slice(0, 20))}</span>
                  </div>`
              }
              ${bubblesHtml}
            </div>
          `;
        }).join('')}
      </div>
    `;
  });

  return html;
}

export function renderComicThumbnailGrid() {
  const proj = getCurrentProject();
  if (!proj || comicPages.length === 0) return '';

  const stats = {
    totalPages: comicPages.length,
    totalPanels: comicPages.reduce((sum, p) => sum + (p.panels?.length || 0), 0),
    totalBubbles: comicPages.reduce((sum, p) => sum + (p.panels?.reduce((s, pan) => s + (pan.bubbles?.length || 0), 0) || 0), 0),
    pagesWithImages: comicPages.filter(p => p.panels?.some(pan => !!pan.imageUrl)).length,
  };

  let html = `
    <div class="mb-4 p-3 rounded-lg bg-bg-700/40 border border-line/20">
      <div class="flex items-center gap-4 text-[11px]">
        <span class="text-gray-400">📖 ${stats.totalPages} 页</span>
        <span class="text-gray-400">🖼 ${stats.totalPanels} 分格</span>
        <span class="text-gray-400">💬 ${stats.totalBubbles} 气泡</span>
        <span class="text-gray-400">🖼 ${stats.pagesWithImages}/${stats.totalPages} 有素材</span>
      </div>
    </div>
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
  `;

  comicPages.forEach((page, pageIdx) => {
    const layoutCSS = getLayoutCSS(page.layoutId);
    const font = getComicFonts().find(f => f.id === page.fontId) || getComicFonts()[0];
    const firstImage = page.panels?.find(p => !!p.imageUrl)?.imageUrl || '';

    html += `
      <div class="group cursor-pointer rounded-lg border border-line/30 bg-bg-700/30 hover:border-accent/40 hover:bg-bg-700/50 transition overflow-hidden"
        data-comic-page-id="${escapeHtml(page.id)}" onclick="document.getElementById('comicPage_${escapeHtml(page.id)}')?.scrollIntoView({behavior:'smooth',block:'center'})">
        <div class="aspect-[3/4] relative overflow-hidden bg-bg-900">
          ${firstImage
            ? `<img src="${escapeHtml(firstImage)}" class="w-full h-full object-cover opacity-70 group-hover:opacity-90 transition" alt="" />`
            : `<div class="w-full h-full flex items-center justify-center text-3xl text-gray-700">🖼</div>`
          }
          <div class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
          <div class="absolute bottom-1.5 left-1.5 right-1.5">
            <div class="text-[10px] text-gray-300 font-medium truncate">第${pageIdx + 1}页</div>
            <div class="text-[9px] text-gray-500">${page.panels?.length || 0} 格 · ${page.layoutId || '默认'}</div>
          </div>
        </div>
      </div>
    `;
  });

  html += `</div>
    <div class="mt-4 flex items-center gap-2">
      <button id="btnComicThumbnailBack" class="px-3 py-1.5 rounded-lg bg-bg-700 hover:bg-bg-600 text-xs text-gray-300 transition">← 返回编辑</button>
    </div>
  `;
  return html;
}

export function renderComicExportConfirm() {
  const proj = getCurrentProject();
  if (!proj || comicPages.length === 0) return '';

  const stats = {
    totalPages: comicPages.length,
    totalPanels: comicPages.reduce((sum, p) => sum + (p.panels?.length || 0), 0),
    totalBubbles: comicPages.reduce((sum, p) => sum + (p.panels?.reduce((s, pan) => s + (pan.bubbles?.length || 0), 0) || 0), 0),
    emptyPanels: comicPages.reduce((sum, p) => sum + (p.panels?.filter(pan => !pan.imageUrl).length || 0), 0),
  };

  const warnings = [];
  if (stats.emptyPanels > 0) warnings.push(`${stats.emptyPanels} 个分格缺少素材图`);
  if (stats.totalBubbles === 0) warnings.push('没有添加任何气泡/对白');

  return `
    <div class="p-4 rounded-xl bg-bg-700/40 border border-line/20">
      <h3 class="text-sm font-semibold mb-3">📦 导出确认</h3>
      <div class="grid grid-cols-3 gap-2 text-center text-[11px] mb-3">
        <div class="rounded bg-bg-800 p-2">
          <div class="text-lg">${stats.totalPages}</div>
          <div class="text-gray-500">页数</div>
        </div>
        <div class="rounded bg-bg-800 p-2">
          <div class="text-lg">${stats.totalPanels}</div>
          <div class="text-gray-500">分格</div>
        </div>
        <div class="rounded bg-bg-800 p-2">
          <div class="text-lg">${stats.totalBubbles}</div>
          <div class="text-gray-500">对白</div>
        </div>
      </div>
      ${warnings.length > 0 ? `
        <div class="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 mb-3">
          ${warnings.map(w => `<div class="text-[11px] text-amber-400">⚠ ${w}</div>`).join('')}
        </div>
      ` : ''}
      <div class="flex items-center gap-2 text-[10px] text-gray-500 mb-3">
        <span>导出格式包含全部 ${stats.totalPages} 页漫剧，建议导出前先预览确认</span>
      </div>
      <div class="flex items-center gap-2">
        <button id="btnComicExportConfirm" class="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-medium transition">确认导出</button>
        <button id="btnComicExportCancel" class="px-4 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 text-xs text-gray-300 transition">取消</button>
      </div>
    </div>
  `;
}
