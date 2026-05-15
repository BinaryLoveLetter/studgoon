import { getState, setView, openModal, closeModal, openConfirmModal, deleteProject, getData, getCurrentProject, setOnChange, setWorkflowStep, restoreWorkflowFromProject, forcePersist } from './state.js';
import { renderAll } from './render.js';
import { showToast, copyText, registerShortcut, initLazyImages, debounce } from './utils.js';
import { IMAGE_TEMPLATES } from './providers/image.js';
import { exportData, initStorage } from './data.js';
import { getTaskQueue } from './automation.js';
import { getBackendConfig } from './backendClient.js';
import { terminateFFmpeg } from './compose.js';
import { toggleAuditMode, runFullAudit } from './audit.js';
import { toggleHelpPanel } from './render/renderHelp.js';
import { syncFromLegacyState, appSignals } from './store/signals.js';
import { getApiConfig } from './api.js';
import {
  saveProductBriefFromForm,
  clearProductTasksForShots,
  downloadUrl,
  downloadTextFile,
  handleProductSaveBrief,
  handleProductDemoBrief,
  handleProductBuildPlan,
  handleProductApplyExample,
  handleProductApplySamplePack,
  handleProductUseSamplePack,
  handleProductCopySamplePackPrompt,
  handleProductAppendStyleCompare,
  handleProductAddShot,
  handleProductAddTemplateShot,
  handleProductUseTemplateLayer,
  handleProductAddTemplateLayerShot,
  queueProductShots,
  handleProductGenerateAll,
  handleProductOptimizePrompts,
  handleProductCopyPromptQualityReport,
  handleProductOneClickClientPack,
  handleProductUseLowCostModel,
  handleProductDownloadClientPack,
  handleProductDownloadClientFacingMd,
  handleProductDownloadInternalReview,
  handleProductOrderSaveInfo,
  handleProductOrderAddNote,
  handleProductCopyQuote,
  handleProductApplyQuoteToOrder,
  handleProductPricingChange,
  handleProductDownloadStorefrontHtml,
  handleProductFlowNext,
  handleProductCopyClientOffer,
  handleProductCopyStorefront,
  handleProductCopyClientConversation,
  handleProductCopyMissingInfo,
  handleProductCopyOrderSimulation,
  handleProductCopyFinalChecklist,
  handleProductQueueRerunPlan,
  handleProductGenerateMissing,
  handleProductQueueQualityReruns,
  handleProductCopyRerunBrief,
  handleProductDownloadAllOutputs,
  handleProductDownloadManifest,
  handleProductExportPortfolioLibrary,
  syncProductPortfolioFilterPanel,
  handleProductPortfolioFilter,
  handleProductCopyAllPrompts,
  handleProductRetryFailedShots,
  handleProductSaveServicePoster,
  handleProductApplyServicePosterTemplate,
  handleProductDownloadServicePoster,
  refreshProductView,
  handlePromoHeroRefreshPreview,
  handlePortfolioToggleCaseMark,
  handlePortfolioCaseUnmark,
  handlePortfolioExportHtml,
  getPrimaryPortfolioCase,
  handlePortfolioExportSnapshotPack,
  handlePortfolioDownloadSnapshotPng,
  handleStressTestDryRun,
  handleStressTestClear,
  handleStressTestLive,
  handleProductGenerateShot,
  handleProductCopyPrompt,
  handleProductDeleteShot,
  handleProductClearReference,
  handleProductReferenceInput,
  handleProductDownloadDeliveryZip,
  handlePromoHeroDownloadPng,
} from './handlers/handlersProductImages.js';

// Handler imports
import { handleDelegatedInput, handleDelegatedChange, handleScanModels, handleFileImport } from './handlers/handlersCommon.js';
import { readFileAsDataURL } from './handlers/handlersUtils.js';
import { handleAssetNewChar, handleAssetNewAsset, handleAssetFullscreen, handleAssetFullscreenClose, handleAssetDownload, handleAssetReplaceMedia, handleAssetUploadToPreview, handleSubmitChar, handleSubmitScene, handleBatchGenCanvas, handleBatchGenStoryboard, handleCharRefImageUpload, handleCharRefImageDelete, handleCharVisualLock, handleCharAppearanceChange, handleExportCharacter, handleImportCharacter, handleGenerateTurnaround, handleGenerateViewAngle, handleGenerateWardrobe, handleCameoVisionScore } from './handlers/handlersAsset.js';
import { handleScriptNew, handleSceneNew, handleStoryboardNew, handlePanelNew, handleGeneratePrompts, handleScriptDelete, handleSceneDelete, handleDialogueAdd, handleDialogueDelete, handleCopyPanelPrompt, handleTemplateNew, handleTemplateEdit, handleTemplateDelete, handleEditScript, handleBatchCopyShots, handleCopyPrompt } from './handlers/handlersScript.js';
import { handleAutoRun, handleWfStepBtn, handleWfLlmConfig, handleGenerateLogline, handleApproveLogline, handleGenerateScript, handleApproveScript, handleExtractAssets, handleApproveAssets, handleGenerateShots, handleApproveShots, handleAddDialogueWf, handleDelDialogueWf, handleDelSceneWf, handleAddSceneWf, handleQuickAction, handleComposeVideo, handleAICritique, handleStyleCheck, runAutoGeneration } from './handlers/handlersWorkflow.js';
import { handleModalConfirm } from './handlers/handlersModal.js';
import { handleImportShortDramaAgentToProject, handleRunShortDramaPipeline, handleRunAgentFullPipeline } from './handlers/handlersShortDramaAgent.js';
import { handleBtnGenBible, handleBtnRegenBible, handleBtnGenArcPlan, handleBtnRegenArcPlan, handleBtnGenSingleEp, handleBtnBatchGenEps, handleBtnOneClickCreate, handleToggleEpDetail, handleDelEpisode, handleEpToStoryboard, handleEpCopyScript, handleEpApprove, handleEpRegen, handleBtnSaveSeriesConfig, handleBtnSaveBible, handleBibleDelItemClick, handleBibleAddItemClick } from './handlers/handlersSeries.js';
import { handleComicAddPage, handleComicAutoLayout, handleComicSelectPage, handleComicSelectPanel, handleComicChangeLayout, handleComicChangeFont, handleComicChangeBorder, handleComicChangeGap, handleComicAddBubble, handleComicDeletePanel, handleComicBubbleTypeChange, handleComicBubbleCharChange, handleComicBubblePosChange, handleComicBubbleTextChange, handleComicBubbleDelete, handleComicPanelDescChange, handleComicPanelPromptChange, handleComicPreview, handleComicPreviewClose, handleComicExportPNG, handleComicExportPDF, handleComicThumbnailGrid, handleComicExportConfirmPrep, handleComicExportConfirm, handleComicExportCancel } from './handlers/handlersComic.js';
import { migrateUnencryptedStorage } from './utils/crypto.js';
import { setupGlobalErrorHandler } from './utils/errorHandler.js';
import { startOnboarding, resetOnboarding } from './utils/onboarding.js';

const $ = sel => document.querySelector(sel);

export function render() {
  renderAll();
  updateUserIndicator();
  requestAnimationFrame(() => initLazyImages());
}

// Phase 15: User state indicator in top bar
export async function updateUserIndicator() {
  const loginBtn = document.getElementById('btnLogin');
  const indicator = document.getElementById('userIndicator');
  const emailEl = document.getElementById('userEmail');
  const planEl = document.getElementById('userPlan');
  if (!loginBtn || !indicator) return;

  const token = localStorage.getItem('studgoon_auth_token');
  if (!token) {
    loginBtn.style.display = '';
    indicator.style.display = 'none';
    return;
  }

  // Try to fetch user info from backend
  try {
    const backendUrl = localStorage.getItem('studgoon_backend_url') || 'http://localhost:8787';
    const resp = await fetch(`${backendUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (resp.ok) {
      const user = await resp.json();
      loginBtn.style.display = 'none';
      indicator.style.display = '';
      if (emailEl) emailEl.textContent = user.email;
      if (planEl) {
        planEl.textContent = user.plan === 'free' ? '🆓 免费版' : user.plan === 'creator' ? '⭐ 创作者' : user.plan === 'studio' ? '💎 工作室' : '🏢 平台';
        planEl.className = `badge text-[10px] ${user.plan === 'free' ? 'badge' : 'badge-purple'}`;
      }
      return;
    }
  } catch (_) { /* backend not reachable */ }

  // Fallback: show logged in without details
  loginBtn.style.display = 'none';
  indicator.style.display = '';
  if (emailEl) emailEl.textContent = '已登录';
  if (planEl) planEl.textContent = '';
}

export function init() {
  setupGlobalErrorHandler();
  migrateUnencryptedStorage().catch(err => console.warn('存储迁移失败:', err));

  // Phase 10: Restore theme preference
  const savedTheme = localStorage.getItem('studgoon_theme');
  if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);

  // Phase 10: Offline indicator — poll backend connectivity every 30s
  let offlineBannerTimer = null;
  const updateOfflineBanner = async () => {
    const banner = document.getElementById('offlineBanner');
    if (!banner) return;
    try {
      const cfg = getBackendConfig();
      if (cfg.backendUrl) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 3000);
        const resp = await fetch(`${cfg.backendUrl.replace(/\/+$/, '')}/api/ws/stats`, { signal: ctrl.signal });
        clearTimeout(timer);
        banner.classList.toggle('hidden', resp.ok);
      } else {
        banner.classList.add('hidden');
      }
    } catch (_) {
      banner.classList.remove('hidden');
    }
  };
  updateOfflineBanner();
  offlineBannerTimer = setInterval(updateOfflineBanner, 30000);

  // Clean up FFmpeg WASM memory on page unload (Issue #8)
  window.addEventListener('beforeunload', () => {
    if (offlineBannerTimer) clearInterval(offlineBannerTimer);
    try { terminateFFmpeg(); } catch (_) {}
  });
  initStorage().then(() => {
    restoreWorkflowFromProject();
    render();
  }).catch(err => {
    console.error('存储初始化失败:', err);
    showToast('存储初始化失败，部分功能可能不可用', false);
    render();
  });
  const debouncedRender = debounce(() => render(), 16);
  setOnChange(() => {
    syncFromLegacyState(getState());
    requestAnimationFrame(debouncedRender);
  });
  bindGlobalEvents();
  bindShortcuts();
  setTimeout(() => startOnboarding(), 800);
}

function bindGlobalEvents() {
  document.addEventListener('click', handleDelegatedClick);
  document.addEventListener('input', handleDelegatedInput);
  document.addEventListener('change', handleDelegatedChange);
  document.addEventListener('change', handleAppDelegatedChange);
  document.addEventListener('keydown', handleGlobalKeydown);
  setupTabKeyboardNav();
  setupModalFocusTrap();
}

// Phase 10: Global keyboard shortcuts
function handleGlobalKeydown(e) {
  // Escape: close modals
  if (e.key === 'Escape' && document.getElementById('modalOverlay')?.classList.contains('hidden') === false) {
    document.getElementById('btnCloseModal')?.click();
    return;
  }

  // Ctrl+Enter: submit current form
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    const activeEl = document.activeElement;
    if (activeEl?.tagName === 'TEXTAREA' || activeEl?.tagName === 'INPUT') {
      const form = activeEl.closest('form') || activeEl.closest('[data-form]');
      if (form) {
        const submitBtn = form.querySelector('button[type="submit"], .btn-submit, [data-submit]');
        if (submitBtn) submitBtn.click();
      }
    }
    return;
  }

  // Ctrl+Z: basic undo for text inputs (browser default is enough, but guard for custom editors)
  if (e.key === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
    const activeEl = document.activeElement;
    if (activeEl?.classList.contains('editable-field')) {
      // Let browser handle default undo for contenteditable
      return;
    }
  }
}

function setupTabKeyboardNav() {
  document.getElementById('mainTablist')?.addEventListener('keydown', (e) => {
    const tabs = Array.from(e.currentTarget.querySelectorAll('[role="tab"]'));
    const idx = tabs.indexOf(document.activeElement);
    if (idx === -1) return;
    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabs.length - 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      tabs[nextIdx].focus();
      tabs[nextIdx].click();
    }
  });
}

function setupModalFocusTrap() {
  document.getElementById('modalOverlay')?.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const modal = document.getElementById('modalContent');
    if (!modal || modal.classList.contains('hidden')) return;
    const focusable = modal.querySelectorAll('button, input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
}

function bindShortcuts() {
  registerShortcut('mod+s', () => {
    forcePersist();
    showToast('数据已保存', 'success');
  });
  registerShortcut('mod+n', () => openModal('new-project'));
  const viewShortcuts = { '1': 'assets', '2': 'scripts', '3': 'storyboards', '4': 'series', '5': 'compose', '0': 'workflow' };
  for (const [key, view] of Object.entries(viewShortcuts)) {
    registerShortcut(key, (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
      setView(view);
    });
  }
  registerShortcut('f2', () => {
    const mode = toggleAuditMode();
    showToast(mode ? '🔍 审计模式已开启' : '审计模式已关闭');
    render();
  });
}

// --- Inline click handlers that stay in app.js ---

function handleBtnToggleSidebar(e, target) {
  const sb = $('#sidebar');
  const opened = sb.classList.contains('ml-0');
  if (opened) {
    sb.classList.remove('ml-0');
    sb.classList.add('-ml-64');
    $('#sidebarMask').classList.add('hidden');
    appSignals.sidebarOpen.value = false;
  } else {
    sb.classList.add('ml-0');
    sb.classList.remove('-ml-64');
    $('#sidebarMask').classList.remove('hidden');
    appSignals.sidebarOpen.value = true;
  }
}

function handleSidebarMask(e, target) {
  $('#sidebar').classList.add('-ml-64');
  $('#sidebar').classList.remove('ml-0');
  $('#sidebarMask').classList.add('hidden');
  appSignals.sidebarOpen.value = false;
}

function handleBtnPromptMobile(e, target) {
  $('#promptSheet').classList.remove('hidden');
}

function handlePromptSheetClose(e, target) {
  $('#promptSheet').classList.add('hidden');
}

function handleBtnCopy(e, target) {
  const text = $('#promptText').textContent;
  if (!text) return;
  copyText(text).then(() => {
    $('#btnCopyText').textContent = '已复制 ✓';
    showToast('Prompt 已复制到剪贴板');
    setTimeout(() => { $('#btnCopyText').textContent = '一键复制 Prompt'; }, 1500);
  }).catch(() => showToast('复制失败', false));
}

function handleBtnCopyMobile(e, target) {
  const text = $('#promptTextMobile').textContent;
  if (!text) return;
  copyText(text).then(() => showToast('Prompt 已复制到剪贴板')).catch(() => showToast('复制失败', false));
}

function handleBtnSettings(e, target) {
  openModal('settings');
  render();
}

function handleSubmitApi(e, target) {
  openModal('submit-to-api');
  render();
}

function handleBtnImport(e, target) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,image/*,video/*';
  input.multiple = true;
  input.onchange = handleFileImport;
  input.click();
}

function handleBtnExport(e, target) {
  const data = getData();
  exportData(data);
  showToast('项目数据已导出');
}

function handleNavTab(e, target) {
  const viewMap = { 1: 'assets', 2: 'workflow', 3: 'compose' };
  const step = target.dataset.step;
  const view = target.dataset.view || viewMap[parseInt(step)];
  if (view) {
    setView(view);
    render();
  }
}

function handleDataViewNav(e, target) {
  const view = target.dataset.view;
  if (view) {
    setView(view);
    render();
  }
}

function handleBtnRetryAllFailed(e, target) {
  const queue = getTaskQueue();
  const count = queue.retryAllFailed();
  if (count > 0) {
    showToast(`已重试 ${count} 个失败任务`);
    render();
  } else {
    showToast('没有可重试的任务', false);
  }
}

function handleBtnClearCompleted(e, target) {
  const queue = getTaskQueue();
  queue.clearCompleted();
  showToast('已清除完成的任务');
  render();
}

function handleRetryTask(e, target) {
  const taskId = target.dataset.taskId;
  if (taskId) {
    const queue = getTaskQueue();
    queue.retry(taskId);
    showToast('任务已重试');
    render();
  }
}

function handleModalCancel(e, target) {
  closeModal();
  render();
}

function handleModalOverlay(e, target) {
  if (e.target !== target) return;
  closeModal();
  render();
}

function handleModalConfirmClick(e, target) {
  handleModalConfirm().catch(err => {
    console.error('[Modal] confirm failed:', err);
    showToast(`淇濆瓨澶辫触: ${err.message?.slice(0, 80) || '鏈煡閿欒'}`, false);
  });
}

function handleConceptExample(e, target) {
  const conceptInput = document.getElementById('conceptInput');
  if (conceptInput) conceptInput.value = target.dataset.concept || '';
  const s = getState();
  if (!s.projectConfig) s.projectConfig = {};
  if (target.dataset.genre) { s.projectConfig.genre = target.dataset.genre; const el = document.getElementById('cfgGenre'); if (el) el.value = target.dataset.genre; }
  if (target.dataset.style) { s.projectConfig.style = target.dataset.style; const el = document.getElementById('cfgStyle'); if (el) el.value = target.dataset.style; }
  if (target.dataset.mood) { s.projectConfig.mood = target.dataset.mood; const el = document.getElementById('cfgMood'); if (el) el.value = target.dataset.mood; }
  if (target.dataset.visual) { s.projectConfig.visualStyle = target.dataset.visual; const el = document.getElementById('cfgVisualStyle'); if (el) el.value = target.dataset.visual; }
  if (target.dataset.duration) { s.projectConfig.duration = target.dataset.duration; const el = document.getElementById('cfgDuration'); if (el) el.value = target.dataset.duration; }
  showToast('✓ 已填入灵感示例');
}

function handlePresetCombo(e, target) {
  const s = getState();
  if (!s.projectConfig) s.projectConfig = {};
  if (target.dataset.genre) { s.projectConfig.genre = target.dataset.genre; const el = document.getElementById('cfgGenre'); if (el) el.value = target.dataset.genre; }
  if (target.dataset.style) { s.projectConfig.style = target.dataset.style; const el = document.getElementById('cfgStyle'); if (el) el.value = target.dataset.style; }
  if (target.dataset.mood) { s.projectConfig.mood = target.dataset.mood; const el = document.getElementById('cfgMood'); if (el) el.value = target.dataset.mood; }
  if (target.dataset.visual) { s.projectConfig.visualStyle = target.dataset.visual; const el = document.getElementById('cfgVisualStyle'); if (el) el.value = target.dataset.visual; }
  showToast('✓ 已应用风格组合');
}

function handleBtnNewProject(e, target) {
  openModal('new-project');
  render();
}

function handleBtnDeleteProject(e, target) {
  const state = getState();
  openConfirmModal('确定删除当前项目？此操作不可撤销。', () => {
    deleteProject(state.currentProjectId);
    render();
    showToast('项目已删除');
  });
  render();
}


// --- Dispatch table for click delegation ---

const CLICK_HANDLERS = {
  // UI
  '#btnToggleSidebar': handleBtnToggleSidebar,
  '#btnThemeToggle': () => {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    html.setAttribute('data-theme', next);
    localStorage.setItem('studgoon_theme', next);
  },
  '#sidebarMask': handleSidebarMask,
  '#btnPromptMobile': handleBtnPromptMobile,
  '#promptSheet [data-close]': handlePromptSheetClose,
  '#btnCopy': handleBtnCopy,
  '#btnCopyMobile': handleBtnCopyMobile,
  '#btnHelp': () => toggleHelpPanel(),
  '.help-section-toggle': (e, target) => {
    const sectionId = target.dataset.section;
    const content = document.querySelector(`[data-section-content="${sectionId}"]`);
    const chevron = target.querySelector('.help-chevron');
    if (content) {
      content.classList.toggle('hidden');
      if (chevron) chevron.style.transform = content.classList.contains('hidden') ? '' : 'rotate(180deg)';
    }
  },

  // Asset / character handlers
  '#btnFullscreen': handleAssetFullscreen,
  '#previewImageZoom': handleAssetFullscreen,
  '#fullscreenClose': handleAssetFullscreenClose,
  '#fullscreenOverlay': handleAssetFullscreenClose,
  '#btnDownloadAsset': handleAssetDownload,
  '#btnReplaceAssetMedia': handleAssetReplaceMedia,
  '#btnUploadToPreview': handleAssetUploadToPreview,
  '#btnNewChar': handleAssetNewChar,
  '#btnNewAsset': handleAssetNewAsset,
  '.btn-submit-char': handleSubmitChar,
  '.btn-submit-scene': handleSubmitScene,
  '#btnBatchGenCanvas': handleBatchGenCanvas,
  '.btn-batch-gen-storyboard': handleBatchGenStoryboard,
  '.char-ref-delete': handleCharRefImageDelete,
  '#btnExportChar': handleExportCharacter,
  '#btnGenTurnaround': handleGenerateTurnaround,
  '.view-angle-gen-single': handleGenerateViewAngle,
  '.wardrobe-gen': handleGenerateWardrobe,
  '#btnAICritique': handleAICritique,
  '#btnStyleCheck': handleStyleCheck,

  // Script / storyboard handlers
  '#btnAddScript': handleScriptNew,
  '.btn-add-scene': handleSceneNew,
  '#btnAddStoryboard': handleStoryboardNew,
  '.btn-add-panel': handlePanelNew,
  '.btn-generate-prompts': handleGeneratePrompts,
  '.btn-delete-script': handleScriptDelete,
  '.btn-delete-scene': handleSceneDelete,
  '.btn-add-dialogue': handleDialogueAdd,
  '.btn-del-dialogue': handleDialogueDelete,
  '.btn-copy-panel-prompt': handleCopyPanelPrompt,
  '#btnAddTemplate': handleTemplateNew,
  '#btnAddTemplateEmpty': handleTemplateNew,
  '.template-edit-btn': handleTemplateEdit,
  '.template-delete-btn': handleTemplateDelete,
  '#btnEditScript': handleEditScript,
  '#btnBatchCopyShots': handleBatchCopyShots,
  '.copy-prompt-btn': handleCopyPrompt,

  // Workflow handlers
  '.quick-action': (e, target) => handleQuickAction(target.dataset.action),
  '#btnAutoRun': handleAutoRun,
  '.wf-step-btn': handleWfStepBtn,
  '#btnWfLlmConfig': handleWfLlmConfig,
  '#btnRunShortDramaPipeline': handleRunShortDramaPipeline,
  '#btnRunAgentFullPipeline': handleRunAgentFullPipeline,
  '#btnImportShortDramaAgentToProject': handleImportShortDramaAgentToProject,
  '#btnGenerateLogline': handleGenerateLogline,
  '#btnWfRetry1': handleGenerateLogline,
  '#btnApproveLogline': handleApproveLogline,
  '#btnGenerateScript': handleGenerateScript,
  '#btnWfRetryScript': handleGenerateScript,
  '#btnApproveScript': handleApproveScript,
  '#btnExtractAssets': handleExtractAssets,
  '#btnWfRetry2': handleExtractAssets,
  '#btnApproveAssets': handleApproveAssets,
  '#btnGenerateShots': handleGenerateShots,
  '#btnWfRetryShots': handleGenerateShots,
  '#btnWfRetryShots2': handleGenerateShots,
  '#btnApproveShots': handleApproveShots,
  '.btn-add-dialogue-wf': handleAddDialogueWf,
  '.btn-del-dialogue-wf': handleDelDialogueWf,
  '.btn-del-scene-wf': handleDelSceneWf,
  '#btnAddSceneWf': handleAddSceneWf,

  // Series handlers
  '#btnGenBible': handleBtnGenBible,
  '#btnRegenBible': handleBtnRegenBible,
  '#btnGenArcPlan': handleBtnGenArcPlan,
  '#btnRegenArcPlan': handleBtnRegenArcPlan,
  '#btnGenSingleEp': handleBtnGenSingleEp,
  '#btnBatchGenEps': handleBtnBatchGenEps,
  '#btnOneClickCreate': handleBtnOneClickCreate,
  '.btn-toggle-ep-detail': handleToggleEpDetail,
  '.btn-del-episode': handleDelEpisode,
  '.btn-ep-to-storyboard': handleEpToStoryboard,
  '.btn-ep-copy-script': handleEpCopyScript,
  '.btn-ep-approve': handleEpApprove,
  '.btn-ep-regen': handleEpRegen,
  '#btnSaveSeriesConfig': handleBtnSaveSeriesConfig,
  '#btnSaveBible': handleBtnSaveBible,
  '.bible-del-item': handleBibleDelItemClick,
  '.bible-add-item': handleBibleAddItemClick,

  // Comic editor handlers
  '#btnComicAddPage': handleComicAddPage,
  '#btnComicAddPageEmpty': handleComicAddPage,
  '#btnComicAutoLayout': handleComicAutoLayout,
  '#btnComicAutoLayoutEmpty': handleComicAutoLayout,
  '#btnComicPreview': handleComicPreview,
  '#btnComicPreviewClose': handleComicPreviewClose,
  '#btnComicExportPNG': handleComicExportConfirmPrep,
  '#btnComicExportPDF': handleComicExportPDF,
  '#btnComicThumbnailGrid': handleComicThumbnailGrid,
  '.comic-page-tab': handleComicSelectPage,
  '[data-comic-panel-id]': handleComicSelectPanel,
  '.comic-layout-btn': handleComicChangeLayout,
  '#btnComicAddBubble': handleComicAddBubble,
  '#btnComicDeletePanel': handleComicDeletePanel,
  '.bubble-delete-btn': handleComicBubbleDelete,

  // Config / API handlers
  '#btnLogin': () => { openModal('settings'); /* opens settings modal with auth tab */ },
  '#btnUserMenu': async () => {
    // Quick user menu: logout
    const token = localStorage.getItem('studgoon_auth_token');
    if (token) {
      localStorage.removeItem('studgoon_auth_token');
      updateUserIndicator();
      render();
    }
  },
  '#btnSettings': handleBtnSettings,
  '#btnResetOnboarding': () => { resetOnboarding(); closeModal(); render(); },
  '.btn-submit-api': handleSubmitApi,
  '[data-action="open-settings"]': (e, target) => { const btn = document.getElementById('btnSettings'); if (btn) btn.click(); },
  '#btnScanModels': (e, target) => handleScanModels(),
  '.canvas-template-btn': (e, target) => {
    const templateId = target.dataset.templateId;
    const templateType = target.dataset.templateType;
    const section = target.closest('.canvas-section');
    if (!section) return;
    section.querySelectorAll('.canvas-template-btn').forEach(btn => {
      const isActive = btn.dataset.templateId === templateId && btn.dataset.templateType === templateType;
      const colorClass = templateType === 'character' ? 'accent' : 'electric';
      if (isActive) {
        btn.classList.add(`bg-${colorClass}/20`, `border-${colorClass}/40`, `text-${colorClass}`);
        btn.classList.remove('bg-bg-800', 'border-line/30', 'text-gray-400');
      } else {
        btn.classList.remove(`bg-${colorClass}/20`, `border-${colorClass}/40`, `text-${colorClass}`);
        btn.classList.add('bg-bg-800', 'border-line/30', 'text-gray-400');
      }
    });
    const submitBtnSelector = templateType === 'character' ? '.btn-submit-char' : '.btn-submit-scene';
    section.querySelectorAll(submitBtnSelector).forEach(btn => {
      btn.dataset.template = templateId;
    });
    const templates = templateType === 'character' ? IMAGE_TEMPLATES.character : IMAGE_TEMPLATES.scene;
    const tpl = templates.find(t => t.id === templateId);
    if (tpl) {
      const sizeInputSelector = templateType === 'character' ? '.char-size-edit' : '.scene-size-edit';
      section.querySelectorAll(sizeInputSelector).forEach(input => {
        input.value = tpl.size;
      });
    }
  },

  // Data handlers
  '#btnImport': handleBtnImport,
  '#btnImportMobile': handleBtnImport,
  '#btnExport': handleBtnExport,

  // Navigation
  '.step-btn': handleNavTab,
  '.nav-tab': handleDataViewNav,
  '#btnPipeline': (e) => { setView('workflow'); render(); },
  '#btnTemplates': (e) => { setView('templates'); render(); },
  '#btnOpenComic': (e) => { setView('comic'); render(); },
  '[data-view]': handleDataViewNav,

  // Task queue
  '#btnRetryAllFailed': handleBtnRetryAllFailed,
  '#btnClearCompleted': handleBtnClearCompleted,
  '.retry-task': handleRetryTask,

  // Modal
  '#modalCancel': handleModalCancel,
  '#modalClose': handleModalCancel,
  '#modalOverlay': handleModalOverlay,
  '#modalConfirm': handleModalConfirmClick,

  // Concept examples / presets
  '.concept-example': handleConceptExample,
  '.preset-combo': handlePresetCombo,

  // Project management
  '#btnNewProject': handleBtnNewProject,
  '#btnDeleteProject': handleBtnDeleteProject,

  // Product image workflow
  '#btnProductSaveBrief': handleProductSaveBrief,
  '#btnProductDemoBrief': handleProductDemoBrief,
  '#btnProductApplyExample': handleProductApplyExample,
  '#btnProductApplySamplePack': handleProductApplySamplePack,
  '#btnProductFlowNext': handleProductFlowNext,
  '.product-use-sample-pack': handleProductUseSamplePack,
  '.product-copy-sample-pack-prompt': handleProductCopySamplePackPrompt,
  '#btnProductBuildPlan': handleProductBuildPlan,
  '#btnProductAppendStyleCompare': handleProductAppendStyleCompare,
  '#btnProductAddShot': handleProductAddShot,
  '#btnProductAddTemplateShot': handleProductAddTemplateShot,
  '.product-use-template-layer': handleProductUseTemplateLayer,
  '.product-add-template-layer-shot': handleProductAddTemplateLayerShot,
  '#btnProductGenerateAll': handleProductGenerateAll,
  '#btnProductOptimizePrompts': handleProductOptimizePrompts,
  '#btnProductCopyPromptQualityReport': handleProductCopyPromptQualityReport,
  '#btnProductOneClickClientPack': handleProductOneClickClientPack,
  '#btnProductUseLowCostModel': handleProductUseLowCostModel,
  '#btnProductDownloadClientPack': handleProductDownloadClientPack,
  '#btnProductDownloadDeliveryZip': handleProductDownloadDeliveryZip,
  '#btnProductDownloadClientFacingMd': handleProductDownloadClientFacingMd,
  '#btnProductDownloadInternalReview': handleProductDownloadInternalReview,
  '#btnProductOrderSaveInfo': handleProductOrderSaveInfo,
  '#btnProductOrderAddNote': handleProductOrderAddNote,
  '#btnProductCopyQuote': handleProductCopyQuote,
  '#btnProductApplyQuoteToOrder': handleProductApplyQuoteToOrder,
  '.product-pricing-inc': handleProductPricingChange,
  '.product-pricing-dec': handleProductPricingChange,
  '#product-pricing-style-tier': handleProductPricingChange,
  '#product-pricing-urgency': handleProductPricingChange,
  '#product-pricing-commercial-use': handleProductPricingChange,
  '#product-pricing-platform-count': handleProductPricingChange,
  '#product-pricing-revisions': handleProductPricingChange,
  '.product-download-storefront-html': handleProductDownloadStorefrontHtml,
  '#btnProductCopyClientOffer': handleProductCopyClientOffer,
  '#btnProductCopyStorefront': handleProductCopyStorefront,
  '#btnProductCopyClientConversation': handleProductCopyClientConversation,
  '#btnProductCopyMissingInfo': handleProductCopyMissingInfo,
  '#btnProductCopyOrderSimulation': handleProductCopyOrderSimulation,
  '#btnProductCopyFinalChecklist': handleProductCopyFinalChecklist,
  '#btnProductQueueRerunPlan': handleProductQueueRerunPlan,
  '#btnProductGenerateMissing': handleProductGenerateMissing,
  '#btnProductQueueQualityReruns': handleProductQueueQualityReruns,
  '#btnProductCopyRerunBrief': handleProductCopyRerunBrief,
  '#btnProductDownloadAllOutputs': handleProductDownloadAllOutputs,
  '#btnProductDownloadManifest': handleProductDownloadManifest,
  '#btnProductExportPortfolioLibrary': handleProductExportPortfolioLibrary,
  '.product-portfolio-filter-btn': handleProductPortfolioFilter,
  '#btnProductCopyAllPrompts': handleProductCopyAllPrompts,
  '#btnProductRetryFailedShots': handleProductRetryFailedShots,
  '#btnProductSaveServicePoster': handleProductSaveServicePoster,
  '#btnProductApplyServicePosterTemplate': handleProductApplyServicePosterTemplate,
  '#btnProductDownloadServicePoster': handleProductDownloadServicePoster,
  '#btnProductDownloadServicePosterInline': handleProductDownloadServicePoster,
  '#btnPromoHeroRefreshPreview': handlePromoHeroRefreshPreview,
  '#btnPromoHeroDownloadPng': handlePromoHeroDownloadPng,
  '#btnPortfolioToggleCaseMark': handlePortfolioToggleCaseMark,
  '.portfolio-case-unmark-btn': handlePortfolioCaseUnmark,
  '#btnPortfolioExportHtml': handlePortfolioExportHtml,
  '#btnPortfolioExportSnapshotPack': handlePortfolioExportSnapshotPack,
  '#btnPortfolioDownloadSnapshotPng': handlePortfolioDownloadSnapshotPng,
  '.stress-test-dryrun-btn': handleStressTestDryRun,
  '#btnStressTestClear': handleStressTestClear,
  '.stress-test-live-btn': handleStressTestLive,
  '.product-generate-shot': handleProductGenerateShot,
  '.product-copy-prompt': handleProductCopyPrompt,
  '.product-delete-shot': handleProductDeleteShot,
  '.product-order-transition'(e, target) {
    const action = target.dataset.orderAction;
    if (action) {
      const project = getCurrentProject();
      if (!project) return;
      const success = updateOrderStatus(project, action);
      showToast(success ? '订单状态已更新' : '无效的状态变更');
    }
  },
  '#btnProductClearReference': handleProductClearReference,
};

function handleDelegatedClick(e) {
  for (const [selector, handler] of Object.entries(CLICK_HANDLERS)) {
    const target = e.target.closest(selector);
    if (target && selector === '#modalOverlay' && target !== e.target) continue;
    if (target) {
      try {
        handler(e, target);
      } catch (err) {
        console.error(`[EventHandler] Error in "${selector}":`, err);
        showToast(`操作失败: ${err.message?.slice(0, 80) || '未知错误'}`);
      }
      return;
    }
  }
}

function handleAppDelegatedChange(e) {
  if (e.target?.id === 'productReferenceInput') {
    handleProductReferenceInput(e);
  }
  if (e.target?.id === 'productPromptTemplateSelect') {
    const project = getCurrentProject();
    if (!project) return;
    const showcase = ensureProductShowcase(project);
    showcase.promptTemplateId = e.target.value || showcase.promptTemplateId || 'white_main_clean';
    showcase.updatedAt = Date.now();
    forcePersist();
    render();
  }
  if (e.target?.id === 'productVisualStylePresetSelect') {
    const project = getCurrentProject();
    if (!project) return;
    const showcase = ensureProductShowcase(project);
    showcase.visualStylePresetId = e.target.value || showcase.visualStylePresetId || 'commercial_photo_clean';
    refreshProductShotPrompts(showcase);
    showcase.updatedAt = Date.now();
    forcePersist();
    render();
  }
  if (e.target?.id === 'productImageModelSelect') {
    const project = getCurrentProject();
    if (!project) return;
    const showcase = ensureProductShowcase(project);
    showcase.imageModel = e.target.value || showcase.imageModel || 'gpt_image_2';
    showcase.imageModelCustom = '';
    showcase.updatedAt = Date.now();
    forcePersist();
    render();
  }
  if (e.target?.id === 'productShowcaseExampleSelect') {
    const project = getCurrentProject();
    if (!project) return;
    const showcase = ensureProductShowcase(project);
    showcase.showcaseExampleId = e.target.value || showcase.showcaseExampleId || '';
    showcase.updatedAt = Date.now();
    forcePersist();
    render();
  }
  if (e.target?.id === 'productSamplePackSelect') {
    const project = getCurrentProject();
    if (!project) return;
    const showcase = ensureProductShowcase(project);
    showcase.samplePackId = e.target.value || showcase.samplePackId || 'skincare_client_demo';
    showcase.updatedAt = Date.now();
    forcePersist();
    render();
  }
  if (e.target?.id === 'productServicePosterTemplateSelect') {
    const project = getCurrentProject();
    if (!project) return;
    const showcase = ensureProductShowcase(project);
    showcase.servicePosterTemplateId = e.target.value || showcase.servicePosterTemplateId || 'clean_service';
    showcase.updatedAt = Date.now();
    forcePersist();
    render();
  }
}
