import { getState, getCurrentProject, getCurrentCharacter, getCurrentAsset, setCurrentCharacter, setCurrentAsset, openModal, openConfirmModal, deleteCharacter, deleteAsset, getStoryBible, getArcPlan, getEpisodes } from '../state.js';
import { escapeHtml } from '../utils.js';
import { $, renderAll, emptyState } from './renderCommon.js';

export function renderAssetView() {
  renderCharacterList();
  renderMainAssetContent();
  renderPromptPanel();
}

export function renderSeriesSidebar() {
  const proj = getCurrentProject();
  const list = $('#characterList');
  const header = list?.parentElement?.querySelector('.text-xs.font-semibold');
  const newCharBtn = document.getElementById('btnNewChar');
  const charCount = $('#charCount');
  const deleteBtn = document.getElementById('btnDeleteProject');

  if (!proj || !list) return;

  const bible = getStoryBible();
  const arcPlan = getArcPlan();
  const episodes = getEpisodes();
  const arcs = arcPlan?.arcs || [];

  if (header) header.textContent = '📚 叙事导航';
  if (newCharBtn) newCharBtn.style.display = 'none';
  if (charCount) charCount.textContent = `${episodes.length} 集`;
  if (deleteBtn) deleteBtn.style.display = 'none';

  let html = '';

  if (bible) {
    html += `<div class="px-2 py-2 rounded-lg bg-emerald-500/5 border border-emerald-500/20 mb-1">
      <div class="text-[10px] text-emerald-400 font-semibold mb-1">📖 故事圣经 ✓</div>
      <div class="text-[10px] text-gray-500 truncate">${escapeHtml(bible.corePremise?.slice(0, 40) || '')}</div>
    </div>`;
  } else {
    html += `<div class="px-2 py-2 rounded-lg bg-bg-700 border border-line mb-1">
      <div class="text-[10px] text-gray-500">📖 故事圣经 — 未生成</div>
    </div>`;
  }

  if (arcs.length > 0) {
    arcs.forEach((arc, i) => {
      const arcEps = episodes.filter(ep => ep.episodeNumber >= arc.startEp && ep.episodeNumber <= arc.endEp);
      const arcTotal = arc.endEp - arc.startEp + 1;
      const pct = Math.min(100, Math.round(arcEps.length / arcTotal * 100));
      const color = pct >= 100 ? 'text-emerald-400' : pct > 0 ? 'text-accent' : 'text-gray-500';
      html += `<div class="px-2 py-1.5 rounded-lg bg-bg-700/50 border border-line/30 mb-0.5 hover:bg-bg-700 transition cursor-pointer" title="弧${i + 1}: ${escapeHtml(arc.title)}">
        <div class="flex items-center justify-between">
          <span class="text-[10px] font-semibold ${color}">弧${i + 1} ${escapeHtml(arc.title)}</span>
          <span class="text-[9px] text-gray-500">${arcEps.length}/${arcTotal}</span>
        </div>
        <div class="w-full h-0.5 rounded-full bg-bg-600 mt-1 overflow-hidden"><div class="${pct >= 100 ? 'bg-emerald-500' : 'bg-accent'} h-full rounded-full" style="width:${pct}%"></div></div>
      </div>`;
    });
  } else if (bible) {
    html += `<div class="px-2 py-2 rounded-lg bg-bg-700 border border-line mb-1">
      <div class="text-[10px] text-gray-500">🗺️ 弧线规划 — 未规划</div>
    </div>`;
  }

  if (episodes.length > 0) {
    html += `<div class="mt-2 pt-2 border-t border-line/30">
      <div class="text-[10px] text-gray-500 font-semibold mb-1">已生成集数</div>
      <div class="flex flex-wrap gap-0.5">${episodes.map(ep => `<span class="text-[9px] px-1 py-0.5 rounded bg-bg-700 text-gray-400 border border-line/30">${ep.episodeNumber}</span>`).join('')}</div>
    </div>`;
  }

  list.innerHTML = html || '<div class="text-center text-xs text-gray-500 py-6">开始创作后<br>这里显示导航</div>';
}

export function renderCharacterList() {
  const proj = getCurrentProject();
  const state = getState();
  const list = $('#characterList');
  const q = state.filter.trim().toLowerCase();

  if (!proj || proj.characters.length === 0) {
    list.innerHTML = emptyState({ icon: '👤', title: '暂无角色', desc: '创建角色开始你的短剧创作之旅', actions: [{ label: '+ 新建角色', id: 'btnNewCharEmpty' }] });
    $('#charCount').textContent = '0';
    return;
  }

  const chars = proj.characters.filter(c => {
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.role.toLowerCase().includes(q) ||
      c.desc.toLowerCase().includes(q) ||
      c.tags.some(t => t.toLowerCase().includes(q)) ||
      c.assets.some(a => (a.prompt || '').toLowerCase().includes(q) || (a.title || '').toLowerCase().includes(q))
    );
  });

  list.innerHTML = '';
  $('#charCount').textContent = proj.characters.length;

  if (chars.length === 0) {
    list.innerHTML = '<div class="text-center text-xs text-gray-500 py-8">没有匹配的角色</div>';
    return;
  }

  chars.forEach(c => {
    const el = document.createElement('div');
    el.className = `char-item group w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-lg border border-transparent hover:bg-bg-700 transition cursor-pointer ${c.id === state.currentCharId ? 'active' : ''}`;
    el.innerHTML = `
      <div class="w-9 h-9 shrink-0 rounded-full ${c.avatarUrl ? 'overflow-hidden border border-accent/30' : 'bg-gradient-to-br ' + c.avatarColor} flex items-center justify-center text-white font-semibold text-sm">${c.avatarUrl ? `<img src="${c.avatarUrl}" class="w-full h-full object-cover" />` : escapeHtml(c.name.slice(0, 1))}</div>
      <div class="min-w-0 flex-1">
        <div class="text-sm font-medium text-gray-100 truncate">${escapeHtml(c.name)}</div>
        <div class="text-[11px] text-gray-500 truncate">${escapeHtml(c.role)} · ${c.assets.length} 个资产</div>
      </div>
      <div class="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition">
        <button class="char-edit-btn p-1 rounded hover:bg-accent/20 text-gray-500 hover:text-accent transition" data-char-id="${c.id}" title="编辑角色">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button class="char-delete-btn p-1 rounded hover:bg-red-500/20 text-gray-500 hover:text-red-400 transition" data-char-id="${c.id}" title="删除角色">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
    `;
    el.addEventListener('click', (e) => {
      if (e.target.closest('.char-edit-btn') || e.target.closest('.char-delete-btn')) return;
      setCurrentCharacter(c.id);
      renderAll();
    });
    el.querySelector('.char-edit-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openModal('edit-character', c.id);
      renderAll();
    });
    el.querySelector('.char-delete-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openConfirmModal(`确定删除角色「${c.name}」？此操作不可撤销。`, () => {
        deleteCharacter(c.id);
        renderAll();
      });
      renderAll();
    });
    list.appendChild(el);
  });
}

export function renderMainAssetContent() {
  const c = getCurrentCharacter();
  const container = $('#mainContent');

  if (!c) {
    container.innerHTML = `
      <div class="flex flex-col items-center justify-center py-20 text-center">
        <div class="w-20 h-20 rounded-2xl bg-bg-700 flex items-center justify-center mb-4">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="text-gray-500"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
        </div>
        <h2 class="text-lg font-semibold text-gray-300 mb-1">选择一个角色</h2>
        <p class="text-sm text-gray-500">从左侧列表选择角色，或创建新角色开始</p>
        <p class="text-xs text-gray-600 mt-2">💡 点击左上角「?」按钮查看详细使用说明</p>
      </div>
    `;
    return;
  }

  const a = getCurrentAsset();

  container.innerHTML = `
    <div class="flex items-start justify-between gap-4 mb-4">
      <div class="flex items-start gap-3">
        ${c.avatarUrl ? `<div class="w-14 h-14 rounded-xl overflow-hidden border-2 border-accent/30 flex-shrink-0"><img src="${c.avatarUrl}" class="w-full h-full object-cover" /></div>` : `<div class="w-14 h-14 rounded-xl bg-gradient-to-br ${c.avatarColor} flex items-center justify-center text-white font-bold text-xl flex-shrink-0">${escapeHtml(c.name.slice(0, 1))}</div>`}
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-xl sm:text-2xl font-bold">${escapeHtml(c.name)}</h1>
            <span class="badge">${escapeHtml(c.role)}</span>
            ${c.visualLocked ? '<span class="badge bg-green-500/20 text-green-400">🔒 视觉锁定</span>' : ''}
          </div>
          <p class="text-sm text-gray-400 mt-1">${escapeHtml(c.desc)}</p>
          ${c.appearance ? `<p class="text-xs text-accent/70 mt-1 font-mono">${escapeHtml(c.appearance.slice(0, 80))}${c.appearance.length > 80 ? '…' : ''}</p>` : ''}
          <div class="flex flex-wrap gap-1.5 mt-3">${c.tags.map(t => `<span class="badge">#${escapeHtml(t)}</span>`).join('')}</div>
        </div>
      </div>
      <button id="btnNewAsset" class="shrink-0 inline-flex items-center gap-2 px-3 py-2 text-sm rounded-lg bg-accent hover:bg-accent-hover text-white font-medium transition">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        新建资产
      </button>
      <button id="btnExportChar" class="shrink-0 px-3 py-2 text-sm rounded-lg bg-bg-700 hover:bg-bg-600 border border-line text-gray-300 transition" title="导出角色卡（含参考图+外貌描述）">📤 导出</button>
      <label class="shrink-0 px-3 py-2 text-sm rounded-lg bg-bg-700 hover:bg-bg-600 border border-line text-gray-300 transition cursor-pointer" title="导入角色卡">
        📥 导入
        <input type="file" id="btnImportChar" accept=".json" class="hidden" />
      </label>
    </div>

    <div class="mb-4 p-3 rounded-xl bg-bg-800/50 border border-line/30">
      <div class="flex items-center justify-between mb-2">
        <span class="text-xs font-semibold text-gray-400">角色参考图</span>
        <div class="flex items-center gap-2">
          <label class="flex items-center gap-1.5 text-[11px] text-gray-400 cursor-pointer">
            <input type="checkbox" id="charVisualLock" ${c.visualLocked ? 'checked' : ''} class="w-3.5 h-3.5 rounded accent-accent" />
            视觉锁定
          </label>
        </div>
      </div>
      <div class="flex gap-2 flex-wrap">
        ${(c.referenceImages || []).map((img, i) => `
          <div class="relative w-16 h-16 rounded-lg overflow-hidden border border-line/50 group">
            <img src="${img.url}" class="w-full h-full object-cover" />
            <div class="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
              <button class="char-ref-delete text-red-400 text-xs" data-ref-idx="${i}">✕</button>
            </div>
            <div class="absolute bottom-0 left-0 right-0 bg-black/60 text-[9px] text-center text-gray-300 py-0.5">${img.label || `图${i + 1}`}</div>
          </div>
        `).join('')}
        <label class="w-16 h-16 rounded-lg border-2 border-dashed border-line/50 flex flex-col items-center justify-center cursor-pointer hover:border-accent/40 transition">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gray-500"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          <span class="text-[9px] text-gray-500 mt-0.5">上传</span>
          <input type="file" id="charRefImageUpload" accept="image/*" class="hidden" />
        </label>
      </div>
      <div class="mt-2">
        <textarea id="charAppearanceInput" rows="1" class="w-full bg-bg-700 border border-line rounded px-2 py-1 text-[11px] text-gray-300 resize-none focus:outline-none focus:border-accent" placeholder="角色外貌英文Prompt（如：1girl, long black hair, blue eyes, school uniform）">${escapeHtml(c.appearance || '')}</textarea>
      </div>
      <div class="mt-2 flex gap-2">
        <input id="charVoiceIdInput" class="flex-1 bg-bg-700 border border-line rounded px-2 py-1 text-[11px] text-gray-300 focus:outline-none focus:border-accent" placeholder="音色ID（如：zh_female_1）" value="${escapeHtml(c.voiceId || '')}" />
        <select id="charTtsProviderInput" class="bg-bg-700 border border-line rounded px-2 py-1 text-[11px] text-gray-300 focus:outline-none focus:border-accent">
          <option value="">默认</option>
          <option value="elevenlabs" ${c.ttsProvider === 'elevenlabs' ? 'selected' : ''}>ElevenLabs</option>
          <option value="fish_audio" ${c.ttsProvider === 'fish_audio' ? 'selected' : ''}>Fish Audio</option>
          <option value="azure" ${c.ttsProvider === 'azure' ? 'selected' : ''}>Azure</option>
          <option value="xfyun" ${c.ttsProvider === 'xfyun' ? 'selected' : ''}>讯飞</option>
          <option value="cosyvoice" ${c.ttsProvider === 'cosyvoice' ? 'selected' : ''}>CosyVoice</option>
        </select>
      </div>
    </div>

    ${a ? renderAssetPreview(a) : emptyState({ icon: '🖼️', title: '暂无资产', desc: '为角色添加图片、视频等资产，管理提示词和生成参数', actions: [{ label: '+ 新建资产', id: 'btnNewAssetEmpty' }] })}

    <div class="mt-5">
      <div class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">资产列表 · ${c.assets.length} 个</div>
      <div id="thumbList" class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3"></div>
    </div>
  `;

  const thumbs = container.querySelector('#thumbList');
  if (thumbs && c.assets.length > 0) {
    c.assets.forEach(asset => {
      const t = document.createElement('button');
      t.className = `thumb relative aspect-square rounded-lg overflow-hidden border border-line hover:border-accent/60 transition group ${a && asset.id === a.id ? 'active' : ''}`;
      if (asset.imageUrl) {
        t.style.backgroundImage = `url(${asset.imageUrl})`;
        t.style.backgroundSize = 'cover';
        t.style.backgroundPosition = 'center';
      } else {
        t.style.background = `linear-gradient(135deg, ${asset.placeholderColor || '#2a2f3d'}, #11141b)`;
      }
      t.innerHTML = `
        ${!asset.imageUrl ? `<div class="absolute inset-0 flex items-center justify-center">
          ${asset.type === 'video'
            ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="white" opacity="0.7"><polygon points="6 4 20 12 6 20 6 4"/></svg>'
            : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5" opacity="0.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>'}
        </div>` : ''}
        <div class="absolute top-1 right-1 text-[10px] px-1.5 py-0.5 rounded bg-black/60 text-white uppercase tracking-wider">${asset.type}</div>
        ${asset.status === 'pending' ? '<div class="absolute top-1 left-1 text-[9px] px-1 py-0.5 rounded bg-amber-500/80 text-white">待生成</div>' : asset.status === 'generating' ? '<div class="absolute top-1 left-1 text-[9px] px-1 py-0.5 rounded bg-blue-500/80 text-white pulse-dot">生成中</div>' : asset.status === 'failed' ? '<div class="absolute top-1 left-1 text-[9px] px-1 py-0.5 rounded bg-rose-500/80 text-white">失败</div>' : ''}
        <div class="absolute bottom-0 left-0 right-0 px-2 py-1.5 bg-gradient-to-t from-black/80 to-transparent">
          <div class="text-[10px] text-gray-100 truncate">${escapeHtml(asset.title)}</div>
        </div>
        <div class="absolute top-1 left-1 flex gap-0.5 opacity-0 group-hover:opacity-100 transition">
          <button class="asset-edit-btn w-5 h-5 rounded bg-black/60 flex items-center justify-center text-white hover:bg-accent/80" data-asset-id="${asset.id}" title="编辑">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="asset-delete-btn w-5 h-5 rounded bg-black/60 flex items-center justify-center text-white hover:bg-red-500/80" data-asset-id="${asset.id}" title="删除">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      `;
      t.addEventListener('click', (e) => {
        if (e.target.closest('.asset-edit-btn') || e.target.closest('.asset-delete-btn')) return;
        setCurrentAsset(asset.id);
        renderAll();
      });
      t.querySelector('.asset-edit-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openModal('edit-asset', asset.id);
        renderAll();
      });
      t.querySelector('.asset-delete-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openConfirmModal(`确定删除资产「${asset.title}」？`, () => {
          const char = getCurrentCharacter();
          if (char) {
            deleteAsset(char.id, asset.id);
            renderAll();
          }
        });
        renderAll();
      });
      thumbs.appendChild(t);
    });
  }
}

function renderAssetPreview(a) {
  let previewContent = '';
  if (a.imageUrl) {
    if (a.type === 'video') {
      previewContent = `<video src="${a.imageUrl}" controls class="absolute inset-0 w-full h-full object-contain bg-black"></video><div class="absolute top-3 left-3 badge bg-black/50 border-white/10 text-white">视频</div>`;
    } else {
      previewContent = `<img src="${a.imageUrl}" alt="${escapeHtml(a.title)}" class="absolute inset-0 w-full h-full object-contain cursor-zoom-in" id="previewImageZoom" /><div class="absolute top-3 left-3 badge bg-black/50 border-white/10 text-white">图片</div>`;
    }
  } else if (a.type === 'video') {
    previewContent = `
      <div class="absolute inset-0 flex items-center justify-center" style="background:linear-gradient(135deg, ${a.placeholderColor || '#4a3a3a'}, #11141b)">
        <div class="text-center">
          <div class="w-20 h-20 mx-auto rounded-full bg-white/10 backdrop-blur flex items-center justify-center mb-3">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="white"><polygon points="6 4 20 12 6 20 6 4"/></svg>
          </div>
          <div class="text-sm text-gray-200">${escapeHtml(a.title)}</div>
          <div class="text-[11px] text-gray-400 mt-1">视频占位 · 上传或生成后显示</div>
        </div>
      </div>
      <div class="absolute top-3 left-3 badge bg-black/50 border-white/10 text-white">视频</div>
    `;
  } else {
    previewContent = `
      <div class="absolute inset-0" style="background:radial-gradient(circle at 30% 30%, ${a.placeholderColor || '#2a2f3d'}, transparent 60%),radial-gradient(circle at 70% 70%, #11141b, ${a.placeholderColor || '#2a2f3d'} 80%)"></div>
      <div class="relative text-center px-6">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-3 backdrop-blur">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.5" opacity="0.7"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
        </div>
        <div class="text-sm text-gray-200">${escapeHtml(a.title)}</div>
        <div class="text-[11px] text-gray-400 mt-1">图片占位 · ${a.size || '1024x1024'}</div>
        <button id="btnUploadToPreview" class="mt-3 px-4 py-2 rounded-xl bg-accent/20 hover:bg-accent/30 text-accent text-xs transition border border-accent/30 inline-flex items-center gap-1.5">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          上传图片
        </button>
      </div>
      <div class="absolute top-3 left-3 badge bg-black/50 border-white/10 text-white">图片</div>
    `;
  }

  return `
    <div class="glass rounded-2xl p-3 sm:p-4">
      <div id="previewBox" class="relative aspect-video w-full rounded-xl overflow-hidden bg-bg-700 flex items-center justify-center fade-in">
        ${previewContent}
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2 mt-3 px-1">
        <div class="flex items-center gap-2 text-xs text-gray-400">
          <span class="badge">${a.type === 'video' ? '视频' : '图片'}</span>
          <span>${escapeHtml(a.title)}</span>
        </div>
        ${a.imageUrl ? `<div class="flex items-center gap-1.5">
          <button id="btnFullscreen" class="p-1.5 rounded-lg hover:bg-bg-700 text-gray-400 hover:text-accent transition" title="全屏查看">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
          </button>
          <button id="btnDownloadAsset" class="p-1.5 rounded-lg hover:bg-bg-700 text-gray-400 hover:text-emerald-400 transition" title="下载">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          </button>
          <button id="btnReplaceAssetMedia" class="p-1.5 rounded-lg hover:bg-bg-700 text-gray-400 hover:text-amber-400 transition" title="替换文件">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
          </button>
          <input id="replaceAssetFileInput" type="file" accept="image/*,video/*" class="hidden" />
        </div>` : ''}
      </div>
    </div>
  `;
}

export function renderPromptPanel() {
  const a = getCurrentAsset();
  if (!a) {
    $('#promptType').textContent = '—';
    $('#promptText').textContent = '';
    $('#promptTextMobile').textContent = '';
    $('#negPromptText').textContent = '';
    $('#metaModel').textContent = '—';
    $('#metaSize').textContent = '—';
    $('#metaSeed').textContent = '—';
    $('#metaCfg').textContent = '—';
    return;
  }
  $('#promptType').textContent = a.type === 'video' ? '视频提示词' : '图片提示词';
  $('#promptText').textContent = a.prompt || '';
  $('#promptTextMobile').textContent = a.prompt || '';
  $('#negPromptText').textContent = a.neg || '（无）';
  $('#metaModel').textContent = a.model || '—';
  $('#metaSize').textContent = a.size || '—';
  $('#metaSeed').textContent = a.seed || '—';
  $('#metaCfg').textContent = a.cfg || '—';
}
