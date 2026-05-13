import { evaluateProductionDeliveryQualityGate } from './ProductionDeliveryQualityGate.js';

function toText(value) {
  return String(value ?? '').trim();
}

const DEFAULT_LAYOUTS = {
  cinematic: { name: '电影宽幅', cols: 1, rows: 1, icon: '▬' },
  '2-grid': { name: '二格', cols: 2, rows: 1, icon: '▥' },
  '3-grid': { name: '三格', cols: 3, rows: 1, icon: '▤' },
  '4-grid': { name: '四格', cols: 2, rows: 2, icon: '▦' },
  '6-grid': { name: '六格', cols: 3, rows: 2, icon: '▦' },
  '8-grid': { name: '八格', cols: 4, rows: 2, icon: '▦' },
  '9-grid': { name: '九格', cols: 3, rows: 3, icon: '▦' },
  'manga-L': { name: 'L型布局', cols: 2, rows: 2, icon: '◧' },
  'manga-T': { name: 'T型布局', cols: 2, rows: 2, icon: '◨' },
  'wide-top': { name: '宽顶窄底', cols: 1, rows: 2, icon: '▤' },
};

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

function createDialogueBubble(bubbleData = {}) {
  return {
    id: createId('bubble'),
    type: bubbleData.type || 'subtitle',
    characterId: bubbleData.characterId || '',
    characterName: bubbleData.characterName || '',
    text: bubbleData.text || '',
    position: bubbleData.position || 'bottom',
    offsetX: bubbleData.offsetX || 0,
    offsetY: bubbleData.offsetY || 0,
    fontSize: bubbleData.fontSize || 14,
    bold: bubbleData.bold || false,
    color: bubbleData.color || '#ffffff',
    bgColor: bubbleData.bgColor || '',
    borderColor: bubbleData.borderColor || '',
  };
}

function createComicPanel(panelData = {}, index = 0) {
  return {
    id: createId('cpanel'),
    storyboardPanelId: panelData.id || '',
    order: index + 1,
    imageUrl: panelData.imageUrl || '',
    description: panelData.description || '',
    prompt: panelData.prompt || '',
    duration: panelData.duration || 3,
    bubbles: (panelData.bubbles || []).map(bubble => createDialogueBubble(bubble)),
    zoomLevel: 1,
    panX: 0,
    panY: 0,
    sizeOverride: null,
  };
}

function createComicPage(layoutId, panels = []) {
  const layout = DEFAULT_LAYOUTS[layoutId] || DEFAULT_LAYOUTS['4-grid'];
  return {
    id: createId('cp'),
    layoutId,
    layout,
    panels: panels.map((panel, index) => createComicPanel(panel, index)),
    backgroundColor: '#11141b',
    borderColor: '#2a2f3d',
    borderWidth: 3,
    gap: 4,
    padding: 8,
    fontId: 'default',
  };
}

function suggestLayoutForPanels(panelCount, emotionPeaks = []) {
  if (panelCount === 1) return 'cinematic';
  if (panelCount === 2) return emotionPeaks.includes(0) ? 'wide-top' : '2-grid';
  if (panelCount === 3) {
    if (emotionPeaks.includes(0)) return 'manga-L';
    if (emotionPeaks.includes(2)) return 'manga-T';
    return '3-grid';
  }
  if (panelCount === 4) return emotionPeaks.length >= 2 ? 'manga-L' : '4-grid';
  if (panelCount <= 6) return '6-grid';
  if (panelCount <= 8) return '8-grid';
  return '9-grid';
}

function autoLayoutComicPanels(panels) {
  if (!panels?.length) return [];
  const pages = [];
  const chunkSizes = [4, 6, 3, 4, 6];
  let offset = 0;
  let chunkIndex = 0;

  while (offset < panels.length) {
    const chunkSize = chunkSizes[chunkIndex % chunkSizes.length];
    const chunk = panels.slice(offset, offset + chunkSize);
    const emotionPeaks = chunk
      .map((panel, index) => panel.isEmotionPeak ? index : -1)
      .filter(index => index >= 0);
    pages.push({ layoutId: suggestLayoutForPanels(chunk.length, emotionPeaks), panels: chunk });
    offset += chunkSize;
    chunkIndex++;
  }

  return pages;
}

function collectCharacters(project) {
  return Array.isArray(project?.characters) ? project.characters : [];
}

function collectStoryboards(project) {
  return Array.isArray(project?.storyboards) ? project.storyboards : [];
}

function collectPanels(project) {
  return collectStoryboards(project)
    .flatMap(sb => Array.isArray(sb?.panels) ? sb.panels : []);
}

function findPanelMedia(panel, project) {
  if (!panel) return '';
  if (toText(panel.imageUrl)) return panel.imageUrl;

  for (const assetId of panel.assetIds || []) {
    for (const character of collectCharacters(project)) {
      const asset = (character.assets || []).find(item => item.id === assetId && toText(item.imageUrl));
      if (asset?.imageUrl) return asset.imageUrl;
    }
  }

  return '';
}

function findStoryboardForPanel(project, panelId) {
  return collectStoryboards(project).find(sb => (sb.panels || []).some(panel => panel.id === panelId)) || null;
}

function findCharacter(project, characterId) {
  return collectCharacters(project).find(character => character.id === characterId) || null;
}

function collectSceneDialogues(project, panel) {
  const storyboard = findStoryboardForPanel(project, panel?.id);
  const script = (project?.scripts || []).find(item => item.id === storyboard?.scriptId);
  const scene = (script?.scenes || []).find(item => item.id === panel?.sceneId);
  if (!scene) return [];

  const panelCharacters = new Set(panel.characterIds || []);
  return (scene.dialogues || [])
    .filter(dialogue => !panelCharacters.size || panelCharacters.has(dialogue.characterId))
    .slice(0, 2)
    .map(dialogue => {
      const character = findCharacter(project, dialogue.characterId);
      return {
        type: 'subtitle',
        characterId: dialogue.characterId || '',
        characterName: character?.name || '',
        text: dialogue.line || '',
        position: 'bottom',
      };
    })
    .filter(bubble => toText(bubble.text));
}

function buildPanelBubbles(project, panel) {
  const bubbles = [];
  const panelDialogue = toText(panel?.dialogue);
  if (panelDialogue) {
    bubbles.push({
      type: 'subtitle',
      text: panelDialogue,
      position: 'bottom',
    });
  }

  bubbles.push(...collectSceneDialogues(project, panel));

  if (bubbles.length === 0 && toText(panel?.description)) {
    bubbles.push({
      type: 'narration',
      text: panel.description,
      position: 'bottom',
    });
  }

  return bubbles;
}

function createComicInput(project, panel) {
  return {
    id: panel.id,
    imageUrl: findPanelMedia(panel, project),
    description: panel.description || panel.visualDescription || '',
    prompt: panel.prompt || '',
    duration: panel.duration || 3,
    isEmotionPeak: panel.isEmotionPeak || panel.emotion === 'peak' || panel.emotion === '高潮',
    bubbles: buildPanelBubbles(project, panel),
  };
}

export function buildProductionComicPages(project) {
  const panelInputs = collectPanels(project).map(panel => createComicInput(project, panel));
  if (!panelInputs.length) return [];

  return autoLayoutComicPanels(panelInputs).map(pageConfig =>
    createComicPage(pageConfig.layoutId, pageConfig.panels)
  );
}

export function evaluateProductionComicDelivery(project, options = {}) {
  const panels = collectPanels(project);
  const pages = Array.isArray(project?.comicPages) ? project.comicPages : [];
  const comicPanels = pages.flatMap(page => Array.isArray(page?.panels) ? page.panels : []);
  const representedPanelIds = new Set(comicPanels.map(panel => panel.storyboardPanelId).filter(Boolean));
  const missingPanelCount = panels.filter(panel => !representedPanelIds.has(panel.id)).length;
  const renderedPanels = comicPanels.filter(panel => toText(panel?.imageUrl));
  const textPanels = comicPanels.filter(panel =>
    toText(panel?.description) || (panel?.bubbles || []).some(bubble => toText(bubble?.text))
  );
  const issues = [];
  const warnings = [];

  if (!project) {
    issues.push('请先选择项目');
  }

  if (panels.length === 0) {
    issues.push('没有可排版的分镜镜头');
  }

  if (pages.length === 0) {
    issues.push('尚未生成漫剧页');
  }

  if (missingPanelCount > 0) {
    issues.push(`仍有 ${missingPanelCount} 个分镜未进入漫剧页`);
  }

  if ((options.requirePanelMedia ?? true) && renderedPanels.length < comicPanels.length) {
    issues.push(`仍有 ${comicPanels.length - renderedPanels.length} 个漫剧分格缺少画面`);
  }

  if ((options.requireText ?? true) && textPanels.length < comicPanels.length) {
    issues.push(`仍有 ${comicPanels.length - textPanels.length} 个漫剧分格缺少字幕或旁白`);
  } else if (textPanels.length < comicPanels.length) {
    warnings.push(`有 ${comicPanels.length - textPanels.length} 个漫剧分格缺少字幕或旁白`);
  }

  const ready = issues.length === 0;

  return {
    ready,
    delivered: ready && !!project?.lastComicDelivery?.createdAt,
    message: ready ? '漫剧页已自动排版，可导出 PNG/PDF' : (issues[0] || '漫剧交付检查未通过'),
    issues,
    warnings,
    metrics: {
      panels: panels.length,
      pages: pages.length,
      comicPanels: comicPanels.length,
      renderedPanels: renderedPanels.length,
      textPanels: textPanels.length,
      missingPanelCount,
    },
    lastComicDelivery: project?.lastComicDelivery || null,
  };
}

export function ensureProductionComicDelivery(project, options = {}) {
  if (!project) return evaluateProductionComicDelivery(project, options);

  const pages = buildProductionComicPages(project);
  project.comicPages = pages;

  const report = evaluateProductionComicDelivery(project, options);
  const deliveryQualityGate = evaluateProductionDeliveryQualityGate(project, {
    ...options,
    requireDeliveredRecord: false,
    requireFileName: false,
  });
  project.lastComicDelivery = {
    createdAt: Date.now(),
    pages: report.metrics.pages,
    panels: report.metrics.comicPanels,
    renderedPanels: report.metrics.renderedPanels,
    textPanels: report.metrics.textPanels,
    status: report.ready ? 'completed' : 'blocked',
    qualityGateReady: deliveryQualityGate.ready,
    qualityGateScore: deliveryQualityGate.score,
    qualityGateSummary: deliveryQualityGate.summary,
  };

  return evaluateProductionComicDelivery(project, options);
}
