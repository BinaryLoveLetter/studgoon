import { renderAll } from '../render.js';
import { runShortDramaPipeline } from '../agents/index.js';
import { importShortDramaAgentToProject } from '../agents/shortDramaProjectAdapter.js';
import { evaluateShortDramaAgentQuality } from '../agents/shortDramaAgentQuality.js';
import { queueStoryboardGeneration } from '../automation.js';
import { forcePersist, getCurrentProject, setView } from '../state.js';
import { handleActionError, showToast } from '../utils.js';
import { hideLoading, showLoading } from '../render/skeleton.js';

const AGENT_STAGE_META = {
  'director:start': { index: 0, label: '导演定位中' },
  'director:done': { index: 0, label: '导演定位完成', done: true },
  'writer:start': { index: 1, label: '剧本创作中' },
  'writer:done': { index: 1, label: '剧本创作完成', done: true },
  'storyboard:start': { index: 2, label: '分镜设计中' },
  'storyboard:done': { index: 2, label: '分镜设计完成', done: true },
  'pipeline:complete': { index: 3, label: '全部完成', done: true },
};

function clampEpisodeCount(value) {
  const count = Number.parseInt(value, 10);
  if (!Number.isFinite(count)) return 5;
  return Math.max(1, Math.min(20, count));
}

export function readShortDramaAgentForm() {
  const input = document.getElementById('shortDramaConceptInput');
  const genreSelect = document.getElementById('shortDramaGenre');
  const epCountSelect = document.getElementById('shortDramaEpCount');
  return {
    concept: input?.value?.trim() || '',
    config: {
      genre: genreSelect?.value || '都市甜宠',
      episodeCount: clampEpisodeCount(epCountSelect?.value || '5'),
      durationPerEpisode: '60s',
      directorOptions: {},
      writerOptions: {},
      storyboardOptions: {},
    },
  };
}

export function createShortDramaAgentRecord(concept, config, result, extra = {}) {
  const summary = result?.summary || {};
  const qualityReport = extra.qualityReport || (result ? evaluateShortDramaAgentQuality(result) : null);
  return {
    status: extra.status || 'ready',
    concept,
    config: {
      genre: config.genre || '都市甜宠',
      episodeCount: clampEpisodeCount(config.episodeCount || summary.episodes || 5),
      durationPerEpisode: config.durationPerEpisode || '60s',
    },
    generatedAt: extra.generatedAt || new Date().toISOString(),
    summary: {
      episodes: summary.episodes || result?.script?.episodes?.length || 0,
      characters: summary.characters || result?.beatSheet?.characters?.length || 0,
      panels: summary.panels || result?.storyboard?.panels?.length || 0,
      style: summary.style || result?.beatSheet?.style || null,
    },
    result,
    qualityReport,
    stageLog: Array.isArray(extra.stageLog) ? extra.stageLog : [],
    error: extra.error || '',
  };
}

function renderProgressShell() {
  const progressBox = document.getElementById('shortDramaProgressBox');
  if (!progressBox) return;
  progressBox.classList.remove('hidden');
  progressBox.innerHTML = `
    <div class="flex items-center gap-2 mb-2">
      <div id="sdSpinner" class="w-4 h-4 border-2 border-accent/30 border-t-accent rounded-full animate-spin"></div>
      <span id="sdStageLabel" class="text-xs text-accent font-medium">导演定位中</span>
    </div>
    <div class="flex gap-1">
      ${[0, 1, 2].map(index => `<div id="sdStage${index}" class="flex-1 h-1.5 rounded-full bg-bg-700 transition-colors duration-500"></div>`).join('')}
    </div>
  `;
}

function updateProgress(stage) {
  const meta = AGENT_STAGE_META[stage];
  if (!meta) return;
  const labelEl = document.getElementById('sdStageLabel');
  if (labelEl) labelEl.textContent = meta.label;
  if (meta.done && meta.index < 3) {
    const stageBar = document.getElementById(`sdStage${meta.index}`);
    if (stageBar) stageBar.className = 'flex-1 h-1.5 rounded-full bg-accent transition-colors duration-500';
  }
  if (stage === 'pipeline:complete') {
    const spinner = document.getElementById('sdSpinner');
    if (spinner) spinner.classList.add('hidden');
    [0, 1, 2].forEach(index => {
      const bar = document.getElementById(`sdStage${index}`);
      if (bar) bar.className = 'flex-1 h-1.5 rounded-full bg-emerald-400 transition-colors duration-500';
    });
  }
}

export async function handleRunShortDramaPipeline(e, target) {
  const { concept, config } = readShortDramaAgentForm();
  if (!concept) {
    showToast('请输入短剧创意概念', false);
    return;
  }

  const proj = getCurrentProject();
  if (!proj) {
    showToast('请先选择一个项目', false);
    return;
  }

  const stageLog = [];
  if (target) target.disabled = true;
  proj.shortDramaAgent = {
    ...(proj.shortDramaAgent || {}),
    status: 'running',
    concept,
    config: {
      genre: config.genre,
      episodeCount: config.episodeCount,
      durationPerEpisode: config.durationPerEpisode,
    },
    startedAt: new Date().toISOString(),
    error: '',
  };
  forcePersist();
  renderProgressShell();
  showLoading('短剧 Agent 引擎启动中...');

  try {
    const result = await runShortDramaPipeline(concept, config, (stage, data = {}) => {
      stageLog.push({
        stage,
        at: new Date().toISOString(),
        data,
      });
      updateProgress(stage);
    });

    const qualityReport = evaluateShortDramaAgentQuality(result);
    proj.shortDramaAgent = createShortDramaAgentRecord(concept, config, result, { stageLog, qualityReport });
    forcePersist();
    hideLoading();
    const qualityText = qualityReport.status === 'pass'
      ? '质检通过'
      : qualityReport.status === 'warn'
        ? '需复核'
        : '需重跑';
    showToast(`短剧创作完成：${proj.shortDramaAgent.summary.episodes} 集，${proj.shortDramaAgent.summary.panels} 个分镜，${qualityText}`);
    renderAll();
  } catch (err) {
    proj.shortDramaAgent = {
      ...(proj.shortDramaAgent || {}),
      status: 'error',
      concept,
      config: {
        genre: config.genre,
        episodeCount: config.episodeCount,
        durationPerEpisode: config.durationPerEpisode,
      },
      error: err?.message || '短剧 Agent 流水线失败',
      updatedAt: new Date().toISOString(),
      stageLog,
    };
    forcePersist();
    hideLoading();
    handleActionError(err, '短剧 Agent 流水线失败', { afterFn: renderAll });
  } finally {
    if (target) target.disabled = false;
  }
}

export function handleImportShortDramaAgentToProject(e, target) {
  const proj = getCurrentProject();
  if (!proj) {
    showToast('请先选择一个项目', false);
    return;
  }

  if (!proj.shortDramaAgent?.result) {
    showToast('请先生成短剧 Agent 结果', false);
    return;
  }

  const qualityReport = proj.shortDramaAgent.qualityReport || evaluateShortDramaAgentQuality(proj.shortDramaAgent.result);
  proj.shortDramaAgent.qualityReport = qualityReport;
  if (!qualityReport.importGate?.allowed) {
    forcePersist();
    showToast(`Agent 产物未通过转入闸门：${qualityReport.importGate?.message || '请先重跑风险阶段'}`, false);
    renderAll();
    return;
  }

  try {
    if (target) target.disabled = true;
    const summary = importShortDramaAgentToProject(proj, proj.shortDramaAgent, { qualityReport });
    const queueResult = queueStoryboardGeneration({ sourceImportId: summary.importId });
    proj.shortDramaAgent.projectImport.queue = {
      queued: queueResult.queued,
      before: queueResult.before,
      after: queueResult.after,
      queueStatus: queueResult.queueStatus,
      queuedAt: new Date().toISOString(),
    };
    forcePersist();
    setView('storyboards');
    showToast(`已转入项目：${summary.counts.scenesCreated} 个场景，${summary.counts.panelsCreated} 个分镜，已入队 ${queueResult.queued} 个分镜生图任务`);
    renderAll();
  } catch (err) {
    handleActionError(err, 'Agent 结果转入项目失败', { afterFn: renderAll });
  } finally {
    if (target) target.disabled = false;
  }
}

export async function handleRunAgentFullPipeline(e, target) {
  const { concept, config } = readShortDramaAgentForm();
  if (!concept) {
    showToast('请输入短剧创意概念', false);
    return;
  }

  const proj = getCurrentProject();
  if (!proj) {
    showToast('请先选择一个项目', false);
    return;
  }

  if (target) target.disabled = true;
  proj.shortDramaAgent = {
    ...(proj.shortDramaAgent || {}),
    status: 'running',
    concept,
    config: {
      genre: config.genre,
      episodeCount: config.episodeCount,
      durationPerEpisode: config.durationPerEpisode,
    },
    startedAt: new Date().toISOString(),
    error: '',
  };
  forcePersist();

  const progressState = {
    stages: {},
    isRunning: true,
    message: '正在启动 Agent 全流程...',
    subProgress: 0,
  };
  window._agentPipelineState = progressState;
  renderProgressShell();
  showLoading('Agent 全流程正在启动...');

  try {
    const { runFullProductionPipeline } = await import('../pipeline/ProductionPipeline.js');
    const result = await runFullProductionPipeline(concept, {
      ...config,
      enforceQualityGate: config.enforceQualityGate !== false,
    }, (progress) => {
      progressState.stages[progress.stage] = {
        status: progress.status,
        data: { message: progress.message },
      };
      progressState.subProgress = progress.progress;
      progressState.isRunning = progress.status === 'running';
      window._agentPipelineState = { ...progressState };
    });

    window._agentPipelineState = {
      stages: result.stages,
      isRunning: false,
      message: result.message,
      subProgress: 100,
    };

    proj.shortDramaAgent.status = result.success ? 'ready' : 'error';
    proj.shortDramaAgent.error = result.error || '';
    forcePersist();
    hideLoading();

    if (result.success) {
      showToast(`全流程完成：${result.result?.agentSummary?.episodes || 0}集 ${result.result?.agentSummary?.panels || 0}分镜`);
    } else {
      showToast(`全流程部分完成：${result.message}`, !result.error);
    }
    renderAll();
  } catch (err) {
    window._agentPipelineState = {
      stages: { pipeline: { status: 'failed', data: { message: err.message } } },
      isRunning: false,
      message: err.message,
      subProgress: 0,
    };
    proj.shortDramaAgent.status = 'error';
    proj.shortDramaAgent.error = err.message;
    forcePersist();
    hideLoading();
    handleActionError(err, 'Agent 全流程失败', { afterFn: renderAll });
  } finally {
    if (target) target.disabled = false;
  }
}
