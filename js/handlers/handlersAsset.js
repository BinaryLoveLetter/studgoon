﻿﻿﻿﻿﻿﻿﻿﻿import { getCurrentAsset, getCurrentCharacter, openModal, updateAsset, getCurrentProject, addAsset, setView, updateCharacter, getData } from '../state.js';
import { renderAll } from '../render.js';
import { showToast, handleActionError } from '../utils.js';
import { getApiStatus, submitAndPoll, downloadImage, getApiConfig } from '../api.js';
import { batchGenerateFromProject, batchGenerateFromStoryboard } from '../automation.js';
import { closeAndToast, val, el, readFileAsDataURL, openFullscreenPreview, closeFullscreenPreview, downloadAssetFile } from './handlersCommon.js';
import { showLoading, hideLoading } from '../render/skeleton.js';
import { saveData } from '../data.js';
import { buildCharacterTurnaroundPrompt, buildSingleViewPrompt, buildWardrobePrompt, cameoVisionScore } from '../llm.js';
import { CHARACTER_VIEW_ANGLES, CAMEO_VISION_CONFIG } from '../v3/schema.js';
import { PROVIDERS, IMAGE_TEMPLATES } from '../providers/image.js';

function buildSubmitOptions(extraOptions = {}) {
  const config = getApiConfig();
  const opts = { ...extraOptions };
  if (config.runninghubApiKey) {
    const modelId = config.imageModel;
    if (modelId) {
      const rhProvider = PROVIDERS.runninghub;
      const modelInfo = rhProvider?.models?.find(m => m.id === modelId);
      if (modelInfo) {
        if (modelInfo.type === 'ai-app' && modelInfo.webappId) {
          opts.webappId = modelInfo.webappId;
          opts.promptNodeId = '1';
          opts.promptFieldName = 'prompt';
        }
        opts.model = modelId;
      }
    } else {
      const scannedModels = config.scannedModels || [];
      const imageModels = scannedModels.filter(m => m.type === 'image');
      if (imageModels.length > 0) {
        const bestModel = imageModels.sort((a, b) => (b.useCount || 0) - (a.useCount || 0))[0];
        opts.webappId = bestModel.id;
        opts.promptNodeId = '1';
        opts.promptFieldName = 'prompt';
      }
    }
  }
  return opts;
}

export function handleAssetNewChar(e, target) {
  openModal('new-character');
  renderAll();
}

export function handleAssetNewAsset(e, target) {
  openModal('new-asset');
  renderAll();
}

export function handleAssetFullscreen(e, target) {
  const a = getCurrentAsset();
  if (a?.imageUrl) openFullscreenPreview(a.imageUrl, a.type);
}

export function handleAssetFullscreenClose(e, target) {
  closeFullscreenPreview();
}

export function handleAssetDownload(e, target) {
  const a = getCurrentAsset();
  if (a?.imageUrl) downloadAssetFile(a);
}

export function handleAssetReplaceMedia(e, target) {
  const input = document.getElementById('replaceAssetFileInput');
  if (input) input.click();
}

export function handleAssetUploadToPreview(e, target) {
  const a = getCurrentAsset();
  const char = getCurrentCharacter();
  if (!a || !char) return;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*,video/*';
  input.onchange = async () => {
    if (input.files[0]) {
      const url = await readFileAsDataURL(input.files[0]);
      updateAsset(char.id, a.id, { imageUrl: url, type: input.files[0].type.startsWith('video/') ? 'video' : 'image' });
      renderAll();
      showToast('文件已上传');
    }
  };
  input.click();
}

export function handleSubmitChar(e, target) {
  const charId = target.dataset.charId;
  const charName = target.dataset.charName;
  const templateId = target.dataset.template || 'standing_portrait';

  const promptEl = target.closest('.blood-card')?.querySelector('.char-prompt-edit');
  const sizeEl = target.closest('.blood-card')?.querySelector('.char-size-edit');
  const prompt = promptEl?.value?.trim() || target.dataset.prompt;
  const customSize = sizeEl?.value?.trim();

  if (!prompt) { showToast('无可用提示词', false); return; }
  const apiStatus = getApiStatus();
  if (!apiStatus.isReady) { showToast('请先配置图像生成 API', false); return; }

  const template = IMAGE_TEMPLATES.character.find(t => t.id === templateId) || IMAGE_TEMPLATES.character[0];
  let finalPrompt = template.promptSuffix ? `${prompt}, ${template.promptSuffix}` : prompt;
  const finalNeg = template.negSuffix || '';
  const size = customSize || template.size || '1024x1536';

  const config = getApiConfig();
  if (config.imageModel === 'midjourney' && template.mjParams) {
    finalPrompt = `${finalPrompt} ${template.mjParams}`;
  }

  showToast(`🤖 正在生成 ${charName} ${template.name}…`);
  showLoading(`🤖 正在生成 ${charName}…`);
  submitAndPoll(finalPrompt, buildSubmitOptions({ size, neg: finalNeg })).then(async (result) => {
    const imgUrl = result.images?.[0]?.url || result.images?.[0];
    if (!imgUrl) { showToast('生成完成但未获取到图片', false); return; }
    const dataUrl = await downloadImage(imgUrl);
    const proj = getCurrentProject();
    const char = proj?.characters.find(c => c.id === charId);
    if (char && char.assets?.[0]) {
      updateAsset(char.id, char.assets[0].id, { imageUrl: dataUrl, status: 'completed', prompt: finalPrompt, size });
    } else if (char) {
      addAsset(char.id, { title: `${charName} 立绘`, prompt: finalPrompt, status: 'completed', imageUrl: dataUrl, size });
    }
    renderAll();
    hideLoading();
    showToast(`✓ ${charName} 立绘生成完成`);
  }).catch(err => {
    hideLoading();
    handleActionError(err, '图像生成失败');
  });
}

export function handleSubmitScene(e, target) {
  const scriptId = target.dataset.scriptId;
  const sceneId = target.dataset.sceneId;
  const sceneName = target.dataset.sceneName;
  const templateId = target.dataset.template || 'wide_shot';

  const promptEl = target.closest('.blood-card')?.querySelector('.scene-prompt-edit');
  const sizeEl = target.closest('.blood-card')?.querySelector('.scene-size-edit');
  const prompt = promptEl?.value?.trim() || target.dataset.prompt;
  const customSize = sizeEl?.value?.trim();

  if (!prompt) { showToast('无可用提示词', false); return; }
  const apiStatus = getApiStatus();
  if (!apiStatus.isReady) { showToast('请先配置图像生成 API', false); return; }

  const template = IMAGE_TEMPLATES.scene.find(t => t.id === templateId) || IMAGE_TEMPLATES.scene[0];
  let finalPrompt = template.promptSuffix ? `${prompt}, ${template.promptSuffix}` : prompt;
  const finalNeg = template.negSuffix || '';
  const size = customSize || template.size || '1344x768';

  const config = getApiConfig();
  if (config.imageModel === 'midjourney' && template.mjParams) {
    finalPrompt = `${finalPrompt} ${template.mjParams}`;
  }

  showToast(`🤖 正在生成场景 ${sceneName} ${template.name}…`);
  showLoading(`🤖 正在生成场景 ${sceneName}…`);
  submitAndPoll(finalPrompt, buildSubmitOptions({ size, neg: finalNeg })).then(async (result) => {
    const imgUrl = result.images?.[0]?.url || result.images?.[0];
    if (!imgUrl) { showToast('生成完成但未获取到图片', false); return; }
    const dataUrl = await downloadImage(imgUrl);
    const proj = getCurrentProject();
    let scene = null;
    if (scriptId && sceneId) {
      const script = proj?.scripts.find(s => s.id === scriptId);
      scene = script?.scenes.find(s => s.id === sceneId);
    }
    if (!scene) {
      for (const script of proj?.scripts || []) {
        scene = script.scenes.find(s => s.id === sceneId || s.location === sceneName);
        if (scene) break;
      }
    }
    if (scene) {
      scene.imageUrl = dataUrl;
      saveData(getData());
    }
    renderAll();
    hideLoading();
    showToast(`✓ 场景 ${sceneName} 生成完成`);
  }).catch(err => {
    hideLoading();
    handleActionError(err, '图像生成失败');
  });
}

export function handleBatchGenCanvas(e, target) {
  const proj = getCurrentProject();
  if (!proj) return;
  const count = batchGenerateFromProject();
  if (count === 0) { showToast('没有待生成的资产', false); return; }
  showToast(`🤖 已提交 ${count} 个图像生成任务`);
  renderAll();
}

export function handleBatchGenStoryboard(e, target) {
  const proj = getCurrentProject();
  if (!proj) return;
  const count = batchGenerateFromStoryboard();
  if (count === 0) {
    showToast('没有可生成的分镜（请先生成提示词）', false);
    return;
  }
  showToast(`🎬 已提交 ${count} 个分镜生图任务`);
  renderAll();
}

export function handleCharRefImageUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const ch = getCurrentCharacter();
  if (!ch) return;

  readFileAsDataURL(file).then(dataUrl => {
    const refImages = [...(ch.referenceImages || [])];
    refImages.push({ url: dataUrl, label: `参考${refImages.length + 1}` });
    updateCharacter(ch.id, { referenceImages: refImages });
    renderAll();
    showToast('✓ 参考图已添加');
  }).catch(err => {
    handleActionError(err, '参考图读取失败');
  });
}

export function handleCharRefImageDelete(e, target) {
  const ch = getCurrentCharacter();
  if (!ch) return;
  const idx = parseInt(target.dataset.refIdx, 10);
  if (isNaN(idx)) return;

  const refImages = [...(ch.referenceImages || [])];
  refImages.splice(idx, 1);
  updateCharacter(ch.id, { referenceImages: refImages });
  renderAll();
  showToast('✓ 参考图已删除');
}

export function handleCharVisualLock(e) {
  const ch = getCurrentCharacter();
  if (!ch) return;
  updateCharacter(ch.id, { visualLocked: e.target.checked });
  renderAll();
  showToast(e.target.checked ? '🔒 角色视觉已锁定' : '🔓 角色视觉已解锁');
}

export function handleCharAppearanceChange(e) {
  const ch = getCurrentCharacter();
  if (!ch) return;
  updateCharacter(ch.id, { appearance: e.target.value });
}

export function handleCharVoiceIdChange(e) {
  const ch = getCurrentCharacter();
  if (!ch) return;
  updateCharacter(ch.id, { voiceId: e.target.value });
}

export function handleCharTtsProviderChange(e) {
  const ch = getCurrentCharacter();
  if (!ch) return;
  updateCharacter(ch.id, { ttsProvider: e.target.value });
}

export function handleExportCharacter() {
  const ch = getCurrentCharacter();
  if (!ch) return;
  const exportData = {
    _type: 'studgoon_character',
    version: 1,
    name: ch.name,
    role: ch.role,
    desc: ch.desc,
    appearance: ch.appearance || '',
    avatarColor: ch.avatarColor || '',
    tags: ch.tags || [],
    referenceImages: ch.referenceImages || [],
    visualLocked: ch.visualLocked || false,
    exportedAt: Date.now(),
  };
  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `studgoon_char_${ch.name}_${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('✓ 角色卡已导出');
}

export function handleImportCharacter(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const data = JSON.parse(ev.target.result);
      if (data._type !== 'studgoon_character') {
        showToast('无效的角色卡文件', false);
        return;
      }
      const ch = getCurrentCharacter();
      if (!ch) return;
      const updates = {};
      if (data.appearance) updates.appearance = data.appearance;
      if (data.referenceImages?.length) updates.referenceImages = data.referenceImages;
      if (data.tags?.length) updates.tags = [...new Set([...ch.tags, ...data.tags])];
      if (data.desc) updates.desc = data.desc;
      if (data.visualLocked !== undefined) updates.visualLocked = data.visualLocked;
      updateCharacter(ch.id, updates);
      renderAll();
      showToast(`✓ 已导入角色「${data.name}」的外观设定`);
    } catch {
      showToast('角色卡文件解析失败', false);
    }
  };
  reader.readAsText(file);
}

export function handleGenerateTurnaround(e, target) {
  const charId = target.dataset.charId;
  const charName = target.dataset.charName;
  const proj = getCurrentProject();
  const char = proj?.characters.find(c => c.id === charId);
  if (!char) return;
  const apiStatus = getApiStatus();
  if (!apiStatus.isReady) { showToast('请先配置图像生成 API', false); return; }
  const prompt = buildCharacterTurnaroundPrompt(char);
  if (!prompt) { showToast('请先填写角色外貌描述', false); return; }
  showToast(`🎨 正在生成 ${charName} 四视图…`);
  submitAndPoll(prompt, buildSubmitOptions({ size: '2048x512' })).then(async (result) => {
    const imgUrl = result.images?.[0]?.url || result.images?.[0];
    if (!imgUrl) { showToast('生成完成但未获取到图片', false); return; }
    const dataUrl = await downloadImage(imgUrl);
    const viewAngleImages = CHARACTER_VIEW_ANGLES.map(va => ({
      key: va.key,
      name: va.name,
      angle: va.angle,
      imageUrl: dataUrl,
      isTurnaroundSheet: true,
    }));
    updateCharacter(charId, { viewAngleImages });
    if (CAMEO_VISION_CONFIG.enabled) {
      const score = await cameoVisionScore(dataUrl, charName, char.appearance);
      if (score) {
        updateCharacter(charId, { cameoScore: score });
        if (score.overall < CAMEO_VISION_CONFIG.scoreThreshold) {
          showToast(`⚠ 评分 ${score.overall} 低于阈值 ${CAMEO_VISION_CONFIG.scoreThreshold}，建议重新生成`, false);
        }
      }
    }
    renderAll();
    showToast(`✓ ${charName} 四视图生成完成`);
  }).catch(err => {
    handleActionError(err, '四视图生成失败');
  });
}

export function handleGenerateViewAngle(e, target) {
  const charId = target.dataset.charId;
  const viewAngle = target.dataset.viewAngle;
  const proj = getCurrentProject();
  const char = proj?.characters.find(c => c.id === charId);
  if (!char) return;
  const apiStatus = getApiStatus();
  if (!apiStatus.isReady) { showToast('请先配置图像生成 API', false); return; }
  const prompt = buildSingleViewPrompt(char, viewAngle);
  showToast(`🎨 正在生成 ${char.name} ${viewAngle} 视角…`);
  submitAndPoll(prompt, buildSubmitOptions({ size: '768x1024' })).then(async (result) => {
    const imgUrl = result.images?.[0]?.url || result.images?.[0];
    if (!imgUrl) { showToast('生成完成但未获取到图片', false); return; }
    const dataUrl = await downloadImage(imgUrl);
    const viewAngleImages = [...(char.viewAngleImages || [])];
    const idx = viewAngleImages.findIndex(v => v.key === viewAngle);
    const entry = { key: viewAngle, name: CHARACTER_VIEW_ANGLES.find(a => a.key === viewAngle)?.name || viewAngle, angle: CHARACTER_VIEW_ANGLES.find(a => a.key === viewAngle)?.angle || 0, imageUrl: dataUrl };
    if (idx >= 0) viewAngleImages[idx] = entry;
    else viewAngleImages.push(entry);
    updateCharacter(charId, { viewAngleImages });
    renderAll();
    showToast(`✓ ${char.name} ${viewAngle} 视角生成完成`);
  }).catch(err => {
    handleActionError(err, '视角图生成失败');
  });
}

export function handleGenerateWardrobe(e, target) {
  const charId = target.dataset.charId;
  const wardrobeSlot = target.dataset.wardrobeSlot;
  const proj = getCurrentProject();
  const char = proj?.characters.find(c => c.id === charId);
  if (!char) return;
  const apiStatus = getApiStatus();
  if (!apiStatus.isReady) { showToast('请先配置图像生成 API', false); return; }
  const clothingInput = document.getElementById('wardrobeClothingInput');
  const customClothing = clothingInput?.value?.trim();
  const prompt = buildWardrobePrompt(char, wardrobeSlot);
  showToast(`👗 正在生成 ${char.name} ${wardrobeSlot} 造型…`);
  submitAndPoll(prompt, buildSubmitOptions({ size: '768x1024' })).then(async (result) => {
    const imgUrl = result.images?.[0]?.url || result.images?.[0];
    if (!imgUrl) { showToast('生成完成但未获取到图片', false); return; }
    const dataUrl = await downloadImage(imgUrl);
    const wardrobes = [...(char.wardrobes || [])];
    const idx = wardrobes.findIndex(w => w.key === wardrobeSlot);
    const entry = { key: wardrobeSlot, clothing: customClothing || '', imageUrl: dataUrl };
    if (idx >= 0) wardrobes[idx] = entry;
    else wardrobes.push(entry);
    updateCharacter(charId, { wardrobes });
    renderAll();
    showToast(`✓ ${char.name} ${wardrobeSlot} 造型生成完成`);
  }).catch(err => {
    handleActionError(err, '造型生成失败');
  });
}

export function handleCameoVisionScore(e, target) {
  const charId = target.dataset.charId;
  const proj = getCurrentProject();
  const char = proj?.characters.find(c => c.id === charId);
  if (!char) return;
  const imageUrl = char.assets?.[0]?.imageUrl || char.avatarUrl;
  if (!imageUrl) { showToast('请先生成角色图片后再评分', false); return; }
  showToast('🔍 正在进行 Cameo Vision 评分…');
  cameoVisionScore(imageUrl, char.name, char.appearance).then(score => {
    if (!score) { showToast('评分失败，请检查 LLM API 配置', false); return; }
    updateCharacter(charId, { cameoScore: score });
    renderAll();
    if (score.overall >= CAMEO_VISION_CONFIG.scoreThreshold) {
      showToast(`✓ Cameo Vision 评分: ${score.overall}分 (达标)`);
    } else {
      showToast(`⚠ Cameo Vision 评分: ${score.overall}分 (低于阈值${CAMEO_VISION_CONFIG.scoreThreshold})`, false);
    }
  }).catch(err => {
    handleActionError(err, 'Cameo Vision 评分失败');
  });
}
