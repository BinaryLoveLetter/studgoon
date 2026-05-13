import { getCurrentProject, openModal, closeModal, openConfirmModal } from '../state.js';
import { showToast, handleActionError } from '../utils.js';
import { showLoading, hideLoading } from '../render/skeleton.js';
import {
  getComicPages, setComicPages, getSelectedPageId, setSelectedPageId,
  getSelectedPanelId, setSelectedPanelId, renderComicView, renderComicPreview,
} from '../comic/comicEditor.js';
import {
  createComicPage, createComicPanel, createDialogueBubble,
  getPanelLayouts,
} from '../comic/comicConfig.js';
import { buildProductionComicPages } from '../pipeline/ProductionComicDelivery.js';

function _findSelectedPage() {
  const pages = getComicPages();
  return { pages, page: pages.find(p => p.id === getSelectedPageId()) };
}

function _findSelectedPanel() {
  const { pages, page } = _findSelectedPage();
  if (!page) return { pages, page: null, panel: null };
  return { pages, page, panel: page.panels.find(p => p.id === getSelectedPanelId()) };
}

export function handleComicAddPage() {
  const proj = getCurrentProject();
  if (!proj) { showToast('请先选择项目', false); return; }

  const allPanels = (proj.storyboards || []).flatMap(sb => sb.panels || []);
  const usedPanelIds = getComicPages().flatMap(p => p.panels.map(cp => cp.storyboardPanelId));
  const unusedPanels = allPanels.filter(p => !usedPanelIds.includes(p.id));

  const page = createComicPage('4-grid', unusedPanels.length > 0
    ? unusedPanels.slice(0, 4).map(p => ({
        id: p.id,
        imageUrl: '',
        description: p.description,
        prompt: p.prompt,
        duration: p.duration,
        bubbles: [],
      }))
    : []
  );

  const pages = getComicPages();
  pages.push(page);
  setComicPages(pages);
  setSelectedPageId(page.id);
  setSelectedPanelId(null);
  renderComicView();
  showToast('✓ 漫剧页已创建');
}

export function handleComicAutoLayout() {
  const proj = getCurrentProject();
  if (!proj) { showToast('请先选择项目', false); return; }

  const existingPages = getComicPages();
  if (existingPages.length > 0) {
    const hasEdits = existingPages.some(p => p.panels.some(cp => cp.bubbles.length > 0 || cp.imageUrl));
    if (hasEdits) {
      openConfirmModal('自动排版将覆盖当前漫剧页的编辑内容，是否继续？', () => {
        _doAutoLayout();
      });
      return;
    }
  }
  _doAutoLayout();

  function _doAutoLayout() {
    const allPanels = proj.storyboards?.flatMap(sb => sb.panels || []) || [];
    if (allPanels.length === 0) {
      showToast('当前项目没有分镜数据，请先生成分镜', false);
      return;
    }

    const rawPages = buildProductionComicPages(proj);
    if (rawPages.length === 0) {
      showToast('排版失败', false);
      return;
    }

    setComicPages(rawPages);
    setSelectedPageId(rawPages[0]?.id || null);
    setSelectedPanelId(null);
    renderComicView();
    showToast(`✓ 智能排版完成，共 ${rawPages.length} 页`);
  }
}

export function handleComicSelectPage(e, target) {
  const pageId = target.dataset.pageId;
  if (!pageId) return;
  setSelectedPageId(pageId);
  setSelectedPanelId(null);
  renderComicView();
}

export function handleComicSelectPanel(e, target) {
  const panel = target.closest('[data-comic-panel-id]');
  if (!panel) return;
  setSelectedPanelId(panel.dataset.comicPanelId);
  renderComicView();
}

export function handleComicChangeLayout(e, target) {
  const layoutId = target.dataset.layout;
  if (!layoutId) return;

  const { pages, page } = _findSelectedPage();
  if (!page) return;

  const layout = getPanelLayouts()[layoutId];
  if (!layout) return;

  page.layoutId = layoutId;
  page.layout = layout;

  let maxPanels = layout.cols * layout.rows;
  if (layoutId === 'manga-L' || layoutId === 'manga-T') maxPanels = 3;

  while (page.panels.length > maxPanels) {
    page.panels.pop();
  }
  while (page.panels.length < maxPanels) {
    page.panels.push(createComicPanel({}, page.panels.length, layout));
  }

  setComicPages(pages);
  renderComicView();
}

export function handleComicChangeFont(e, target) {
  const fontId = target.value;
  const { pages, page } = _findSelectedPage();
  if (!page) return;

  page.fontId = fontId;
  setComicPages(pages);
  renderComicView();
}

export function handleComicChangeBorder(e, target) {
  const width = parseInt(target.value, 10);
  const { pages, page } = _findSelectedPage();
  if (!page) return;

  page.borderWidth = width;
  setComicPages(pages);
  renderComicView();
}

export function handleComicChangeGap(e, target) {
  const gap = parseInt(target.value, 10);
  const { pages, page } = _findSelectedPage();
  if (!page) return;

  page.gap = gap;
  setComicPages(pages);
  renderComicView();
}

export function handleComicAddBubble() {
  const { pages, page, panel } = _findSelectedPanel();
  if (!page || !panel) { showToast('请先选择一个分格', false); return; }

  panel.bubbles.push(createDialogueBubble({ type: 'subtitle', position: 'bottom' }));
  setComicPages(pages);
  renderComicView();
  showToast('✓ 字幕已添加');
}

export function handleComicDeletePanel() {
  const { pages, page } = _findSelectedPage();
  if (!page) return;

  const panelIdx = page.panels.findIndex(p => p.id === getSelectedPanelId());
  if (panelIdx === -1) return;

  page.panels.splice(panelIdx, 1);
  page.panels.forEach((p, i) => p.order = i + 1);
  setSelectedPanelId(null);
  setComicPages(pages);
  renderComicView();
  showToast('✓ 分格已删除');
}

export function handleComicBubbleTypeChange(e, target) {
  const bubbleId = target.dataset.bubbleId;
  const type = target.value;
  updateBubble(bubbleId, { type });
}

export function handleComicBubbleCharChange(e, target) {
  const bubbleId = target.dataset.bubbleId;
  const charId = target.value;
  const proj = getCurrentProject();
  const ch = proj?.characters?.find(c => c.id === charId);
  updateBubble(bubbleId, { characterId: charId, characterName: ch?.name || '' });
}

export function handleComicBubblePosChange(e, target) {
  const bubbleId = target.dataset.bubbleId;
  const position = target.value;
  updateBubble(bubbleId, { position });
}

export function handleComicBubbleTextChange(e, target) {
  const bubbleId = target.dataset.bubbleId;
  const text = target.value;
  updateBubble(bubbleId, { text }, false);
}

export function handleComicBubbleDelete(e, target) {
  const bubbleId = target.dataset.bubbleId;
  const { pages, page } = _findSelectedPage();
  if (!page) return;

  for (const panel of page.panels) {
    const idx = panel.bubbles.findIndex(b => b.id === bubbleId);
    if (idx !== -1) {
      panel.bubbles.splice(idx, 1);
      break;
    }
  }

  setComicPages(pages);
  renderComicView();
  showToast('✓ 文本已删除');
}

export function handleComicPanelDescChange(e, target) {
  const { pages, page, panel } = _findSelectedPanel();
  if (!page || !panel) return;
  panel.description = target.value;
  setComicPages(pages);
}

export function handleComicPanelPromptChange(e, target) {
  const { pages, page, panel } = _findSelectedPanel();
  if (!page || !panel) return;
  panel.prompt = target.value;
  setComicPages(pages);
}

export function handleComicPreview() {
  const previewHtml = renderComicPreview();
  if (!previewHtml) {
    showToast('没有漫剧页可预览', false);
    return;
  }

  let overlay = document.getElementById('comicPreviewOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'comicPreviewOverlay';
    document.body.appendChild(overlay);
  }

  overlay.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-start justify-center bg-black/80 backdrop-blur-sm overflow-y-auto py-8">
      <div class="w-full max-w-3xl">
        <div class="flex justify-end mb-4">
          <button id="btnComicPreviewClose" class="px-4 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 text-gray-300 text-sm transition">✕ 关闭预览</button>
        </div>
        ${previewHtml}
      </div>
    </div>
  `;
}

export function handleComicPreviewClose() {
  const overlay = document.getElementById('comicPreviewOverlay');
  if (overlay) overlay.remove();
}

function updateBubble(bubbleId, updates, reRender = true) {
  const { pages, page } = _findSelectedPage();
  if (!page) return;

  for (const panel of page.panels) {
    const bubble = panel.bubbles.find(b => b.id === bubbleId);
    if (bubble) {
      Object.assign(bubble, updates);
      break;
    }
  }

  setComicPages(pages);
  if (reRender) renderComicView();
}

export async function handleComicExportPNG() {
  const pages = getComicPages();
  if (!pages.length) { showToast('没有漫剧页可导出', false); return; }

  showLoading('📷 正在渲染高清PNG…');
  try {
    const pageIndex = pages.findIndex(p => p.id === getSelectedPageId());
    const { exportComicAsImage } = await import('../comic/comicExport.js');
    await exportComicAsImage(pageIndex >= 0 ? pageIndex : 0);
    hideLoading();
    showToast('✓ PNG导出成功');
  } catch (err) {
    handleActionError(err, '导出失败', { hideLoadingFn: hideLoading });
  }
}

export async function handleComicExportPDF() {
  const pages = getComicPages();
  if (!pages.length) { showToast('没有漫剧页可导出', false); return; }

  showLoading('📄 正在渲染PDF…');
  try {
    const { exportComicAsPDF } = await import('../comic/comicExport.js');
    await exportComicAsPDF();
    hideLoading();
    showToast('✓ PDF导出成功');
  } catch (err) {
    handleActionError(err, '导出失败', { hideLoadingFn: hideLoading });
  }
}

export async function handleComicExportAllPNG() {
  const pages = getComicPages();
  if (!pages.length) { showToast('没有漫剧页可导出', false); return; }

  showToast('📷 正在批量导出所有页面...');
  try {
    const { exportAllComicPages } = await import('../comic/comicExport.js');
    const results = await exportAllComicPages();
    for (const { blob, name } of results) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
    showToast(`✓ 已导出 ${results.length} 页PNG`);
  } catch (err) {
    handleActionError(err, '导出失败');
  }
}

export async function handleComicThumbnailGrid() {
  const mod = await import('../comic/comicEditor.js');
  const container = document.getElementById('comicEditorArea');
  if (!container || !mod.renderComicThumbnailGrid) return;

  const html = mod.renderComicThumbnailGrid();
  container.innerHTML = html;
  showToast('🗂 缩略图总览模式，点击缩略图跳转对应页');
}

export async function handleComicExportConfirmPrep() {
  const mod = await import('../comic/comicEditor.js');
  if (!mod.renderComicExportConfirm) return;
  const html = mod.renderComicExportConfirm();
  const overlay = document.createElement('div');
  overlay.id = 'comicExportConfirmOverlay';
  overlay.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/60';
  overlay.innerHTML = `<div class="max-w-sm w-full mx-4">${html}</div>`;
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove();
  });
  document.body.appendChild(overlay);
}

export function handleComicExportConfirm() {
  const overlay = document.getElementById('comicExportConfirmOverlay');
  if (overlay) overlay.remove();
  handleComicExportAllPNG();
}

export function handleComicExportCancel() {
  const overlay = document.getElementById('comicExportConfirmOverlay');
  if (overlay) overlay.remove();
}
