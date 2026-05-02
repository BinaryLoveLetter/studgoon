import { html } from 'htm/preact';
import { useState, useCallback } from 'preact/hooks';

export function CharacterBibleEditor({ bible, onSave, charName }) {
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState(bible || {});

  const handleFieldChange = useCallback((field, value) => {
    setDraft(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSave = useCallback(() => {
    onSave?.(draft);
    setEditing(null);
  }, [draft, onSave]);

  const fields = [
    { key: 'appearance', label: '外貌描述', placeholder: '身高、体型、发型、肤色、特征...', rows: 2 },
    { key: 'personality', label: '性格', placeholder: '核心性格特征...', rows: 1 },
    { key: 'clothingDaily', label: '日常服装', placeholder: '日常穿着描述...', rows: 1 },
    { key: 'clothingKey', label: '关键场景服装', placeholder: '重要场景的服装...', rows: 1 },
    { key: 'colorPrimary', label: '主色调', placeholder: '#8B0000', rows: 1 },
    { key: 'colorSecondary', label: '副色调', placeholder: '#1a1a2e', rows: 1 },
    { key: 'colorAccent', label: '强调色', placeholder: '#0ea5e9', rows: 1 },
    { key: 'visualFocus', label: '视觉焦点', placeholder: 'face / eyes / scar...', rows: 1 },
    { key: 'consistencyAnchor', label: '一致性锚点', placeholder: '跨镜头必须保持一致的特征...', rows: 2 },
    { key: 'speechStyle', label: '说话风格', placeholder: '口癖、语气...', rows: 1 },
    { key: 'coreDesire', label: '核心欲望', placeholder: '角色最想要什么...', rows: 1 },
    { key: 'fatalWeakness', label: '致命弱点', placeholder: '角色最大的弱点...', rows: 1 },
    { key: 'arcDirection', label: '成长方向', placeholder: '角色弧线走向...', rows: 1 },
    { key: 'aiPrompt', label: 'AI 提示词', placeholder: '生成该角色的英文提示词...', rows: 3 },
  ];

  const hasBible = bible && Object.values(bible).some(v => v && typeof v === 'string' && v.trim());

  return html`
    <div class="glass rounded-xl p-4 border border-line">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-semibold flex items-center gap-2">
          <span>📖</span>
          <span>角色圣经</span>
          ${hasBible
            ? html`<span class="text-[11px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400">已配置</span>`
            : html`<span class="text-[11px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400">未配置</span>`
          }
        </h3>
        ${editing
          ? html`<button class="px-3 py-1 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs transition" onClick=${handleSave}>保存</button>`
          : html`<button class="px-3 py-1 rounded-lg bg-bg-700 hover:bg-bg-600 text-xs text-gray-300 transition" onClick=${() => setEditing(true)}>编辑</button>`
        }
      </div>

      <div class="space-y-2">
        ${fields.map(f => {
          const value = draft[f.key] || '';
          const isEditing = editing === 'all';
          return html`
            <div class="flex items-start gap-2">
              <span class="text-[11px] text-gray-500 w-20 flex-shrink-0 pt-1 text-right">${f.label}</span>
              ${isEditing
                ? html`<textarea
                    class="flex-1 bg-bg-700 border border-line rounded px-2 py-1 text-[11px] text-gray-200 resize-none focus:outline-none focus:border-accent"
                    rows=${f.rows || 1}
                    placeholder=${f.placeholder}
                    value=${value}
                    onInput=${(e) => handleFieldChange(f.key, e.target.value)}
                  />`
                : html`<span class="text-[11px] text-gray-300 flex-1 ${value ? '' : 'text-gray-600 italic'}">${value || f.placeholder}</span>`
              }
            </div>
          `;
        })}
      </div>

      ${bible?.updatedAt
        ? html`<div class="text-[11px] text-gray-600 mt-2 text-right">上次更新: ${new Date(bible.updatedAt).toLocaleString('zh-CN')}</div>`
        : null
      }
    </div>
  `;
}

export function ConsistencyAnchorList({ anchors, onAdd, onRemove }) {
  const [newAnchor, setNewAnchor] = useState({ label: '', description: '', type: 'appearance' });

  const handleAdd = useCallback(() => {
    if (!newAnchor.description.trim()) return;
    onAdd?.(newAnchor);
    setNewAnchor({ label: '', description: '', type: 'appearance' });
  }, [newAnchor, onAdd]);

  return html`
    <div class="glass rounded-xl p-4 border border-line">
      <h3 class="text-sm font-semibold mb-3 flex items-center gap-2">
        <span>⚓</span>
        <span>一致性锚点</span>
        <span class="text-[11px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-400">${anchors?.length || 0}</span>
      </h3>

      ${anchors?.length > 0
        ? html`<div class="space-y-2 mb-3">
            ${anchors.map(a => html`
              <div class="flex items-center gap-2 bg-bg-800 rounded-lg px-3 py-2 border border-line/50">
                <span class="text-[11px] px-1.5 py-0.5 rounded ${a.type === 'appearance' ? 'bg-blue-500/20 text-blue-400' : a.type === 'clothing' ? 'bg-pink-500/20 text-pink-400' : 'bg-amber-500/20 text-amber-400'}">${a.type}</span>
                <span class="text-[11px] text-gray-300 flex-1">${a.description}</span>
                ${a.imageUrl ? html`<span class="text-[11px] text-violet-400">📷</span>` : null}
                <button class="text-gray-600 hover:text-rose-400 transition text-xs" onClick=${() => onRemove?.(a.id)}>✕</button>
              </div>
            `)}
          </div>`
        : html`<div class="text-xs text-gray-600 py-2 text-center mb-3">暂无锚点，添加一致性锚点确保角色跨镜头外观统一</div>`
      }

      <div class="flex gap-2">
        <select
          class="bg-bg-700 border border-line rounded px-2 py-1 text-[11px] text-gray-200"
          value=${newAnchor.type}
          onChange=${(e) => setNewAnchor(prev => ({ ...prev, type: e.target.value }))}
        >
          <option value="appearance">外貌</option>
          <option value="clothing">服装</option>
          <option value="accessory">配饰</option>
          <option value="expression">表情</option>
        </select>
        <input
          class="flex-1 bg-bg-700 border border-line rounded px-2 py-1 text-[11px] text-gray-200 focus:outline-none focus:border-accent"
          placeholder="描述一致性锚点..."
          value=${newAnchor.description}
          onInput=${(e) => setNewAnchor(prev => ({ ...prev, description: e.target.value }))}
        />
        <button
          class="px-3 py-1 rounded-lg bg-accent/20 hover:bg-accent/30 text-xs text-accent transition"
          onClick=${handleAdd}
        >+ 添加</button>
      </div>
    </div>
  `;
}

export function SeedLockBadge({ lockedSeed, onLock, onUnlock }) {
  return html`
    <div class="flex items-center gap-2">
      ${lockedSeed
        ? html`
          <span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 text-xs">
            🔒 Seed: ${String(lockedSeed).slice(0, 8)}...
          </span>
          <button class="text-xs text-gray-500 hover:text-rose-400 transition" onClick=${onUnlock}>解锁</button>
        `
        : html`
          <span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-bg-700 text-gray-500 text-xs">
            🔓 Seed 未锁定
          </span>
          <button class="text-xs text-accent hover:text-accent-hover transition" onClick=${onLock}>锁定当前</button>
        `
      }
    </div>
  `;
}
