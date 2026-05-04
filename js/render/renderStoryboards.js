import { getCurrentProject, getProjectComments, getProjectVersions } from '../state.js';
import { escapeHtml } from '../utils.js';
import { $, emptyState } from './renderCommon.js';
import { mountComponent } from '../components/mount.js';
import { TimelineBar } from '../components/TimelineBar.js';
import { formatPanelForDisplay, generateStoryboardPrompt, generateImagePrompt } from '../ai/storyboardPrompt.js';

let timelinePlaying = false;
let timelineTimer = null;
let timelineCurrentIdx = 0;
let storyboardAbortCtrl = null;

export function renderStoryboardView() {
  const proj = getCurrentProject();
  const container = $('#mainContent');
  if (!container) return;
  if (!proj) { container.innerHTML = '<div class="text-center text-gray-500 py-12">请先选择项目</div>'; return; }
  const comments = getProjectComments();
  const versions = getProjectVersions();

  const allPanels = proj.storyboards.flatMap(sb => sb.panels);
  const totalDuration = allPanels.reduce((s, p) => s + (p.duration || 3), 0);

  let html = `
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-xl font-bold">分镜板</h2>
      <div class="flex items-center gap-2">
        <button id="btnTimelinePlay" class="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-sm text-emerald-400 transition">▶ 预览播放</button>
        <button id="btnAddStoryboard" class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          新建分镜板
        </button>
      </div>
    </div>
    <div class="mb-4 text-xs text-gray-400">工作室协作：评论 ${comments.length} 条 · 版本快照 ${versions.length} 个</div>
  `;

  if (allPanels.length > 0) {
    html += `
      <div class="glass rounded-xl p-3 mb-4 border border-line/30">
        <div class="flex items-center gap-2 mb-2">
          <span class="text-[11px] text-gray-500 uppercase tracking-wider">时间线</span>
          <span class="text-[11px] text-gray-600">${allPanels.length} 个分镜 · ${totalDuration}s</span>
          <div class="flex-1"></div>
          <span id="timelineTimeDisplay" class="text-[11px] text-gray-500 font-mono">0:00 / ${formatTimelineTime(totalDuration)}</span>
        </div>
        <div class="relative">
          <div id="timelineTrack" class="flex gap-1 overflow-x-auto pb-2 scrollbar-thin" style="scroll-behavior:smooth">
            ${allPanels.map((panel, i) => {
              const dur = panel.duration || 3;
              const widthPx = Math.max(48, dur * 16);
              return `
                <div class="timeline-panel flex-shrink-0 rounded-md border border-line/50 hover:border-accent/50 transition cursor-pointer overflow-hidden" data-panel-idx="${i}" style="width:${widthPx}px;min-height:40px;background:linear-gradient(135deg,#1d222d,#11141b)">
                  <div class="flex items-center justify-center h-full px-1">
                    <span class="text-[11px] text-gray-400 truncate">${escapeHtml(panel.description?.slice(0, 12) || `#${i + 1}`)}</span>
                  </div>
                  <div class="text-[8px] text-center text-gray-600 border-t border-line/30 py-0.5">${dur}s</div>
                </div>
              `;
            }).join('')}
          </div>
          <div id="timelinePlayhead" class="absolute top-0 bottom-0 w-0.5 bg-accent z-10 transition-all" style="left:0"></div>
        </div>
        <div id="timelinePreviewPanel" class="hidden mt-3 p-3 rounded-lg bg-bg-800 border border-line/50">
          <div class="flex items-center gap-3">
            <div id="timelinePreviewImage" class="w-32 h-20 rounded-md bg-bg-700 flex items-center justify-center overflow-hidden">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5" opacity="0.3"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-1">
                <span id="timelinePreviewOrder" class="badge text-[11px] bg-accent/20 text-accent"></span>
                <span id="timelinePreviewCamera" class="text-[11px] text-gray-400"></span>
              </div>
              <p id="timelinePreviewDesc" class="text-sm text-gray-200 line-clamp-2"></p>
              <p id="timelinePreviewPrompt" class="text-[11px] text-gray-500 mt-1 line-clamp-1 font-mono"></p>
            </div>
          </div>
        </div>
      </div>
    `;

    html += `<div id="timelineBarMount" class="mb-4"></div>`;
  }

  if (proj.storyboards.length === 0) {
    html += emptyState({ icon: '🎬', title: '暂无分镜板', desc: '创建分镜板将剧本拆解为可视化画面，或前往「⚡ 工作台」AI 自动生成分镜', actions: [{ label: '+ 新建分镜板', id: 'btnNewStoryboardEmpty' }] });
  } else {
    proj.storyboards.forEach((sb, sbIdx) => {
      const script = proj.scripts.find(s => s.id === sb.scriptId);
      html += `
        <div class="glass rounded-xl p-4 mb-4 slide-in-up stagger-${Math.min(sbIdx + 1, 5)}">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-lg font-semibold">分镜板${script ? ` — ${escapeHtml(script.title)}` : ''}</h3>
            <div class="flex items-center gap-2">
              <button class="btn-add-panel px-3 py-1.5 rounded-lg bg-bg-700 hover:bg-bg-600 text-sm text-gray-300 transition" data-sb-id="${sb.id}">+ 添加分镜</button>
              <button class="btn-generate-prompts px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-sm text-emerald-400 transition" data-sb-id="${sb.id}">⚡ 批量生成提示词</button>
              <button class="btn-batch-gen-storyboard px-3 py-1.5 rounded-lg bg-accent/20 hover:bg-accent/30 text-sm text-accent transition">🖼 分镜批量生图</button>
            </div>
          </div>
      `;
      if (sb.panels.length === 0) {
        html += '<div class="text-sm text-gray-500 py-4 text-center">暂无分镜</div>';
      } else {
        html += '<div class="sortable-panels grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3" data-sb-id="' + sb.id + '">';
        sb.panels.forEach(panel => {
          const info = formatPanelForDisplay(panel, panel.order - 1, proj) || {};
          const hasAssets = (panel.assetIds || []).length > 0;
          const hasPrompt = !!panel.prompt || !!panel.visualDescription;
          const typeBadge = panel.sceneType ? `<span class="text-[11px] px-1.5 py-0.5 rounded-lg ${info.typeColor || 'bg-bg-600 text-gray-400'}">${escapeHtml(info.typeLabel || panel.sceneType)}</span>` : '';
          const mustShowBadge = info.hasMustShow ? '<span class="text-[11px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400">MS</span>' : '';
          const cameraBadge = info.hasCamera ? '<span class="text-[11px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400">📷</span>' : '';
          const audioBadge = info.hasAudio ? '<span class="text-[11px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">🔊</span>' : '';
          html += `
            <div class="glass rounded-xl p-3 border border-line hover:border-accent/40 transition cursor-pointer panel-card" data-sb-id="${sb.id}" data-panel-id="${panel.id}" draggable="true">
              <div class="aspect-video rounded-lg mb-2.5 flex items-center justify-center relative overflow-hidden" style="background:linear-gradient(135deg, #1a1a2e, #0f0f1a)">
                ${hasAssets ? '<div class="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center"><svg width="8" height="8" viewBox="0 0 24 24" fill="white" stroke="none"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg></div>' : ''}
                ${panel.imageUrl ? `<img src="${escapeHtml(panel.imageUrl)}" class="w-full h-full object-cover" alt="分镜预览" />` : '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5" opacity="0.25"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>'}
                <div class="absolute bottom-1 left-1 flex gap-1">
                  <span class="text-[11px] px-1.5 py-0.5 rounded-md bg-black/60 backdrop-blur-sm text-gray-200 font-medium">${info.durationDisplay || (panel.duration || 3) + 's'}</span>
                  ${panel.transition ? `<span class="text-[10px] px-1.5 py-0.5 rounded-md bg-black/50 backdrop-blur-sm text-gray-400">${escapeHtml(panel.transition)}</span>` : ''}
                </div>
                <div class="absolute top-1 left-1 cursor-grab text-gray-500 hover:text-gray-300 drag-handle" title="拖拽排序">⠿</div>
              </div>
              <div class="flex items-center gap-1.5 mb-1.5">
                <span class="badge text-[11px] bg-accent/20 text-accent border-accent/30">#${info.index || panel.order}</span>
                ${typeBadge}
                ${mustShowBadge}
                ${cameraBadge}
                ${audioBadge}
                <span class="ml-auto text-[11px] text-gray-600 font-mono">${info.tokenDisplay || ''}</span>
              </div>
              <p class="text-xs text-gray-300 leading-relaxed line-clamp-2">${escapeHtml(info.description || panel.description)}</p>
              ${(panel.mustShow || []).length > 0 ? `<div class="mt-1.5 flex flex-wrap gap-1">${(panel.mustShow || []).slice(0, 3).map(m => `<span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400/70 border border-emerald-500/15">${escapeHtml(m.slice(0, 12))}</span>`).join('')}${(panel.mustShow || []).length > 3 ? `<span class="text-[10px] text-gray-600">+${(panel.mustShow || []).length - 3}</span>` : ''}</div>` : ''}
              <div class="flex items-center gap-1 mt-2">
                ${(panel.characterIds || []).map(cid => {
                  const ch = proj.characters.find(c => c.id === cid);
                  return ch ? `<span class="text-[11px] px-1.5 py-0.5 rounded-lg bg-purple-500/10 text-purple-300 border border-purple-500/15">@${escapeHtml(ch.name.slice(0, 4))}</span>` : '';
                }).join('')}
                <button class="btn-copy-panel-prompt ml-auto p-1.5 rounded-lg hover:bg-accent/20 text-gray-500 hover:text-accent transition" data-panel-full="${encodeURIComponent(generateStoryboardPrompt(panel, proj))}" data-panel-image="${encodeURIComponent(generateImagePrompt(panel, proj))}" title="复制专业级分镜 Prompt">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                </button>
              </div>
            </div>
          `;
        });
        html += '</div>';
      }
      html += '</div>';
    });
  }
  container.innerHTML = html;
  setupTimelinePlayback(proj);
  setupPanelDragSort();
  mountTimelineBar(proj);
}

function mountTimelineBar(proj) {
  const mount = $('#timelineBarMount');
  if (!mount || !proj) return;
  const allPanels = proj.storyboards.flatMap(sb => sb.panels);
  if (allPanels.length === 0) return;
  mountComponent(TimelineBar, '#timelineBarMount', {
    panels: allPanels,
    currentIndex: timelineCurrentIdx,
    isPlaying: timelinePlaying,
    duration: 3,
    onSelect: (idx) => {
      timelineCurrentIdx = idx;
      const track = document.getElementById('timelineTrack');
      if (track) {
        const panel = track.querySelector(`[data-panel-idx="${idx}"]`);
        if (panel) panel.scrollIntoView({ behavior: 'smooth', inline: 'center' });
      }
    },
    onPlay: () => {
      const playBtn = document.getElementById('btnTimelinePlay');
      if (playBtn) playBtn.click();
    },
  });
}

function formatTimelineTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function setupTimelinePlayback(proj) {
  const playBtn = document.getElementById('btnTimelinePlay');
  if (!playBtn) return;

  if (storyboardAbortCtrl) storyboardAbortCtrl.abort();
  storyboardAbortCtrl = new AbortController();
  const { signal } = storyboardAbortCtrl;

  const allPanels = proj.storyboards.flatMap(sb => sb.panels);
  const durations = allPanels.map(p => p.duration || 3);
  const cumulativeTimes = [];
  let cumSum = 0;
  for (const d of durations) {
    cumulativeTimes.push(cumSum);
    cumSum += d;
  }

  playBtn.addEventListener('click', () => {
    if (timelinePlaying) {
      stopTimelinePlayback();
      return;
    }
    startTimelinePlayback(allPanels, durations, cumulativeTimes);
  }, { signal });

  document.querySelectorAll('.timeline-panel').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.dataset.panelIdx, 10);
      if (isNaN(idx)) return;
      showTimelinePreview(allPanels[idx], idx, cumulativeTimes);
    }, { signal });
  });
}

function startTimelinePlayback(panels, durations, cumulativeTimes) {
  const playBtn = document.getElementById('btnTimelinePlay');
  const playhead = document.getElementById('timelinePlayhead');
  const timeDisplay = document.getElementById('timelineTimeDisplay');
  if (!playBtn) return;

  timelinePlaying = true;
  timelineCurrentIdx = 0;
  playBtn.textContent = '⏸ 暂停';

  const totalDuration = durations.reduce((a, b) => a + b, 0);
  const startTime = Date.now();

  function tick() {
    if (!timelinePlaying) return;
    const elapsed = (Date.now() - startTime) / 1000;
    if (elapsed >= totalDuration) {
      stopTimelinePlayback();
      return;
    }

    let currentIdx = 0;
    for (let i = 0; i < durations.length; i++) {
      if (elapsed >= cumulativeTimes[i]) currentIdx = i;
    }

    if (currentIdx !== timelineCurrentIdx) {
      timelineCurrentIdx = currentIdx;
      showTimelinePreview(panels[currentIdx], currentIdx, cumulativeTimes);
    }

    const track = document.getElementById('timelineTrack');
    if (track) {
      const panelEls = track.querySelectorAll('.timeline-panel');
      let offsetLeft = 0;
      for (let i = 0; i < currentIdx; i++) {
        offsetLeft += (panelEls[i]?.offsetWidth || 48) + 4;
      }
      const currentEl = panelEls[currentIdx];
      if (currentEl) {
        const progress = (elapsed - cumulativeTimes[currentIdx]) / durations[currentIdx];
        offsetLeft += (currentEl.offsetWidth * progress);
      }
      if (playhead) playhead.style.left = `${offsetLeft}px`;
    }

    if (timeDisplay) {
      const total = durations.reduce((a, b) => a + b, 0);
      timeDisplay.textContent = `${formatTimelineTime(elapsed)} / ${formatTimelineTime(total)}`;
    }

    timelineTimer = requestAnimationFrame(tick);
  }

  timelineTimer = requestAnimationFrame(tick);
}

function stopTimelinePlayback() {
  timelinePlaying = false;
  if (timelineTimer) cancelAnimationFrame(timelineTimer);
  const playBtn = document.getElementById('btnTimelinePlay');
  if (playBtn) playBtn.textContent = '▶ 预览播放';
}

function showTimelinePreview(panel, idx, cumulativeTimes) {
  const preview = document.getElementById('timelinePreviewPanel');
  if (!preview || !panel) return;
  preview.classList.remove('hidden');

  const orderEl = document.getElementById('timelinePreviewOrder');
  const cameraEl = document.getElementById('timelinePreviewCamera');
  const descEl = document.getElementById('timelinePreviewDesc');
  const promptEl = document.getElementById('timelinePreviewPrompt');

  if (orderEl) orderEl.textContent = `#${panel.order || idx + 1}`;
  if (cameraEl) cameraEl.textContent = panel.cameraAngle || '';
  if (descEl) descEl.textContent = panel.description || '';
  if (promptEl) promptEl.textContent = panel.prompt?.slice(0, 100) || '';

  const proj = getCurrentProject();
  if (proj) {
    const imgEl = document.getElementById('timelinePreviewImage');
    if (imgEl) {
      let imageUrl = '';
      for (const assetId of panel.assetIds || []) {
        for (const ch of proj.characters) {
          const asset = ch.assets.find(a => a.id === assetId && a.imageUrl);
          if (asset) { imageUrl = asset.imageUrl; break; }
        }
        if (imageUrl) break;
      }
      if (!imageUrl && panel.imageUrl) imageUrl = panel.imageUrl;
      if (imageUrl) {
        imgEl.innerHTML = `<img src="${escapeHtml(imageUrl)}" class="w-full h-full object-cover" alt="分镜预览" />`;
      }
    }
  }

  document.querySelectorAll('.timeline-panel').forEach(el => {
    el.classList.toggle('border-accent', parseInt(el.dataset.panelIdx) === idx);
    el.classList.toggle('border-line/50', parseInt(el.dataset.panelIdx) !== idx);
  });
}

function setupPanelDragSort() {
  document.querySelectorAll('.sortable-panels').forEach(container => {
    const sbId = container.dataset.sbId;
    let dragSrc = null;

    container.addEventListener('dragstart', (e) => {
      const card = e.target.closest('.panel-card');
      if (!card) return;
      dragSrc = card;
      card.style.opacity = '0.4';
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', card.dataset.panelId);
    }, { signal: storyboardAbortCtrl?.signal });

    container.addEventListener('dragend', (e) => {
      const card = e.target.closest('.panel-card');
      if (card) card.style.opacity = '1';
      dragSrc = null;
      container.querySelectorAll('.panel-card').forEach(c => c.style.borderLeft = '');
    }, { signal: storyboardAbortCtrl?.signal });

    container.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      const card = e.target.closest('.panel-card');
      if (card && card !== dragSrc) {
        container.querySelectorAll('.panel-card').forEach(c => c.style.borderLeft = '');
        card.style.borderLeft = '2px solid var(--accent, #0ea5e9)';
      }
    }, { signal: storyboardAbortCtrl?.signal });

    container.addEventListener('drop', (e) => {
      e.preventDefault();
      const target = e.target.closest('.panel-card');
      if (!target || !dragSrc || target === dragSrc) return;

      const srcId = dragSrc.dataset.panelId;
      const targetId = target.dataset.panelId;

      import('../state.js').then(({ getCurrentProject, setStoryboardPanels }) => {
        const proj = getCurrentProject();
        if (!proj) return;
        const sb = proj.storyboards.find(s => s.id === sbId);
        if (!sb) return;

        const srcIdx = sb.panels.findIndex(p => p.id === srcId);
        const targetIdx = sb.panels.findIndex(p => p.id === targetId);
        if (srcIdx === -1 || targetIdx === -1) return;

        const [moved] = sb.panels.splice(srcIdx, 1);
        sb.panels.splice(targetIdx, 0, moved);
        sb.panels.forEach((p, i) => p.order = i + 1);

        import('../data.js').then(({ saveData }) => {
          import('../state.js').then(({ getData }) => {
            saveData(getData());
            import('./renderCommon.js').then(({ renderAll }) => renderAll()).catch(() => {});
          }).catch(() => {});
        }).catch(() => {});
      }).catch(() => {});
    }, { signal: storyboardAbortCtrl?.signal });
  });
}
