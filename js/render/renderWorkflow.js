import { getCurrentProject, getState, setAutoRunning, setView } from '../state.js';
import { escapeHtml } from '../utils.js';
import { getLlmStatus, buildCharacterPrompt, buildScenePrompt, getEmotionPeakPositions } from '../llm.js';
import { getPipelineStatus, getTaskQueue, runProductionAutomationFlow } from '../automation.js';
import { getApiConfig, getProviderInfo } from '../api.js';
import { IMAGE_TEMPLATES } from '../providers/image.js';
import { $ } from './renderUtils.js';
import { mountComponent } from '../components/mount.js';
import { ProductionControlPanel } from '../components/ProductionControlPanel.js';
import { PipelineProgressBar, AgentPipelineProgressBar } from '../components/PipelineProgressBar.js';
import { BatchProgressPanel } from '../components/BatchProgressPanel.js';
import { ProductionQualityPanel } from '../components/ProductionQualityPanel.js';
import { AppearanceConsistencyChecker } from '../components/AppearanceConsistencyChecker.js';
import { runProductionQualityAutoFix, runProductionQualityAutoPilot } from '../pipeline/QualityAutoFix.js';
import { renderShortDramaAgentPanel } from './renderShortDramaAgent.js';

export function renderWorkflowView() {
  const proj = getCurrentProject();
  const container = $('#mainContent');
  if (!container) return;
  if (!proj) { container.innerHTML = '<div class="text-center text-rose-400/50 py-12">🩸 请先选择项目</div>'; return; }

  const s = getState();
  const step = s.workflowStep || 0;
  const peakPositions = getEmotionPeakPositions();

  const stepNav = [
    { n: 1, label: '故事概念', icon: '💡' },
    { n: 2, label: '剧本', icon: '📝' },
    { n: 3, label: '角色场景', icon: '👤' },
    { n: 4, label: '分镜', icon: '🎬' },
    { n: 5, label: '画布', icon: '🎨' },
  ];

  let navHtml = `<div class="flex items-center gap-1.5 mb-6 overflow-x-auto pb-1">`;
  stepNav.forEach((s, i) => {
    const active = step === i;
    const done = step > i;
    navHtml += `<button class="wf-step-btn flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition whitespace-nowrap ${active ? 'bg-accent text-white shadow-lg shadow-accent/20' : done ? 'bg-accent/10 text-accent border border-accent/20' : 'bg-bg-700 text-gray-500 border border-line hover:border-accent/30'}" data-wf-step="${i}">${done ? '✓' : s.icon} ${s.label}</button>`;
    if (i < stepNav.length - 1) navHtml += `<div class="w-4 h-px ${step > i ? 'bg-accent' : 'bg-line'} flex-shrink-0"></div>`;
  });

    const batchProgressMount = $('#batchProgressMount');
    if (batchProgressMount) {
      mountComponent(BatchProgressPanel, '#batchProgressMount', {
        onAllComplete: (status) => {
          console.log(`[BatchProgress] 全部完成：${status.completed}成功 ${status.failed}失败`);
        },
      });
    }
  navHtml += `</div>`;

  let contentHtml = '';

  if (step === 0) {
    contentHtml = renderStep1Logline(proj, s.loglineResult);
  } else if (step === 1) {
    contentHtml = renderStep2Script(proj, s.scriptResult);
  } else if (step === 2) {
    contentHtml = renderStep3Assets(proj, s.extractedAssets);
  } else if (step === 3) {
    contentHtml = renderStep4Shots(proj, s.shotPrompts, peakPositions);
  } else if (step === 4) {
    contentHtml = renderStep5Canvas(proj, s.extractedAssets, s.shotPrompts);
  }

  const llmStatus = getLlmStatus();
  const llmBanner = !llmStatus.isReady
    ? `<div class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 mb-4"><div class="flex items-center gap-2 mb-1"><div class="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse"></div><span class="text-sm text-amber-300 font-medium">AI 大模型未配置</span></div><p class="text-[11px] text-amber-400/60 mb-2">配置后才能使用 AI 生成功能，未配置时将使用模拟数据体验</p><div class="flex items-center gap-2"><button id="btnWfLlmConfig" class="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-medium transition border border-amber-500/30">⚙️ 立即配置</button><span class="text-[11px] text-amber-400/40">或直接点击"开始创作"使用模拟模式</span></div></div>`
    : `<div class="flex items-center gap-2 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 mb-4"><div class="w-2 h-2 rounded-full bg-emerald-400"></div><span class="text-xs text-emerald-400">${llmStatus.providerIcon} ${llmStatus.providerName} 就绪 · ${llmStatus.model}</span></div>`;

  const autoBanner = s.autoRunning
    ? `<div class="p-4 rounded-xl bg-accent/10 border border-accent/30 mb-4">
        <div class="flex items-center gap-3 mb-2">
          <div class="w-2.5 h-2.5 rounded-full bg-accent animate-pulse"></div>
          <span class="text-sm text-accent font-medium">${s.autoStep}</span>
          <span class="text-xs text-accent/50 ml-auto">${Math.round(s.autoProgress)}%</span>
        </div>
        <div class="h-2 bg-bg-900 rounded-full overflow-hidden">
          <div class="h-full bg-gradient-to-r from-accent to-red-500 rounded-full transition-all duration-700 ease-out" style="width:${s.autoProgress}%"></div>
        </div>
        <div class="flex items-center gap-2 mt-2">
          <span class="text-[11px] text-gray-500 animate-pulse">🤖 AI 正在思考…</span>
          <span class="text-[11px] text-gray-600">预计还需 ${Math.max(5, Math.round((100 - s.autoProgress) / 15))} 秒</span>
        </div>
      </div>`
    : '';

  container.innerHTML = `
    <div class="flex items-center justify-between mb-2">
      <h2 class="text-xl font-bold blood-glow">${escapeHtml(proj.name)}</h2>
      <div class="flex items-center gap-2">
        <span class="badge badge-blood">🩸 暗黑工作流</span>
      </div>
    </div>
    ${llmBanner}
    ${autoBanner}
    ${navHtml}
    <div id="wfContent" class="rain-overlay">${contentHtml}</div>
    <div class="mt-6 space-y-4">
      <div id="productionQualityMount"></div>
      <div id="agentPipelineMount"></div>
      <div id="batchProgressMount"></div>
      <div id="pipelineProgressMount"></div>
      <div id="pipelineMount"></div>
    </div>
    <div id="shortDramaAgentMount">${renderShortDramaAgentPanel(proj)}</div>
  `;

  setTimeout(() => {
    const qualityMount = $('#productionQualityMount');
    if (qualityMount) {
      mountComponent(ProductionQualityPanel, '#productionQualityMount', {
        project: getCurrentProject(),
        onFix: async (stageKey) => {
          const result = await runProductionQualityAutoFix(stageKey);
          import('../utils.js').then(({ showToast }) => showToast(result.message || '质量门修复完成')).catch(() => {});
          renderWorkflowView();
        },
        onRepairAll: async () => {
          const result = await runProductionQualityAutoPilot();
          import('../utils.js').then(({ showToast }) => showToast(result.message || '质量门自动闭环完成', result.ready)).catch(() => {});
          renderWorkflowView();
        },
        onRefresh: () => renderWorkflowView(),
      });
    }

    const pipelineProgressMount = $('#pipelineProgressMount');
    if (pipelineProgressMount) {
      mountComponent(PipelineProgressBar, '#pipelineProgressMount', {
        pipeline: window._activePipeline || null,
        onStageComplete: (stage, result) => {
          console.log(`[Pipeline] Stage ${stage} completed:`, result);
        },
        onError: (err) => {
          console.error('[Pipeline] Error:', err);
        },
      });
    }

    const agentPipelineMount = $('#agentPipelineMount');
    if (agentPipelineMount) {
      mountComponent(AgentPipelineProgressBar, '#agentPipelineMount', {
        progressState: typeof window !== 'undefined' ? window._agentPipelineState || null : null,
        onStageClick: (stage, idx) => {
          console.log(`[AgentPipeline] Stage ${stage.key} (${stage.status}) clicked`);
        },
        onRetry: () => {
          const btn = document.getElementById('btnRunAgentFullPipeline');
          if (btn) btn.click();
        },
        onCancel: () => {
          if (typeof window !== 'undefined') {
            window._agentPipelineState = null;
          }
          renderWorkflowView();
        },
      });
    }

    const pipelineMount = $('#pipelineMount');
    if (pipelineMount) {
      const pipelineStatus = getPipelineStatus();
      mountComponent(ProductionControlPanel, '#pipelineMount', {
        project: getCurrentProject(),
        queueStatus: pipelineStatus,
        runState: {
          running: getState().autoRunning,
          step: getState().autoStep,
          progress: getState().autoProgress,
        },
        onStart: async () => {
          const e2eState = typeof window !== 'undefined' ? window.__STUDGOON_AUTOPILOT_E2E__ : null;
          if (e2eState) {
            e2eState.autoRunning = true;
            e2eState.lastResult = null;
            e2eState.lastError = '';
          }
          setAutoRunning(true, '启动质量门循环...', 1);
          renderWorkflowView();
          try {
            const result = await runProductionAutomationFlow((status, message, progress) => {
              if (e2eState) {
                e2eState.lastProgress = { status, message, progress };
              }
              setAutoRunning(status !== 'done' && status !== 'blocked' && status !== 'error', message, progress);
              renderWorkflowView();
            }, e2eState?.runOptions || {});
            setAutoRunning(false, '', 0);
            if (e2eState) {
              e2eState.autoRunning = false;
              e2eState.lastResult = result;
            }
            if (result?.delivered) {
              import('../utils.js').then(({ showToast }) => showToast(result.message || '全流程自动制片已完成，成片已开始下载')).catch(() => {});
            } else if (result?.deliveryError) {
              import('../utils.js').then(({ showToast }) => showToast(result.message || '自动合成失败', false)).catch(() => {});
            } else if (result?.blocked || result?.ready === false) {
              import('../utils.js').then(({ showToast }) => showToast(result.message || result.qualityLoop?.message || '质量门仍未通过，需要人工复审', false)).catch(() => {});
            } else if (result?.composeReady) {
              import('../utils.js').then(({ showToast }) => showToast('全流程自动制片已完成，可进入合成')).catch(() => {});
            } else if (result?.queued === 0) {
              import('../utils.js').then(({ showToast }) => showToast('前置质检已通过，当前没有待生成任务', 'info')).catch(() => {});
            } else {
              import('../utils.js').then(({ showToast }) => showToast('一键全流程已完成前置质检并提交生成队列')).catch(() => {});
            }
            renderWorkflowView();
          } catch (err) {
            setAutoRunning(false, '', 0);
            if (e2eState) {
              e2eState.autoRunning = false;
              e2eState.lastError = err.message || '一键全流程失败';
            }
            import('../utils.js').then(({ showToast }) => showToast(err.message || '一键全流程失败', false)).catch(() => {});
            renderWorkflowView();
          }
        },
        onRefresh: () => renderWorkflowView(),
        onRetryFailed: () => {
          const count = getTaskQueue().retryAllFailed();
          import('../utils.js').then(({ showToast }) => {
            showToast(count > 0 ? `已重试 ${count} 个失败任务` : '没有可重试的失败任务', count > 0);
          }).catch(() => {});
          renderWorkflowView();
        },
        onOpenComic: () => {
          setView('comic');
          import('../render.js').then(({ renderAll }) => renderAll()).catch(() => {});
        },
        onOpenCompose: () => {
          setView('compose');
          import('../render.js').then(({ renderAll }) => renderAll()).catch(() => {});
        },
      });
    }

    const consistencyCheckerMount = $('#consistencyCheckerMount');
    if (consistencyCheckerMount) {
      const proj = getCurrentProject();
      const characters = proj?.characters || [];

      if (characters.length >= 2) {
        mountComponent(AppearanceConsistencyChecker, '#consistencyCheckerMount', {
          characters,
          onFix: (selectedChars, result) => {
            console.log('[Consistency] Fix suggestion for:', selectedChars, result);
          },
          onApply: (template1, template2) => {
            console.log('[Consistency] Apply best match:', template1, template2);
          },
        });
      }
    }
  }, 100);
}

function renderStep1Logline(proj, loglineResult) {
  const s = getState();
  const cfg = s.projectConfig || {};
  const hasResult = !!loglineResult;

  const genres = ['悬疑', '科幻', '都市情感', '惊悚', '赛博朋克', '古风', '校园', '喜剧', '奇幻', '犯罪', '末日', '战争'];
  const durations = [
    { v: '15s', l: '15秒 · 极短篇', d: '1个核心画面，纯视觉冲击' },
    { v: '30s', l: '30秒 · 短视频', d: '2-3个镜头，1个反转' },
    { v: '60s', l: '1分钟 · 短剧', d: '4-6个镜头，起承转合' },
    { v: '3min', l: '3分钟 · 完整短剧', d: '8-12个镜头，多场景' },
  ];
  const styles = ['暗黑电影感', '日系动漫', '写实纪录', '漫画分格', '油画质感', '水彩梦幻', '像素复古', '3D渲染'];
  const moods = ['紧张压抑', '温馨治愈', '热血燃爆', '冷峻克制', '荒诞讽刺', '浪漫唯美', '阴森诡异', '欢快活泼'];
  const visualStyles = ['赛博朋克', '暗黑哥特', '日式和风', '蒸汽朋克', '废土末日', '东方仙侠', '现代都市', '太空歌剧'];
  const charCounts = [1, 2, 3, 4, 5, 6];

  let resultHtml = '';
  if (hasResult) {
    const r = loglineResult;
    resultHtml = `
      <div class="blood-card p-5 mt-4 slide-in-up">
        <div class="flex items-center justify-between mb-3">
          <span class="badge badge-blood">✓ 已优化</span>
          <button id="btnWfRetry1" class="px-3 py-1.5 rounded-lg bg-bg-700 hover:bg-bg-600 text-gray-400 text-xs transition border border-line">🔄 重新生成</button>
        </div>
        <div class="mb-3">
          <div class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1">优化概念</div>
          <div class="text-sm text-gray-200 editable-field" contenteditable="true" data-field="logline.concept" data-index="-1">${escapeHtml(r.concept || '')}</div>
        </div>
        <div class="mb-3">
          <div class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1">一句话故事</div>
          <div class="text-sm text-gray-300 leading-relaxed editable-field" contenteditable="true" data-field="logline.logline" data-index="-1">${escapeHtml(r.logline || '')}</div>
        </div>
        <div class="grid grid-cols-4 gap-3 mb-3">
          <div class="glass rounded-lg p-3 text-center">
            <div class="text-[11px] text-purple-400/50 mb-1">时长</div>
            <div class="text-lg font-bold text-accent">${escapeHtml(r.duration || '60s')}</div>
          </div>
          <div class="glass rounded-lg p-3 text-center">
            <div class="text-[11px] text-purple-400/50 mb-1">氛围</div>
            <div class="text-sm font-semibold text-electric">${escapeHtml(r.mood || '')}</div>
          </div>
          <div class="glass rounded-lg p-3 text-center">
            <div class="text-[11px] text-purple-400/50 mb-1">风格</div>
            <div class="text-sm font-semibold text-darkpurple">${escapeHtml(r.style || '')}</div>
          </div>
          <div class="glass rounded-lg p-3 text-center">
            <div class="text-[11px] text-purple-400/50 mb-1">视觉</div>
            <div class="text-sm font-semibold text-amber-400">${escapeHtml(r.visualStyle || '')}</div>
          </div>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${(r.tags || []).map(t => `<span class="badge badge-electric">${escapeHtml(t)}</span>`).join('')}
        </div>
        <div class="mt-5 p-4 rounded-xl bg-amber-500/5 border border-amber-500/20">
          <div class="flex items-center gap-2 mb-2">
            <span class="text-amber-400">📋</span>
            <span class="text-sm font-semibold text-amber-300">复审确认</span>
          </div>
          <p class="text-xs text-gray-400 mb-3">请审阅概念和一句话故事，点击文本可直接编辑修改。确认无误后进入下一步。</p>
          <div class="flex gap-3">
            <button id="btnApproveLogline" class="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-medium transition flex items-center justify-center gap-2">
              ✓ 确认通过，创作剧本
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="max-w-3xl mx-auto py-6">
      <div class="text-center mb-6">
        <div class="text-4xl mb-3">🩸</div>
        <h3 class="text-2xl font-bold blood-glow mb-2">创作你的故事</h3>
        <p class="text-sm text-rose-400/50">输入概念 + 选择参数，一键全流程自动化</p>
      </div>

      <div class="blood-card p-6 mb-4">
        <div class="mb-3">
          <label class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1 block">💡 试试这些灵感</label>
          <div class="flex flex-wrap gap-1.5">
            <button class="concept-example px-2.5 py-1 rounded-lg bg-bg-900 border border-line hover:border-accent/40 text-[11px] text-gray-400 hover:text-accent transition" data-concept="一个失忆的杀手在雨夜中醒来，发现自己被追杀" data-genre="悬疑" data-style="暗黑电影感" data-mood="紧张压抑" data-visual="赛博朋克" data-duration="60s">🗡️ 雨夜杀手</button>
            <button class="concept-example px-2.5 py-1 rounded-lg bg-bg-900 border border-line hover:border-accent/40 text-[11px] text-gray-400 hover:text-accent transition" data-concept="宇宙最后一个快递员，运送的不是包裹而是人们的记忆" data-genre="科幻" data-style="日系动漫" data-mood="温馨治愈" data-visual="太空歌剧" data-duration="3min">🚀 星际快递</button>
            <button class="concept-example px-2.5 py-1 rounded-lg bg-bg-900 border border-line hover:border-accent/40 text-[11px] text-gray-400 hover:text-accent transition" data-concept="每到午夜，教学楼三楼的钢琴会自己弹奏" data-genre="惊悚" data-style="漫画分格" data-mood="阴森诡异" data-visual="暗黑哥特" data-duration="60s">🎹 校园怪谈</button>
            <button class="concept-example px-2.5 py-1 rounded-lg bg-bg-900 border border-line hover:border-accent/40 text-[11px] text-gray-400 hover:text-accent transition" data-concept="两个陌生人的手机意外互换，开始阅读对方的人生" data-genre="都市情感" data-style="水彩梦幻" data-mood="浪漫唯美" data-visual="现代都市" data-duration="3min">📱 互换人生</button>
            <button class="concept-example px-2.5 py-1 rounded-lg bg-bg-900 border border-line hover:border-accent/40 text-[11px] text-gray-400 hover:text-accent transition" data-concept="一只会说话的猫教失意的画家重新找回色彩" data-genre="奇幻" data-style="水彩梦幻" data-mood="温馨治愈" data-visual="东方仙侠" data-duration="60s">🐱 猫与画师</button>
          </div>
        </div>
        <textarea id="conceptInput" rows="3" class="w-full bg-bg-900 border border-line rounded-xl px-4 py-3 text-sm text-gray-200 focus:outline-none focus:border-accent resize-none placeholder:text-rose-400/30" placeholder="用一两句话描述你想创作的故事…">${escapeHtml(cfg.concept || proj.desc || '')}</textarea>

        <div class="mt-3 mb-2">
          <label class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1 block">🎨 推荐风格组合</label>
          <div class="flex flex-wrap gap-1.5">
            <button class="preset-combo px-2.5 py-1 rounded-lg bg-amber-500/5 border border-amber-500/20 hover:border-amber-500/40 text-[11px] text-amber-400/70 hover:text-amber-300 transition" data-genre="悬疑" data-style="暗黑电影感" data-mood="紧张压抑" data-visual="赛博朋克">🌑 暗黑悬疑</button>
            <button class="preset-combo px-2.5 py-1 rounded-lg bg-blue-500/5 border border-blue-500/20 hover:border-blue-500/40 text-[11px] text-blue-400/70 hover:text-blue-300 transition" data-genre="科幻" data-style="日系动漫" data-mood="热血燃爆" data-visual="太空歌剧">🌌 热血科幻</button>
            <button class="preset-combo px-2.5 py-1 rounded-lg bg-pink-500/5 border border-pink-500/20 hover:border-pink-500/40 text-[11px] text-pink-400/70 hover:text-pink-300 transition" data-genre="都市情感" data-style="水彩梦幻" data-mood="浪漫唯美" data-visual="现代都市">🌸 浪漫都市</button>
            <button class="preset-combo px-2.5 py-1 rounded-lg bg-purple-500/5 border border-purple-500/20 hover:border-purple-500/40 text-[11px] text-purple-400/70 hover:text-purple-300 transition" data-genre="奇幻" data-style="油画质感" data-mood="阴森诡异" data-visual="暗黑哥特">🏰 哥特奇幻</button>
          </div>
        </div>

        <div class="grid grid-cols-2 md:grid-cols-3 gap-3 mt-3">
          <div>
            <label class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1 block">题材</label>
            <select id="cfgGenre" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
              ${genres.map(g => `<option value="${g}" ${g === cfg.genre ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1 block">时长</label>
            <select id="cfgDuration" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
              ${durations.map(d => `<option value="${d.v}" ${d.v === cfg.duration ? 'selected' : ''}>${d.l}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1 block">角色数</label>
            <select id="cfgCharCount" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
              ${charCounts.map(n => `<option value="${n}" ${n === cfg.characterCount ? 'selected' : ''}>${n} 个</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1 block">风格</label>
            <select id="cfgStyle" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
              ${styles.map(s => `<option value="${s}" ${s === cfg.style ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1 block">语气</label>
            <select id="cfgMood" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
              ${moods.map(m => `<option value="${m}" ${m === cfg.mood ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1 block">视觉风格</label>
            <select id="cfgVisualStyle" class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
              ${visualStyles.map(v => `<option value="${v}" ${v === cfg.visualStyle ? 'selected' : ''}>${v}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="mt-4 flex gap-3">
          <button id="btnAutoRun" class="flex-1 px-4 py-3.5 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:opacity-90 text-white font-bold transition flex items-center justify-center gap-2 text-base">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            🚀 开始创作
          </button>
          <button id="btnGenerateLogline" class="px-4 py-3.5 rounded-xl bg-bg-700 hover:bg-bg-600 text-gray-300 text-sm font-medium transition border border-line flex items-center justify-center gap-2">
            💡 仅优化概念
          </button>
        </div>
      </div>

      ${resultHtml}
    </div>
  `;
}

function renderStep2Script(proj, scriptResult) {
  const s = getState();
  const hasScript = !!scriptResult;
  const logline = s.loglineResult;

  let scriptHtml = '';
  if (hasScript) {
    const r = scriptResult;
    const scenes = r.scenes || [];
    scriptHtml = `
      <div class="blood-card p-5 mt-4 slide-in-up">
        <div class="flex items-center justify-between mb-4">
          <div class="flex items-center gap-2">
            <span class="badge badge-blood">✓ 剧本已生成</span>
            <span class="text-sm text-gray-300 font-semibold editable-field" contenteditable="true" data-field="script.title" data-index="-1">${escapeHtml(r.title || '')}</span>
            <span class="text-xs text-gray-500">${scenes.length} 场景</span>
          </div>
          <div class="flex items-center gap-2">
            <button id="btnEditScript" class="px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs transition border border-amber-500/30">✏️ 编辑剧本</button>
            <button id="btnWfRetryScript" class="px-3 py-1.5 rounded-lg bg-bg-700 hover:bg-bg-600 text-gray-400 text-xs transition border border-line">🔄 重新创作</button>
          </div>
        </div>
        <div class="space-y-4" id="scriptScenesContainer">
          ${scenes.map((sc, i) => `
            <div class="p-4 rounded-xl bg-bg-900/80 border border-line/50 script-scene-card" data-scene-idx="${i}">
              <div class="flex items-center gap-2 mb-2">
                <span class="text-xs font-bold text-accent">场景 ${i + 1}</span>
                <span class="text-xs text-gray-400 editable-field" contenteditable="true" data-field="scene.location" data-index="${i}">📍 ${escapeHtml(sc.location || '')}</span>
                ${sc.time ? `<span class="text-xs text-gray-500 editable-field" contenteditable="true" data-field="scene.time" data-index="${i}">🕐 ${escapeHtml(sc.time)}</span>` : `<span class="text-xs text-gray-500 cursor-pointer hover:text-accent add-time-btn" data-index="${i}">+ 时间</span>`}
              </div>
              <div class="text-sm text-gray-300 mb-3 leading-relaxed editable-field" contenteditable="true" data-field="scene.description" data-index="${i}">${escapeHtml(sc.description || '')}</div>
              ${(sc.dialogues || []).length > 0 ? `
                <div class="space-y-2 border-t border-line/30 pt-2">
                  ${(sc.dialogues || []).map((d, di) => `
                    <div class="flex gap-2 dialogue-line" data-scene-idx="${i}" data-dlg-idx="${di}">
                      <span class="text-xs font-semibold text-accent whitespace-nowrap editable-field" contenteditable="true" data-field="dialogue.character" data-index="${i}" data-sub="${di}">${escapeHtml(d.character || '')}</span>
                      <div class="flex-1">
                        ${d.direction ? `<span class="text-[11px] text-gray-500 italic editable-field" contenteditable="true" data-field="dialogue.direction" data-index="${i}" data-sub="${di}">${escapeHtml(d.direction)}</span> ` : ''}
                        <span class="text-sm text-gray-200 editable-field" contenteditable="true" data-field="dialogue.line" data-index="${i}" data-sub="${di}">"${escapeHtml(d.line || '')}"</span>
                      </div>
                      <button class="btn-del-dialogue-wf text-gray-600 hover:text-rose-400 transition text-xs p-1" data-scene-idx="${i}" data-dlg-idx="${di}" title="删除对白">✕</button>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
              <div class="flex items-center gap-2 mt-2">
                <button class="btn-add-dialogue-wf text-[11px] text-accent hover:underline" data-scene-idx="${i}">+ 添加对白</button>
                <button class="btn-del-scene-wf text-[11px] text-rose-400/50 hover:text-rose-400 ml-auto" data-scene-idx="${i}">删除场景</button>
              </div>
              ${sc.notes ? `<div class="mt-2 text-[11px] text-gray-500 editable-field" contenteditable="true" data-field="scene.notes" data-index="${i}">🎬 ${escapeHtml(sc.notes)}</div>` : ''}
            </div>
          `).join('')}
        </div>
        <button id="btnAddSceneWf" class="mt-3 w-full py-2 rounded-xl border-2 border-dashed border-line hover:border-accent/40 text-gray-500 hover:text-accent text-sm transition">+ 添加场景</button>
        <div class="mt-5 p-4 rounded-xl bg-amber-500/5 border border-amber-500/20">
          <div class="flex items-center gap-2 mb-2">
            <span class="text-amber-400">📋</span>
            <span class="text-sm font-semibold text-amber-300">复审确认</span>
          </div>
          <p class="text-xs text-gray-400 mb-3">请仔细审阅剧本内容，点击文本可直接编辑。确认无误后进入下一步。</p>
          <div class="flex gap-3">
            <button id="btnApproveScript" class="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-medium transition flex items-center justify-center gap-2">
              ✓ 确认通过，进入下一步
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="max-w-3xl mx-auto py-6">
      <div class="text-center mb-6">
        <div class="text-4xl mb-3">📝</div>
        <h3 class="text-2xl font-bold blood-glow mb-2">剧本</h3>
        <p class="text-sm text-rose-400/50">基于故事概念，AI 自动创作完整剧本</p>
      </div>
      ${logline ? `
        <div class="blood-card p-4 mb-4">
          <div class="text-[11px] text-purple-400/50 uppercase tracking-wider mb-1">一句话故事</div>
          <div class="text-sm text-gray-300">${escapeHtml(logline.logline || '')}</div>
        </div>
      ` : ''}
      ${hasScript ? scriptHtml : `
        <div class="blood-card p-8 text-center">
          <div class="text-3xl mb-3">📝</div>
          <p class="text-sm text-gray-400 mb-4">AI 将基于概念和参数创作完整剧本</p>
          <button id="btnGenerateScript" class="px-6 py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:opacity-90 text-white font-medium transition">
            📝 创作剧本
          </button>
        </div>
      `}
    </div>
  `;
}

function renderStep3Assets(proj, extractedAssets) {
  const hasAssets = !!extractedAssets;
  let assetsHtml = '';
  if (hasAssets) {
    const chars = extractedAssets.characters || [];
    const scenes = extractedAssets.scenes || [];
    const props = extractedAssets.props || [];

    assetsHtml += `<div class="mb-6"><h4 class="text-sm font-semibold text-rose-400 mb-3 flex items-center gap-2">👤 核心角色 (${chars.length})</h4><div class="grid grid-cols-1 md:grid-cols-2 gap-3">`;
    chars.forEach((c, ci) => {
      assetsHtml += `
        <div class="blood-card p-4 slide-in-up">
          <div class="flex items-center gap-2 mb-3">
            <span class="text-lg">👤</span>
            <div>
              <div class="text-sm font-bold text-gray-100 editable-field" contenteditable="true" data-field="asset.char.name" data-index="${ci}">${escapeHtml(c.name)}</div>
              <span class="badge badge-blood text-[11px] editable-field" contenteditable="true" data-field="asset.char.role" data-index="${ci}">${escapeHtml(c.role || '')}</span>
            </div>
            <span class="ml-auto text-[11px] text-rose-400/50 font-mono">${escapeHtml(c.character_tag || '')}</span>
          </div>
          <div class="space-y-2 text-xs">
            <div><span class="text-purple-400/50">外貌：</span><span class="text-gray-300 editable-field" contenteditable="true" data-field="asset.char.appearance" data-index="${ci}">${escapeHtml(c.appearance || '')}</span></div>
            <div><span class="text-purple-400/50">日常服装：</span><span class="text-gray-300 editable-field" contenteditable="true" data-field="asset.char.clothing_daily" data-index="${ci}">${escapeHtml(c.clothing_daily || '')}</span></div>
            <div><span class="text-purple-400/50">关键服装：</span><span class="text-gray-300 editable-field" contenteditable="true" data-field="asset.char.clothing_key" data-index="${ci}">${escapeHtml(c.clothing_key || '')}</span></div>
            <div><span class="text-purple-400/50">性格：</span><span class="text-gray-300 editable-field" contenteditable="true" data-field="asset.char.personality" data-index="${ci}">${escapeHtml(c.personality || '')}</span></div>
            <div class="flex items-center gap-2">
              <span class="text-purple-400/50">配色：</span>
              <span class="inline-block w-3 h-3 rounded-full border border-white/20" style="background:${c.color_primary || '#8B0000'}"></span>
              <span class="inline-block w-3 h-3 rounded-full border border-white/20" style="background:${c.color_secondary || '#1a1a2e'}"></span>
              <span class="inline-block w-3 h-3 rounded-full border border-white/20" style="background:${c.color_accent || '#0ea5e9'}"></span>
            </div>
            <div><span class="text-purple-400/50">视觉焦点：</span><span class="text-electric editable-field" contenteditable="true" data-field="asset.char.visual_focus" data-index="${ci}">${escapeHtml(c.visual_focus || '')}</span></div>
          </div>
          <div class="mt-3 p-2 rounded-lg bg-bg-900 border border-line">
            <div class="text-[11px] text-rose-400/50 mb-1">AI 提示词</div>
            <pre class="text-[11px] text-gray-400 whitespace-pre-wrap break-words font-mono max-h-24 overflow-y-auto editable-field" contenteditable="true" data-field="asset.char.ai_prompt" data-index="${ci}">${escapeHtml(c.ai_prompt || '')}</pre>
          </div>
          <button class="copy-prompt-btn mt-2 text-[11px] text-accent hover:underline" data-prompt="${escapeHtml(c.ai_prompt || '')}">📋 复制提示词</button>
        </div>
      `;
    });
    assetsHtml += `</div></div>`;

    assetsHtml += `<div class="mb-6"><h4 class="text-sm font-semibold text-electric mb-3 flex items-center gap-2">🏙 核心场景 (${scenes.length})</h4><div class="grid grid-cols-1 md:grid-cols-2 gap-3">`;
    scenes.forEach((s, si) => {
      assetsHtml += `
        <div class="blood-card p-4 slide-in-up">
          <div class="text-sm font-bold text-gray-100 mb-2 editable-field" contenteditable="true" data-field="asset.scene.name" data-index="${si}">🏙 ${escapeHtml(s.name)}</div>
          <div class="space-y-1.5 text-xs">
            <div><span class="text-electric/60">描述：</span><span class="text-gray-300 editable-field" contenteditable="true" data-field="asset.scene.description" data-index="${si}">${escapeHtml(s.description || '')}</span></div>
            <div><span class="text-electric/60">灯光：</span><span class="text-gray-300 editable-field" contenteditable="true" data-field="asset.scene.lighting" data-index="${si}">${escapeHtml(s.lighting || '')}</span></div>
            <div><span class="text-electric/60">氛围：</span><span class="text-gray-300 editable-field" contenteditable="true" data-field="asset.scene.mood" data-index="${si}">${escapeHtml(s.mood || '')}</span></div>
          </div>
          <div class="mt-2 p-2 rounded-lg bg-bg-900 border border-line">
            <pre class="text-[11px] text-gray-400 whitespace-pre-wrap break-words font-mono max-h-20 overflow-y-auto editable-field" contenteditable="true" data-field="asset.scene.ai_prompt" data-index="${si}">${escapeHtml(s.ai_prompt || '')}</pre>
          </div>
          <button class="copy-prompt-btn mt-2 text-[11px] text-electric hover:underline" data-prompt="${escapeHtml(s.ai_prompt || '')}">📋 复制提示词</button>
        </div>
      `;
    });
    assetsHtml += `</div></div>`;

    assetsHtml += `<div class="mb-6"><h4 class="text-sm font-semibold text-darkpurple mb-3 flex items-center gap-2">🔧 关键道具 (${props.length})</h4><div class="grid grid-cols-1 md:grid-cols-3 gap-3">`;
    props.forEach(p => {
      assetsHtml += `
        <div class="blood-card p-3 slide-in-up">
          <div class="text-sm font-bold text-gray-100 mb-1">🔧 ${escapeHtml(p.name)}</div>
          <div class="text-xs text-gray-400 mb-1">${escapeHtml(p.description || '')}</div>
          <div class="text-[11px] text-darkpurple">${escapeHtml(p.significance || '')}</div>
          <button class="copy-prompt-btn mt-2 text-[11px] text-darkpurple hover:underline" data-prompt="${escapeHtml(p.ai_prompt || '')}">📋 复制</button>
        </div>
      `;
    });
    assetsHtml += `</div></div>`;

    assetsHtml += `
      <div class="mt-4" id="consistencyCheckerMount"></div>
      <div class="mt-5 p-4 rounded-xl bg-amber-500/5 border border-amber-500/20">
        <div class="flex items-center gap-2 mb-2">
          <span class="text-amber-400">📋</span>
          <span class="text-sm font-semibold text-amber-300">复审确认</span>
        </div>
        <p class="text-xs text-gray-400 mb-3">请审阅提取的资产，点击文本可直接编辑。确认无误后进入分镜生成。</p>
        <div class="flex gap-3">
          <button id="btnApproveAssets" class="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-medium transition flex items-center justify-center gap-2">
            ✓ 确认通过，生成分镜
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>
          </button>
          <button id="btnWfRetry2" class="px-4 py-3 rounded-xl bg-bg-700 hover:bg-bg-600 text-gray-400 text-sm transition border border-line">🔄 重新提取</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="py-4">
      <div class="text-center mb-4">
        <h3 class="text-xl font-bold blood-glow mb-1">👤 角色与场景设定</h3>
        <p class="text-sm text-rose-400/50">AI 分析故事，自动设定角色外貌、服装、场景氛围</p>
      </div>
      ${hasAssets ? assetsHtml : `
        <div class="blood-card p-8 text-center">
          <div class="text-3xl mb-3">👤</div>
          <p class="text-sm text-gray-400 mb-4">点击下方按钮，AI 将分析故事并自动设定角色和场景</p>
          <button id="btnExtractAssets" class="px-6 py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:opacity-90 text-white font-medium transition">
            🔮 生成角色与场景设定
          </button>
        </div>
      `}
    </div>
  `;
}

function renderStep4Shots(proj, shotPrompts, peakPositions) {
  const hasShots = shotPrompts && shotPrompts.length > 0;
  let shotsHtml = '';
  if (hasShots) {
    const shotTypeColors = {
      '环境戏': 'badge-electric',
      '支戏': 'badge-purple',
      '快节奏支戏': 'badge-blood',
      '动作非武戏': 'badge-blood',
      '对白戏': 'badge-electric',
      '高潮戏': 'badge-blood',
    };
    shotsHtml += `<div class="flex items-center justify-between mb-4">
      <div class="flex items-center gap-2">
        <span class="text-sm text-gray-400">共 ${shotPrompts.length} 个镜头</span>
        <button id="btnBatchCopyShots" class="px-3 py-1.5 rounded-lg bg-accent/10 hover:bg-accent/20 text-accent text-xs transition border border-accent/20">📋 批量复制全部提示词</button>
      </div>
      <button id="btnWfRetryShots" class="px-3 py-1.5 rounded-lg bg-bg-700 hover:bg-bg-600 text-gray-400 text-xs transition border border-line">🔄 一键重新分析大纲</button>
    </div>`;
    shotsHtml += `<div class="grid grid-cols-1 md:grid-cols-2 gap-3">`;
    shotPrompts.forEach((shot, i) => {
      const isPeak = peakPositions.includes(i);
      const badgeClass = shotTypeColors[shot.shot_type] || 'badge';
      shotsHtml += `
        <div class="shot-card p-4 ${isPeak ? 'emotion-peak' : ''} slide-in-up" style="animation-delay:${i * 0.03}s">
          <div class="flex items-center justify-between mb-2">
            <div class="flex items-center gap-2">
              <span class="text-xs font-bold text-accent">镜头-${String(shot.shot_number || i + 1).padStart(2, '0')}</span>
              <span class="badge ${badgeClass}">${escapeHtml(shot.shot_type || '镜头')}</span>
              ${isPeak ? '<span class="text-[11px] text-amber-400 font-bold">🔥 情绪峰值</span>' : ''}
            </div>
            <div class="flex items-center gap-2 text-[11px] text-gray-500">
              <span>${shot.duration || 3}s</span>
              <span>·</span>
              <span>${shot.word_count || '~'}字</span>
            </div>
          </div>
          <div class="text-xs text-gray-300 mb-2 leading-relaxed editable-field" contenteditable="true" data-field="shot.description_cn" data-index="${i}">${escapeHtml(shot.description_cn || '')}</div>
          <div class="p-2.5 rounded-lg bg-bg-900/80 border border-line/50 mb-2">
            <pre class="text-[11px] text-gray-400 whitespace-pre-wrap break-words font-mono max-h-32 overflow-y-auto leading-relaxed editable-field" contenteditable="true" data-field="shot.prompt_en" data-index="${i}">${escapeHtml(shot.prompt_en || '')}</pre>
          </div>
          <div class="flex flex-wrap gap-1.5 text-[11px]">
            <span class="text-purple-400/50">运镜:</span><span class="text-gray-300 editable-field" contenteditable="true" data-field="shot.camera_move" data-index="${i}">${escapeHtml(shot.camera_move || '')}</span>
            <span class="text-rose-400/40">|</span>
            <span class="text-electric/60">灯光:</span><span class="text-gray-300 editable-field" contenteditable="true" data-field="shot.lighting" data-index="${i}">${escapeHtml(shot.lighting || '')}</span>
            <span class="text-rose-400/40">|</span>
            <span class="text-darkpurple/60">情绪:</span><span class="text-gray-300 editable-field" contenteditable="true" data-field="shot.emotion" data-index="${i}">${escapeHtml(shot.emotion || '')}</span>
          </div>
          ${(shot.character_tags || []).length > 0 ? `<div class="flex flex-wrap gap-1 mt-1.5">${shot.character_tags.map(t => `<span class="badge badge-blood text-[11px]">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
          <button class="copy-prompt-btn mt-2 text-[11px] text-accent hover:underline" data-prompt="${escapeHtml(shot.prompt_en || '')}">📋 复制提示词</button>
        </div>
      `;
    });
    shotsHtml += `</div>`;
    shotsHtml += `
      <div class="mt-5 p-4 rounded-xl bg-amber-500/5 border border-amber-500/20">
        <div class="flex items-center gap-2 mb-2">
          <span class="text-amber-400">📋</span>
          <span class="text-sm font-semibold text-amber-300">复审确认</span>
        </div>
        <p class="text-xs text-gray-400 mb-3">请审阅分镜内容，点击文本可直接编辑。确认无误后进入画布。</p>
        <div class="flex gap-3">
          <button id="btnApproveShots" class="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-medium transition flex items-center justify-center gap-2">
            ✓ 确认通过，进入画布
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>
          </button>
          <button id="btnWfRetryShots2" class="px-4 py-3 rounded-xl bg-bg-700 hover:bg-bg-600 text-gray-400 text-sm transition border border-line">🔄 重新分析</button>
        </div>
        <div class="flex gap-2 mt-2">
          <button id="btnAICritique" class="px-3 py-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 text-xs text-violet-400 transition">🤖 AI 自审评分</button>
          <button id="btnStyleCheck" class="px-3 py-1.5 rounded-lg bg-sky-600/20 hover:bg-sky-600/30 text-xs text-sky-400 transition">🎨 风格一致性检查</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="py-4">
      <div class="text-center mb-4">
        <h3 class="text-xl font-bold blood-glow mb-1">🎬 分镜设计</h3>
        <p class="text-sm text-rose-400/50">AI 为每个镜头生成画面描述和绘图提示词</p>
      </div>
      ${hasShots ? shotsHtml : `
        <div class="blood-card p-8 text-center">
          <div class="text-3xl mb-3">🎬</div>
          <p class="text-sm text-gray-400 mb-4">基于角色和场景设定，AI 生成每个镜头的画面描述</p>
          <button id="btnGenerateShots" class="px-6 py-3 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:opacity-90 text-white font-medium transition">
            ⚡ 生成分镜
          </button>
        </div>
      `}
    </div>
  `;
}

function renderStep5Canvas(proj, extractedAssets, shotPrompts) {
  const chars = extractedAssets?.characters || [];
  const scenes = extractedAssets?.scenes || [];
  const props = extractedAssets?.props || [];
  const shots = shotPrompts || [];

  const apiConfig = getApiConfig();
  const currentProviderId = apiConfig.provider || 'runninghub';
  const providerInfo = getProviderInfo(currentProviderId);
  const currentModels = providerInfo?.models || [];
  const currentModelId = apiConfig.imageModel || providerInfo?.defaultModel || '';

  let modelSelectorHtml = '';
  if (currentModels.length > 0) {
    let modelOpts = '';
    if (currentProviderId === 'runninghub') {
      const groups = {};
      currentModels.forEach(m => {
        const g = m.group || '其他';
        if (!groups[g]) groups[g] = [];
        groups[g].push(m);
      });
      modelOpts = Object.entries(groups).map(([g, ms]) =>
        `<optgroup label="${g}">${ms.map(m => `<option value="${m.id}" ${currentModelId === m.id ? 'selected' : ''}>${m.name}</option>`).join('')}</optgroup>`
      ).join('');
    } else {
      modelOpts = currentModels.map(m => `<option value="${m.id}" ${currentModelId === m.id ? 'selected' : ''}>${m.name} — ${m.desc}</option>`).join('');
    }
    const selModel = currentModels.find(m => m.id === currentModelId);
    modelSelectorHtml = `
      <div class="flex items-center gap-3 p-3 rounded-xl bg-bg-900/60 border border-line/30 mb-4">
        <span class="text-xs text-gray-400 whitespace-nowrap">🤖 生图模型</span>
        <select id="canvasModelSelect" class="flex-1 px-3 py-2 rounded-lg bg-bg-700 border border-line text-xs text-gray-200 focus:border-accent/50 focus:outline-none transition cursor-pointer">
          ${modelOpts}
        </select>
        ${selModel ? `<span class="text-[11px] text-gray-500 whitespace-nowrap max-w-[200px] truncate" title="${escapeHtml(selModel.desc)}">${escapeHtml(selModel.desc)}</span>` : ''}
      </div>`;
  }

  let html = `
    <div class="py-4">
      <div class="text-center mb-6">
        <h3 class="text-xl font-bold blood-glow mb-1">🎨 画布 · 视觉生成预览</h3>
        <p class="text-sm text-rose-400/50">所有资产的可视化预览与一键生成</p>
      </div>
      ${modelSelectorHtml}
  `;

  html += `<div class="canvas-section p-5 mb-4">
    <h4 class="text-sm font-semibold text-accent mb-3 flex items-center gap-2">👤 角色立绘生成</h4>
    <div class="flex flex-wrap gap-1.5 mb-3">
      ${IMAGE_TEMPLATES.character.map(t => `
        <button class="canvas-template-btn px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition border cursor-pointer ${t.id === 'standing_portrait' ? 'bg-accent/20 border-accent/40 text-accent' : 'bg-bg-800 border-line/30 text-gray-400 hover:border-accent/30 hover:text-gray-200'}" data-template-type="character" data-template-id="${t.id}" title="${escapeHtml(t.desc)}">${t.name}</button>
      `).join('')}
    </div>
    <div class="grid grid-cols-2 md:grid-cols-3 gap-3">`;
  chars.forEach(c => {
    const prompt = buildCharacterPrompt(c);
    const projChar = proj.characters.find(pc => pc.name === c.name);
    const asset = projChar?.assets?.[0];
    const hasImage = asset?.imageUrl && asset.status === 'completed';
    html += `
      <div class="blood-card p-3">
        <div class="aspect-video rounded-lg bg-bg-900 border border-line mb-2 flex items-center justify-center overflow-hidden relative">
          ${hasImage
            ? `<img src="${escapeHtml(asset.imageUrl)}" class="absolute inset-0 w-full h-full object-cover" alt="${escapeHtml(c.name)}" />`
            : `<span class="text-gray-600 text-xs">角色立绘</span>`}
          ${asset?.status === 'pending' ? '<div class="absolute inset-0 bg-black/50 flex items-center justify-center"><span class="text-xs text-accent animate-pulse">生成中…</span></div>' : ''}
        </div>
        <div class="text-xs font-semibold text-gray-200 mb-1">${escapeHtml(c.name)}</div>
        <div class="text-[11px] text-gray-500 mb-2">${escapeHtml(c.character_tag || '')}</div>
        <div class="p-2 rounded bg-bg-900 border border-line mb-1.5">
          <textarea class="char-prompt-edit w-full text-[11px] text-gray-300 whitespace-pre-wrap break-words font-mono bg-transparent border-none outline-none resize-y min-h-[3rem] max-h-24" data-char-id="${escapeHtml(c.id)}">${escapeHtml(prompt)}</textarea>
        </div>
        <div class="flex items-center gap-1.5 mb-2">
          <label class="text-[10px] text-gray-500">尺寸</label>
          <input type="text" class="char-size-edit flex-1 px-1.5 py-0.5 rounded bg-bg-900 border border-line text-[10px] text-gray-300 font-mono w-20" data-char-id="${escapeHtml(c.id)}" value="1024x1536" placeholder="1024x1536" />
        </div>
        <div class="flex gap-1.5">
          <button class="copy-prompt-btn flex-1 px-2 py-1.5 rounded-lg bg-bg-700 hover:bg-accent/10 text-[11px] text-gray-400 hover:text-accent transition border border-line" data-prompt="${escapeHtml(prompt)}">📋 复制</button>
          <button class="btn-submit-char flex-1 px-2 py-1.5 rounded-lg bg-accent/10 hover:bg-accent/20 text-[11px] text-accent transition border border-accent/20" data-char-id="${escapeHtml(c.id)}" data-char-name="${escapeHtml(c.name)}" data-prompt="${escapeHtml(prompt)}" data-template="standing_portrait">${hasImage ? '🔄 重新生成' : '🤖 生成'}</button>
        </div>
      </div>
    `;
  });
  html += `</div></div>`;

  html += `<div class="canvas-section p-5 mb-4">
    <h4 class="text-sm font-semibold text-electric mb-3 flex items-center gap-2">🏙 场景图生成</h4>
    <div class="flex flex-wrap gap-1.5 mb-3">
      ${IMAGE_TEMPLATES.scene.map(t => `
        <button class="canvas-template-btn px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition border cursor-pointer ${t.id === 'wide_shot' ? 'bg-electric/20 border-electric/40 text-electric' : 'bg-bg-800 border-line/30 text-gray-400 hover:border-electric/30 hover:text-gray-200'}" data-template-type="scene" data-template-id="${t.id}" title="${escapeHtml(t.desc)}">${t.name}</button>
      `).join('')}
    </div>
    <div class="grid grid-cols-2 md:grid-cols-3 gap-3">`;
  scenes.forEach(s => {
    const prompt = buildScenePrompt(s);
    const projScene = proj.scripts[0]?.scenes.find(ps => ps.location === s.name);
    const hasImage = !!projScene?.imageUrl;
    const scriptId = proj.scripts[0]?.id || '';
    const sceneId = projScene?.id || '';
    html += `
      <div class="blood-card p-3">
        <div class="aspect-video rounded-lg bg-bg-900 border border-line mb-2 flex items-center justify-center overflow-hidden relative">
          ${hasImage
            ? `<img src="${escapeHtml(projScene.imageUrl)}" class="absolute inset-0 w-full h-full object-cover" alt="${escapeHtml(s.name)}" />`
            : `<span class="text-gray-600 text-xs">场景图</span>`}
        </div>
        <div class="text-xs font-semibold text-gray-200 mb-1">${escapeHtml(s.name)}</div>
        <div class="p-2 rounded bg-bg-900 border border-line mb-1.5">
          <textarea class="scene-prompt-edit w-full text-[11px] text-gray-300 whitespace-pre-wrap break-words font-mono bg-transparent border-none outline-none resize-y min-h-[3rem] max-h-24" data-scene-name="${escapeHtml(s.name)}">${escapeHtml(prompt)}</textarea>
        </div>
        <div class="flex items-center gap-1.5 mb-2">
          <label class="text-[10px] text-gray-500">尺寸</label>
          <input type="text" class="scene-size-edit flex-1 px-1.5 py-0.5 rounded bg-bg-900 border border-line text-[10px] text-gray-300 font-mono w-20" data-scene-name="${escapeHtml(s.name)}" value="1344x768" placeholder="1344x768" />
        </div>
        <div class="flex gap-1.5">
          <button class="copy-prompt-btn flex-1 px-2 py-1.5 rounded-lg bg-bg-700 hover:bg-electric/10 text-[11px] text-gray-400 hover:text-electric transition border border-line" data-prompt="${escapeHtml(prompt)}">📋 复制</button>
          <button class="btn-submit-scene flex-1 px-2 py-1.5 rounded-lg bg-electric/10 hover:bg-electric/20 text-[11px] text-electric transition border border-electric/20" data-script-id="${escapeHtml(scriptId)}" data-scene-id="${escapeHtml(sceneId)}" data-scene-name="${escapeHtml(s.name)}" data-prompt="${escapeHtml(prompt)}" data-template="wide_shot">${hasImage ? '🔄 重新生成' : '🤖 生成'}</button>
        </div>
      </div>
    `;
  });
  html += `</div></div>`;

  if (shots.length > 0) {
    html += `<div class="canvas-section p-5 mb-4">
      <h4 class="text-sm font-semibold text-darkpurple mb-3 flex items-center gap-2">🎬 故事板视觉生成 <span class="badge badge-purple text-[11px]">${shots.length} 镜头</span></h4>
      <div class="grid grid-cols-4 md:grid-cols-6 gap-2">`;
    shots.forEach((shot, i) => {
      html += `
        <div class="blood-card p-2 text-center">
          <div class="aspect-video rounded bg-bg-900 border border-line mb-1 flex items-center justify-center text-[11px] text-gray-600">${String(i + 1).padStart(2, '0')}</div>
          <div class="text-[11px] text-gray-400 truncate">${escapeHtml(shot.shot_type || '')}</div>
          <button class="copy-prompt-btn text-[8px] text-accent hover:underline mt-0.5" data-prompt="${escapeHtml(shot.prompt_en || '')}">📋</button>
        </div>
      `;
    });
    html += `</div></div>`;
  }

  if (props.length > 0) {
    html += `<div class="canvas-section p-5 mb-4">
      <h4 class="text-sm font-semibold text-amber-400 mb-3 flex items-center gap-2">🔧 道具资产</h4>
      <div class="grid grid-cols-3 md:grid-cols-4 gap-2">`;
    props.forEach(p => {
      html += `
        <div class="blood-card p-2">
          <div class="text-[11px] font-semibold text-gray-200">${escapeHtml(p.name)}</div>
          <button class="copy-prompt-btn text-[8px] text-amber-400 hover:underline mt-0.5" data-prompt="${escapeHtml(p.ai_prompt || '')}">📋 复制</button>
        </div>
      `;
    });
    html += `</div></div>`;
  }

  html += `
    <div class="text-center mt-6 flex flex-col items-center gap-3">
      <button id="btnBatchGenCanvas" class="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-accent to-purple-600 hover:opacity-90 text-white font-bold text-base transition shadow-lg shadow-accent/20">
        🤖 一键批量生成全部资产
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
      </button>
      <a id="btnCloneToCanvas" href="https://rhtv.runninghub.cn/projects/canvas/2047969219764604930" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-medium text-sm transition shadow-lg shadow-emerald-600/20">
        🟢 克隆至 RunningHub 无限画布
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
      </a>
    </div>
  </div>`;

  return html;
}
