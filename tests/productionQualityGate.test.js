import { describe, it, expect } from 'vitest';
import {
  evaluateProductionQuality,
  formatProductionQualityGate,
  getProductionQualityGateConfig,
} from '../js/pipeline/ProductionQualityGate.js';
import {
  PRE_PRODUCTION_FIX_STAGES,
  getProductionQualityFixStage,
  getProductionQualityLoopStatus,
} from '../js/pipeline/QualityAutoFix.js';
import {
  evaluateProductionDelivery,
} from '../js/pipeline/ProductionDeliveryCheck.js';
import {
  buildProductionComicPages,
  ensureProductionComicDelivery,
  evaluateProductionComicDelivery,
} from '../js/pipeline/ProductionComicDelivery.js';
import {
  evaluateProductionReadiness,
  formatProductionReadinessReport,
} from '../js/pipeline/ProductionReadinessReport.js';

function makeReadyProject() {
  return {
    id: 'proj-ready',
    name: 'Ready project',
    desc: '一个失忆侦探发现自己的搭档隐藏了关键秘密，被迫在雨夜追查真相并迎来反转',
    logline: '失忆侦探发现搭档隐藏秘密，被迫追查真相并在雨夜迎来反转',
    characters: [
      {
        id: 'char-1',
        name: '林夏',
        role: '主角',
        desc: '失忆侦探，行动果断但害怕真相',
        appearance: 'short black hair, sharp eyes, black coat',
        referenceImages: ['ref-a.png'],
        bible: { appearance: 'black coat, sharp eyes', aiPrompt: 'detective character sheet' },
        assets: [
          {
            id: 'asset-1',
            title: '角色立绘',
            prompt: 'detective in black coat, consistent face',
            model: 'sdxl',
            status: 'completed',
            imageUrl: 'asset-1.png',
            referenceImageUrl: 'ref-a.png',
          },
        ],
      },
      {
        id: 'char-2',
        name: '顾沉',
        role: '搭档',
        desc: '隐藏秘密的搭档',
        appearance: 'gray suit, calm expression',
        referenceImages: ['ref-b.png'],
        bible: { appearance: 'gray suit, calm expression' },
        assets: [
          {
            id: 'asset-2',
            title: '角色立绘',
            prompt: 'partner in gray suit',
            model: 'sdxl',
            status: 'completed',
            imageUrl: 'asset-2.png',
            referenceImageUrl: 'ref-b.png',
          },
        ],
      },
    ],
    scripts: [
      {
        id: 'script-1',
        title: '雨夜追查',
        scenes: [
          {
            id: 'scene-1',
            description: '林夏在雨夜发现秘密文件，意识到搭档在说谎，冲突爆发',
            notes: '开场钩子，秘密文件',
            dialogues: [{ characterId: 'char-1', line: '你早就知道真相。' }],
          },
          {
            id: 'scene-2',
            description: '顾沉被迫承认自己保护的是另一个更大的秘密，形成反转',
            notes: '结尾反转',
            dialogues: [{ characterId: 'char-2', line: '我骗你，是为了让你活下来。' }],
          },
          {
            id: 'scene-3',
            description: '两人决定合作追查幕后黑手，对抗升级',
            notes: '悬念收尾',
            dialogues: [{ characterId: 'char-1', line: '那就一起查到底。' }],
          },
        ],
      },
    ],
    storyboards: [
      {
        id: 'sb-1',
        scriptId: 'script-1',
        panels: [
          {
            id: 'panel-1',
            order: 1,
            description: '雨夜街口，林夏发现秘密文件',
            prompt: 'rainy alley, detective holding secret file, cinematic close up',
            cameraAngle: 'close-up',
            duration: 4,
            characterIds: ['char-1'],
            assetIds: ['asset-1'],
          },
          {
            id: 'panel-2',
            order: 2,
            description: '顾沉从阴影中出现，气氛紧张',
            prompt: 'partner appears from shadow, tense cinematic lighting',
            cameraAngle: 'medium shot',
            duration: 4,
            characterIds: ['char-2'],
            assetIds: ['asset-2'],
          },
          {
            id: 'panel-3',
            order: 3,
            description: '两人对峙，秘密揭开形成反转',
            prompt: 'two characters confrontation, reveal twist, rain reflections',
            cameraAngle: 'over shoulder',
            duration: 5,
            characterIds: ['char-1', 'char-2'],
            assetIds: ['asset-1', 'asset-2'],
          },
        ],
      },
    ],
  };
}

describe('ProductionQualityGate', () => {
  it('blocks an empty project before automation continues', () => {
    const report = evaluateProductionQuality({ id: 'empty', name: 'Empty' });

    expect(report.ready).toBe(false);
    expect(report.blockingIssues.length).toBeGreaterThan(0);
    expect(report.stages.find(stage => stage.key === 'concept').status).toBe('block');
    expect(report.nextRecommendedStage).toBe('concept');
  });

  it('passes a project that has concept, characters, script, storyboard, and assets', () => {
    const report = evaluateProductionQuality(makeReadyProject(), { readyThreshold: 60 });

    expect(report.ready).toBe(true);
    expect(report.overallScore).toBeGreaterThanOrEqual(60);
    expect(report.blockingIssues).toEqual([]);
    expect(report.stages.find(stage => stage.key === 'storyboard').status).toBe('pass');
  });

  it('warns when generated assets are not completed yet', () => {
    const project = makeReadyProject();
    for (const ch of project.characters) {
      for (const asset of ch.assets) {
        asset.status = 'pending';
        asset.imageUrl = '';
      }
    }

    const report = evaluateProductionQuality(project);
    const assetsStage = report.stages.find(stage => stage.key === 'assets');

    expect(assetsStage.status).toBe('block');
    expect(assetsStage.issues.some(issue => issue.includes('可用图像'))).toBe(true);
    expect(report.nextRecommendedStage).toBe('assets');
  });

  it('formats a compact status line', () => {
    const report = evaluateProductionQuality(makeReadyProject(), { readyThreshold: 60 });
    const line = formatProductionQualityGate(report);

    expect(line).toContain('READY');
    expect(line).toContain('Concept');
  });

  it('reads object logline values instead of treating them as generic objects', () => {
    const report = evaluateProductionQuality({
      id: 'object-logline',
      name: 'Object logline',
      logline: {
        concept: '失忆侦探在雨夜发现搭档隐藏秘密，被迫追查真相并迎来反转',
        logline: '失忆侦探发现搭档隐藏关键秘密，被迫在追杀中揭开真相',
      },
    });
    const conceptStage = report.stages.find(stage => stage.key === 'concept');

    expect(conceptStage.score).toBeGreaterThan(0);
    expect(conceptStage.metrics.length).toBeGreaterThan(10);
  });

  it('accepts storyboards linked by characterIds before rendered assetIds exist', () => {
    const project = makeReadyProject();
    for (const board of project.storyboards) {
      for (const panel of board.panels) {
        panel.characterIds = panel.assetIds.includes('asset-1') ? ['char-1'] : ['char-2'];
        panel.assetIds = [];
      }
    }

    const report = evaluateProductionQuality(project, { readyThreshold: 60 });
    const storyboardStage = report.stages.find(stage => stage.key === 'storyboard');

    expect(storyboardStage.status).toBe('pass');
    expect(storyboardStage.metrics.characterLinkedCount).toBeGreaterThan(0);
  });

  it('selects the first blocking stage for auto repair', () => {
    const report = evaluateProductionQuality({ id: 'empty', name: 'Empty' });

    expect(getProductionQualityFixStage(report)).toBe('concept');
    expect(getProductionQualityFixStage(report, 'storyboard')).toBe('concept');
  });

  it('plans the quality loop from the first failing pre-production stage', () => {
    const report = evaluateProductionQuality({ id: 'empty', name: 'Empty' });
    const status = getProductionQualityLoopStatus(report);

    expect(status.ready).toBe(false);
    expect(status.nextStage).toBe('concept');
    expect(status.blockingStages).toContain('concept');
  });

  it('treats asset generation as queue work after pre-production passes', () => {
    const project = makeReadyProject();
    for (const ch of project.characters) {
      for (const asset of ch.assets) {
        asset.status = 'pending';
        asset.imageUrl = '';
      }
    }

    const report = evaluateProductionQuality(project);
    const status = getProductionQualityLoopStatus(report, {
      stages: PRE_PRODUCTION_FIX_STAGES,
      fixWarnings: true,
    });

    expect(report.ready).toBe(false);
    expect(report.nextRecommendedStage).toBe('assets');
    expect(status.ready).toBe(true);
    expect(status.pendingStages).toEqual([]);
  });

  it('exposes stage configuration for UI integration', () => {
    const config = getProductionQualityGateConfig();

    expect(config.order).toContain('concept');
    expect(config.stages.storyboard.threshold).toBeGreaterThan(0);
  });

  it('passes delivery only when every panel is ready for composition', () => {
    const delivery = evaluateProductionDelivery(makeReadyProject(), {
      total: 0,
      pending: 0,
      running: 0,
      completed: 0,
      failed: 0,
    });

    expect(delivery.ready).toBe(true);
    expect(delivery.deliveryMode).toBe('comic');
    expect(delivery.delivered).toBe(false);
    expect(delivery.metrics.panels).toBe(3);
    expect(delivery.metrics.renderedPanels).toBe(3);
    expect(delivery.metrics.subtitlePanels).toBe(3);
    expect(delivery.metrics.durationPanels).toBe(3);
  });

  it('treats completed comic delivery as shipped without video output', () => {
    const project = makeReadyProject();
    project.lastComicDelivery = {
      createdAt: Date.now(),
      pages: 1,
      panels: 3,
      renderedPanels: 3,
      textPanels: 3,
      status: 'completed',
    };

    const delivery = evaluateProductionDelivery(project, {
      total: 0,
      pending: 0,
      running: 0,
      completed: 0,
      failed: 0,
    });

    expect(delivery.ready).toBe(true);
    expect(delivery.deliveryMode).toBe('comic');
    expect(delivery.delivered).toBe(true);
    expect(delivery.comicDelivered).toBe(true);
    expect(delivery.videoDelivered).toBe(false);
    expect(delivery.message).toContain('PNG/PDF');
  });

  it('keeps video delivery gated by final video metadata when requested', () => {
    const project = makeReadyProject();
    project.lastComicDelivery = {
      createdAt: Date.now(),
      pages: 1,
      panels: 3,
      renderedPanels: 3,
      textPanels: 3,
      status: 'completed',
    };

    const delivery = evaluateProductionDelivery(project, {
      total: 0,
      pending: 0,
      running: 0,
      completed: 0,
      failed: 0,
    }, {
      deliveryMode: 'video',
    });

    expect(delivery.ready).toBe(true);
    expect(delivery.deliveryMode).toBe('video');
    expect(delivery.delivered).toBe(false);
    expect(delivery.comicDelivered).toBe(true);
    expect(delivery.videoDelivered).toBe(false);
  });

  it('blocks delivery when the queue is still running or media is missing', () => {
    const project = makeReadyProject();
    project.lastDelivery = { createdAt: Date.now(), fileName: 'old.mp4' };
    project.characters[1].assets[0].imageUrl = '';

    const delivery = evaluateProductionDelivery(project, {
      total: 2,
      pending: 1,
      running: 1,
      completed: 0,
      failed: 0,
    });

    expect(delivery.ready).toBe(false);
    expect(delivery.delivered).toBe(false);
    expect(delivery.issues.some(issue => issue.includes('任务未完成'))).toBe(true);
    expect(delivery.issues.some(issue => issue.includes('缺少画面'))).toBe(true);
  });

  it('builds persisted comic pages from storyboard panels', () => {
    const project = makeReadyProject();
    const pages = buildProductionComicPages(project);

    expect(pages.length).toBeGreaterThan(0);
    expect(pages.flatMap(page => page.panels).length).toBe(3);
    expect(pages[0].panels[0].imageUrl).toBe('asset-1.png');
    expect(pages[0].panels[0].bubbles.length).toBeGreaterThan(0);

    project.comicPages = pages;
    const report = evaluateProductionComicDelivery(project);
    expect(report.ready).toBe(true);
    expect(report.metrics.pages).toBe(pages.length);
  });

  it('keeps storyboard order when panels from different boards restart numbering', () => {
    const project = makeReadyProject();
    project.storyboards.push({
      id: 'sb-2',
      scriptId: 'script-1',
      panels: [
        {
          id: 'panel-4',
          order: 1,
          description: '第二组分镜的开场镜头',
          prompt: 'second storyboard opening panel',
          duration: 3,
          characterIds: ['char-1'],
          assetIds: ['asset-1'],
        },
      ],
    });

    const panelIds = buildProductionComicPages(project)
      .flatMap(page => page.panels.map(panel => panel.storyboardPanelId));

    expect(panelIds).toEqual(['panel-1', 'panel-2', 'panel-3', 'panel-4']);
  });

  it('marks comic delivery after automation materializes pages', () => {
    const project = makeReadyProject();
    const report = ensureProductionComicDelivery(project);

    expect(project.comicPages.length).toBeGreaterThan(0);
    expect(project.lastComicDelivery.status).toBe('completed');
    expect(report.ready).toBe(true);
    expect(report.delivered).toBe(true);
  });

  it('passes final production readiness for a completed comic delivery contract', () => {
    const project = makeReadyProject();
    const comicDelivery = ensureProductionComicDelivery(project);
    const qualityReport = evaluateProductionQuality(project);
    const queueStatus = {
      total: 0,
      pending: 0,
      running: 0,
      completed: 0,
      failed: 0,
      isComplete: true,
    };
    const deliveryCheck = evaluateProductionDelivery(project, queueStatus, { qualityReport });
    const report = evaluateProductionReadiness(project, {
      apiStatus: {
        mode: 'mock',
        provider: 'runninghub',
        providerName: 'RunningHub',
        isReady: true,
      },
      queueStatus,
      qualityReport,
      deliveryCheck,
      comicDelivery,
    });

    expect(report.ready).toBe(true);
    expect(report.score).toBeGreaterThanOrEqual(75);
    expect(report.sections.map(section => section.key)).toEqual([
      'apiSample',
      'characterConsistency',
      'imageQuality',
      'comicPageQuality',
      'finalExport',
    ]);
    expect(report.sections.find(section => section.key === 'apiSample').status).toBe('warn');
    expect(report.sections.find(section => section.key === 'finalExport').status).toBe('pass');
    expect(formatProductionReadinessReport(report)).toContain('READY');
  });

  it('blocks production readiness when a strict real API sample is required but absent', () => {
    const project = makeReadyProject();
    const comicDelivery = ensureProductionComicDelivery(project);
    const queueStatus = { total: 0, pending: 0, running: 0, completed: 0, failed: 0 };
    const qualityReport = evaluateProductionQuality(project);
    const deliveryCheck = evaluateProductionDelivery(project, queueStatus, { qualityReport });

    const report = evaluateProductionReadiness(project, {
      apiStatus: {
        mode: 'live',
        provider: 'siliconflow',
        providerName: 'SiliconFlow',
        isReady: true,
        hasApiKey: true,
        hasApiUrl: true,
      },
      queueStatus,
      qualityReport,
      deliveryCheck,
      comicDelivery,
      requireApiSample: true,
    });

    expect(report.ready).toBe(false);
    expect(report.sections.find(section => section.key === 'apiSample').status).toBe('block');
    expect(report.blockingIssues.some(item => item.section === 'apiSample')).toBe(true);
  });

  it('blocks readiness when character consistency anchors are missing', () => {
    const project = makeReadyProject();
    for (const character of project.characters) {
      character.appearance = '';
      character.referenceImages = [];
      character.bible = null;
      character.lockedSeed = null;
      character.visualLocked = false;
      for (const asset of character.assets) {
        asset.referenceImageUrl = '';
        asset.seedLock = false;
      }
    }
    ensureProductionComicDelivery(project);

    const report = evaluateProductionReadiness(project, {
      apiStatus: { mode: 'mock', provider: 'runninghub', isReady: true },
      queueStatus: { total: 0, pending: 0, running: 0, completed: 0, failed: 0 },
    });
    const characterSection = report.sections.find(section => section.key === 'characterConsistency');

    expect(report.ready).toBe(false);
    expect(characterSection.status).toBe('block');
    expect(characterSection.issues.some(issue => issue.includes('外观锚点'))).toBe(true);
  });
});
