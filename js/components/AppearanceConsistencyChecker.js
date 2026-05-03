import { html } from 'htm/preact';
import { useState, useEffect } from 'preact/hooks';
import {
  createCharacterTemplate,
  validateCharacterTemplate,
  checkAppearanceConsistency,
  extractTemplateFromCharacter,
  generateAppearancePrompt,
} from '../utils/characterTemplate.js';

function ConsistencyScoreRing({ score, size = 80 }) {
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const getColor = () => {
    if (score >= 90) return { stroke: '#10b981', text: 'text-emerald-400', bg: 'bg-emerald-500/10' };
    if (score >= 80) return { stroke: '#3b82f6', text: 'text-blue-400', bg: 'bg-blue-500/10' };
    if (score >= 60) return { stroke: '#f59e0b', text: 'text-amber-400', bg: 'bg-amber-500/10' };
    return { stroke: '#ef4444', text: 'text-rose-400', bg: 'bg-rose-500/10' };
  };

  const color = getColor();
  const scoreClass = `text-lg font-bold ${color.text}`;

  return html`
    <div class="relative inline-flex items-center justify-center" style="width:${size}px;height:${size}px">
      <svg width=${size} height=${size} viewBox="0 0 ${size} ${size}" class="transform -rotate-90">
        <circle
          cx=${size / 2}
          cy=${size / 2}
          r=${radius}
          fill="none"
          stroke="currentColor"
          stroke-width="6"
          class="text-bg-700"
        />
        <circle
          cx=${size / 2}
          cy=${size / 2}
          r=${radius}
          fill="none"
          stroke=${color.stroke}
          stroke-width="6"
          stroke-linecap="round"
          stroke-dasharray=${circumference}
          stroke-dashoffset=${offset}
          class="transition-all duration-700 ease-out"
        />
      </svg>
      <div class="absolute inset-0 flex flex-col items-center justify-center">
        <span class=${scoreClass}>${score}</span>
        <span class="text-[9px] text-gray-500">%</span>
      </div>
    </div>
  `;
}

function DetailItem({ detail }) {
  return html`
    <div class="flex items-center gap-2 py-1.5 px-2 rounded hover:bg-bg-800/50 transition">
      <span class="w-5 h-5 rounded-full flex items-center justify-center text-xs ${
        detail.match ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
      }">
        ${detail.match ? '✓' : '✕'}
      </span>
      <div class="flex-1 min-w-0">
        <div class="text-xs text-gray-300">${detail.label}</div>
        <div class="text-[10px] text-gray-500 truncate font-mono max-w-[150px]">
          ${Array.isArray(detail.values[0]) ? detail.values[0].join(', ') : String(detail.values[0] || '-')}
          →
          ${Array.isArray(detail.values[1]) ? detail.values[1].join(', ') : String(detail.values[1] || '-')}
        </div>
      </div>
      <span class="text-[10px] text-gray-600">×${detail.weight}</span>
    </div>
  `;
}

export function AppearanceConsistencyChecker({ characters, onFix, onApply }) {
  const [selectedChars, setSelectedChars] = useState([null, null]);
  const [result, setResult] = useState(null);
  const [templates, setTemplates] = useState({});
  const [activeTab, setActiveTab] = useState('check');

  const getTabClass = (tab) =>
    `flex-1 py-2 text-xs font-medium transition ${activeTab === tab ? 'text-accent border-b-2 border-accent' : 'text-gray-500 hover:text-gray-300'}`;

  useEffect(() => {
    if (!characters || characters.length === 0) return;

    const newTemplates = {};
    for (const char of characters) {
      newTemplates[char.id] = extractTemplateFromCharacter(char);
    }
    setTemplates(newTemplates);

    if (characters.length >= 2 && !selectedChars[0]) {
      setSelectedChars([characters[0].id, characters[1].id]);
    }
  }, [characters]);

  const handleCheck = () => {
    if (!selectedChars[0] || !selectedChars[1]) return;

    const template1 = templates[selectedChars[0]];
    const template2 = templates[selectedChars[1]];

    if (!template1 || !template2) return;

    const checkResult = checkAppearanceConsistency(template1, template2);
    setResult(checkResult);
  };

  const getCharById = (id) => characters?.find(c => c.id === id);

  return html`
    <div class="glass rounded-xl border border-line overflow-hidden">
      <div class="p-4 border-b border-line/50">
        <h3 class="text-sm font-bold text-gray-200 flex items-center gap-2">
          <span>🎭</span> 外貌一致性检查器
        </h3>
        <p class="text-[11px] text-gray-500 mt-1">比较两个角色的视觉特征，确保跨镜头一致性</p>
      </div>

      <div class="border-b border-line/50">
        <div class="flex">
          <button
            class=${getTabClass('check')}
            onClick=${() => setActiveTab('check')}
          >
            🔍 一致性检查
          </button>
          <button
            class=${getTabClass('templates')}
            onClick=${() => setActiveTab('templates')}
          >
            📋 角色模板
          </button>
          <button
            class=${getTabClass('prompt')}
            onClick=${() => setActiveTab('prompt')}
          >
            ✨ 一致性提示词
          </button>
        </div>
      </div>

      <div class="p-4">
        ${activeTab === 'check' ? html`
          <div class="space-y-4">
            <div class="grid grid-cols-2 gap-3">
              ${[0, 1].map(i => html`
                <div>
                  <label class="text-[11px] text-purple-400/50 mb-1 block">角色 ${i + 1}</label>
                  <select
                    class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent"
                    value=${selectedChars[i] || ''}
                    onChange=${(e) => {
                      const next = [...selectedChars];
                      next[i] = e.target.value;
                      setSelectedChars(next);
                      setResult(null);
                    }}
                  >
                    <option value="">选择角色...</option>
                    ${characters?.map(char => html`
                      <option key=${char.id} value=${char.id}>${char.name || char.character_tag}</option>
                    `)}
                  </select>
                </div>
              `)}
            </div>

            <button
              class="w-full py-2.5 rounded-lg bg-accent/10 hover:bg-accent/20 text-accent text-sm font-medium transition border border-accent/30 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick=${handleCheck}
              disabled={!selectedChars[0] || !selectedChars[1]}
            >
              🚀 开始检查
            </button>

            ${result ? html`
              <div class="mt-4 p-4 rounded-xl bg-bg-900/80 border border-line/50 space-y-4">
                <div class="flex items-center gap-4">
                  <${ConsistencyScoreRing} score=${result.score} size=${96} />
                  <div class="flex-1">
                    <div class="text-sm font-semibold ${result.isConsistent ? 'text-emerald-400' : 'text-rose-400'}">
                      ${result.isConsistent ? '✅ 通过一致性检查' : '⚠️ 存在一致性问题'}
                    </div>
                    <div class="text-[11px] text-gray-400 mt-1">${result.suggestion}</div>
                    <div class="text-[10px] text-gray-600 mt-1">阈值: ${result.threshold}% · 当前: ${result.score}%</div>
                  </div>
                </div>

                ${result.details?.length > 0 ? html`
                  <div>
                    <div class="text-xs font-semibold text-gray-300 mb-2">详细对比</div>
                    <div class="space-y-1 max-h-48 overflow-y-auto">
                      ${result.details.map((detail, i) => html`<${DetailItem} key=${i} detail=${detail} />`)}
                    </div>
                  </div>
                ` : null}

                ${!result.isConsistent ? html`
                  <div class="flex gap-2 pt-2 border-t border-line/50">
                    <button
                      class="flex-1 px-3 py-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs transition border border-amber-500/30"
                      onClick=${() => onFix?.(selectedChars, result)}
                    >
                      🔧 自动修复建议
                    </button>
                    <button
                      class="flex-1 px-3 py-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs transition border border-emerald-500/30"
                      onClick=${() => onApply?.(templates[selectedChars[0]], templates[selectedChars[1]])}
                    >
                      ✓ 应用最佳匹配
                    </button>
                  </div>
                ` : null}
              </div>
            ` : null}
          </div>
        ` : null}

        ${activeTab === 'templates' ? html`
          <div class="space-y-3 max-h-96 overflow-y-auto">
            ${Object.entries(templates).map(([charId, template]) => {
              const char = getCharById(charId);
              const validation = validateCharacterTemplate(template);

              return html`
                <div key=${charId} class="p-3 rounded-lg bg-bg-900/80 border border-line/50">
                  <div class="flex items-center justify-between mb-2">
                    <div class="text-sm font-semibold text-gray-200">${char?.name || char?.character_tag || 'Unknown'}</div>
                    <span class="text-[10px] ${validation.valid ? 'text-emerald-400' : 'text-amber-400'}">
                      ${validation.valid ? '✓ 有效' : '⚠ 需完善'}
                    </span>
                  </div>

                  <div class="grid grid-cols-2 gap-2 text-[11px] mb-2">
                    <div><span class="text-gray-500">脸型:</span> <span class="text-gray-300">${template.appearance?.face_shape || '-'}</span></div>
                    <div><span class="text-gray-500">发色:</span> <span class="text-gray-300">${template.appearance?.hair_color || '-'}</span></div>
                    <div><span class="text-gray-500">主色调:</span> <span class="text-gray-300">${template.visual_identity?.color_palette?.primary || '-'}</span></div>
                    <div><span class="text-gray-500">特征:</span> <span class="text-gray-300">${template.appearance?.distinctive_features?.length || 0} 个</span></div>
                  </div>

                  ${validation.warnings?.length > 0 ? html`
                    <div class="space-y-1 mt-2">
                      ${validation.warnings.map((w, i) => html`
                        <div key=${i} class="text-[10px] text-amber-400/70 flex items-start gap-1">
                          <span>⚠</span>
                          <span>${w}</span>
                        </div>
                      `)}
                    </div>
                  ` : null}
                </div>
              `;
            })}
          </div>
        ` : null}

        ${activeTab === 'prompt' ? html`
          <div class="space-y-3">
            <p class="text-xs text-gray-400">生成用于 AI 图像生成的角色一致性提示词，确保每次生成都保持相同的外观特征。</p>

            <select
              class="w-full bg-bg-900 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent"
              onChange=${(e) => {}}
            >
              <option value="">选择角色生成提示词...</option>
              ${characters?.map(char => html`
                <option key=${char.id} value=${char.id}>${char.name || char.character_tag}</option>
              `)}
            </select>

            <div class="p-3 rounded-lg bg-bg-900 border border-line">
              <div class="text-[11px] text-gray-500 mb-2">预览一致性提示词</div>
              <pre class="text-xs text-gray-300 whitespace-pre-wrap break-words font-mono leading-relaxed max-h-40 overflow-y-auto">
                ${selectedChars[0] && templates[selectedChars[0]]
                  ? generateAppearancePrompt(templates[selectedChars[0]])
                  : '请先选择一个角色'}
              </pre>
            </div>

            <button
              class="w-full py-2 rounded-lg bg-bg-700 hover:bg-bg-600 text-gray-300 text-xs transition border border-line"
              disabled={!selectedChars[0]}
            >
              📋 复制提示词到剪贴板
            </button>
          </div>
        ` : null}
      </div>
    </div>
  `;
}
