import { getState, getCurrentProject, getCurrentCharacter, closeModal, addProject, addCharacter, updateCharacter, addAsset, updateAsset, addScript, addScene, addDialogue, addStoryboard, addPanel, addPromptTemplate, updatePromptTemplate, setProjectConfig, getProjectConfig } from '../state.js';
import { renderAll } from '../render.js';
import { showToast, randomAvatarColor } from '../utils.js';
import { getApiConfig, saveApiConfig, submitAndPoll, downloadImage, getProviderInfo, saveVideoConfig, saveTTSConfig, isMockMode } from '../api.js';
import { saveData } from '../data.js';
import { getLlmStatus, saveLlmConfig, getLlmProviderInfo } from '../llm.js';
import { getComposeState, saveComposeState, exportProjectAsVideo, exportProjectAsVideoViaBackend } from '../compose.js';
import { clearBackendAuthToken, getBackendConfig, saveBackendConfig } from '../backendClient.js';
import { closeAndToast, val, el, readFileAsDataURL } from './handlersCommon.js';
import { runAutoGeneration } from './handlersWorkflow.js';

const $ = sel => document.querySelector(sel);

export function handleConfirmModal(state) {
  if (typeof state.confirmCallback === 'function') {
    const cb = state.confirmCallback;
    closeModal();
    renderAll();
    cb();
  } else if (state._pendingAutoRun) {
    const proj = getCurrentProject();
    state._pendingAutoRun = false;
    closeModal();
    renderAll();
    if (proj) {
      runAutoGeneration(proj, {
        genre: proj.genre || '都市',
        duration: proj.duration || '60s',
        style: proj.style || '写实',
        mood: proj.mood || '紧张刺激',
        characterCount: proj.characterCount || 3,
        desc: proj.desc || '',
      });
    }
  } else {
    closeModal();
    renderAll();
  }
}

export function handleNewProjectModal() {
  const name = val('modalProjectName');
  if (!name) { showToast('请输入项目名称', false); return; }
  const desc = val('modalProjectDesc');
  const genre = el('modalProjectGenre')?.value || '';
  const duration = el('modalProjectDuration')?.value || '';
  const style = el('modalProjectStyle')?.value || '';
  const mood = el('modalProjectMood')?.value || '';
  const charCount = parseInt(el('modalProjectCharCount')?.value) || 3;
  const platform = el('modalProjectPlatform')?.value || '';
  const autoGenerate = document.getElementById('modalAutoGenerate')?.checked ?? true;

  const proj = addProject(name, desc, { genre, duration, style, mood, targetPlatform: platform, characterCount: charCount });
  closeModal();

  if (autoGenerate) {
    runAutoGeneration(proj, { genre, duration, style, mood, characterCount: charCount, desc });
  } else {
    showToast('项目已创建');
  }
}

export function handleSettingsModal(state) {
  const settingsTab = state.settingsTab || 'comfyui';
  const savedParts = [];
  const backendProxy = !!getBackendConfig().backendUrl;

  if (settingsTab === 'comfyui') {
    const apiMode = el('modalApiMode')?.value || 'mock';
    const provider = el('modalApiProvider')?.value || 'runninghub';
    const isRunningHub = provider === 'runninghub';
    const providerInfo = getProviderInfo(provider);
    const needsApiKey = providerInfo?.authType !== 'none';
    const apiKey = isRunningHub ? val('modalApiKey') : val('modalApiKeyCustom');
    const customApiUrl = val('modalApiUrl');

    if (apiMode === 'live') {
      if (needsApiKey && !apiKey && !backendProxy) { showToast('Live 模式需要配置 API Key 或后端代理', false); return; }
      if (!isRunningHub && !customApiUrl && provider !== 'comfyui_local') { showToast('自定义供应商需要输入 API URL', false); return; }
    }

    saveApiConfig({
      provider,
      ...(isRunningHub || apiKey ? { runninghubApiKey: isRunningHub ? apiKey : '' } : {}),
      customApiUrl: isRunningHub ? '' : (customApiUrl || providerInfo?.baseUrl || ''),
      ...(!isRunningHub || apiKey ? { customApiKey: isRunningHub ? '' : apiKey } : {}),
      corsProxy: val('modalApiCorsProxy'),
      apiMode,
    });

    const providerName = providerInfo?.name || (isRunningHub ? 'RunningHub' : '自定义 API');
    savedParts.push(`${providerName} · ${apiMode === 'mock' ? 'Mock' : 'Live'}`);
  } else if (settingsTab === 'llm') {
    const provider = el('modalLlmProvider')?.value || 'deepseek';
    let apiUrl = val('modalLlmApiUrl');
    const apiKey = val('modalLlmApiKey');
    const model = el('modalLlmModel')?.value || '';
    const corsProxy = val('modalLlmCorsProxy');
    const pInfo = getLlmProviderInfo(provider);
    if (!apiUrl) {
      apiUrl = pInfo?.baseUrl || '';
    }
    saveLlmConfig({ provider, apiUrl, apiKey, model, corsProxy });
    if (!apiKey && backendProxy) {
      savedParts.push(`LLM: ${pInfo?.name || provider}（后端代理）`);
    } else if (!apiKey) {
      savedParts.push(`LLM: ${pInfo?.name || provider}（未配置 Key）`);
    } else {
      savedParts.push(`LLM: ${pInfo?.name || provider}`);
    }
  } else if (settingsTab === 'video') {
    const provider = el('modalVideoProvider')?.value || '';
    const apiKey = val('modalVideoApiKey');
    const model = el('modalVideoModel')?.value || '';
    const apiUrl = val('modalVideoApiUrl');
    const corsProxy = val('modalVideoCorsProxy');
    if (!provider) { showToast('请选择视频供应商', false); return; }
    saveVideoConfig({ provider, apiKey, model, apiUrl, corsProxy });
    savedParts.push(`视频: ${provider}`);
  } else if (settingsTab === 'tts') {
    const provider = el('modalTtsProvider')?.value || 'browser';
    const apiKey = val('modalTtsApiKey');
    const voice = val('modalTtsVoice');
    const apiUrl = val('modalTtsApiUrl');
    const model = val('modalTtsModel') || '';
    const corsProxy = val('modalTtsCorsProxy');
    saveTTSConfig({ provider, apiKey, voice, apiUrl, model, corsProxy });
    savedParts.push(`配音: ${provider}`);
  } else if (settingsTab === 'image') {
    const providerRadio = document.querySelector('input[name="imageProvider"]:checked');
    const provider = providerRadio?.value || 'siliconflow';
    const providerInfo = getProviderInfo(provider);
    const isRunningHub = provider === 'runninghub';
    const apiKey = el('modalImageApiKey')?.value?.trim() || '';
    const model = el('modalImageModel')?.value || '';
    const customApiUrl = el('modalImageApiUrl')?.value?.trim() || '';

    if (providerInfo?.authType !== 'none' && !apiKey && !backendProxy && !isRunningHub) {
      showToast('请填写 API Key 或配置后端代理', false);
      return;
    }

    saveApiConfig({
      provider,
      ...(isRunningHub || apiKey ? { runninghubApiKey: isRunningHub ? apiKey : '' } : {}),
      customApiUrl: isRunningHub ? '' : (customApiUrl || providerInfo?.baseUrl || ''),
      ...(!isRunningHub || apiKey ? { customApiKey: isRunningHub ? '' : apiKey } : {}),
      apiMode: apiKey || isRunningHub || backendProxy ? 'live' : 'mock',
      imageModel: model || providerInfo?.defaultModel || '',
    });

    savedParts.push(`${providerInfo?.icon || '🖼️'} ${providerInfo?.name || provider}`);
    if (isRunningHub && model) {
      const selModel = providerInfo?.models?.find(m => m.id === model);
      if (selModel) {
        savedParts.push(`· ${selModel.name}`);
      }
    }
  } else if (settingsTab === 'backend') {
    const backendUrl = val('modalBackendUrl').replace(/\/+$/, '');
    const shouldLogout = document.getElementById('modalBackendLogout')?.checked || false;
    saveBackendConfig({ backendUrl });
    if (shouldLogout) clearBackendAuthToken();
    const backendConfig = getBackendConfig();
    savedParts.push(`后端: ${backendConfig.backendUrl || '未配置'}${backendConfig.hasAuthToken ? ' · 已登录' : ''}`);
  }

  closeAndToast(`配置已保存（${savedParts.join('、')}）`);
}

export function handleComposeSettingsModal() {
  const preset = el('modalCreatorPreset')?.value || 'douyin_9_16';
  const presetResolutionMap = {
    douyin_9_16: '1080x1920',
    xiaohongshu_3_4: '1080x1440',
    youtube_shorts_9_16: '1080x1920',
    bilibili_16_9: '1920x1080',
  };
  saveComposeState({
    fps: parseInt(el('modalComposeFps')?.value) || 24,
    resolution: el('modalComposeRes')?.value || presetResolutionMap[preset] || '1080x1920',
    transitionType: el('modalComposeTransitionType')?.value || 'dissolve',
    transitionDuration: parseFloat(el('modalComposeTransition')?.value) || 0.5,
    ttsProvider: el('modalComposeTts')?.value || 'browser',
    ttsVoice: el('modalComposeTtsVoice')?.value || '',
    bgMusicUrl: val('modalComposeBgMusic'),
    bgMusicVolume: parseFloat(el('modalComposeBgVolume')?.value) || 0.3,
    creatorPreset: preset,
    outputProfile: el('modalOutputProfile')?.value || 'creator',
    outputFormat: 'mp4',
  });
  closeAndToast('合成设置已保存');
}

export function handleComposeProgressModal() {
  closeModal();
  renderAll();
}

export async function handleCharacterModal(state) {
  const name = val('modalCharName');
  if (!name) { showToast('请输入角色名称', false); return; }
  const charData = {
    name,
    role: el('modalCharRole')?.value || '未定义',
    desc: val('modalCharDesc'),
    tags: val('modalCharTags').split(',').map(t => t.trim()).filter(Boolean),
  };
  const avatarInput = el('modalCharAvatar') || el('modalCharAvatarReplace');
  if (avatarInput?.files?.[0]) {
    charData.avatarUrl = await readFileAsDataURL(avatarInput.files[0]);
  }
  if (state.modalOpen === 'new-character') {
    charData.avatarColor = randomAvatarColor();
    addCharacter(charData);
    closeAndToast('角色已创建');
  } else {
    updateCharacter(state.modalData, charData);
    closeAndToast('角色已更新');
  }
}

export async function handleAssetModal(state) {
  const char = getCurrentCharacter();
  if (!char) { showToast('请先选择角色', false); return; }
  const title = val('modalAssetTitle');
  if (!title) { showToast('请输入资产标题', false); return; }

  const assetData = {
    type: el('modalAssetType')?.value || 'image',
    title,
    prompt: val('modalAssetPrompt'),
    neg: val('modalAssetNeg'),
    model: val('modalAssetModel'),
    size: val('modalAssetSize') || '1024x1024',
    seed: val('modalAssetSeed') || '-',
    cfg: val('modalAssetCfg') || '-',
    referenceImageUrl: val('modalAssetReferenceImageUrl'),
    loraId: val('modalAssetLoraId'),
    seedLock: !!el('modalAssetSeedLock')?.checked,
  };

  const fileInput = el('modalAssetFile') || el('modalAssetFileReplace');
  if (fileInput?.files?.[0]) {
    assetData.imageUrl = await readFileAsDataURL(fileInput.files[0]);
  }

  if (state.modalOpen === 'new-asset') {
    addAsset(char.id, assetData);
    closeAndToast('资产已创建');
  } else {
    updateAsset(char.id, state.modalData, assetData);
    closeAndToast('资产已更新');
  }
}

export function handleScriptModal() {
  const title = val('modalScriptTitle');
  if (!title) { showToast('请输入剧本标题', false); return; }
  addScript({ title });
  closeAndToast('剧本已创建');
}

export function handleSceneModal(state) {
  const scriptId = state.modalData;
  const desc = val('modalSceneDesc');
  if (!desc) { showToast('请输入场景描述', false); return; }
  const charSelect = el('modalSceneChars');
  const selectedChars = charSelect ? Array.from(charSelect.selectedOptions).map(o => o.value) : [];
  addScene(scriptId, {
    location: val('modalSceneLocation'),
    time: val('modalSceneTime'),
    description: desc,
    characters: selectedChars,
    notes: val('modalSceneNotes'),
  });
  closeAndToast('场景已创建');
}

export function handleDialogueModal(state) {
  const [scriptId, sceneId] = (state.modalData || '').split('|');
  const charId = el('modalDlgChar')?.value;
  const line = val('modalDlgLine');
  if (!line) { showToast('请输入对白内容', false); return; }
  addDialogue(scriptId, sceneId, { characterId: charId, line });
  closeAndToast('对白已添加');
}

export function handleStoryboardModal() {
  addStoryboard({ scriptId: el('modalSbScript')?.value || '' });
  closeAndToast('分镜板已创建');
}

export function handlePanelModal(state) {
  const sbId = state.modalData;
  const desc = val('modalPanelDesc');
  if (!desc) { showToast('请输入分镜描述', false); return; }
  const charSelect = el('modalPanelChars');
  const selectedChars = charSelect ? Array.from(charSelect.selectedOptions).map(o => o.value) : [];
  addPanel(sbId, {
    sceneId: el('modalPanelScene')?.value || '',
    description: desc,
    cameraAngle: val('modalPanelAngle'),
    characterIds: selectedChars,
    prompt: val('modalPanelPrompt'),
  });
  closeAndToast('分镜已创建');
}

export function handleTemplateModal(state) {
  const name = val('modalTemplateName');
  const suffix = val('modalTemplateSuffix');
  if (!name) { showToast('请输入模板名称', false); return; }
  if (!suffix) { showToast('请输入提示词后缀', false); return; }
  const tplData = {
    name,
    category: val('modalTemplateCategory'),
    suffix,
    negSuffix: val('modalTemplateNegSuffix'),
    defaultModel: val('modalTemplateModel'),
    defaultSize: val('modalTemplateSize') || '1024x1024',
    defaultCfg: val('modalTemplateCfg') || '7',
  };
  if (state.modalOpen === 'new-template') {
    addPromptTemplate(tplData);
    closeAndToast('模板已创建');
  } else {
    updatePromptTemplate(state.modalData, tplData);
    closeAndToast('模板已更新');
  }
}

export async function handleSubmitToApiModal() {
  const prompt = val('modalApiPrompt');
  if (!prompt) { showToast('请输入提示词', false); return; }
  const statusEl = el('apiSubmitStatus');
  const statusTextEl = el('apiSubmitStatusText');
  const progressEl = el('apiSubmitProgress');
  if (statusEl) statusEl.classList.remove('hidden');
  if (statusTextEl) statusTextEl.textContent = '正在提交任务...';
  if (progressEl) progressEl.style.width = '10%';
  const confirmBtn = el('modalConfirm');
  if (confirmBtn) confirmBtn.disabled = true;

  try {
    const selectedModel = val('modalApiModel');
    const config = getApiConfig();
    const submitOptions = {
      neg: val('modalApiNeg'),
      width: el('modalApiWidth')?.value || '1024',
      height: el('modalApiHeight')?.value || '1024',
      cfg: el('modalApiCfg')?.value || '7',
      steps: el('modalApiSteps')?.value || '20',
      model: selectedModel || undefined,
    };

    const result = await submitAndPoll(prompt, submitOptions, (status, attempt) => {
      const pct = Math.min(10 + attempt * 5, 90);
      if (statusTextEl) statusTextEl.textContent = `任务执行中... (已等待 ${(attempt + 1) * 3}s)`;
      if (progressEl) progressEl.style.width = `${pct}%`;
    });

    if (result.images && result.images.length > 0) {
      const imgUrl = result.images[0].url || result.images[0];
      const char = getCurrentCharacter();
      const charId = char ? char.id : (getCurrentProject()?.characters[0]?.id);
      if (!charId) {
        showToast('请先创建角色再提交生成', false);
        return;
      }
      try {
        const base64 = await downloadImage(imgUrl);
        addAsset(charId, {
          title: `API生成_${Date.now()}`,
          type: 'image',
          prompt,
          neg: val('modalApiNeg'),
          imageUrl: base64,
        });
      } catch (dlErr) {
        console.warn('下载图片失败，保存URL:', dlErr);
        addAsset(charId, {
          title: `API生成_${Date.now()}`,
          type: 'image',
          prompt,
          neg: val('modalApiNeg'),
          imageUrl: imgUrl,
        });
      }
    }

    closeAndToast('生成完成，结果已保存到资产库');
  } catch (err) {
    if (statusTextEl) {
      statusTextEl.textContent = `错误: ${err.message}`;
      statusTextEl.classList.add('text-rose-400');
    }
    if (progressEl) {
      progressEl.style.width = '100%';
      progressEl.style.background = '#ef4444';
    }
    if (confirmBtn) confirmBtn.disabled = false;
    showToast(`API 调用失败: ${err.message}`, false);
  }
}

const MODAL_HANDLERS = {
  'confirm': (state) => handleConfirmModal(state),
  'new-project': () => handleNewProjectModal(),
  'settings': (state) => handleSettingsModal(state),
  'api-config': (state) => handleSettingsModal(state),
  'llm-config': (state) => handleSettingsModal(state),
  'compose-settings': () => handleComposeSettingsModal(),
  'compose-progress': () => handleComposeProgressModal(),
  'new-character': (state) => handleCharacterModal(state),
  'edit-character': (state) => handleCharacterModal(state),
  'new-asset': (state) => handleAssetModal(state),
  'edit-asset': (state) => handleAssetModal(state),
  'new-script': () => handleScriptModal(),
  'new-scene': (state) => handleSceneModal(state),
  'add-dialogue': (state) => handleDialogueModal(state),
  'new-storyboard': () => handleStoryboardModal(),
  'new-panel': (state) => handlePanelModal(state),
  'new-template': (state) => handleTemplateModal(state),
  'edit-template': (state) => handleTemplateModal(state),
  'submit-to-api': () => handleSubmitToApiModal(),
};

export async function handleModalConfirm() {
  const state = getState();
  const modalType = state.modalOpen;
  const handler = MODAL_HANDLERS[modalType];
  if (handler) {
    await handler(state);
  } else {
    closeModal();
    renderAll();
  }
}
