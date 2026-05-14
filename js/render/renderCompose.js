import { getCurrentProject, openModal, setView } from '../state.js';
import { escapeHtml, showToast } from '../utils.js';
import { getComposeState, saveComposeState, getTransitions, getOutputFormats, exportSrtFile, exportVttFile } from '../compose.js';
import { saveData } from '../data.js';
import { $ } from './renderUtils.js';
import { mountComponent } from '../components/mount.js';
import { SubtitleExportPanel } from '../components/PipelinePanel.js';
import { CAMERA_TRANSITIONS, KEYFRAME_MODES } from '../v3/schema.js';

function ensureStoryboardsFromScripts(proj) {
  if (!proj) return;
  const existingPanels = proj.storyboards?.flatMap(sb => sb.panels) || [];
  if (existingPanels.length > 0) return;

  const allScenes = proj.scripts?.flatMap(s => s.scenes || []) || [];
  if (allScenes.length === 0) return;

  const panels = allScenes.map((scene, i) => ({
    id: scene.id || `auto_panel_${i}`,
    description: scene.description || scene.action || '',
    dialogue: (scene.dialogues || []).map(d => `${d.character}: ${d.line}`).join('\n'),
    duration: 3,
    prompt: '',
    neg: '',
    imageUrl: '',
    characterIds: scene.characters || [],
    emotion: scene.notes || '',
    order: i,
  }));

  if (!proj.storyboards) proj.storyboards = [];
  proj.storyboards.push({
    id: `auto_sb_${Date.now()}`,
    title: `${proj.name} - 自动分镜`,
    panels,
    createdAt: Date.now(),
  });

  saveData(getData());
}

export function renderComposeView() {
  const proj = getCurrentProject();
  const container = $('#mainContent');
  if (!container) return;
  if (!proj) {
    container.innerHTML = '<div class="text-center text-gray-500 py-12">请先选择项目</div>';
    return;
  }

  const cs = getComposeState();
  ensureStoryboardsFromScripts(proj);
  const transitions = getTransitions();
  const formats = getOutputFormats();
  const allPanels = proj.storyboards?.flatMap(sb => sb.panels) || [];
  const totalPanels = allPanels.length;
  const totalDuration = allPanels.reduce((s, p) => s + (p.duration || 3), 0);
  const hasImages = allPanels.some(p => p.imageUrl);
  const characters = proj.characters || [];
  const hasVoiceConfig = characters.some(c => c.ttsVoiceId);

  const formatOptions = formats.map(f =>
    `<option value="${f.id}" ${cs.resolution === `${f.width}x${f.height}` ? 'selected' : ''}>${f.label} (${f.width}x${f.height})</option>`
  ).join('');

  const transitionOptions = CAMERA_TRANSITIONS.map(t =>
    `<option value="${t.key}" ${cs.transitionType === t.key ? 'selected' : ''}>${t.icon} ${t.name} — ${t.desc}</option>`
  ).join('');

  const panelPreview = allPanels.slice(0, 6).map((p, i) => {
    const imgUrl = p.imageUrl || '';
    const desc = escapeHtml((p.description || p.dialogue || '').slice(0, 40));
    return `
      <div class="flex-shrink-0 w-28 text-center">
        <div class="w-28 h-40 rounded-lg overflow-hidden border border-line/50 bg-bg-900 mb-1.5">
          ${imgUrl
            ? `<img loading="lazy" src="${escapeHtml(imgUrl)}" class="w-full h-full object-cover" alt="" />`
            : `<div class="w-full h-full flex items-center justify-center text-gray-600 text-xs">无画面</div>`
          }
        </div>
        <div class="text-[10px] text-gray-500 truncate">${desc || `镜头${i + 1}`}</div>
        <div class="text-[10px] text-gray-600">${p.duration || 3}s</div>
      </div>`;
  }).join('');

  const charVoiceRows = characters.slice(0, 8).map(c => {
    const voiceLabel = c.ttsVoiceId ? `已绑定` : '未绑定';
    const voiceColor = c.ttsVoiceId ? 'text-emerald-400' : 'text-gray-500';
    return `
      <div class="flex items-center justify-between py-2 px-3 rounded-lg bg-bg-900/50">
        <div class="flex items-center gap-2">
          <span class="text-sm">${c.role === 'protagonist' ? '⭐' : c.role === 'antagonist' ? '😈' : '🤝'}</span>
          <span class="text-xs text-gray-300">${escapeHtml(c.name)}</span>
        </div>
        <span class="text-[10px] ${voiceColor}">${voiceLabel}</span>
      </div>`;
  }).join('');

  container.innerHTML = `
    <div class="space-y-6">
      ${totalPanels === 0 ? `
        <div class="text-center py-16">
          <div class="text-5xl mb-4">🎬</div>
          <h3 class="text-lg font-bold text-gray-300 mb-2">还没有分镜数据</h3>
          <p class="text-sm text-gray-500 mb-6">请先在「AI 创作」中完成剧本和分镜，再回到这里导出成片</p>
          <button id="btnGoWorkflow" class="px-6 py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 text-white font-semibold shadow-lg shadow-accent/20 transition hover:from-accent-hover hover:to-purple-700">
            ⚡ 前往 AI 创作
          </button>
        </div>
      ` : `
        <!-- 素材总览 -->
        <div class="glass rounded-2xl p-5">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-sm font-bold text-gray-200">📊 素材总览</h3>
            <span class="text-[10px] text-gray-500">${totalPanels} 个镜头 · ${totalDuration}s · ${escapeHtml(proj.name)}</span>
          </div>
          <div class="flex gap-3 overflow-x-auto pb-2">
            ${panelPreview}
            ${totalPanels > 6 ? `<div class="flex-shrink-0 w-28 h-40 rounded-lg border border-dashed border-line/50 flex items-center justify-center text-gray-600 text-xs">+${totalPanels - 6} 更多</div>` : ''}
          </div>
          ${!hasImages ? `
            <div class="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
              <div class="flex items-center gap-2">
                <span class="text-amber-400 text-sm">⚠</span>
                <span class="text-xs text-amber-300">分镜画面尚未生成，合成时将使用占位图</span>
              </div>
              <button id="btnGoWorkflowForImages" class="mt-2 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-medium transition border border-amber-500/30">
                前往生成画面
              </button>
            </div>
          ` : ''}
        </div>

        <!-- 合成设置 -->
        <div class="glass rounded-2xl p-5">
          <h3 class="text-sm font-bold text-gray-200 mb-4">⚙️ 合成设置</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-4">
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">输出分辨率</label>
              <select id="composeResolution" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                ${formatOptions}
              </select>
            </div>
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">帧率</label>
              <select id="composeFps" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                <option value="24" ${cs.fps === 24 ? 'selected' : ''}>24 fps</option>
                <option value="30" ${cs.fps === 30 ? 'selected' : ''}>30 fps</option>
                <option value="60" ${cs.fps === 60 ? 'selected' : ''}>60 fps</option>
              </select>
            </div>
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">转场效果</label>
              <select id="composeTransition" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                ${transitionOptions}
              </select>
            </div>
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">转场时长</label>
              <select id="composeTransDuration" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                <option value="0" ${cs.transitionDuration === 0 ? 'selected' : ''}>硬切（无转场）</option>
                <option value="0.3" ${cs.transitionDuration === 0.3 ? 'selected' : ''}>0.3 秒</option>
                <option value="0.5" ${cs.transitionDuration === 0.5 ? 'selected' : ''}>0.5 秒</option>
                <option value="0.8" ${cs.transitionDuration === 0.8 ? 'selected' : ''}>0.8 秒</option>
                <option value="1.0" ${cs.transitionDuration === 1.0 ? 'selected' : ''}>1.0 秒</option>
              </select>
            </div>
          </div>
        </div>

        <!-- 关键帧模式 -->
        <div class="glass rounded-2xl p-5">
          <h3 class="text-sm font-bold text-gray-200 mb-4">🎞️ 关键帧模式</h3>
          <div class="space-y-3">
            ${Object.values(KEYFRAME_MODES).map(mode => `
              <label class="flex items-start gap-3 p-3 rounded-xl border ${cs.keyframeMode === mode.key ? 'border-accent/50 bg-accent/5' : 'border-line/30 bg-bg-900/30'} cursor-pointer hover:border-accent/30 transition">
                <input type="radio" name="keyframeMode" value="${mode.key}" ${cs.keyframeMode === mode.key ? 'checked' : ''} class="mt-1 accent-accent" />
                <div class="flex-1">
                  <div class="text-sm font-medium text-gray-200">${mode.name}</div>
                  <div class="text-[11px] text-gray-400 mt-0.5">${mode.desc}</div>
                  <div class="text-[10px] text-emerald-400/70 mt-1">✦ ${mode.advantage}</div>
                  <div class="text-[10px] text-gray-600 mt-0.5">支持: ${mode.providers.join(', ')}</div>
                </div>
              </label>
            `).join('')}
          </div>
          ${cs.keyframeMode === 'startEnd' ? `
            <div class="mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
              <div class="text-[11px] text-amber-300 mb-2">📐 首尾帧模式说明</div>
              <div class="text-[10px] text-gray-400">系统将为每个分镜生成起始帧和结束帧，然后用视频模型插值生成流畅过渡。适合需要精准控制运镜起止画面的场景。</div>
              <div class="mt-2 flex gap-2">
                <button id="btnGenStartEndFrames" class="text-[10px] px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 transition border border-amber-500/30">生成首尾帧</button>
              </div>
            </div>
          ` : ''}
          ${cs.keyframeMode === 'sceneRef' ? `
            <div class="mt-4 p-3 rounded-xl bg-violet-500/10 border border-violet-500/30">
              <div class="text-[11px] text-violet-300 mb-2">🖼️ 场景参考帧模式说明</div>
              <div class="text-[10px] text-gray-400">使用场景概念图+角色定妆照作为约束生成分镜，确保场景光影统一、角色不变形。需先在角色素材中生成四视图和场景参考图。</div>
            </div>
          ` : ''}
          ${cs.keyframeMode === 'universalSegment' ? `
            <div class="mt-4 p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30">
              <div class="text-[11px] text-cyan-300 mb-2">⚡ 全能片段模式说明</div>
              <div class="text-[10px] text-gray-400">在片段描述中用 @图片N 引用多张参考图，支持多素材参考图一键提交。适合需要同时参考多张图片的复杂场景。</div>
            </div>
          ` : ''}
        </div>

        <!-- 配音设置 -->
        <div class="glass rounded-2xl p-5">
          <h3 class="text-sm font-bold text-gray-200 mb-4">🎙️ 配音设置</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">TTS 供应商</label>
              <select id="composeTtsProvider" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                <option value="browser" ${cs.ttsProvider === 'browser' ? 'selected' : ''}>浏览器内置</option>
                <option value="none" ${cs.ttsProvider === 'none' ? 'selected' : ''}>不使用配音</option>
              </select>
            </div>
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">语速/音色</label>
              <input id="composeTtsVoice" type="text" value="${escapeHtml(cs.ttsVoice || '')}" placeholder="留空使用默认" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" />
            </div>
          </div>
          ${characters.length > 0 ? `
            <div>
              <div class="flex items-center justify-between mb-2">
                <span class="text-[11px] text-gray-500">角色声音绑定</span>
                <button id="btnConfigCharVoice" class="text-[10px] text-accent hover:text-accent-hover transition">前往角色设置 →</button>
              </div>
              <div class="space-y-1.5 max-h-48 overflow-y-auto">
                ${charVoiceRows}
              </div>
              ${!hasVoiceConfig ? `
                <p class="text-[10px] text-amber-400/60 mt-2">💡 在角色素材中为角色绑定 TTS 声音，可实现多角色差异化配音</p>
              ` : ''}
            </div>
          ` : ''}
        </div>

        <!-- 背景音乐 -->
        <div class="glass rounded-2xl p-5">
          <h3 class="text-sm font-bold text-gray-200 mb-4">🎵 背景音乐</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-4">
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">BGM URL</label>
              <input id="composeBgmUrl" type="text" value="${escapeHtml(cs.bgMusicUrl || '')}" placeholder="输入音乐文件 URL" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">音量</label>
              <div class="flex items-center gap-3">
                <input id="composeBgmVolume" type="range" min="0" max="1" step="0.05" value="${cs.bgMusicVolume}" class="flex-1 accent-accent" />
                <span id="composeBgmVolumeLabel" class="text-xs text-gray-400 w-8 text-right">${Math.round(cs.bgMusicVolume * 100)}%</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 字幕导出 -->
        <div class="glass rounded-2xl p-5">
          <h3 class="text-sm font-bold text-gray-200 mb-4">📝 字幕</h3>
          <div id="subtitleExportMount"></div>
        </div>

        <!-- 导出操作 -->
        <div class="glass rounded-2xl p-5">
          <h3 class="text-sm font-bold text-gray-200 mb-4">🎥 导出</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">输出格式</label>
              <select id="composeOutputFormat" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                <option value="mp4" ${cs.outputFormat === 'mp4' ? 'selected' : ''}>MP4</option>
                <option value="webm" ${cs.outputFormat === 'webm' ? 'selected' : ''}>WebM</option>
              </select>
            </div>
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">渲染模式</label>
              <select id="composeOutputProfile" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                <option value="creator" ${cs.outputProfile === 'creator' ? 'selected' : ''}>本地 FFmpeg 合成</option>
                <option value="backend" ${cs.outputProfile === 'backend' ? 'selected' : ''}>云端渲染（需配置后端）</option>
              </select>
            </div>
          </div>

          <div class="flex flex-col gap-3">
            <button id="btnComposeVideo" class="w-full py-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white font-bold text-base transition shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="6 4 20 12 6 20 6 4"/></svg>
              🎥 合成视频并下载
            </button>
            <div class="flex gap-3">
              <button id="btnComposeSaveSettings" class="flex-1 py-2.5 rounded-xl bg-bg-700/60 hover:bg-bg-600 text-gray-300 text-sm font-medium transition border border-line/60">
                💾 保存设置
              </button>
              <button id="btnComposePreview" class="flex-1 py-2.5 rounded-xl bg-bg-700/60 hover:bg-bg-600 text-gray-300 text-sm font-medium transition border border-line/60">
                👁 预览时间线
              </button>
            </div>
          </div>
        </div>
      `}
    </div>
  `;

  setTimeout(() => {
    bindComposeEvents(cs);
    mountSubtitleExport(allPanels);
  }, 50);
}

function bindComposeEvents(cs) {
  const resolutionEl = document.getElementById('composeResolution');
  const fpsEl = document.getElementById('composeFps');
  const transitionEl = document.getElementById('composeTransition');
  const transDurEl = document.getElementById('composeTransDuration');
  const ttsEl = document.getElementById('composeTtsProvider');
  const ttsVoiceEl = document.getElementById('composeTtsVoice');
  const bgmUrlEl = document.getElementById('composeBgmUrl');
  const bgmVolEl = document.getElementById('composeBgmVolume');
  const bgmVolLabel = document.getElementById('composeBgmVolumeLabel');
  const outputFormatEl = document.getElementById('composeOutputFormat');
  const outputProfileEl = document.getElementById('composeOutputProfile');
  const keyframeModeEls = document.querySelectorAll('input[name="keyframeMode"]');

  keyframeModeEls.forEach(el => {
    el.addEventListener('change', () => {
      const newState = { ...cs, keyframeMode: el.value };
      saveComposeState(newState);
      import('../render.js').then(({ renderAll }) => renderAll()).catch(() => {});
    });
  });

  const genStartEndBtn = document.getElementById('btnGenStartEndFrames');
  if (genStartEndBtn) {
    genStartEndBtn.addEventListener('click', () => {
      showToast('📐 首尾帧生成功能需要配置视频生成 API');
    });
  }

  if (bgmVolEl && bgmVolLabel) {
    bgmVolEl.addEventListener('input', () => {
      bgmVolLabel.textContent = Math.round(parseFloat(bgmVolEl.value) * 100) + '%';
    });
  }

  const saveBtn = document.getElementById('btnComposeSaveSettings');
  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      const formats = getOutputFormats();
      const selectedFormat = formats.find(f => f.id === resolutionEl?.value);
      const newState = {
        ...cs,
        resolution: selectedFormat ? `${selectedFormat.width}x${selectedFormat.height}` : cs.resolution,
        fps: parseInt(fpsEl?.value) || 24,
        transitionType: transitionEl?.value || 'dissolve',
        transitionDuration: parseFloat(transDurEl?.value) || 0.5,
        ttsProvider: ttsEl?.value || 'browser',
        ttsVoice: ttsVoiceEl?.value || '',
        bgMusicUrl: bgmUrlEl?.value || '',
        bgMusicVolume: parseFloat(bgmVolEl?.value) || 0.3,
        outputFormat: outputFormatEl?.value || 'mp4',
        outputProfile: outputProfileEl?.value || 'creator',
      };
      saveComposeState(newState);
      showToast('✓ 合成设置已保存');
    });
  }

  const composeBtn = document.getElementById('btnComposeVideo');
  if (composeBtn) {
    composeBtn.addEventListener('click', () => {
      if (saveBtn) saveBtn.click();
      import('../handlers/handlersWorkflow.js').then(({ handleQuickAction }) => {
        handleQuickAction('compose-video');
      }).catch(() => {});
    });
  }

  const goWorkflowBtn = document.getElementById('btnGoWorkflow');
  if (goWorkflowBtn) {
    goWorkflowBtn.addEventListener('click', () => {
      setView('workflow');
      import('../render.js').then(({ renderAll }) => renderAll()).catch(() => {});
    });
  }

  const goWorkflowForImagesBtn = document.getElementById('btnGoWorkflowForImages');
  if (goWorkflowForImagesBtn) {
    goWorkflowForImagesBtn.addEventListener('click', () => {
      setView('workflow');
      import('../render.js').then(({ renderAll }) => renderAll()).catch(() => {});
    });
  }

  const configCharVoiceBtn = document.getElementById('btnConfigCharVoice');
  if (configCharVoiceBtn) {
    configCharVoiceBtn.addEventListener('click', () => {
      setView('assets');
      import('../render.js').then(({ renderAll }) => renderAll()).catch(() => {});
    });
  }

  const previewBtn = document.getElementById('btnComposePreview');
  if (previewBtn) {
    previewBtn.addEventListener('click', () => {
      openModal('compose-progress');
      import('../render.js').then(({ renderAll }) => renderAll()).catch(() => {});
    });
  }
}

function mountSubtitleExport(allPanels) {
  const mount = document.getElementById('subtitleExportMount');
  if (!mount || allPanels.length === 0) return;

  const durations = allPanels.map(p => p.duration || 3);
  mountComponent(SubtitleExportPanel, '#subtitleExportMount', {
    panels: allPanels,
    durations,
    onExportSrt: () => {
      exportSrtFile(allPanels, durations);
    },
    onExportVtt: () => {
      exportVttFile(allPanels, durations);
    },
    onUpdatePanel: (idx, data) => {
      if (data.description !== undefined) {
        allPanels[idx].description = data.description;
      }
      if (data.customStartTime !== undefined) {
        allPanels[idx].customStartTime = data.customStartTime;
      }
      if (data.customEndTime !== undefined) {
        allPanels[idx].customEndTime = data.customEndTime;
      }
      import('../render.js').then(({ renderAll }) => renderAll()).catch(() => {});
    },
  });
}
