import { runShortDramaPipeline } from '../agents/index.js';
import { evaluateShortDramaAgentQuality } from '../agents/shortDramaAgentQuality.js';
import { importShortDramaAgentToProject } from '../agents/shortDramaProjectAdapter.js';
import { getCurrentProject, getData, getState } from '../state.js';
import { saveData } from '../data.js';
import {
  getTaskQueue,
  preflightStoryboardGeneration,
  queueStoryboardGeneration,
  waitForTaskQueueIdle,
  batchGenerateFromProject,
  batchGenerateFromStoryboard,
  getPipelineStatus,
} from '../automation.js';
import { composeVideo, exportProjectAsVideoViaBackend } from '../compose.js';
import { evaluateProductionQuality } from './ProductionQualityGate.js';
import { evaluateProductionDelivery } from './ProductionDeliveryCheck.js';
import { evaluateProductionReadiness } from './ProductionReadinessReport.js';
import { ensureProductionComicDelivery } from './ProductionComicDelivery.js';
import { getProgressMonitor } from '../utils/progressMonitor.js';
import { evaluateCharacterConsistency } from './CharacterConsistencyGate.js';

export const FULL_PIPELINE_STAGES = [
  { key: 'agent_generate', label: 'Agent 生成', icon: '🤖' },
  { key: 'agent_quality', label: '产物质检', icon: '🔍' },
  { key: 'project_import', label: '导入项目', icon: '📥' },
  { key: 'preflight', label: '分镜预检', icon: '📋' },
  { key: 'batch_generate', label: '批量生图', icon: '🎨' },
  { key: 'compose', label: '合成导出', icon: '🎬' },
  { key: 'final_check', label: '交付终检', icon: '✅' },
  { key: 'export', label: '下载交付', icon: '📦' },
];

const PIPELINE_STATE_KEY = 'studgoon_production_pipeline';

function savePipelineState(state) {
  try {
    localStorage.setItem(PIPELINE_STATE_KEY, JSON.stringify(state));
  } catch (_) { }
}

function loadPipelineState() {
  try {
    const raw = localStorage.getItem(PIPELINE_STATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) { return null; }
}

function clearPipelineState() {
  try {
    localStorage.removeItem(PIPELINE_STATE_KEY);
  } catch (_) { }
}

function buildStageResult(stage, status, data = {}, error = null) {
  return {
    stage,
    status,
    startedAt: data.startedAt || new Date().toISOString(),
    finishedAt: status === 'done' || status === 'failed' || status === 'skipped'
      ? new Date().toISOString() : null,
    data,
    error: error ? { message: error.message, stack: error.stack } : null,
  };
}

function calculateProgress(stageIndex, subProgress = 0) {
  const total = FULL_PIPELINE_STAGES.length;
  const base = Math.round((stageIndex / total) * 100);
  const step = Math.round(100 / total);
  return Math.min(99, base + Math.round(subProgress * step / 100));
}

export async function runFullProductionPipeline(concept, config = {}, onProgress = null) {
  if (!concept || !concept.trim()) throw new Error('请输入故事概念');
  const pipelineId = 'pp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  const stages = {};

  const notify = (stageKey, status, message, progress, data = {}) => {
    const payload = {
      stage: stageKey,
      status,
      message,
      progress,
      data,
      pipelineId,
    };
    if (onProgress) onProgress(payload);
    // Also publish to ProgressMonitor for real-time subscribers (Phase 8)
    try {
      getProgressMonitor().dispatchLocal({ type: 'pipeline_progress', ...payload, ts: Date.now() });
    } catch (_) { /* monitor not initialized yet */ }
  };

  savePipelineState({ pipelineId, startedAt: new Date().toISOString(), stages: {}, concept, config });

  try {
    const stagesList = FULL_PIPELINE_STAGES;
    const project = getCurrentProject();
    if (!project) throw new Error('请先选择或创建项目');

    // ---- Stage 1: Agent 生成 ----
    const s1 = stagesList[0];
    notify(s1.key, 'running', '正在运行 Mini-Agent 三级流水线...', 2);
    let agentResult;
    try {
      agentResult = await runShortDramaPipeline(concept, config, (stage, data) => {
        const subMap = { 'director:start': 5, 'director:done': 15, 'writer:start': 20,
          'writer:done': 35, 'storyboard:start': 40, 'storyboard:done': 55 };
        const sub = subMap[stage] || 30;
        notify(s1.key, 'running', `Agent ${stage}`, calculateProgress(0, sub), data);
      });
    } catch (err) {
      stages[s1.key] = buildStageResult(s1.key, 'failed', {}, err);
      notify(s1.key, 'failed', `Agent 生成失败：${err.message}`, calculateProgress(0));
      return { success: false, pipelineId, stages, error: err.message };
    }
    stages[s1.key] = buildStageResult(s1.key, 'done', {
      episodes: agentResult.summary?.episodes || 0,
      characters: agentResult.summary?.characters || 0,
      panels: agentResult.summary?.panels || 0,
      style: agentResult.summary?.style || null,
    });
    notify(s1.key, 'done', `Agent 生成完成：${agentResult.summary?.episodes || 0}集 ${agentResult.summary?.characters || 0}角色 ${agentResult.summary?.panels || 0}分镜`, calculateProgress(0, 100));

    // ---- Stage 2: 产物质检 ----
    const s2 = stagesList[1];
    notify(s2.key, 'running', '正在评估 Agent 产物质量...', calculateProgress(1));
    let qualityReport;
    try {
      qualityReport = evaluateShortDramaAgentQuality(agentResult);
    } catch (err) {
      qualityReport = { ready: false, score: 0, sections: [], blockingIssues: [err.message], importGate: { allowed: false, message: err.message } };
    }
    stages[s2.key] = buildStageResult(s2.key, 'done', { score: qualityReport.score, ready: qualityReport.ready,
      blockingCount: qualityReport.blockingIssues?.length || 0, warningCount: qualityReport.warnings?.length || 0,
      importAllowed: qualityReport.importGate?.allowed !== false });
    const s2Msg = qualityReport.importGate?.allowed !== false
      ? `产物质检通过（${qualityReport.score}分）`
      : `产物质检未通过：${qualityReport.importGate?.message || '存在阻塞项'}`;
    notify(s2.key, qualityReport.importGate?.allowed !== false ? 'done' : 'warn', s2Msg, calculateProgress(1, 100));

    // Phase 9: Cross-character consistency check (non-blocking)
    let charConsistency = null;
    if (project.characters?.length >= 2) {
      try {
        charConsistency = evaluateCharacterConsistency(project.characters);
        if (!charConsistency.passed) {
          notify(s2.key, 'warn', `角色一致性: ${charConsistency.summary}`, calculateProgress(1, 100));
        }
      } catch (_) { /* non-blocking */ }
    }

    // ---- Stage 3: 导入项目 ----
    const s3 = stagesList[2];
    notify(s3.key, 'running', '正在将 Agent 结果导入项目...', calculateProgress(2));
    let importSummary;
    try {
      const agentState = { result: agentResult, concept, config, qualityReport };
      importSummary = importShortDramaAgentToProject(project, agentState, {
        qualityReport,
        enforceQualityGate: config.enforceQualityGate !== false,
      });
      saveData(getData());
    } catch (err) {
      if (err.qualityReport && config.enforceQualityGate !== false) {
        stages[s3.key] = buildStageResult(s3.key, 'failed', {}, err);
        notify(s3.key, 'failed', `导入被闸门阻断：${err.message}`, calculateProgress(2));
        return { success: false, pipelineId, stages, error: err.message, qualityReport: err.qualityReport };
      }
      stages[s3.key] = buildStageResult(s3.key, 'failed', {}, err);
      notify(s3.key, 'failed', `导入失败：${err.message}`, calculateProgress(2));
      return { success: false, pipelineId, stages, error: err.message };
    }
    stages[s3.key] = buildStageResult(s3.key, 'done', importSummary?.counts || {});
    notify(s3.key, 'done', `导入完成：${importSummary?.counts?.charactersCreated || 0}角色 ${importSummary?.counts?.scenesCreated || 0}场景 ${importSummary?.counts?.panelsCreated || 0}分镜`, calculateProgress(2, 100));

    // ---- Stage 4: 分镜预检 ----
    const s4 = stagesList[3];
    notify(s4.key, 'running', '正在预检分镜生成条件...', calculateProgress(3));
    const preflight = preflightStoryboardGeneration(project);
    stages[s4.key] = buildStageResult(s4.key, 'done', preflight);
    const preflightMsg = preflight.blocked > 0
      ? `预检完成：${preflight.ready}就绪 ${preflight.blocked}阻塞 ${preflight.missingPrompt || 0}缺prompt`
      : `预检完成：${preflight.ready}个分镜就绪`;
    notify(s4.key, preflight.blocked > 0 ? 'warn' : 'done', preflightMsg, calculateProgress(3, 100));

    // ---- Stage 5: 批量生图 ----
    const s5 = stagesList[4];
    if (preflight.ready > 0) {
      notify(s5.key, 'running', '正在提交批量生图任务...', calculateProgress(4));
      const charQueued = batchGenerateFromProject();
      const panelQueued = batchGenerateFromStoryboard();
      const totalQueued = charQueued + panelQueued;

      if (totalQueued > 0) {
        notify(s5.key, 'running', `已提交 ${totalQueued} 个生图任务，等待完成...`, calculateProgress(4, 10));
        const queueStatus = await waitForTaskQueueIdle({
          timeoutMs: config.queueTimeoutMs || 60 * 60 * 1000,
          onProgress: (status) => {
            const done = status.completed || 0;
            const total = done + (status.pending || 0) + (status.running || 0) + (status.failed || 0);
            const sub = total > 0 ? Math.round(done / total * 100) : 50;
            const cur = status.currentTask;
            const curInfo = cur ? ` ${cur.type || ''}${cur.progress ? ` ${cur.progress}%` : ''}${cur.retryCount ? ` (重试${cur.retryCount})` : ''}` : '';
            notify(s5.key, 'running',
              `生图进度：${done}/${total} 完成${status.failed ? ` ${status.failed}失败` : ''}${curInfo}`,
              calculateProgress(4, Math.max(10, sub)));
          },
        });
        stages[s5.key] = buildStageResult(s5.key, 'done', {
          queued: totalQueued,
          completed: queueStatus.completed || 0,
          failed: queueStatus.failed || 0,
        });
        notify(s5.key, 'done',
          `批量生图完成：${queueStatus.completed || 0}成功 ${queueStatus.failed || 0}失败`,
          calculateProgress(4, 100));
      } else {
        stages[s5.key] = buildStageResult(s5.key, 'skipped', { reason: '没有待生成任务' });
        notify(s5.key, 'skipped', '没有待生成的素材任务', calculateProgress(4, 100));
      }
    } else {
      stages[s5.key] = buildStageResult(s5.key, 'skipped', { reason: `预检无就绪分镜（${preflight.ready}就绪 ${preflight.blocked}阻塞）` });
      notify(s5.key, 'skipped', `跳过批量生图：${preflight.ready}就绪 ${preflight.blocked}阻塞`, calculateProgress(4, 100));
    }

    // ---- Stage 6: 合成导出 ----
    const s6 = stagesList[5];
    notify(s6.key, 'running', '正在合成视频...', calculateProgress(5));
    let composeResult = null;
    try {
      composeResult = await composeVideo(project.id, (msg, pct) => {
        notify(s6.key, 'running', `合成：${msg}`, calculateProgress(5, Math.min(90, pct || 40)));
      });
    } catch (err) {
      stages[s6.key] = buildStageResult(s6.key, 'warn', { message: err.message }, err);
      notify(s6.key, 'warn', `合成失败（需后端）：${err.message}`, calculateProgress(5, 100));
    }

    if (composeResult) {
      stages[s6.key] = buildStageResult(s6.key, 'done', { composed: true });
      notify(s6.key, 'done', '视频合成完成', calculateProgress(5, 100));
    }

    // ---- Stage 7: 交付终检 ----
    const s7 = stagesList[6];
    notify(s7.key, 'running', '正在执行交付质量终检...', calculateProgress(6));
    const quality = evaluateProductionQuality(project);
    const deliveryCheck = evaluateProductionDelivery(project);
    const readiness = evaluateProductionReadiness(project);
    stages[s7.key] = buildStageResult(s7.key, 'done', {
      qualityScore: quality?.score || 0,
      deliveryReady: deliveryCheck?.ready || false,
      readinessReady: readiness?.ready || false,
      issues: [...(quality?.stages?.filter(s => s.status === 'block') || []).map(s => s.key)],
    });
    const s7Msg = readiness?.ready
      ? `交付终检通过（${readiness?.score || 0}分）`
      : `交付终检：${readiness?.score || 0}分，建议检查`;
    notify(s7.key, readiness?.ready ? 'done' : 'warn', s7Msg, calculateProgress(6, 100));

    // ---- Stage 8: 下载交付 ----
    const s8 = stagesList[7];
    notify(s8.key, 'running', '正在生成交付包...', calculateProgress(7));
    try {
      await ensureProductionComicDelivery(project);
    } catch (_) { }
    const allStages = Object.values(stages);
    const failedStages = allStages.filter(s => s.status === 'failed');
    const warnStages = allStages.filter(s => s.status === 'warn');
    stages[s8.key] = buildStageResult(s8.key, 'done', {
      composeResult: !!composeResult,
      deliveryReady: deliveryCheck?.ready || readiness?.ready || false,
    });
    const s8Msg = composeResult ? '交付包已就绪，可下载导出' : '素材已就绪，合成需要后端环境';
    notify(s8.key, 'done', s8Msg, 100);

    clearPipelineState();

    return {
      success: failedStages.length === 0,
      pipelineId,
      stages,
      result: {
        agentSummary: agentResult?.summary || null,
        importSummary: importSummary?.counts || null,
        qualityReport,
        composeResult: !!composeResult,
      },
      warnings: warnStages.map(s => ({ stage: s.stage, message: s.data?.message || '' })),
      errors: failedStages.map(s => ({ stage: s.stage, message: s.error?.message || '' })),
      message: failedStages.length > 0
        ? `管线部分阶段失败：${failedStages.map(s => s.stage).join(', ')}`
        : (warnStages.length > 0
          ? `管线完成但存在警告：${warnStages.map(s => s.stage).join(', ')}`
          : '全流程完成'),
    };
  } catch (err) {
    notify('pipeline', 'failed', `管线崩溃：${err.message}`, 0);
    savePipelineState({ pipelineId, status: 'crashed', error: err.message });
    return { success: false, pipelineId, stages, error: err.message };
  }
}

export function resumeFullProductionPipeline(onProgress) {
  const saved = loadPipelineState();
  if (!saved || !saved.concept) return null;
  return runFullProductionPipeline(saved.concept, saved.config || {}, onProgress);
}

export function hasSavedPipeline() {
  return !!loadPipelineState()?.concept;
}

export { clearPipelineState, loadPipelineState };