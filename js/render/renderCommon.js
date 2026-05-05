import { getState, getData, getPlanInfo } from '../state.js';
import { escapeHtml } from '../utils.js';
import { renderAssetView, renderCharacterList, renderSeriesSidebar } from './renderAssets.js';
import { renderScriptView } from './renderScripts.js';
import { renderStoryboardView } from './renderStoryboards.js';
import { renderTemplateView } from './renderTemplates.js';
import { renderSeriesView } from './renderSeries.js';
import { renderWorkflowV3View } from '../v3/renderWorkflowV3.js';
import { renderComposeView } from './renderCompose.js';
import { renderModal } from './renderModal.js';
import { renderComicView } from '../comic/comicEditor.js';

const $ = sel => document.querySelector(sel);
const $$ = sel => document.querySelectorAll(sel);

function modalShell(title, bodyHtml, confirmText = '创建', confirmClass = 'bg-accent hover:bg-accent-hover') {
  return `
    <div class="relative p-6">
      <button id="modalClose" class="absolute top-4 right-4 w-8 h-8 rounded-lg bg-bg-700 hover:bg-bg-600 text-gray-400 hover:text-gray-200 flex items-center justify-center transition" title="关闭">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
      <h3 class="text-lg font-semibold mb-4 pr-8">${escapeHtml(title)}</h3>
      <div class="space-y-3">${bodyHtml}</div>
      <div class="flex justify-end gap-2 mt-5">
        <button id="modalCancel" class="px-4 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 text-sm text-gray-300 transition">取消</button>
        <button id="modalConfirm" class="px-4 py-2 rounded-lg ${confirmClass} text-white text-sm font-medium transition">${escapeHtml(confirmText)}</button>
      </div>
    </div>
  `;
}

function inputField(id, label, opts = {}) {
  const { type = 'text', value = '', placeholder = '', rows, mono, multiple, size, accept, step } = opts;
  const eid = escapeHtml(id);
  const elabel = escapeHtml(label);
  const eplaceholder = escapeHtml(placeholder);
  if (rows) {
    return `<div><label class="text-xs text-gray-400 mb-1 block">${elabel}</label><textarea id="${eid}" rows="${rows}" class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent resize-none${mono ? ' font-mono' : ''}" placeholder="${eplaceholder}">${escapeHtml(value)}</textarea></div>`;
  }
  if (multiple) {
    return `<div><label class="text-xs text-gray-400 mb-1 block">${elabel}</label><select id="${eid}" multiple class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" size="${size || 4}">${value}</select></div>`;
  }
  if (type === 'select') {
    return `<div><label class="text-xs text-gray-400 mb-1 block">${elabel}</label><select id="${eid}" class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">${value}</select></div>`;
  }
  if (type === 'file') {
    return `<div><label class="text-xs text-gray-400 mb-1 block">${elabel}</label><input id="${eid}" type="file" accept="${accept || 'image/*,video/*'}" class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200" /></div>`;
  }
  return `<div><label class="text-xs text-gray-400 mb-1 block">${elabel}</label><input id="${eid}" type="${type}" value="${escapeHtml(value)}" class="w-full bg-bg-700 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" placeholder="${eplaceholder}"${step ? ` step="${step}"` : ''} /></div>`;
}

function gridRow(fields) {
  return `<div class="grid grid-cols-2 gap-3">${fields.join('')}</div>`;
}

import { renderAuditPanel } from './renderAudit.js';

function renderWelcomePage() {
  const container = $('#mainContent');
  if (!container) return;

  const sidebar = $('#sidebar');
  const promptPanel = $('#promptPanel');
  const promptMobile = $('#btnPromptMobile');
  if (sidebar) sidebar.style.display = 'none';
  if (promptPanel) promptPanel.style.display = 'none';
  if (promptMobile) promptMobile.style.display = 'none';

  container.innerHTML = `
    <div class="max-w-4xl mx-auto py-8">
      <div class="text-center mb-12">
        <div class="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-accent via-electric to-rose mb-6 shadow-2xl shadow-accent/30">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="white"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3 0 .82-.33 1.56-.87 2.1L12 12l-2.13-1.9C9.33 9.56 9 8.82 9 8c0-1.66 1.34-3 3-3zm0 14c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z"/></svg>
        </div>
        <h1 class="text-4xl font-extrabold tracking-tight gradient-text mb-3">开始你的创作之旅</h1>
        <p class="text-lg text-gray-400 max-w-xl mx-auto leading-relaxed">从灵感到成片，AI 驱动的短剧漫剧全流程自动化创作平台</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-5 mb-12">
        <button class="welcome-card group p-6 rounded-2xl bg-bg-800/60 border border-line/40 hover:border-accent/40 transition-all text-left" data-action="quick-start">
          <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-accent/20 to-accent/5 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" stroke-width="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
          </div>
          <h3 class="text-base font-bold text-gray-100 mb-1.5">⚡ 快速开始</h3>
          <p class="text-sm text-gray-500 leading-relaxed">输入一句话描述，AI 自动生成角色、剧本和分镜</p>
        </button>

        <button class="welcome-card group p-6 rounded-2xl bg-bg-800/60 border border-line/40 hover:border-electric/40 transition-all text-left" data-action="template-start">
          <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-electric/20 to-electric/5 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#06b6d4" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          </div>
          <h3 class="text-base font-bold text-gray-100 mb-1.5">📋 从模板创建</h3>
          <p class="text-sm text-gray-500 leading-relaxed">选择预设模板，快速启动都市甜宠、悬疑推理等类型项目</p>
        </button>

        <button class="welcome-card group p-6 rounded-2xl bg-bg-800/60 border border-line/40 hover:border-rose/40 transition-all text-left" data-action="blank-start">
          <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-rose/20 to-rose/5 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
          </div>
          <h3 class="text-base font-bold text-gray-100 mb-1.5">✨ 空白项目</h3>
          <p class="text-sm text-gray-500 leading-relaxed">从零开始，完全自定义你的短剧/漫剧项目</p>
        </button>
      </div>

      <div id="quickStartPanel" class="hidden mb-10">
        <div class="p-6 rounded-2xl bg-bg-800/60 border border-accent/20 backdrop-blur-sm">
          <div class="flex items-center gap-3 mb-4">
            <div class="w-8 h-8 rounded-lg bg-accent/20 flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" stroke-width="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            </div>
            <h3 class="text-lg font-bold gradient-text">描述你的创意</h3>
          </div>
          <p class="text-sm text-gray-400 mb-4">用一句话描述你想创作的短剧/漫剧，AI 将自动生成角色、剧本和分镜</p>
          <textarea id="quickStartPrompt" rows="3" class="w-full bg-bg-700/60 border border-line/40 rounded-xl px-4 py-3 text-sm text-gray-200 resize-none focus:outline-none focus:border-accent/50 focus:ring-2 focus:ring-accent/15 leading-relaxed mb-4" placeholder="例如：都市甜宠短剧，霸道总裁和职场新人在公司电梯相遇，5集，每集1分钟，轻松搞笑风格"></textarea>
          <div class="flex items-center gap-3">
            <button id="btnQuickGenerate" class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
              AI 一键生成
            </button>
            <span class="text-xs text-gray-500">AI 将自动创建项目、生成角色和剧本</span>
          </div>
        </div>
      </div>

      <div id="templatePanel" class="hidden mb-10">
        <div class="p-6 rounded-2xl bg-bg-800/60 border border-electric/20 backdrop-blur-sm">
          <div class="flex items-center gap-3 mb-4">
            <div class="w-8 h-8 rounded-lg bg-electric/20 flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#06b6d4" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
            </div>
            <h3 class="text-lg font-bold" style="background:linear-gradient(135deg,#06b6d4,#8b5cf6);-webkit-background-clip:text;-webkit-text-fill-color:transparent">选择模板</h3>
          </div>
          <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
            ${[
              { icon: '💕', name: '都市甜宠', desc: '霸道总裁×职场新人', genre: '都市甜宠', style: '现代', episodes: 5 },
              { icon: '🔍', name: '悬疑推理', desc: '连环案件层层反转', genre: '悬疑推理', style: '暗黑', episodes: 8 },
              { icon: '⚔️', name: '古风仙侠', desc: '修仙问道江湖情', genre: '古风仙侠', style: '古风', episodes: 10 },
              { icon: '🏫', name: '校园青春', desc: '热血校园成长记', genre: '校园青春', style: '清新', episodes: 6 },
              { icon: '👻', name: '恐怖惊悚', desc: '午夜怪谈细思极恐', genre: '恐怖惊悚', style: '暗黑', episodes: 5 },
              { icon: '😂', name: '搞笑日常', desc: '沙雕日常笑到停不下来', genre: '搞笑日常', style: 'Q版', episodes: 8 },
            ].map(t => `
              <button class="template-card p-4 rounded-xl bg-bg-700/40 border border-line/30 hover:border-electric/40 text-left transition group" data-genre="${escapeHtml(t.genre)}" data-style="${escapeHtml(t.style)}" data-episodes="${t.episodes}">
                <div class="text-2xl mb-2">${t.icon}</div>
                <div class="text-sm font-bold text-gray-200 group-hover:text-electric transition">${escapeHtml(t.name)}</div>
                <div class="text-xs text-gray-500 mt-0.5">${escapeHtml(t.desc)}</div>
                <div class="text-[11px] text-gray-600 mt-1.5">${t.episodes}集 · ${escapeHtml(t.style)}风</div>
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="mt-8 p-5 rounded-2xl bg-bg-800/40 border border-line/20">
        <div class="text-xs font-bold text-purple-300/50 uppercase tracking-widest mb-4">创作流程</div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          ${[
            { step: '1', icon: '📝', title: '创建项目', desc: '描述创意或选择模板' },
            { step: '2', icon: '🎨', title: '角色设计', desc: 'AI 生成角色与外貌' },
            { step: '3', icon: '🎬', title: '分镜制作', desc: '剧本→分镜→画面' },
            { step: '4', icon: '🎥', title: '视频合成', desc: '配音+转场+导出' },
          ].map(s => `
            <div class="flex items-start gap-3">
              <div class="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center text-xs font-bold text-accent flex-shrink-0">${s.step}</div>
              <div>
                <div class="text-sm font-semibold text-gray-200">${s.icon} ${s.title}</div>
                <div class="text-xs text-gray-500 mt-0.5">${s.desc}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  setupWelcomeEvents();
}

function setupWelcomeEvents() {
  document.querySelectorAll('.welcome-card').forEach(card => {
    card.addEventListener('click', () => {
      const action = card.dataset.action;
      const quickPanel = document.getElementById('quickStartPanel');
      const templatePanel = document.getElementById('templatePanel');

      if (action === 'quick-start') {
        if (quickPanel) quickPanel.classList.toggle('hidden');
        if (templatePanel) templatePanel.classList.add('hidden');
        const textarea = document.getElementById('quickStartPrompt');
        if (textarea && !quickPanel.classList.contains('hidden')) textarea.focus();
      } else if (action === 'template-start') {
        if (templatePanel) templatePanel.classList.toggle('hidden');
        if (quickPanel) quickPanel.classList.add('hidden');
      } else if (action === 'blank-start') {
        import('../state.js').then(({ addProject }) => {
          addProject('我的短剧项目');
      import('../data.js').then(({ saveData, getData }) => {
        saveData(getData());
        renderAll();
      }).catch(() => {});
        });
      }
    });
  });

  const btnQuickGen = document.getElementById('btnQuickGenerate');
  if (btnQuickGen) {
    btnQuickGen.addEventListener('click', () => {
      const prompt = document.getElementById('quickStartPrompt')?.value?.trim();
      if (!prompt) return;
      import('../state.js').then(({ addProject }) => {
      addProject(prompt.slice(0, 20) + '...');
      import('../data.js').then(({ saveData, getData }) => {
        saveData(getData());
        renderAll();
      }).catch(() => {});
    }).catch(() => {});
    });
  }

  document.querySelectorAll('.template-card').forEach(card => {
    card.addEventListener('click', () => {
      const genre = card.dataset.genre;
      const style = card.dataset.style;
      const episodes = parseInt(card.dataset.episodes) || 5;
      import('../state.js').then(({ addProject }) => {
      addProject(`${genre}短剧`);
      import('../data.js').then(({ saveData, getData }) => {
        saveData(getData());
        renderAll();
      }).catch(() => {});
    }).catch(() => {});
    });
  });
}

export function renderAll() {
  renderProjectSelector();
  const data = getData();
  const state = getState();

  if (!data.projects || data.projects.length === 0) {
    renderWelcomePage();
    return;
  }

  if (!state.currentProjectId) {
    renderWelcomePage();
    return;
  }

  const view = state.currentView;
  renderStepProgress(view);

  const sidebar = $('#sidebar');
  if (sidebar) sidebar.style.display = '';

  if (view === 'series') {
    renderSeriesSidebar();
  } else {
    renderCharacterList();
    const list = $('#characterList');
    const header = list?.parentElement?.querySelector('.text-xs.font-semibold');
    const newCharBtn = document.getElementById('btnNewChar');
    const deleteBtn = document.getElementById('btnDeleteProject');
    if (header) header.textContent = '角色列表';
    if (newCharBtn) newCharBtn.style.display = '';
    if (deleteBtn) deleteBtn.style.display = '';
  }
  const promptPanel = $('#promptPanel');
  const promptMobile = $('#btnPromptMobile');

  const container = $('#mainContent');
  if (!container) return;

  const stepInfo = getStepInfo(view);
  const stepHeader = stepInfo ? `
    <div class="mb-6 flex items-center justify-between">
      <div>
        <div class="flex items-center gap-2 mb-1">
          <span class="text-xs font-bold text-accent uppercase tracking-widest">步骤 ${stepInfo.num}/3</span>
          <span class="text-xs text-gray-600">·</span>
          <span class="text-xs text-gray-500">${stepInfo.hint}</span>
        </div>
        <h2 class="text-xl font-bold text-gray-100">${stepInfo.icon} ${stepInfo.title}</h2>
      </div>
      <div class="flex items-center gap-2">
        ${stepInfo.num > 1 ? `<button id="btnPrevStep" class="px-4 py-2 text-sm rounded-xl bg-bg-700/60 hover:bg-bg-600 text-gray-300 font-medium transition border border-line/50">← 上一步</button>` : ''}
        ${stepInfo.num < 3 ? `<button id="btnNextStep" class="px-4 py-2 text-sm rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:from-accent-hover hover:to-purple-700 text-white font-semibold transition shadow-lg shadow-accent/20">下一步 →</button>` : `<button id="btnNextStep" class="px-4 py-2 text-sm rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white font-semibold transition shadow-lg shadow-emerald-500/20">🎥 导出成片</button>`}
      </div>
    </div>
  ` : '';

  if (container && stepHeader) {
    const existingHeader = container.querySelector('.step-header-mount');
    if (existingHeader) existingHeader.remove();
    const headerDiv = document.createElement('div');
    headerDiv.className = 'step-header-mount';
    headerDiv.innerHTML = stepHeader;
    container.insertBefore(headerDiv, container.firstChild);
  }

  if (view === 'assets') {
    renderAssetView();
    if (promptPanel) promptPanel.style.display = '';
    if (promptMobile) promptMobile.style.display = '';
  } else {
    if (promptPanel) promptPanel.style.display = 'none';
    if (promptMobile) promptMobile.style.display = 'none';
    if (view === 'scripts') renderScriptView();
    else if (view === 'storyboards') renderStoryboardView();
    else if (view === 'comic') renderComicView();
    else if (view === 'templates') renderTemplateView();
    else if (view === 'series') renderSeriesView();
    else if (view === 'workflow') renderWorkflowV3View();
    else if (view === 'compose') renderComposeView();
  }

  setupStepNavigation(view);
  renderModal();
  renderAuditPanel();
}

const STEP_MAP = {
  assets: { num: 1, icon: '🎨', title: '角色素材', hint: '设计角色外貌、上传参考图、管理提示词', next: 'workflow' },
  workflow: { num: 2, icon: '⚡', title: 'AI 剧本工坊', hint: 'V3.0专业编剧流程：概念→破题→大纲→角色→场景→自审→终本', next: 'compose', prev: 'assets' },
  compose: { num: 3, icon: '🎥', title: '导出成片', hint: '配音、转场、合成视频、导出', prev: 'workflow' },
  scripts: { num: 2, icon: '📝', title: '写剧本', hint: '编写或AI生成对话剧本（AI创作子步骤）', next: 'storyboards', prev: 'assets' },
  storyboards: { num: 2, icon: '🎬', title: '拆分镜', hint: '把剧本拆成逐镜头画面（AI创作子步骤）', next: 'comic', prev: 'scripts' },
  comic: { num: 2, icon: '🖼', title: '排漫剧', hint: '漫画式排版，添加字幕旁白（AI创作子步骤）', next: 'compose', prev: 'storyboards' },
  templates: { num: 0, icon: '📋', title: '提示词模板', hint: '提示词模板库' },
  series: { num: 0, icon: '📚', title: '长篇管理', hint: '多集长篇项目管理' },
};

function getStepInfo(view) {
  return STEP_MAP[view] || null;
}

function renderStepProgress(currentView) {
  const info = STEP_MAP[currentView];
  if (!info || info.num === 0) return;

  document.querySelectorAll('.step-btn').forEach(btn => {
    const step = parseInt(btn.dataset.step);
    const numEl = btn.querySelector('.step-num');
    btn.classList.remove('active', 'completed');
    if (numEl) {
      numEl.textContent = step;
    }
    if (step === info.num) {
      btn.classList.add('active');
    } else if (step < info.num) {
      btn.classList.add('completed');
      if (numEl) numEl.textContent = '✓';
    }
  });

  document.querySelectorAll('.step-line').forEach((line, idx) => {
    line.classList.remove('completed', 'active');
    if (idx + 1 < info.num) {
      line.classList.add('completed');
    } else if (idx + 1 === info.num) {
      line.classList.add('active');
    }
  });
}

function setupStepNavigation(currentView) {
  const info = STEP_MAP[currentView];
  if (!info) return;

  const prevBtn = document.getElementById('btnPrevStep');
  const nextBtn = document.getElementById('btnNextStep');

  if (prevBtn && info.prev) {
    prevBtn.onclick = () => {
      import('../state.js').then(({ setView }) => {
        setView(info.prev);
        renderAll();
      }).catch(() => {});
    };
  }

  if (nextBtn) {
    nextBtn.onclick = () => {
      if (info.num === 3) {
        import('../compose.js').then(({ composeVideo }) => {
          import('../state.js').then(({ getCurrentProject }) => {
            const proj = getCurrentProject();
            if (proj) composeVideo(proj.id);
          }).catch(() => {});
        }).catch(() => {});
        return;
      }
      if (info.next) {
        import('../state.js').then(({ setView }) => {
          setView(info.next);
          renderAll();
        }).catch(() => {});
      }
    };
  }

  document.querySelectorAll('.step-btn').forEach(btn => {
    btn.onclick = () => {
      const step = parseInt(btn.dataset.step);
      const viewMap = { 1: 'assets', 2: 'workflow', 3: 'compose' };
      const targetView = viewMap[step];
      if (targetView) {
        import('../state.js').then(({ setView }) => {
          setView(targetView);
          renderAll();
        }).catch(() => {});
      }
    };
  });
}

export function renderUsageBar() {
  const el = $('#usageBar');
  if (!el) return;
  const { plan, limits, usage } = getPlanInfo();
  const isPro = plan !== 'free';
  const items = [
    { label: '圣经', used: usage.bibleCount, limit: limits.biblePerMonth },
    { label: '弧线', used: usage.arcCount, limit: limits.arcPerMonth },
    { label: '集数', used: usage.episodeCount, limit: limits.episodesPerMonth },
  ];
  el.innerHTML = `
    <div class="flex items-center justify-between mb-1.5">
      <span class="text-[11px] ${isPro ? 'text-accent' : 'text-gray-500'}">${isPro ? '⭐ 专业版' : '🆓 免费版'}</span>
      ${!isPro ? '<button id="btnUpgradePlan" class="text-[11px] text-accent hover:underline">升级</button>' : ''}
    </div>
    ${items.map(it => {
      const pct = it.limit === -1 ? 0 : Math.min(100, Math.round(it.used / it.limit * 100));
      const color = pct >= 90 ? 'bg-rose-500' : pct >= 60 ? 'bg-amber-500' : 'bg-accent/60';
      return `<div class="flex items-center gap-1.5 mb-1">
        <span class="text-[11px] text-gray-500 w-6">${it.label}</span>
        <div class="flex-1 h-1 rounded-full bg-bg-700 overflow-hidden"><div class="${color} h-full rounded-full transition-all" style="width:${it.limit === -1 ? 0 : pct}%"></div></div>
        <span class="text-[11px] text-gray-500">${it.limit === -1 ? '∞' : it.used + '/' + it.limit}</span>
      </div>`;
    }).join('')}
  `;
}

export function renderProjectSelector() {
  const data = getData();
  const state = getState();
  const sel = $('#projectSelect');
  if (!sel) return;
  sel.innerHTML = data.projects.map(p => {
    const info = [p.genre, p.style, p.duration].filter(Boolean).join(' · ');
    const label = info ? `${p.name}（${info}）` : p.name;
    return `<option value="${escapeHtml(p.id)}" ${p.id === state.currentProjectId ? 'selected' : ''}>${escapeHtml(label)}</option>`;
  }).join('');
}

export function renderNavTabs() {
  const state = getState();
  $$('.nav-tab').forEach(tab => {
    const v = tab.dataset.view;
    const isActive = v === state.currentView;
    if (isActive) {
      tab.classList.add('active');
      tab.classList.remove('text-gray-400', 'hover:text-gray-200');
    } else {
      tab.classList.remove('active');
      tab.classList.add('text-gray-400', 'hover:text-gray-200');
    }
    tab.setAttribute('aria-selected', String(isActive));
    tab.setAttribute('tabindex', isActive ? '0' : '-1');
  });
}

function emptyState({ icon, title, desc, actions = [] }) {
  const actionsHtml = actions.length
    ? `<div class="flex items-center justify-center gap-3 mt-4">${actions.map(a =>
        `<button class="${a.class || 'px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition'}" ${a.id ? `id="${escapeHtml(a.id)}"` : ''} ${a.dataAction ? `data-action="${escapeHtml(a.dataAction)}"` : ''}>${escapeHtml(a.label)}</button>`
      ).join('')}</div>`
    : '';
  return `<div class="empty-state glass rounded-2xl">
    <div class="empty-state-icon">${icon}</div>
    <div class="empty-state-title">${escapeHtml(title)}</div>
    <div class="empty-state-desc">${escapeHtml(desc)}</div>
    ${actionsHtml}
  </div>`;
}

export { $, $$, modalShell, inputField, gridRow, emptyState };
export { renderSkeleton, renderLoadingOverlay, renderInlineLoading, renderProgressSteps, showLoading, hideLoading } from './skeleton.js';
