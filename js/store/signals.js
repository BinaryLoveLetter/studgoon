import { signal, computed, effect, batch } from '@preact/signals';

const currentView = signal('assets');
const currentProjectId = signal(null);
const currentCharId = signal(null);
const currentAssetId = signal(null);
const workflowStep = signal(0);
const modalOpen = signal(null);
const modalData = signal(null);
const settingsTab = signal('comfyui');
const filter = signal('');
const sidebarOpen = signal(false);
const autoRunning = signal(false);
const autoStep = signal('');
const autoProgress = signal(0);
const generatingLocks = signal(new Set());

const loglineResult = signal(null);
const scriptResult = signal(null);
const extractedAssets = signal(null);
const shotPrompts = signal(null);
const projectConfig = signal({});

const hasLogline = computed(() => loglineResult.value !== null);
const hasScript = computed(() => scriptResult.value !== null);
const hasAssets = computed(() => extractedAssets.value !== null);
const hasShots = computed(() => shotPrompts.value !== null);
const isModalOpen = computed(() => modalOpen.value !== null);

export const appSignals = {
  currentView,
  currentProjectId,
  currentCharId,
  currentAssetId,
  workflowStep,
  modalOpen,
  modalData,
  settingsTab,
  filter,
  sidebarOpen,
  autoRunning,
  autoStep,
  autoProgress,
  generatingLocks,
  loglineResult,
  scriptResult,
  extractedAssets,
  shotPrompts,
  projectConfig,
  hasLogline,
  hasScript,
  hasAssets,
  hasShots,
  isModalOpen,
};

export function syncFromLegacyState(legacyState) {
  batch(() => {
    currentView.value = legacyState.currentView || 'assets';
    currentProjectId.value = legacyState.currentProjectId;
    currentCharId.value = legacyState.currentCharId;
    currentAssetId.value = legacyState.currentAssetId;
    workflowStep.value = legacyState.workflowStep || 0;
    modalOpen.value = legacyState.modalOpen;
    modalData.value = legacyState.modalData;
    settingsTab.value = legacyState.settingsTab || 'comfyui';
    filter.value = legacyState.filter || '';
    autoRunning.value = legacyState.autoRunning || false;
    autoStep.value = legacyState.autoStep || '';
    autoProgress.value = legacyState.autoProgress || 0;
    generatingLocks.value = legacyState.generatingLocks || new Set();
    loglineResult.value = legacyState.loglineResult;
    scriptResult.value = legacyState.scriptResult;
    extractedAssets.value = legacyState.extractedAssets;
    shotPrompts.value = legacyState.shotPrompts;
    projectConfig.value = legacyState.projectConfig || {};
  });
}

export function watchSignal(signalRef, callback) {
  return effect(() => {
    const value = signalRef.value;
    callback(value);
  });
}

export function watchView(callback) {
  return watchSignal(currentView, callback);
}

export function watchModal(callback) {
  return watchSignal(modalOpen, callback);
}

export function watchWorkflowStep(callback) {
  return watchSignal(workflowStep, callback);
}
