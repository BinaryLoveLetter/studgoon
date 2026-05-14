import { getCurrentProject, getStoryBible, getArcPlan, getEpisodes, getProjectConfig } from '../state.js';
import { escapeHtml } from '../utils.js';
import { $ } from './renderUtils.js';

export function renderSeriesView() {
  const proj = getCurrentProject();
  const container = $('#mainContent');
  if (!container) return;
  if (!proj) { container.innerHTML = '<div class="text-center text-gray-500 py-12">请先选择项目</div>'; return; }

  const bible = getStoryBible();
  const arcPlan = getArcPlan();
  const episodes = getEpisodes();
  const cfg = getProjectConfig() || {};

  let html = `
    <div class="max-w-5xl mx-auto">
      <div class="flex items-center justify-between mb-4">
        <div>
          <h2 class="text-xl font-bold flex items-center gap-2">📚 长篇叙事引擎</h2>
          <p class="text-sm text-gray-400 mt-1">故事圣经 → 弧线规划 → 逐集生成，100集不崩</p>
        </div>
        <div class="flex items-center gap-2">
          <button id="btnOneClickCreate" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-accent to-red-900 hover:opacity-90 text-white text-sm font-medium transition flex items-center gap-2 shadow-lg shadow-accent/20 ${!cfg.concept ? 'opacity-50 cursor-not-allowed' : ''}" ${!cfg.concept ? 'disabled title="请先填写故事概念"' : ''}>
            🚀 一键创作
          </button>
        </div>
      </div>

      ${renderGlobalProgress(bible, arcPlan, episodes, cfg)}

      <!-- Step 0: Project Settings -->
      <div class="blood-card p-5 mb-4">
        <div class="flex items-center gap-2 mb-3">
          <span class="text-lg">⚙️</span>
          <h3 class="text-base font-bold">项目设定</h3>
          <span class="text-xs text-gray-500">— 填好概念，其余AI来推荐</span>
        </div>
        <div class="space-y-3">
          <div>
            <label class="text-[11px] text-gray-500 mb-1 block">故事概念 <span class="text-rose-400">*</span></label>
            <textarea id="seriesConcept" rows="3" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent resize-none" placeholder="描述你想创作的短剧故事，越详细越好…&#10;例：一个失忆的刑警在追查连环杀人案时，发现所有线索都指向自己，而真正的凶手似乎来自25年前的一桩悬案…">${escapeHtml(cfg.concept || '')}</textarea>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">题材</label>
              <select id="seriesGenre" class="w-full bg-bg-900 border border-line rounded-lg px-2 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-accent">
                ${['悬疑','都市','古装','玄幻','甜宠','虐恋','复仇','穿越','重生','职场','校园','家庭','科幻','恐怖','喜剧'].map(g => `<option value="${g}" ${cfg.genre === g ? 'selected' : ''}>${g}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">总集数</label>
              <input id="seriesTotalEps" type="number" min="10" max="500" value="${cfg.totalEpisodes || 100}" class="w-full bg-bg-900 border border-line rounded-lg px-2 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">每集时长</label>
              <select id="seriesEpDuration" class="w-full bg-bg-900 border border-line rounded-lg px-2 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-accent">
                <option value="15s" ${cfg.episodeDuration === '15s' ? 'selected' : ''}>15秒</option>
                <option value="30s" ${cfg.episodeDuration === '30s' ? 'selected' : ''}>30秒</option>
                <option value="60s" ${cfg.episodeDuration === '60s' || !cfg.episodeDuration ? 'selected' : ''}>1分钟</option>
                <option value="3min" ${cfg.episodeDuration === '3min' ? 'selected' : ''}>3分钟</option>
              </select>
            </div>
          </div>
          ${bible ? `
          <div class="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-line/30">
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">🤖 AI推荐角色数 <span class="text-accent">${bible.recommendedCharCount || bible.characters?.length || '?'}</span></label>
              <input id="seriesCharCount" type="number" min="2" max="20" value="${cfg.characterCount || bible.characters?.length || 3}" class="w-full bg-bg-900 border border-line rounded-lg px-2 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">🤖 AI推荐风格 <span class="text-accent">${bible.recommendedStyle || '?'}</span></label>
              <select id="seriesStyle" class="w-full bg-bg-900 border border-line rounded-lg px-2 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-accent">
                ${['暗黑电影感','赛博朋克','清新明亮','古风水墨','日系动漫','韩式唯美','美式硬核','港风复古'].map(st => `<option value="${st}" ${(cfg.style || bible.recommendedStyle) === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="text-[11px] text-gray-500 mb-1 block">🤖 AI推荐基调 <span class="text-accent">${bible.recommendedMood || '?'}</span></label>
              <select id="seriesMood" class="w-full bg-bg-900 border border-line rounded-lg px-2 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-accent">
                ${['紧张压抑','热血激昂','温馨治愈','黑暗沉重','轻松搞笑','悬疑烧脑','浪漫甜蜜','悲情催泪'].map(m => `<option value="${m}" ${(cfg.mood || bible.recommendedMood) === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
            </div>
            <div class="flex items-end">
              <button id="btnSaveSeriesConfig" class="px-4 py-1.5 rounded-xl bg-accent/20 hover:bg-accent/30 text-accent text-xs font-medium transition border border-accent/30 w-full">💾 保存并重新生成</button>
            </div>
          </div>
          ` : ''}
        </div>
      </div>

      <!-- Step 1: Story Bible -->
      <div class="blood-card p-5 mb-4">
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center gap-2">
            <span class="text-lg">📖</span>
            <h3 class="text-base font-bold">故事圣经</h3>
            <span class="text-xs text-gray-500">— 100集不崩的根基</span>
          </div>
          ${bible ? `<span class="badge badge-blood">✓ 已生成</span>` : ''}
        </div>
        ${bible ? renderBibleContent(bible) : `
          <div class="text-center py-6">
            <p class="text-sm text-gray-400 mb-3">故事圣经是全剧的最高指导文件，定义核心设定、角色圣经、世界规则、伏笔规划</p>
            <p class="text-xs text-gray-500 mb-4">确保100集剧情不崩、角色不OOC、逻辑不矛盾</p>
            <button id="btnGenBible" class="px-6 py-3 rounded-xl bg-gradient-to-r from-accent to-red-900 hover:opacity-90 text-white font-medium transition">
              📖 生成故事圣经
            </button>
          </div>
        `}
      </div>

      <!-- Step 2: Arc Plan -->
      <div class="blood-card p-5 mb-4 ${!bible ? 'opacity-50 pointer-events-none' : ''}">
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center gap-2">
            <span class="text-lg">🗺️</span>
            <h3 class="text-base font-bold">剧情弧线规划</h3>
            <span class="text-xs text-gray-500">— 分段把控节奏</span>
          </div>
          ${arcPlan ? `<span class="badge badge-blood">✓ 已规划</span>` : ''}
        </div>
        ${arcPlan ? renderArcPlanContent(arcPlan) : `
          <div class="text-center py-6">
            <p class="text-sm text-gray-400 mb-3">将全剧分为4-6个大弧，每个弧有明确的冲突、情感曲线和钩子</p>
            <button id="btnGenArcPlan" class="px-6 py-3 rounded-xl bg-gradient-to-r from-accent to-red-900 hover:opacity-90 text-white font-medium transition">
              🗺️ 规划剧情弧线
            </button>
          </div>
        `}
      </div>

      <!-- Step 3: Episode Generation -->
      <div class="blood-card p-5 mb-4 ${!arcPlan ? 'opacity-50 pointer-events-none' : ''}">
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center gap-2">
            <span class="text-lg">🎬</span>
            <h3 class="text-base font-bold">逐集生成</h3>
            <span class="text-xs text-gray-500">— 每集携带圣经+前情，确保连贯</span>
          </div>
          <div class="flex items-center gap-2">
            ${episodes.length > 0 ? `<span class="text-xs text-emerald-400">已生成 ${episodes.length} 集</span>` : ''}
          </div>
        </div>
        <div class="flex items-center gap-3 mb-4">
          <div class="flex-1">
            <label class="text-[11px] text-gray-500 mb-1 block">批量生成</label>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs text-gray-400">从第</span>
              <input id="batchStartEp" type="number" min="1" value="${episodes.length + 1}" class="w-16 bg-bg-900 border border-line rounded-lg px-2 py-1 text-sm text-gray-200 focus:outline-none focus:border-accent" />
              <span class="text-xs text-gray-400">集起，生成</span>
              <input id="batchCount" type="number" min="1" max="20" value="5" class="w-16 bg-bg-900 border border-line rounded-lg px-2 py-1 text-sm text-gray-200 focus:outline-none focus:border-accent" />
              <span class="text-xs text-gray-400">集</span>
            </div>
          </div>
          <button id="btnBatchGenEps" class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-accent to-red-900 hover:opacity-90 text-white text-sm font-medium transition mt-4">
            ⚡ 批量生成
          </button>
          <button id="btnGenSingleEp" class="px-4 py-2.5 rounded-xl bg-bg-700 hover:bg-bg-600 text-gray-300 text-sm font-medium transition border border-line mt-4">
            🎬 生成下一集
          </button>
        </div>
        ${episodes.length > 0 ? renderEpisodesList(episodes, arcPlan) : `
          <div class="text-center py-4">
            <p class="text-sm text-gray-400">每集生成时自动携带故事圣经 + 前5集摘要 + 角色状态，确保连贯性</p>
          </div>
        `}
      </div>
    </div>
  `;

  container.innerHTML = html;
}

function renderBibleContent(bible) {
  return `
    <div class="space-y-4" id="bibleEditor">
      <div class="p-3 rounded-xl bg-bg-900/80 border border-line/50">
        <div class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1">核心设定</div>
        <textarea class="bible-edit w-full bg-transparent text-sm text-gray-200 focus:outline-none resize-none border-0 p-0" rows="3" data-path="corePremise">${escapeHtml(bible.corePremise || '')}</textarea>
      </div>
      <div class="p-3 rounded-xl bg-bg-900/80 border border-line/50">
        <div class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1">🛡️ 世界规则（铁律）</div>
        ${(bible.rules || []).map((r, i) => `
          <div class="flex items-start gap-1 mb-1">
            <span class="text-xs text-gray-500 mt-1">${i + 1}.</span>
            <textarea class="bible-edit flex-1 bg-transparent text-sm text-gray-300 focus:outline-none resize-none border-0 p-0" rows="1" data-path="rules.${i}">${escapeHtml(r)}</textarea>
            <button class="bible-del-item text-gray-600 hover:text-rose-400 text-xs p-0.5" data-path="rules.${i}" title="删除">✕</button>
          </div>
        `).join('')}
        <button class="bible-add-item text-[11px] text-accent hover:underline mt-1" data-path="rules">+ 添加规则</button>
      </div>
      <div class="p-3 rounded-xl bg-bg-900/80 border border-line/50">
        <div class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1">👤 角色圣经</div>
        <div class="space-y-2">${(bible.characters || []).map((c, i) => `
          <div class="p-2 rounded-lg bg-bg-800/80 border border-line/30">
            <div class="flex items-center justify-between">
              <input class="bible-edit bg-transparent font-semibold text-sm text-accent focus:outline-none border-0 p-0" data-path="characters.${i}.name" value="${escapeHtml(c.name)}" />
              <button class="bible-del-item text-gray-600 hover:text-rose-400 text-xs p-0.5" data-path="characters.${i}" title="删除角色">✕</button>
            </div>
            <div class="text-xs text-gray-400 mt-1">核心特质：<input class="bible-edit bg-transparent text-gray-300 focus:outline-none border-0 p-0 text-xs w-3/4" data-path="characters.${i}.coreTrait" value="${escapeHtml(c.coreTrait)}" /></div>
            <div class="text-xs text-gray-400">说话方式：<input class="bible-edit bg-transparent text-gray-300 focus:outline-none border-0 p-0 text-xs w-3/4" data-path="characters.${i}.speechPattern" value="${escapeHtml(c.speechPattern)}" /></div>
            <div class="text-xs text-gray-400">成长弧线：<input class="bible-edit bg-transparent text-gray-300 focus:outline-none border-0 p-0 text-xs w-3/4" data-path="characters.${i}.growthArc" value="${escapeHtml(c.growthArc)}" /></div>
            <div class="text-xs text-gray-400">禁止行为：<input class="bible-edit bg-transparent text-rose-400/70 focus:outline-none border-0 p-0 text-xs w-3/4" data-path="characters.${i}.forbiddenBehaviorStr" value="${escapeHtml((c.forbiddenBehavior || []).join('、'))}" placeholder="用顿号分隔" /></div>
          </div>
        `).join('')}</div>
        <button class="bible-add-item text-[11px] text-accent hover:underline mt-1" data-path="characters">+ 添加角色</button>
      </div>
      <div class="p-3 rounded-xl bg-bg-900/80 border border-line/50">
        <div class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1">🔗 关系图谱</div>
        ${(bible.relationships || []).map((r, i) => `
          <div class="flex items-center gap-1 mb-1 text-xs">
            <input class="bible-edit bg-transparent text-gray-200 focus:outline-none border-0 p-0 w-16" data-path="relationships.${i}.from" value="${escapeHtml(r.from)}" />
            <span class="text-gray-500">→</span>
            <input class="bible-edit bg-transparent text-gray-200 focus:outline-none border-0 p-0 w-16" data-path="relationships.${i}.to" value="${escapeHtml(r.to)}" />
            <span class="text-gray-500">：</span>
            <input class="bible-edit bg-transparent text-gray-300 focus:outline-none border-0 p-0 flex-1" data-path="relationships.${i}.initial" value="${escapeHtml(r.initial)}" />
            <button class="bible-del-item text-gray-600 hover:text-rose-400 text-xs p-0.5" data-path="relationships.${i}" title="删除">✕</button>
          </div>
        `).join('')}
        <button class="bible-add-item text-[11px] text-accent hover:underline mt-1" data-path="relationships">+ 添加关系</button>
      </div>
      <div class="p-3 rounded-xl bg-bg-900/80 border border-line/50">
        <div class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1">🎯 主题线索</div>
        <textarea class="bible-edit w-full bg-transparent text-sm text-gray-200 focus:outline-none resize-none border-0 p-0" rows="2" data-path="themesStr" placeholder="每行一个主题">${escapeHtml((bible.themes || []).join('\n'))}</textarea>
      </div>
      <div class="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20">
        <div class="text-[11px] text-amber-400/60 uppercase tracking-wider mb-1">⚡ 伏笔规划</div>
        ${(bible.foreshadowing || []).map((f, i) => `
          <div class="p-2 rounded-lg bg-bg-800/80 border border-amber-500/10 mb-1">
            <div class="flex items-center justify-between">
              <input class="bible-edit bg-transparent text-sm text-gray-200 focus:outline-none border-0 p-0 flex-1" data-path="foreshadowing.${i}.hint" value="${escapeHtml(f.hint)}" />
              <button class="bible-del-item text-gray-600 hover:text-rose-400 text-xs p-0.5" data-path="foreshadowing.${i}" title="删除">✕</button>
            </div>
            <div class="flex items-center gap-1 text-xs mt-1">
              <span class="text-gray-500">埋：</span><input class="bible-edit bg-transparent text-gray-300 focus:outline-none border-0 p-0 w-20" data-path="foreshadowing.${i}.plantRange" value="${escapeHtml(f.plantRange)}" />
              <span class="text-gray-500">收：</span><input class="bible-edit bg-transparent text-gray-300 focus:outline-none border-0 p-0 w-20" data-path="foreshadowing.${i}.payoffRange" value="${escapeHtml(f.payoffRange)}" />
              <span class="text-gray-500">说明：</span><input class="bible-edit bg-transparent text-gray-400 focus:outline-none border-0 p-0 flex-1" data-path="foreshadowing.${i}.description" value="${escapeHtml(f.description || '')}" />
            </div>
          </div>
        `).join('')}
        <button class="bible-add-item text-[11px] text-accent hover:underline mt-1" data-path="foreshadowing">+ 添加伏笔</button>
      </div>
      <div class="p-3 rounded-xl bg-rose-500/5 border border-rose-500/20">
        <div class="text-[11px] text-rose-400/60 uppercase tracking-wider mb-1">🚫 禁忌清单</div>
        <textarea class="bible-edit w-full bg-transparent text-xs text-rose-300/80 focus:outline-none resize-none border-0 p-0" rows="3" data-path="taboosStr" placeholder="每行一条禁忌">${escapeHtml((bible.taboos || []).join('\n'))}</textarea>
      </div>
      <div class="flex gap-2 mt-3">
        <button id="btnSaveBible" class="px-4 py-2 rounded-xl bg-accent/20 hover:bg-accent/30 text-accent text-xs font-medium transition border border-accent/30">💾 保存修改</button>
        <button id="btnRegenBible" class="px-4 py-2 rounded-xl bg-bg-700 hover:bg-bg-600 text-gray-300 text-xs transition border border-line">🔄 重新生成</button>
      </div>
    </div>
  `;
}

function renderArcPlanContent(arcPlan) {
  const arcs = arcPlan.arcs || [];
  return `
    <div class="space-y-3">
      ${arcs.map((arc, i) => `
        <div class="p-3 rounded-xl bg-bg-900/80 border border-line/50">
          <div class="flex items-center gap-2 mb-2">
            <span class="text-xs font-bold text-accent">弧${i + 1}</span>
            <span class="text-sm font-semibold text-gray-200">${escapeHtml(arc.title)}</span>
            <span class="text-xs text-gray-500">第${arc.startEp}-${arc.endEp}集</span>
          </div>
          <div class="grid grid-cols-2 gap-2 text-xs">
            <div><span class="text-gray-500">核心冲突：</span><span class="text-gray-300">${escapeHtml(arc.conflict)}</span></div>
            <div><span class="text-gray-500">情感曲线：</span><span class="text-amber-400">${escapeHtml(arc.emotionCurve || '')}</span></div>
            <div><span class="text-gray-500">角色变化：</span><span class="text-gray-300">${escapeHtml(arc.characterChanges || '')}</span></div>
            <div><span class="text-gray-500">结尾钩子：</span><span class="text-accent">${escapeHtml(arc.hooks || '')}</span></div>
          </div>
          ${arc.keyEvents?.length ? `<div class="mt-2 text-xs"><span class="text-gray-500">关键事件：</span>${arc.keyEvents.map(e => `<span class="inline-block px-1.5 py-0.5 rounded bg-bg-700 text-gray-300 mr-1 mb-1">${escapeHtml(e)}</span>`).join('')}</div>` : ''}
          ${arc.foreshadowingPayoffs?.length ? `<div class="mt-1 text-xs"><span class="text-amber-400">⚡ 回收伏笔：</span>${arc.foreshadowingPayoffs.map(f => `<span class="inline-block px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 mr-1 mb-1">${escapeHtml(f)}</span>`).join('')}</div>` : ''}
        </div>
      `).join('')}
      <button id="btnRegenArcPlan" class="px-4 py-2 rounded-xl bg-bg-700 hover:bg-bg-600 text-gray-300 text-xs transition border border-line">🔄 重新规划</button>
    </div>
  `;
}

function renderGlobalProgress(bible, arcPlan, episodes, cfg) {
  const totalEps = cfg.totalEpisodes || 100;
  const genCount = episodes.length;
  const epPct = Math.min(100, Math.round(genCount / totalEps * 100));
  const arcs = arcPlan?.arcs || [];

  const stepDone = [!!bible, !!arcPlan, genCount > 0];
  const stepLabels = ['📖 圣经', '🗺️ 弧线', '🎬 集数'];
  const stepIcons = stepDone.map(d => d ? '✓' : '⬜');

  let arcsProgress = '';
  if (arcs.length > 0) {
    arcsProgress = `<div class="flex items-center gap-1 mt-2 flex-wrap">`;
    arcs.forEach((arc, i) => {
      const arcEps = episodes.filter(ep => ep.episodeNumber >= arc.startEp && ep.episodeNumber <= arc.endEp);
      const arcTotal = arc.endEp - arc.startEp + 1;
      const arcPct = Math.min(100, Math.round(arcEps.length / arcTotal * 100));
      const color = arcPct >= 100 ? 'bg-emerald-500' : arcPct > 0 ? 'bg-accent' : 'bg-bg-600';
      arcsProgress += `<div class="flex items-center gap-1 px-2 py-1 rounded-lg bg-bg-900/80 border border-line/50 text-[11px]" title="弧${i + 1}: ${escapeHtml(arc.title)} 第${arc.startEp}-${arc.endEp}集">
        <span class="text-gray-400">弧${i + 1}</span>
        <div class="w-12 h-1 rounded-full bg-bg-600 overflow-hidden"><div class="${color} h-full rounded-full" style="width:${arcPct}%"></div></div>
        <span class="text-gray-500">${arcEps.length}/${arcTotal}</span>
      </div>`;
    });
    arcsProgress += `</div>`;
  }

  return `
    <div class="blood-card p-4 mb-4">
      <div class="flex items-center justify-between mb-2">
        <div class="flex items-center gap-3">
          ${stepLabels.map((l, i) => `<span class="text-xs ${stepDone[i] ? 'text-emerald-400' : 'text-gray-500'}">${stepIcons[i]} ${l}</span>`).join('')}
        </div>
        <div class="text-xs text-gray-400">总进度 <span class="text-accent font-bold">${genCount}</span>/${totalEps} 集</div>
      </div>
      <div class="w-full h-2 rounded-full bg-bg-600 overflow-hidden">
        <div class="h-full rounded-full bg-gradient-to-r from-accent to-red-900 transition-all" style="width:${epPct}%"></div>
      </div>
      ${arcsProgress}
      ${bible?.foreshadowing?.length ? renderForeshadowingTracker(bible, episodes) : ''}
    </div>
  `;
}

function renderForeshadowingTracker(bible, episodes) {
  const foreshadowing = bible.foreshadowing || [];
  if (!foreshadowing.length) return '';

  const items = foreshadowing.map(f => {
    const plantRange = f.plantRange || '';
    const payoffRange = f.payoffRange || '';
    const planted = episodes.some(ep => ep.foreshadowingPlanted?.includes(f.hint));
    const payedOff = episodes.some(ep => ep.foreshadowingPayedOff?.includes(f.hint));
    const isOverdue = planted && !payedOff && episodes.length > 0;

    let status, statusClass, statusIcon;
    if (payedOff) { status = '已回收'; statusClass = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'; statusIcon = '🟢'; }
    else if (planted) { status = '已埋'; statusClass = 'text-amber-400 bg-amber-500/10 border-amber-500/20'; statusIcon = '🟡'; }
    else { status = '待埋'; statusClass = 'text-gray-500 bg-bg-700 border-line'; statusIcon = '⚪'; }

    return `<div class="flex items-center gap-2 px-2 py-1.5 rounded-lg border ${statusClass} text-[11px]">
      <span>${statusIcon}</span>
      <span class="font-medium flex-1">${escapeHtml(f.hint)}</span>
      <span class="text-gray-500">埋:${escapeHtml(plantRange)}</span>
      <span class="text-gray-500">收:${escapeHtml(payoffRange)}</span>
      <span>${status}</span>
    </div>`;
  });

  return `
    <div class="mt-3 pt-3 border-t border-line/30">
      <div class="flex items-center justify-between mb-1.5">
        <span class="text-[11px] text-amber-400/80 font-semibold">⚡ 伏笔追踪</span>
        <span class="text-[11px] text-gray-500">${foreshadowing.filter(f => episodes.some(ep => ep.foreshadowingPayedOff?.includes(f.hint))).length}/${foreshadowing.length} 已回收</span>
      </div>
      <div class="flex flex-wrap gap-1">${items.join('')}</div>
    </div>
  `;
}

function renderEpisodesList(episodes, arcPlan) {
  const arcs = arcPlan?.arcs || [];
  return `
    <div class="space-y-2 max-h-[500px] overflow-y-auto pr-1">
      ${episodes.map((ep, i) => {
        const arc = arcs.find(a => ep.episodeNumber >= a.startEp && ep.episodeNumber <= a.endEp);
        const hasError = ep._error;
        return `
          <div class="p-3 rounded-xl bg-bg-900/80 border ${hasError ? 'border-rose-500/40' : 'border-line/50'} episode-card" data-ep-idx="${i}">
            <div class="flex flex-wrap items-center justify-between mb-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-bold text-accent">第${ep.episodeNumber}集</span>
                <span class="text-sm font-semibold text-gray-200">${escapeHtml(ep.title || '')}</span>
                ${arc ? `<span class="text-[11px] text-gray-500 bg-bg-700 px-1.5 py-0.5 rounded">${escapeHtml(arc.title)}</span>` : ''}
                ${hasError ? '<span class="text-[11px] px-1 py-0.5 rounded bg-rose-500/20 text-rose-400">生成失败</span>' : ''}
              </div>
              <div class="flex items-center gap-1">
                <button class="btn-ep-to-storyboard text-[11px] text-emerald-400 hover:text-emerald-300 transition px-1.5 py-0.5 rounded hover:bg-emerald-500/10" data-ep-idx="${i}" title="生成分镜并跳转">🎬 分镜</button>
                <button class="btn-del-episode text-gray-600 hover:text-rose-400 transition text-xs p-1" data-ep-idx="${i}" title="删除">✕</button>
              </div>
            </div>
            <p class="text-xs text-gray-400 mb-1">${escapeHtml(ep.summary || '')}</p>
            ${ep.hook ? `<div class="text-xs text-accent/70">🪝 ${escapeHtml(ep.hook)}</div>` : ''}
            ${ep.lintIssues?.length ? `<div class="mt-1 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded px-2 py-1">质检预警：${ep.lintIssues.length} 项（展开查看）</div>` : ''}
            ${(ep.foreshadowingPlanted?.length || ep.foreshadowingPayedOff?.length) ? `
              <div class="flex gap-2 mt-1">
                ${ep.foreshadowingPlanted?.length ? `<span class="text-[11px] text-amber-400/60">📌 埋伏笔: ${ep.foreshadowingPlanted.map(escapeHtml).join(', ')}</span>` : ''}
                ${ep.foreshadowingPayedOff?.length ? `<span class="text-[11px] text-emerald-400/60">✓ 收伏笔: ${ep.foreshadowingPayedOff.map(escapeHtml).join(', ')}</span>` : ''}
              </div>
            ` : ''}
            <div class="mt-2 hidden ep-detail">
              ${(ep.scenes || []).map((sc, si) => `
                <div class="p-2 rounded-lg bg-bg-800/80 border border-line/30 mb-1">
                  <div class="text-xs font-semibold text-gray-300">场景${si + 1}: ${escapeHtml(sc.location || '')} ${sc.time ? `· ${escapeHtml(sc.time)}` : ''}</div>
                  <div class="text-xs text-gray-400">${escapeHtml(sc.description || '')}</div>
                  ${(sc.dialogues || []).map(d => `<div class="text-xs text-gray-400 ml-2"><span class="text-accent">${escapeHtml(d.character)}</span>: "${escapeHtml(d.line)}" ${d.direction ? `<span class="text-gray-500 italic">${escapeHtml(d.direction)}</span>` : ''}</div>`).join('')}
                </div>
              `).join('')}
              ${ep.characterStates ? `<div class="text-[11px] text-gray-500 mt-1">角色状态: ${Object.entries(ep.characterStates).map(([n, st]) => `${escapeHtml(n)}: ${escapeHtml(st.status || '')}`).join('；')}</div>` : ''}
              ${ep.lintIssues?.length ? `<div class="text-[11px] text-amber-300 mt-1">质检详情：${ep.lintIssues.map(escapeHtml).join('；')}</div>` : ''}
              <div class="flex items-center gap-2 mt-2 pt-2 border-t border-line/30">
                <span class="text-[11px] text-gray-500">审查：</span>
                <button class="btn-ep-approve text-[11px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition" data-ep-idx="${i}">✓ 通过</button>
                <button class="btn-ep-regen text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 transition" data-ep-idx="${i}">🔄 重新生成</button>
                <button class="btn-ep-to-storyboard text-[11px] px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition" data-ep-idx="${i}">🎬 生成分镜</button>
              </div>
            </div>
            <div class="flex items-center gap-2 mt-1">
              <button class="btn-toggle-ep-detail text-[11px] text-accent hover:underline" data-ep-idx="${i}">展开详情 ▾</button>
              <button class="btn-ep-copy-script text-[11px] text-gray-500 hover:text-gray-300 transition" data-ep-idx="${i}" title="复制剧本文本">📋 复制剧本</button>
              ${ep._approved ? '<span class="text-[11px] text-emerald-400">✓ 已审查通过</span>' : ''}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}
