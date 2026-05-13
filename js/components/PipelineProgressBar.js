import { html } from 'htm/preact';
import { useState, useEffect, useMemo, useCallback } from 'preact/hooks';

const STAGE_CONFIG = [
  { key: 'concept', label: '故事概念', icon: '💡', color: 'purple' },
  { key: 'script', label: '剧本创作', icon: '📝', color: 'blue' },
  { key: 'character', label: '角色场景', icon: '👤', color: 'emerald' },
  { key: 'storyboard', label: '分镜设计', icon: '🎬', color: 'amber' },
  { key: 'image', label: '视觉生成', icon: '🎨', color: 'rose' },
];

const STATUS_MAP = {
  pending: { text: '等待中', class: 'text-gray-500', bgClass: 'bg-bg-700', icon: '○' },
  running: { text: '进行中', class: 'text-accent animate-pulse', bgClass: 'bg-accent/20 border-accent/50', icon: '◉', animate: true },
  complete: { text: '已完成', class: 'text-emerald-400', bgClass: 'bg-emerald-500/20 border-emerald-500/50', icon: '✓' },
  cached: { text: '已缓存', class: 'text-sky-400', bgClass: 'bg-sky-500/20 border-sky-500/50', icon: '✓' },
  retrying: { text: '重试中', class: 'text-amber-400 animate-pulse', bgClass: 'bg-amber-500/20 border-amber-500/50', icon: '↻', animate: true },
  skipped: { text: '已跳过', class: 'text-gray-500', bgClass: 'bg-bg-700', icon: '⊘' },
  error: { text: '失败', class: 'text-rose-400', bgClass: 'bg-rose-500/20 border-rose-500/50', icon: '✕' },
};

const STAGE_CONFIG_MAP = Object.fromEntries(STAGE_CONFIG.map(s => [s.key, s]));

function StageStep({ stage, index, currentProgress }) {
  const status = currentProgress?.stage === stage.key
    ? currentProgress.status
    : index < (currentProgress?.step || 0)
      ? 'complete'
      : 'pending';

  const config = STATUS_MAP[status] || STATUS_MAP.pending;
  const isActive = status === 'running' || status === 'retrying';

  return html`
    <div class="flex flex-col items-center flex-1 relative">
      <div class=${`w-full max-w-[100px] p-2.5 rounded-xl border transition-all duration-300 ${config.bgClass} ${isActive ? 'border shadow-lg shadow-accent/10' : 'border-transparent'}`}>
        <div class="text-center">
          <div class="text-2xl mb-1 ${config.animate ? 'animate-bounce' : ''}">${stage.icon}</div>
          <div class="text-[11px] font-medium ${config.class} mb-0.5">${config.icon} ${config.text}</div>
          <div class="text-[10px] text-gray-500 truncate">${stage.label}</div>
        </div>
        ${isActive ? html`
          <div class="mt-2 h-1 bg-bg-900 rounded-full overflow-hidden">
            <div class="h-full bg-gradient-to-r from-accent to-red-500 rounded-full transition-all duration-300" style="width:${currentProgress?.percent || 0}%"></div>
          </div>
        ` : null}
      </div>

      ${index < STAGE_CONFIG.length - 1 ? html`
        <div class="absolute top-1/2 -right-1/2 w-full h-0.5 -translate-y-1/2 transition-colors duration-300 ${index < (currentProgress?.step || 0) ? 'bg-emerald-500/50' : 'bg-line'}"></div>
      ` : null}
    </div>
  `;
}

function formatTime(seconds) {
  if (!seconds || seconds < 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function formatRemainingTime(seconds) {
  if (!seconds || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);

  if (mins > 0) {
    return `~${mins}分${secs}秒`;
  }
  return `~${secs}秒`;
}

export function PipelineProgressBar({ pipeline, onStageComplete, onError }) {
  const [progress, setProgress] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [stagesDetail, setStagesDetail] = useState(() =>
    STAGE_CONFIG.map(s => ({ key: s.key, status: 'pending', result: null }))
  );

  useEffect(() => {
    if (!pipeline) return;

    const handleStart = () => {
      setIsRunning(true);
      setElapsed(0);
      setStagesDetail(STAGE_CONFIG.map(s => ({ key: s.key, status: 'pending', result: null })));
      setProgress(null);
    };

    const handleProgress = (data) => {
      setProgress(data);

      if (data.status === 'running' || data.status === 'complete' || data.status === 'cached') {
        setStagesDetail(prev => {
          const next = [...prev];
          const stageIdx = STAGE_CONFIG.findIndex(s => s.key === data.stage);
          if (stageIdx !== -1) {
            next[stageIdx] = {
              key: data.stage,
              status: data.status,
              result: data.data || null,
            };
          }
          return next;
        });
      }

      if (data.status === 'complete') {
        onStageComplete?.(data.stage, data.data);
      }
    };

    const handleComplete = () => {
      setIsRunning(false);
      setProgress(prev => ({ ...prev, percent: 100, status: 'complete' }));
    };

    const handleError = (err) => {
      setIsRunning(false);
      console.error('[PipelineProgressBar] Error:', err);
      onError?.(err);
    };

    pipeline.on('start', handleStart);
    pipeline.on('progress', handleProgress);
    pipeline.on('complete', handleComplete);
    pipeline.on('error', handleError);

    return () => {
      pipeline.off('start', handleStart);
      pipeline.off('progress', handleProgress);
      pipeline.off('complete', handleComplete);
      pipeline.off('error', handleError);
    };
  }, [pipeline, onStageComplete, onError]);

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setElapsed(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning]);

  const currentStageLabel = useMemo(() => {
    if (!progress?.stage) return '准备就绪';
    return STAGE_CONFIG_MAP[progress.stage]?.label || progress.stage;
  }, [progress?.stage]);

  const estimatedRemaining = useMemo(() => {
    if (!progress?.percent || progress.percent <= 0 || elapsed <= 0) return null;
    const remaining = Math.max(5, Math.round((elapsed / progress.percent) * (100 - progress.percent)));
    return formatRemainingTime(remaining);
  }, [progress?.percent, elapsed]);

  const progressBarColor = useMemo(() => {
    if (isRunning) return 'bg-gradient-to-r from-accent via-purple-500 to-red-500';
    if (progress?.status === 'complete') return 'bg-emerald-500';
    return 'bg-bg-700';
  }, [isRunning, progress?.status]);

  const statusText = useMemo(() => {
    if (isRunning) return '运行中';
    if (progress?.status === 'complete') return '✓ 已完成';
    return '⏸️ 待启动';
  }, [isRunning, progress?.status]);

  return html`
    <div class="glass rounded-xl border border-accent/30 overflow-hidden animate-fadeIn">
      <div class="p-4">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-bold text-accent flex items-center gap-2">
            <span>⚡</span> AI 全自动创作流程
          </h3>
          <div class="flex items-center gap-3 text-xs text-gray-400">
            ${isRunning ? html`
              <span class="flex items-center gap-1">
                <span class="w-2 h-2 rounded-full bg-accent animate-pulse"></span>
                ${statusText}
              </span>
              <span class="font-mono tabular-nums">${formatTime(elapsed)}</span>
              ${estimatedRemaining ? html`
                <span class="text-gray-500">· 预计剩余 ${estimatedRemaining}</span>
              ` : null}
            ` : html`
              <span>${statusText}</span>
            `}
          </div>
        </div>

        <div class="flex items-start gap-2 mb-3">
          ${STAGE_CONFIG.map((stage, i) => html`
            <${StageStep}
              key=${stage.key}
              stage=${stage}
              index=${i}
              currentProgress=${progress}
            />
          `)}
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between text-[11px]">
            <span class="text-gray-400">${currentStageLabel}</span>
            <span class="font-mono text-accent tabular-nums">${progress?.percent || 0}%</span>
          </div>

          <div class="h-2 bg-bg-900 rounded-full overflow-hidden">
            <div
              class="h-full rounded-full transition-all duration-500 ease-out ${progressBarColor}"
              style="width:${progress?.percent || 0}%"
            ></div>
          </div>
        </div>

        ${progress?.data && (typeof progress.data === 'object' || String(progress.data).length > 0) ? html`
          <div class="mt-3 p-2.5 rounded-lg bg-bg-900/80 border border-line/50 max-h-32 overflow-hidden">
            <div class="text-[11px] text-gray-400 mb-1 flex items-center gap-1">
              <span>当前输出</span>
              <span class="text-gray-600">· ${progress.stage || ''}</span>
            </div>
            <pre class="text-xs text-gray-300 whitespace-pre-wrap break-words overflow-y-auto font-mono leading-relaxed max-h-24">
              ${typeof progress.data === 'object'
                ? JSON.stringify(progress.data, null, 2).slice(0, 200)
                : String(progress.data).slice(0, 150)}
            </pre>
          </div>
        ` : null}

        ${isRunning ? html`
          <div class="mt-3 flex items-center gap-2 text-[11px] text-gray-500">
            <span class="animate-pulse">🤖 AI 正在思考…</span>
            <span class="text-gray-600">请勿关闭页面</span>
          </div>
        ` : null}
      </div>

      <div class="border-t border-line/50 px-4 py-2 bg-bg-900/50">
        <div class="flex items-center justify-between text-[10px] text-gray-600">
          <div class="flex items-center gap-3">
            ${stagesDetail.map(s => html`
              <span key=${s.key} class=${STATUS_MAP[s.status]?.class || 'text-gray-600'} title=${STATUS_MAP[s.status]?.text || ''}>
                ${STATUS_MAP[s.status]?.icon || '○'} ${STAGE_CONFIG_MAP[s.key]?.icon || ''}
              </span>
            `)}
          </div>
          <span>v2.0 Pipeline</span>
        </div>
      </div>
    </div>
  `;
}

export function MiniPipelineIndicator({ progress, onClick }) {
  const percent = progress?.percent || 0;
  const isRunning = progress?.status === 'running';

  const displayText = useMemo(() => {
    if (isRunning) return 'AI 创作中…';
    if (percent === 100) return '创作完成';
    return 'Pipeline';
  }, [isRunning, percent]);

  const dashOffset = useMemo(() => {
    return 31.4 * (1 - percent / 100);
  }, [percent]);

  return html`
    <button
      class="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-bg-800/95 backdrop-blur-xl border border-accent/30 shadow-2xl shadow-accent/10 hover:border-accent/50 hover:shadow-accent/20 transition-all group hover:scale-105"
      onClick=${onClick}
      aria-label="查看 Pipeline 进度"
    >
      <div class="flex items-center gap-3">
        ${isRunning ? html`
          <div class="relative">
            <svg width="24" height="24" viewBox="0 0 24 24" class="animate-spin text-accent">
              <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" fill="none" stroke-dasharray="31.4" stroke-dashoffset="${dashOffset}" />
            </svg>
            <span class="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-accent">${percent}</span>
          </div>
        ` : html`
          <span class="text-xl">${percent === 100 ? '✓' : '⚡'}</span>
        `}
        <div class="text-left">
          <div class="text-sm font-semibold text-white group-hover:text-accent transition">
            ${displayText}
          </div>
          <div class="text-[11px] text-gray-400">${percent}% 完成</div>
        </div>
      </div>
    </button>
  `;
}

// ========== Agent 管线进度条（8阶段） ==========

import { FULL_PIPELINE_STAGES } from '../pipeline/ProductionPipeline.js';

const AGENT_STAGE_CONFIG = FULL_PIPELINE_STAGES.map((s, i) => ({
  ...s,
  index: i,
  color: ['purple', 'blue', 'emerald', 'amber', 'rose', 'sky', 'teal', 'indigo'][i],
}));

const AGENT_STATUS_MAP = {
  pending: { text: '等待', class: 'text-gray-500', bgClass: 'bg-bg-700/50', icon: '○', barClass: 'bg-bg-700' },
  running: { text: '执行中', class: 'text-accent', bgClass: 'bg-accent/5 border-accent/30', icon: '◉', barClass: 'bg-accent', animate: true },
  done: { text: '完成', class: 'text-emerald-400', bgClass: 'bg-emerald-500/5 border-emerald-500/20', icon: '✓', barClass: 'bg-emerald-500' },
  failed: { text: '失败', class: 'text-rose-400', bgClass: 'bg-rose-500/5 border-rose-500/20', icon: '✕', barClass: 'bg-rose-500' },
  warn: { text: '警告', class: 'text-amber-400', bgClass: 'bg-amber-500/5 border-amber-500/20', icon: '⚠', barClass: 'bg-amber-500' },
  skipped: { text: '跳过', class: 'text-gray-400', bgClass: 'bg-bg-700/30', icon: '⊘', barClass: 'bg-gray-600' },
};

function AgentStageNode({ stage, idx, status, message, progress, isLast, onClick }) {
  const cfg = AGENT_STATUS_MAP[status] || AGENT_STATUS_MAP.pending;
  const isActive = status === 'running';

  return html`
    <div class="flex items-start gap-2 cursor-pointer hover:opacity-80 transition" onClick=${() => onClick?.(stage, idx)}>
      <div class="flex flex-col items-center shrink-0">
        <div class=${`w-7 h-7 rounded-full flex items-center justify-center text-sm border transition-all duration-300 ${cfg.bgClass} ${isActive ? 'scale-110 shadow-lg shadow-accent/20' : ''}`}>
          <span class=${isActive ? 'animate-pulse' : ''}>${stage.icon}</span>
        </div>
        ${!isLast ? html`
          <div class=${`w-0.5 h-6 my-0.5 rounded transition-colors duration-300 ${status === 'done' || status === 'warn' ? 'bg-emerald-500/40' : 'bg-bg-700'}`}></div>
        ` : null}
      </div>
      <div class="flex-1 min-w-0 pb-2">
        <div class="flex items-center gap-2">
          <span class=${`text-xs font-medium ${cfg.class}`}>${cfg.icon} ${stage.label}</span>
          <span class="text-[10px] text-gray-600">${cfg.text}</span>
        </div>
        ${message ? html`
          <div class="text-[10px] text-gray-500 mt-0.5 truncate">${message}</div>
        ` : null}
        ${isActive && progress != null ? html`
          <div class="mt-1.5 h-1 bg-bg-900 rounded-full overflow-hidden">
            <div class="h-full rounded-full transition-all duration-500 ease-out bg-gradient-to-r from-accent to-purple-500" style="width:${progress}%"></div>
          </div>
        ` : status === 'done' || status === 'warn' ? html`
          <div class="mt-1.5 h-1 bg-bg-900 rounded-full overflow-hidden">
            <div class=${`h-full rounded-full ${cfg.barClass}`} style="width:100%"></div>
          </div>
        ` : null}
      </div>
    </div>
  `;
}

export function AgentPipelineProgressBar({ progressState, onStageClick, onRetry, onCancel }) {
  const { stages: stageMap, message, isRunning } = progressState || {};

  const stages = useMemo(() => {
    if (!stageMap) return AGENT_STAGE_CONFIG.map(s => ({ ...s, status: 'pending', message: null }));
    return AGENT_STAGE_CONFIG.map((cfg, i) => ({
      ...cfg,
      status: stageMap[cfg.key]?.status || 'pending',
      message: stageMap[cfg.key]?.data?.message || null,
      error: stageMap[cfg.key]?.error || null,
    }));
  }, [stageMap]);

  const doneCount = stages.filter(s => s.status === 'done' || s.status === 'warn').length;
  const failedCount = stages.filter(s => s.status === 'failed').length;
  const totalCount = stages.length;
  const overallPercent = Math.round((doneCount + failedCount) / totalCount * 100);

  const runningStage = stages.find(s => s.status === 'running');
  const hasFailed = failedCount > 0;

  return html`
    <div class="glass rounded-xl border ${hasFailed ? 'border-rose-500/20' : isRunning ? 'border-accent/30' : 'border-emerald-500/20'} overflow-hidden animate-fadeIn">
      <div class="p-4">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-bold text-accent flex items-center gap-2">
            <span>🤖</span> Agent 全自动创作流程
          </h3>
          <div class="flex items-center gap-3 text-xs text-gray-400">
            ${isRunning ? html`
              <span class="flex items-center gap-1">
                <span class="w-2 h-2 rounded-full bg-accent animate-pulse"></span>
                运行中
              </span>
            ` : doneCount === totalCount ? html`
              <span class="text-emerald-400">✓ 全部完成</span>
            ` : hasFailed ? html`
              <span class="text-rose-400">✕ ${failedCount}阶段失败</span>
            ` : null}
          </div>
        </div>

        <div class="space-y-0.5">
          ${stages.map((stage, i) => html`
            <${AgentStageNode}
              key=${stage.key}
              stage=${stage}
              idx=${i}
              status=${stage.status}
              message=${stage.message}
              progress=${stage.key === runningStage?.key ? progressState?.subProgress : null}
              isLast=${i === stages.length - 1}
              onClick=${(s, idx) => onStageClick?.(s, idx)}
            />
          `)}
        </div>

        <div class="space-y-2 mt-3">
          <div class="flex items-center justify-between text-[11px]">
            <span class="text-gray-400">总体进度</span>
            <span class="font-mono text-accent tabular-nums">${overallPercent}%</span>
          </div>
          <div class="h-2 bg-bg-900 rounded-full overflow-hidden">
            <div class="h-full rounded-full transition-all duration-500 ease-out bg-gradient-to-r from-accent via-purple-500 to-emerald-500"
              style="width:${overallPercent}%"></div>
          </div>
          <div class="flex justify-between text-[10px] text-gray-600">
            <span>${doneCount}/${totalCount} 完成</span>
            ${runningStage ? html`<span class="text-accent">${runningStage.label} 执行中...</span>` : null}
          </div>
        </div>

        ${hasFailed ? html`
          <div class="mt-3 flex items-center gap-2">
            <button class="px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 hover:bg-rose-500/20 transition"
              onClick=${onRetry}>↻ 重试失败阶段</button>
          </div>
        ` : null}

        ${isRunning ? html`
          <div class="mt-3 flex items-center gap-2">
            <button class="px-3 py-1.5 rounded-lg bg-bg-700 hover:bg-bg-600 text-xs text-gray-400 transition"
              onClick=${onCancel}>取消运行</button>
          </div>
        ` : null}
      </div>

      <div class="border-t border-line/50 px-4 py-2 bg-bg-900/50">
        <div class="flex items-center justify-between text-[10px] text-gray-600">
          <div class="flex items-center gap-3">
            ${stages.map(s => {
              const cfg = AGENT_STATUS_MAP[s.status] || AGENT_STATUS_MAP.pending;
              return html`
                <span key=${s.key} class=${cfg.class} title=${cfg.text}>
                  ${cfg.icon} ${s.icon}
                </span>
              `;
            })}
          </div>
          <span>Agent Pipeline v1.0</span>
        </div>
      </div>
    </div>
  `;
}

export function AgentPipelineMiniIndicator({ stages: stageMap, isRunning, onClick }) {
  const doneCount = stageMap
    ? Object.values(stageMap).filter(s => s?.status === 'done' || s?.status === 'warn').length
    : 0;
  const total = FULL_PIPELINE_STAGES.length;
  const percent = total > 0 ? Math.round(doneCount / total * 100) : 0;

  const displayText = useMemo(() => {
    if (isRunning) return 'Agent 创作中…';
    if (percent === 100) return '创作完成';
    return `Agent (${doneCount}/${total})`;
  }, [isRunning, percent, doneCount, total]);

  return html`
    <button
      class="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl bg-bg-800/95 backdrop-blur-xl border border-accent/30 shadow-2xl shadow-accent/10 hover:border-accent/50 hover:shadow-accent/20 transition-all group hover:scale-105"
      onClick=${onClick}
      aria-label="查看 Agent Pipeline 进度"
    >
      <div class="flex items-center gap-3">
        ${isRunning ? html`
          <div class="relative">
            <svg width="24" height="24" viewBox="0 0 24 24" class="animate-spin text-accent">
              <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" fill="none" stroke-dasharray="31.4" stroke-dashoffset="7.85" />
            </svg>
            <span class="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-accent">${percent}</span>
          </div>
        ` : html`
          <span class="text-xl">${percent === 100 ? '✓' : '🤖'}</span>
        `}
        <div class="text-left">
          <div class="text-sm font-semibold text-white group-hover:text-accent transition">
            ${displayText}
          </div>
          <div class="text-[11px] text-gray-400">${percent}% 完成</div>
        </div>
      </div>
    </button>
  `;
}
