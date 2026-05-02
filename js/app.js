import { getState, setView, openModal, closeModal, openConfirmModal, deleteProject, getData, getCurrentProject, setOnChange, setWorkflowStep, restoreWorkflowFromProject, forcePersist } from './state.js';
import { renderAll } from './render.js';
import { showToast, copyText, registerShortcut, initLazyImages } from './utils.js';
import { exportData, initStorage } from './data.js';
import { getTaskQueue } from './automation.js';
import { toggleAuditMode, runFullAudit } from './audit.js';
import { toggleHelpPanel } from './render/renderHelp.js';

// Handler imports
import { handleDelegatedInput, handleDelegatedChange, handleScanModels, handleFileImport } from './handlers/handlersCommon.js';
import { handleAssetNewChar, handleAssetNewAsset, handleAssetFullscreen, handleAssetFullscreenClose, handleAssetDownload, handleAssetReplaceMedia, handleAssetUploadToPreview, handleSubmitChar, handleSubmitScene, handleBatchGenCanvas, handleBatchGenStoryboard, handleCharRefImageUpload, handleCharRefImageDelete, handleCharVisualLock, handleCharAppearanceChange, handleExportCharacter, handleImportCharacter } from './handlers/handlersAsset.js';
import { handleScriptNew, handleSceneNew, handleStoryboardNew, handlePanelNew, handleGeneratePrompts, handleScriptDelete, handleSceneDelete, handleDialogueAdd, handleDialogueDelete, handleCopyPanelPrompt, handleTemplateNew, handleTemplateEdit, handleTemplateDelete, handleEditScript, handleBatchCopyShots, handleCopyPrompt } from './handlers/handlersScript.js';
import { handleAutoRun, handleWfStepBtn, handleWfLlmConfig, handleGenerateLogline, handleApproveLogline, handleGenerateScript, handleApproveScript, handleExtractAssets, handleApproveAssets, handleGenerateShots, handleApproveShots, handleAddDialogueWf, handleDelDialogueWf, handleDelSceneWf, handleAddSceneWf, handleQuickAction, handleComposeVideo, handleAICritique, handleStyleCheck, runAutoGeneration, handleModalConfirm } from './handlers/handlersWorkflow.js';
import { handleBtnGenBible, handleBtnRegenBible, handleBtnGenArcPlan, handleBtnRegenArcPlan, handleBtnGenSingleEp, handleBtnBatchGenEps, handleBtnOneClickCreate, handleToggleEpDetail, handleDelEpisode, handleEpToStoryboard, handleEpCopyScript, handleEpApprove, handleEpRegen, handleBtnSaveSeriesConfig, handleBtnSaveBible, handleBibleDelItemClick, handleBibleAddItemClick } from './handlers/handlersSeries.js';
import { handleComicAddPage, handleComicAutoLayout, handleComicSelectPage, handleComicSelectPanel, handleComicChangeLayout, handleComicChangeFont, handleComicChangeBorder, handleComicChangeGap, handleComicAddBubble, handleComicDeletePanel, handleComicBubbleTypeChange, handleComicBubbleCharChange, handleComicBubblePosChange, handleComicBubbleTextChange, handleComicBubbleDelete, handleComicPanelDescChange, handleComicPanelPromptChange, handleComicPreview, handleComicPreviewClose, handleComicExportPNG, handleComicExportPDF } from './handlers/handlersComic.js';
import { migrateUnencryptedStorage } from './utils/crypto.js';
import { setupGlobalErrorHandler } from './utils/errorHandler.js';
import { startOnboarding, resetOnboarding } from './utils/onboarding.js';

const $ = sel => document.querySelector(sel);

export function render() {
  renderAll();
  requestAnimationFrame(() => initLazyImages());
}

export function init() {
  setupGlobalErrorHandler();
  migrateUnencryptedStorage().catch(() => {});
  initStorage().catch(() => {});
  setOnChange(render);
  bindGlobalEvents();
  bindShortcuts();
  restoreWorkflowFromProject();
  render();
  setTimeout(() => startOnboarding(), 800);
}

function bindGlobalEvents() {
  document.addEventListener('click', handleDelegatedClick);
  document.addEventListener('input', handleDelegatedInput);
  document.addEventListener('change', handleDelegatedChange);
}

function bindShortcuts() {
  registerShortcut('mod+s', () => {
    forcePersist();
    showToast('数据已保存', 'success');
  });
  registerShortcut('mod+n', () => openModal('newProject'));
  registerShortcut('1', () => setView('assets'));
  registerShortcut('2', () => setView('scripts'));
  registerShortcut('3', () => setView('storyboards'));
  registerShortcut('4', () => setView('templates'));
  registerShortcut('5', () => setView('workflow'));
  registerShortcut('6', () => setView('series'));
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
  } else {
    sb.classList.add('ml-0');
    sb.classList.remove('-ml-64');
    $('#sidebarMask').classList.remove('hidden');
  }
}

function handleSidebarMask(e, target) {
  $('#sidebar').classList.add('-ml-64');
  $('#sidebar').classList.remove('ml-0');
  $('#sidebarMask').classList.add('hidden');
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
  });
}

function handleBtnCopyMobile(e, target) {
  const text = $('#promptTextMobile').textContent;
  if (!text) return;
  copyText(text).then(() => showToast('Prompt 已复制到剪贴板'));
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
  const view = target.dataset.view;
  setView(view);
  render();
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
  handleModalConfirm();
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
  '#btnComicExportPNG': handleComicExportPNG,
  '#btnComicExportPDF': handleComicExportPDF,
  '.comic-page-tab': handleComicSelectPage,
  '[data-comic-panel-id]': handleComicSelectPanel,
  '.comic-layout-btn': handleComicChangeLayout,
  '#btnComicAddBubble': handleComicAddBubble,
  '#btnComicDeletePanel': handleComicDeletePanel,
  '.bubble-delete-btn': handleComicBubbleDelete,

  // Config / API handlers
  '#btnSettings': handleBtnSettings,
  '#btnResetOnboarding': () => { resetOnboarding(); closeModal(); render(); },
  '.btn-submit-api': handleSubmitApi,
  '#btnScanModels': (e, target) => handleScanModels(),

  // Data handlers
  '#btnImport': handleBtnImport,
  '#btnImportMobile': handleBtnImport,
  '#btnExport': handleBtnExport,

  // Navigation
  '.nav-tab': handleNavTab,

  // Task queue
  '#btnRetryAllFailed': handleBtnRetryAllFailed,
  '#btnClearCompleted': handleBtnClearCompleted,
  '.retry-task': handleRetryTask,

  // Modal
  '#modalCancel': handleModalCancel,
  '#modalOverlay': handleModalOverlay,
  '#modalConfirm': handleModalConfirmClick,

  // Concept examples / presets
  '.concept-example': handleConceptExample,
  '.preset-combo': handlePresetCombo,

  // Project management
  '#btnNewProject': handleBtnNewProject,
  '#btnDeleteProject': handleBtnDeleteProject,
};

function handleDelegatedClick(e) {
  for (const [selector, handler] of Object.entries(CLICK_HANDLERS)) {
    const target = e.target.closest(selector);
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
