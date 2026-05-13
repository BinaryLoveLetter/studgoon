import {
  PRODUCT_IMAGE_BENCHMARK_CASES,
  PRODUCT_COMMERCIAL_BENCHMARK_TARGETS,
  getProductImageBenchmarkSummary,
  getProductPromptTemplateBenchmark,
} from './ProductBenchmark.js';

const PRODUCT_BENCHMARK_CATEGORY_LABELS = {
  skincare: '护肤美妆',
  fragrance: '香水香氛',
  coffee_tea: '咖啡茶饮',
  packaged_food: '食品饮品',
  jewelry: '首饰珠宝',
  electronics: '数码电商',
  home_living: '家居生活',
  apparel: '服饰配件',
  general: '服务说明',
};

const PRODUCT_BENCHMARK_TEMPLATE_LABELS = {
  white_main_clean: '白底主图',
  amazon_compliance_main: '白底主图',
  marketplace_bundle: '套装组合图',
  premium_vertical_ad: '高级竖版广告',
  hard_shadow_social_poster: '硬光海报',
  luxury_reflection: '高级广告',
  food_texture_closeup: '质感近景',
  jewelry_macro_detail: '珠宝微距',
  xiaohongshu_lifestyle: '生活方式图',
  douyin_hook_cover: '短视频封面',
  material_macro: '材质细节',
  instruction_line_detail: '说明线稿',
  benefit_scene_detail: '服务说明图',
  new_year_promo: '节日礼盒图',
  summer_refreshing: '夏日清爽图',
};

function toText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function ensureTemplateStats(project = {}) {
  if (!project.productShowcase) project.productShowcase = {};
  if (!project.productShowcase.templateStats) {
    project.productShowcase.templateStats = {};
  }
  return project.productShowcase.templateStats;
}

export function recordTemplateRun(project = {}, templateId, shotId, status) {
  if (!templateId || !shotId) return;
  const stats = ensureTemplateStats(project);
  if (!stats[templateId]) {
    stats[templateId] = { attempts: 0, success: 0, failed: 0, lastRunAt: 0, recentShotIds: [] };
  }
  stats[templateId].attempts += 1;
  if (status === 'completed') {
    stats[templateId].success += 1;
  } else if (status === 'failed') {
    stats[templateId].failed += 1;
  }
  stats[templateId].lastRunAt = Date.now();
  stats[templateId].recentShotIds = [
    shotId,
    ...(stats[templateId].recentShotIds || []),
  ].slice(0, 10);
  project.productShowcase.templateStatsUpdatedAt = Date.now();
}

export function getTemplateSuccessRate(templateId = '', project = {}) {
  const userStats = ensureTemplateStats(project)[templateId];

  const benchmarkCases = PRODUCT_IMAGE_BENCHMARK_CASES.filter(
    item => item.templateId === templateId
  );
  const benchmarkSuccess = benchmarkCases.filter(item => item.status === 'SUCCESS').length;
  const benchmarkTotal = benchmarkCases.length;

  const plannedTargets = PRODUCT_COMMERCIAL_BENCHMARK_TARGETS.filter(
    item => item.templateId === templateId
  );

  const userAttempts = userStats?.attempts || 0;
  const userSuccess = userStats?.success || 0;
  const userFailed = userStats?.failed || 0;

  const totalBenchmark = benchmarkTotal + userAttempts;
  const totalSuccess = benchmarkSuccess + userSuccess;

  const successRate = totalBenchmark > 0
    ? Math.round((totalSuccess / totalBenchmark) * 100)
    : plannedTargets.length > 0 ? 0 : null;

  const status = successRate === null ? 'no_data'
    : successRate >= 80 ? 'proven'
    : successRate >= 50 ? 'mixed'
    : successRate > 0 ? 'low'
    : 'untested';

  const statusLabels = {
    proven: '已证明可用',
    mixed: '部分成功',
    low: '成功率偏低',
    untested: '待测试',
    no_data: '无数据',
  };

  return {
    templateId,
    templateLabel: PRODUCT_BENCHMARK_TEMPLATE_LABELS[templateId] || templateId,
    successRate,
    status,
    statusLabel: statusLabels[status] || '未知',
    benchmarkTotal,
    benchmarkSuccess,
    userAttempts,
    userSuccess,
    userFailed,
    totalBenchmark,
    totalSuccess,
    plannedTargetCount: plannedTargets.length,
    lastRunAt: userStats?.lastRunAt || 0,
    recentShotIds: userStats?.recentShotIds || [],
  };
}

export function getAllTemplateSuccessRates(project = {}) {
  const allTemplateIds = new Set();
  for (const item of PRODUCT_IMAGE_BENCHMARK_CASES) {
    allTemplateIds.add(item.templateId);
  }
  for (const target of PRODUCT_COMMERCIAL_BENCHMARK_TARGETS) {
    allTemplateIds.add(target.templateId);
  }
  const userStats = ensureTemplateStats(project);
  for (const tid of Object.keys(userStats)) {
    allTemplateIds.add(tid);
  }
  return Array.from(allTemplateIds)
    .map(tid => getTemplateSuccessRate(tid, project))
    .sort((a, b) => {
      if (a.status === 'proven' && b.status !== 'proven') return -1;
      if (b.status === 'proven' && a.status !== 'proven') return 1;
      return (b.successRate || 0) - (a.successRate || 0);
    });
}

export function getBestTemplatesByCategory(project = {}) {
  const rates = getAllTemplateSuccessRates(project);
  const byCategory = {};
  for (const item of PRODUCT_IMAGE_BENCHMARK_CASES) {
    const cat = item.categoryTemplateId;
    if (!byCategory[cat]) byCategory[cat] = new Set();
    byCategory[cat].add(item.templateId);
  }
  for (const target of PRODUCT_COMMERCIAL_BENCHMARK_TARGETS) {
    const cat = target.categoryTemplateId;
    if (!byCategory[cat]) byCategory[cat] = new Set();
    byCategory[cat].add(target.templateId);
  }

  const result = {};
  for (const [categoryId, templateIds] of Object.entries(byCategory)) {
    const candidates = rates
      .filter(r => templateIds.has(r.templateId))
      .sort((a, b) => (b.successRate || 0) - (a.successRate || 0));
    result[categoryId] = {
      categoryLabel: PRODUCT_BENCHMARK_CATEGORY_LABELS[categoryId] || categoryId,
      topTemplates: candidates.slice(0, 3),
      totalTemplates: candidates.length,
      provenCount: candidates.filter(r => r.status === 'proven').length,
    };
  }
  return result;
}

export function getRecommendedTemplate(project = {}, categoryId = '') {
  const byCategory = getBestTemplatesByCategory(project);
  const entry = byCategory[categoryId];
  if (entry && entry.topTemplates.length > 0) {
    const best = entry.topTemplates[0];
    if (best.status === 'proven' && best.successRate >= 80) {
      return {
        recommended: true,
        templateId: best.templateId,
        templateLabel: best.templateLabel,
        successRate: best.successRate,
        reason: `「${entry.categoryLabel}」品类下成功率最高（${best.successRate}%），推荐优先使用`,
      };
    }
  }
  return { recommended: false, reason: '暂无足够数据推荐特定模板' };
}

export function buildTemplateSuccessRateHtml(project = {}, selectedTemplateId = '') {
  const rates = getAllTemplateSuccessRates(project);
  if (!rates.length) {
    return `
      <div class="rounded-lg border border-line/60 bg-bg-900/35 p-3 text-center text-[11px] text-gray-500">
        暂无模板成功率数据，运行商品图生成后将自动记录
      </div>
    `;
  }

  const rows = rates.slice(0, 8).map(r => {
    const isSelected = r.templateId === selectedTemplateId;
    const barColor = r.status === 'proven' ? 'bg-emerald-500' : r.status === 'mixed' ? 'bg-amber-500' : r.status === 'low' ? 'bg-rose-500' : 'bg-gray-600';
    const pct = r.successRate !== null ? Math.max(2, r.successRate) : 0;
    const statusColor = r.status === 'proven' ? 'text-emerald-400' : r.status === 'mixed' ? 'text-amber-400' : r.status === 'low' ? 'text-rose-400' : 'text-gray-500';
    return `
      <div class="rounded-lg border ${isSelected ? 'border-accent/30 bg-accent/5' : 'border-line/50 bg-bg-800/35'} p-2">
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-[10px] font-semibold text-gray-200 truncate">${r.templateLabel || r.templateId}</div>
            <div class="flex items-center gap-2 mt-0.5">
              <span class="text-[9px] ${statusColor}">${r.statusLabel}</span>
              ${r.userAttempts > 0 ? `<span class="text-[9px] text-gray-600">运行 ${r.userAttempts} 次</span>` : ''}
            </div>
          </div>
          <span class="shrink-0 text-[11px] font-semibold ${statusColor}">${r.successRate !== null ? r.successRate + '%' : '-'}</span>
        </div>
        ${r.successRate !== null ? `<div class="mt-1 h-1 rounded-full bg-bg-700"><div class="h-full rounded-full ${barColor}" style="width:${pct}%"></div></div>` : ''}
        <div class="mt-0.5 text-[9px] text-gray-600">${r.benchmarkTotal ? `验证 ${r.benchmarkTotal} 次` : ''}${r.userSuccess ? ` · 本机成功 ${r.userSuccess}` : ''}${r.userFailed ? ` · 失败 ${r.userFailed}` : ''}</div>
      </div>
    `;
  }).join('');

  const bestByCategory = getBestTemplatesByCategory(project);
  const categoryRows = Object.entries(bestByCategory).slice(0, 4).map(([catId, entry]) => {
    const best = entry.topTemplates[0];
    if (!best || best.status !== 'proven') return '';
    return `
      <div class="rounded-lg border border-emerald-500/15 bg-emerald-500/5 p-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[10px] text-gray-200">${entry.categoryLabel}</span>
          <span class="text-[10px] text-emerald-400">推荐：${best.templateLabel}</span>
        </div>
        <div class="text-[9px] text-gray-500 mt-0.5">成功率 ${best.successRate}% · 已验证 ${best.totalBenchmark} 次</div>
      </div>
    `;
  }).filter(Boolean).join('');

  return `
    <div class="rounded-lg border border-line/60 bg-bg-900/35 p-3 text-[11px] space-y-2">
      <div class="flex items-center justify-between">
        <div class="font-semibold text-gray-200">模板成功率</div>
        <span class="text-[10px] text-gray-500">验证 + 本机运行</span>
      </div>
      <div class="space-y-1.5">${rows}</div>
      ${categoryRows ? `<div class="pt-2 border-t border-line/40"><div class="font-semibold text-gray-200 text-[10px] mb-1.5">品类最佳模板推荐</div><div class="space-y-1">${categoryRows}</div></div>` : ''}
    </div>
  `;
}

export function buildCategoryTemplateRecommendHtml(project = {}, categoryId = '') {
  const recommendation = getRecommendedTemplate(project, categoryId);
  if (!recommendation.recommended) return '';
  return `
    <div class="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2">
      <div class="flex items-start gap-2">
        <span class="text-sm shrink-0 mt-0.5">⭐</span>
        <div class="min-w-0">
          <div class="text-[10px] font-semibold text-emerald-300">模板推荐</div>
          <div class="text-[10px] text-gray-300 mt-0.5">${recommendation.reason}</div>
        </div>
      </div>
    </div>
  `;
}

export function buildTemplateStatsSummary(project = {}) {
  const rates = getAllTemplateSuccessRates(project);
  const proven = rates.filter(r => r.status === 'proven').length;
  const mixed = rates.filter(r => r.status === 'mixed').length;
  const untested = rates.filter(r => r.status === 'untested').length;

  return {
    totalTemplates: rates.length,
    provenCount: proven,
    mixedCount: mixed,
    untestedCount: untested,
    averageSuccessRate: rates.length
      ? Math.round(rates.reduce((sum, r) => sum + (r.successRate || 0), 0) / rates.length)
      : 0,
    topTemplate: rates.find(r => r.status === 'proven') || rates[0] || null,
  };
}