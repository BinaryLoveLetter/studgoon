import { getState, getCurrentProject, getCurrentCharacter, openModal, closeModal, openConfirmModal, setView, setWorkflowStep, setLoglineResult, setExtractedAssets, setShotPrompts, setProjectConfig, getProjectConfig, setScriptResult, addProject, addCharacter, updateCharacter, addAsset, updateAsset, addScript, addScene, addDialogue, addStoryboard, addPanel, addPromptTemplate, updatePromptTemplate, setAutoRunning, setPlan, getData } from '../state.js';
import { renderAll, renderWorkflowView } from '../render.js';
import { showToast, copyText, randomAvatarColor } from '../utils.js';
import { getApiConfig, saveApiConfig, submitAndPoll, downloadImage, getApiStatus, isMockMode, setApiMode, scanModels, getProviderInfo, detectProviderFromUrl, saveVideoConfig, saveTTSConfig } from '../api.js';
import { exportData, saveData } from '../data.js';
import { generateWithCritique, checkStyleConsistency } from '../llm.js';
import { getLlmStatus, saveLlmConfig, getLlmProviderInfo, generateCharacters, generateScript, generateStoryboardFromScene, mockGenerateCharacters, mockGenerateScript, mockGenerateStoryboard, generateLogline, generateScriptFromLogline, extractAssets, generateShotPrompts, runFullAutomation } from '../llm.js';
import { getTaskQueue, batchGenerateFromProject, batchGenerateFromStoryboard } from '../automation.js';
import { getComposeState, saveComposeState, exportProjectAsVideo, exportProjectAsVideoViaBackend } from '../compose.js';
import { closeAndToast, val, el, saveAllEditableFields, readProjectConfig, handleFileImport, readFileAsDataURL } from './handlersCommon.js';
import { showLoading, hideLoading, renderProgressSteps } from '../render/skeleton.js';

const $ = sel => document.querySelector(sel);

export function handleAutoRun(e, target) {
  const conceptInput = document.getElementById('conceptInput');
  const concept = conceptInput?.value?.trim();

  if (conceptInput) {
    if (!concept) { showToast('请输入故事概念', false); return; }
    const config = readProjectConfig();
    config.concept = concept;
    setProjectConfig(config);
    showLoading('💡 AI 正在优化你的故事概念…');
    generateLogline(concept, config).then(result => {
      hideLoading();
      setLoglineResult(result);
      setWorkflowStep(0);
      renderAll();
      showToast('✓ 概念优化完成，请复审后确认进入下一步');
    }).catch(err => {
      hideLoading();
      renderAll();
      showToast(err.message || '概念优化失败', false);
    });
    return;
  }

  // Project mode: run full auto generation.
  const proj = getCurrentProject();
  if (!proj) { showToast('请先选择项目', false); return; }
  if (proj.characters.length > 0 || proj.scripts.length > 0) {
    openConfirmModal('当前项目已有数据，一键自动化将追加新内容，是否继续？');
    const s = getState();
    s._pendingAutoRun = true;
    renderAll();
    return;
  }
  runAutoGeneration(proj, {
    genre: proj.genre || '都市',
    duration: proj.duration || '60s',
    style: proj.style || '写实',
    mood: proj.mood || '紧张刺激',
    characterCount: proj.characterCount || 3,
    desc: proj.desc || '',
  });
}

export function handleWfStepBtn(e, target) {
  const step = parseInt(target.dataset.wfStep);
  setWorkflowStep(step);
  renderAll();
}

export function handleWfLlmConfig(e, target) {
  openModal('settings');
  renderAll();
}

export function handleGenerateLogline(e, target) {
  const input = document.getElementById('conceptInput');
  const concept = input?.value?.trim();
  if (!concept) { showToast('请输入故事概念', false); return; }
  const config = readProjectConfig();
  config.concept = concept;
  setProjectConfig(config);
  showLoading('💡 AI 正在优化你的故事概念…');
  generateLogline(concept, config).then(result => {
    hideLoading();
    setLoglineResult(result);
    renderAll();
    showToast('✓ 概念优化完成');
  }).catch(err => {
    hideLoading();
    showToast(err.message || '生成失败', false);
  });
}

export function handleApproveLogline(e, target) {
  saveAllEditableFields();
  document.body.classList.remove('edit-mode');
  const s = getState();
  if (!s.loglineResult) { showToast('请先完成概念优化', false); return; }
  setWorkflowStep(1);
  const config = getProjectConfig();
  showLoading('📝 AI 正在创作剧本…');
  generateScriptFromLogline(s.loglineResult.logline || '', s.loglineResult.concept || '', config).then(script => {
    hideLoading();
    setScriptResult(script);
    renderAll();
    showToast('✓ 剧本创作完成，请复审');
  }).catch(err => {
    hideLoading();
    showToast(err.message || '剧本创作失败', false);
  });
}

export function handleGenerateScript(e, target) {
  const s = getState();
  const logline = s.loglineResult;
  if (!logline) { showToast('请先完成概念优化', false); return; }
  const config = getProjectConfig();
  showLoading('📝 AI 正在创作剧本…');
  generateScriptFromLogline(logline.logline || '', logline.concept || '', config).then(script => {
    hideLoading();
    setScriptResult(script);
    renderAll();
    showToast('✓ 剧本创作完成');
  }).catch(err => {
    hideLoading();
    showToast(err.message || '剧本创作失败', false);
  });
}

export function handleApproveScript(e, target) {
  saveAllEditableFields();
  document.body.classList.remove('edit-mode');
  setWorkflowStep(2);
  renderAll();
}

export function handleExtractAssets(e, target) {
  const s = getState();
  const logline = s.loglineResult;
  if (!logline) { showToast('请先完成步骤1', false); return; }
  const config = getProjectConfig();
  showLoading('👤 AI 正在设定角色与场景…');
  extractAssets(logline.logline || '', logline.concept || '', config).then(assets => {
    hideLoading();
    setExtractedAssets(assets);
    renderAll();
    showToast('✓ 角色场景设定完成');
  }).catch(err => {
    hideLoading();
    showToast(err.message || '提取失败', false);
  });
}

export function handleApproveAssets(e, target) {
  saveAllEditableFields();
  const s = getState();
  const assets = s.extractedAssets;
  const logline = s.loglineResult;
  if (!assets) { showToast('请先完成角色场景设定', false); return; }
  const config = getProjectConfig();
  setWorkflowStep(3);
  showToast('🎬 AI 正在生成分镜…（约20秒）');
  generateShotPrompts(assets, logline?.duration || config.duration || '60s', config).then(shots => {
    setShotPrompts(shots);
    renderAll();
    showToast('✓ 分镜生成完成');
  }).catch(err => {
    showToast(err.message || '生成失败', false);
  });
}

export function handleGenerateShots(e, target) {
  const s = getState();
  const logline = s.loglineResult;
  const assets = s.extractedAssets;
  if (!assets) { showToast('请先完成角色场景设定', false); return; }
  const config = getProjectConfig();
  showLoading('🎬 AI 正在生成分镜…');
  generateShotPrompts(assets, logline?.duration || config.duration || '60s', config).then(shots => {
    hideLoading();
    setShotPrompts(shots);
    renderAll();
    showToast('✓ 分镜生成完成');
  }).catch(err => {
    hideLoading();
    showToast(err.message || '生成失败', false);
  });
}

export function handleApproveShots(e, target) {
  saveAllEditableFields();
  setWorkflowStep(4);
  renderAll();
  showToast('✓ 全流程完成，可在画布中生成图片');
}

export function handleAddDialogueWf(e, target) {
  const sceneIdx = parseInt(target.dataset.sceneIdx);
  const s = getState();
  if (!s.scriptResult || !s.scriptResult.scenes[sceneIdx]) return;
  s.scriptResult.scenes[sceneIdx].dialogues.push({ character: '', line: '', direction: '' });
  renderAll();
}

export function handleDelDialogueWf(e, target) {
  const sceneIdx = parseInt(target.dataset.sceneIdx);
  const dlgIdx = parseInt(target.dataset.dlgIdx);
  const s = getState();
  if (!s.scriptResult || !s.scriptResult.scenes[sceneIdx]) return;
  s.scriptResult.scenes[sceneIdx].dialogues.splice(dlgIdx, 1);
  renderAll();
}

export function handleDelSceneWf(e, target) {
  const sceneIdx = parseInt(target.dataset.sceneIdx);
  const s = getState();
  if (!s.scriptResult) return;
  s.scriptResult.scenes.splice(sceneIdx, 1);
  renderAll();
}

export function handleAddSceneWf(e, target) {
  const s = getState();
  if (!s.scriptResult) return;
  s.scriptResult.scenes.push({ location: '新场景', time: '', description: '', characters: [], dialogues: [], notes: '' });
  renderAll();
}

export async function handleQuickAction(action) {
  if (action === 'new-script') {
    setView('scripts');
    renderAll();
    setTimeout(() => {
      openModal('new-script');
      renderAll();
    }, 100);
  } else if (action === 'new-character') {
    setView('assets');
    renderAll();
    setTimeout(() => {
      openModal('new-character');
      renderAll();
    }, 100);
  } else if (action === 'export-project') {
    const data = getData();
    exportData(data);
    showToast('项目数据已导出');
  } else if (action === 'import-project') {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = handleFileImport;
    input.click();
  } else if (action === 'batch-generate') {
    const count = batchGenerateFromProject();
    if (count > 0) {
      showToast(`已添加 ${count} 个资产到生成队列`);
      renderAll();
    } else {
      showToast('没有待生成的资产', false);
    }
  } else if (action === 'compose-video') {
    openModal('compose-progress');
    renderAll();
    setTimeout(() => handleComposeVideo(), 100);
  } else if (action === 'compose-settings') {
    const cs = getComposeState();
    openModal('compose-settings');
    renderAll();
    setTimeout(() => {
      const resEl = $('#modalComposeRes');
      const fpsEl = $('#modalComposeFps');
      const transEl = $('#modalComposeTransition');
      const ttsEl = $('#modalComposeTts');
      const ttsVoiceEl = $('#modalComposeTtsVoice');
      const outputProfileEl = $('#modalOutputProfile');
      const creatorPresetEl = $('#modalCreatorPreset');
      const bgEl = $('#modalComposeBgMusic');
      const volEl = $('#modalComposeBgVolume');
      if (resEl) resEl.value = cs.resolution;
      if (fpsEl) fpsEl.value = String(cs.fps);
      if (transEl) transEl.value = String(cs.transitionDuration);
      if (ttsEl) ttsEl.value = cs.ttsProvider;
      if (ttsVoiceEl) ttsVoiceEl.value = cs.ttsVoice || '';
      if (outputProfileEl) outputProfileEl.value = cs.outputProfile || 'creator';
      if (creatorPresetEl) creatorPresetEl.value = cs.creatorPreset || 'douyin_9_16';
      if (bgEl) bgEl.value = cs.bgMusicUrl || '';
      if (volEl) volEl.value = String(cs.bgMusicVolume);
    }, 80);
  }
}

export async function handleComposeVideo() {
  const proj = getCurrentProject();
  if (!proj) { showToast('请先选择项目', false); return; }

  const totalPanels = proj.storyboards.reduce((s, sb) => s + sb.panels.length, 0);
  if (totalPanels === 0) {
    closeModal();
    renderAll();
    showToast('没有分镜面板可合成，请先生成分镜', false);
    return;
  }

  const useMock = isMockMode();
  const progressBar = document.getElementById('composeProgressBar');
  const progressText = document.getElementById('composeProgressText');

  try {
    if (useMock) {
      closeModal();
      renderAll();
      showToast('请先配置图像 API 才能合成视频（设置 → API 配置）', false);
      return;
    }

    const composeState = getComposeState();
    if (composeState.outputProfile === 'creator') {
      await exportProjectAsVideo();
    } else {
      await exportProjectAsVideoViaBackend((msg, pct) => {
        if (progressBar) progressBar.style.width = `${pct}%`;
        if (progressText) progressText.textContent = msg;
      });
    }
    closeModal();
    renderAll();
    showToast('🎉 视频合成完成，已开始下载！');
  } catch (err) {
    console.error('Compose error:', err);
    closeModal();
    renderAll();
    showToast(`合成失败: ${err.message}`, false);
  }
}

export async function runAutoGeneration(proj, projectInfo) {
  const llmStatus = getLlmStatus();
  const useMock = !llmStatus.isReady;
  const steps = ['角色', '剧本', '分镜'];
  let currentStep = 0;

  showToast(`🚀 开始自动生成（${useMock ? 'Mock' : llmStatus.providerName} 模式）...`);

  try {
    currentStep = 0;
    showToast(`📝 [1/3] 正在生成 ${projectInfo.characterCount} 个角色...`);

    let characters;
    if (useMock) {
      characters = await mockGenerateCharacters(projectInfo);
    } else {
      characters = await generateCharacters(projectInfo);
    }

    const charMap = {};
    for (const charData of characters) {
      const char = addCharacter({
        name: charData.name,
        role: charData.role || '未定义',
        desc: charData.desc || charData.personality || '',
        avatarColor: randomAvatarColor(),
        tags: charData.tags || [],
      });
      charMap[charData.name] = char;
      if (charData.appearance) {
        addAsset(char.id, {
          type: 'image',
          title: `${char.name} - 角色立绘`,
          prompt: charData.appearance,
          neg: 'blurry, lowres, bad anatomy, watermark',
          model: projectInfo.style === '动漫' ? 'sdxl_animaPencil_v5' : 'sdxl_realisticVision',
          size: '1024x1024',
          status: 'pending',
        });
      }
    }
    renderAll();
    showToast(`✅ [1/3] 已生成 ${characters.length} 个角色`);

    currentStep = 1;
    showToast(`🎬 [2/3] 正在生成剧本...`);

    let scriptData;
    if (useMock) {
      scriptData = await mockGenerateScript(projectInfo, characters);
    } else {
      scriptData = await generateScript(projectInfo, characters);
    }

    const script = addScript(scriptData.title || '第一集');
    for (const sceneData of scriptData.scenes || []) {
      const sceneCharIds = (sceneData.characters || []).map(name => {
        const ch = charMap[name];
        return ch ? ch.id : '';
      }).filter(Boolean);

      const scene = addScene(script.id, {
        location: sceneData.location || '',
        time: sceneData.time || '',
        description: sceneData.description || '',
        characters: sceneCharIds,
        notes: sceneData.notes || '',
      });

      for (const dlg of sceneData.dialogues || []) {
        const dlgCharId = charMap[dlg.character]?.id || '';
        addDialogue(script.id, scene.id, { characterId: dlgCharId, line: dlg.line || '' });
      }
    }
    renderAll();
    showToast(`✅ [2/3] 剧本已生成（${(scriptData.scenes || []).length} 个场景）`);

    currentStep = 2;
    showToast(`🎞 [3/3] 正在生成分镜...`);

    const sb = addStoryboard(script.id);
    const fullProj = getCurrentProject();
    const fullScript = fullProj.scripts.find(s => s.id === script.id);
    const fullChars = fullProj.characters;

    for (const scene of fullScript?.scenes || []) {
      let panels;
      if (useMock) {
        panels = await mockGenerateStoryboard(scene);
      } else {
        panels = await generateStoryboardFromScene(scene, fullChars, projectInfo.style);
      }

      for (const panelData of panels) {
        const panelCharIds = (panelData.characterNames || []).map(name => {
          const ch = fullChars.find(c => c.name === name);
          return ch ? ch.id : '';
        }).filter(Boolean);

        addPanel(sb.id, {
          sceneId: scene.id,
          description: panelData.description || '',
          cameraAngle: panelData.cameraAngle || '',
          characterIds: panelCharIds,
          prompt: panelData.prompt || '',
          neg: panelData.neg || '',
          duration: panelData.duration || 3,
          transition: panelData.transition || '',
        });
      }
    }
    renderAll();
    showToast(`✅ [3/3] 分镜已生成`);

    setView('storyboards');
    renderAll();
    showToast('🎉 全流程自动生成完成！可前往分镜面板查看');

  } catch (err) {
    console.error('Auto generation error:', err);
    showToast(`❌ 生成失败（步骤 ${currentStep + 1}/3）: ${err.message}`, false);
  }
}

export async function handleAICritique() {
  const proj = getCurrentProject();
  if (!proj) { showToast('请先选择项目', false); return; }

  const panels = proj.storyboards.flatMap(sb => sb.panels);
  if (panels.length === 0) { showToast('没有分镜可审查', false); return; }

  showToast('🤖 AI 正在自审评分...');
  try {
    const promptText = panels.map((p, i) => `镜头${i + 1}: ${p.description}\nPrompt: ${p.prompt || '无'}\n景别: ${p.cameraAngle || '未指定'}`).join('\n\n');
    const messages = [
      { role: 'system', content: '你是一位专业的短剧分镜评审师。请对以下分镜进行多维度评审打分（1-10分），包括：1)叙事连贯性 2)视觉多样性 3)角色表现力 4)情绪节奏 5)Prompt质量。输出JSON格式。' },
      { role: 'user', content: promptText },
    ];
    const result = await generateWithCritique(messages, 'storyboard', { maxCritiqueRounds: 1 });
    const score = result.finalScore;
    const passed = result.passed;
    showToast(`🤖 AI自审完成: ${score !== null ? score.toFixed(1) + '/10' : '已完成'} ${passed ? '✅ 通过' : '⚠️ 建议修改'}`);
  } catch (e) {
    showToast('AI自审失败: ' + e.message, false);
  }
}

export async function handleStyleCheck() {
  const proj = getCurrentProject();
  if (!proj) { showToast('请先选择项目', false); return; }

  const panels = proj.storyboards.flatMap(sb => sb.panels);
  if (panels.length < 2) { showToast('至少需要2个分镜才能检查风格一致性', false); return; }

  showToast('🎨 正在检查风格一致性...');
  try {
    const result = await checkStyleConsistency(panels);
    if (result.consistent) {
      showToast('✅ 风格一致性检查通过');
    } else {
      const issueCount = result.issues?.length || 0;
      showToast(`⚠️ 发现 ${issueCount} 个风格不一致问题`, false);
    }
  } catch (e) {
    showToast('风格检查失败: ' + e.message, false);
  }
}

export async function handleModalConfirm() {
  const state = getState();

  if (state.modalOpen === 'confirm') {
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
    return;
  }

  if (state.modalOpen === 'new-project') {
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
    return;
  }

  if (state.modalOpen === 'settings' || state.modalOpen === 'api-config' || state.modalOpen === 'llm-config') {
    const settingsTab = state.settingsTab || 'comfyui';
    const savedParts = [];

    if (settingsTab === 'comfyui') {
      const apiMode = el('modalApiMode')?.value || 'mock';
      const provider = el('modalApiProvider')?.value || 'runninghub';
      const isRunningHub = provider === 'runninghub';
      const providerInfo = getProviderInfo(provider);
      const needsApiKey = providerInfo?.authType !== 'none';
      const apiKey = isRunningHub ? val('modalApiKey') : val('modalApiKeyCustom');
      const customApiUrl = val('modalApiUrl');

      if (apiMode === 'live') {
        if (needsApiKey && !apiKey) { showToast('Live 模式需要配置 API Key', false); return; }
        if (!isRunningHub && !customApiUrl && provider !== 'comfyui_local') { showToast('自定义供应商需要输入 API URL', false); return; }
      }

      saveApiConfig({
        provider,
        runninghubApiKey: isRunningHub ? apiKey : '',
        customApiUrl: isRunningHub ? '' : (customApiUrl || providerInfo?.baseUrl || ''),
        customApiKey: isRunningHub ? '' : apiKey,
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
      if (!apiKey) {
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
      closeAndToast('图像 API 使用 ComfyUI/SD 标签页的配置');
      return;
    }

    closeAndToast(`配置已保存（${savedParts.join('、')}）`);
    return;
  }

  if (state.modalOpen === 'compose-settings') {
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
    return;
  }

  if (state.modalOpen === 'compose-progress') {
    closeModal();
    renderAll();
    return;
  }

  if (state.modalOpen === 'new-character' || state.modalOpen === 'edit-character') {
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
    return;
  }

  if (state.modalOpen === 'new-asset' || state.modalOpen === 'edit-asset') {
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
    return;
  }

  if (state.modalOpen === 'new-script') {
    const title = val('modalScriptTitle');
    if (!title) { showToast('请输入剧本标题', false); return; }
    addScript({ title });
    closeAndToast('剧本已创建');
    return;
  }

  if (state.modalOpen === 'new-scene') {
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
    return;
  }

  if (state.modalOpen === 'add-dialogue') {
    const [scriptId, sceneId] = (state.modalData || '').split('|');
    const charId = el('modalDlgChar')?.value;
    const line = val('modalDlgLine');
    if (!line) { showToast('请输入对白内容', false); return; }
    addDialogue(scriptId, sceneId, { characterId: charId, line });
    closeAndToast('对白已添加');
    return;
  }

  if (state.modalOpen === 'new-storyboard') {
    addStoryboard({ scriptId: el('modalSbScript')?.value || '' });
    closeAndToast('分镜板已创建');
    return;
  }

  if (state.modalOpen === 'new-panel') {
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
    return;
  }

  if (state.modalOpen === 'new-template' || state.modalOpen === 'edit-template') {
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
    return;
  }

  if (state.modalOpen === 'submit-to-api') {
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
      if (selectedModel && config.provider === 'runninghub') {
        submitOptions.webappId = selectedModel;
      }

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
        statusTextEl.classList.add('text-red-400');
      }
      if (progressEl) {
        progressEl.style.width = '100%';
        progressEl.style.background = '#ef4444';
      }
      if (confirmBtn) confirmBtn.disabled = false;
      showToast(`API 调用失败: ${err.message}`, false);
    }
    return;
  }
}
