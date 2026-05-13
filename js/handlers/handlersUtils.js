import { closeModal, getCurrentCharacter, getCurrentAsset, updateAsset, addAsset } from '../state.js';
import { renderAll } from '../render.js';
import { showToast, escapeHtml, handleActionError } from '../utils.js';

const $ = sel => document.querySelector(sel);

export function closeAndToast(msg, success = true) {
  closeModal();
  renderAll();
  if (msg) showToast(msg, success);
}

export function val(id) { return $(`#${id}`)?.value?.trim() || ''; }
export function el(id) { return $(`#${id}`); }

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