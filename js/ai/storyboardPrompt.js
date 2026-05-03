import { getCurrentProject } from '../state.js';

const SCENE_TYPES = ['环境戏', '对话戏', '动作戏', '情绪戏', '转场戏', '特写戏'];

export function getSceneTypes() {
  return SCENE_TYPES;
}

export function generateStoryboardPrompt(panel, proj) {
  if (!panel || !proj) return '';

  const chars = proj.characters || [];
  const charMap = {};
  chars.forEach(c => { charMap[c.id] = c; });

  const sections = [];

  sections.push(`## 场景类型\n${panel.sceneType || '环境戏'}`);

  if (panel.visualDescription) {
    sections.push(`## 视觉描述\n${panel.visualDescription}`);
  }

  const bindings = (panel.characterBindings || [])
    .map(b => {
      const c = charMap[b.charId];
      return c ? `@${c.name} 作为 ${b.role || c.role}` : null;
    })
    .filter(Boolean);
  if (bindings.length > 0) {
    sections.push(`## 角色与场景绑定\n${bindings.join('\n')}`);
  }

  const segments = panel.timelineSegments || [];
  if (segments.length > 0) {
    const segLines = segments.map((seg, i) => {
      const prevEnd = i === 0 ? 0 : segments[i - 1].endTime;
      return `- ${prevEnd}-${seg.endTime}秒：${seg.description}${seg.dialogue ? `\n${seg.dialogue}` : ''}（${seg.note || '无台词'}）`;
    });
    sections.push(`## 时序（${segments.length}段）\n\n${segLines.join('\n\n')}`);
  }

  const mustShowItems = panel.mustShow || [];
  if (mustShowItems.length > 0) {
    sections.push(`## Must-Show\n${mustShowItems.map(i => `- ${i}`).join('\n')}`);
  }

  const cam = panel.cameraParams || {};
  if (cam.position || cam.movement || cam.focalLength || cam.axisLine) {
    const camLines = [
      cam.position ? `机位：${cam.position}` : '',
      cam.movement ? `运动：${cam.movement}` : '',
      cam.focalLength ? `焦距：${cam.focalLength}` : '',
      cam.axisLine ? `轴线：${cam.axisLine}` : '',
    ].filter(Boolean);
    if (camLines.length > 0) {
      sections.push(`## 相机\n${camLines.join('\n')}`);
    }
  }

  const audio = panel.audioDesign || {};
  const sfxList = audio.sfx || [];
  if (sfxList.length > 0) {
    const sfxLines = sfxList.map(s => `${s.timeRange} ${s.description}`).filter(Boolean);
    sections.push(`## 音频\n## 音效\n${sfxLines.join('\n')}`);
  }
  if (audio.bgm) {
    sections.push(`## 背景音乐\n${audio.bgm}`);
  }

  if (panel.negativeConstraints) {
    sections.push(`## 强制声明\n${panel.negativeConstraints}`);
  }

  if (panel.endingShot) {
    sections.push(`## 落幅\n${panel.endingShot}`);
  }

  return sections.join('\n\n');
}

export function generateImagePrompt(panel, proj, options = {}) {
  if (!panel || !proj) return '';

  const chars = proj.characters || [];
  const charMap = {};
  chars.forEach(c => { charMap[c.id] = c; });

  let prompt = '';
  const parts = [];

  if (options.style) parts.push(options.style);
  if (options.quality) parts.push(options.quality);

  if (panel.visualDescription) {
    parts.push(panel.visualDescription);
  }

  const mustShowItems = panel.mustShow || [];
  if (mustShowItems.length > 0) {
    parts.push(mustShowItems.join(', '));
  }

  const bindings = panel.characterBindings || [];
  bindings.forEach(b => {
    const c = charMap[b.charId];
    if (c?.aiPrompt) parts.push(c.aiPrompt);
    else if (c?.appearance) parts.push(c.appearance);
  });

  const cam = panel.cameraParams || {};
  if (cam.position) parts.push(cam.position + ' shot');
  if (cam.focalLength) parts.push(cam.focalLength);

  prompt = parts.filter(Boolean).join(', ');

  if (!prompt && panel.description) {
    prompt = panel.description;
  }

  return prompt;
}

export function estimateTokenCount(text) {
  if (!text) return 0;
  const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const englishWords = text.replace(/[\u4e00-\u9fa5]/g, ' ').split(/\s+/).filter(w => w.length > 0).length;
  return Math.ceil(chineseChars * 1.5 + englishWords * 1.3);
}

export function formatPanelForDisplay(panel, index, proj) {
  if (!panel) return null;

  const fullPrompt = generateStoryboardPrompt(panel, proj);
  const imagePrompt = generateImagePrompt(panel, proj);
  const tokenCount = estimateTokenCount(fullPrompt);

  const segTotal = (panel.timelineSegments || []).reduce((sum, s) => sum + (s.endTime - 0), 0) || panel.duration || 3;

  const typeLabel = panel.sceneType || '环境';
  const typeColor = {
    '环境': 'text-cyan-400',
    '对话': 'text-amber-400',
    '动作': 'text-rose-400',
    '情绪': 'text-purple-400',
    '转场': 'text-gray-400',
    '特写': 'text-emerald-400',
  }[typeLabel.slice(0,2)] || 'text-gray-400';

  return {
    index: String(index + 1).padStart(2, '0'),
    sceneType: panel.sceneType,
    typeLabel,
    typeColor,
    duration: segTotal,
    durationDisplay: `${Math.floor(segTotal)}秒`,
    tokenCount,
    tokenDisplay: `${tokenCount} Token`,
    description: panel.description || panel.visualDescription || '(空)',
    hasMustShow: (panel.mustShow || []).length > 0,
    hasCamera: !!(panel.cameraParams?.position),
    hasAudio: ((panel.audioDesign?.sfx || []).length > 0) || !!panel.audioDesign?.bgm,
    hasEnding: !!panel.endingShot,
    characterCount: (panel.characterIds || []).length,
    fullPrompt,
    imagePrompt,
  };
}
