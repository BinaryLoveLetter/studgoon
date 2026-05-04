import { getState, setCurrentProject, setFilter, closeModal, getCurrentCharacter, getCurrentAsset, updateAsset, addAsset, getData } from '../state.js';
import { renderAll, renderAssetView } from '../render.js';
import { showToast, escapeHtml } from '../utils.js';
import { scanModels, saveApiConfig } from '../api.js';
import { importData, saveData } from '../data.js';
import { handleComicBubbleTextChange, handleComicPanelDescChange, handleComicPanelPromptChange, handleComicChangeFont, handleComicChangeBorder, handleComicChangeGap, handleComicBubbleTypeChange, handleComicBubbleCharChange, handleComicBubblePosChange } from './handlersComic.js';
import { handleCharRefImageUpload, handleCharVisualLock, handleCharAppearanceChange, handleImportCharacter, handleCharVoiceIdChange, handleCharTtsProviderChange } from './handlersAsset.js';

const $ = sel => document.querySelector(sel);

export function closeAndToast(msg, success = true) {
  closeModal();
  renderAll();
  if (msg) showToast(msg, success);
}

export function val(id) { return $(`#${id}`)?.value?.trim() || ''; }
export function el(id) { return $(`#${id}`); }

export function saveAllEditableFields() {
  const s = getState();
  document.querySelectorAll('.editable-field').forEach(el => {
    const field = el.dataset.field;
    const idx = parseInt(el.dataset.index);
    const sub = el.dataset.sub !== undefined ? parseInt(el.dataset.sub) : -1;
    const text = el.innerText?.trim() || '';

    if (!field) return;

    if (field === 'logline.concept' && s.loglineResult) {
      s.loglineResult.concept = text;
    } else if (field === 'logline.logline' && s.loglineResult) {
      s.loglineResult.logline = text;
    } else if (field === 'script.title' && s.scriptResult) {
      s.scriptResult.title = text;
    } else if (field === 'scene.location' && s.scriptResult) {
      const sc = s.scriptResult.scenes[idx];
      if (sc) sc.location = text.replace(/^📍\s*/, '');
    } else if (field === 'scene.time' && s.scriptResult) {
      const sc = s.scriptResult.scenes[idx];
      if (sc) sc.time = text.replace(/^🕐\s*/, '');
    } else if (field === 'scene.description' && s.scriptResult) {
      const sc = s.scriptResult.scenes[idx];
      if (sc) sc.description = text;
    } else if (field === 'scene.notes' && s.scriptResult) {
      const sc = s.scriptResult.scenes[idx];
      if (sc) sc.notes = text.replace(/^🎬\s*/, '');
    } else if (field === 'dialogue.character' && s.scriptResult) {
      const sc = s.scriptResult.scenes[idx];
      if (sc && sc.dialogues[sub]) sc.dialogues[sub].character = text;
    } else if (field === 'dialogue.line' && s.scriptResult) {
      const sc = s.scriptResult.scenes[idx];
      if (sc && sc.dialogues[sub]) sc.dialogues[sub].line = text.replace(/^"|"$/g, '');
    } else if (field === 'dialogue.direction' && s.scriptResult) {
      const sc = s.scriptResult.scenes[idx];
      if (sc && sc.dialogues[sub]) sc.dialogues[sub].direction = text;
    } else if (field.startsWith('asset.char.') && s.extractedAssets) {
      const chars = s.extractedAssets.characters;
      if (chars[idx]) {
        const prop = field.replace('asset.char.', '');
        chars[idx][prop] = text;
      }
    } else if (field.startsWith('asset.scene.') && s.extractedAssets) {
      const scenes = s.extractedAssets.scenes;
      if (scenes[idx]) {
        const prop = field.replace('asset.scene.', '');
        if (prop === 'name') {
          scenes[idx][prop] = text.replace(/^🏙\s*/, '');
        } else {
          scenes[idx][prop] = text;
        }
      }
    } else if (field.startsWith('shot.') && s.shotPrompts) {
      const shots = s.shotPrompts;
      if (shots[idx]) {
        const prop = field.replace('shot.', '');
        shots[idx][prop] = text;
      }
    }
  });
}

export function readProjectConfig() {
  return {
    genre: el('cfgGenre')?.value || '悬疑',
    duration: el('cfgDuration')?.value || '60s',
    style: el('cfgStyle')?.value || '暗黑电影感',
    mood: el('cfgMood')?.value || '紧张压抑',
    visualStyle: el('cfgVisualStyle')?.value || '赛博朋克',
    characterCount: parseInt(el('cfgCharCount')?.value) || 3,
  };
}

export function handleDelegatedInput(e) {
  if (e.target.id === 'searchInput') {
    setFilter(e.target.value);
    const state = getState();
    if (state.currentView === 'assets') {
      renderAssetView();
    }
  }
  if (e.target.classList.contains('bubble-text-input')) {
    handleComicBubbleTextChange(e, e.target);
  }
  if (e.target.id === 'comicPanelDesc') {
    handleComicPanelDescChange(e, e.target);
  }
  if (e.target.id === 'comicPanelPrompt') {
    handleComicPanelPromptChange(e, e.target);
  }
  if (e.target.id === 'charAppearanceInput') {
    handleCharAppearanceChange(e);
  }
  if (e.target.id === 'charVoiceIdInput') {
    handleCharVoiceIdChange(e);
  }
}

export function handleDelegatedChange(e) {
  if (e.target.id === 'canvasModelSelect') {
    saveApiConfig({ imageModel: e.target.value });
    return;
  }
  if (e.target.id === 'projectSelect') {
    setCurrentProject(e.target.value);
    renderAll();
  }
  if (e.target.id === 'replaceAssetFileInput') {
    const file = e.target.files[0];
    if (!file) return;
    const char = getCurrentCharacter();
    const a = getCurrentAsset();
    if (!char || !a) return;
    readFileAsDataURL(file).then(url => {
      updateAsset(char.id, a.id, { imageUrl: url, type: file.type.startsWith('video/') ? 'video' : 'image' });
      renderAll();
      showToast('文件已替换');
    }).catch(err => {
      showToast(err.message || '文件读取失败', false);
    });
  }
  if (e.target.id === 'comicFontSelect') {
    handleComicChangeFont(e, e.target);
  }
  if (e.target.id === 'comicBorderWidth') {
    handleComicChangeBorder(e, e.target);
  }
  if (e.target.id === 'comicGap') {
    handleComicChangeGap(e, e.target);
  }
  if (e.target.classList.contains('bubble-type-select')) {
    handleComicBubbleTypeChange(e, e.target);
  }
  if (e.target.classList.contains('bubble-char-select')) {
    handleComicBubbleCharChange(e, e.target);
  }
  if (e.target.classList.contains('bubble-pos-select')) {
    handleComicBubblePosChange(e, e.target);
  }
  if (e.target.id === 'charRefImageUpload') {
    handleCharRefImageUpload(e);
  }
  if (e.target.id === 'charVisualLock') {
    handleCharVisualLock(e);
  }
  if (e.target.id === 'btnImportChar') {
    handleImportCharacter(e);
  }
  if (e.target.id === 'charTtsProviderInput') {
    handleCharTtsProviderChange(e);
  }
}

export async function handleScanModels() {
  const scanBtn = document.getElementById('btnScanModels');
  const scanResult = document.getElementById('scanResult');
  if (scanBtn) {
    scanBtn.disabled = true;
    scanBtn.textContent = '⏳ 扫描中...';
  }
  if (scanResult) {
    scanResult.innerHTML = `<div class="p-2.5 rounded-lg bg-bg-700 border border-line"><div class="flex items-center gap-2"><div class="pulse-dot"></div><span class="text-xs text-gray-400">正在扫描可用模型...</span></div></div>`;
  }

  try {
    const result = await scanModels();
    const imageCount = result.models.filter(m => m.type === 'image').length;
    const videoCount = result.models.filter(m => m.type === 'video').length;
    const audioCount = result.models.filter(m => m.type === 'audio').length;
    if (scanResult) {
      scanResult.innerHTML = `<div class="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20"><div class="flex items-center justify-between mb-2"><span class="text-xs text-emerald-400">✓ 扫描完成 (${result.total} 个模型)</span></div><div class="flex gap-3 text-[11px]"><span class="text-emerald-400">🖼 图像: ${imageCount}</span><span class="text-blue-400">🎬 视频: ${videoCount}</span><span class="text-purple-400">🔊 音频: ${audioCount}</span></div>${result.errors.length > 0 ? `<div class="mt-1 text-[11px] text-amber-400">${escapeHtml(result.errors.join('; '))}</div>` : ''}</div>`;
    }
    showToast(`扫描完成，发现 ${result.total} 个可用模型`);
  } catch (err) {
    if (scanResult) {
      scanResult.innerHTML = `<div class="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20"><span class="text-xs text-rose-400">✗ 扫描失败: ${escapeHtml(err.message)}</span></div>`;
    }
    showToast(`扫描失败: ${err.message}`, false);
  } finally {
    if (scanBtn) {
      scanBtn.disabled = false;
      scanBtn.textContent = '🔍 扫描可用模型';
    }
  }
}

export async function handleFileImport(e) {
  const files = Array.from(e.target.files);
  if (!files.length) return;

  const jsonFiles = files.filter(f => f.name.endsWith('.json'));
  const mediaFiles = files.filter(f => !f.name.endsWith('.json'));

  if (jsonFiles.length > 0) {
    try {
      const imported = await importData(jsonFiles[0]);
      const existingData = getData();
      imported.projects.forEach(p => {
        p.id = 'proj_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        existingData.projects.push(p);
      });
      saveData(existingData);
      renderAll();
      showToast('数据导入成功');
    } catch (err) {
      showToast('导入失败：' + err.message, false);
    }
  }

  if (mediaFiles.length > 0) {
    const char = getCurrentCharacter();
    if (!char) {
      showToast('请先选择角色再导入媒体文件', false);
      return;
    }
    for (const file of mediaFiles) {
      const imageUrl = await readFileAsDataURL(file);
      const isVideo = file.type.startsWith('video/');
      addAsset(char.id, {
        type: isVideo ? 'video' : 'image',
        title: file.name.replace(/\.[^.]+$/, ''),
        imageUrl,
        size: isVideo ? '1024x576' : '1024x1024',
      });
    }
    renderAll();
    showToast(`已导入 ${mediaFiles.length} 个媒体文件`);
  }
}

export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsDataURL(file);
  });
}

export function openFullscreenPreview(url, type) {
  const overlay = document.getElementById('fullscreenOverlay');
  const content = document.getElementById('fullscreenContent');
  if (!overlay || !content) return;
  if (type === 'video') {
    content.innerHTML = `<video src="${escapeHtml(url)}" controls autoplay class="max-w-[90vw] max-h-[90vh] rounded-lg"></video>`;
  } else {
    content.innerHTML = `<img src="${escapeHtml(url)}" class="max-w-[90vw] max-h-[90vh] object-contain rounded-lg" alt="预览" />`;
  }
  overlay.classList.remove('hidden');
  document.addEventListener('keydown', fullscreenEscHandler);
}

export function closeFullscreenPreview() {
  const overlay = document.getElementById('fullscreenOverlay');
  if (!overlay) return;
  overlay.classList.add('hidden');
  const video = overlay.querySelector('video');
  if (video) video.pause();
  document.removeEventListener('keydown', fullscreenEscHandler);
}

export function fullscreenEscHandler(e) {
  if (e.key === 'Escape') closeFullscreenPreview();
}

export function downloadAssetFile(asset) {
  if (!asset.imageUrl) return;
  const a = document.createElement('a');
  a.href = asset.imageUrl;
  a.download = `${asset.title || 'asset'}_${Date.now()}.${asset.type === 'video' ? 'mp4' : 'png'}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  showToast('开始下载');
}
