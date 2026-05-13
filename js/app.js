import { getState, setView, openModal, closeModal, openConfirmModal, deleteProject, getData, getCurrentProject, setOnChange, setWorkflowStep, restoreWorkflowFromProject, forcePersist } from './state.js';
import { renderAll } from './render.js';
import { showToast, copyText, registerShortcut, initLazyImages, debounce } from './utils.js';
import { IMAGE_TEMPLATES } from './providers/image.js';
import { exportData, initStorage } from './data.js';
import { getTaskQueue } from './automation.js';
import { toggleAuditMode, runFullAudit } from './audit.js';
import { toggleHelpPanel } from './render/renderHelp.js';
import { syncFromLegacyState } from './store/signals.js';
import { getApiConfig } from './api.js';
import {
  applyProductSamplePack,
  applyProductDemoBrief,
  buildProductPromptQualityReport,
  buildDefaultProductShotPlan,
  createProductStyleComparisonShots,
  createProductShotFromPromptTemplate,
  createProductImageTasks,
  createProductShot,
  ensureProductShowcase,
  optimizeProductShowcasePrompts,
  refreshProductShotPrompts,
} from './product/ProductImageWorkflow.js';
import {
  applyProductServicePosterTemplate,
  buildProductClientConversationPack,
  buildProductClientDeliveryPackage,
  buildProductDeliveryManifest,
  renderProductClientConversationMarkdown,
  renderProductFinalDeliveryChecklistMarkdown,
  renderProductOrderSimulationMarkdown,
  renderProductStorefrontHtml,
  renderProductStorefrontMarkdown,
  renderProductClientDeliveryMarkdown,
} from './product/ProductDelivery.js';
import {
  buildProductBatchActionSummary,
  buildProductBatchSafetyPlan,
  buildProductImagePortfolioLibrary,
  getProductOutputFileName,
} from './product/ProductQuality.js';
import { applyProductShowcaseExample, getProductSamplePack } from './product/ProductShowcaseExamples.js';
import { downloadProductServicePoster } from './product/ProductServicePosterExport.js';
import { buildPromoHeroConfig, downloadPromoHero, loadPromoHeroBackgroundImage, renderPromoHeroToCanvas } from './product/ProductPromoHero.js';
import { markShowcaseAsPortfolioCase, setShowcasePortfolioCase, getPortfolioCases, exportPortfolioCaseHtml, renderPortfolioCaseSnapshotCanvas, renderPortfolioCaseSnapshotMarkdown } from './product/ProductPortfolioCase.js';
import { runStressTestDryRun } from './product/ProductStressTest.js';
import { buildProductDeliveryZipBlob, renderClientFacingDeliveryMarkdown, renderInternalReviewMarkdown } from './product/ProductDeliveryPack.js';
import { updateOrderStatus, setOrderClient, setOrderQuote, addOrderNote } from './product/ProductOrderManager.js';
import { buildQuoteText, calculatePrice } from './product/ProductPricingCalculator.js';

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
  requestAnimationFrame(() => initLazyImages());
}

export function init() {
  setupGlobalErrorHandler();
  migrateUnencryptedStorage().catch(err => console.warn('存储迁移失败:', err));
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
  setupTabKeyboardNav();
  setupModalFocusTrap();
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
  const viewShortcuts = { '1': 'assets', '2': 'scripts', '3': 'storyboards', '4': 'templates', '5': 'workflow', '6': 'series', '7': 'product-images' };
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
    sb.classList.add('-ml-72');
    $('#sidebarMask').classList.add('hidden');
  } else {
    sb.classList.add('ml-0');
    sb.classList.remove('-ml-72');
    $('#sidebarMask').classList.remove('hidden');
  }
}

function handleSidebarMask(e, target) {
  $('#sidebar').classList.add('-ml-72');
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
  }).catch(() => showToast('复制失败', false));
}

function handleBtnCopyMobile(e, target) {
  const text = $('#promptTextMobile').textContent;
  if (!text) return;
  copyText(text).then(() => showToast('Prompt 已复制到剪贴板')).catch(() => {});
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

function saveProductBriefFromForm() {
  const project = getCurrentProject();
  if (!project) return null;
  const showcase = ensureProductShowcase(project);
  showcase.showcaseExampleId = document.getElementById('productShowcaseExampleSelect')?.value || showcase.showcaseExampleId || '';
  showcase.samplePackId = document.getElementById('productSamplePackSelect')?.value || showcase.samplePackId || 'skincare_client_demo';
  showcase.productName = document.getElementById('productNameInput')?.value?.trim() || '';
  showcase.category = document.getElementById('productCategoryInput')?.value?.trim() || '';
  showcase.categoryTemplateId = document.getElementById('productCategoryTemplateSelect')?.value || '';
  showcase.platformId = document.getElementById('productPlatformSelect')?.value || showcase.platformId || 'portfolio';
  showcase.portfolioPresetId = document.getElementById('productPortfolioPresetSelect')?.value || showcase.portfolioPresetId || 'starter_service_pack';
  showcase.promptTemplateId = document.getElementById('productPromptTemplateSelect')?.value || showcase.promptTemplateId || 'white_main_clean';
  showcase.visualStylePresetId = document.getElementById('productVisualStylePresetSelect')?.value || showcase.visualStylePresetId || 'commercial_photo_clean';
  showcase.imageModel = document.getElementById('productImageModelSelect')?.value || showcase.imageModel || 'gpt_image_2';
  showcase.imageModelCustom = document.getElementById('productImageModelCustomInput')?.value?.trim() || '';
  if (showcase.imageModelCustom) {
    showcase.imageModel = showcase.imageModelCustom;
  }
  showcase.brandStyle = document.getElementById('productBrandStyleInput')?.value?.trim() || '';
  showcase.audience = document.getElementById('productAudienceInput')?.value?.trim() || '';
  showcase.sellingPoints = document.getElementById('productSellingPointsInput')?.value?.trim() || '';
  showcase.packageDetails = document.getElementById('productPackageInput')?.value?.trim() || '';
  showcase.colorPalette = document.getElementById('productColorPaletteInput')?.value?.trim() || '';
  showcase.servicePosterTheme = document.getElementById('productServicePosterThemeSelect')?.value || showcase.servicePosterTheme || 'clean_studio';
  showcase.servicePosterTemplateId = document.getElementById('productServicePosterTemplateSelect')?.value || showcase.servicePosterTemplateId || 'clean_service';
  showcase.serviceTitle = document.getElementById('productServiceTitleInput')?.value?.trim() || showcase.serviceTitle || '';
  showcase.serviceSubtitle = document.getElementById('productServiceSubtitleInput')?.value?.trim() || showcase.serviceSubtitle || '';
  showcase.serviceDeliverables = document.getElementById('productServiceDeliverablesInput')?.value?.trim() || showcase.serviceDeliverables || '';
  showcase.serviceProcess = document.getElementById('productServiceProcessInput')?.value?.trim() || showcase.serviceProcess || '';
  showcase.serviceProof = document.getElementById('productServiceProofInput')?.value?.trim() || showcase.serviceProof || '';
  showcase.serviceCallToAction = document.getElementById('productServiceCtaInput')?.value?.trim() || showcase.serviceCallToAction || '';
  refreshProductShotPrompts(showcase);
  forcePersist();
  return showcase;
}

function clearProductTasksForShots(shotIds = []) {
  const ids = new Set(shotIds.filter(Boolean));
  if (!ids.size) return 0;
  const queue = getTaskQueue();
  const tasks = Array.isArray(queue.tasks) ? [...queue.tasks] : [];
  let removed = 0;
  for (const task of tasks) {
    if (ids.has(task.productShotId)) {
      queue.remove(task.id);
      removed++;
    }
  }
  return removed;
}

function downloadUrl(url, fileName) {
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function downloadTextFile(content, fileName, type = 'application/json') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  downloadUrl(url, fileName);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function handleProductSaveBrief() {
  saveProductBriefFromForm();
  showToast('商品 Brief 已保存');
  render();
}

function handleProductDemoBrief() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = ensureProductShowcase(project);
  applyProductDemoBrief(showcase);
  if (!showcase.shots.length) {
    showcase.shots = buildDefaultProductShotPlan(showcase);
    showcase.selectedShotId = showcase.shots[0]?.id || '';
  } else {
    refreshProductShotPrompts(showcase);
  }
  forcePersist();
  showToast('已填入商品图样板 Brief');
  render();
}

function handleProductBuildPlan() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  showcase.shots = buildDefaultProductShotPlan(showcase);
  showcase.selectedShotId = showcase.shots[0]?.id || '';
  showcase.updatedAt = Date.now();
  forcePersist();
  showToast('已生成商品图展示方案');
  render();
}

function handleProductApplyExample() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = ensureProductShowcase(project);
  const exampleId = document.getElementById('productShowcaseExampleSelect')?.value || showcase.showcaseExampleId || '';
  applyProductShowcaseExample(showcase, exampleId);
  showcase.showcaseExampleId = exampleId;
  showcase.shots = buildDefaultProductShotPlan(showcase);
  showcase.selectedShotId = showcase.shots[0]?.id || '';
  showcase.updatedAt = Date.now();
  forcePersist();
  showToast('已套用接单案例并生成六图方案');
  render();
}

function handleProductApplySamplePack() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = ensureProductShowcase(project);
  const packId = document.getElementById('productSamplePackSelect')?.value
    || document.querySelector('[data-pack-id]')?.dataset?.packId
    || showcase.samplePackId
    || 'skincare_client_demo';
  applyProductSamplePack(showcase, packId);
  forcePersist();
  showToast(`已套用商品模板图：${showcase.shots.length} 张方案`);
  render();
}

function handleProductUseSamplePack(e, target) {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = ensureProductShowcase(project);
  const packId = target.dataset.packId || showcase.samplePackId || 'skincare_client_demo';
  applyProductSamplePack(showcase, packId);
  forcePersist();
  showToast(`已套用商品模板图：${getProductSamplePack(packId).name}`);
  render();
}

function handleProductCopySamplePackPrompt(e, target) {
  const project = getCurrentProject();
  if (!project) return;
  const packId = target.dataset.packId || 'skincare_client_demo';
  const showcase = ensureProductShowcase(project);
  const draftShowcase = { ...showcase, shots: [] };
  applyProductSamplePack(draftShowcase, packId);
  const prompts = draftShowcase.shots.map((shot, index) => [
    `# ${index + 1}. ${shot.title}`,
    `Prompt: ${shot.prompt}`,
    `Negative: ${shot.neg}`,
  ].join('\n')).join('\n\n');
  copyText(prompts).then(() => showToast('商品模板图 Prompt 已复制')).catch(() => showToast('复制失败', false));
}

function handleProductAppendStyleCompare() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  const comparisonShots = createProductStyleComparisonShots(showcase);
  showcase.shots.push(...comparisonShots);
  showcase.selectedShotId = comparisonShots[0]?.id || showcase.selectedShotId || '';
  showcase.updatedAt = Date.now();
  forcePersist();
  showToast(`已追加 ${comparisonShots.length} 张风格对比方案`);
  render();
}

function handleProductAddShot() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  const typeId = document.getElementById('productShotTypeSelect')?.value || '';
  const styleId = document.getElementById('productShotStyleSelect')?.value || '';
  const visualStylePresetId = document.getElementById('productShotVisualStylePresetSelect')?.value || showcase.visualStylePresetId || 'commercial_photo_clean';
  const shot = createProductShot(showcase, typeId, { styleId, visualStylePresetId });
  showcase.shots.push(shot);
  showcase.selectedShotId = shot.id;
  showcase.updatedAt = Date.now();
  forcePersist();
  showToast('已添加商品图方案');
  render();
}

function handleProductAddTemplateShot() {
  const project = getCurrentProject();
  if (!project) return;
  const templateId = document.getElementById('productPromptTemplateSelect')?.value || '';
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  const resolvedTemplateId = templateId || showcase.promptTemplateId || '';
  const shot = createProductShotFromPromptTemplate(showcase, resolvedTemplateId);
  showcase.promptTemplateId = resolvedTemplateId;
  showcase.shots.push(shot);
  showcase.selectedShotId = shot.id;
  showcase.updatedAt = Date.now();
  forcePersist();
  showToast('已套用模板并添加商品图方案');
  render();
}

function handleProductUseTemplateLayer(e, target) {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  const templateId = target.dataset.templateId || showcase.promptTemplateId || 'white_main_clean';
  showcase.promptTemplateId = templateId;
  refreshProductShotPrompts(showcase);
  showcase.updatedAt = Date.now();
  forcePersist();
  showToast('已切换到该层推荐模板');
  render();
}

function handleProductAddTemplateLayerShot(e, target) {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  const templateId = target.dataset.templateId || showcase.promptTemplateId || 'white_main_clean';
  showcase.promptTemplateId = templateId;
  const shot = createProductShotFromPromptTemplate(showcase, templateId);
  showcase.shots.push(shot);
  showcase.selectedShotId = shot.id;
  showcase.updatedAt = Date.now();
  forcePersist();
  showToast('已按模板分层添加单张方案');
  render();
}

function queueProductShots(shotIds = null, options = {}) {
  const project = getCurrentProject();
  if (!project) return 0;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  if (!showcase.shots.length) {
    showcase.shots = buildDefaultProductShotPlan(showcase);
  }
  const apiConfig = getApiConfig();
  const queue = getTaskQueue();
  const queueStatus = queue.getStatus ? queue.getStatus() : {};
  const targetShotIds = Array.isArray(shotIds) && shotIds.length
    ? shotIds
    : showcase.shots
      .filter(shot => options.regenerate || (!shot.imageUrl && shot.status !== 'running' && shot.status !== 'pending'))
      .map(shot => shot.id);
  const safety = buildProductBatchSafetyPlan(showcase, {
    targetShotIds,
    queueStatus,
  });
  if (!safety.safeToQueue && !options.forceUnsafe) {
    showToast(`批量安全阀：${safety.recommendedAction}`, false);
    render();
    return 0;
  }
  const tasks = createProductImageTasks(project, {
    shotIds,
    regenerate: options.regenerate,
    model: showcase.imageModelCustom || showcase.imageModel || apiConfig.imageModel || 'gpt_image_2',
  });
  if (!tasks.length) {
    showToast('没有需要生成的商品图任务', false);
    return 0;
  }
  queue.addBatch(tasks);
  forcePersist();
  const safetyNote = safety.warnings?.length ? '，成图后需复核' : '';
  showToast(`已通过批量安全阀，提交 ${tasks.length} 张商品图生成任务${safetyNote}`);
  render();
  return tasks.length;
}

function handleProductGenerateAll() {
  queueProductShots(null, { regenerate: true });
}

function handleProductOptimizePrompts() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  if (!showcase.shots.length) {
    showcase.shots = buildDefaultProductShotPlan(showcase);
    showcase.selectedShotId = showcase.shots[0]?.id || '';
  }
  const result = optimizeProductShowcasePrompts(showcase);
  forcePersist();
  showToast(`Prompt quality ${result.averageBefore} -> ${result.averageAfter}`);
  render();
}

function handleProductCopyPromptQualityReport() {
  const project = getCurrentProject();
  if (!project) return;
  saveProductBriefFromForm();
  const report = buildProductPromptQualityReport(project);
  const lines = [
    `Prompt Quality Gate: ${report.score}`,
    `Ready: ${report.readyCount}/${report.total}`,
    `Need patch: ${report.weakCount}`,
    '',
    'Top issues:',
    ...(report.topIssues.length
      ? report.topIssues.map(item => `- ${item.label} x ${item.count}: ${item.issue}`)
      : ['- none']),
    '',
    'Weak shots:',
    ...report.shotReports
      .filter(item => !item.ready)
      .slice(0, 12)
      .map(item => `- #${item.index} ${item.title}: ${item.score} (${[...item.issues, ...item.warnings].slice(0, 2).join('; ')})`),
  ].join('\n');
  copyText(lines).then(() => showToast('Prompt audit copied')).catch(() => showToast('澶嶅埗澶辫触', false));
}

function handleProductOneClickClientPack() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = ensureProductShowcase(project);
  const packId = document.getElementById('productSamplePackSelect')?.value || showcase.samplePackId || 'skincare_client_demo';
  if (!showcase.productName || !showcase.shots.length) {
    applyProductSamplePack(showcase, packId);
  } else {
    saveProductBriefFromForm();
    refreshProductShotPrompts(showcase);
  }
  if (!showcase.imageModel || showcase.imageModel === 'gpt_image_2') {
    showcase.imageModel = 'imge-2';
    showcase.imageModelCustom = '';
  }
  const queue = getTaskQueue();
  const safety = buildProductBatchSafetyPlan(showcase, {
    targetShotIds: showcase.shots.map(shot => shot.id),
    queueStatus: queue.getStatus ? queue.getStatus() : {},
  });
  if (!safety.safeToQueue) {
    forcePersist();
    showToast(`批量安全阀：${safety.recommendedAction}`, false);
    render();
    return;
  }
  const tasks = createProductImageTasks(project, {
    regenerate: true,
    model: showcase.imageModelCustom || showcase.imageModel || 'imge-2',
  });
  queue.addBatch(tasks);
  forcePersist();
  const safetyNote = safety.warnings?.length ? '，成图后需复核' : '';
  showToast(`已进入一键接单流程：${tasks.length} 张图已入队${safetyNote}`);
  render();
}

function handleProductUseLowCostModel() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = ensureProductShowcase(project);
  showcase.imageModel = 'imge-2';
  showcase.imageModelCustom = '';
  showcase.updatedAt = Date.now();
  forcePersist();
  showToast('商品图模型已切换为官方低价版 imge-2');
  render();
}

function handleProductDownloadClientPack() {
  const project = getCurrentProject();
  if (!project) return;
  saveProductBriefFromForm();
  const showcase = ensureProductShowcase(project);
  const markdown = renderProductClientDeliveryMarkdown(project);
  const safeName = (showcase.productName || 'product-portfolio').replace(/[\\/:*?"<>|]/g, '-').slice(0, 60);
  downloadTextFile(markdown, `${safeName}_客户作品集.md`, 'text/markdown;charset=utf-8');
  showToast('客户作品集已导出');
}

async function handleProductDownloadDeliveryZip() {
  const project = getCurrentProject();
  if (!project) return;
  try {
    saveProductBriefFromForm();
    showToast('正在整理交付 ZIP...');
    const result = await buildProductDeliveryZipBlob(project);
    const url = URL.createObjectURL(result.blob);
    downloadUrl(url, result.plan.zipFileName);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    const skipped = result.skippedImages?.length || 0;
    showToast(skipped ? `交付 ZIP 已导出，${skipped} 张图片需按清单手动下载` : '交付 ZIP 已导出');
  } catch (error) {
    console.error('[ProductDeliveryZip] export failed:', error);
    showToast('交付 ZIP 导出失败', false);
  }
}

function handleProductDownloadClientFacingMd() {
  const project = getCurrentProject();
  if (!project) return;
  saveProductBriefFromForm();
  const showcase = ensureProductShowcase(project);
  const markdown = renderClientFacingDeliveryMarkdown(project);
  const safeName = (showcase.productName || 'product-delivery').replace(/[\\/:*?"<>|]/g, '-').slice(0, 60);
  downloadTextFile(markdown, `${safeName}_交付说明_客户版.md`, 'text/markdown;charset=utf-8');
  showToast('客户交付说明已导出（不含内部技术细节）');
}

function handleProductDownloadInternalReview() {
  const project = getCurrentProject();
  if (!project) return;
  saveProductBriefFromForm();
  const showcase = ensureProductShowcase(project);
  const markdown = renderInternalReviewMarkdown(project);
  const safeName = (showcase.productName || 'product-review').replace(/[\\/:*?"<>|]/g, '-').slice(0, 60);
  downloadTextFile(markdown, `${safeName}_内部复盘版.md`, 'text/markdown;charset=utf-8');
  showToast('内部复盘报告已导出（含技术细节）');
}

function handleProductOrderSaveInfo() {
  const project = getCurrentProject();
  if (!project) return;
  const clientName = document.getElementById('product-order-client-name-input')?.value || '';
  const quoteVal = parseFloat(document.getElementById('product-order-quote-input')?.value) || 0;
  setOrderClient(project, clientName, '');
  setOrderQuote(project, quoteVal);
  showToast('订单信息已保存');
}

function handleProductOrderAddNote() {
  const project = getCurrentProject();
  if (!project) return;
  const input = document.getElementById('product-order-note-input');
  const note = input?.value?.trim();
  if (!note) return;
  addOrderNote(project, note);
  input.value = '';
  showToast('备注已添加');
}

function handleProductCopyQuote() {
  const project = getCurrentProject();
  if (!project) return;
  const quote = buildQuoteText(project);
  navigator.clipboard.writeText(quote).then(() => {
    showToast('报价文案已复制到剪贴板');
  }).catch(() => showToast('复制失败'));
}

function handleProductApplyQuoteToOrder() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = ensureProductShowcase(project);
  const price = calculatePrice({
    shotCount: parseInt(document.getElementById('product-pricing-shot-count')?.textContent || 8, 10),
    styleTier: document.getElementById('product-pricing-style-tier')?.value || 'commercial',
    urgency: document.getElementById('product-pricing-urgency')?.value || 'normal',
    commercialUse: document.getElementById('product-pricing-commercial-use')?.value || 'brand_small',
    platformCount: document.getElementById('product-pricing-platform-count')?.value || 'single',
    revisionRounds: parseInt(document.getElementById('product-pricing-revisions')?.value || 2, 10),
  });
  showcase.orderQuoteAmount = price.total;
  showcase.orderStyleTier = price.styleTier;
  showcase.orderUrgency = price.urgency;
  showcase.orderCommercialUse = price.commercialUse;
  showcase.orderPlatformCount = price.platformCount;
  showcase.orderRevisionRounds = price.revisionRounds;
  showToast(`报价 ¥${price.total} 已写入订单`);
}

function handleProductPricingChange(e) {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = ensureProductShowcase(project);
  const currentCount = parseInt(document.getElementById('product-pricing-shot-count')?.textContent || '0', 10) || 0;
  const delta = e?.target?.closest('.product-pricing-inc') ? 1 : e?.target?.closest('.product-pricing-dec') ? -1 : 0;
  const nextCount = Math.max(1, currentCount + delta);
  showcase.orderQuoteShotCount = nextCount;
  showcase.orderStyleTier = document.getElementById('product-pricing-style-tier')?.value || showcase.orderStyleTier || 'commercial';
  showcase.orderUrgency = document.getElementById('product-pricing-urgency')?.value || showcase.orderUrgency || 'normal';
  showcase.orderCommercialUse = document.getElementById('product-pricing-commercial-use')?.value || showcase.orderCommercialUse || 'brand_small';
  showcase.orderPlatformCount = document.getElementById('product-pricing-platform-count')?.value || showcase.orderPlatformCount || 'single';
  showcase.orderRevisionRounds = parseInt(document.getElementById('product-pricing-revisions')?.value || showcase.orderRevisionRounds || 2, 10);
  showcase.updatedAt = Date.now();
  forcePersist();
  setTimeout(() => render(true), 100);
}

function handleProductDownloadStorefrontHtml() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  const html = renderProductStorefrontHtml(project);
  const safeName = (showcase.productName || 'product-storefront').replace(/[\\/:*?"<>|]/g, '-').slice(0, 60);
  downloadTextFile(html, `${safeName}_接单橱窗.html`, 'text/html;charset=utf-8');
  showToast('接单橱窗 HTML 已导出');
}

function handleProductFlowNext(e, target) {
  const action = target.dataset.productFlowNext || '';
  const handlers = {
    'apply-sample-pack': handleProductApplySamplePack,
    'build-plan': handleProductBuildPlan,
    'optimize-prompts': handleProductOptimizePrompts,
    'generate-missing': handleProductGenerateMissing,
    'generate-all': handleProductGenerateAll,
    'queue-reruns': handleProductQueueQualityReruns,
    'download-client-pack': handleProductDownloadClientPack,
  };
  if (action === 'wait-queue') {
    showToast('出图队列正在运行，完成后再继续质检和交付');
    return;
  }
  const handler = handlers[action];
  if (!handler) {
    showToast('当前流程步骤暂不可执行', false);
    return;
  }
  handler(e, target);
}

function handleProductCopyClientOffer() {
  const project = getCurrentProject();
  if (!project) return;
  const pack = buildProductClientDeliveryPackage(project);
  const quote = pack.quoteSheet || {};
  const offer = [
    quote.headline || pack.serviceOffer.headline,
    pack.serviceOffer.subheadline,
    '',
    ...(quote.quoteHighlights || [`推荐套餐：${pack.serviceOffer.recommendedPackage.name}（${pack.serviceOffer.recommendedPackage.priceLabel}）`]),
    '',
    '交付范围：',
    ...(quote.deliveryScope || pack.serviceOffer.sellWhat).map(item => `- ${item}`),
    '',
    '客户需要提供：',
    ...(quote.clientInputs || []).map(item => `- ${item}`),
    '',
    '重跑 / 复核规则：',
    ...(quote.revisionRules || []).map(item => `- ${item}`),
    '',
    '真实样例背书：',
    ...(quote.proofPoints || []).map(item => `- ${item}`),
    '',
    `行动引导：${quote.callToAction || pack.serviceOffer.callToAction}`,
  ].join('\n');
  copyText(offer).then(() => showToast('报价说明已复制')).catch(() => showToast('复制失败', false));
}

function handleProductCopyStorefront() {
  const project = getCurrentProject();
  if (!project) return;
  saveProductBriefFromForm();
  const markdown = renderProductStorefrontMarkdown(project);
  copyText(markdown).then(() => showToast('接单橱窗文案已复制')).catch(() => showToast('复制失败', false));
}

function handleProductCopyClientConversation() {
  const project = getCurrentProject();
  if (!project) return;
  saveProductBriefFromForm();
  const markdown = renderProductClientConversationMarkdown(project);
  copyText(markdown).then(() => showToast('客户沟通话术已复制')).catch(() => showToast('复制失败', false));
}

function handleProductCopyMissingInfo() {
  const project = getCurrentProject();
  if (!project) return;
  saveProductBriefFromForm();
  const conversation = buildProductClientConversationPack(project);
  copyText(conversation.missingInfoMessage || '').then(() => showToast('补资料提醒已复制')).catch(() => showToast('复制失败', false));
}

function handleProductCopyOrderSimulation() {
  const project = getCurrentProject();
  if (!project) return;
  saveProductBriefFromForm();
  const markdown = renderProductOrderSimulationMarkdown(project);
  copyText(markdown).then(() => showToast('真实接单模拟已复制')).catch(() => showToast('复制失败', false));
}

function handleProductCopyFinalChecklist() {
  const project = getCurrentProject();
  if (!project) return;
  saveProductBriefFromForm();
  const markdown = renderProductFinalDeliveryChecklistMarkdown(project);
  copyText(markdown).then(() => showToast('最终检查清单已复制')).catch(() => showToast('复制失败', false));
}

function handleProductQueueRerunPlan() {
  const project = getCurrentProject();
  if (!project) return;
  saveProductBriefFromForm();
  const pack = buildProductClientDeliveryPackage(project);
  const shotIds = pack.rerunPlan.items.map(item => item.shotId);
  if (!shotIds.length) {
    showToast('当前没有需要重跑的商品图', false);
    return;
  }
  clearProductTasksForShots(shotIds);
  queueProductShots(shotIds, { regenerate: true });
}

function handleProductGenerateMissing() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  const summary = buildProductBatchActionSummary(showcase);
  if (summary.blockedBy.length) {
    showToast(`请先补齐：${summary.blockedBy.join('、')}`, false);
    return;
  }
  if (!summary.groups.missingIds.length) {
    showToast('当前没有缺图需要生成', false);
    return;
  }
  queueProductShots(summary.groups.missingIds, { regenerate: true });
}

function handleProductQueueQualityReruns() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  const summary = buildProductBatchActionSummary(showcase);
  if (summary.blockedBy.length) {
    showToast(`请先补齐：${summary.blockedBy.join('、')}`, false);
    return;
  }
  if (!summary.groups.rerunIds.length) {
    showToast('当前没有风险图需要重跑', false);
    return;
  }
  clearProductTasksForShots(summary.groups.rerunIds);
  queueProductShots(summary.groups.rerunIds, { regenerate: true });
}

function handleProductCopyRerunBrief() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  const summary = buildProductBatchActionSummary(showcase);
  copyText(summary.rerunBrief).then(() => showToast('重跑清单已复制')).catch(() => showToast('复制失败', false));
}

function handleProductDownloadAllOutputs() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = ensureProductShowcase(project);
  const outputs = showcase.shots.filter(shot => shot.status === 'completed' && shot.imageUrl);
  if (!outputs.length) {
    showToast('暂无可下载成图', false);
    return;
  }
  outputs.forEach((shot, index) => {
    setTimeout(() => downloadUrl(shot.imageUrl, getProductOutputFileName(showcase, shot, index)), index * 120);
  });
  showToast(`已开始下载 ${outputs.length} 张成图`);
}

function handleProductDownloadManifest() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  const manifest = buildProductDeliveryManifest(project);
  const safeName = (showcase.productName || 'product-delivery').replace(/[\\/:*?"<>|]/g, '-').slice(0, 60);
  downloadTextFile(JSON.stringify(manifest, null, 2), `${safeName}_商品图交付清单.json`);
  showToast('商品图交付清单已导出');
}

function handleProductExportPortfolioLibrary() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  const library = buildProductImagePortfolioLibrary(project);
  const safeName = (showcase.productName || 'product-portfolio-library').replace(/[\\/:*?"<>|]/g, '-').slice(0, 60);
  downloadTextFile(JSON.stringify(library, null, 2), `${safeName}_商品图作品库.json`);
  showToast(`商品图作品库已导出：${library.total} 张`);
}

function syncProductPortfolioFilterPanel(panel) {
  if (!panel) return;
  const root = panel.closest('[data-product-portfolio-library]');
  if (!root) return;
  const active = {};
  panel.querySelectorAll('[data-product-portfolio-filter][aria-pressed="true"]').forEach(btn => {
    active[btn.dataset.productPortfolioFilter] = btn.dataset.productPortfolioFilterValue || 'all';
  });
  const items = [...root.querySelectorAll('[data-product-portfolio-library-item]')];
  let visible = 0;
  items.forEach(item => {
    const decision = active.decision || 'all';
    const category = active.category || 'all';
    const model = active.model || 'all';
    const matched = (decision === 'all' || (item.dataset.productPortfolioItemDecision || '').split(/\s+/).includes(decision))
      && (category === 'all' || item.dataset.productPortfolioItemCategory === category)
      && (model === 'all' || item.dataset.productPortfolioItemModel === model);
    item.classList.toggle('hidden', !matched);
    if (matched) visible += 1;
  });
  const countEl = root.querySelector('[data-product-portfolio-filter-count]');
  if (countEl) countEl.textContent = `显示 ${visible}/${items.length}`;
  const emptyEl = root.querySelector('[data-product-portfolio-filter-empty]');
  if (emptyEl) emptyEl.classList.toggle('hidden', visible !== 0 || items.length === 0);
}

function handleProductPortfolioFilter(e, target) {
  const panel = target.closest('[data-product-portfolio-filter-panel]');
  if (!panel) return;
  const group = target.dataset.productPortfolioFilter;
  panel.querySelectorAll(`[data-product-portfolio-filter="${CSS.escape(group)}"]`).forEach(btn => {
    const active = btn === target;
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.classList.toggle('border-accent/40', active);
    btn.classList.toggle('bg-accent/15', active);
    btn.classList.toggle('text-accent', active);
    btn.classList.toggle('border-line/70', !active);
    btn.classList.toggle('bg-bg-800', !active);
    btn.classList.toggle('text-gray-400', !active);
  });
  syncProductPortfolioFilterPanel(panel);
}

function handleProductCopyAllPrompts() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = ensureProductShowcase(project);
  const prompts = showcase.shots
    .filter(shot => shot.prompt)
    .map((shot, index) => [
      `# ${index + 1}. ${shot.title || '商品图'}`,
      `Size: ${shot.size || '1024x1024'}`,
      `Prompt: ${shot.prompt}`,
      shot.neg ? `Negative: ${shot.neg}` : '',
    ].filter(Boolean).join('\n'))
    .join('\n\n');
  if (!prompts) {
    showToast('暂无可复制 Prompt', false);
    return;
  }
  copyText(prompts).then(() => showToast('全部商品图 Prompt 已复制')).catch(() => showToast('复制失败', false));
}

function handleProductRetryFailedShots() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  const failedIds = showcase.shots.filter(shot => shot.status === 'failed').map(shot => shot.id);
  if (!failedIds.length) {
    showToast('没有失败成图可重试', false);
    return;
  }
  clearProductTasksForShots(failedIds);
  queueProductShots(failedIds, { regenerate: true });
}

function handleProductSaveServicePoster() {
  saveProductBriefFromForm();
  showToast('服务说明图已保存');
  render();
}

function handleProductApplyServicePosterTemplate() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = ensureProductShowcase(project);
  const templateId = document.getElementById('productServicePosterTemplateSelect')?.value || showcase.servicePosterTemplateId || 'clean_service';
  applyProductServicePosterTemplate(showcase, templateId);
  forcePersist();
  showToast('已套用服务说明图模板');
  render();
}

function handleProductDownloadServicePoster() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = saveProductBriefFromForm() || ensureProductShowcase(project);
  downloadProductServicePoster(showcase, `${showcase.productName || '商品图接单'}_服务说明图.png`);
  showToast('已导出服务说明图 PNG');
}

function refreshProductView() {
  render(true);
}

async function renderPromoHeroPreview(showToastOnDone = false) {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = ensureProductShowcase(project);
  const identityId = document.getElementById('promoHeroIdentitySelect')?.value || showcase.promoHeroIdentityId || 'product_service';
  const styleId = document.getElementById('promoHeroStyleSelect')?.value || showcase.promoHeroStyleId || 'clean_business';
  const serviceTitle = document.getElementById('promoHeroTitleInput')?.value || '';
  const serviceSubtitle = document.getElementById('promoHeroSubtitleInput')?.value || '';
  showcase.promoHeroIdentityId = identityId;
  showcase.promoHeroStyleId = styleId;
  showcase.serviceTitle = serviceTitle;
  showcase.serviceSubtitle = serviceSubtitle;
  showcase.updatedAt = Date.now();
  forcePersist();

  const config = buildPromoHeroConfig(identityId, styleId, showcase);
  const previewContainer = document.getElementById('promoHeroPreviewContainer');
  const existingCanvas = previewContainer?.querySelector('canvas');
  if (existingCanvas) existingCanvas.remove();

  const backgroundImage = await loadPromoHeroBackgroundImage(config.backgroundImageUrl);
  const canvas = renderPromoHeroToCanvas(config, { backgroundImage });
  canvas.style.width = '100%';
  canvas.style.height = 'auto';
  canvas.style.borderRadius = '8px';
  if (previewContainer) {
    previewContainer.innerHTML = '';
    previewContainer.style.minHeight = 'auto';
    previewContainer.appendChild(canvas);
    previewContainer.dataset.promoHeroPreview = backgroundImage ? 'with-image' : 'fallback';
  }
  if (showToastOnDone) showToast(backgroundImage ? '首图预览已刷新，已套用当前成图' : '首图预览已刷新，暂无可加载成图');
}

function handlePromoHeroRefreshPreview() {
  renderPromoHeroPreview(true).catch(error => {
    console.error('[ProductPromoHero] preview failed:', error);
    showToast('首图预览生成失败', false);
  });
}

async function handlePromoHeroDownloadPng() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = ensureProductShowcase(project);
  const identityId = document.getElementById('promoHeroIdentitySelect')?.value || showcase.promoHeroIdentityId || 'product_service';
  const styleId = document.getElementById('promoHeroStyleSelect')?.value || showcase.promoHeroStyleId || 'clean_business';
  const serviceTitle = document.getElementById('promoHeroTitleInput')?.value || '';
  const serviceSubtitle = document.getElementById('promoHeroSubtitleInput')?.value || '';
  showcase.promoHeroIdentityId = identityId;
  showcase.promoHeroStyleId = styleId;
  showcase.serviceTitle = serviceTitle;
  showcase.serviceSubtitle = serviceSubtitle;
  showcase.updatedAt = Date.now();
  forcePersist();

  const config = buildPromoHeroConfig(identityId, styleId, showcase);
  const backgroundImage = await loadPromoHeroBackgroundImage(config.backgroundImageUrl);
  const ok = downloadPromoHero(config, backgroundImage, {
    onError: error => console.error('[ProductPromoHero] download failed:', error),
  });
  showToast(ok ? '首图 PNG 已下载' : '首图 PNG 导出失败', ok);
}

function handlePortfolioToggleCaseMark() {
  const project = getCurrentProject();
  if (!project) return;
  const showcase = ensureProductShowcase(project);
  const result = markShowcaseAsPortfolioCase(showcase);
  showcase.updatedAt = Date.now();
  forcePersist();
  showToast(result.marked ? '已标记为接单案例' : '已取消案例标记');
  refreshProductView();
}

function handlePortfolioCaseUnmark(e, target) {
  const caseId = target.dataset.caseId;
  const project = getCurrentProject();
  const targetCase = getPortfolioCases([project]).find(c => c.id === caseId);
  if (!targetCase) return;
  const showcase = ensureProductShowcase(project);
  if (showcase.id !== targetCase.id && project.id !== targetCase.projectId) return;
  setShowcasePortfolioCase(showcase, false);
  showcase.updatedAt = Date.now();
  forcePersist();
  showToast('已取消案例标记');
  refreshProductView();
}

function handlePortfolioExportHtml() {
  const project = getCurrentProject();
  if (!project) return;
  const allCases = getPortfolioCases([project]);
  if (!allCases.length) {
    showToast('暂无标记的接单案例，请先标记', false);
    return;
  }
  exportPortfolioCaseHtml(allCases);
  showToast(`已导出 ${allCases.length} 个案例的 HTML 作品集`);
}

function getPrimaryPortfolioCase() {
  const project = getCurrentProject();
  if (!project) return null;
  const allCases = getPortfolioCases([project]);
  return allCases[0] || null;
}

function handlePortfolioExportSnapshotPack() {
  const primaryCase = getPrimaryPortfolioCase();
  if (!primaryCase) {
    showToast('暂无标记的接单案例，请先标记', false);
    return;
  }
  const markdown = renderPortfolioCaseSnapshotMarkdown(primaryCase);
  const safeName = (primaryCase.productName || '商品图案例').replace(/[\\/:*?"<>|]/g, '-').slice(0, 60);
  downloadTextFile(markdown, `${safeName}_案例截图说明.md`, 'text/markdown;charset=utf-8');
  showToast('案例截图说明已导出');
}

function handlePortfolioDownloadSnapshotPng() {
  const primaryCase = getPrimaryPortfolioCase();
  if (!primaryCase) {
    showToast('暂无标记的接单案例，请先标记', false);
    return;
  }
  const canvas = renderPortfolioCaseSnapshotCanvas(primaryCase);
  canvas.toBlob(blob => {
    if (!blob) {
      showToast('案例首图 PNG 导出失败', false);
      return;
    }
    const safeName = (primaryCase.productName || '商品图案例').replace(/[\\/:*?"<>|]/g, '-').slice(0, 60);
    const url = URL.createObjectURL(blob);
    downloadUrl(url, `${safeName}_案例首图.png`);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast('案例首图 PNG 已导出');
  }, 'image/png');
}

function handleStressTestDryRun(e, target) {
  const scenarioId = target.dataset.scenarioId;
  if (!scenarioId) return;
  const project = getCurrentProject();
  if (!project) return;

  const report = runStressTestDryRun(scenarioId);
  if (!project.stressTestRuns) project.stressTestRuns = [];
  const existingIdx = project.stressTestRuns.findIndex(r => r.scenarioId === scenarioId);
  if (existingIdx >= 0) {
    project.stressTestRuns[existingIdx] = report;
  } else {
    project.stressTestRuns.push(report);
  }
  project.stressTestUpdatedAt = Date.now();
  forcePersist();

  const statusText = report.overallPassed ? '✅ 全部通过' : `❌ ${report.passedSteps}/${report.totalSteps} 步通过`;
  showToast(`压测 [${report.scenarioName.split('—')[0].trim()}] ${statusText}`);
  refreshProductView();
}

function handleStressTestClear() {
  const project = getCurrentProject();
  if (!project) return;
  project.stressTestRuns = [];
  project.stressTestUpdatedAt = Date.now();
  forcePersist();
  showToast('压测结果已清除');
  refreshProductView();
}

function handleStressTestLive(e, target) {
  const project = getCurrentProject();
  if (!project) return;
  const scenarioId = target.dataset.scenarioId || 'stress_skincare';
  const report = runStressTestDryRun(scenarioId);
  if (!report.overallPassed) {
    if (!project.stressTestRuns) project.stressTestRuns = [];
    const existingIdx = project.stressTestRuns.findIndex(r => r.scenarioId === scenarioId);
    if (existingIdx >= 0) project.stressTestRuns[existingIdx] = report;
    else project.stressTestRuns.push(report);
    project.stressTestUpdatedAt = Date.now();
    forcePersist();
    showToast('Live 出图前置压测未通过，请先处理阻塞项', false);
    refreshProductView();
    return;
  }

  const count = queueProductShots(null, { regenerate: true, forceUnsafe: true });
  showToast(count > 0 ? `Live 压测已提交 ${count} 张商品图任务` : 'Live 压测没有可提交任务', count > 0);
}

function handleProductGenerateShot(e, target) {
  const shotId = target.dataset.shotId;
  if (shotId) queueProductShots([shotId], { regenerate: true });
}

function handleProductCopyPrompt(e, target) {
  const project = getCurrentProject();
  const shotId = target.dataset.shotId;
  const shot = ensureProductShowcase(project).shots.find(item => item.id === shotId);
  if (!shot?.prompt) return;
  copyText(shot.prompt).then(() => showToast('商品图 Prompt 已复制')).catch(() => showToast('复制失败', false));
}

function handleProductDeleteShot(e, target) {
  const project = getCurrentProject();
  const shotId = target.dataset.shotId;
  const showcase = ensureProductShowcase(project);
  showcase.shots = showcase.shots.filter(shot => shot.id !== shotId);
  showcase.updatedAt = Date.now();
  forcePersist();
  showToast('商品图方案已删除');
  render();
}

function handleProductClearReference() {
  const project = getCurrentProject();
  const showcase = ensureProductShowcase(project);
  showcase.referenceImageUrl = '';
  showcase.referenceImageName = '';
  refreshProductShotPrompts(showcase);
  forcePersist();
  showToast('参考图已移除');
  render();
}

function handleProductReferenceInput(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const project = getCurrentProject();
  const showcase = ensureProductShowcase(project);
  readFileAsDataURL(file).then(url => {
    showcase.referenceImageUrl = url;
    showcase.referenceImageName = file.name;
    refreshProductShotPrompts(showcase);
    forcePersist();
    showToast('商品参考图已保存');
    render();
  }).catch(() => showToast('参考图读取失败', false));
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
