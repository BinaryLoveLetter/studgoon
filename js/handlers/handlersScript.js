import { openModal, openConfirmModal, deleteScript, deleteScene, deleteDialogue, addScript, addScene, addStoryboard, addPanel, addDialogue, addPromptTemplate, updatePromptTemplate, deletePromptTemplate, getPromptTemplates, getCurrentProject, getState, getData } from '../state.js';
import { renderAll } from '../render.js';
import { showToast, copyText } from '../utils.js';
import { saveData } from '../data.js';
import { closeAndToast } from './handlersUtils.js';
import { saveAllEditableFields } from './handlersCommon.js';

export function handleScriptNew(e, target) {
  openModal('new-script');
  renderAll();
}

export function handleSceneNew(e, target) {
  const scriptId = target.dataset.scriptId;
  openModal('new-scene', scriptId);
  renderAll();
}

export function handleStoryboardNew(e, target) {
  openModal('new-storyboard');
  renderAll();
}

export function handlePanelNew(e, target) {
  const sbId = target.dataset.sbId;
  openModal('new-panel', sbId);
  renderAll();
}

export function handleGeneratePrompts(e, target) {
  const sbId = target.dataset.sbId;
  generatePromptsForStoryboard(sbId);
}

export function handleScriptDelete(e, target) {
  const scriptId = target.dataset.scriptId;
  openConfirmModal('确定删除此剧本？', () => {
    deleteScript(scriptId);
    renderAll();
  });
}

export function handleSceneDelete(e, target) {
  const scriptId = target.dataset.scriptId;
  const sceneId = target.dataset.sceneId;
  openConfirmModal('确定删除此场景？', () => {
    deleteScene(scriptId, sceneId);
    renderAll();
  });
}

export function handleDialogueAdd(e, target) {
  const scriptId = target.dataset.scriptId;
  const sceneId = target.dataset.sceneId;
  openModal('add-dialogue', `${scriptId}|${sceneId}`);
  renderAll();
}

export function handleDialogueDelete(e, target) {
  const scriptId = target.dataset.scriptId;
  const sceneId = target.dataset.sceneId;
  const dlgIdx = parseInt(target.dataset.dlgIdx, 10);
  openConfirmModal('确定删除此对白？', () => {
    deleteDialogue(scriptId, sceneId, dlgIdx);
    renderAll();
  });
}

export function handleCopyPanelPrompt(e, target) {
  const fullPrompt = target.dataset.panelFull;
  const imagePrompt = target.dataset.panelImage;
  const oldPrompt = target.dataset.panelPrompt;

  if (fullPrompt) {
    try {
      const text = decodeURIComponent(fullPrompt);
      copyText(text).then(() => showToast('✓ 专业级分镜 Prompt 已复制')).catch(() => {});
    } catch {
      copyText(fullPrompt).then(() => showToast('✓ 专业级分镜 Prompt 已复制')).catch(() => {});
    }
  } else if (imagePrompt) {
    try {
      const text = decodeURIComponent(imagePrompt);
      copyText(text).then(() => showToast('✓ 图片生成 Prompt 已复制')).catch(() => {});
    } catch {
      copyText(imagePrompt).then(() => showToast('✓ 图片生成 Prompt 已复制')).catch(() => {});
    }
  } else if (oldPrompt) {
    copyText(oldPrompt).then(() => showToast('分镜提示词已复制')).catch(() => {});
  } else {
    showToast('该分镜暂无提示词', false);
  }
}

export function handleTemplateNew(e, target) {
  openModal('new-template');
  renderAll();
}

export function handleTemplateEdit(e, target) {
  const tplId = target.dataset.templateId;
  openModal('edit-template', tplId);
  renderAll();
}

export function handleTemplateDelete(e, target) {
  const tplId = target.dataset.templateId;
  openConfirmModal('确定删除此模板？', () => {
    deletePromptTemplate(tplId);
    renderAll();
    showToast('模板已删除');
  });
  renderAll();
}

export function handleEditScript(e, target) {
  document.body.classList.toggle('edit-mode');
  const isEdit = document.body.classList.contains('edit-mode');
  const btn = target;
  if (isEdit) {
    btn.textContent = '✓ 完成编辑';
    btn.classList.remove('bg-amber-500/10', 'hover:bg-amber-500/20', 'text-amber-400', 'border-amber-500/30');
    btn.classList.add('bg-emerald-500/10', 'hover:bg-emerald-500/20', 'text-emerald-400', 'border-emerald-500/30');
    showToast('✏️ 编辑模式已开启：点击任意文本直接修改');
  } else {
    saveAllEditableFields();
    btn.textContent = '✏️ 编辑剧本';
    btn.classList.remove('bg-emerald-500/10', 'hover:bg-emerald-500/20', 'text-emerald-400', 'border-emerald-500/30');
    btn.classList.add('bg-amber-500/10', 'hover:bg-amber-500/20', 'text-amber-400', 'border-amber-500/30');
    const toast = document.createElement('div');
    toast.className = 'edit-save-toast';
    toast.textContent = '✓ 修改已保存';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2200);
  }
}

export function handleBatchCopyShots(e, target) {
  const s = getState();
  const shots = s.shotPrompts || [];
  if (shots.length === 0) return;
  const allPrompts = shots.map((s, i) => `--- 镜头-${String(i + 1).padStart(2, '0')} ---\n${s.prompt_en || ''}`).join('\n\n');
  copyText(allPrompts).then(() => showToast('✓ 全部提示词已复制')).catch(() => {});
}

export function handleCopyPrompt(e, target) {
  const prompt = target.dataset.prompt;
  if (!prompt) return;
  copyText(prompt).then(() => showToast('✓ 提示词已复制')).catch(() => {});
}

function generatePromptsForStoryboard(sbId) {
  const proj = getCurrentProject();
  if (!proj) return;
  const sb = proj.storyboards.find(s => s.id === sbId);
  if (!sb) return;

  const script = proj.scripts.find(s => s.id === sb.scriptId);
  const templates = getPromptTemplates();
  const defaultTpl = templates.length > 0 ? templates[0] : null;

  sb.panels.forEach(panel => {
    if (panel.prompt) return;

    const scene = script?.scenes.find(s => s.id === panel.sceneId);
    const charNames = panel.characterIds.map(cid => {
      const ch = proj.characters.find(c => c.id === cid);
      return ch ? ch.name : '';
    }).filter(Boolean);

    let prompt = '';
    if (scene) {
      prompt += `${scene.location || 'interior'}, ${scene.time || 'daylight'}, `;
    }
    prompt += panel.description;
    if (charNames.length > 0) {
      prompt += `, featuring ${charNames.join(' and ')}`;
    }
    if (panel.cameraAngle) {
      prompt += `, ${panel.cameraAngle} shot`;
    }

    if (defaultTpl) {
      prompt += defaultTpl.suffix;
      panel.neg = defaultTpl.negSuffix || 'blurry, lowres, bad anatomy, watermark';
      if (defaultTpl.defaultModel) panel.model = defaultTpl.defaultModel;
      if (defaultTpl.defaultSize) panel.size = defaultTpl.defaultSize;
      if (defaultTpl.defaultCfg) panel.cfg = defaultTpl.defaultCfg;
    } else {
      prompt += ', cinematic, high quality, detailed';
      panel.neg = 'blurry, lowres, bad anatomy, watermark';
    }

    panel.prompt = prompt;
  });

  saveData(getData());
  renderAll();
  showToast('提示词批量生成完成');
}
