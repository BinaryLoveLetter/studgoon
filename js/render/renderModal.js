import { getState, getCurrentProject, getCurrentCharacter, getCurrentAsset, updateCharacter, updateAsset, getPromptTemplates, closeModal, addConsistencyAnchor } from '../state.js';
import { escapeHtml, showToast } from '../utils.js';
import { getApiStatus, isMockMode, getAllProviders, detectProviderFromUrl, getApiConfig, getClientCredentialStorageStatus, getProviderInfo, getAllVideoProviders, getVideoConfig, getVideoStatus, getAllTTSProviders, getTTSConfig, getTTSStatus } from '../api.js';
import { getLlmStatus, getAllLlmProviders, detectLlmProviderFromUrl, saveLlmConfig } from '../llm.js';
import { getComposeState } from '../compose.js';
import { getBackendConfig, loginBackend, registerBackend, testBackendHealth } from '../backendClient.js';
import { $, modalShell, inputField, gridRow } from './renderUtils.js';

async function renderAll() {
  const mod = await import('./renderCommon.js');
  mod.renderAll();
}

let modalAbortCtrl = null;

export function renderModal() {
  const state = getState();
  const overlay = $('#modalOverlay');
  const content = $('#modalContent');
  if (!overlay || !content) return;

  if (!state.modalOpen) {
    overlay.classList.add('hidden');
    if (modalAbortCtrl) { modalAbortCtrl.abort(); modalAbortCtrl = null; }
    return;
  }

  overlay.classList.remove('hidden');
  if (modalAbortCtrl) modalAbortCtrl.abort();
  modalAbortCtrl = new AbortController();
  const { signal } = modalAbortCtrl;
  const proj = getCurrentProject();

  if (state.modalOpen === 'new-character' || state.modalOpen === 'edit-character') {
    const existing = state.modalOpen === 'edit-character' ? proj?.characters.find(c => c.id === state.modalData) : null;
    const roleOpts = ['主角','女主角','反派','配角','关键人物','青春','其他'].map(r => `<option value="${r}" ${existing?.role === r ? 'selected' : ''}>${r}</option>`).join('');
    const avatarHtml = existing?.avatarUrl
      ? `<div class="flex items-center gap-3 mb-3">
          <div class="w-16 h-16 rounded-full overflow-hidden border-2 border-accent/40 flex-shrink-0">
            <img loading="lazy" src="${escapeHtml(existing.avatarUrl)}" class="w-full h-full object-cover" alt="${escapeHtml(existing.name || '角色头像')}" />
          </div>
          <div class="flex-1">
            <div class="text-xs text-gray-400 mb-1">角色立绘</div>
            <div class="flex gap-2">
              <button id="btnReplaceAvatar" class="px-3 py-1.5 rounded-lg bg-bg-700 hover:bg-bg-600 text-gray-300 text-[11px] transition border border-line">替换</button>
              <button id="btnRemoveAvatar" class="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[11px] transition border border-rose-500/20">移除</button>
            </div>
          </div>
          <input id="modalCharAvatarReplace" type="file" accept="image/*" class="hidden" />
        </div>`
      : `<div class="mb-3">
          <div id="avatarDropZone" class="border-2 border-dashed border-line rounded-xl p-4 text-center hover:border-accent/50 hover:bg-accent/5 transition cursor-pointer">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="mx-auto mb-1 text-gray-500"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <div class="text-[11px] text-gray-400">点击上传角色立绘（可选）</div>
          </div>
          <input id="modalCharAvatar" type="file" accept="image/*" class="hidden" />
          <div id="avatarPreview" class="hidden mt-2 flex items-center gap-3">
            <div class="w-12 h-12 rounded-full overflow-hidden border border-line flex-shrink-0"><img loading="lazy" id="avatarPreviewImg" class="w-full h-full object-cover" /></div>
            <span id="avatarFileName" class="text-[11px] text-gray-400"></span>
          </div>
        </div>`;
    content.innerHTML = modalShell(
      existing ? '编辑角色' : '新建角色',
      `<div class="border-b border-line pb-4 mb-2">
        <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">角色形象</h4>
        ${avatarHtml}
      </div>
      <div>
        <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">基本信息</h4>
        ${inputField('modalCharName', '角色名称 *', { value: existing ? escapeHtml(existing.name) : '', placeholder: '输入角色名称' })}
        ${inputField('modalCharRole', '角色类型', { type: 'select', value: roleOpts })}
        ${inputField('modalCharDesc', '角色描述', { rows: 3, value: existing ? escapeHtml(existing.desc) : '', placeholder: '简要描述角色特征' })}
        ${inputField('modalCharTags', '标签（逗号分隔）', { value: existing ? existing.tags.join(', ') : '', placeholder: '现代, 都市, 温柔' })}
      </div>`,
      existing ? '保存' : '创建'
    );
    setTimeout(() => {
      const dropZone = document.getElementById('avatarDropZone');
      const fileInput = document.getElementById('modalCharAvatar');
      const preview = document.getElementById('avatarPreview');
      if (dropZone && fileInput) {
        dropZone.addEventListener('click', () => fileInput.click(), { signal });
        dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('border-accent', 'bg-accent/10'); }, { signal });
        dropZone.addEventListener('dragleave', () => { dropZone.classList.remove('border-accent', 'bg-accent/10'); }, { signal });
        dropZone.addEventListener('drop', (e) => {
          e.preventDefault();
          dropZone.classList.remove('border-accent', 'bg-accent/10');
          if (e.dataTransfer.files[0]) {
            fileInput.files = e.dataTransfer.files;
            fileInput.dispatchEvent(new Event('change'));
          }
        }, { signal });
        fileInput.addEventListener('change', () => {
          const file = fileInput.files[0];
          if (!file) return;
          const url = URL.createObjectURL(file);
          const previewImg = document.getElementById('avatarPreviewImg');
          const fileName = document.getElementById('avatarFileName');
          if (previewImg) previewImg.src = url;
          if (fileName) fileName.textContent = file.name;
          if (preview) preview.classList.remove('hidden');
        }, { signal });
      }
      const replaceBtn = document.getElementById('btnReplaceAvatar');
      const replaceInput = document.getElementById('modalCharAvatarReplace');
      if (replaceBtn && replaceInput) {
        replaceBtn.addEventListener('click', () => replaceInput.click(), { signal });
      }
      const removeAvatarBtn = document.getElementById('btnRemoveAvatar');
      if (removeAvatarBtn && existing) {
        removeAvatarBtn.addEventListener('click', () => {
          updateCharacter(existing.id, { avatarUrl: '' });
          renderAll();
        }, { signal });
      }
    }, 50);
  } else if (state.modalOpen === 'new-asset' || state.modalOpen === 'edit-asset') {
    const char = getCurrentCharacter();
    const existing = state.modalOpen === 'edit-asset' && char ? char.assets.find(a => a.id === state.modalData) : null;
    const typeOpts = `<option value="image" ${existing?.type === 'image' ? 'selected' : ''}>图片</option><option value="video" ${existing?.type === 'video' ? 'selected' : ''}>视频</option>`;
    const hasImage = existing?.imageUrl;
    content.innerHTML = modalShell(
      existing ? '编辑资产' : '新建资产',
      `<div class="border-b border-line pb-4 mb-2">
        <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">媒体文件</h4>
        ${hasImage ? `
          <div class="relative aspect-video rounded-xl overflow-hidden bg-bg-700 mb-3 border border-line">
            ${existing.type === 'video'
              ? `<video src="${escapeHtml(existing.imageUrl)}" controls class="absolute inset-0 w-full h-full object-contain"></video>`
              : `<img loading="lazy" src="${escapeHtml(existing.imageUrl)}" class="absolute inset-0 w-full h-full object-contain" alt="资产预览" />`
            }
          </div>
          <div class="flex gap-2">
            <button id="btnReplaceMedia" class="flex-1 px-3 py-2 rounded-xl bg-bg-700 hover:bg-bg-600 text-gray-300 text-xs transition border border-line flex items-center justify-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              替换文件
            </button>
            <button id="btnRemoveMedia" class="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs transition border border-rose-500/20 flex items-center justify-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              移除
            </button>
          </div>
          <input id="modalAssetFileReplace" type="file" accept="image/*,video/*" class="hidden" />
        ` : `
          <div id="uploadDropZone" class="border-2 border-dashed border-line rounded-xl p-6 text-center hover:border-accent/50 hover:bg-accent/5 transition cursor-pointer">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="mx-auto mb-2 text-gray-500"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            <div class="text-xs text-gray-400 mb-1">点击或拖拽上传图片/视频</div>
            <div class="text-[11px] text-gray-500">支持 JPG, PNG, GIF, WebP, MP4, WebM</div>
          </div>
          <input id="modalAssetFile" type="file" accept="image/*,video/*" class="hidden" />
          <div id="uploadPreview" class="hidden mt-3"></div>
        `}
      </div>
      <div class="border-b border-line pb-4 mb-2">
        <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">基本信息</h4>
        ${gridRow([
          inputField('modalAssetType', '资产类型', { type: 'select', value: typeOpts }),
          inputField('modalAssetTitle', '标题 *', { value: existing ? escapeHtml(existing.title) : '', placeholder: '资产标题' }),
        ])}
      </div>
      <div class="mb-2">
        <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">提示词配方</h4>
        ${inputField('modalAssetPrompt', '提示词', { rows: 4, mono: true, value: existing ? escapeHtml(existing.prompt || '') : '', placeholder: 'AI 生成提示词' })}
        ${inputField('modalAssetNeg', '反向提示词', { rows: 2, mono: true, value: existing ? escapeHtml(existing.neg || '') : '', placeholder: '排除内容' })}
        ${gridRow([
          inputField('modalAssetModel', '模型', { value: existing ? escapeHtml(existing.model || '') : '', placeholder: 'sdxl_animaPencil_v5' }),
          inputField('modalAssetSize', '尺寸', { value: existing ? escapeHtml(existing.size || '') : '1024x1024', placeholder: '1024x1536' }),
        ])}
        ${gridRow([
          inputField('modalAssetSeed', 'Seed', { value: existing ? escapeHtml(existing.seed || '') : '-', placeholder: '-' }),
          inputField('modalAssetCfg', 'CFG', { value: existing ? escapeHtml(existing.cfg || '') : '7', placeholder: '7' }),
        ])}
        ${gridRow([
          inputField('modalAssetReferenceImageUrl', '参考图 URL', { value: existing ? escapeHtml(existing.referenceImageUrl || '') : '', placeholder: 'https://...' }),
          inputField('modalAssetLoraId', 'LoRA ID', { value: existing ? escapeHtml(existing.loraId || '') : '', placeholder: 'lora_model_xxx' }),
        ])}
        <label class="mt-2 inline-flex items-center gap-2 text-xs text-gray-400">
          <input id="modalAssetSeedLock" type="checkbox" ${existing?.seedLock ? 'checked' : ''} />
          锁定 Seed（用于角色一致性）
        </label>
      </div>`,
      existing ? '保存' : '创建'
    );
    setTimeout(() => {
      const dropZone = document.getElementById('uploadDropZone');
      const fileInput = document.getElementById('modalAssetFile');
      const preview = document.getElementById('uploadPreview');
      if (dropZone && fileInput) {
        dropZone.addEventListener('click', () => fileInput.click(), { signal });
        dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('border-accent', 'bg-accent/10'); }, { signal });
        dropZone.addEventListener('dragleave', () => { dropZone.classList.remove('border-accent', 'bg-accent/10'); }, { signal });
        dropZone.addEventListener('drop', (e) => {
          e.preventDefault();
          dropZone.classList.remove('border-accent', 'bg-accent/10');
          if (e.dataTransfer.files[0]) {
            fileInput.files = e.dataTransfer.files;
            fileInput.dispatchEvent(new Event('change'));
          }
        }, { signal });
        fileInput.addEventListener('change', () => {
          const file = fileInput.files[0];
          if (!file || !preview) return;
          const url = URL.createObjectURL(file);
          const isVideo = file.type.startsWith('video/');
          preview.innerHTML = `
            <div class="relative aspect-video rounded-xl overflow-hidden bg-bg-700 border border-line">
              ${isVideo ? `<video src="${url}" controls class="absolute inset-0 w-full h-full object-contain"></video>` : `<img loading="lazy" src="${url}" class="absolute inset-0 w-full h-full object-contain" alt="上传预览" />`}
            </div>
            <div class="flex items-center gap-2 mt-2 text-[11px] text-gray-400">
              <span>${escapeHtml(file.name)}</span>
              <span class="text-gray-600">·</span>
              <span>${(file.size / 1024).toFixed(1)} KB</span>
            </div>
          `;
          preview.classList.remove('hidden');
          const titleInput = document.getElementById('modalAssetTitle');
          if (titleInput && !titleInput.value) {
            titleInput.value = file.name.replace(/\.[^.]+$/, '');
          }
          const typeSelect = document.getElementById('modalAssetType');
          if (typeSelect) typeSelect.value = isVideo ? 'video' : 'image';
        }, { signal });
      }
      const replaceBtn = document.getElementById('btnReplaceMedia');
      const replaceInput = document.getElementById('modalAssetFileReplace');
      if (replaceBtn && replaceInput) {
        replaceBtn.addEventListener('click', () => replaceInput.click(), { signal });
      }
      const removeBtn = document.getElementById('btnRemoveMedia');
      if (removeBtn) {
        removeBtn.addEventListener('click', () => {
          const char2 = getCurrentCharacter();
          if (char2 && existing) {
            updateAsset(char2.id, existing.id, { imageUrl: '' });
            renderAll();
          }
        }, { signal });
      }
    }, 50);
  } else if (state.modalOpen === 'add-anchor') {
    const charId = state.modalData;
    content.innerHTML = modalShell(
      '添加一致性锚点',
      `<div class="space-y-3">
        <div>
          <label class="block text-xs text-gray-400 mb-1">锚点描述 *</label>
          <textarea id="modalAnchorDesc" class="w-full px-3 py-2 rounded-lg bg-bg-800 border border-line text-sm text-gray-200 focus:border-accent/50 focus:ring-1 focus:ring-accent/20 outline-none resize-y" rows="3" placeholder="例：左眉上方有一道竖直伤疤"></textarea>
        </div>
        <div>
          <label class="block text-xs text-gray-400 mb-1">类型</label>
          <select id="modalAnchorType" class="w-full px-3 py-2 rounded-lg bg-bg-800 border border-line text-sm text-gray-200 outline-none">
            <option value="appearance">外貌特征</option>
            <option value="clothing">服装特征</option>
            <option value="accessory">配饰特征</option>
          </select>
        </div>
        <p class="text-[11px] text-gray-500">一致性锚点确保角色在不同场景中保持视觉统一</p>
      </div>`,
      '添加'
    );
    setTimeout(() => {
      const saveBtn = document.getElementById('modalSaveBtn');
      if (saveBtn) {
        saveBtn.addEventListener('click', () => {
          const desc = document.getElementById('modalAnchorDesc')?.value?.trim();
          const type = document.getElementById('modalAnchorType')?.value || 'appearance';
          if (!desc) { showToast('请输入锚点描述', false); return; }
          {
            const char = getCurrentCharacter();
            if (char) {
              addConsistencyAnchor(char.id, { description: desc, type, label: '锚点' });
              closeModal();
              renderAll();
              showToast('✓ 锚点已添加');
            }
          }
        }, { signal });
      }
    }, 50);
  } else if (state.modalOpen === 'new-script') {
    content.innerHTML = modalShell(
      '新建剧本',
      inputField('modalScriptTitle', '剧本标题 *', { placeholder: '例：第一集 · 相遇' }),
      '创建'
    );
  } else if (state.modalOpen === 'new-scene') {
    const charOptions = proj ? proj.characters.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('') : '';
    content.innerHTML = modalShell(
      '新建场景',
      inputField('modalSceneLocation', '地点', { placeholder: '例：咖啡店' }) +
      inputField('modalSceneTime', '时间', { placeholder: '例：白天 / 傍晚' }) +
      inputField('modalSceneDesc', '场景描述 *', { rows: 3, placeholder: '描述场景中发生的事情' }) +
      inputField('modalSceneChars', '涉及角色（按住 Ctrl 多选）', { multiple: true, value: charOptions }) +
      inputField('modalSceneNotes', '备注', { placeholder: '拍摄/制作备注' }),
      '创建'
    );
  } else if (state.modalOpen === 'add-dialogue') {
    const [scriptId, sceneId] = (state.modalData || '').split('|');
    const script = proj?.scripts.find(s => s.id === scriptId);
    const scene = script?.scenes.find(s => s.id === sceneId);
    const charOptions = scene ? proj.characters.filter(c => scene.characters.includes(c.id)).map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('') : (proj ? proj.characters.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('') : '');
    content.innerHTML = modalShell(
      '添加对白',
      inputField('modalDlgChar', '角色', { type: 'select', value: charOptions }) +
      inputField('modalDlgLine', '对白内容 *', { rows: 3, placeholder: '角色说的话' }),
      '添加'
    );
  } else if (state.modalOpen === 'new-storyboard') {
    const scriptOptions = `<option value="">不关联</option>` + (proj ? proj.scripts.map(s => `<option value="${s.id}">${escapeHtml(s.title)}</option>`).join('') : '');
    content.innerHTML = modalShell(
      '新建分镜板',
      inputField('modalSbScript', '关联剧本', { type: 'select', value: scriptOptions }),
      '创建'
    );
  } else if (state.modalOpen === 'new-panel') {
    const sb = proj?.storyboards.find(s => s.id === state.modalData);
    const script = sb ? proj.scripts.find(s => s.id === sb.scriptId) : null;
    const sceneOptions = `<option value="">不关联</option>` + (script ? script.scenes.map(s => `<option value="${s.id}">${escapeHtml(s.location || '场景 ' + s.order)}</option>`).join('') : '');
    const charOptions = proj ? proj.characters.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('') : '';
    content.innerHTML = modalShell(
      '新建分镜',
      inputField('modalPanelScene', '关联场景', { type: 'select', value: sceneOptions }) +
      inputField('modalPanelDesc', '描述 *', { rows: 3, placeholder: '分镜画面描述' }) +
      inputField('modalPanelAngle', '镜头角度', { placeholder: '中景 / 特写 / 过肩' }) +
      inputField('modalPanelChars', '涉及角色（按住 Ctrl 多选）', { multiple: true, value: charOptions, size: 3 }) +
      inputField('modalPanelPrompt', '提示词（可选，留空则自动生成）', { rows: 3, mono: true, placeholder: 'AI 生成提示词' }),
      '创建'
    );
  } else if (state.modalOpen === 'new-template' || state.modalOpen === 'edit-template') {
    const templates = getPromptTemplates();
    const existing = state.modalOpen === 'edit-template' ? templates.find(t => t.id === state.modalData) : null;
    content.innerHTML = modalShell(
      existing ? '编辑模板' : '新建模板',
      inputField('modalTemplateName', '模板名称 *', { value: existing ? escapeHtml(existing.name) : '', placeholder: '例：电影质感人物' }) +
      inputField('modalTemplateCategory', '分类', { value: existing ? escapeHtml(existing.category || '') : '', placeholder: '例：人物 / 风景 / 风格' }) +
      inputField('modalTemplateSuffix', '提示词后缀 *', { rows: 4, mono: true, value: existing ? escapeHtml(existing.suffix || '') : '', placeholder: '追加到基础提示词后面的内容' }) +
      inputField('modalTemplateNegSuffix', '反向提示词', { rows: 2, mono: true, value: existing ? escapeHtml(existing.negSuffix || '') : '', placeholder: '排除内容' }) +
      `<div class="grid grid-cols-3 gap-3">` +
      inputField('modalTemplateModel', '默认模型', { value: existing ? escapeHtml(existing.defaultModel || '') : '', placeholder: 'sdxl' }) +
      inputField('modalTemplateSize', '默认尺寸', { value: existing ? escapeHtml(existing.defaultSize || '') : '1024x1024', placeholder: '1024x1024' }) +
      inputField('modalTemplateCfg', '默认 CFG', { value: existing ? escapeHtml(String(existing.defaultCfg || '')) : '7', placeholder: '7' }) +
      `</div>`,
      existing ? '保存' : '创建'
    );
  } else if (state.modalOpen === 'settings' || state.modalOpen === 'api-config' || state.modalOpen === 'llm-config') {
    const apiStatus = getApiStatus();
    const apiConfig = getApiConfig();
    const credentialStatus = getClientCredentialStorageStatus();
    const apiProviders = getAllProviders();
    const currentApiProvider = apiStatus.provider || 'runninghub';
    const apiProviderOpts = apiProviders.map(p =>
      `<option value="${escapeHtml(p.id)}" ${p.id === currentApiProvider ? 'selected' : ''}>${p.icon} ${escapeHtml(p.name)}</option>`
    ).join('');
    const modeOpts = `<option value="mock" ${apiStatus.mode === 'mock' ? 'selected' : ''}>Mock 模式</option><option value="live" ${apiStatus.mode === 'live' ? 'selected' : ''}>Live 模式</option>`;

    const llmStatus = getLlmStatus();
    const llmProviders = getAllLlmProviders();
    const currentLlmProvider = llmStatus.provider || 'deepseek';
    const llmProviderOpts = llmProviders.map(p =>
      `<option value="${escapeHtml(p.id)}" ${p.id === currentLlmProvider ? 'selected' : ''}>${p.icon} ${escapeHtml(p.name)}</option>`
    ).join('');
    const currentLlmProviderInfo = llmProviders.find(p => p.id === currentLlmProvider);
    const llmModelOpts = (currentLlmProviderInfo?.models || []).map(m =>
      `<option value="${escapeHtml(m)}" ${m === llmStatus.model ? 'selected' : ''}>${escapeHtml(m)}</option>`
    ).join('');

    const videoProviders = getAllVideoProviders();
    const videoConfig = getVideoConfig();
    const videoStatus = getVideoStatus();
    const videoProviderOpts = videoProviders.map(p =>
      `<option value="${escapeHtml(p.id)}" ${p.id === videoConfig.provider ? 'selected' : ''}>${p.icon} ${escapeHtml(p.name)}</option>`
    ).join('');
    const currentVideoProvider = videoProviders.find(p => p.id === videoConfig.provider);
    const videoModelOpts = (currentVideoProvider?.models || []).map(m =>
      `<option value="${escapeHtml(m)}" ${m === videoConfig.model ? 'selected' : ''}>${escapeHtml(m)}</option>`
    ).join('');

    const ttsProviders = getAllTTSProviders();
    const ttsConfig = getTTSConfig();
    const ttsStatus = getTTSStatus();
    const ttsProviderOpts = ttsProviders.map(p =>
      `<option value="${escapeHtml(p.id)}" ${p.id === ttsConfig.provider ? 'selected' : ''}>${p.icon} ${escapeHtml(p.name)}</option>`
    ).join('');
    const currentTtsProvider = ttsProviders.find(p => p.id === ttsConfig.provider);
    const backendConfig = getBackendConfig();

    const settingsTab = state.settingsTab || 'comfyui';

    const tabBtns = [
      { id: 'backend', icon: '🔐', label: '后端连接' },
      { id: 'comfyui', icon: '🖥️', label: 'ComfyUI/SD' },
      { id: 'llm', icon: '🧠', label: 'LLM 大模型' },
      { id: 'image', icon: '🖼️', label: '生图 API' },
      { id: 'video', icon: '🎬', label: '视频 API' },
      { id: 'tts', icon: '🎙️', label: '配音 API' },
    ].map(t =>
      `<button class="settings-tab px-3 py-2 text-xs font-medium rounded-lg transition whitespace-nowrap ${settingsTab === t.id ? 'bg-accent text-white' : 'text-gray-400 hover:text-gray-200 hover:bg-bg-700'}" data-settings-tab="${t.id}">${t.icon} ${t.label}</button>`
    ).join('');

    let tabContent = '';

    if (settingsTab === 'backend') {
      tabContent = `
        <div class="p-3 rounded-xl ${backendConfig.backendUrl ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-amber-500/10 border border-amber-500/20'} mb-4">
          <div class="flex items-center gap-2">
            <div class="w-2.5 h-2.5 rounded-full ${backendConfig.backendUrl ? 'bg-emerald-400' : 'bg-amber-400'} flex-shrink-0"></div>
            <div class="flex-1">
              <div class="text-xs ${backendConfig.backendUrl ? 'text-emerald-400' : 'text-amber-400'} font-medium">${backendConfig.backendUrl ? '后端地址已配置' : '未配置后端地址'}</div>
              <div class="text-[11px] text-gray-500 mt-0.5">${backendConfig.hasAuthToken ? '已保存登录凭证，代理接口可使用' : '未登录，受保护的后端代理会返回 401'}</div>
            </div>
          </div>
        </div>
        ${inputField('modalBackendUrl', '后端地址', { value: backendConfig.backendUrl || '', placeholder: 'http://127.0.0.1:8787' })}
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${inputField('modalBackendEmail', '登录邮箱', { type: 'email', placeholder: 'you@example.com' })}
          ${inputField('modalBackendPassword', '密码', { type: 'password', placeholder: '至少 6 位' })}
        </div>
        <div class="grid grid-cols-3 gap-2">
          <button id="btnBackendHealth" type="button" class="px-3 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 border border-line text-xs text-gray-300 transition">健康检查</button>
          <button id="btnBackendRegister" type="button" class="px-3 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 border border-line text-xs text-gray-300 transition">注册</button>
          <button id="btnBackendLogin" type="button" class="px-3 py-2 rounded-lg bg-accent hover:bg-accent-hover text-xs text-white transition">登录</button>
        </div>
        <div id="backendTestResult" class="hidden"></div>
        <label class="flex items-center gap-2 text-xs text-gray-400 mt-2">
          <input id="modalBackendLogout" type="checkbox" class="accent-accent" />
          保存时清除当前登录凭证
        </label>
        <p class="text-[11px] text-gray-500">后端代理会从服务端环境变量读取供应商密钥；浏览器只保存后端地址和登录凭证。</p>`;
    } else if (settingsTab === 'comfyui') {
      const credentialNoticeClass = credentialStatus.level === 'warn'
        ? 'border-amber-500/25 bg-amber-500/10 text-amber-200'
        : credentialStatus.level === 'safe'
          ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200'
          : 'border-line/40 bg-bg-800/45 text-gray-400';
      tabContent = `
        <div class="flex items-center gap-3 p-3 rounded-xl ${apiStatus.isReady ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-amber-500/10 border border-amber-500/20'} mb-4">
          <div class="w-3 h-3 rounded-full ${apiStatus.isReady ? 'bg-emerald-400' : 'bg-amber-400'} flex-shrink-0"></div>
          <div class="flex-1">
            <div class="text-xs ${apiStatus.isReady ? 'text-emerald-400' : 'text-amber-400'} font-medium">${apiStatus.isReady ? `${apiStatus.providerIcon} ${apiStatus.providerName} 就绪` : '⚠ 需要配置'}</div>
            <div class="text-[11px] text-gray-500 mt-0.5">${apiStatus.mode === 'mock' ? 'Mock 模式（模拟数据）' : 'Live 模式（真实 API）'} · 密钥: ${apiStatus.hasApiKey ? '已配置' : '未配置'}</div>
          </div>
        </div>
        ${inputField('modalApiProvider', '供应商', { type: 'select', value: apiProviderOpts })}
        <div id="runningHubFields" class="${currentApiProvider === 'runninghub' || !currentApiProvider ? '' : 'hidden'} space-y-3">
          ${inputField('modalApiKey', 'RunningHub API Key', { type: 'password', value: apiConfig.runninghubApiKey || '', placeholder: '输入 RunningHub API Key' })}
          <div class="flex gap-2">
            <button id="btnScanModels" class="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition flex items-center justify-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              扫描可用模型
            </button>
          </div>
          <div id="scanResult" class="p-3 rounded-xl bg-bg-700 border border-line">
            ${apiStatus.scannedModels.length > 0
              ? `<div class="flex items-center justify-between mb-2"><span class="text-xs text-gray-400">已扫描模型 (${apiStatus.scannedModels.length})</span><span class="text-[11px] text-gray-500">${apiStatus.lastScanTime ? new Date(apiStatus.lastScanTime).toLocaleString() : ''}</span></div><div class="flex gap-4 text-[11px]"><span class="text-emerald-400">🖼 ${apiStatus.scannedModels.filter(m => m.type === 'image').length}</span><span class="text-blue-400">🎬 ${apiStatus.scannedModels.filter(m => m.type === 'video').length}</span><span class="text-purple-400">🔊 ${apiStatus.scannedModels.filter(m => m.type === 'audio').length}</span></div>`
              : '<span class="text-xs text-gray-500">输入 API Key 后点击「扫描可用模型」</span>'
            }
          </div>
        </div>
        <div id="customApiFields" class="${currentApiProvider === 'runninghub' || !currentApiProvider ? 'hidden' : ''} space-y-3">
          ${inputField('modalApiUrl', 'API URL', { value: apiConfig.customApiUrl || '', placeholder: 'https://api.example.com' })}
          <div id="detectedProviderHint" class="p-2 rounded-lg bg-bg-700 border border-line text-xs text-gray-400 hidden"></div>
          ${inputField('modalApiKeyCustom', 'API Key', { type: 'password', value: apiConfig.customApiKey || '', placeholder: '输入 API Key' })}
        </div>
        <div data-client-credential-storage="${escapeHtml(credentialStatus.status)}" class="rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${credentialNoticeClass}">
          ${escapeHtml(credentialStatus.message)}
        </div>
        ${gridRow([
          inputField('modalApiMode', '模式', { type: 'select', value: modeOpts }),
          inputField('modalApiCorsProxy', 'CORS 代理', { value: apiConfig.corsProxy || '', placeholder: 'https://cors.example.com/' }),
        ])}
        <p class="text-[11px] text-gray-500">RunningHub、本地 ComfyUI、自建 SD 服务统一在此配置。浏览器直调 API 可能受限，可配置代理。</p>`;
    } else if (settingsTab === 'llm') {
      tabContent = `
        <div class="flex items-center gap-2 p-2.5 rounded-lg ${llmStatus.isReady ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-amber-500/10 border border-amber-500/20'} mb-4">
          <div class="w-2 h-2 rounded-full ${llmStatus.isReady ? 'bg-emerald-400' : 'bg-amber-400'}"></div>
          <span class="text-xs ${llmStatus.isReady ? 'text-emerald-400' : 'text-amber-400'}">${llmStatus.isReady ? `${llmStatus.providerIcon} ${llmStatus.providerName} 就绪 · ${llmStatus.model}` : '需要配置 LLM API'}</span>
        </div>
        ${inputField('modalLlmProvider', '供应商', { type: 'select', value: llmProviderOpts })}
        ${inputField('modalLlmApiKey', llmStatus.backendProxy ? 'API Key（可选）' : 'API Key *', { type: 'password', value: llmStatus.apiKey || '', placeholder: llmStatus.backendProxy ? '后端代理已配置，可留空' : '输入 API Key' })}
        ${inputField('modalLlmModel', '模型', { type: 'select', value: llmModelOpts || `<option value="">-- 选择模型 --</option>` })}
        <button id="btnTestLlm" class="w-full px-4 py-2.5 rounded-xl bg-bg-700 hover:bg-bg-600 text-gray-300 text-sm font-medium transition border border-line flex items-center justify-center gap-2">🔌 测试连接</button>
        <div id="llmTestResult" class="hidden"></div>
        <details class="group"><summary class="text-[11px] text-gray-500 hover:text-gray-300 cursor-pointer select-none flex items-center gap-1"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="transition-transform group-open:rotate-90"><polyline points="9 6 15 12 9 18"/></svg>高级选项</summary>
        <div class="mt-2 space-y-3">
        ${inputField('modalLlmApiUrl', 'API URL', { value: llmStatus.apiUrl || '', placeholder: currentLlmProviderInfo?.baseUrl || 'https://api.deepseek.com' })}
        <p class="text-[11px] text-gray-500 -mt-1">留空则使用供应商默认地址</p>
        ${inputField('modalLlmCorsProxy', 'CORS 代理（可选）', { value: llmStatus.corsProxy || '', placeholder: 'https://cors-proxy.example.com/' })}
        <p class="text-[11px] text-gray-500 -mt-1">${import.meta.env.DEV ? '🟢 开发模式下已自动通过 Vite 代理转发请求，通常无需填写此项' : '浏览器直接调用 API 可能遇到跨域限制，可填入 CORS 代理地址解决'}</p>
        </div></details>
        <div class="mt-3 pt-3 border-t border-line"><span class="text-[11px] text-gray-500">没有密钥？</span> <a href="https://platform.deepseek.com/" target="_blank" class="text-[11px] text-accent hover:underline">DeepSeek 注册送额度</a></div>`;
    } else if (settingsTab === 'image') {
      const recommendedProviders = apiProviders.filter(p => p.recommended);
      const otherProviders = apiProviders.filter(p => !p.recommended);
      const currentProviderInfo = apiProviders.find(p => p.id === currentApiProvider) || apiProviders[0];
      const currentModels = currentProviderInfo?.models || [];
      const credentialNoticeClass = credentialStatus.level === 'warn'
        ? 'border-amber-500/25 bg-amber-500/10 text-amber-200'
        : credentialStatus.level === 'safe'
          ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-200'
          : 'border-line/40 bg-bg-800/45 text-gray-400';
      const modelOpts = currentModels.length > 0
        ? (() => {
            if (currentProviderInfo?.id === 'runninghub') {
              const groups = {};
              currentModels.forEach(m => {
                const g = m.group || '其他';
                if (!groups[g]) groups[g] = [];
                groups[g].push(m);
              });
              return Object.entries(groups).map(([g, ms]) =>
                `<optgroup label="${escapeHtml(g)}">${ms.map(m => `<option value="${escapeHtml(m.id)}" ${apiConfig.imageModel === m.id ? 'selected' : ''}>${escapeHtml(m.name)} — ${escapeHtml(m.desc)}</option>`).join('')}</optgroup>`
              ).join('');
            }
            return currentModels.map(m => `<option value="${escapeHtml(m.id)}" ${apiConfig.imageModel === m.id ? 'selected' : ''}>${escapeHtml(m.name)} — ${escapeHtml(m.desc)}</option>`).join('');
          })()
        : '';

      tabContent = `
        <div class="p-3 rounded-xl ${apiStatus.isReady ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-amber-500/10 border border-amber-500/20'} mb-4">
          <div class="flex items-center gap-2">
            <div class="w-2.5 h-2.5 rounded-full ${apiStatus.isReady ? 'bg-emerald-400' : 'bg-amber-400'} flex-shrink-0"></div>
            <div class="flex-1">
              <div class="text-xs ${apiStatus.isReady ? 'text-emerald-400' : 'text-amber-400'} font-medium">${apiStatus.isReady ? `${apiStatus.providerIcon} ${apiStatus.providerName} 就绪` : '⚠ 需要配置生图 API'}</div>
              <div class="text-[11px] text-gray-500 mt-0.5">${apiStatus.mode === 'mock' ? 'Mock 模式（模拟图片）' : `Live 模式 · ${apiStatus.providerName}`}</div>
            </div>
          </div>
        </div>

        <div class="mb-4">
          <div class="text-xs font-bold text-accent/70 uppercase tracking-widest mb-2">🔥 推荐供应商（2025 最强）</div>
          <div class="space-y-2">
            ${recommendedProviders.map(p => `
              <label class="flex items-start gap-3 p-3 rounded-xl border ${currentApiProvider === p.id ? 'border-accent/50 bg-accent/5' : 'border-line/30 bg-bg-900/30'} cursor-pointer hover:border-accent/30 transition">
                <input type="radio" name="imageProvider" value="${p.id}" ${currentApiProvider === p.id ? 'checked' : ''} class="mt-1 accent-accent" />
                <div class="flex-1">
                  <div class="text-sm font-medium text-gray-200">${p.icon} ${p.name}</div>
                  <div class="text-[11px] text-gray-400 mt-0.5">${p.description}</div>
                  <div class="text-[10px] text-emerald-400/70 mt-1">✦ ${p.recommendedReason || ''}</div>
                </div>
              </label>
            `).join('')}
          </div>
        </div>

        <div class="mb-4">
          <div class="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">其他供应商</div>
          <div class="space-y-1.5">
            ${otherProviders.map(p => `
              <label class="flex items-center gap-3 p-2.5 rounded-lg border ${currentApiProvider === p.id ? 'border-accent/50 bg-accent/5' : 'border-line/20'} cursor-pointer hover:border-accent/20 transition">
                <input type="radio" name="imageProvider" value="${p.id}" ${currentApiProvider === p.id ? 'checked' : ''} class="accent-accent" />
                <div class="flex-1">
                  <div class="text-xs font-medium text-gray-300">${p.icon} ${p.name}</div>
                  <div class="text-[10px] text-gray-500">${p.description}</div>
                </div>
              </label>
            `).join('')}
          </div>
        </div>

        <div class="space-y-3">
          ${currentProviderInfo?.authType !== 'none' ? inputField('modalImageApiKey', apiStatus.backendProxy ? `${currentProviderInfo?.authLabel || 'API Key'}（可选）` : (currentProviderInfo?.authLabel || 'API Key'), { type: 'password', value: currentApiProvider === 'runninghub' ? (apiConfig.runninghubApiKey || '') : (apiConfig.customApiKey || ''), placeholder: apiStatus.backendProxy ? '后端代理已配置，可留空' : (currentProviderInfo?.authPlaceholder || '输入 API Key') }) : ''}
          ${currentProviderInfo?.authType !== 'none' ? `<div data-client-credential-storage="${escapeHtml(credentialStatus.status)}" class="rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${credentialNoticeClass}">${escapeHtml(credentialStatus.message)}</div>` : ''}
          ${modelOpts ? inputField('modalImageModel', '生图模型', { type: 'select', value: `<option value="">默认模型</option>${modelOpts}` }) : ''}
          <div id="rhModelInfo" class="${currentApiProvider === 'runninghub' && currentModels.length > 0 ? '' : 'hidden'} p-2 rounded-lg bg-bg-800/50 border border-line/20">
            <div class="text-[11px] text-gray-400" id="rhModelDesc">${(() => {
              const sel = currentModels.find(m => m.id === (apiConfig.imageModel || currentProviderInfo?.defaultModel));
              return sel ? `<span class="text-accent/70">${sel.name}</span>: ${sel.desc}${sel.type === 'ai-app' ? ' · <span class="text-amber-400/70">AI应用模式</span>' : ''}` : '选择模型查看详情';
            })()}</div>
          </div>
          ${currentProviderInfo?.authType !== 'none' && currentProviderInfo?.id !== 'runninghub' ? inputField('modalImageApiUrl', 'API URL（可选）', { value: apiConfig.customApiUrl || '', placeholder: currentProviderInfo?.baseUrl || 'https://api.example.com' }) : ''}
        </div>

        <div class="mt-3 p-2.5 rounded-lg bg-bg-700/50 border border-line/30">
          <div class="text-[10px] text-gray-500">💡 商品图建议优先使用 GPT Image 2；批量草稿可用 GPT Image 2 低价版，角色/风格参考再切换悠船 V6。</div>
        </div>

        <div class="mt-3 flex gap-2">
          <a href="https://cloud.siliconflow.cn/" target="_blank" class="text-[11px] text-accent hover:underline">🔥 硅基流动注册（送额度）</a>
          <span class="text-gray-600">·</span>
          <a href="https://fal.ai/" target="_blank" class="text-[11px] text-accent hover:underline">⚡ fal.ai 注册</a>
        </div>`;
    } else if (settingsTab === 'video') {
      tabContent = `
        <div class="flex items-center gap-2 p-2.5 rounded-lg ${videoStatus.configured ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-amber-500/10 border border-amber-500/20'} mb-4">
          <div class="w-2 h-2 rounded-full ${videoStatus.configured ? 'bg-emerald-400' : 'bg-amber-400'}"></div>
          <span class="text-xs ${videoStatus.configured ? 'text-emerald-400' : 'text-amber-400'}">${videoStatus.configured ? `${videoStatus.providerIcon} ${videoStatus.providerName} 就绪` : '未配置视频 API'}</span>
        </div>
        ${inputField('modalVideoProvider', '供应商', { type: 'select', value: videoProviderOpts })}
        ${inputField('modalVideoApiKey', videoStatus.backendProxy ? 'API Key（可选）' : 'API Key', { type: 'password', value: videoConfig.apiKey || '', placeholder: videoStatus.backendProxy ? '后端代理已配置，可留空' : (currentVideoProvider?.authPlaceholder || '输入 API Key') })}
        ${videoModelOpts ? inputField('modalVideoModel', '模型', { type: 'select', value: videoModelOpts }) : inputField('modalVideoModel', '模型', { value: videoConfig.model || '', placeholder: currentVideoProvider?.defaultModel || '输入模型名称' })}
        <details class="group"><summary class="text-[11px] text-gray-500 hover:text-gray-300 cursor-pointer select-none flex items-center gap-1"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="transition-transform group-open:rotate-90"><polyline points="9 6 15 12 9 18"/></svg>高级选项</summary>
        <div class="mt-2 space-y-3">
        ${inputField('modalVideoApiUrl', 'API URL', { value: videoConfig.apiUrl || '', placeholder: currentVideoProvider?.baseUrl || 'https://api.example.com' })}
        <p class="text-[11px] text-gray-500 -mt-1">留空则使用供应商默认地址</p>
        ${inputField('modalVideoCorsProxy', 'CORS 代理（可选）', { value: videoConfig.corsProxy || '', placeholder: 'https://cors.example.com/' })}
        </div></details>`;
    } else if (settingsTab === 'tts') {
      tabContent = `
        <div class="flex items-center gap-2 p-2.5 rounded-lg ${ttsStatus.configured ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-amber-500/10 border border-amber-500/20'} mb-4">
          <div class="w-2 h-2 rounded-full ${ttsStatus.configured ? 'bg-emerald-400' : 'bg-amber-400'}"></div>
          <span class="text-xs ${ttsStatus.configured ? 'text-emerald-400' : 'text-amber-400'}">${ttsStatus.configured ? `${ttsStatus.providerIcon} ${ttsStatus.providerName} 就绪` : '未配置配音 API'}</span>
        </div>
        ${inputField('modalTtsProvider', '供应商', { type: 'select', value: ttsProviderOpts })}
        <div id="ttsApiKeyFields" class="space-y-3">
          ${currentTtsProvider?.authType !== 'none' ? inputField('modalTtsApiKey', ttsStatus.backendProxy ? 'API Key（可选）' : 'API Key', { type: 'password', value: ttsConfig.apiKey || '', placeholder: ttsStatus.backendProxy ? '后端代理已配置，可留空' : (currentTtsProvider?.authPlaceholder || '输入 API Key') }) : '<p class="text-xs text-gray-500">此供应商无需 API Key</p>'}
        </div>
        ${inputField('modalTtsVoice', '音色', { value: ttsConfig.voice || currentTtsProvider?.defaultVoice || '', placeholder: '留空使用默认音色' })}
        <details class="group"><summary class="text-[11px] text-gray-500 hover:text-gray-300 cursor-pointer select-none flex items-center gap-1"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="transition-transform group-open:rotate-90"><polyline points="9 6 15 12 9 18"/></svg>高级选项</summary>
        <div class="mt-2 space-y-3">
        ${inputField('modalTtsApiUrl', 'API URL', { value: ttsConfig.apiUrl || '', placeholder: currentTtsProvider?.baseUrl || 'https://api.example.com' })}
        <p class="text-[11px] text-gray-500 -mt-1">留空则使用供应商默认地址</p>
        ${inputField('modalTtsCorsProxy', 'CORS 代理（可选）', { value: ttsConfig.corsProxy || '', placeholder: 'https://cors.example.com/' })}
        </div></details>`;
    }

    content.innerHTML = modalShell(
      '⚙️ 设置',
      `<div class="flex gap-1 mb-4 overflow-x-auto pb-1 border-b border-line">${tabBtns}</div>` +
      `<div id="settingsTabContent">${tabContent}</div>` +
      `<div class="mt-4 pt-3 border-t border-line flex items-center justify-between">
        <span class="text-[11px] text-gray-500">首次使用？</span>
        <button id="btnResetOnboarding" class="text-[11px] text-accent hover:text-accent-hover transition">重新播放新手引导</button>
      </div>`,
      '保存配置'
    );
    setTimeout(() => {
      document.querySelectorAll('.settings-tab').forEach(btn => {
        btn.addEventListener('click', () => {
          const tab = btn.dataset.settingsTab;
          state.settingsTab = tab;
          renderModal();
        }, { signal });
      });

      if (settingsTab === 'backend') {
        const backendUrlInput = document.getElementById('modalBackendUrl');
        const backendEmailInput = document.getElementById('modalBackendEmail');
        const backendPasswordInput = document.getElementById('modalBackendPassword');
        const backendResult = document.getElementById('backendTestResult');

        function showBackendResult(message, ok = true) {
          if (!backendResult) return;
          backendResult.innerHTML = `<div class="p-2 rounded-lg ${ok ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-rose-500/10 border-rose-500/20 text-rose-400'} border"><span class="text-xs">${escapeHtml(message)}</span></div>`;
          backendResult.classList.remove('hidden');
        }

        async function runBackendAction(button, action) {
          const originalText = button.textContent;
          button.disabled = true;
          button.textContent = '处理中...';
          try {
            await action();
          } catch (err) {
            showBackendResult(err.message || '后端请求失败', false);
          } finally {
            button.disabled = false;
            button.textContent = originalText;
          }
        }

        document.getElementById('btnBackendHealth')?.addEventListener('click', (event) => {
          runBackendAction(event.currentTarget, async () => {
            const result = await testBackendHealth(backendUrlInput?.value || '');
            showBackendResult(result?.ok ? '后端健康检查通过' : '后端已响应');
          });
        }, { signal });

        document.getElementById('btnBackendRegister')?.addEventListener('click', (event) => {
          runBackendAction(event.currentTarget, async () => {
            await registerBackend({
              backendUrl: backendUrlInput?.value || '',
              email: backendEmailInput?.value?.trim() || '',
              password: backendPasswordInput?.value || '',
            });
            showBackendResult('注册成功，请继续点击登录');
          });
        }, { signal });

        document.getElementById('btnBackendLogin')?.addEventListener('click', (event) => {
          runBackendAction(event.currentTarget, async () => {
            const result = await loginBackend({
              backendUrl: backendUrlInput?.value || '',
              email: backendEmailInput?.value?.trim() || '',
              password: backendPasswordInput?.value || '',
            });
            showBackendResult(`登录成功：${result.user?.email || '已保存凭证'}`);
          });
        }, { signal });
      }

      if (settingsTab === 'comfyui') {
        const providerSelect = document.getElementById('modalApiProvider');
        const rhFields = document.getElementById('runningHubFields');
        const customFields = document.getElementById('customApiFields');
        const urlInput = document.getElementById('modalApiUrl');
        const keyCustomInput = document.getElementById('modalApiKeyCustom');
        const detectedHint = document.getElementById('detectedProviderHint');
        function toggleProviderFields() {
          const v = providerSelect?.value;
          const pInfo = apiProviders.find(p => p.id === v);
          if (v === 'runninghub') {
            if (rhFields) rhFields.classList.remove('hidden');
            if (customFields) customFields.classList.add('hidden');
          } else {
            if (rhFields) rhFields.classList.add('hidden');
            if (customFields) customFields.classList.remove('hidden');
            if (urlInput) {
              if (!urlInput.value && pInfo?.baseUrl) {
                urlInput.value = pInfo.baseUrl;
              }
              urlInput.placeholder = pInfo?.baseUrl || 'https://api.example.com';
            }
            if (keyCustomInput) {
              if (pInfo?.authType === 'none') {
                keyCustomInput.parentElement.classList.add('hidden');
                keyCustomInput.value = '';
              } else {
                keyCustomInput.parentElement.classList.remove('hidden');
                keyCustomInput.placeholder = pInfo?.authPlaceholder || '输入 API Key';
              }
            }
          }
        }
        function tryDetectProvider() {
          const url = urlInput?.value?.trim();
          if (!url || !detectedHint) return;
          const detected = detectProviderFromUrl(url);
          if (detected && detected.id !== 'generic') {
            detectedHint.innerHTML = `${detected.icon} 检测到供应商: <strong class="text-gray-200">${detected.name}</strong> — ${detected.description}`;
            detectedHint.classList.remove('hidden');
          } else {
            detectedHint.innerHTML = '🔗 未识别的供应商，将使用通用 API 模式';
            detectedHint.classList.remove('hidden');
          }
        }
        if (providerSelect) providerSelect.addEventListener('change', toggleProviderFields, { signal });
        if (urlInput) urlInput.addEventListener('input', tryDetectProvider, { signal });
        toggleProviderFields();
      }

      if (settingsTab === 'llm') {
        const providerSelect = document.getElementById('modalLlmProvider');
        const urlInput = document.getElementById('modalLlmApiUrl');
        const modelSelect = document.getElementById('modalLlmModel');
        const corsInput = document.getElementById('modalLlmCorsProxy');
        const testBtn = document.getElementById('btnTestLlm');
        const testResult = document.getElementById('llmTestResult');

        function onProviderChange() {
          const pid = providerSelect?.value;
          const pInfo = llmProviders.find(p => p.id === pid);
          if (urlInput) {
            urlInput.placeholder = pInfo?.baseUrl || 'https://api.example.com';
            if (!urlInput.value && pInfo?.baseUrl) {
              urlInput.value = pInfo.baseUrl;
            }
          }
          if (modelSelect && pInfo) {
            modelSelect.innerHTML = pInfo.models.map(m => `<option value="${m}">${m}</option>`).join('');
          }
        }
        if (providerSelect) providerSelect.addEventListener('change', onProviderChange, { signal });

        if (testBtn) {
          testBtn.addEventListener('click', async () => {
            const pid = providerSelect?.value || 'deepseek';
            const pInfo = llmProviders.find(p => p.id === pid) || llmProviders[0];
            let url = urlInput?.value?.trim() || pInfo?.baseUrl || '';
            const key = document.getElementById('modalLlmApiKey')?.value?.trim();
            if (!url || !key) {
              if (testResult) {
                testResult.innerHTML = `<div class="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20"><span class="text-xs text-rose-400">请先填写 API Key</span></div>`;
                testResult.classList.remove('hidden');
              }
              return;
            }
            testBtn.disabled = true;
            testBtn.textContent = '⏳ 测试中...';
            if (testResult) {
              testResult.innerHTML = `<div class="p-2 rounded-lg bg-bg-700 border border-line"><span class="text-xs text-gray-400">正在连接...</span></div>`;
              testResult.classList.remove('hidden');
            }
            try {
              const endpoint = pInfo.chatEndpoint || '/v1/chat/completions';
              let fetchUrl = url;
              const corsProxy = corsInput?.value?.trim();
              const isDev = import.meta.env.DEV;
              const proxyMap = { deepseek: '/proxy/deepseek', glm: '/proxy/glm', qwen: '/proxy/qwen', openai: '/proxy/openai', openai_compat: '/proxy/openai', minimax: '/proxy/minimax', moonshot: '/proxy/moonshot' };
              const proxyPath = proxyMap[pid];

              if (isDev && !corsProxy) {
                if (proxyPath) {
                  fetchUrl = window.location.origin + proxyPath + endpoint;
                } else if (url) {
                  const proxyBase = window.location.origin + '/proxy/llm';
                  fetchUrl = proxyBase + url.replace(/\/+$/, '') + endpoint + '?target=' + encodeURIComponent(url.replace(/\/+$/, ''));
                }
              } else if (corsProxy) {
                if (!fetchUrl.includes('/v1/') && !fetchUrl.includes('/v4/') && !fetchUrl.includes('/chat/')) {
                  fetchUrl = fetchUrl.replace(/\/+$/, '') + endpoint;
                }
                fetchUrl = corsProxy.replace(/\/+$/, '') + '/' + fetchUrl;
              } else {
                if (!fetchUrl.includes('/v1/') && !fetchUrl.includes('/v4/') && !fetchUrl.includes('/chat/')) {
                  fetchUrl = fetchUrl.replace(/\/+$/, '') + endpoint;
                }
              }
              const resp = await fetch(fetchUrl, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${key}`,
                },
                body: JSON.stringify({
                  model: modelSelect?.value || pInfo.defaultModel,
                  messages: [{ role: 'user', content: 'Hi' }],
                  max_tokens: 10,
                }),
              });
              if (resp.ok) {
                const data = await resp.json().catch(() => null);
                if (testResult) {
                  testResult.innerHTML = `<div class="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20"><span class="text-xs text-emerald-400">✓ 连接成功！模型响应正常</span>${data?.model ? `<span class="text-[11px] text-gray-500 ml-2">(${escapeHtml(data.model)})</span>` : ''}<div class="text-[11px] text-emerald-400/60 mt-1">请点击下方「保存配置」使配置生效</div></div>`;
                }
              } else {
                const text = await resp.text().catch(() => '');
                if (resp.status === 401) {
                  if (testResult) testResult.innerHTML = `<div class="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20"><span class="text-xs text-rose-400">✗ API Key 无效 (401)</span></div>`;
                } else {
                  if (testResult) testResult.innerHTML = `<div class="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20"><span class="text-xs text-rose-400">✗ 请求失败 (${resp.status}): ${escapeHtml(text.slice(0, 200))}</span></div>`;
                }
              }
            } catch (err) {
              const isCors = err.name === 'TypeError' && err.message.includes('Failed to fetch');
              if (testResult) {
                testResult.innerHTML = `<div class="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20"><span class="text-xs text-rose-400">${isCors ? '✗ CORS 跨域限制 — 请在上方填写 CORS 代理地址' : `✗ 连接失败: ${escapeHtml(err.message)}`}</span></div>`;
              }
            } finally {
              testBtn.disabled = false;
              testBtn.textContent = '🔌 测试连接';
            }
          }, { signal });
        }
      }

      if (settingsTab === 'image') {
        const imageModelSelect = document.getElementById('modalImageModel');
        if (imageModelSelect) {
          imageModelSelect.addEventListener('change', () => {
            const selModel = currentModels.find(m => m.id === imageModelSelect.value);
            const descEl = document.getElementById('rhModelDesc');
            const infoEl = document.getElementById('rhModelInfo');
            if (descEl && selModel) {
              descEl.innerHTML = `<span class="text-accent/70">${selModel.name}</span>: ${selModel.desc}${selModel.type === 'ai-app' ? ' · <span class="text-amber-400/70">AI应用模式</span>' : ''}`;
            }
            if (infoEl) {
              infoEl.classList.toggle('hidden', !selModel);
            }
          }, { signal });
        }
      }

      if (settingsTab === 'video') {
        const videoProviderSelect = document.getElementById('modalVideoProvider');
        const videoApiKeyInput = document.getElementById('modalVideoApiKey');
        const videoModelSelect = document.getElementById('modalVideoModel');
        const videoUrlInput = document.getElementById('modalVideoApiUrl');
        if (videoProviderSelect) {
          videoProviderSelect.addEventListener('change', () => {
            const pid = videoProviderSelect.value;
            const pInfo = videoProviders.find(p => p.id === pid);
            if (videoUrlInput) {
              videoUrlInput.placeholder = pInfo?.baseUrl || 'https://api.example.com';
              if (!videoUrlInput.value && pInfo?.baseUrl) {
                videoUrlInput.value = pInfo.baseUrl;
              }
            }
            if (videoApiKeyInput) {
              videoApiKeyInput.placeholder = pInfo?.authPlaceholder || '输入 API Key';
            }
            if (videoModelSelect && pInfo?.models) {
              videoModelSelect.innerHTML = pInfo.models.map(m => `<option value="${m}">${m}</option>`).join('');
            }
          }, { signal });
        }
      }

      if (settingsTab === 'tts') {
        const ttsProviderSelect = document.getElementById('modalTtsProvider');
        const ttsVoiceInput = document.getElementById('modalTtsVoice');
        const ttsUrlInput = document.getElementById('modalTtsApiUrl');
        if (ttsProviderSelect) {
          ttsProviderSelect.addEventListener('change', () => {
            const pid = ttsProviderSelect.value;
            const pInfo = ttsProviders.find(p => p.id === pid);
            if (ttsUrlInput) {
              ttsUrlInput.placeholder = pInfo?.baseUrl || 'https://api.example.com';
              if (!ttsUrlInput.value && pInfo?.baseUrl) {
                ttsUrlInput.value = pInfo.baseUrl;
              }
            }
            if (ttsVoiceInput) {
              ttsVoiceInput.placeholder = pInfo?.defaultVoice || '留空使用默认音色';
            }
            const keyFields = document.getElementById('ttsApiKeyFields');
            if (keyFields) {
              if (pInfo?.authType === 'none') {
                keyFields.innerHTML = '<p class="text-xs text-gray-500">此供应商无需 API Key</p>';
              } else {
                keyFields.innerHTML = inputField('modalTtsApiKey', 'API Key', { type: 'password', value: '', placeholder: pInfo?.authPlaceholder || '输入 API Key' });
              }
            }
          }, { signal });
        }
      }
    }, 50);
  } else if (state.modalOpen === 'submit-to-api') {
    const a = getCurrentAsset();
    const prompt = a?.prompt || '';
    const neg = a?.neg || '';
    const mock = isMockMode();
    const apiStatus = getApiStatus();
    const config = getApiConfig();
    const currentProviderId = config.detectedProviderId || config.provider || 'runninghub';
    const providerInfo = getProviderInfo(currentProviderId);
    const providerModels = providerInfo?.models || [];
    let modelOpts = '';
    if (providerModels.length > 0) {
      if (currentProviderId === 'runninghub') {
        const groups = {};
        providerModels.forEach(m => {
          const g = m.group || '其他';
          if (!groups[g]) groups[g] = [];
          groups[g].push(m);
        });
        modelOpts = Object.entries(groups).map(([g, ms]) =>
          `<optgroup label="${escapeHtml(g)}">${ms.map(m => `<option value="${escapeHtml(m.id)}" ${config.imageModel === m.id ? 'selected' : ''}>${escapeHtml(m.name)} — ${escapeHtml(m.desc)}</option>`).join('')}</optgroup>`
        ).join('');
      } else {
        modelOpts = providerModels.map(m => `<option value="${escapeHtml(m.id)}" ${config.imageModel === m.id ? 'selected' : ''}>${escapeHtml(m.name)} — ${escapeHtml(m.desc)}</option>`).join('');
      }
    } else {
      modelOpts = (apiStatus.scannedModels || []).map(m =>
        `<option value="${escapeHtml(m.id)}">${m.type === 'video' ? '🎬' : m.type === 'audio' ? '🔊' : '🖼'} ${escapeHtml(m.name)} (${escapeHtml(m.categoryLabel)})</option>`
      ).join('');
    }
    const modelSelect = modelOpts
      ? inputField('modalApiModel', '选择模型', { type: 'select', value: `<option value="">-- 默认模型 --</option>${modelOpts}` })
      : '';
    const modeBanner = `<div class="flex items-center gap-2 p-2.5 rounded-lg ${mock ? 'bg-amber-500/10 border border-amber-500/20' : 'bg-emerald-500/10 border border-emerald-500/20'}"><div class="w-2 h-2 rounded-full ${mock ? 'bg-amber-400' : 'bg-emerald-400'}"></div><span class="text-xs ${mock ? 'text-amber-400' : 'text-emerald-400'}">${mock ? 'Mock 模式 — 将返回模拟图片' : `${apiStatus.providerIcon} ${apiStatus.providerName} — 将调用真实 API`}</span><button class="text-[11px] text-accent hover:underline ml-auto" data-action="open-settings">切换配置</button></div>`;
    const progressHtml = `<div id="apiSubmitStatus" class="hidden text-sm text-gray-400"><div class="flex items-center gap-2"><div class="pulse-dot"></div><span id="apiSubmitStatusText">正在提交任务...</span></div><div class="progress-bar mt-2"><div id="apiSubmitProgress" class="progress-bar-fill" style="width: 0%"></div></div></div>`;
    content.innerHTML = modalShell(
      `提交到 ${apiStatus.providerName}`,
      modeBanner +
      modelSelect +
      inputField('modalApiPrompt', '提示词', { rows: 4, mono: true, value: escapeHtml(prompt) }) +
      inputField('modalApiNeg', '反向提示词', { rows: 2, mono: true, value: escapeHtml(neg) }) +
      gridRow([
        inputField('modalApiWidth', '宽度', { type: 'number', value: '1024' }),
        inputField('modalApiHeight', '高度', { type: 'number', value: '1024' }),
        inputField('modalApiCfg', 'CFG Scale', { type: 'number', value: '7', step: '0.5' }),
        inputField('modalApiSteps', 'Steps', { type: 'number', value: '20' }),
      ]) +
      progressHtml,
      mock ? 'Mock 提交' : '提交生成',
      mock ? 'bg-amber-500 hover:bg-amber-600' : 'bg-accent hover:bg-accent-hover'
    );
  } else if (state.modalOpen === 'new-project') {
    const genreOpts = ['都市霸总', '校园青春', '古装仙侠', '悬疑推理', '甜宠日常', '职场商战', '奇幻冒险', '恐怖惊悚', '科幻未来', '漫剧搞笑'].map(g => `<option value="${g}">${g}</option>`).join('');
    const durationOpts = ['15s', '30s', '60s', '3min'].map(d => `<option value="${d}">${d}</option>`).join('');
    const styleOpts = ['写实', '动漫', '电影质感', '夜景氛围', '水彩插画', '赛博朋克', '古风水墨', '极简扁平'].map(s => `<option value="${s}">${s}</option>`).join('');
    const moodOpts = ['紧张刺激', '温馨治愈', '搞笑轻松', '悬疑烧脑', '浪漫甜蜜', '热血激昂', '暗黑压抑', '感动催泪'].map(m => `<option value="${m}">${m}</option>`).join('');
    const platformOpts = ['抖音', '快手', '小红书', 'B站', '微信视频号', 'YouTube Shorts', '其他'].map(p => `<option value="${p}">${p}</option>`).join('');
    const llmStatus = getLlmStatus();
    const llmReady = llmStatus.isReady;
    content.innerHTML = modalShell(
      '🎬 新建项目',
      `<div class="border-b border-line pb-4 mb-2">
        <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">基础信息</h4>
        ${inputField('modalProjectName', '项目名称 *', { placeholder: '例：都市逆袭之巅峰归来' })}
        ${inputField('modalProjectDesc', '项目简介', { rows: 2, placeholder: '简要描述你的短剧故事概念...' })}
      </div>
      <div class="border-b border-line pb-4 mb-2">
        <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">内容定位</h4>
        ${gridRow([
          inputField('modalProjectGenre', '题材', { type: 'select', value: genreOpts }),
          inputField('modalProjectDuration', '时长', { type: 'select', value: durationOpts }),
        ])}
        ${gridRow([
          inputField('modalProjectStyle', '视觉风格', { type: 'select', value: styleOpts }),
          inputField('modalProjectMood', '语气氛围', { type: 'select', value: moodOpts }),
        ])}
      </div>
      <div class="mb-4">
        ${gridRow([
          inputField('modalProjectCharCount', '角色数量', { type: 'number', value: '3', placeholder: '3' }),
          inputField('modalProjectPlatform', '目标平台', { type: 'select', value: platformOpts }),
        ])}
      </div>
      <div class="flex items-center gap-2 p-3 rounded-xl ${llmReady ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-amber-500/10 border border-amber-500/20'}">
        <div class="w-2.5 h-2.5 rounded-full ${llmReady ? 'bg-emerald-400' : 'bg-amber-400'} flex-shrink-0"></div>
        <div class="flex-1">
          <div class="text-xs ${llmReady ? 'text-emerald-400' : 'text-amber-400'}">${llmReady ? `${llmStatus.providerIcon} ${llmStatus.providerName} 就绪` : '⚠ LLM 未配置'}</div>
          <div class="text-[11px] ${llmReady ? 'text-gray-500' : 'text-amber-400/70'}">${llmReady ? '可自动生成角色、剧本、分镜' : '使用 Mock 数据生成（可正常体验）'}</div>
        </div>
        <button class="text-[11px] text-accent hover:underline whitespace-nowrap" data-action="open-settings">${llmReady ? '修改' : '配置 LLM'}</button>
      </div>
      <div class="flex items-center gap-2 pt-2">
        <input id="modalAutoGenerate" type="checkbox" checked class="rounded border-line bg-bg-700 text-accent focus:ring-accent/20 w-4 h-4">
        <label for="modalAutoGenerate" class="text-xs text-gray-300">创建后自动生成角色 + 剧本 + 分镜</label>
      </div>`,
      '🚀 创建项目'
    );
  } else if (state.modalOpen === 'compose-settings') {
    const cs = getComposeState();
    const resOpts = ['1080x1920', '1080x1440', '1920x1080', '720x1280', '1280x720', '1080x1080'].map(r =>
      `<option value="${r}" ${r === cs.resolution ? 'selected' : ''}>${r}</option>`
    ).join('');
    const fpsOpts = [24, 30, 60].map(f =>
      `<option value="${f}" ${f == cs.fps ? 'selected' : ''}>${f} FPS</option>`
    ).join('');
    const ttsOpts = ['browser', 'server', 'none'].map(t =>
      `<option value="${t}" ${t === cs.ttsProvider ? 'selected' : ''}>${t === 'browser' ? '浏览器内置 TTS' : t === 'server' ? '服务端 TTS' : '无语音'}</option>`
    ).join('');
    const transTypeOpts = [
      ['dissolve', '交叉溶解'],
      ['fade', '淡入淡出'],
      ['cut', '硬切'],
      ['wipe_left', '左滑'],
      ['slide_right', '右滑'],
      ['zoom', '缩放'],
    ].map(([v, l]) =>
      `<option value="${v}" ${v === (cs.transitionType || 'dissolve') ? 'selected' : ''}>${l}</option>`
    ).join('');
    const outputProfileOpts = ['creator', 'studio', 'platform'].map(p =>
      `<option value="${p}" ${p === (cs.outputProfile || 'creator') ? 'selected' : ''}>${p === 'creator' ? '创作者' : p === 'studio' ? '工作室' : '平台'}</option>`
    ).join('');
    const creatorPresetOpts = [
      ['douyin_9_16', '抖音/快手 9:16'],
      ['xiaohongshu_3_4', '小红书 3:4'],
      ['youtube_shorts_9_16', 'YouTube Shorts 9:16'],
      ['bilibili_16_9', 'B 站 16:9'],
    ].map(([id, label]) =>
      `<option value="${id}" ${id === (cs.creatorPreset || 'douyin_9_16') ? 'selected' : ''}>${label}</option>`
    ).join('');
    content.innerHTML = modalShell(
      '🎞️ 视频合成设置',
      gridRow([
        inputField('modalComposeRes', '分辨率', { type: 'select', value: resOpts }),
        inputField('modalComposeFps', '帧率', { type: 'select', value: fpsOpts }),
      ]) +
      gridRow([
        inputField('modalComposeTransitionType', '转场类型', { type: 'select', value: transTypeOpts }),
        inputField('modalComposeTransition', '转场时长(秒)', { type: 'number', value: String(cs.transitionDuration), placeholder: '0.5' }),
      ]) +
      gridRow([
        inputField('modalComposeTts', '语音合成', { type: 'select', value: ttsOpts }),
        inputField('modalOutputProfile', '输出档位', { type: 'select', value: outputProfileOpts }),
      ]) +
      gridRow([
        inputField('modalCreatorPreset', '创作者预设', { type: 'select', value: creatorPresetOpts }),
        inputField('modalComposeBgVolume', '背景音乐音量', { type: 'number', value: String(cs.bgMusicVolume), placeholder: '0.3' }),
      ]) +
      inputField('modalComposeTtsVoice', 'TTS 声线（可选）', { value: cs.ttsVoice || '', placeholder: '如 zh_female_1' }) +
      inputField('modalComposeBgMusic', '背景音乐 URL（可选）', { value: cs.bgMusicUrl || '', placeholder: 'https://example.com/bgm.mp3' }) +
      `<p class="text-[11px] text-gray-500">合成使用 FFmpeg.wasm 在浏览器端完成，无需后端。首次加载需下载约 30MB 核心文件。</p>`,
      '保存设置'
    );
  } else if (state.modalOpen === 'compose-progress') {
    content.innerHTML = modalShell(
      '🎞️ 视频合成中...',
      `<div class="space-y-3">
        <div id="composeProgressBar" class="progress-bar"><div class="progress-bar-fill" style="width: 0%"></div></div>
        <p id="composeProgressText" class="text-sm text-gray-300 text-center">准备中...</p>
      </div>`,
      '取消',
      'bg-gray-600 hover:bg-gray-700'
    );
  } else if (state.modalOpen === 'confirm') {
    content.innerHTML = modalShell(
      '确认操作',
      `<p class="text-sm text-gray-300">${escapeHtml(state.modalData || '确定执行此操作？')}</p>`,
      '确定',
      'bg-red-500 hover:bg-red-600'
    );
  } else if (state.modalOpen) {
    content.innerHTML = modalShell(
      '提示',
      `<p class="text-sm text-gray-400">未知的模态框类型: ${escapeHtml(state.modalOpen)}</p>`,
      '关闭',
      'bg-gray-600 hover:bg-gray-700'
    );
  }
}
