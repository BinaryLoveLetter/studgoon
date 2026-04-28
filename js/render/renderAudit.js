import { isAuditMode, getAuditLogs, getLastCheckResult, runFullAudit, clearAuditLogs, toggleAuditMode } from '../audit.js';
import { getState, getCurrentProject } from '../state.js';

const $ = sel => document.querySelector(sel);

export function renderAuditPanel() {
  if (!isAuditMode()) {
    const panel = document.getElementById('auditPanel');
    if (panel) panel.remove();
    return;
  }

  let panel = document.getElementById('auditPanel');
  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'auditPanel';
    document.body.appendChild(panel);
  }

  const state = getState();
  const proj = getCurrentProject();
  const result = getLastCheckResult() || runFullAudit();
  const logs = getAuditLogs();

  const charCount = proj ? proj.characters.length : 0;
  const assetCount = proj ? proj.characters.reduce((s, c) => s + (c.assets?.length || 0), 0) : 0;
  const scriptCount = proj ? proj.scripts.length : 0;
  const sbCount = proj ? proj.storyboards.length : 0;
  const panelCount = proj ? proj.storyboards.reduce((s, sb) => s + (sb.panels?.length || 0), 0) : 0;

  const errorItems = result.errors.map(e =>
    `<div class="audit-entry audit-error">✗ ${escHtml(e.msg)}</div>`
  ).join('');

  const warnItems = result.warnings.slice(0, 10).map(w =>
    `<div class="audit-entry audit-warn">⚠ ${escHtml(w.msg)}</div>`
  ).join('');

  const logItems = logs.slice(0, 15).map(l => {
    const icon = l.success ? '✓' : '✗';
    const cls = l.success ? 'audit-log-ok' : 'audit-log-fail';
    const t = new Date(l.time);
    const ts = `${t.getHours().toString().padStart(2, '0')}:${t.getMinutes().toString().padStart(2, '0')}:${t.getSeconds().toString().padStart(2, '0')}`;
    return `<div class="audit-entry ${cls}">${icon} [${ts}] ${escHtml(l.action)} → ${escHtml(l.target)}</div>`;
  }).join('');

  panel.innerHTML = `
    <div class="audit-header">
      <span>🔍 审计面板</span>
      <div class="audit-header-actions">
        <button id="auditBtnRefresh" class="audit-btn">刷新检测</button>
        <button id="auditBtnClear" class="audit-btn">清除日志</button>
        <button id="auditBtnClose" class="audit-btn">关闭</button>
      </div>
    </div>
    <div class="audit-body">
      <div class="audit-section">
        <div class="audit-section-title">📊 当前项目状态</div>
        <div class="audit-stats">
          <div class="audit-stat-item">
            <span class="audit-stat-label">当前视图</span>
            <span class="audit-stat-value">${escHtml(state.currentView)}</span>
          </div>
          <div class="audit-stat-item">
            <span class="audit-stat-label">项目名</span>
            <span class="audit-stat-value">${escHtml(proj?.name || '无')}</span>
          </div>
          <div class="audit-stat-item">
            <span class="audit-stat-label">人物数</span>
            <span class="audit-stat-value">${charCount}</span>
          </div>
          <div class="audit-stat-item">
            <span class="audit-stat-label">资产数</span>
            <span class="audit-stat-value">${assetCount}</span>
          </div>
          <div class="audit-stat-item">
            <span class="audit-stat-label">剧本数</span>
            <span class="audit-stat-value">${scriptCount}</span>
          </div>
          <div class="audit-stat-item">
            <span class="audit-stat-label">分镜数</span>
            <span class="audit-stat-value">${sbCount} (${panelCount} 面板)</span>
          </div>
          <div class="audit-stat-item">
            <span class="audit-stat-label">存储占用</span>
            <span class="audit-stat-value">${result.stats.storageUsedKB || '?'} KB</span>
          </div>
        </div>
      </div>
      ${result.errors.length > 0 ? `
      <div class="audit-section">
        <div class="audit-section-title audit-title-error">❌ 错误 (${result.errors.length})</div>
        ${errorItems}
      </div>` : ''}
      ${result.warnings.length > 0 ? `
      <div class="audit-section">
        <div class="audit-section-title audit-title-warn">⚠️ 警告 (${result.warnings.length}${result.warnings.length > 10 ? '，显示前10条' : ''})</div>
        ${warnItems}
      </div>` : ''}
      ${result.errors.length === 0 && result.warnings.length === 0 ? `
      <div class="audit-section">
        <div class="audit-section-title audit-title-ok">✅ 数据一致性检查通过</div>
      </div>` : ''}
      <div class="audit-section">
        <div class="audit-section-title">📝 操作日志 (最近15条)</div>
        ${logItems || '<div class="audit-entry">暂无日志</div>'}
      </div>
    </div>
  `;

  document.getElementById('auditBtnRefresh')?.addEventListener('click', () => {
    runFullAudit();
    renderAuditPanel();
  });
  document.getElementById('auditBtnClear')?.addEventListener('click', () => {
    clearAuditLogs();
    renderAuditPanel();
  });
  document.getElementById('auditBtnClose')?.addEventListener('click', () => {
    toggleAuditMode();
    renderAuditPanel();
  });
}

function escHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
