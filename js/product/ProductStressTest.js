import {
  PRODUCT_SHOWCASE_EXAMPLES,
  applyProductShowcaseExample,
} from './ProductShowcaseExamples.js';
import { ensureProductShowcase, buildDefaultProductShotPlan } from './ProductImageWorkflow.js';
import {
  evaluateProductPromptQuality,
  buildProductPromptQualityReportForShowcase,
} from './ProductPromptEngine.js';
import {
  evaluateProductOutputs,
  buildProductBatchSafetyPlan,
} from './ProductQuality.js';
import { buildProductDeliveryBrief, buildProductClientQuoteSheet } from './ProductDelivery.js';
import { escapeHtml } from '../utils.js';

const PIPELINE_STEPS = [
  { key: 'fill_brief', label: '1. 填商品资料', description: '从场景预设自动填写商品名、品类、卖点、外观细节' },
  { key: 'apply_template', label: '2. 套用模板', description: '选择平台、视觉风格和出图方案模板' },
  { key: 'build_shot_plan', label: '3. 生成商品图方案', description: '根据模板和品类自动生成多张图的拍摄方案' },
  { key: 'prompt_quality', label: '4. 提示词质检', description: '评估每张图的 prompt 质量和结构完整性' },
  { key: 'safety_check', label: '5. 安全校验', description: '检查出图方案是否可以安全入队' },
  { key: 'delivery_readiness', label: '6. 交付就绪检查', description: '评估交付包完整度和客户可接受度' },
  { key: 'generate_report', label: '7. 生成压测报告', description: '汇总全流程耗时/通过率/瓶颈点' },
];

export const PRODUCT_STRESS_TEST_SCENARIOS = [
  {
    id: 'stress_skincare',
    name: '🧴 护肤品 — 玻尿酸修护精华',
    exampleId: 'skincare_repair_serum',
    category: '护肤品',
  },
  {
    id: 'stress_fragrance',
    name: '🎀 香水 — 木质香氛香水',
    exampleId: 'fragrance_woody_perfume',
    category: '香水香氛',
  },
  {
    id: 'stress_earphone',
    name: '🎧 耳机 — 降噪无线耳机',
    exampleId: 'electronics_noise_canceling_earbuds',
    category: '数码配件',
  },
  {
    id: 'stress_coffee',
    name: '☕ 咖啡 — 冷萃咖啡瓶',
    exampleId: 'coffee_cold_brew_bottle',
    category: '咖啡茶饮',
  },
  {
    id: 'stress_jewelry',
    name: '💍 首饰 — 珍珠锁骨链',
    exampleId: 'jewelry_pearl_necklace',
    category: '首饰珠宝',
  },
  {
    id: 'stress_food',
    name: '🍪 食品 — 坚果零食盒',
    exampleId: 'packaged_food_nut_gift_box',
    category: '包装食品',
  },
  {
    id: 'stress_demo_skincare',
    name: '🧴 护肤 — 客户演示套件',
    exampleId: 'skincare_client_demo',
    category: '护肤品',
  },
  {
    id: 'stress_demo_electronics',
    name: '📱 数码 — 电商市场演示',
    exampleId: 'electronics_marketplace_demo',
    category: '数码配件',
  },
];

function resolveStressScenario(scenarioId) {
  return PRODUCT_STRESS_TEST_SCENARIOS.find(s => s.id === scenarioId) || PRODUCT_STRESS_TEST_SCENARIOS[0];
}

function createStepResult(key, passed, detail = '', durationMs = 0) {
  return {
    key,
    label: PIPELINE_STEPS.find(s => s.key === key)?.label || key,
    passed,
    detail,
    durationMs,
  };
}

function resolveStressExample(scenario) {
  if (!scenario) return PRODUCT_SHOWCASE_EXAMPLES[0];
  const example = PRODUCT_SHOWCASE_EXAMPLES.find(e => e.id === scenario.exampleId);
  return example || PRODUCT_SHOWCASE_EXAMPLES[0];
}

export function runStressTestDryRun(scenarioId) {
  const scenario = resolveStressScenario(scenarioId);
  const example = resolveStressExample(scenario);
  const stepResults = [];
  const startTime = Date.now();

  let stepStart = Date.now();
  let showcase;
  try {
    showcase = ensureProductShowcase({});
    applyProductShowcaseExample(showcase, example.id);
    stepResults.push(createStepResult('fill_brief', true, `已填写：${example.productName} · ${example.category}`, Date.now() - stepStart));
  } catch (e) {
    stepResults.push(createStepResult('fill_brief', false, `填写失败：${e.message}`, Date.now() - stepStart));
    return buildStressTestReport(scenario, stepResults, startTime);
  }

  stepStart = Date.now();
  try {
    if (!showcase.platformId || !showcase.visualStylePresetId || !showcase.promptTemplateId) {
      throw new Error('模板字段不完整');
    }
    stepResults.push(createStepResult('apply_template', true, `平台：${showcase.platformId} · 风格：${showcase.visualStylePresetId}`, Date.now() - stepStart));
  } catch (e) {
    stepResults.push(createStepResult('apply_template', false, `${e.message}`, Date.now() - stepStart));
  }

  stepStart = Date.now();
  try {
    if (!Array.isArray(showcase.shots) || !showcase.shots.length) {
      showcase.shots = buildDefaultProductShotPlan(showcase);
    }
    const shotCount = Array.isArray(showcase.shots) ? showcase.shots.length : 0;
    stepResults.push(createStepResult('build_shot_plan', shotCount > 0, `生成 ${shotCount} 张图的拍摄方案`, Date.now() - stepStart));
  } catch (e) {
    stepResults.push(createStepResult('build_shot_plan', false, `${e.message}`, Date.now() - stepStart));
  }

  stepStart = Date.now();
  try {
    const report = buildProductPromptQualityReportForShowcase(showcase);
    stepResults.push(createStepResult('prompt_quality', report.score >= 60, `综合得分 ${report.score} · ${report.ready ? '已就绪' : '需优化'}`, Date.now() - stepStart));
  } catch (e) {
    stepResults.push(createStepResult('prompt_quality', false, `${e.message}`, Date.now() - stepStart));
  }

  stepStart = Date.now();
  try {
    const safety = buildProductBatchSafetyPlan(showcase);
    stepResults.push(createStepResult('safety_check', safety.safeToQueue, safety.blockedBy?.length ? `阻塞项：${safety.blockedBy.join('、')}` : '可以安全入队', Date.now() - stepStart));
  } catch (e) {
    stepResults.push(createStepResult('safety_check', false, `${e.message}`, Date.now() - stepStart));
  }

  stepStart = Date.now();
  try {
    const deliveryBrief = buildProductDeliveryBrief(showcase);
    stepResults.push(createStepResult('delivery_readiness', deliveryBrief.ready, deliveryBrief.summary || '交付包检查完成', Date.now() - stepStart));
  } catch (e) {
    stepResults.push(createStepResult('delivery_readiness', false, `${e.message}`, Date.now() - stepStart));
  }

  const passedCount = stepResults.filter(s => s.passed).length;
  const totalSteps = PIPELINE_STEPS.filter(s => s.key !== 'generate_report').length;

  const overallStep = createStepResult('generate_report', passedCount === totalSteps,
    passedCount === totalSteps
      ? '全流程通过，无阻塞'
      : `${passedCount}/${totalSteps} 步骤通过，${totalSteps - passedCount} 步失败`,
    Date.now() - startTime);

  stepResults.push(overallStep);

  return buildStressTestReport(scenario, stepResults, startTime);
}

export function buildStressTestReport(scenario, stepResults, startTime) {
  const passedCount = stepResults.filter(s => s.passed).length;
  const totalSteps = stepResults.length - 1;
  const overallPassed = stepResults[stepResults.length - 1]?.passed ?? false;
  const bottlenecks = detectBottlenecks(stepResults);
  const riskLevel = passedCount >= totalSteps - 1 ? 'low' : passedCount >= totalSteps - 3 ? 'medium' : 'high';

  return {
    scenarioId: scenario.id,
    scenarioName: scenario.name,
    category: scenario.category,
    overallPassed,
    riskLevel,
    passedSteps: passedCount,
    totalSteps,
    stepResults,
    bottlenecks,
    totalDurationMs: Date.now() - startTime,
    timestamp: new Date().toISOString(),
  };
}

function detectBottlenecks(stepResults) {
  const failed = stepResults.filter(s => !s.passed);
  if (!failed.length) return [];

  const patterns = [];
  for (const step of failed) {
    patterns.push({
      step: step.key,
      label: step.label,
      issue: step.detail,
      suggestion: getSuggestion(step.key),
    });
  }
  return patterns;
}

function getSuggestion(stepKey) {
  const map = {
    fill_brief: '检查场景预设数据是否完整，或手动补填商品资料',
    apply_template: '确认平台、视觉风格和模板选择没有空值',
    build_shot_plan: '检查品类模板和出图配置是否匹配',
    prompt_quality: '优化商品卖点描述，或启用 prompt 自动优化',
    safety_check: '补齐被阻塞的必填项：商品名、品类、模板等',
    delivery_readiness: '确认至少 2 张成图已生成，且交付清单完整',
  };
  return map[stepKey] || '检查相关模块配置';
}

function buildStressTestHtmlRow(report) {
  const statusClass = report.overallPassed ? 'text-emerald-400' : report.riskLevel === 'high' ? 'text-rose-400' : 'text-amber-400';
  const statusIcon = report.overallPassed ? '✅' : report.riskLevel === 'high' ? '❌' : '⚠️';
  const stepResults = report.stepResults || [];
  return `
    <div data-product-stress-report="${escapeHtml(report.scenarioId || '')}" class="rounded-lg border ${report.overallPassed ? 'border-emerald-500/25 bg-emerald-500/5' : report.riskLevel === 'high' ? 'border-rose-500/25 bg-rose-500/5' : 'border-amber-500/25 bg-amber-500/5'} p-3">
      <div class="flex items-start justify-between gap-2">
        <div class="flex-1 min-w-0">
          <div class="text-xs font-semibold text-gray-100 truncate">${statusIcon} ${escapeHtml(report.scenarioName)}</div>
          <div class="text-[10px] text-gray-500 mt-0.5">${report.passedSteps}/${report.totalSteps} 步通过 · ${report.totalDurationMs}ms</div>
        </div>
        <span class="shrink-0 rounded-full border ${report.overallPassed ? 'border-emerald-500/30 text-emerald-300' : report.riskLevel === 'high' ? 'border-rose-500/30 text-rose-300' : 'border-amber-500/30 text-amber-300'} px-2 py-0.5 text-[10px] font-medium">
          ${report.overallPassed ? '通过' : report.riskLevel === 'high' ? '阻塞' : '风险'}
        </span>
      </div>
      <div class="mt-2 space-y-1">
        ${stepResults.filter(s => s.key !== 'generate_report').map(step => `
          <div class="flex items-center gap-1.5 text-[10px]">
            <span class="w-3 shrink-0 ${step.passed ? 'text-emerald-400' : 'text-rose-400'}">${step.passed ? '✓' : '✗'}</span>
            <span class="text-gray-400 truncate">${escapeHtml(step.label)}</span>
            ${step.detail ? `<span class="text-gray-600 truncate">— ${escapeHtml(step.detail)}</span>` : ''}
          </div>
        `).join('')}
      </div>
      ${report.bottlenecks?.length ? `
        <div class="mt-2 rounded border border-rose-500/20 bg-rose-500/5 px-2 py-1.5 text-[10px] text-rose-300/80 leading-relaxed">
          <strong>瓶颈：</strong>${report.bottlenecks.map(b => `${b.label}（${b.suggestion}）`).join('；')}
        </div>
      ` : ''}
    </div>
  `;
}

function buildStressTestSummaryHtml(reports) {
  if (!reports.length) return '';

  const totalPassed = reports.filter(r => r.overallPassed).length;
  const totalFailed = reports.length - totalPassed;
  const bottleneckMap = {};
  for (const report of reports) {
    for (const b of (report.bottlenecks || [])) {
      bottleneckMap[b.step] = (bottleneckMap[b.step] || 0) + 1;
    }
  }
  const topBottlenecks = Object.entries(bottleneckMap)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([step, count]) => ({ step, label: PIPELINE_STEPS.find(s => s.key === step)?.label || step, count }));

  return `
    <div class="rounded-lg border border-line/60 bg-bg-900/35 p-3 mt-3">
      <div class="text-[11px] font-semibold text-gray-100 mb-2">压测汇总</div>
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="rounded border border-line/50 bg-bg-800/40 px-2 py-1.5">
          <div class="text-lg font-bold text-gray-100">${reports.length}</div>
          <div class="text-[10px] text-gray-500">总场景数</div>
        </div>
        <div class="rounded border border-emerald-500/20 bg-emerald-500/5 px-2 py-1.5">
          <div class="text-lg font-bold text-emerald-400">${totalPassed}</div>
          <div class="text-[10px] text-gray-500">全部通过</div>
        </div>
        <div class="rounded border ${totalFailed > 0 ? 'border-rose-500/20 bg-rose-500/5' : 'border-line/50 bg-bg-800/40'} px-2 py-1.5">
          <div class="text-lg font-bold ${totalFailed > 0 ? 'text-rose-400' : 'text-gray-100'}">${totalFailed}</div>
          <div class="text-[10px] text-gray-500">有阻塞</div>
        </div>
      </div>
      ${topBottlenecks.length ? `
        <div class="mt-2 text-[10px] text-gray-400">
          <strong class="text-rose-300/80">高频瓶颈步骤：</strong>
          ${topBottlenecks.map(b => `<span class="text-rose-300/60">${escapeHtml(b.label)} (${b.count}次)</span>`).join(' · ')}
        </div>
      ` : '<div class="mt-2 text-[10px] text-emerald-400/80">所有场景全流程畅通，无瓶颈 🎉</div>'}
    </div>
  `;
}

export function buildStressTestWorkbenchHtml(runs = []) {
  const scenarioRows = PRODUCT_STRESS_TEST_SCENARIOS.map(scenario => {
    const existingRun = runs.find(r => r.scenarioId === scenario.id);
    return `
      <div class="rounded-lg border border-line/60 bg-bg-900/35 p-3 flex items-center justify-between gap-3">
        <div class="flex-1 min-w-0">
          <div class="text-xs font-semibold text-gray-100 truncate">${escapeHtml(scenario.name)}</div>
          <div class="text-[10px] text-gray-500 mt-0.5">品类：${escapeHtml(scenario.category)}</div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button class="stress-test-dryrun-btn px-2.5 py-1.5 rounded-lg bg-bg-700 hover:bg-bg-600 border border-line text-[10px] text-gray-300 transition" data-scenario-id="${escapeHtml(scenario.id)}">干运行测试</button>
          <span class="text-[10px] text-gray-600 mx-0.5">|</span>
          <button class="stress-test-live-btn px-2.5 py-1.5 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-[10px] text-accent transition" data-scenario-id="${escapeHtml(scenario.id)}">Live 出图</button>
        </div>
      </div>
    `;
  }).join('');

  const reportRows = runs.length
    ? runs.map(buildStressTestHtmlRow).join('')
    : `
      <div class="text-center py-8 text-gray-500 col-span-full">
        <p class="text-2xl mb-1">🧪</p>
        <p class="text-[11px]">点击「干运行测试」或「Live 出图」开始压测</p>
        <p class="text-[10px] text-gray-600 mt-1">干运行不会调 API，仅在本地模拟全流程</p>
      </div>
    `;

  return `
    <div class="rounded-xl border border-line bg-bg-900/40 p-4" data-product-section="stress-test-workbench">
      <div class="flex items-start justify-between mb-3">
        <div>
          <h2 class="text-sm font-semibold text-gray-100 flex items-center gap-2"><span>🧪</span> 商品接单模拟压测工作台</h2>
          <p class="text-[11px] text-gray-500 mt-0.5">内置 8 个常见商品场景，全流程自动跑：填资料 → 套模板 → 出方案 → 质检 → 交付检查 → 找瓶颈</p>
        </div>
        <button id="btnStressTestClear" class="px-2.5 py-1.5 rounded-lg bg-bg-700 hover:bg-bg-600 border border-line text-[10px] text-gray-400 transition">清除结果</button>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 mb-4">
        ${scenarioRows}
      </div>

      <div class="rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-[10px] text-accent/70 mb-3">
        💡 <strong>干运行测试</strong>：在本地模拟完整 7 步流程，不调用 API，不产生费用。<strong>Live 出图</strong>：真实调用 RunningHub API 批量生成商品图（会消耗余额）。
      </div>

      <div id="stressTestReportArea" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
        ${reportRows}
      </div>
      ${buildStressTestSummaryHtml(runs)}
    </div>
  `;
}

export function getStressTestPipelineSteps() {
  return PIPELINE_STEPS;
}
