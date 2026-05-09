import { evaluateProductionQuality } from './ProductionQualityGate.js';

function toText(value) {
  return String(value ?? '').trim();
}

function collectCharacters(project) {
  return Array.isArray(project?.characters) ? project.characters : [];
}

function collectPanels(project) {
  const storyboards = Array.isArray(project?.storyboards) ? project.storyboards : [];
  return storyboards.flatMap(sb => Array.isArray(sb?.panels) ? sb.panels : []);
}

function findPanelMedia(panel, project) {
  if (!panel) return '';
  if (toText(panel.imageUrl)) return panel.imageUrl;

  for (const assetId of panel.assetIds || []) {
    for (const character of collectCharacters(project)) {
      const asset = (character.assets || []).find(item => item.id === assetId && toText(item.imageUrl));
      if (asset?.imageUrl) return asset.imageUrl;
    }
  }

  return '';
}

function normalizeQueueStatus(queueStatus = {}) {
  return {
    pending: Number(queueStatus.pending || 0),
    running: Number(queueStatus.running || 0),
    completed: Number(queueStatus.completed || 0),
    failed: Number(queueStatus.failed || 0),
    total: Number(queueStatus.total || 0),
  };
}

function buildMessage(ready, issues) {
  if (ready) return '交付检查已通过，可自动合成成片';
  return issues[0] || '交付检查未通过';
}

export function evaluateProductionDelivery(project, queueStatus = {}, options = {}) {
  const qualityReport = options.qualityReport || evaluateProductionQuality(project || {});
  const queue = normalizeQueueStatus(queueStatus);
  const panels = collectPanels(project);
  const renderedPanels = panels.filter(panel => findPanelMedia(panel, project));
  const subtitlePanels = panels.filter(panel => toText(panel?.description || panel?.dialogue));
  const durationPanels = panels.filter(panel => Number(panel?.duration || 0) > 0);
  const issues = [];
  const warnings = [];

  if (!project) {
    issues.push('请先选择项目');
  }

  if (!qualityReport.ready) {
    issues.push(`质量门未通过：${qualityReport.summary || '需要先完成质量修复'}`);
  }

  if (queue.pending > 0 || queue.running > 0) {
    issues.push(`素材队列仍有 ${queue.pending + queue.running} 个任务未完成`);
  }

  if (queue.failed > 0) {
    issues.push(`素材队列有 ${queue.failed} 个失败任务需要重试`);
  }

  if (panels.length === 0) {
    issues.push('没有可合成镜头');
  }

  if ((options.requirePanelMedia ?? true) && renderedPanels.length < panels.length) {
    issues.push(`仍有 ${panels.length - renderedPanels.length} 个镜头缺少画面`);
  }

  if ((options.requireSubtitles ?? true) && subtitlePanels.length < panels.length) {
    issues.push(`仍有 ${panels.length - subtitlePanels.length} 个镜头缺少字幕或旁白文本`);
  } else if (subtitlePanels.length < panels.length) {
    warnings.push(`有 ${panels.length - subtitlePanels.length} 个镜头缺少字幕或旁白文本`);
  }

  if ((options.requireDurations ?? true) && durationPanels.length < panels.length) {
    issues.push(`仍有 ${panels.length - durationPanels.length} 个镜头缺少时长`);
  } else if (durationPanels.length < panels.length) {
    warnings.push(`有 ${panels.length - durationPanels.length} 个镜头缺少时长，将使用默认时长`);
  }

  const ready = issues.length === 0;

  return {
    ready,
    composeReady: ready,
    delivered: ready && !!project?.lastDelivery?.createdAt,
    message: buildMessage(ready, issues),
    issues,
    warnings,
    qualityReport,
    queue,
    metrics: {
      panels: panels.length,
      renderedPanels: renderedPanels.length,
      subtitlePanels: subtitlePanels.length,
      durationPanels: durationPanels.length,
    },
    lastDelivery: project?.lastDelivery || null,
  };
}
