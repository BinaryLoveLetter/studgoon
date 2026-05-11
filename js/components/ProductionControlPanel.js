import { html } from 'htm/preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { getApiStatus } from '../api.js';
import { getTaskQueue } from '../automation.js';
import { evaluateProductionComicDelivery } from '../pipeline/ProductionComicDelivery.js';
import { evaluateProductionDelivery } from '../pipeline/ProductionDeliveryCheck.js';
import { evaluateProductionQuality } from '../pipeline/ProductionQualityGate.js';
import { evaluateProductionReadiness } from '../pipeline/ProductionReadinessReport.js';

const PRE_PRODUCTION_STAGES = ['concept', 'characters', 'script', 'storyboard'];

const STAGE_LABELS = {
  concept: '故事概念',
  characters: '角色设定',
  script: '剧本',
  storyboard: '分镜',
  assets: '素材',
  composition: '合成',
};

const TASK_STATUS_LABELS = {
  pending: '等待',
  running: '生成中',
  completed: '完成',
  failed: '失败',
};

function getStage(report, key) {
  return report?.stages?.find(stage => stage.key === key);
}

function getNextBlockingStage(report) {
  return report?.stages?.find(stage => stage.status === 'block')
    || report?.stages?.find(stage => stage.status === 'warn')
    || null;
}

function getPreProductionReady(report) {
  return PRE_PRODUCTION_STAGES.every(key => {
    const stage = getStage(report, key);
    return stage && stage.status === 'pass';
  });
}

function getQueueTotal(status) {
  return (status?.pending || 0) + (status?.running || 0) + (status?.completed || 0) + (status?.failed || 0);
}

function getQueueStorageLabel(status) {
  if (status?.storageBackend === 'indexeddb') return 'IndexedDB';
  if (status?.storageBackend === 'initializing') return '初始化';
  return 'localStorage 兜底';
}

function getSection(report, key) {
  return report?.sections?.find(section => section.key === key) || null;
}

function StatusPill({ status }) {
  const meta = {
    pass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    warn: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    block: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
    idle: 'bg-bg-700 text-gray-400 border-line',
  }[status] || 'bg-bg-700 text-gray-400 border-line';

  const label = {
    pass: '通过',
    warn: '待处理',
    block: '阻断',
    idle: '未开始',
  }[status] || status;

  return html`<span class=${`px-2 py-0.5 rounded-full border text-[11px] ${meta}`}>${label}</span>`;
}

function ReadinessRow({ label, detail, status, score }) {
  return html`
    <div class="flex items-center justify-between gap-3 py-2 border-b border-line/40 last:border-b-0">
      <div class="min-w-0">
        <div class="text-xs font-medium text-gray-200">${label}</div>
        <div class="text-[11px] text-gray-500 truncate">${detail}</div>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        ${Number.isFinite(score) ? html`<span class="text-[11px] tabular-nums text-gray-400">${score}</span>` : null}
        <${StatusPill} status=${status} />
      </div>
    </div>
  `;
}

function TaskRow({ task }) {
  const statusTone = task.status === 'completed'
    ? 'text-emerald-400'
    : task.status === 'failed'
      ? 'text-rose-400'
      : task.status === 'running'
        ? 'text-blue-400'
        : 'text-amber-400';

  return html`
    <div class="flex items-center justify-between gap-3 py-1.5">
      <div class="min-w-0">
        <div class="text-[11px] text-gray-300 truncate">${task.type || 'generate-image'}</div>
        <div class="text-[10px] text-gray-600 truncate">${task.assetId || task.id}</div>
      </div>
      <div class="text-right shrink-0">
        <div class=${`text-[11px] ${statusTone}`}>${TASK_STATUS_LABELS[task.status] || task.status}</div>
        <div class="text-[10px] text-gray-600">${task.progress || 0}%</div>
      </div>
    </div>
  `;
}

export function ProductionControlPanel({
  project,
  report,
  queueStatus,
  runState,
  refreshKey = 0,
  onStart,
  onRetryFailed,
  onRefresh,
  onOpenComic,
  onOpenCompose,
}) {
  const [expanded, setExpanded] = useState(true);
  const [queueSnapshot, setQueueSnapshot] = useState(() => queueStatus || getTaskQueue().getStatus());

  const quality = useMemo(() => {
    if (report) return report;
    return evaluateProductionQuality(project || {});
  }, [project, report, refreshKey]);

  useEffect(() => {
    const queue = getTaskQueue();
    setQueueSnapshot(queueStatus || queue.getStatus());
    const offChange = queue.onChange(next => setQueueSnapshot(next));
    return () => offChange();
  }, [queueStatus, refreshKey]);

  const nextStage = getNextBlockingStage(quality);
  const preProductionReady = getPreProductionReady(quality);
  const assetsStage = getStage(quality, 'assets');
  const compositionStage = getStage(quality, 'composition');
  const liveQueueStatus = queueSnapshot || queueStatus || getTaskQueue().getStatus();
  const queueTotal = getQueueTotal(liveQueueStatus);
  const queueProgress = liveQueueStatus?.progress || 0;
  const queueStorageLabel = getQueueStorageLabel(liveQueueStatus);
  const queueStorageWarning = liveQueueStatus?.storageFallbackRisk
    ? '队列正在使用 localStorage 兜底，批量任务过多时建议恢复 IndexedDB 后再继续堆大批次。'
    : liveQueueStatus?.storageLargeQueue
      ? '当前队列体积较大，建议分批提交并清理已完成任务。'
      : '';
  const deliveryCheck = useMemo(() => evaluateProductionDelivery(project || {}, liveQueueStatus, {
    qualityReport: quality,
  }), [project, quality, liveQueueStatus, refreshKey]);
  const comicDelivery = useMemo(() => evaluateProductionComicDelivery(project), [project, refreshKey]);
  const apiStatus = useMemo(() => getApiStatus(), [refreshKey]);
  const readinessReport = useMemo(() => evaluateProductionReadiness(project || {}, {
    apiStatus,
    queueStatus: liveQueueStatus,
    qualityReport: quality,
    deliveryCheck,
    comicDelivery,
  }), [project, apiStatus, quality, deliveryCheck, comicDelivery, liveQueueStatus, refreshKey]);
  const finalExportSection = getSection(readinessReport, 'finalExport');
  const outputReady = deliveryCheck.ready && comicDelivery.delivered;
  const isRunning = !!runState?.running || !!liveQueueStatus?.isRunning;
  const consoleStateLabel = isRunning
    ? '运行中'
    : !preProductionReady
      ? '需质检'
      : assetsStage?.status !== 'pass'
        ? '待素材'
        : readinessReport.ready || outputReady
          ? '图文已交付'
          : compositionStage?.status !== 'pass'
          ? '待合成'
          : deliveryCheck.ready
            ? '可导出'
            : '待交付';

  const readinessRows = readinessReport.sections.map(section => ({
    label: section.label,
    detail: section.summary,
    status: section.status,
    score: section.score,
  }));

  return html`
    <section class="glass rounded-xl border border-line overflow-hidden">
      <div class="p-4">
        <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div class="min-w-0">
            <div class="flex items-center gap-2 mb-1">
              <h3 class="text-sm font-bold text-gray-100">制片控制台</h3>
              <span class="px-2 py-0.5 rounded-full text-[11px] bg-bg-800 border border-line text-gray-400">
                ${consoleStateLabel}
              </span>
            </div>
            <p class="text-xs text-gray-500 leading-relaxed">
              ${runState?.step || (nextStage
                ? `下一步：处理 ${STAGE_LABELS[nextStage.key] || nextStage.key}，${nextStage.issues?.[0] || '等待复评'}`
                : readinessReport.ready || outputReady
                  ? `${readinessReport.summary}；视频合成可在配置视频能力后作为增强项继续处理。`
                  : '前置质量已通过，可进入素材生成、漫剧排版和图文导出。')}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class=${`px-4 py-2 rounded-lg text-sm font-medium transition ${isRunning ? 'bg-amber-500/20 text-amber-300 cursor-wait' : 'bg-accent hover:bg-accent-hover text-white'}`}
              disabled=${isRunning}
              onClick=${onStart}
            >
              ${isRunning ? '自动制片中...' : '启动全流程自动制片'}
            </button>
            ${liveQueueStatus?.hasFailed && onRetryFailed ? html`
              <button type="button" class="px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs text-rose-300 transition" onClick=${onRetryFailed}>
                重试失败任务
              </button>
            ` : null}
            ${onOpenComic ? html`
              <button type="button" class="px-3 py-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-xs text-emerald-300 transition" onClick=${onOpenComic}>
                打开漫剧
              </button>
            ` : null}
            ${onOpenCompose ? html`
              <button type="button" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition" onClick=${onOpenCompose}>
                视频合成
              </button>
            ` : null}
            ${onRefresh ? html`
              <button type="button" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition" onClick=${onRefresh}>
                刷新
              </button>
            ` : null}
            <button
              type="button"
              class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition"
              onClick=${() => setExpanded(prev => !prev)}
            >
              ${expanded ? '收起' : '详情'}
            </button>
          </div>
        </div>

        <div class="mt-3 grid grid-cols-3 gap-2">
          <div class="rounded-lg bg-bg-900/60 border border-line/50 p-2">
            <div class="text-[10px] text-gray-500">质量分</div>
            <div class=${`text-lg font-bold ${quality.ready ? 'text-emerald-400' : 'text-amber-400'}`}>${quality.overallScore}</div>
          </div>
          <div class="rounded-lg bg-bg-900/60 border border-line/50 p-2">
            <div class="text-[10px] text-gray-500">队列任务</div>
            <div class="text-lg font-bold text-gray-100">${queueTotal}</div>
          </div>
          <div class="rounded-lg bg-bg-900/60 border border-line/50 p-2">
            <div class="text-[10px] text-gray-500">最终验收</div>
            <div class=${`text-lg font-bold ${readinessReport.ready ? 'text-emerald-400' : finalExportSection?.status === 'block' ? 'text-rose-400' : 'text-accent'}`}>${readinessReport.score}</div>
          </div>
        </div>

        ${runState?.running ? html`
          <div class="mt-3">
            <div class="flex items-center justify-between text-[11px] text-gray-500 mb-1">
              <span>${runState.step || '自动制片运行中'}</span>
              <span>${Math.round(runState.progress || 0)}%</span>
            </div>
            <div class="h-2 rounded-full bg-bg-900 overflow-hidden">
              <div class="h-full rounded-full bg-gradient-to-r from-accent to-emerald-500 transition-all" style=${`width:${Math.max(0, Math.min(100, runState.progress || 0))}%`}></div>
            </div>
          </div>
        ` : null}
      </div>

      ${expanded ? html`
        <div class="border-t border-line/60 p-4 bg-bg-900/30 grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-4">
          <div>
            <div class="text-[11px] font-semibold text-gray-400 mb-1">P0 最终验收</div>
            <div class="rounded-lg bg-bg-900/50 border border-line/50 px-3">
              ${readinessRows.map(row => html`<${ReadinessRow} ...${row} />`)}
            </div>
            <div class="mt-2 text-[11px] text-gray-600">队列进度 ${queueProgress}% · ${deliveryCheck.deliveryMode === 'video' ? '视频交付' : '图文交付'}</div>
            <div class="mt-1 text-[11px] text-gray-600">
              存储 ${queueStorageLabel} · 约 ${liveQueueStatus?.storageApproxKb || 0} KB · ${liveQueueStatus?.storageReady ? '已同步' : '同步中'}
            </div>
            ${queueStorageWarning ? html`
              <div class="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300">
                ${queueStorageWarning}
              </div>
            ` : null}
          </div>

          <div>
            <div class="text-[11px] font-semibold text-gray-400 mb-1">最近任务</div>
            <div class="rounded-lg bg-bg-900/50 border border-line/50 px-3 py-1 min-h-[104px]">
              ${(liveQueueStatus?.recentTasks || []).length ? liveQueueStatus.recentTasks.slice(0, 5).map(task => html`
                <${TaskRow} key=${task.id} task=${task} />
              `) : html`
                <div class="py-8 text-center text-[11px] text-gray-600">暂无队列任务</div>
              `}
            </div>
          </div>
        </div>
      ` : null}
    </section>
  `;
}
