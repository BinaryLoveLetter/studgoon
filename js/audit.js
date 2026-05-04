const AUDIT_LOG_KEY = 'studgoon_audit_log';
const MAX_LOG_ENTRIES = 50;

let auditMode = false;
let lastCheckResult = null;

let _stateCache = null;
import('./state.js').then(mod => { _stateCache = mod; }).catch(() => {});

export function isAuditMode() {
  return auditMode;
}

export function toggleAuditMode() {
  auditMode = !auditMode;
  auditLog('审计模式', auditMode ? '已开启' : '已关闭', true);
  return auditMode;
}

export function auditLog(action, target, success) {
  const entry = {
    time: Date.now(),
    action,
    target: String(target || ''),
    success: !!success,
  };
  const logs = loadLogs();
  logs.unshift(entry);
  if (logs.length > MAX_LOG_ENTRIES) logs.length = MAX_LOG_ENTRIES;
  try {
    localStorage.setItem(AUDIT_LOG_KEY, JSON.stringify(logs));
  } catch {}
  if (!success) {
    console.warn(`[审计错误] ${action} → ${target}`);
  }
}

export function getAuditLogs() {
  return loadLogs();
}

function loadLogs() {
  try {
    const raw = localStorage.getItem(AUDIT_LOG_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function clearAuditLogs() {
  localStorage.removeItem(AUDIT_LOG_KEY);
}

export function runFullAudit() {
  const { getData, getState, getCurrentProject } = _stateCache || {};
  if (!getData || !getState) return { timestamp: Date.now(), errors: [{ type: 'STATE_NOT_READY', msg: '状态模块未加载' }], warnings: [], info: [], stats: {} };
  const data = getData();
  const state = getState();
  const results = {
    timestamp: Date.now(),
    errors: [],
    warnings: [],
    info: [],
    stats: {},
  };

  if (!data || !data.projects) {
    results.errors.push({ type: 'DATA_LOAD', msg: '项目数据无法加载' });
    lastCheckResult = results;
    return results;
  }

  results.stats.projectCount = data.projects.length;
  results.stats.currentProjectId = state.currentProjectId;

  let totalChars = 0;
  let totalAssets = 0;
  let totalScripts = 0;
  let totalStoryboards = 0;
  let totalPanels = 0;

  for (const proj of data.projects) {
    const projLabel = `项目「${proj.name || proj.id}」`;

    if (!proj.id) {
      results.errors.push({ type: 'MISSING_ID', msg: `${projLabel} 缺少项目 ID` });
    }

    if (!proj.characters) proj.characters = [];
    if (!proj.scripts) proj.scripts = [];
    if (!proj.storyboards) proj.storyboards = [];

    totalChars += proj.characters.length;
    totalScripts += proj.scripts.length;
    totalStoryboards += proj.storyboards.length;

    const charIdSet = new Set(proj.characters.map(c => c.id));
    const assetIdSet = new Set();
    for (const ch of proj.characters) {
      if (!ch.id) {
        results.errors.push({ type: 'MISSING_CHAR_ID', msg: `${projLabel} 有人物缺少 ID` });
      }
      if (!ch.assets) ch.assets = [];
      totalAssets += ch.assets.length;
      for (const asset of ch.assets) {
        if (!asset.id) {
          results.errors.push({ type: 'MISSING_ASSET_ID', msg: `${projLabel} 人物「${ch.name}」有资产缺少 ID` });
        }
        assetIdSet.add(asset.id);
      }
    }

    for (const script of proj.scripts) {
      if (!script.id) {
        results.errors.push({ type: 'MISSING_SCRIPT_ID', msg: `${projLabel} 有剧本缺少 ID` });
      }
      if (!script.scenes) script.scenes = [];
      for (const scene of script.scenes) {
        if (scene.characters && Array.isArray(scene.characters)) {
          for (const charRef of scene.characters) {
            if (charRef && !charIdSet.has(charRef)) {
              results.warnings.push({ type: 'DANGLING_SCENE_CHAR', msg: `${projLabel} 剧本「${script.title}」场景「${scene.location}」引用了不存在的人物 ID: ${charRef}` });
            }
          }
        }
        if (scene.dialogues && Array.isArray(scene.dialogues)) {
          for (const dlg of scene.dialogues) {
            if (dlg.characterId && !charIdSet.has(dlg.characterId)) {
              results.warnings.push({ type: 'DANGLING_DIALOGUE_CHAR', msg: `${projLabel} 对话引用了不存在的人物 ID: ${dlg.characterId}` });
            }
          }
        }
      }
    }

    for (const sb of proj.storyboards) {
      if (!sb.id) {
        results.errors.push({ type: 'MISSING_SB_ID', msg: `${projLabel} 有分镜缺少 ID` });
      }
      if (sb.scriptId) {
        const scriptExists = proj.scripts.some(s => s.id === sb.scriptId);
        if (!scriptExists) {
          results.warnings.push({ type: 'DANGLING_SB_SCRIPT', msg: `${projLabel} 分镜引用了不存在的剧本 ID: ${sb.scriptId}` });
        }
      }
      if (!sb.panels) sb.panels = [];
      totalPanels += sb.panels.length;
      for (const panel of sb.panels) {
        if (panel.characterIds && Array.isArray(panel.characterIds)) {
          for (const cid of panel.characterIds) {
            if (cid && !charIdSet.has(cid)) {
              results.warnings.push({ type: 'DANGLING_PANEL_CHAR', msg: `${projLabel} 分镜面板引用了不存在的人物 ID: ${cid}` });
            }
          }
        }
        if (panel.assetIds && Array.isArray(panel.assetIds)) {
          for (const aid of panel.assetIds) {
            if (aid && !assetIdSet.has(aid)) {
              results.warnings.push({ type: 'DANGLING_PANEL_ASSET', msg: `${projLabel} 分镜面板引用了不存在的资产 ID: ${aid}` });
            }
          }
        }
        if (panel.sceneId && sb.scriptId) {
          const script = proj.scripts.find(s => s.id === sb.scriptId);
          if (script && !script.scenes.some(sc => sc.id === panel.sceneId)) {
            results.warnings.push({ type: 'DANGLING_PANEL_SCENE', msg: `${projLabel} 分镜面板引用了不存在的场景 ID: ${panel.sceneId}` });
          }
        }
      }
    }

    if (proj.episodes && proj.episodes.length > 0) {
      for (const ep of proj.episodes) {
        if (ep.scriptId) {
          const scriptExists = proj.scripts.some(s => s.id === ep.scriptId);
          if (!scriptExists) {
            results.warnings.push({ type: 'DANGLING_EP_SCRIPT', msg: `${projLabel} 剧集「${ep.title || ep.id}」引用了不存在的剧本 ID: ${ep.scriptId}` });
          }
        }
      }
    }
  }

  if (state.currentProjectId && !data.projects.some(p => p.id === state.currentProjectId)) {
    results.errors.push({ type: 'INVALID_CURRENT_PROJECT', msg: `当前项目 ID「${state.currentProjectId}」在项目列表中不存在` });
  }

  if (state.currentCharId) {
    const proj = getCurrentProject();
    if (proj && !proj.characters.some(c => c.id === state.currentCharId)) {
      results.warnings.push({ type: 'INVALID_CURRENT_CHAR', msg: `当前人物 ID「${state.currentCharId}」在当前项目中不存在` });
    }
  }

  const storageUsed = estimateStorageUsage();
  results.stats.storageUsedKB = storageUsed;
  if (storageUsed > 4000) {
    results.warnings.push({ type: 'STORAGE_HIGH', msg: `localStorage 使用量较高: ${storageUsed} KB，建议导出备份并清理` });
  }

  results.stats.totalChars = totalChars;
  results.stats.totalAssets = totalAssets;
  results.stats.totalScripts = totalScripts;
  results.stats.totalStoryboards = totalStoryboards;
  results.stats.totalPanels = totalPanels;

  results.info.push({ type: 'AUDIT_COMPLETE', msg: `审计完成: ${results.errors.length} 错误, ${results.warnings.length} 警告` });

  auditLog('全量审计', `错误=${results.errors.length} 警告=${results.warnings.length}`, results.errors.length === 0);

  lastCheckResult = results;
  return results;
}

export function getLastCheckResult() {
  return lastCheckResult;
}

function estimateStorageUsage() {
  let total = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('studgoon_')) {
        const val = localStorage.getItem(key) || '';
        total += key.length + val.length;
      }
    }
  } catch {}
  return Math.round(total / 1024);
}

export function quickHealthCheck() {
  const { getData, getState, getCurrentProject } = _stateCache || {};
  if (!getData || !getState) return ['状态模块未加载'];
  const data = getData();
  const state = getState();
  const issues = [];

  if (!data || !data.projects || data.projects.length === 0) {
    issues.push('没有项目数据');
    return issues;
  }

  const proj = getCurrentProject();
  if (!proj) {
    issues.push('当前项目不存在');
    return issues;
  }

  const charIdSet = new Set(proj.characters.map(c => c.id));
  for (const script of proj.scripts || []) {
    for (const scene of script.scenes || []) {
      if (scene.characters) {
        for (const cid of scene.characters) {
          if (cid && !charIdSet.has(cid)) {
            issues.push(`场景「${scene.location}」引用了不存在的人物`);
          }
        }
      }
    }
  }

  if (state.currentCharId && !charIdSet.has(state.currentCharId)) {
    issues.push('当前选中人物不存在');
  }

  return issues;
}
