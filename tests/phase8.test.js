import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('Preact Components', () => {
  describe('CharacterCard', () => {
    it('should export CharacterCard function', async () => {
      const mod = await import('../js/components/CharacterCard.js');
      expect(mod.CharacterCard).toBeTypeOf('function');
    });

    it('should export PanelCard function', async () => {
      const mod = await import('../js/components/CharacterCard.js');
      expect(mod.PanelCard).toBeTypeOf('function');
    });

    it('should export EmptyState function', async () => {
      const mod = await import('../js/components/CharacterCard.js');
      expect(mod.EmptyState).toBeTypeOf('function');
    });
  });

  describe('TimelineBar', () => {
    it('should export TimelineBar function', async () => {
      const mod = await import('../js/components/TimelineBar.js');
      expect(mod.TimelineBar).toBeTypeOf('function');
    });
  });

  describe('Component Index', () => {
    it('should re-export all components', async () => {
      const mod = await import('../js/components/index.js');
      expect(mod.CharacterCard).toBeTypeOf('function');
      expect(mod.PanelCard).toBeTypeOf('function');
      expect(mod.EmptyState).toBeTypeOf('function');
      expect(mod.TimelineBar).toBeTypeOf('function');
      expect(mod.ProductionQualityPanel).toBeTypeOf('function');
      expect(mod.ProductionControlPanel).toBeTypeOf('function');
    });
  });
});

describe('Signals Store', () => {
  it('should export appSignals with all signal keys', async () => {
    const { appSignals } = await import('../js/store/signals.js');
    expect(appSignals).toBeDefined();
    expect(appSignals.currentView).toBeDefined();
    expect(appSignals.currentProjectId).toBeDefined();
    expect(appSignals.workflowStep).toBeDefined();
    expect(appSignals.modalOpen).toBeDefined();
    expect(appSignals.isModalOpen).toBeDefined();
    expect(appSignals.hasLogline).toBeDefined();
  });

  it('should have computed signals derived correctly', async () => {
    const { appSignals } = await import('../js/store/signals.js');
    expect(appSignals.isModalOpen.value).toBe(false);
    expect(appSignals.hasLogline.value).toBe(false);
    expect(appSignals.hasScript.value).toBe(false);
  });

  it('should sync from legacy state', async () => {
    const { appSignals, syncFromLegacyState } = await import('../js/store/signals.js');
    syncFromLegacyState({
      currentView: 'scripts',
      workflowStep: 3,
      modalOpen: 'settings',
      loglineResult: { logline: 'test' },
    });
    expect(appSignals.currentView.value).toBe('scripts');
    expect(appSignals.workflowStep.value).toBe(3);
    expect(appSignals.modalOpen.value).toBe('settings');
    expect(appSignals.hasLogline.value).toBe(true);
  });
});

describe('Store Facade Modules', () => {
  it('characterStore should re-export state functions', async () => {
    const mod = await import('../js/store/characterStore.js');
    expect(mod.getCurrentProject).toBeTypeOf('function');
    expect(mod.addCharacter).toBeTypeOf('function');
    expect(mod.deleteCharacter).toBeTypeOf('function');
    expect(mod.addAsset).toBeTypeOf('function');
  });

  it('scriptStore should re-export script functions', async () => {
    const mod = await import('../js/store/scriptStore.js');
    expect(mod.addScript).toBeTypeOf('function');
    expect(mod.addScene).toBeTypeOf('function');
    expect(mod.addStoryboard).toBeTypeOf('function');
    expect(mod.addPanel).toBeTypeOf('function');
  });

  it('workflowStore should re-export workflow functions', async () => {
    const mod = await import('../js/store/workflowStore.js');
    expect(mod.getState).toBeTypeOf('function');
    expect(mod.setView).toBeTypeOf('function');
    expect(mod.openModal).toBeTypeOf('function');
    expect(mod.setWorkflowStep).toBeTypeOf('function');
  });

  it('store index should aggregate all stores', async () => {
    const mod = await import('../js/store/index.js');
    expect(mod.getCurrentProject).toBeTypeOf('function');
    expect(mod.addScript).toBeTypeOf('function');
    expect(mod.getState).toBeTypeOf('function');
    expect(mod.appSignals).toBeDefined();
  });
});

describe('Production Automation Flow', () => {
  it('automation module should expose end-to-end production helpers', async () => {
    const mod = await import('../js/automation.js');

    expect(mod.runProductionAutomationFlow).toBeTypeOf('function');
    expect(mod.runProductionDelivery).toBeTypeOf('function');
    expect(mod.waitForTaskQueueIdle).toBeTypeOf('function');
  });
});

describe('Modal Handler Split', () => {
  it('handlersModal should export individual handlers', async () => {
    const mod = await import('../js/handlers/handlersModal.js');
    expect(mod.handleModalConfirm).toBeTypeOf('function');
    expect(mod.handleConfirmModal).toBeTypeOf('function');
    expect(mod.handleNewProjectModal).toBeTypeOf('function');
    expect(mod.handleSettingsModal).toBeTypeOf('function');
    expect(mod.handleCharacterModal).toBeTypeOf('function');
    expect(mod.handleAssetModal).toBeTypeOf('function');
    expect(mod.handleScriptModal).toBeTypeOf('function');
    expect(mod.handleSceneModal).toBeTypeOf('function');
    expect(mod.handleDialogueModal).toBeTypeOf('function');
    expect(mod.handleStoryboardModal).toBeTypeOf('function');
    expect(mod.handlePanelModal).toBeTypeOf('function');
    expect(mod.handleTemplateModal).toBeTypeOf('function');
    expect(mod.handleSubmitToApiModal).toBeTypeOf('function');
  });

  it('handlersWorkflow 不再重导出 handleModalConfirm（已改为 app.js 直接从 handlersModal.js 导入以打破循环引用）', async () => {
    const mod = await import('../js/handlers/handlersWorkflow.js');
    expect(mod.handleModalConfirm).toBeUndefined();
  });
});
