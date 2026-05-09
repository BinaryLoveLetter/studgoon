import { html } from 'htm/preact';
import { useMemo, useState } from 'preact/hooks';
import { evaluateProductionQuality } from '../pipeline/ProductionQualityGate.js';

const STAGE_LABELS = {
  concept: '故事概念',
  characters: '角色设定',
  script: '剧本',
  storyboard: '分镜',
  assets: '素材',
  composition: '合成',
};

const STATUS_META = {
  pass: {
    label: '通过',
    tone: 'text-emerald-400',
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-500/10',
    bar: 'bg-emerald-500',
  },
  warn: {
    label: '需注意',
    tone: 'text-amber-400',
    border: 'border-amber-500/30',
    bg: 'bg-amber-500/10',
    bar: 'bg-amber-500',
  },
  block: {
    label: '阻断',
    tone: 'text-rose-400',
    border: 'border-rose-500/30',
    bg: 'bg-rose-500/10',
    bar: 'bg-rose-500',
  },
};

function getStageLabel(stage) {
  return STAGE_LABELS[stage.key] || stage.label || stage.key;
}

function getNextStage(report) {
  return report.stages.find(stage => stage.status === 'block')
    || report.stages.find(stage => stage.status === 'warn')
    || report.stages.find(stage => stage.key === report.nextRecommendedStage)
    || report.stages[0];
}

function StageCard({ stage, onFix, busyStage }) {
  const meta = STATUS_META[stage.status] || STATUS_META.warn;
  const issues = stage.issues || [];
  const fixes = stage.fixes || [];
  const canFix = stage.status !== 'pass';
  const busy = busyStage === stage.key;

  return html`
    <div class=${`rounded-lg border ${meta.border} ${meta.bg} p-3`}>
      <div class="flex items-center justify-between gap-2 mb-2">
        <div>
          <div class="text-sm font-semibold text-gray-100">${getStageLabel(stage)}</div>
          <div class=${`text-[11px] ${meta.tone}`}>${meta.label}</div>
        </div>
        <div class="text-right">
          <div class=${`text-lg font-bold ${meta.tone}`}>${stage.score}</div>
          <div class="text-[10px] text-gray-500">/100</div>
        </div>
      </div>

      <div class="h-1.5 rounded-full bg-bg-900 overflow-hidden mb-2">
        <div class=${`h-full rounded-full ${meta.bar}`} style=${`width:${Math.max(0, Math.min(100, stage.score))}%`}></div>
      </div>

      ${issues.length ? html`
        <div class="space-y-1 mb-2">
          ${issues.slice(0, 2).map(issue => html`
            <div class="text-[11px] leading-relaxed text-gray-300">${issue}</div>
          `)}
        </div>
      ` : null}

      ${fixes.length ? html`
        <div class="text-[11px] leading-relaxed text-gray-500 mb-2">${fixes[0]}</div>
      ` : null}

      ${canFix ? html`
        <button
          type="button"
          class="w-full px-3 py-1.5 rounded-md bg-bg-800 hover:bg-bg-700 border border-line text-[11px] text-gray-200 transition disabled:opacity-60 disabled:cursor-wait"
          disabled=${busy || !!busyStage}
          onClick=${() => onFix?.(stage.key)}
        >
          ${busy ? '修复中...' : '自动修复此阶段'}
        </button>
      ` : null}
    </div>
  `;
}

export function ProductionQualityPanel({ project, report, refreshKey = 0, onFix, onRepairAll, onRefresh }) {
  const [expanded, setExpanded] = useState(true);
  const [busyStage, setBusyStage] = useState('');

  const quality = useMemo(() => {
    if (report) return report;
    return evaluateProductionQuality(project || {});
  }, [project, report, refreshKey]);

  const nextStage = getNextStage(quality);
  const nextLabel = nextStage ? getStageLabel(nextStage) : '';
  const statusMeta = quality.ready ? STATUS_META.pass : STATUS_META.block;

  async function handleFix(stageKey) {
    if (!onFix || busyStage) return;
    setBusyStage(stageKey);
    try {
      await onFix(stageKey, quality);
    } finally {
      setBusyStage('');
    }
  }

  async function handleRepairAll() {
    if (!onRepairAll || busyStage) return;
    setBusyStage('__all__');
    try {
      await onRepairAll(quality);
    } finally {
      setBusyStage('');
    }
  }

  return html`
    <section class="glass rounded-xl border border-line overflow-hidden">
      <div class="p-4">
        <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div class="min-w-0">
            <div class="flex items-center gap-2 mb-1">
              <h3 class="text-sm font-bold text-gray-100">生产质量门</h3>
              <span class=${`px-2 py-0.5 rounded-full text-[11px] ${statusMeta.bg} ${statusMeta.tone} border ${statusMeta.border}`}>
                ${quality.ready ? '可继续' : '需要处理'}
              </span>
            </div>
            <p class="text-xs text-gray-500 leading-relaxed">
              ${quality.ready
                ? '核心前置条件已通过，可以进入批量素材生成和合成。'
                : `下一步优先处理：${nextLabel || '待评估'}。${quality.summary || ''}`}
            </p>
          </div>

          <div class="flex items-center gap-3">
            <div class="text-right">
              <div class=${`text-2xl font-bold ${quality.ready ? 'text-emerald-400' : 'text-amber-400'}`}>${quality.overallScore}</div>
              <div class="text-[10px] text-gray-500">综合分</div>
            </div>
            ${!quality.ready && onRepairAll ? html`
              <button
                type="button"
                class="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition disabled:opacity-60 disabled:cursor-wait"
                disabled=${!!busyStage}
                onClick=${handleRepairAll}
              >
                ${busyStage === '__all__' ? '闭环修复中...' : '自动修到可继续'}
              </button>
            ` : null}
            ${!quality.ready && nextStage ? html`
              <button
                type="button"
                class="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-medium transition disabled:opacity-60 disabled:cursor-wait"
                disabled=${!!busyStage}
                onClick=${() => handleFix(nextStage.key)}
              >
                ${busyStage ? '修复中...' : `修复 ${nextLabel}`}
              </button>
            ` : null}
            <button
              type="button"
              class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition"
              onClick=${() => setExpanded(prev => !prev)}
              title="展开质量详情"
            >
              ${expanded ? '收起' : '详情'}
            </button>
          </div>
        </div>

        <div class="mt-3 h-2 rounded-full bg-bg-900 overflow-hidden">
          <div
            class=${`h-full rounded-full transition-all ${quality.ready ? 'bg-emerald-500' : 'bg-gradient-to-r from-amber-500 to-rose-500'}`}
            style=${`width:${Math.max(0, Math.min(100, quality.overallScore))}%`}
          ></div>
        </div>
      </div>

      ${expanded ? html`
        <div class="border-t border-line/60 p-4 bg-bg-900/30">
          <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            ${quality.stages.map(stage => html`
              <${StageCard}
                key=${stage.key}
                stage=${stage}
                onFix=${handleFix}
                busyStage=${busyStage}
              />
            `)}
          </div>

          <div class="mt-3 flex items-center justify-between gap-3 text-[11px] text-gray-500">
            <span>阻断 ${quality.blockingIssues.length} 项 · 警告 ${quality.warnings.length} 项 · 建议 ${quality.recommendations.length} 条</span>
            ${onRefresh ? html`
              <button type="button" class="text-accent hover:underline" onClick=${onRefresh}>重新评分</button>
            ` : null}
          </div>
        </div>
      ` : null}
    </section>
  `;
}
