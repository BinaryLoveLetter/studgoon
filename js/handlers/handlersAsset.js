import { getCurrentAsset, getCurrentCharacter, openModal, updateAsset, getCurrentProject, addAsset, setView, updateCharacter } from '../state.js';
import { renderAll } from '../render.js';
import { showToast } from '../utils.js';
import { getApiStatus, submitAndPoll, downloadImage } from '../api.js';
import { batchGenerateFromProject, batchGenerateFromStoryboard } from '../automation.js';
import { closeAndToast, val, el, readFileAsDataURL, openFullscreenPreview, closeFullscreenPreview, downloadAssetFile } from './handlersCommon.js';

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
  const prompt = target.dataset.prompt;
  const charId = target.dataset.charId;
  const charName = target.dataset.charName;
  if (!prompt) { showToast('无可用提示词', false); return; }
  const apiStatus = getApiStatus();
  if (!apiStatus.isReady) { showToast('请先配置图像生成 API', false); return; }
  showToast(`🤖 正在生成 ${charName} 立绘…`);
  submitAndPoll(prompt, { size: '1024x1536' }).then(async (result) => {
    const imgUrl = result.images?.[0]?.url || result.images?.[0];
    if (!imgUrl) { showToast('生成完成但未获取到图片', false); return; }
    const dataUrl = await downloadImage(imgUrl);
    const proj = getCurrentProject();
    const char = proj?.characters.find(c => c.id === charId);
    if (char && char.assets?.[0]) {
      updateAsset(char.id, char.assets[0].id, { imageUrl: dataUrl, status: 'completed' });
    } else if (char) {
      const newAsset = addAsset(char.id, { title: `${charName} 立绘`, prompt, status: 'completed', imageUrl: dataUrl });
    }
    renderAll();
    showToast(`✓ ${charName} 立绘生成完成`);
  }).catch(err => {
    showToast(err.message || '图像生成失败', false);
  });
}

export function handleSubmitScene(e, target) {
  const prompt = target.dataset.prompt;
  const scriptId = target.dataset.scriptId;
  const sceneId = target.dataset.sceneId;
  const sceneName = target.dataset.sceneName;
  if (!prompt) { showToast('无可用提示词', false); return; }
  const apiStatus = getApiStatus();
  if (!apiStatus.isReady) { showToast('请先配置图像生成 API', false); return; }
  showToast(`🤖 正在生成场景 ${sceneName}…`);
  submitAndPoll(prompt, { size: '1344x768' }).then(async (result) => {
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
    showToast(`✓ 场景 ${sceneName} 生成完成`);
  }).catch(err => {
    showToast(err.message || '图像生成失败', false);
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
