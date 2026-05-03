import { html } from 'htm/preact';
import { useState, useEffect, useMemo } from 'preact/hooks';
import { V3_STEP_CONFIG, GENRE_TYPES, STRUCTURE_TEMPLATES, ARC_TYPES, VISUAL_STYLES, TEXT_STYLES } from '../v3/schema.js';

function StepNavItem({ step, index, isActive, isCompleted, isCurrent, onClick }) {
  const statusClass = isActive
    ? 'bg-accent text-white shadow-lg shadow-accent/20'
    : isCompleted
      ? 'bg-accent/10 text-accent border border-accent/20'
      : 'bg-bg-700 text-gray-500 border border-line';

  return html`
    <button
      class="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition whitespace-nowrap ${statusClass}"
      onClick=${onClick}
      title=${step.label}
    >
      ${isCompleted ? '✓' : step.icon} ${step.number && `${step.number}.`} ${step.label}
      ${step.conditional ? html`<span class="text-[9px] opacity-60">(条件)</span>` : null}
    </button>
  `;
}

export function V3WorkflowNav({ currentStepKey, completedSteps, onStepClick, genreType }) {
  const steps = useMemo(() =>
    V3_STEP_CONFIG.filter(s => !s.conditional || genreType === s.condition),
    [genreType]
  );

  return html`
    <div class="flex items-center gap-1.5 mb-6 overflow-x-auto pb-1">
      ${steps.map((step, i) => {
        const stepIndex = steps.findIndex(s => s.key === currentStepKey);
        const isActive = step.key === currentStepKey;
        const isCompleted = completedSteps.has(step.key);
        const isCurrent = i <= stepIndex;

        return html`
          <${StepNavItem}
            key=${step.key}
            step=${step}
            index=${i}
            isActive=${isActive}
            isCompleted=${isCompleted}
            isCurrent=${isCurrent}
            onClick=${() => onStepClick(step.key)}
          />
          ${i < steps.length - 1 ? html`
            <div class="w-3 h-px ${isCurrent ? 'bg-accent' : 'bg-line'} flex-shrink-0"></div>
          ` : null}
        `;
      })}
    </div>
  `;
}

export function GenreSelector({ selected, onSelect }) {
  return html`
    <div class="grid grid-cols-2 gap-3">
      ${Object.values(GENRE_TYPES).map(genre => html`
        <button
          key=${genre.key}
          class="p-4 rounded-xl border transition text-left ${
            selected === genre.key
              ? 'border-accent bg-accent/10 shadow-lg shadow-accent/10'
              : 'border-line bg-bg-800 hover:border-accent/30'
          }"
          onClick=${() => onSelect(genre.key)}
        >
          <div class="text-2xl mb-2">${genre.icon}</div>
          <h4 class="text-sm font-bold ${selected === genre.key ? 'text-accent' : 'text-gray-200'}">${genre.name}</h4>
          <p class="text-[11px] text-gray-400 mt-1">${genre.desc}</p>
        </button>
      `)}
    </div>
  `;
}

export function StructureSelector({ selected, onSelect, genreType }) {
  const suitable = useMemo(() =>
    Object.values(STRUCTURE_TEMPLATES).filter(t =>
      t.suitableFor.includes(genreType) || !genreType
    ),
    [genreType]
  );

  return html`
    <div class="space-y-3">
      ${suitable.map(template => html`
        <button
          key=${template.key}
          class="w-full p-4 rounded-xl border transition text-left ${
            selected === template.key
              ? 'border-accent bg-accent/10'
              : 'border-line bg-bg-800 hover:border-accent/30'
          }"
          onClick=${() => onSelect(template.key)}
        >
          <div class="flex items-center gap-3 mb-2">
            <span class="text-xl">${template.icon}</span>
            <div>
              <h4 class="text-sm font-bold ${selected === template.key ? 'text-accent' : 'text-gray-200'}">${template.name}</h4>
              <p class="text-[10px] text-gray-500">来源: ${template.origin}</p>
            </div>
          </div>
          <p class="text-[11px] text-gray-400">${template.desc}</p>
          
          ${selected === template.key && template.beats ? html`
            <div class="mt-3 pt-3 border-t border-line/50">
              <div class="text-[10px] text-gray-500 mb-2">节拍预览 (${template.beats.length}拍)</div>
              <div class="flex flex-wrap gap-1">
                ${template.beats.slice(0, 8).map((beat, i) => html`
                  <span key=${i} class="px-2 py-0.5 rounded bg-bg-700 text-[10px] text-gray-400">
                    ${beat.pct} ${beat.name}
                  </span>
                `)}
                ${template.beats.length > 8 ? html`
                  <span class="px-2 py-0.5 rounded bg-bg-700 text-[10px] text-gray-500">
                    +${template.beats.length - 8}更多
                  </span>
                ` : null}
              </div>
            </div>
          ` : null}
        </button>
      `)}
    </div>
  `;
}

export function BreakdownOptions({ proposals, selectedIdx, onSelect, onVariant, onMix }) {
  if (!proposals?.length) return html`<div class="text-center text-gray-500 py-8">等待AI生成破题方案...</div>`;

  return html`
    <div class="space-y-4">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        ${proposals.map((option, idx) => html`
          <div
            key=${idx}
            class="p-4 rounded-xl border transition cursor-pointer ${
              selectedIdx === idx
                ? 'border-accent bg-accent/10 shadow-lg shadow-accent/10'
                : 'border-line bg-bg-800 hover:border-accent/30'
            }"
            onClick=${() => onSelect(idx)}
          >
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-bold px-2 py-0.5 rounded ${
                selectedIdx === idx ? 'bg-accent text-white' : 'bg-bg-700 text-gray-400'
              }">方案 ${option.label}</span>
              <div class="flex gap-1">
                ${(option.styleTags || []).map(tag => html`
                  <span key=${tag} class="text-[9px] px-1.5 py-0.5 rounded bg-bg-700 text-gray-500">${tag}</span>
                `)}
              </div>
            </div>

            <h3 class="text-base font-bold ${selectedIdx === idx ? 'text-accent' : 'text-gray-200'} mb-2">
              ${option.title || '未命名'}
            </h3>

            <div class="bg-bg-900/50 rounded-lg p-2.5 mb-3">
              <p class="text-xs text-gray-300 leading-relaxed">${option.logline || '暂无logline'}</p>
            </div>

            <div class="space-y-2 text-[11px]">
              <div>
                <span class="text-gray-500">内在冲突:</span>
                <span class="text-gray-300 ml-1">${option.innerConflict || '-'}</span>
              </div>
              <div>
                <span class="text-gray-500">外在冲突:</span>
                <span class="text-gray-300 ml-1">${option.outerConflict || '-'}</span>
              </div>
              <div>
                <span class="text-gray-500">目标情绪:</span>
                <div class="flex gap-1 mt-0.5">
                  ${(option.targetEmotions || []).map(e => html`
                    <span key=${e} class="px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-400 text-[10px]">${e}</span>
                  `)}
                </div>
              </div>
            </div>

            ${option.emotionCurve?.length ? html`
              <div class="mt-3 pt-2 border-t border-line/30">
                <svg viewBox="0 0 100 40" class="w-full h-8">
                  <polyline
                    points=${option.emotionCurve.map((v, i) =>
                      `${(i / (option.emotionCurve.length - 1)) * 100},${40 - (v / 100) * 36}`
                    ).join(' ')}
                    fill="none"
                    stroke=${selectedIdx === idx ? 'var(--accent)' : '#666'}
                    stroke-width="2"
                  />
                </svg>
              </div>
            ` : null}

            <div class="mt-3 flex gap-1.5">
              <button
                class="flex-1 px-2 py-1.5 rounded-lg text-[10px] ${
                  selectedIdx === idx
                    ? 'bg-accent text-white'
                    : 'bg-bg-700 text-gray-400 hover:bg-bg-600'
                }"
                onClick=${(e) => { e.stopPropagation(); onSelect(idx); }}
              >
                ✓ 选择
              </button>
              <button
                class="px-2 py-1.5 rounded-lg text-[10px] bg-bg-700 text-gray-400 hover:bg-bg-600"
                onClick=${(e) => { e.stopPropagation(); onVariant(idx); }}
                title="生成类似但不同的变体"
              >
                🔄
              </button>
            </div>
          </div>
        `)}
      </div>

      <div class="flex gap-2 justify-center">
        <button
          class="px-4 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 text-gray-300 text-xs transition border border-line"
          onClick=${onMix}
        >
          🧬 混合方案
        </button>
      </div>
    </div>
  `;
}

export function StyleSelector({ style, onChange }) {
  return html`
    <div class="space-y-4">
      <div>
        <h4 class="text-xs font-semibold text-gray-300 mb-2">🎨 视觉风格</h4>
        <div class="flex flex-wrap gap-2">
          ${VISUAL_STYLES.map(vs => html`
            <button
              key=${vs.key}
              class="px-3 py-2 rounded-lg text-xs transition border ${
                style?.visualStyle === vs.key
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-line bg-bg-800 text-gray-400 hover:border-accent/30'
              }"
              onClick=${() => onChange({ ...style, visualStyle: vs.key })}
            >
              ${vs.icon} ${vs.name}
            </button>
          `)}
        </div>
      </div>

      <div>
        <h4 class="text-xs font-semibold text-gray-300 mb-2">📝 文字风格</h4>
        <div class="flex flex-wrap gap-2">
          ${TEXT_STYLES.map(ts => html`
            <button
              key=${ts.key}
              class="px-3 py-2 rounded-lg text-xs transition border ${
                style?.textStyle === ts.key
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-line bg-bg-800 text-gray-400 hover:border-accent/30'
              }"
              onClick=${() => onChange({ ...style, textStyle: ts.key })}
              title=${ts.desc}
            >
              ${ts.name}
            </button>
          `)}
        </div>
      </div>

      <div>
        <h4 class="text-xs font-semibold text-gray-300 mb-2">📖 参考作品</h4>
        <input
          type="text"
          class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent"
          placeholder="如: 风格类似《银翼杀手》+《寄生兽》"
          value=${style?.referenceWorks || ''}
          onInput=${(e) => onChange({ ...style, referenceWorks: e.target.value })}
        />
      </div>
    </div>
  `;
}

export function LightReviewPanel({ reviewResult, onDismiss }) {
  if (!reviewResult || reviewResult.issues?.length === 0) return null;

  return html`
    <div class="mt-4 p-3 rounded-xl border ${
      reviewResult.passed ? 'border-amber-500/30 bg-amber-500/5' : 'border-rose-500/30 bg-rose-500/5'
    }">
      <div class="flex items-center justify-between mb-2">
        <h4 class="text-xs font-semibold ${
          reviewResult.passed ? 'text-amber-400' : 'text-rose-400'
        }">
          ${reviewResult.passed ? '⚠️ 建议改进' : '❌ 需要修正'}
        </h4>
        <button class="text-gray-500 hover:text-gray-300 text-xs" onClick=${onDismiss}>✕</button>
      </div>
      <ul class="space-y-1">
        ${reviewResult.issues.map((issue, i) => html`
          <li key=${i} class="text-[11px] flex items-start gap-1.5">
            <span class=${issue.severity === 'error' ? 'text-rose-400' : 'text-amber-400'}>
              ${issue.severity === 'error' ? '🔴' : '🟡'}
            </span>
            <span class="text-gray-300">${issue.message || issue.label}</span>
          </li>
        `)}
      </ul>
    </div>
  `;
}

export function ProgressOverview({ pipeline }) {
  const state = pipeline?.getState();

  if (!state) return null;

  return html`
    <div class="glass rounded-xl border border-accent/20 p-4">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-bold text-accent">⚡ V3.0 创作进度</h3>
        <span class="text-xs text-gray-400">${state.progress}%</span>
      </div>

      <div class="h-2 bg-bg-900 rounded-full overflow-hidden mb-3">
        <div
          class="h-full rounded-full bg-gradient-to-r from-accent via-purple-500 to-red-500 transition-all duration-500"
          style="width:${state.progress}%"
        ></div>
      </div>

      <div class="flex items-center gap-2 text-[10px] text-gray-500">
        <span>当前: ${state.currentStep?.icon} ${state.currentStep?.label}</span>
        <span>·</span>
        <span>${state.steps.length} 步</span>
        <span>·</span>
        <span>快照: ${state.snapshotCount}</span>
      </div>
    </div>
  `;
}
