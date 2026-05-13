import { ensureProductShowcase } from './ProductImageWorkflow.js';

const MODEL_PRICING = {
  'imge-2': { label: 'GPT Image 2 (低价版)', costPerImage: 0.02, costPerBatch: 0.04 },
  'gpt-image-2': { label: 'GPT Image 2', costPerImage: 0.02, costPerBatch: 0.04 },
  'dall-e-3': { label: 'DALL-E 3', costPerImage: 0.04, costPerBatch: 0.08 },
  'flux-pro': { label: 'Flux Pro (SiliconFlow)', costPerImage: 0.01, costPerBatch: 0.02 },
  'flux-dev': { label: 'Flux Dev (SiliconFlow)', costPerImage: 0.005, costPerBatch: 0.01 },
  'default': { label: '未知模型', costPerImage: 0.02, costPerBatch: 0.04 },
};

export function ensureUsageStats(project = {}) {
  let showcase = project.productShowcase;
  if (!showcase || typeof showcase !== 'object') {
    showcase = ensureProductShowcase(project);
  }
  if (!showcase.usageStats) {
    showcase.usageStats = {
      models: {},
      totalCalls: 0,
      totalImages: 0,
      totalEstimatedCost: 0,
      lastUpdateAt: 0,
    };
  }
  showcase.usageStats.lastUpdateAt = Date.now();
  return showcase.usageStats;
}

export function recordApiCall(project = {}, modelName = '', imageCount = 1) {
  const stats = ensureUsageStats(project);
  const modelKey = modelName || 'default';
  if (!stats.models[modelKey]) {
    stats.models[modelKey] = {
      calls: 0,
      images: 0,
      estimatedCost: 0,
      lastCallAt: 0,
    };
  }
  stats.models[modelKey].calls += 1;
  stats.models[modelKey].images += imageCount;
  stats.models[modelKey].lastCallAt = Date.now();

  const pricing = MODEL_PRICING[modelKey] || MODEL_PRICING.default;
  stats.models[modelKey].estimatedCost += pricing.costPerBatch + (imageCount - 1) * pricing.costPerImage;

  stats.totalCalls += 1;
  stats.totalImages += imageCount;
  stats.totalEstimatedCost = Object.values(stats.models).reduce(
    (sum, m) => sum + (m.estimatedCost || 0), 0
  );
  stats.lastUpdateAt = Date.now();
}

export function getUsageSummary(project = {}) {
  const stats = ensureUsageStats(project);
  const models = Object.entries(stats.models || {}).map(([key, data]) => {
    const pricing = MODEL_PRICING[key] || MODEL_PRICING.default;
    return {
      modelKey: key,
      label: pricing.label,
      calls: data.calls || 0,
      images: data.images || 0,
      estimatedCost: data.estimatedCost || 0,
      lastCallAt: data.lastCallAt || 0,
    };
  }).sort((a, b) => b.estimatedCost - a.estimatedCost);

  const totalCost = models.reduce((sum, m) => sum + m.estimatedCost, 0);

  return {
    models,
    totalCalls: stats.totalCalls || 0,
    totalImages: stats.totalImages || 0,
    totalEstimatedCost: totalCost,
    lastUpdateAt: stats.lastUpdateAt || 0,
    cheapestPerImage: (stats.totalImages > 0)
      ? (totalCost / stats.totalImages).toFixed(3)
      : '0.000',
  };
}

export function buildUsageTrackerHtml(project = {}) {
  const summary = getUsageSummary(project);

  if (!summary.models.length) {
    return `
      <div class="rounded-lg border border-line/60 bg-bg-900/35 p-3 text-center text-[11px] text-gray-500">
        暂无 API 消耗记录，运行商品图后将自动统计
      </div>
    `;
  }

  const modelRows = summary.models.map(m => {
    const barPct = summary.totalEstimatedCost > 0
      ? Math.max(2, Math.round((m.estimatedCost / summary.totalEstimatedCost) * 100))
      : 0;
    return `
      <div class="rounded border border-line/50 bg-bg-800/35 p-2">
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-[10px] font-semibold text-gray-200 truncate">${m.label}</div>
            <div class="text-[9px] text-gray-500">${m.calls} 次调用 · ${m.images} 张 · ¥${m.estimatedCost.toFixed(2)}</div>
          </div>
        </div>
        <div class="mt-1 h-1 rounded-full bg-bg-700">
          <div class="h-full rounded-full bg-amber-500/60" style="width:${barPct}%"></div>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="rounded-lg border border-line/60 bg-bg-900/35 p-3 text-[11px] space-y-2">
      <div class="flex items-center justify-between">
        <div class="font-semibold text-gray-200">消耗统计</div>
        <span class="text-[10px] text-gray-500">估算，非实时扣费</span>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <div class="rounded bg-bg-800 px-2 py-1.5 text-center">
          <div class="text-[9px] text-gray-500">总调用</div>
          <div class="text-xs font-semibold text-gray-200">${summary.totalCalls}</div>
        </div>
        <div class="rounded bg-bg-800 px-2 py-1.5 text-center">
          <div class="text-[9px] text-gray-500">总出图</div>
          <div class="text-xs font-semibold text-gray-200">${summary.totalImages}</div>
        </div>
        <div class="rounded bg-bg-800 px-2 py-1.5 text-center">
          <div class="text-[9px] text-gray-500">预估成本</div>
          <div class="text-xs font-semibold text-amber-400">¥${summary.totalEstimatedCost.toFixed(2)}</div>
        </div>
      </div>

      <div class="text-[9px] text-gray-500">平均每张约 ¥${summary.cheapestPerImage}</div>

      <div class="space-y-1">${modelRows}</div>

      ${summary.lastUpdateAt ? `<div class="text-[9px] text-gray-600 text-right">更新于 ${new Date(summary.lastUpdateAt).toLocaleTimeString('zh-CN')}</div>` : ''}
    </div>
  `;
}