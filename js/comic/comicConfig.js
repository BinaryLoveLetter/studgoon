const PANEL_LAYOUTS = {
  '2-grid': { name: '二格', cols: 2, rows: 1, icon: '▥' },
  '3-grid': { name: '三格', cols: 3, rows: 1, icon: '▤' },
  '4-grid': { name: '四格', cols: 2, rows: 2, icon: '▦' },
  '6-grid': { name: '六格', cols: 3, rows: 2, icon: '▦' },
  '8-grid': { name: '八格', cols: 4, rows: 2, icon: '▦' },
  '9-grid': { name: '九格', cols: 3, rows: 3, icon: '▦' },
  'manga-2v': { name: '漫剧竖排', cols: 1, rows: 2, icon: '▯' },
  'manga-3v': { name: '漫剧三段', cols: 1, rows: 3, icon: '▯' },
  'manga-L': { name: 'L型布局', cols: 2, rows: 2, icon: '◧' },
  'manga-T': { name: 'T型布局', cols: 2, rows: 2, icon: '◨' },
  'manga-Z': { name: 'Z型布局', cols: 2, rows: 2, icon: '⬡' },
  'wide-top': { name: '宽顶窄底', cols: 1, rows: 2, icon: '▤' },
  'wide-bottom': { name: '窄顶宽底', cols: 1, rows: 2, icon: '▤' },
  'hero-top': { name: '主角大格', cols: 2, rows: 2, icon: '⬢' },
  'split-dual': { name: '双人对分', cols: 2, rows: 1, icon: '⬣' },
  'cinematic': { name: '电影宽幅', cols: 1, rows: 1, icon: '▬' },
  'manga-4v': { name: '四段竖排', cols: 1, rows: 4, icon: '▯' },
  'diagonal': { name: '对角线', cols: 2, rows: 2, icon: '◇' },
};

const TEXT_OVERLAY_TYPES = {
  subtitle: {
    name: '字幕',
    icon: '🎬',
    desc: '底部居中字幕，短剧最常用',
    position: 'bottom',
    style: 'subtitle',
  },
  narration: {
    name: '旁白',
    icon: '📢',
    desc: '画面中央半透明条，叙述/解说',
    position: 'center',
    style: 'narration',
  },
  label: {
    name: '标注',
    icon: '🏷️',
    desc: '角色头顶或角落小标签',
    position: 'top-left',
    style: 'label',
  },
  impact: {
    name: '强调',
    icon: '💥',
    desc: '全屏大字，情绪爆发/转折',
    position: 'center',
    style: 'impact',
  },
  topbar: {
    name: '顶栏',
    icon: '📌',
    desc: '顶部信息条，时间/地点/场景',
    position: 'top',
    style: 'topbar',
  },
};

const TEXT_OVERLAY_POSITIONS = [
  'bottom',
  'center',
  'top',
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
];

const COMIC_FONTS = [
  { id: 'default', name: '默认', family: 'system-ui, sans-serif' },
  { id: 'manga', name: '漫画体', family: '"Noto Sans SC", "Microsoft YaHei", sans-serif' },
  { id: 'handwrite', name: '手写体', family: '"KaiTi", "STKaiti", cursive' },
  { id: 'bold', name: '粗体标题', family: '"Noto Sans SC Black", "SimHei", sans-serif' },
];

export function getPanelLayouts() { return PANEL_LAYOUTS; }
export function getBubbleTypes() { return TEXT_OVERLAY_TYPES; }
export function getBubblePositions() { return TEXT_OVERLAY_POSITIONS; }
export function getComicFonts() { return COMIC_FONTS; }

export function createComicPage(layoutId, panels = []) {
  const layout = PANEL_LAYOUTS[layoutId] || PANEL_LAYOUTS['4-grid'];
  return {
    id: 'cp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    layoutId,
    layout,
    panels: panels.map((p, i) => createComicPanel(p, i, layout)),
    backgroundColor: '#11141b',
    borderColor: '#2a2f3d',
    borderWidth: 3,
    gap: 4,
    padding: 8,
    fontId: 'default',
  };
}

export function createComicPanel(panelData = {}, index = 0, layout = {}) {
  return {
    id: 'cpanel_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    storyboardPanelId: panelData.id || '',
    order: index + 1,
    imageUrl: panelData.imageUrl || '',
    description: panelData.description || '',
    prompt: panelData.prompt || '',
    duration: panelData.duration || 3,
    bubbles: (panelData.bubbles || []).map(b => createDialogueBubble(b)),
    zoomLevel: 1,
    panX: 0,
    panY: 0,
    sizeOverride: null,
  };
}

export function createDialogueBubble(bubbleData = {}) {
  return {
    id: 'bubble_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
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

export function getLayoutCSS(layoutId, containerWidth = 800) {
  const layout = PANEL_LAYOUTS[layoutId];
  if (!layout) return {};

  const { cols, rows } = layout;
  const isSpecial = layoutId.startsWith('manga-') || layoutId.startsWith('wide-');

  if (!isSpecial) {
    return {
      display: 'grid',
      gridTemplateColumns: `repeat(${cols}, 1fr)`,
      gridTemplateRows: `repeat(${rows}, 1fr)`,
      gap: '4px',
    };
  }

  switch (layoutId) {
    case 'manga-L':
      return {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gridTemplateRows: '1fr 1fr',
        gridTemplateAreas: '"a a" "b c"',
        gap: '4px',
      };
    case 'manga-T':
      return {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gridTemplateRows: '1fr 1fr',
        gridTemplateAreas: '"a b" "c c"',
        gap: '4px',
      };
    case 'manga-Z':
      return {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gridTemplateRows: '1fr 1fr',
        gridTemplateAreas: '"a b" "c d"',
        gap: '4px',
      };
    case 'hero-top':
      return {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gridTemplateRows: '2fr 1fr',
        gridTemplateAreas: '"a a" "b c"',
        gap: '4px',
      };
    case 'diagonal':
      return {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gridTemplateRows: '1fr 1fr',
        gridTemplateAreas: '"a b" "c d"',
        gap: '4px',
      };
    case 'wide-top':
      return {
        display: 'grid',
        gridTemplateColumns: '1fr',
        gridTemplateRows: '2fr 1fr',
        gap: '4px',
      };
    case 'wide-bottom':
      return {
        display: 'grid',
        gridTemplateColumns: '1fr',
        gridTemplateRows: '1fr 2fr',
        gap: '4px',
      };
    default:
      return {
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gridTemplateRows: `repeat(${rows}, 1fr)`,
        gap: '4px',
      };
  }
}

export function getPanelGridArea(layoutId, panelIndex) {
  const areas = {
    'manga-L': ['a', 'b', 'c'],
    'manga-T': ['a', 'b', 'c'],
    'manga-Z': ['a', 'b', 'c', 'd'],
    'hero-top': ['a', 'b', 'c'],
    'diagonal': ['a', 'b', 'c', 'd'],
  };
  const areaList = areas[layoutId];
  if (areaList && panelIndex < areaList.length) {
    return areaList[panelIndex];
  }
  return null;
}

export function suggestLayoutForPanels(panelCount, emotionPeaks = []) {
  if (panelCount === 1) return 'cinematic';
  if (panelCount === 2) return emotionPeaks.includes(0) ? 'wide-top' : '2-grid';
  if (panelCount === 3) {
    if (emotionPeaks.includes(0)) return 'manga-L';
    if (emotionPeaks.includes(2)) return 'manga-T';
    return '3-grid';
  }
  if (panelCount === 4) {
    if (emotionPeaks.length >= 2) return 'hero-top';
    return '4-grid';
  }
  if (panelCount <= 6) return '6-grid';
  if (panelCount <= 8) return '8-grid';
  return '9-grid';
}

export function autoLayoutPanels(panels) {
  if (!panels?.length) return [];
  const pages = [];
  const CHUNK_SIZES = [4, 6, 3, 4, 6];
  let offset = 0;
  let chunkIdx = 0;

  while (offset < panels.length) {
    const chunkSize = CHUNK_SIZES[chunkIdx % CHUNK_SIZES.length];
    const chunk = panels.slice(offset, offset + chunkSize);
    const emotionPeaks = [];
    chunk.forEach((p, i) => {
      if (p.isEmotionPeak || p._styleNotes?.length) emotionPeaks.push(i);
    });
    const layoutId = suggestLayoutForPanels(chunk.length, emotionPeaks);
    pages.push({ layoutId, panels: chunk });
    offset += chunkSize;
    chunkIdx++;
  }

  return pages;
}

export function getBubbleCSS(bubble) {
  const type = TEXT_OVERLAY_TYPES[bubble.type] || TEXT_OVERLAY_TYPES.subtitle;
  const pos = bubble.position || 'bottom';

  const posMap = {
    'bottom': { bottom: '0', left: '0', right: '0' },
    'top': { top: '0', left: '0', right: '0' },
    'center': { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' },
    'top-left': { top: '8px', left: '8px' },
    'top-right': { top: '8px', right: '8px' },
    'bottom-left': { bottom: '8px', left: '8px' },
    'bottom-right': { bottom: '8px', right: '8px' },
  };
  const posStyle = posMap[pos] || posMap['bottom'];

  const isFullWidth = pos === 'bottom' || pos === 'top';

  switch (type.style) {
    case 'subtitle':
      return {
        position: 'absolute',
        ...posStyle,
        width: isFullWidth ? '100%' : 'auto',
        maxWidth: isFullWidth ? '100%' : '75%',
        padding: '8px 16px 10px',
        background: bubble.bgColor || 'linear-gradient(transparent, rgba(0,0,0,0.85) 30%)',
        color: bubble.color || '#ffffff',
        fontSize: `${bubble.fontSize || 14}px`,
        fontWeight: bubble.bold ? 'bold' : '500',
        lineHeight: '1.5',
        textAlign: 'center',
        wordBreak: 'break-word',
        pointerEvents: 'none',
        zIndex: 10,
        textShadow: '0 1px 3px rgba(0,0,0,0.8)',
      };

    case 'narration':
      return {
        position: 'absolute',
        ...posStyle,
        width: isFullWidth ? '90%' : 'auto',
        maxWidth: isFullWidth ? '90%' : '75%',
        padding: '6px 14px',
        background: bubble.bgColor || 'rgba(0,0,0,0.65)',
        color: bubble.color || 'rgba(255,255,255,0.9)',
        fontSize: `${bubble.fontSize || 13}px`,
        fontWeight: bubble.bold ? 'bold' : 'normal',
        lineHeight: '1.5',
        textAlign: 'center',
        wordBreak: 'break-word',
        pointerEvents: 'none',
        zIndex: 10,
        borderRadius: '4px',
        fontStyle: 'italic',
      };

    case 'label':
      return {
        position: 'absolute',
        ...posStyle,
        padding: '2px 8px',
        background: bubble.bgColor || 'rgba(220,38,38,0.85)',
        color: bubble.color || '#ffffff',
        fontSize: `${bubble.fontSize || 11}px`,
        fontWeight: 'bold',
        lineHeight: '1.3',
        wordBreak: 'break-word',
        pointerEvents: 'none',
        zIndex: 10,
        borderRadius: '3px',
        textShadow: '0 1px 2px rgba(0,0,0,0.5)',
      };

    case 'impact':
      return {
        position: 'absolute',
        ...posStyle,
        padding: '4px 12px',
        background: bubble.bgColor || 'transparent',
        color: bubble.color || '#ffffff',
        fontSize: `${bubble.fontSize || 28}px`,
        fontWeight: '900',
        lineHeight: '1.2',
        textAlign: 'center',
        wordBreak: 'break-word',
        pointerEvents: 'none',
        zIndex: 10,
        textShadow: '0 2px 8px rgba(0,0,0,0.9), 0 0 20px rgba(220,38,38,0.4)',
        letterSpacing: '2px',
      };

    case 'topbar':
      return {
        position: 'absolute',
        ...posStyle,
        width: isFullWidth ? '100%' : 'auto',
        maxWidth: isFullWidth ? '100%' : '75%',
        padding: '4px 12px',
        background: bubble.bgColor || 'rgba(0,0,0,0.7)',
        color: bubble.color || 'rgba(255,255,255,0.8)',
        fontSize: `${bubble.fontSize || 11}px`,
        fontWeight: bubble.bold ? 'bold' : 'normal',
        lineHeight: '1.4',
        textAlign: 'center',
        wordBreak: 'break-word',
        pointerEvents: 'none',
        zIndex: 10,
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        letterSpacing: '1px',
      };

    default:
      return {
        position: 'absolute',
        ...posStyle,
        maxWidth: '75%',
        padding: '6px 12px',
        background: bubble.bgColor || 'rgba(0,0,0,0.7)',
        color: bubble.color || '#ffffff',
        fontSize: `${bubble.fontSize || 14}px`,
        fontWeight: bubble.bold ? 'bold' : 'normal',
        lineHeight: '1.4',
        wordBreak: 'break-word',
        pointerEvents: 'none',
        zIndex: 10,
      };
  }
}
