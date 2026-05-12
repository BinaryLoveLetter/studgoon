import { escapeHtml } from '../utils.js';

function getAgentState(project = {}) {
  return project.shortDramaAgent || {};
}

function selected(value, expected) {
  return String(value || '') === String(expected) ? 'selected' : '';
}

function resultSummary(result = {}) {
  const beatSheet = result.beatSheet || {};
  const script = result.script || {};
  const storyboard = result.storyboard || {};
  const episodes = script.episodes || [];
  const panels = storyboard.panels || [];
  const scenes = episodes.reduce((sum, episode) => sum + (episode.scenes?.length || 0), 0);
  return {
    beats: beatSheet.beats?.length || 0,
    characters: beatSheet.characters?.length || 0,
    episodes: result.summary?.episodes || episodes.length || 0,
    scenes,
    panels: result.summary?.panels || panels.length || 0,
    style: result.summary?.style || beatSheet.style || {},
  };
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString();
}

function renderProjectImportBox(projectImport, disabled = false) {
  const counts = projectImport?.counts || {};
  const queue = projectImport?.queue || {};
  const queueBefore = queue.before || {};
  const importedAt = formatDate(projectImport?.importedAt);
  const hasImported = !!projectImport?.importedAt;
  const queueText = queue.queuedAt
    ? ` · 已入队 ${queue.queued || 0}/${queueBefore.total || 0} 个分镜${queueBefore.blocked ? ` · 阻塞 ${queueBefore.blocked}` : ''}`
    : '';
  return `
    <div data-short-drama-agent-import="${hasImported ? 'ready' : 'idle'}" class="rounded-lg border border-line/40 bg-bg-800/25 px-3 py-3">
      <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div class="min-w-0">
          <div class="text-xs font-semibold text-gray-200">${hasImported ? '已转入项目数据' : '可转入项目数据'}</div>
          <div class="mt-1 text-[10px] text-gray-500">
            ${hasImported
              ? `场景 ${counts.scenesCreated || 0} · 分镜 ${counts.panelsCreated || 0} · 资产任务 ${counts.assetsCreated || 0}${queueText}${importedAt ? ` · ${escapeHtml(importedAt)}` : ''}`
              : '生成角色、剧本、分镜和待生图资产任务，供后续批量出图使用。'}
          </div>
        </div>
        <button id="btnImportShortDramaAgentToProject" class="shrink-0 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-50" ${disabled ? 'disabled' : ''}>
          ${hasImported ? '重新转入项目' : '转入项目'}
        </button>
      </div>
    </div>
  `;
}

export function renderShortDramaAgentResult(result = {}) {
  const beatSheet = result.beatSheet || {};
  const script = result.script || {};
  const storyboard = result.storyboard || {};
  const beats = beatSheet.beats || [];
  const episodes = script.episodes || [];
  const panels = storyboard.panels || [];
  const characters = beatSheet.characters || [];
  const summary = resultSummary(result);
  const style = summary.style || {};

  const beatRows = beats.slice(0, 8).map((beat, index) => `
    <div data-short-drama-agent-beat="${escapeHtml(String(beat.id || index + 1))}" class="flex items-start gap-2 py-1.5 ${index === 0 ? '' : 'border-t border-line/30'}">
      <span class="mt-0.5 text-xs font-bold text-accent">#${escapeHtml(String(beat.id || index + 1))}</span>
      <div class="min-w-0">
        <div class="text-xs font-medium text-gray-200">${escapeHtml(beat.title || `第${index + 1}集`)} <span class="text-[10px] text-gray-500">${escapeHtml([beat.emotion, beat.type].filter(Boolean).join(' · '))}</span></div>
        <div class="mt-0.5 line-clamp-2 text-[10px] text-gray-500">${escapeHtml(beat.description || '')}</div>
      </div>
    </div>
  `).join('');

  const characterTags = characters.slice(0, 8).map(character => `
    <span data-short-drama-agent-character="${escapeHtml(character.name || '')}" class="rounded-full border border-accent/20 bg-accent/5 px-2.5 py-1 text-[10px] text-gray-300">${escapeHtml(character.name || '角色')} ${character.role ? `(${escapeHtml(character.role)})` : ''}</span>
  `).join('');

  const episodeRows = episodes.slice(0, 5).map(episode => `
    <div data-short-drama-agent-episode="${escapeHtml(String(episode.episodeId || ''))}" class="flex items-center justify-between gap-3 rounded-lg border border-line/30 bg-bg-800/20 px-3 py-2">
      <span class="truncate text-[11px] text-gray-200">${escapeHtml(episode.title || `第${episode.episodeId || '?'}集`)}</span>
      <span class="shrink-0 text-[10px] text-gray-500">${episode.scenes?.length || 0} 场</span>
    </div>
  `).join('');

  const panelRows = panels.slice(0, 5).map(panel => `
    <div data-short-drama-agent-panel-row="${escapeHtml(String(panel.order || ''))}" class="rounded-lg border border-line/30 bg-bg-800/20 px-3 py-2">
      <div class="flex items-center justify-between gap-3">
        <span class="text-[11px] font-medium text-gray-200">分镜 ${escapeHtml(String(panel.order || ''))}</span>
        <span class="text-[10px] text-gray-500">${escapeHtml(panel.sceneType || panel.sceneId || '镜头')}</span>
      </div>
      <div class="mt-1 line-clamp-2 text-[10px] leading-relaxed text-gray-500">${escapeHtml(panel.prompt || panel.visualDescription || '')}</div>
    </div>
  `).join('');

  return `
    <div data-short-drama-agent-result="ready" class="space-y-3">
      <div class="grid grid-cols-2 gap-2 md:grid-cols-4">
        <div class="rounded-lg border border-line/40 bg-bg-800/30 px-3 py-2">
          <div class="text-[10px] text-gray-500">集数</div>
          <div class="text-lg font-bold text-gray-100">${summary.episodes}</div>
        </div>
        <div class="rounded-lg border border-line/40 bg-bg-800/30 px-3 py-2">
          <div class="text-[10px] text-gray-500">角色</div>
          <div class="text-lg font-bold text-gray-100">${summary.characters}</div>
        </div>
        <div class="rounded-lg border border-line/40 bg-bg-800/30 px-3 py-2">
          <div class="text-[10px] text-gray-500">场景</div>
          <div class="text-lg font-bold text-gray-100">${summary.scenes}</div>
        </div>
        <div class="rounded-lg border border-line/40 bg-bg-800/30 px-3 py-2">
          <div class="text-[10px] text-gray-500">分镜</div>
          <div class="text-lg font-bold text-accent">${summary.panels}</div>
        </div>
      </div>

      ${style.mood || style.palette || style.lighting ? `
        <div class="flex flex-wrap gap-1.5">
          ${[style.mood, style.palette, style.lighting].filter(Boolean).map(item => `<span class="rounded-full bg-bg-700 px-2 py-0.5 text-[10px] text-gray-400">${escapeHtml(item)}</span>`).join('')}
        </div>
      ` : ''}

      ${characterTags ? `<div class="flex flex-wrap gap-1.5">${characterTags}</div>` : ''}

      <details open class="rounded-lg border border-line/30 bg-bg-900/30 p-3">
        <summary class="cursor-pointer text-xs font-semibold text-gray-300">节拍表 (${summary.beats})</summary>
        <div class="mt-2">${beatRows || '<div class="text-[10px] text-gray-500">暂无节拍数据</div>'}</div>
      </details>

      <details class="rounded-lg border border-line/30 bg-bg-900/30 p-3">
        <summary class="cursor-pointer text-xs font-semibold text-gray-300">剧本 (${summary.episodes} 集)</summary>
        <div class="mt-2 space-y-1.5">${episodeRows || '<div class="text-[10px] text-gray-500">暂无剧本数据</div>'}</div>
      </details>

      <details class="rounded-lg border border-line/30 bg-bg-900/30 p-3">
        <summary class="cursor-pointer text-xs font-semibold text-gray-300">分镜 (${summary.panels} 格)</summary>
        <div class="mt-2 space-y-1.5">${panelRows || '<div class="text-[10px] text-gray-500">暂无分镜数据</div>'}</div>
      </details>
    </div>
  `;
}

export function renderShortDramaAgentPanel(project = {}) {
  const agentState = getAgentState(project);
  const config = agentState.config || {};
  const result = agentState.result || null;
  const status = agentState.status || 'idle';
  const concept = agentState.concept || project.desc || '';
  const projectImport = agentState.projectImport || null;
  const statusLabel = {
    idle: '待创作',
    running: '运行中',
    ready: '已生成',
    error: '失败',
  }[status] || '待创作';

  return `
    <section data-short-drama-agent-panel="${escapeHtml(status)}" class="mt-6 rounded-lg border border-line bg-bg-900/40 p-4">
      <div class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="text-sm font-semibold text-gray-100">短剧 Agent 引擎</h3>
            <span data-short-drama-agent-status="${escapeHtml(status)}" class="rounded-full border border-accent/25 bg-accent/10 px-2 py-0.5 text-[10px] text-accent">${statusLabel}</span>
          </div>
          <p class="mt-1 text-[11px] leading-relaxed text-gray-500">导演定位、剧本结构和分镜草案会保存到当前项目。</p>
        </div>
        ${agentState.generatedAt ? `<div class="text-[10px] text-gray-500">最近生成：${escapeHtml(new Date(agentState.generatedAt).toLocaleString())}</div>` : ''}
      </div>

      <div class="mt-4 space-y-3">
        <textarea id="shortDramaConceptInput" rows="3" placeholder="输入一句短剧创意或客户需求"
          class="w-full resize-y rounded-lg border border-line/60 bg-bg-900/60 px-3 py-2 text-sm text-gray-200 placeholder-gray-600 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/20">${escapeHtml(concept)}</textarea>

        <div class="flex flex-wrap items-center gap-3">
          <label class="flex items-center gap-1.5 text-[10px] text-gray-500">
            类型
            <select id="shortDramaGenre" class="rounded-lg border border-line/50 bg-bg-800 px-2 py-1.5 text-xs text-gray-300 focus:border-accent focus:outline-none">
              <option value="都市甜宠" ${selected(config.genre || '都市甜宠', '都市甜宠')}>都市甜宠</option>
              <option value="古装仙侠" ${selected(config.genre, '古装仙侠')}>古装仙侠</option>
              <option value="校园青春" ${selected(config.genre, '校园青春')}>校园青春</option>
              <option value="悬疑推理" ${selected(config.genre, '悬疑推理')}>悬疑推理</option>
              <option value="奇幻冒险" ${selected(config.genre, '奇幻冒险')}>奇幻冒险</option>
              <option value="科幻未来" ${selected(config.genre, '科幻未来')}>科幻未来</option>
            </select>
          </label>

          <label class="flex items-center gap-1.5 text-[10px] text-gray-500">
            集数
            <select id="shortDramaEpCount" class="rounded-lg border border-line/50 bg-bg-800 px-2 py-1.5 text-xs text-gray-300 focus:border-accent focus:outline-none">
              ${[3, 5, 7, 10].map(count => `<option value="${count}" ${selected(config.episodeCount || 5, count)}>${count} 集</option>`).join('')}
            </select>
          </label>

          <button id="btnRunShortDramaPipeline" class="ml-auto rounded-lg border border-accent/30 bg-accent/15 px-4 py-2 text-xs font-semibold text-accent transition hover:bg-accent/25 disabled:cursor-not-allowed disabled:opacity-50" ${status === 'running' ? 'disabled' : ''}>
            一键创作
          </button>
        </div>

        <div id="shortDramaProgressBox" class="${status === 'running' ? '' : 'hidden'} rounded-lg border border-line/40 bg-bg-900/40 p-3">
          <div class="text-xs text-accent">运行中</div>
        </div>

        ${agentState.error ? `<div data-short-drama-agent-error class="rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300">${escapeHtml(agentState.error)}</div>` : ''}

        ${result ? renderProjectImportBox(projectImport, status === 'running') : ''}

        <div id="shortDramaResultBox" class="mt-3">
          ${result ? renderShortDramaAgentResult(result) : '<div class="rounded-lg border border-line/40 bg-bg-800/20 px-3 py-4 text-center text-[11px] text-gray-500">暂无 Agent 结果。</div>'}
        </div>
      </div>
    </section>
  `;
}
