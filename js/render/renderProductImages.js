import { getApiConfig, getApiStatus } from '../api.js';
import { getProviderInfo } from '../providers/image.js';
import {
  PRODUCT_CATEGORY_TEMPLATES,
  PRODUCT_PLATFORM_GUIDES,
  getProductPlatformGuide,
  getResolvedProductCategoryTemplate,
} from '../product/ProductPromptKnowledgeBase.js';
import {
  DEFAULT_PRODUCT_IMAGE_MODEL,
  PRODUCT_PROMPT_TEMPLATE_GROUPS,
  PRODUCT_PROMPT_TEMPLATES,
  buildProductPromptTemplateLayers,
  getProductPromptTemplateGroup,
  getProductPromptTemplate,
} from '../product/ProductPromptTemplates.js';
import {
  PRODUCT_VISUAL_STYLE_PRESET_GROUPS,
  PRODUCT_VISUAL_STYLE_PRESETS,
  getProductVisualStylePreset,
} from '../product/ProductVisualStylePresets.js';
import {
  getProductBenchmarkGalleryFilters,
  getProductBenchmarkGalleryItems,
  getProductCommercialBenchmarkPlan,
  getProductImageBenchmarkSummary,
  getProductPromptTemplateBenchmark,
} from '../product/ProductBenchmark.js';
import {
  PRODUCT_IMAGE_SHOT_TYPES,
  PRODUCT_IMAGE_STYLES,
  getProductImageShotType,
  getProductImageStyle,
} from '../product/ProductImageCatalog.js';
import {
  buildProductPromptQualityReport,
  buildProductEndToEndAcceptance,
  ensureProductShowcase,
  evaluateProductShowcase,
  getProductRealSampleAssetUrl,
  getProductRealSampleLibrary,
} from '../product/ProductImageWorkflow.js';
import {
  PRODUCT_PORTFOLIO_PRESETS,
  PRODUCT_SERVICE_POSTER_TEMPLATES,
  PRODUCT_SERVICE_POSTER_THEMES,
  DELIVERY_TEMPLATES,
  selectDeliveryTemplate,
  getDeliveryTemplate,
  buildProductClientDeliveryPackage,
  buildProductClientConversationPack,
  buildProductFinalDeliveryChecklist,
  buildProductOrderSimulation,
  buildProductServicePoster,
  buildProductStorefrontPage,
  getProductPortfolioPreset,
  getProductServicePosterTemplate,
} from '../product/ProductDelivery.js';
import {
  buildProductBatchActionSummary,
  buildProductClientPerspectiveReport,
  buildProductOptimizationSuggestions,
  buildProductDisplayDecisionBoard,
  buildProductImagePortfolioLibrary,
  evaluateProductOutputs,
  evaluateProductShotQuality,
  estimateProductBatchCost,
  getProductOutputFileName,
} from '../product/ProductQuality.js';
import {
  PRODUCT_SAMPLE_PACKS,
  PRODUCT_SHOWCASE_EXAMPLES,
  getProductSamplePack,
  getProductShowcaseExample,
} from '../product/ProductShowcaseExamples.js';
import { getTaskQueue } from '../automation.js';
import { getCurrentProject } from '../state.js';
import { escapeHtml } from '../utils.js';
import { $ } from './renderUtils.js';
import {
  PROMO_HERO_IDENTITIES,
  PROMO_HERO_STYLES,
  buildPromoHeroConfig,
} from '../product/ProductPromoHero.js';
import {
  getPortfolioCases,
  isShowcasePortfolioCase,
  buildPortfolioCaseGalleryHtml,
} from '../product/ProductPortfolioCase.js';
import {
  buildStressTestWorkbenchHtml,
} from '../product/ProductStressTest.js';
import { buildAestheticScoreHtml, buildBestHeroImageHtml } from '../product/ProductAestheticScore.js';
import { buildTemplateSuccessRateHtml, buildCategoryTemplateRecommendHtml } from '../product/ProductTemplateSuccessRate.js';
import { buildOrderManagementHtml } from '../product/ProductOrderManager.js';
import { buildPricingCalculatorHtml } from '../product/ProductPricingCalculator.js';
import { buildUsageTrackerHtml } from '../product/ProductUsageTracker.js';

function optionList(items, selectedId) {
  return items.map(item =>
    `<option value="${escapeHtml(item.id)}" ${item.id === selectedId ? 'selected' : ''}>${escapeHtml(item.name)}</option>`
  ).join('');
}

function categoryOptionList(showcase) {
  const selectedTemplate = getResolvedProductCategoryTemplate(showcase);
  return PRODUCT_CATEGORY_TEMPLATES.map(item =>
    `<option value="${escapeHtml(item.id)}" ${item.id === selectedTemplate.id ? 'selected' : ''}>${escapeHtml(item.name)}</option>`
  ).join('');
}

function promptTemplateOptionList(selectedId) {
  return PRODUCT_PROMPT_TEMPLATE_GROUPS.map(group => {
    const options = PRODUCT_PROMPT_TEMPLATES
      .filter(template => template.groupId === group.id)
      .map(template =>
        `<option value="${escapeHtml(template.id)}" ${template.id === selectedId ? 'selected' : ''}>${escapeHtml(template.name)}</option>`
      ).join('');
    return `<optgroup label="${escapeHtml(group.name)}">${options}</optgroup>`;
  }).join('');
}

function renderProductPromptTemplateLayers(selectedTemplateId) {
  const layers = buildProductPromptTemplateLayers();
  return `
    <div data-product-template-layers="ready" class="rounded-lg border border-line/60 bg-bg-800/35 p-3">
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="text-[11px] font-semibold text-gray-200">模板分层</div>
          <p class="mt-1 text-[11px] leading-relaxed text-gray-500">按接单用途选择模板，先确定交付场景，再套用单张 Prompt。</p>
        </div>
        <span class="shrink-0 rounded-full border border-accent/25 bg-accent/10 px-2 py-0.5 text-[10px] text-accent">${PRODUCT_PROMPT_TEMPLATES.length} 个模板</span>
      </div>
      <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
        ${layers.map(layer => {
          const selected = layer.templates.some(template => template.id === selectedTemplateId);
          const benchmark = getProductPromptTemplateBenchmark(layer.recommendedTemplate.id);
          return `
            <article data-product-template-layer="${escapeHtml(layer.id)}" data-product-template-layer-selected="${selected ? 'true' : 'false'}" class="rounded-lg border ${selected ? 'border-accent/45 bg-accent/10' : 'border-line/60 bg-bg-900/45'} p-3">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <div class="text-[11px] text-gray-500">${escapeHtml(layer.stage || '模板层')}</div>
                  <h3 class="mt-0.5 text-sm font-semibold text-gray-100">${escapeHtml(layer.name)}</h3>
                </div>
                <span class="rounded-full border border-line/70 bg-bg-800 px-2 py-0.5 text-[10px] text-gray-400">${layer.templateCount} 个</span>
              </div>
              <p class="mt-2 line-clamp-2 text-[11px] leading-relaxed text-gray-400">${escapeHtml(layer.description || '')}</p>
              <div class="mt-2 flex flex-wrap gap-1.5">${renderPillList(layer.channels || [], `${layer.name}渠道`)}</div>
              <div class="mt-3 rounded-lg border border-line/50 bg-bg-800/55 p-2">
                <div class="flex items-center justify-between gap-2">
                  <div class="min-w-0 text-[11px] font-semibold text-gray-200 truncate">${escapeHtml(layer.recommendedTemplate.name)}</div>
                  <span data-product-layer-benchmark="${escapeHtml(benchmark.status)}" class="shrink-0 rounded-full border px-2 py-0.5 text-[10px] ${benchmarkBadgeClass(benchmark.status)}">${escapeHtml(benchmark.label)}</span>
                </div>
                <div class="mt-1 text-[10px] leading-relaxed text-gray-500">${escapeHtml(layer.sizePresets.slice(0, 3).join(' / ') || '默认尺寸')}</div>
              </div>
              <div class="mt-3 flex flex-wrap gap-2">
                <button class="product-use-template-layer px-3 py-2 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-[11px] text-accent transition" data-template-id="${escapeHtml(layer.recommendedTemplate.id)}">套用推荐</button>
                <button class="product-add-template-layer-shot px-3 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 border border-line text-[11px] text-gray-200 transition" data-template-id="${escapeHtml(layer.recommendedTemplate.id)}">添加单张</button>
              </div>
              <div class="mt-3 flex flex-wrap gap-1.5">
                ${layer.templates.map(template => `
                  <button class="product-use-template-layer rounded-full border px-2 py-1 text-[10px] transition ${template.id === selectedTemplateId ? 'border-accent/50 bg-accent/15 text-accent' : 'border-line bg-bg-800 text-gray-400 hover:text-gray-200'}" data-template-id="${escapeHtml(template.id)}">${escapeHtml(template.name)}</button>
                `).join('')}
              </div>
            </article>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function benchmarkBadgeClass(status) {
  return {
    stable: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    review_required: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    rerun_required: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
    untested: 'border-line bg-bg-800 text-gray-400',
  }[status] || 'border-line bg-bg-800 text-gray-400';
}

function visualStyleOptionList(selectedId) {
  return PRODUCT_VISUAL_STYLE_PRESET_GROUPS.map(group => {
    const options = PRODUCT_VISUAL_STYLE_PRESETS
      .filter(preset => preset.groupId === group.id)
      .map(preset =>
        `<option value="${escapeHtml(preset.id)}" ${preset.id === selectedId ? 'selected' : ''}>${escapeHtml(preset.name)}</option>`
      ).join('');
    return `<optgroup label="${escapeHtml(group.name)}">${options}</optgroup>`;
  }).join('');
}

function getProductImageModelOptions(showcase, apiConfig) {
  const providerId = apiConfig.provider === 'custom'
    ? apiConfig.detectedProviderId
    : (apiConfig.provider || 'runninghub');
  const provider = getProviderInfo(providerId);
  const providerModels = (provider?.models || []).filter(model =>
    !model.type || model.type === 'text-to-image' || model.type === 'image-to-image' || model.type === 'ai-app'
  );
  const scannedModels = (apiConfig.scannedModels || []).filter(model =>
    model.type === 'image' || /image|图|文生图|图生图/i.test(`${model.type || ''} ${model.category || ''} ${model.categoryLabel || ''}`)
  );

  const selectedId = showcase.imageModel || apiConfig.imageModel || DEFAULT_PRODUCT_IMAGE_MODEL;
  const items = [
    {
      id: DEFAULT_PRODUCT_IMAGE_MODEL,
      name: 'GPT Image 2（推荐默认）',
      desc: '商品图质感和提示词理解更稳',
      group: '推荐',
    },
    ...providerModels.map(model => ({
      id: model.id,
      name: model.name || model.id,
      desc: model.desc || model.categoryLabel || '',
      group: model.group || `${provider?.name || '当前供应商'}模型`,
    })),
    ...scannedModels.map(model => ({
      id: model.id,
      name: model.name || model.id,
      desc: model.categoryLabel || model.category || '',
      group: '已扫描模型',
    })),
  ];

  const seen = new Set();
  const unique = items.filter(item => {
    if (!item.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
  if (selectedId && !seen.has(selectedId)) {
    unique.unshift({
      id: selectedId,
      name: `${selectedId}（自定义）`,
      desc: '当前商品图项目自定义模型',
      group: '自定义',
    });
  }

  const groups = {};
  for (const item of unique) {
    const group = item.group || '其他';
    if (!groups[group]) groups[group] = [];
    groups[group].push(item);
  }
  return Object.entries(groups).map(([group, models]) =>
    `<optgroup label="${escapeHtml(group)}">${models.map(model =>
      `<option value="${escapeHtml(model.id)}" ${model.id === selectedId ? 'selected' : ''}>${escapeHtml(model.name)}${model.desc ? ` — ${escapeHtml(model.desc)}` : ''}</option>`
    ).join('')}</optgroup>`
  ).join('');
}

function renderPillList(items, emptyText) {
  if (!items.length) return `<span class="text-[11px] text-gray-500">${escapeHtml(emptyText)}</span>`;
  return items.map(item =>
    `<span class="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90">${escapeHtml(item)}</span>`
  ).join('');
}

function renderProductServicePoster(showcase) {
  const poster = buildProductServicePoster(showcase);
  const accent = poster.theme.accent;
  return `
    <div id="productServicePosterCard" class="overflow-hidden rounded-xl border border-line/60 shadow-2xl shadow-black/20" style="background:${escapeHtml(poster.theme.background)}">
      <div class="relative aspect-[4/5] min-h-[520px] p-6 sm:p-8">
        <div class="absolute inset-x-0 top-0 h-1" style="background:${escapeHtml(accent)}"></div>
        <div class="flex h-full flex-col">
          <div class="flex items-start justify-between gap-4">
            <div>
              <div class="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/55">${escapeHtml(poster.offer)}</div>
              <h3 class="mt-3 max-w-[420px] text-3xl font-black leading-tight text-white">${escapeHtml(poster.title)}</h3>
              <p class="mt-3 max-w-[430px] text-sm leading-relaxed text-white/68">${escapeHtml(poster.subtitle)}</p>
            </div>
            <div class="shrink-0 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white/80">接单展示</div>
          </div>

          <div class="mt-6 rounded-lg border border-white/12 bg-black/18 p-4">
            <div class="text-[11px] text-white/45">服务范围</div>
            <div class="mt-2 flex flex-wrap gap-2">${renderPillList(poster.deliverables, '尚未填写交付内容')}</div>
          </div>

          <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-[1.1fr_0.9fr]">
            <div class="rounded-lg border border-white/12 bg-white/[0.06] p-4">
              <div class="text-[11px] text-white/45">合作流程</div>
              <div class="mt-3 space-y-2">
                ${poster.process.map((item, index) => `
                  <div class="flex items-center gap-2 text-xs text-white/78">
                    <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-black" style="background:${escapeHtml(accent)}">${index + 1}</span>
                    <span>${escapeHtml(item)}</span>
                  </div>
                `).join('') || '<div class="text-[11px] text-white/45">尚未填写流程</div>'}
              </div>
            </div>
            <div class="rounded-lg border border-white/12 bg-white/[0.06] p-4">
              <div class="text-[11px] text-white/45">适用品类</div>
              <div class="mt-2 text-sm font-semibold leading-relaxed text-white">${escapeHtml(poster.productLine)}</div>
              <div class="mt-3 text-[11px] leading-relaxed text-white/62">${escapeHtml(poster.proof)}</div>
            </div>
          </div>

          <div class="mt-5 rounded-lg border border-white/12 bg-black/16 p-4">
            <div class="text-[11px] text-white/45">核心卖点</div>
            <div class="mt-2 flex flex-wrap gap-2">${renderPillList(poster.sellingPoints, '保存商品卖点后自动展示')}</div>
          </div>

          <div class="mt-auto flex items-end justify-between gap-4 pt-5">
            <div class="text-[11px] leading-relaxed text-white/55">商品资料 / 参考图 / 风格方向越完整，成图越稳定</div>
            <div class="rounded-lg px-4 py-2 text-right text-sm font-bold text-black" style="background:${escapeHtml(accent)}">${escapeHtml(poster.callToAction)}</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function shotStatusLabel(status) {
  return {
    draft: '草稿',
    pending: '等待',
    running: '生成中',
    completed: '完成',
    failed: '失败',
  }[status] || status || '草稿';
}

function shotStatusClass(status) {
  return {
    draft: 'bg-bg-700 text-gray-400 border-line',
    pending: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    running: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
    completed: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    failed: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
  }[status] || 'bg-bg-700 text-gray-400 border-line';
}

function taskStatusLabel(status) {
  return {
    pending: '等待',
    running: '生成中',
    completed: '完成',
    failed: '失败',
  }[status] || status || '未知';
}

function taskStatusClass(status) {
  return {
    pending: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
    running: 'border-sky-500/25 bg-sky-500/10 text-sky-300',
    completed: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
    failed: 'border-rose-500/25 bg-rose-500/10 text-rose-300',
  }[status] || 'border-line bg-bg-800 text-gray-400';
}

function queueStorageLabel(status) {
  if (status?.storageBackend === 'indexeddb') return 'IndexedDB';
  if (status?.storageBackend === 'initializing') return '初始化';
  if (status?.storageBackend) return 'localStorage 兜底';
  return '未知';
}

function renderReference(showcase) {
  if (showcase.referenceImageUrl) {
    return `
      <div class="relative aspect-square rounded-lg overflow-hidden border border-line/50 bg-bg-900">
        <img loading="lazy" src="${escapeHtml(showcase.referenceImageUrl)}" class="w-full h-full object-cover" alt="商品参考图" />
        <div class="absolute bottom-0 left-0 right-0 px-2 py-1 bg-black/60 text-[10px] text-gray-300 truncate">${escapeHtml(showcase.referenceImageName || '参考图')}</div>
      </div>
    `;
  }
  return `
    <label class="aspect-square rounded-lg border border-dashed border-line/60 bg-bg-900/60 flex flex-col items-center justify-center cursor-pointer hover:border-accent/50 transition">
      <span class="text-xl mb-1">+</span>
      <span class="text-[11px] text-gray-500">上传参考图</span>
      <input id="productReferenceInput" type="file" accept="image/*" class="hidden" />
    </label>
  `;
}

function qualityBadgeClass(level) {
  return {
    strong: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    ready: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    warn: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    bad: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  }[level] || 'bg-bg-700 text-gray-400 border-line';
}

function deliveryDecisionClass(level) {
  return {
    deliverable: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
    review: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
    rerun: 'border-rose-500/25 bg-rose-500/10 text-rose-300',
    blocked: 'border-line bg-bg-800 text-gray-400',
  }[level] || 'border-line bg-bg-800 text-gray-400';
}

function commercialDecisionClass(status) {
  return {
    showcase_ready: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    review_required: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    not_recommended: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  }[status] || 'border-line bg-bg-800 text-gray-400';
}

function deliveryBriefClass(status) {
  return {
    ready: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
    needs_more_outputs: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
    needs_rerun: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
    blocked: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
  }[status] || 'border-line bg-bg-800 text-gray-400';
}

function storefrontStatusClass(status) {
  return {
    ready: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
    review: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
    blocked: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
    draft: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  }[status] || 'border-line bg-bg-800 text-gray-400';
}

function orderSimulationClass(status) {
  return {
    ready: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
    running: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
    blocked: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
    draft: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  }[status] || 'border-line bg-bg-800 text-gray-400';
}

function finalChecklistClass(status) {
  return {
    ready: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
    review: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
    blocked: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
    draft: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  }[status] || 'border-line bg-bg-800 text-gray-400';
}

function buildProductBatchTaskBoard(showcase) {
  const queue = getTaskQueue();
  const queueStatus = queue.getStatus ? queue.getStatus() : {};
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  const shotById = new Map(shots.map(shot => [shot.id, shot]));
  const tasks = (Array.isArray(queue.tasks) ? queue.tasks : [])
    .filter(task => task?.source === 'product-showcase' && shotById.has(task.productShotId));
  const statusCounts = tasks.reduce((acc, task) => {
    const status = task.status || 'pending';
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});
  const active = (statusCounts.pending || 0) + (statusCounts.running || 0);
  const linkedShotIds = new Set(tasks.map(task => task.productShotId).filter(Boolean));
  const missingQueueShots = shots.filter(shot => !linkedShotIds.has(shot.id) && shot.status !== 'completed');
  const recentTasks = [...tasks]
    .sort((a, b) => (b.startedAt || b.createdAt || 0) - (a.startedAt || a.createdAt || 0))
    .slice(0, 5)
    .map(task => ({
      ...task,
      shotTitle: shotById.get(task.productShotId)?.title || '商品图任务',
    }));
  const nextAction = statusCounts.failed
    ? `处理 ${statusCounts.failed} 个失败任务`
    : active
      ? `等待 ${active} 个队列任务完成`
      : missingQueueShots.length
        ? `还有 ${missingQueueShots.length} 张方案尚未入队`
        : tasks.length
          ? '当前批次已完成队列流转'
          : '还没有提交商品图任务';

  return {
    tasks,
    recentTasks,
    total: tasks.length,
    active,
    linkedShots: linkedShotIds.size,
    missingQueueShots,
    statusCounts,
    queueStatus,
    storageLabel: queueStorageLabel(queueStatus),
    nextAction,
  };
}

function toDisplayText(value) {
  return String(value ?? '').trim();
}

function workflowStepClass(status) {
  return {
    done: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
    active: 'border-accent/45 bg-accent/10 text-accent',
    blocked: 'border-amber-500/35 bg-amber-500/10 text-amber-200',
    pending: 'border-line bg-bg-800/45 text-gray-400',
  }[status] || 'border-line bg-bg-800/45 text-gray-400';
}

function acceptanceStatusClass(status) {
  return {
    accepted: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
    running: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
    blocked: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
    needs_work: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  }[status] || 'border-line bg-bg-800 text-gray-400';
}

function buildProductWorkflowGuide(showcase, outputReport, clientPack, promptQualityReport) {
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  const metrics = outputReport.metrics || {};
  const briefReady = !!(toDisplayText(showcase.productName) && toDisplayText(showcase.category) && toDisplayText(showcase.sellingPoints));
  const modelReady = !!toDisplayText(showcase.imageModelCustom || showcase.imageModel);
  const templateReady = !!toDisplayText(showcase.promptTemplateId) && !!toDisplayText(showcase.visualStylePresetId);
  const planReady = shots.length > 0;
  const promptReady = planReady && promptQualityReport.total > 0 && promptQualityReport.ready;
  const pendingCount = metrics.pending || 0;
  const completedCount = metrics.completed || 0;
  const failedCount = metrics.failed || 0;
  const allGenerated = planReady && completedCount >= shots.length && pendingCount === 0 && failedCount === 0;
  const rerunCount = clientPack.rerunPlan?.items?.length || 0;
  const deliveryReady = !!clientPack.ready;
  const selectedCount = clientPack.portfolio?.selectedShots?.length || 0;

  const steps = [
    {
      id: 'brief',
      label: '商品资料',
      done: briefReady,
      active: !briefReady,
      note: briefReady ? showcase.productName : '等待商品信息',
    },
    {
      id: 'model',
      label: '出图设置',
      done: briefReady && modelReady && templateReady,
      active: briefReady && !(modelReady && templateReady),
      note: modelReady ? (showcase.imageModelCustom || showcase.imageModel) : '未选模型',
    },
    {
      id: 'plan',
      label: '展示方案',
      done: planReady,
      active: briefReady && modelReady && !planReady,
      note: planReady ? `${shots.length} 张方案` : '未生成方案',
    },
    {
      id: 'prompt',
      label: '提示词检查',
      done: promptReady,
      active: planReady && !promptReady,
      note: planReady ? `${promptQualityReport.readyCount}/${promptQualityReport.total} 通过` : '等待方案',
    },
    {
      id: 'generate',
      label: '批量出图',
      done: allGenerated,
      active: promptReady && !allGenerated,
      note: planReady ? `${completedCount}/${shots.length} 已成图` : '等待方案',
    },
    {
      id: 'delivery',
      label: '客户交付',
      done: deliveryReady,
      active: allGenerated && !deliveryReady,
      note: selectedCount ? `${selectedCount} 张精选` : '等待成图',
    },
  ].map(step => ({
    ...step,
    status: step.done ? 'done' : step.active ? 'active' : 'pending',
  }));

  let next = {
    action: 'download-client-pack',
    label: '导出客户作品集',
    title: deliveryReady ? '交付包已可导出' : '整理交付包',
    detail: deliveryReady ? '作品集、报价说明和交付清单已具备导出条件。' : '成图已就绪后，可以先导出作品集给客户预览。',
    disabled: false,
  };
  if (!briefReady) {
    next = {
      action: 'apply-sample-pack',
      label: '一键生成样片包',
      title: '先确定商品样板',
      detail: '套用样片包会自动填充商品信息、服务说明和展示方案。',
      disabled: false,
    };
  } else if (!planReady) {
    next = {
      action: 'build-plan',
      label: '生成六图方案',
      title: '生成展示方案',
      detail: '客户商品资料已可用，下一步生成主图、海报、场景、细节等展示图方案。',
      disabled: false,
    };
  } else if (!promptReady) {
    next = {
      action: 'optimize-prompts',
      label: '优化提示词',
      title: '先检查出图提示词',
      detail: '补齐主体完整、文字安全、光影材质和平台适配信息后再批量出图。',
      disabled: false,
    };
  } else if (pendingCount > 0) {
    next = {
      action: 'wait-queue',
      label: '等待队列完成',
      title: '出图队列运行中',
      detail: `还有 ${pendingCount} 张图在队列中，完成后再做质检和交付。`,
      disabled: true,
    };
  } else if (!allGenerated) {
    next = {
      action: completedCount ? 'generate-missing' : 'generate-all',
      label: completedCount ? '生成缺图' : '批量生成',
      title: '进入批量出图',
      detail: completedCount ? '补齐未成图方案，保持整套作品集完整。' : '使用当前模型把全部展示方案加入生成队列。',
      disabled: false,
    };
  } else if (rerunCount > 0) {
    next = {
      action: 'queue-reruns',
      label: '重跑风险图',
      title: '先处理风险图',
      detail: `质检发现 ${rerunCount} 张需要重跑或复核，建议先清理后再交付。`,
      disabled: false,
    };
  }

  return { steps, next };
}

function renderProductAcceptancePanel(acceptance) {
  const stages = Array.isArray(acceptance.stages) ? acceptance.stages : [];
  const nextActions = Array.isArray(acceptance.nextActions) ? acceptance.nextActions : [];
  return `
    <div data-product-e2e-acceptance="${escapeHtml(acceptance.status || 'needs_work')}" data-product-e2e-score="${acceptance.score || 0}" class="rounded-xl border ${acceptanceStatusClass(acceptance.status)} p-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div class="text-xs font-semibold">整单完成度</div>
          <h2 class="mt-1 text-lg font-bold">${escapeHtml(acceptance.statusLabel || '待补齐验收项')}</h2>
          <p class="mt-1 text-xs leading-relaxed text-gray-300">${acceptance.metrics?.readyStages || 0}/${acceptance.metrics?.totalStages || stages.length} 项通过 · 提示词 ${acceptance.metrics?.promptQualityScore || 0} · 成图检查 ${acceptance.metrics?.outputAuditRate || 0}%</p>
        </div>
        <div class="shrink-0 text-left lg:text-right">
          <div class="text-[10px] text-gray-400">验收分</div>
          <div class="text-3xl font-bold">${acceptance.score || 0}</div>
        </div>
      </div>
      <div class="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4 2xl:grid-cols-8">
        ${stages.map(stage => `
          <div data-product-e2e-stage="${escapeHtml(stage.id)}" data-product-e2e-stage-ready="${stage.ready ? 'true' : 'false'}" class="min-h-[84px] rounded-lg border border-current/20 bg-bg-900/35 px-3 py-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-semibold">${escapeHtml(stage.label)}</span>
              <span class="rounded-full border border-current/25 px-1.5 py-0.5 text-[10px]">${stage.ready ? '通过' : '待补'}</span>
            </div>
            <div class="mt-2 line-clamp-2 text-[10px] leading-relaxed text-gray-300">${escapeHtml(stage.evidence || '')}</div>
          </div>
        `).join('')}
      </div>
      <div class="mt-3 flex flex-wrap gap-1.5">
        ${(nextActions.length ? nextActions : ['当前验收项已闭环，可以导出客户作品集。']).map(item =>
          `<span class="rounded-full border border-current/20 bg-bg-900/45 px-2 py-1 text-[10px] text-gray-300">${escapeHtml(item)}</span>`
        ).join('')}
      </div>
    </div>
  `;
}

function renderProductWorkflowGuide(showcase, outputReport, clientPack, promptQualityReport, guideOverride = null) {
  const guide = guideOverride || buildProductWorkflowGuide(showcase, outputReport, clientPack, promptQualityReport);
  return `
    <div data-product-flow-guide="ready" class="rounded-xl border border-line bg-bg-900/40 p-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div class="text-xs font-semibold text-accent">接单流程</div>
          <h2 class="mt-1 text-lg font-bold text-gray-100">${escapeHtml(guide.next.title)}</h2>
          <p class="mt-1 text-xs leading-relaxed text-gray-500">${escapeHtml(guide.next.detail)}</p>
        </div>
        <a href="#productNameInput" class="rounded-lg border border-line bg-bg-800 px-3 py-2 text-center text-[11px] text-gray-300 hover:bg-bg-700">直接去填商品资料</a>
      </div>
      <div class="mt-4 grid grid-cols-2 gap-2 md:grid-cols-3 2xl:grid-cols-6">
        ${guide.steps.map((step, index) => `
          <div data-product-flow-step="${escapeHtml(step.id)}" data-product-flow-status="${escapeHtml(step.status)}" class="min-h-[92px] rounded-lg border px-3 py-3 ${workflowStepClass(step.status)}">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-bold uppercase tracking-wide">${String(index + 1).padStart(2, '0')}</span>
              <span class="rounded-full border border-current/25 px-2 py-0.5 text-[10px]">${step.status === 'done' ? '完成' : step.status === 'active' ? '当前' : '待处理'}</span>
            </div>
            <div class="mt-2 text-xs font-semibold">${escapeHtml(step.label)}</div>
            <div class="mt-1 line-clamp-2 text-[11px] leading-relaxed opacity-75">${escapeHtml(step.note)}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderShowcaseExamplePanel(showcase) {
  const selected = getProductShowcaseExample(showcase.showcaseExampleId || PRODUCT_SHOWCASE_EXAMPLES[0].id);
  const selectedPack = getProductSamplePack(showcase.samplePackId || PRODUCT_SAMPLE_PACKS[0].id);
  return `
    <div id="productTemplateStarter" data-product-template-starter="ready" data-product-order-wizard="ready" class="rounded-xl border border-accent/25 bg-bg-900/55 p-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div class="text-xs font-semibold text-accent">不会用就从这里开始</div>
          <h2 class="mt-1 text-xl font-bold text-gray-100">先点一个模板，系统会帮你填好大部分内容</h2>
          <p class="mt-1 max-w-3xl text-xs leading-relaxed text-gray-500">你只需要先选一种接单场景，下面的商品资料、说明图和套图方案会自动带出来。后面想精修时，再去改商品名、卖点、风格和模型。</p>
        </div>
        <div class="grid grid-cols-3 gap-2 text-center text-[10px] text-gray-400">
          ${[
            ['1', '套模板'],
            ['2', '改商品资料'],
            ['3', '生成给客户看'],
          ].map(([number, label]) => `
            <div class="min-w-[82px] rounded-lg border border-line/60 bg-bg-800/45 px-3 py-2">
              <div class="mx-auto mb-1 flex h-6 w-6 items-center justify-center rounded-full border border-accent/30 bg-accent/10 text-xs font-bold text-accent">${number}</div>
              <div>${label}</div>
            </div>
          `).join('')}
        </div>
      </div>
      <div class="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div class="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-gray-100">我想直接出一整套图</h3>
            <span class="rounded-full border border-emerald-500/25 px-2 py-0.5 text-[10px] text-emerald-300">最简单</span>
          </div>
          <p class="mt-1 min-h-[34px] text-[11px] leading-relaxed text-gray-400">适合接单展示、闲鱼/淘宝服务页、给客户看样板。点一下会自动生成一套商品图方案。</p>
          <label class="mt-3 block">
            <span class="text-[11px] text-gray-500">选择你要接的商品类型</span>
            <select id="productSamplePackSelect" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
              ${PRODUCT_SAMPLE_PACKS.map(pack =>
                `<option value="${escapeHtml(pack.id)}" ${pack.id === selectedPack.id ? 'selected' : ''}>${escapeHtml(pack.name)}</option>`
              ).join('')}
            </select>
          </label>
          <p class="mt-2 min-h-[34px] text-[11px] leading-relaxed text-gray-400">${escapeHtml(selectedPack.description)}</p>
          <button id="btnProductApplySamplePack" class="mt-2 w-full px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-medium text-emerald-300 transition">就用这个模板开始</button>
        </div>

        <div class="rounded-lg border border-accent/25 bg-accent/5 p-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-semibold text-gray-100">我想照着案例改</h3>
            <span class="rounded-full border border-accent/25 px-2 py-0.5 text-[10px] text-accent">案例</span>
          </div>
          <p class="mt-1 min-h-[34px] text-[11px] leading-relaxed text-gray-400">适合不知道怎么写服务说明、怎么排展示图时使用。先套案例，再把商品换成自己的。</p>
          <label class="mt-3 block">
            <span class="text-[11px] text-gray-500">选择一个现成案例</span>
            <select id="productShowcaseExampleSelect" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
              ${PRODUCT_SHOWCASE_EXAMPLES.map(example =>
                `<option value="${escapeHtml(example.id)}" ${example.id === selected.id ? 'selected' : ''}>${escapeHtml(example.name)}</option>`
              ).join('')}
            </select>
          </label>
          <p class="mt-2 min-h-[34px] text-[11px] leading-relaxed text-gray-400">${escapeHtml(selected.category)} · ${escapeHtml(selected.serviceTitle)} · ${escapeHtml(selected.sellingPoints)}</p>
          <button id="btnProductApplyExample" class="mt-2 w-full px-3 py-2 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-xs font-medium text-accent transition">套用这个案例</button>
        </div>

        <div class="rounded-lg border border-line/60 bg-bg-800/45 p-3">
          <h3 class="text-sm font-semibold text-gray-100">我已经有客户资料</h3>
          <p class="mt-1 min-h-[34px] text-[11px] leading-relaxed text-gray-400">适合客户已经给了商品名、卖点、参考图。直接往下填资料，再生成套图。</p>
          <div class="mt-3 space-y-2 text-[11px] leading-relaxed text-gray-400">
            <div><span class="text-gray-200">先填：</span>商品名称、品类、卖点、外观细节</div>
            <div><span class="text-gray-200">再选：</span>平台、画面风格、出图模型</div>
            <div><span class="text-gray-200">最后：</span>生成套图，右侧会告诉你能不能交付</div>
          </div>
          <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            <a href="#productNameInput" class="rounded-lg border border-line bg-bg-700 px-3 py-2 text-center text-[11px] text-gray-200 hover:bg-bg-600">去填客户商品资料</a>
            <a href="#productPromptTemplateSelect" class="rounded-lg border border-line bg-bg-700 px-3 py-2 text-center text-[11px] text-gray-200 hover:bg-bg-600">高级：选单张图用途</a>
          </div>
        </div>
      </div>
      <div class="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-gray-500">
        <span>先不用看也可以：</span>
        <a href="#productTemplateGallery" class="rounded-full border border-line bg-bg-800 px-3 py-1 text-gray-300 hover:bg-bg-700">模板图库</a>
        <a href="#productBenchmarkGallery" class="rounded-full border border-line bg-bg-800 px-3 py-1 text-gray-300 hover:bg-bg-700">真实样例库</a>
      </div>
    </div>
  `;
}

function renderProductTemplateMapPanel(showcase, promptTemplate, visualStylePreset, benchmarkSummary) {
  const selectedPack = getProductSamplePack(showcase.samplePackId || PRODUCT_SAMPLE_PACKS[0].id);
  const selectedExample = getProductShowcaseExample(showcase.showcaseExampleId || PRODUCT_SHOWCASE_EXAMPLES[0].id);
  return `
    <div data-product-template-map="ready" class="rounded-xl border border-line bg-bg-900/40 p-4">
      <div class="flex items-start justify-between gap-3">
        <div>
          <h2 class="text-sm font-semibold text-gray-100">当前选择</h2>
          <p class="mt-0.5 text-[11px] leading-relaxed text-gray-500">这里不用操作，只显示你现在套用的是哪组商品图方案。</p>
        </div>
        <span class="shrink-0 rounded-full border border-line/60 bg-bg-800/60 px-2 py-0.5 text-[10px] text-gray-400">状态</span>
      </div>
      <div class="mt-3 space-y-2">
        <div class="rounded-lg border border-line/60 bg-bg-800/45 p-3">
          <div class="text-[10px] text-gray-500">成套模板图</div>
          <div class="mt-1 text-xs font-semibold text-gray-100">${escapeHtml(selectedPack.name)}</div>
          <div class="mt-1 line-clamp-2 text-[11px] leading-relaxed text-gray-500">${escapeHtml(selectedPack.description)}</div>
        </div>
        <div class="rounded-lg border border-line/60 bg-bg-800/45 p-3">
          <div class="text-[10px] text-gray-500">商品案例</div>
          <div class="mt-1 text-xs font-semibold text-gray-100">${escapeHtml(selectedExample.name)}</div>
          <div class="mt-1 line-clamp-2 text-[11px] leading-relaxed text-gray-500">${escapeHtml(selectedExample.category)} · ${escapeHtml(selectedExample.productName)}</div>
        </div>
        <div class="rounded-lg border border-line/60 bg-bg-800/45 p-3">
          <div class="text-[10px] text-gray-500">单张图用途</div>
          <div class="mt-1 text-xs font-semibold text-gray-100">${escapeHtml(promptTemplate.name)}</div>
          <div class="mt-1 text-[11px] leading-relaxed text-gray-500">${escapeHtml(visualStylePreset.name)} · 已测样例 ${benchmarkSummary.success}/${benchmarkSummary.total}</div>
        </div>
      </div>
      <div class="mt-3 grid grid-cols-1 gap-2">
        <a href="#productTemplateStarter" class="rounded-lg border border-line bg-bg-800 px-3 py-2 text-center text-[11px] text-gray-300 hover:bg-bg-700">回到开始选择</a>
        <a href="#productPromptTemplateSelect" class="rounded-lg border border-line bg-bg-800 px-3 py-2 text-center text-[11px] text-gray-300 hover:bg-bg-700">调整单张图用途</a>
      </div>
    </div>
  `;
}

function renderProductTemplateGallery(showcase) {
  const entries = getProductRealSampleLibrary();
  return `
    <div id="productTemplateGallery" data-product-template-gallery="ready" class="rounded-xl border border-line bg-bg-900/40 p-4">
      <div class="flex items-start justify-between gap-3 mb-3">
        <div>
          <h2 class="text-sm font-semibold text-gray-100">商品模板图</h2>
          <p class="text-[11px] text-gray-500 mt-0.5">选择商品类型后直接套用成套商品资料、服务说明和展示图方案。</p>
        </div>
        <span class="shrink-0 rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] text-accent">${entries.length} 套模板图</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
        ${entries.map(entry => {
          const pack = getProductSamplePack(entry.packId);
          const coverUrl = getProductRealSampleAssetUrl(entry, entry.coverFile);
          const previewUrl = getProductRealSampleAssetUrl(entry, entry.previewFiles?.[0] || entry.coverFile);
          return `
            <article class="overflow-hidden rounded-lg border border-line/60 bg-bg-800/50">
              <div class="relative aspect-[4/3] bg-bg-800">
                <img loading="lazy" src="${escapeHtml(coverUrl)}" alt="${escapeHtml(pack.name)}" class="absolute inset-0 h-full w-full object-cover" onerror="this.remove()" />
                <img loading="lazy" src="${escapeHtml(previewUrl)}" alt="${escapeHtml(pack.name)} preview" class="absolute inset-0 h-full w-full object-cover opacity-0" />
                <div class="absolute inset-x-0 bottom-0 bg-black/65 px-3 py-2">
                  <div class="text-sm font-semibold text-white">${escapeHtml(pack.name)}</div>
                  <div class="mt-1 text-[11px] text-white/75">${escapeHtml(entry.bestFor)}</div>
                </div>
              </div>
              <div class="p-3 space-y-2">
                <div class="flex flex-wrap gap-1.5">${renderPillList(entry.tags || [], '商品模板图')}</div>
                <div class="text-[11px] leading-relaxed text-gray-400">${escapeHtml(pack.description)}</div>
                <div class="flex flex-wrap gap-2">
                  <button class="px-3 py-2 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-[11px] text-accent transition product-use-sample-pack" data-pack-id="${escapeHtml(entry.packId)}">套用模板图</button>
                  <button class="px-3 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 border border-line text-[11px] text-gray-200 transition product-copy-sample-pack-prompt" data-pack-id="${escapeHtml(entry.packId)}">复制示例 Prompt</button>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderProductBenchmarkGallery() {
  const summary = getProductImageBenchmarkSummary();
  const items = getProductBenchmarkGalleryItems();
  const filters = getProductBenchmarkGalleryFilters();
  const commercialPlan = getProductCommercialBenchmarkPlan();
  const nextTargets = commercialPlan.targets.filter(item => item.status === 'needs_live_benchmark').slice(0, 4);
  const directCount = items.filter(item => item.readyForShowcase).length;
  const statusCounts = filters.counts.byStatus || {};
  return `
    <div id="productBenchmarkGallery" data-product-benchmark-gallery="ready" class="rounded-xl border border-line bg-bg-900/40 p-4">
      <div class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <div class="text-xs font-semibold text-accent">真实出图验收</div>
          <h2 class="mt-1 text-sm font-semibold text-gray-100">接单展示样例库</h2>
          <p class="mt-1 text-[11px] leading-relaxed text-gray-500">来自 ${escapeHtml(summary.model)} live benchmark，可作为报价沟通和作品集筛选的基础样例。</p>
        </div>
        <div class="grid grid-cols-3 gap-2 text-center">
          <div class="rounded-lg border border-line/60 bg-bg-800/45 px-3 py-2">
            <div class="text-[10px] text-gray-500">成功</div>
            <div class="text-sm font-bold text-emerald-300">${summary.success}/${summary.total}</div>
          </div>
          <div class="rounded-lg border border-line/60 bg-bg-800/45 px-3 py-2">
            <div class="text-[10px] text-gray-500">Prompt</div>
            <div class="text-sm font-bold text-accent">${summary.promptReady}/${summary.total}</div>
          </div>
          <div class="rounded-lg border border-line/60 bg-bg-800/45 px-3 py-2">
            <div class="text-[10px] text-gray-500">直展</div>
            <div class="text-sm font-bold text-gray-100">${directCount}/${items.length}</div>
          </div>
        </div>
      </div>
      <div data-product-showcase-gallery-v2="ready" class="mt-4 rounded-lg border border-line/60 bg-bg-800/35 p-3">
        <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div class="text-[11px] font-semibold text-gray-200">展示图库 V2</div>
            <p class="mt-1 text-[11px] leading-relaxed text-gray-500">按商业状态、品类和模板整理真实样图，优先使用“可展示”，食品/线稿/服务说明图保留复核标记。</p>
          </div>
          <div class="flex flex-wrap gap-2">
            ${filters.statusOptions.map(item => `<span class="rounded-full border px-2.5 py-1 text-[10px] ${commercialDecisionClass(item.id)}">${escapeHtml(item.label)} ${statusCounts[item.id] || 0}</span>`).join('')}
          </div>
        </div>
        <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div class="rounded-lg border border-line/50 bg-bg-900/35 px-3 py-2">
            <div class="text-[10px] text-gray-500">品类覆盖</div>
            <div class="mt-1 text-sm font-semibold text-gray-100">${filters.categoryOptions.length} 类</div>
            <div class="mt-1 text-[10px] leading-relaxed text-gray-500 line-clamp-2">${escapeHtml(filters.categoryOptions.map(item => item.label).join(' / '))}</div>
          </div>
          <div class="rounded-lg border border-line/50 bg-bg-900/35 px-3 py-2">
            <div class="text-[10px] text-gray-500">用途模板</div>
            <div class="mt-1 text-sm font-semibold text-gray-100">${filters.templateOptions.length} 种</div>
            <div class="mt-1 text-[10px] leading-relaxed text-gray-500 line-clamp-2">${escapeHtml(filters.templateOptions.map(item => item.label).join(' / '))}</div>
          </div>
          <div class="rounded-lg border border-line/50 bg-bg-900/35 px-3 py-2">
            <div class="text-[10px] text-gray-500">推荐动作</div>
            <div class="mt-1 text-sm font-semibold text-gray-100">先展示，后复核</div>
            <div class="mt-1 text-[10px] leading-relaxed text-gray-500">接单沟通先用可展示样图；交付前再检查食品文字、线稿结构和服务说明图布局。</div>
          </div>
        </div>
      </div>
      <div data-product-commercial-benchmark-plan="ready" class="mt-4 rounded-lg border border-line/60 bg-bg-800/35 p-3">
        <div class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <div class="text-[11px] font-semibold text-gray-200">商业化覆盖计划</div>
            <p class="mt-1 text-[11px] leading-relaxed text-gray-500">已实测 ${commercialPlan.liveTargets}/${commercialPlan.total}，展示候选 ${commercialPlan.showcaseReady}，交付前复核 ${commercialPlan.reviewRequired}，待有效 Key 后补测 ${commercialPlan.needsLive}。</p>
          </div>
          <span class="shrink-0 rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[10px] text-accent">覆盖率 ${commercialPlan.coverageRate}%</span>
        </div>
        ${nextTargets.length ? `
          <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            ${nextTargets.map(item => `
              <div class="rounded-lg border border-line/50 bg-bg-900/35 px-3 py-2">
                <div class="text-[11px] font-semibold text-gray-200 line-clamp-1">${escapeHtml(item.useCase)}</div>
                <div class="mt-1 text-[10px] leading-relaxed text-gray-500 line-clamp-2">${escapeHtml(item.label)}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
      <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-3">
        ${items.map(item => `
          <article data-product-benchmark-gallery-item="${escapeHtml(item.id)}" data-product-benchmark-gallery-status="${escapeHtml(item.benchmarkStatus)}" data-product-showcase-status="${escapeHtml(item.showcaseStatus)}" data-product-gallery-category="${escapeHtml(item.categoryTemplateId)}" data-product-gallery-template="${escapeHtml(item.templateId)}" class="overflow-hidden rounded-lg border border-line/60 bg-bg-800/50">
            <div class="relative aspect-[4/3] bg-bg-800">
              <div class="absolute inset-0 flex items-center justify-center px-3 text-center text-[11px] leading-relaxed text-gray-500">本地样图未预览</div>
              ${item.imageUrl ? `<img loading="lazy" src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.title)}" class="absolute inset-0 h-full w-full object-cover" onerror="this.remove()" />` : ''}
              <div class="absolute left-2 top-2 rounded-full border px-2 py-0.5 text-[10px] ${benchmarkBadgeClass(item.benchmarkStatus)}">${escapeHtml(item.benchmarkLabel)}</div>
              <div class="absolute right-2 top-2 rounded-full border px-2 py-0.5 text-[10px] ${commercialDecisionClass(item.showcaseStatus)}">${escapeHtml(item.showcaseLabel)}</div>
            </div>
            <div class="space-y-2 p-3">
              <div>
                <div class="text-sm font-semibold text-gray-100">${escapeHtml(item.title)}</div>
                <div class="mt-1 text-[11px] text-gray-500">${escapeHtml(item.categoryLabel)} · ${escapeHtml(item.useCase)}</div>
              </div>
              <p class="min-h-[34px] text-[11px] leading-relaxed text-gray-400 line-clamp-2">${escapeHtml(item.notes[0] || '已通过真实出图验收，可进入接单展示候选。')}</p>
              <div class="flex items-center justify-between gap-2 text-[11px] text-gray-500">
                <span>Prompt ${item.promptQualityScore}</span>
                <span>${escapeHtml(item.model)}</span>
              </div>
              <div class="flex flex-wrap gap-2">
                <button class="product-use-template-layer px-3 py-2 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-[11px] text-accent transition" data-template-id="${escapeHtml(item.templateId)}">套用模板</button>
                <button class="product-add-template-layer-shot px-3 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 border border-line text-[11px] text-gray-200 transition" data-template-id="${escapeHtml(item.templateId)}">添加单张</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    </div>
  `;
}

function renderProductReferenceLibrary(showcase) {
  return `
    <section data-product-reference-library="ready" class="space-y-4">
      <div class="rounded-xl border border-line bg-bg-900/35 p-4">
        <div class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <div class="text-xs font-semibold text-accent">可选参考区</div>
            <h2 class="mt-1 text-lg font-bold text-gray-100">需要找灵感时再看这里</h2>
            <p class="mt-1 text-xs leading-relaxed text-gray-500">这里不是必填步骤，只是给你看模板、看真实样例、判断哪些图适合拿去接单展示。</p>
          </div>
          <a href="#productTemplateStarter" class="rounded-lg border border-line bg-bg-800 px-3 py-2 text-center text-[11px] text-gray-300 hover:bg-bg-700">回到接单向导</a>
        </div>
      </div>
      ${renderProductTemplateGallery(showcase)}
      ${renderProductBenchmarkGallery()}
    </section>
  `;
}

function buildProductWebPreviewItems(showcase, clientPack) {
  const shots = Array.isArray(showcase.shots) ? showcase.shots : [];
  const shotById = new Map(shots.map(shot => [shot.id, shot]));
  const storefrontShots = Array.isArray(clientPack?.storefrontPage?.galleryShots)
    ? clientPack.storefrontPage.galleryShots
    : [];
  const storefrontItems = storefrontShots.map((item, index) => {
    const shot = shotById.get(item.id) || {};
    const quality = evaluateProductShotQuality(shot, showcase);
    return {
      id: item.id || `storefront-${index + 1}`,
      title: item.title || shot.title || getProductImageShotType(shot.typeId).title,
      channel: item.purpose || shot.channel || getProductImageShotType(shot.typeId).channel,
      visualStyle: item.visualStyle || getProductVisualStylePreset(shot.visualStylePresetId).name,
      size: shot.size || getProductImageShotType(shot.typeId).size,
      status: shot.status || (item.imageUrl ? 'completed' : 'draft'),
      imageUrl: shot.archivedImageUrl || item.imageUrl || shot.imageUrl || '',
      quality,
    };
  });
  const storefrontIds = new Set(storefrontItems.map(item => item.id));
  const plannedItems = shots
    .filter(shot => !storefrontIds.has(shot.id))
    .map((shot, index) => {
      const shotType = getProductImageShotType(shot.typeId);
      const style = getProductImageStyle(shot.styleId || shotType.styleId);
      const visualStyle = getProductVisualStylePreset(shot.visualStylePresetId);
      return {
        id: shot.id || `shot-${index + 1}`,
        title: shot.title || shotType.title,
        channel: shot.channel || shotType.channel,
        visualStyle: visualStyle.name || style.name,
        size: shot.size || shotType.size,
        status: shot.status || 'draft',
        imageUrl: shot.archivedImageUrl || shot.imageUrl || '',
        quality: evaluateProductShotQuality(shot, showcase),
      };
    });
  const items = [...storefrontItems, ...plannedItems].slice(0, 6);
  if (items.length) return items;

  return PRODUCT_IMAGE_SHOT_TYPES.slice(0, 4).map((shotType, index) => ({
    id: `planned-${shotType.id}`,
    title: shotType.title,
    channel: shotType.channel,
    visualStyle: getProductImageStyle(shotType.styleId).name,
    size: shotType.size,
    status: 'draft',
    imageUrl: '',
    quality: {
      score: 0,
      label: index === 0 ? '等待资料' : '待生成',
      level: 'warn',
      deliveryDecision: { level: 'blocked', label: '待生成' },
      commercialDecision: { status: 'not_recommended', label: '待生成' },
    },
  }));
}

function renderProductWebPreviewImage(item, options = {}) {
  const sizeClass = options.hero ? 'aspect-[16/10]' : 'aspect-[4/3]';
  if (item.imageUrl) {
    return `
      <div class="relative ${sizeClass} overflow-hidden bg-bg-800">
        <img loading="lazy" src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.title)}" class="absolute inset-0 h-full w-full object-cover" />
      </div>
    `;
  }
  return `
    <div class="${sizeClass} bg-bg-800/70 px-4 py-4">
      <div class="flex h-full flex-col justify-between rounded-lg border border-dashed border-line/70 bg-bg-900/45 p-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <div class="text-[10px] font-semibold uppercase tracking-[0.18em] text-gray-500">WEB PREVIEW</div>
            <div class="mt-2 max-w-[320px] text-base font-bold leading-tight text-gray-100">${escapeHtml(item.title)}</div>
          </div>
          <span class="shrink-0 rounded-full border border-line bg-bg-800 px-2 py-0.5 text-[10px] text-gray-400">${escapeHtml(item.size || '')}</span>
        </div>
        <div>
          <div class="h-16 rounded-lg border border-line/50 bg-bg-800/65"></div>
          <div class="mt-3 grid grid-cols-3 gap-2">
            <span class="h-2 rounded-full bg-bg-700"></span>
            <span class="h-2 rounded-full bg-bg-700"></span>
            <span class="h-2 rounded-full bg-bg-700"></span>
          </div>
          <div class="mt-3 text-[11px] leading-relaxed text-gray-500">生成完成后，这里会自动替换成真实商品图。</div>
        </div>
      </div>
    </div>
  `;
}

function renderProductWebPreview(showcase, clientPack, outputReport) {
  const items = buildProductWebPreviewItems(showcase, clientPack);
  const imageCount = items.filter(item => !!item.imageUrl).length;
  const state = imageCount === 0 ? 'empty' : imageCount < items.length ? 'partial' : 'ready';
  const stateMeta = {
    empty: {
      label: '待生成预览',
      className: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
      note: '还没有真实成图，先按当前方案展示网页排版占位。',
    },
    partial: {
      label: `${imageCount}/${items.length} 已成图`,
      className: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
      note: '已生成的图会直接显示，未生成的图保留占位。',
    },
    ready: {
      label: '可直接展示',
      className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
      note: '当前预览已经能模拟客户在网页里看到的成图效果。',
    },
  }[state];
  const heroItem = items.find(item => item.status === 'completed' && item.imageUrl)
    || items.find(item => item.imageUrl)
    || items[0];
  const heroQuality = heroItem?.quality || {};
  const serviceOffer = clientPack?.serviceOffer || {};
  const storefront = clientPack?.storefrontPage || {};
  const metrics = outputReport?.metrics || {};
  const productLine = serviceOffer.productLine
    || [showcase.category, getProductPlatformGuide(showcase.platformId).name].filter(Boolean).join(' · ')
    || '商品图接单展示';
  const packageName = serviceOffer.recommendedPackage?.name || clientPack?.portfolio?.recommendedPackage?.name || '入门商品图套餐';
  return `
    <section data-product-web-preview="ready" data-product-web-preview-state="${escapeHtml(state)}" class="rounded-xl border border-line bg-bg-900/40 p-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div class="text-xs font-semibold text-accent">客户打开网页时会看到什么</div>
          <h2 class="mt-1 text-lg font-bold text-gray-100">Web 端成图预览</h2>
          <p class="mt-1 max-w-3xl text-xs leading-relaxed text-gray-500">这里把真实生成图、接单标题、套餐信息和精选作品放到同一个网页预览里。你不用去每张卡片里找图，先看这一块就能判断客户看到的大概效果。</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-full border px-2.5 py-1 text-[11px] ${stateMeta.className}">${escapeHtml(stateMeta.label)}</span>
          <a href="#productGeneratedShots" class="rounded-lg border border-line bg-bg-800 px-3 py-2 text-[11px] text-gray-300 transition hover:bg-bg-700">查看单张方案</a>
          <a href="#productDeliveryPanel" class="rounded-lg border border-line bg-bg-800 px-3 py-2 text-[11px] text-gray-300 transition hover:bg-bg-700">查看交付检查</a>
          <button class="product-download-storefront-html rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-[11px] text-accent transition hover:bg-accent/20">导出橱窗 HTML</button>
        </div>
      </div>

      <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.3fr)_320px]">
        <div data-product-web-preview-hero="${escapeHtml(heroItem?.id || 'empty')}" class="overflow-hidden rounded-lg border border-line/70 bg-bg-950/50">
          <div class="flex items-center justify-between gap-3 border-b border-line/60 bg-bg-800/65 px-3 py-2">
            <div class="flex items-center gap-1.5">
              <span class="h-2.5 w-2.5 rounded-full bg-rose-400/80"></span>
              <span class="h-2.5 w-2.5 rounded-full bg-amber-400/80"></span>
              <span class="h-2.5 w-2.5 rounded-full bg-emerald-400/80"></span>
            </div>
            <div class="min-w-0 flex-1 truncate rounded-full border border-line/50 bg-bg-900/70 px-3 py-1 text-center text-[10px] text-gray-500">studgoon.local/product-showcase/${escapeHtml(showcase.productName || 'preview')}</div>
          </div>
          <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div class="relative">
              ${renderProductWebPreviewImage(heroItem || {}, { hero: true })}
              <div class="absolute left-3 top-3 flex flex-wrap gap-1.5">
                <span class="rounded-full border px-2 py-0.5 text-[10px] ${shotStatusClass(heroItem?.status)}">${escapeHtml(shotStatusLabel(heroItem?.status))}</span>
                <span class="rounded-full border px-2 py-0.5 text-[10px] ${qualityBadgeClass(heroQuality.level)}">${heroQuality.score || 0} · ${escapeHtml(heroQuality.label || '待生成')}</span>
              </div>
            </div>
            <div class="flex flex-col justify-between border-t border-line/60 bg-bg-900/70 p-4 lg:border-l lg:border-t-0">
              <div>
                <div class="text-[11px] text-gray-500">${escapeHtml(productLine)}</div>
                <h3 class="mt-2 text-xl font-black leading-tight text-gray-100">${escapeHtml(serviceOffer.headline || showcase.serviceTitle || 'AI 商品图定制出图')}</h3>
                <p class="mt-2 text-xs leading-relaxed text-gray-400">${escapeHtml(serviceOffer.subheadline || showcase.serviceSubtitle || '主图、海报、详情页、社媒封面一站式生成')}</p>
              </div>
              <div class="mt-4 space-y-2">
                <div class="rounded-lg border border-line/60 bg-bg-800/55 px-3 py-2">
                  <div class="text-[10px] text-gray-500">推荐套餐</div>
                  <div class="mt-1 text-sm font-semibold text-gray-100">${escapeHtml(packageName)}</div>
                </div>
                <div class="grid grid-cols-3 gap-2 text-center">
                  <div class="rounded-lg border border-line/60 bg-bg-800/55 px-2 py-2">
                    <div class="text-[10px] text-gray-500">已成图</div>
                    <div class="text-base font-bold text-emerald-300">${metrics.completed || imageCount}</div>
                  </div>
                  <div class="rounded-lg border border-line/60 bg-bg-800/55 px-2 py-2">
                    <div class="text-[10px] text-gray-500">待生成</div>
                    <div class="text-base font-bold ${metrics.pending ? 'text-amber-300' : 'text-gray-200'}">${metrics.pending || 0}</div>
                  </div>
                  <div class="rounded-lg border border-line/60 bg-bg-800/55 px-2 py-2">
                    <div class="text-[10px] text-gray-500">橱窗</div>
                    <div class="text-base font-bold text-accent">${escapeHtml(storefront.statusLabel || '待素材')}</div>
                  </div>
                </div>
                <div class="rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-[11px] leading-relaxed text-accent/85">${escapeHtml(stateMeta.note)}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="rounded-lg border border-line/70 bg-bg-800/35 p-3">
          <div class="text-xs font-semibold text-gray-100">客户视角判断</div>
          <div class="mt-3 space-y-2">
            <div class="flex items-center justify-between gap-3 rounded-lg border border-line/50 bg-bg-900/45 px-3 py-2">
              <span class="text-[11px] text-gray-500">网页主图</span>
              <span class="text-[11px] font-semibold ${heroItem?.imageUrl ? 'text-emerald-300' : 'text-amber-300'}">${heroItem?.imageUrl ? '已显示真实图' : '等待生成'}</span>
            </div>
            <div class="flex items-center justify-between gap-3 rounded-lg border border-line/50 bg-bg-900/45 px-3 py-2">
              <span class="text-[11px] text-gray-500">预览作品</span>
              <span class="text-[11px] font-semibold text-gray-200">${imageCount}/${items.length}</span>
            </div>
            <div class="flex items-center justify-between gap-3 rounded-lg border border-line/50 bg-bg-900/45 px-3 py-2">
              <span class="text-[11px] text-gray-500">交付状态</span>
              <span class="text-[11px] font-semibold text-gray-200">${escapeHtml(clientPack?.deliveryBrief?.statusLabel || '待补齐')}</span>
            </div>
          </div>
          <p class="mt-3 text-[11px] leading-relaxed text-gray-500">如果这里看起来不够像能接单的展示页，先回到单张方案里重跑主图、海报和详情页图。</p>
        </div>
      </div>

      <div class="mt-4 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        ${items.map(item => {
          const quality = item.quality || {};
          const decision = quality.deliveryDecision || {};
          const commercial = quality.commercialDecision || {};
          return `
            <article data-product-web-preview-item="${escapeHtml(item.id)}" data-product-web-preview-image="${item.imageUrl ? 'true' : 'false'}" class="overflow-hidden rounded-lg border border-line/60 bg-bg-800/45">
              ${renderProductWebPreviewImage(item)}
              <div class="space-y-2 p-2.5">
                <div>
                  <div class="truncate text-[11px] font-semibold text-gray-100">${escapeHtml(item.title)}</div>
                  <div class="mt-0.5 truncate text-[10px] text-gray-500">${escapeHtml(item.channel)} · ${escapeHtml(item.visualStyle)}</div>
                </div>
                <div class="flex flex-wrap gap-1">
                  <span class="rounded-full border px-2 py-0.5 text-[10px] ${shotStatusClass(item.status)}">${escapeHtml(shotStatusLabel(item.status))}</span>
                  <span class="rounded-full border px-2 py-0.5 text-[10px] ${deliveryDecisionClass(decision.level)}">${escapeHtml(decision.label || '待生成')}</span>
                  <span class="rounded-full border px-2 py-0.5 text-[10px] ${commercialDecisionClass(commercial.status)}">${escapeHtml(commercial.label || '待生成')}</span>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function renderProductClientConversationPanel(conversationPack = {}) {
  const missingCount = Array.isArray(conversationPack.missingInputs) ? conversationPack.missingInputs.length : 0;
  const statusClass = {
    ready: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    review: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    blocked: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  }[conversationPack.status] || 'border-line bg-bg-800 text-gray-400';
  const messageCards = [
    { id: 'intake', label: '需求确认', value: conversationPack.intakeMessage },
    { id: 'quote', label: '报价说明', value: conversationPack.quoteMessage },
    { id: 'missing', label: '补资料提醒', value: conversationPack.missingInfoMessage },
    { id: 'delivery', label: '交付说明', value: conversationPack.deliveryMessage },
  ];
  return `
    <div data-product-client-conversation="ready" data-product-client-conversation-status="${escapeHtml(conversationPack.status || 'draft')}" class="mt-4 rounded-lg border border-line/60 bg-bg-800/35 p-3">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="text-xs font-semibold text-gray-100">客户沟通话术</div>
            <span class="rounded-full border px-2 py-0.5 text-[10px] ${statusClass}">${escapeHtml(conversationPack.statusLabel || '待生成')}</span>
          </div>
          <p class="mt-1 text-[11px] leading-relaxed text-gray-500">把需求确认、报价、补资料和交付说明拆开，复制后可以直接发给客户。</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="btnProductCopyClientConversation" class="rounded-lg border border-line bg-bg-700 px-3 py-2 text-[11px] text-gray-200 transition hover:bg-bg-600">复制整套话术</button>
          <button id="btnProductCopyMissingInfo" class="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300 transition hover:bg-amber-500/20">复制补资料</button>
        </div>
      </div>
      <div class="mt-3 grid grid-cols-2 gap-2">
        <div class="rounded-lg border border-line/50 bg-bg-900/45 px-3 py-2">
          <div class="text-[10px] text-gray-500">缺资料</div>
          <div class="text-base font-bold ${missingCount ? 'text-amber-300' : 'text-emerald-300'}">${missingCount}</div>
        </div>
        <div class="rounded-lg border border-line/50 bg-bg-900/45 px-3 py-2">
          <div class="text-[10px] text-gray-500">推荐套餐</div>
          <div class="truncate text-sm font-semibold text-gray-100">${escapeHtml(conversationPack.recommendedPackage?.name || '待推荐')}</div>
        </div>
      </div>
      <div class="mt-3 space-y-2">
        ${messageCards.map(item => `
          <div data-product-client-conversation-card="${escapeHtml(item.id)}" class="rounded-lg border border-line/50 bg-bg-900/35 px-3 py-2">
            <div class="text-[11px] font-semibold text-gray-200">${escapeHtml(item.label)}</div>
            <p class="mt-1 line-clamp-3 whitespace-pre-line text-[10px] leading-relaxed text-gray-500">${escapeHtml(item.value || '待生成话术')}</p>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderClientDeliveryPack(project, showcase, clientPack) {
  const pack = clientPack || buildProductClientDeliveryPackage(project);
  const brief = pack.deliveryBrief || {};
  const qualitySummary = brief.qualitySummary || {};
  const decisionCounts = qualitySummary.decisionCounts || {};
  const nextActions = Array.isArray(brief.nextActions) ? brief.nextActions : [];
  const topRisks = Array.isArray(qualitySummary.topRisks) ? qualitySummary.topRisks : [];
  const clientPerspective = pack.clientPerspective || brief.clientPerspective || buildProductClientPerspectiveReport(showcase);
  const clientTierCounts = clientPerspective.tierCounts || { excellent: 0, good: 0, needsWork: 0, total: 0 };
  const quoteSheet = pack.quoteSheet || {};
  const storefront = pack.storefrontPage || buildProductStorefrontPage(showcase, pack.portfolio, brief, pack.serviceOffer, quoteSheet);
  const storefrontMetrics = storefront.metrics || {};
  const simulation = pack.orderSimulation || buildProductOrderSimulation(project, {
    portfolio: pack.portfolio,
    deliveryBrief: brief,
    serviceOffer: pack.serviceOffer,
    quoteSheet,
    storefrontPage: storefront,
    rerunPlan: pack.rerunPlan,
  });
  const finalChecklist = pack.finalChecklist || buildProductFinalDeliveryChecklist(project, {
    portfolio: pack.portfolio,
    deliveryBrief: brief,
    serviceOffer: pack.serviceOffer,
    quoteSheet,
    storefrontPage: storefront,
    orderSimulation: simulation,
    rerunPlan: pack.rerunPlan,
  });
  const quoteHighlights = Array.isArray(quoteSheet.quoteHighlights) ? quoteSheet.quoteHighlights : [];
  const quoteScope = Array.isArray(quoteSheet.deliveryScope) ? quoteSheet.deliveryScope : [];
  const quoteRules = Array.isArray(quoteSheet.revisionRules) ? quoteSheet.revisionRules : [];
  const conversationPack = buildProductClientConversationPack(project);
  const packageRows = pack.serviceOffer.packages.map(item => `
    <div class="rounded-lg border border-line/60 bg-bg-800/45 p-3">
      <div class="flex items-center justify-between gap-3">
        <div>
          <div class="text-sm font-semibold text-gray-100">${escapeHtml(item.name)}</div>
          <div class="mt-0.5 text-[11px] text-gray-500">${escapeHtml(item.priceLabel)}</div>
        </div>
        <div class="text-xs font-semibold text-accent">${item.deliverableCount} 张</div>
      </div>
      <p class="mt-2 text-[11px] leading-relaxed text-gray-400">${escapeHtml(item.description)}</p>
      <div class="mt-2 flex flex-wrap gap-1.5">${renderPillList(item.includes, '套餐内容')}</div>
    </div>
  `).join('');
  const rerunRows = pack.rerunPlan.items.slice(0, 4).map(item => `
    <div class="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3">
      <div class="flex items-center justify-between gap-3">
        <div class="text-sm font-semibold text-rose-200">${escapeHtml(item.title)}</div>
        <div class="text-[11px] text-rose-300">#${item.index}</div>
      </div>
      <div class="mt-1 text-[11px] text-gray-400">分数 ${item.qualityScore} · ${escapeHtml(item.currentStatus)}</div>
      <div class="mt-2 text-[11px] leading-relaxed text-gray-300">${escapeHtml(item.reasons.slice(0, 2).join(' · ') || '建议重跑')}</div>
    </div>
  `).join('');
  const selected = pack.portfolio.selectedShots.slice(0, 6);
  const storefrontShots = (storefront.galleryShots || []).slice(0, 4);
  const storefrontProof = (storefront.proofGallery || []).slice(0, 3);
  const storefrontChecklist = (storefront.publishChecklist || []).map(item => `
    <span class="rounded-full border px-2 py-1 text-[10px] ${item.passed ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/25 bg-amber-500/10 text-amber-300'}">${item.passed ? 'OK' : 'Fix'} ${escapeHtml(item.label)}</span>
  `).join('');
  const simulationStages = (simulation.stages || []).map(stage => `
    <div data-product-order-simulation-stage="${escapeHtml(stage.id)}" data-product-order-simulation-stage-status="${escapeHtml(stage.status)}" class="rounded-lg border border-line/50 bg-bg-900/40 px-3 py-2">
      <div class="flex items-center justify-between gap-2">
        <span class="truncate text-[11px] font-semibold text-gray-200">${stage.index}. ${escapeHtml(stage.label)}</span>
        <span class="shrink-0 rounded-full border px-2 py-0.5 text-[10px] ${stage.status === 'done' ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300' : stage.status === 'blocked' ? 'border-rose-500/25 bg-rose-500/10 text-rose-300' : 'border-amber-500/25 bg-amber-500/10 text-amber-300'}">${escapeHtml(stage.status)}</span>
      </div>
      <div class="mt-1 line-clamp-2 text-[10px] leading-relaxed text-gray-500">${escapeHtml(stage.evidence || stage.sellerAction || '')}</div>
    </div>
  `).join('');
  const simulationNextActions = (simulation.nextActions || []).slice(0, 3).map(item => `
    <span class="rounded-full border border-line/60 bg-bg-900/55 px-2 py-1 text-[10px] text-gray-400">${escapeHtml(item)}</span>
  `).join('');
  const finalChecks = (finalChecklist.checks || []).map(item => `
    <div data-product-final-check="${escapeHtml(item.id)}" data-product-final-check-status="${escapeHtml(item.status)}" class="rounded-lg border border-line/50 bg-bg-900/40 px-3 py-2">
      <div class="flex items-center justify-between gap-2">
        <span class="truncate text-[11px] font-semibold text-gray-200">${escapeHtml(item.label)}</span>
        <span class="shrink-0 rounded-full border px-2 py-0.5 text-[10px] ${item.passed ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300' : 'border-rose-500/25 bg-rose-500/10 text-rose-300'}">${item.passed ? '通过' : '阻断'}</span>
      </div>
      <div class="mt-1 line-clamp-2 text-[10px] leading-relaxed text-gray-500">${escapeHtml(item.evidence || item.action || '')}</div>
    </div>
  `).join('');
  const finalNextActions = (finalChecklist.nextActions || []).slice(0, 4).map(item => `
    <span class="rounded-full border border-line/60 bg-bg-900/55 px-2 py-1 text-[10px] text-gray-400">${escapeHtml(item)}</span>
  `).join('');
  return `
    <div class="rounded-xl border border-line bg-bg-900/40 p-4">
      <div class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 class="text-sm font-semibold text-gray-100">客户交付包</h2>
          <p class="text-[11px] text-gray-500 mt-0.5">作品集精选、服务套餐和重跑计划会一起导出。</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="btnProductUseLowCostModel" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition">切到 imge-2</button>
          <button id="btnProductDownloadClientPack" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition">导出客户作品集</button>
          <button id="btnProductDownloadDeliveryZip" class="px-3 py-2 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-xs text-accent transition">一键下载交付 ZIP</button>
          <button id="btnProductDownloadClientFacingMd" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition">导出客户交付说明</button>
          <button id="btnProductDownloadInternalReview" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-400 transition">导出内部复盘</button>
          <button id="btnProductCopyClientOffer" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition">复制报价说明</button>
          <button class="product-download-storefront-html px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition">导出橱窗 HTML</button>
        </div>
      </div>
      <div class="mt-4 grid grid-cols-2 md:grid-cols-5 gap-3">
        <div class="rounded-lg border border-line/70 bg-bg-800/45 p-3">
          <div class="text-[11px] text-gray-500">精选数</div>
          <div class="text-xl font-bold text-emerald-400">${pack.portfolio.selectedShots.length}</div>
        </div>
        <div class="rounded-lg border border-line/70 bg-bg-800/45 p-3">
          <div class="text-[11px] text-gray-500">作品集分</div>
          <div class="text-xl font-bold text-accent">${pack.portfolio.score}</div>
        </div>
        <div class="rounded-lg border border-line/70 bg-bg-800/45 p-3">
          <div class="text-[11px] text-gray-500">推荐套餐</div>
          <div class="text-lg font-bold text-gray-100">${escapeHtml(pack.serviceOffer.recommendedPackage.name)}</div>
        </div>
        <div class="rounded-lg border border-line/70 bg-bg-800/45 p-3">
          <div class="text-[11px] text-gray-500">重跑建议</div>
          <div class="text-xl font-bold ${pack.rerunPlan.items.length ? 'text-rose-400' : 'text-emerald-400'}">${pack.rerunPlan.items.length}</div>
        </div>
        <div class="rounded-lg border border-line/70 bg-bg-800/45 p-3">
          <div class="text-[11px] text-gray-500">交付状态</div>
          <div class="text-lg font-bold ${pack.ready ? 'text-emerald-400' : brief.status === 'blocked' ? 'text-rose-400' : 'text-amber-400'}">${escapeHtml(brief.statusLabel || (pack.ready ? '可发布' : '待补齐'))}</div>
        </div>
      </div>
      <div data-product-final-checklist="${escapeHtml(finalChecklist.status || 'draft')}" data-product-final-checklist-safe="${finalChecklist.readyToSend ? 'true' : 'false'}" data-product-final-checklist-not-blocked="${finalChecklist.notBlocked ? 'true' : 'false'}" class="mt-4 rounded-lg border border-line/60 bg-bg-800/35 p-3">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <div class="text-xs font-semibold text-gray-100">交付前最终检查清单</div>
              <span class="rounded-full border px-2 py-0.5 text-[10px] ${finalChecklistClass(finalChecklist.status)}">${escapeHtml(finalChecklist.statusLabel || '待检查')}</span>
              <button id="btnProductCopyFinalChecklist" class="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] text-accent transition hover:bg-accent/20">复制检查</button>
            </div>
            <p class="mt-1 text-[11px] leading-relaxed text-gray-400">发给客户前统一核对资料、成图、质检、作品集、报价、橱窗、接单模拟和导出安全。</p>
          </div>
          <div class="shrink-0 grid grid-cols-4 gap-2 text-center">
            <div class="rounded-lg border border-line/50 bg-bg-900/45 px-2 py-2">
              <div class="text-[10px] text-gray-500">得分</div>
              <div class="text-base font-bold text-accent">${finalChecklist.score || 0}</div>
            </div>
            <div class="rounded-lg border border-line/50 bg-bg-900/45 px-2 py-2">
              <div class="text-[10px] text-gray-500">通过</div>
              <div class="text-base font-bold text-emerald-300">${finalChecklist.metrics?.passedChecks || 0}/${finalChecklist.metrics?.totalChecks || 0}</div>
            </div>
            <div class="rounded-lg border border-line/50 bg-bg-900/45 px-2 py-2">
              <div class="text-[10px] text-gray-500">阻断</div>
              <div class="text-base font-bold ${finalChecklist.metrics?.blockingChecks ? 'text-rose-300' : 'text-emerald-300'}">${finalChecklist.metrics?.blockingChecks || 0}</div>
            </div>
            <div class="rounded-lg border border-line/50 bg-bg-900/45 px-2 py-2">
              <div class="text-[10px] text-gray-500">可发</div>
              <div class="text-base font-bold ${finalChecklist.readyToSend ? 'text-emerald-300' : finalChecklist.notBlocked ? 'text-amber-300' : 'text-rose-300'}">${finalChecklist.readyToSend ? '是' : '否'}</div>
            </div>
          </div>
        </div>
        <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${finalChecks || '<div class="text-[11px] text-gray-500">暂无最终检查项。</div>'}
        </div>
        <div class="mt-3 flex flex-wrap gap-1.5">
          ${finalNextActions || '<span class="text-[10px] text-gray-500">当前可进入客户交付。</span>'}
        </div>
      </div>
      <div data-product-delivery-brief="${escapeHtml(brief.status || 'needs_more_outputs')}" class="mt-4 rounded-lg border ${deliveryBriefClass(brief.status)} p-3">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-semibold">交付摘要</span>
              <span class="rounded-full border border-current/30 px-2 py-0.5 text-[10px]">${escapeHtml(brief.statusLabel || '待补齐')}</span>
            </div>
            <p class="mt-1 text-[11px] leading-relaxed text-gray-300">${escapeHtml((brief.clientSummary || [])[0] || '先补齐作品集和质检结论，再导出客户包。')}</p>
          </div>
          <div class="shrink-0 text-right">
            <div class="text-[10px] text-gray-400">输出质检率</div>
            <div class="text-lg font-bold">${qualitySummary.outputAuditRate || 0}%</div>
          </div>
        </div>
        <div class="mt-3 grid grid-cols-4 gap-2">
          <div class="rounded-lg border border-current/20 bg-bg-900/35 px-2 py-2">
            <div class="text-[10px] text-gray-400">直交</div>
            <div class="text-base font-bold">${decisionCounts.deliverable || 0}</div>
          </div>
          <div class="rounded-lg border border-current/20 bg-bg-900/35 px-2 py-2">
            <div class="text-[10px] text-gray-400">复核</div>
            <div class="text-base font-bold">${decisionCounts.review || 0}</div>
          </div>
          <div class="rounded-lg border border-current/20 bg-bg-900/35 px-2 py-2">
            <div class="text-[10px] text-gray-400">重跑</div>
            <div class="text-base font-bold">${decisionCounts.rerun || 0}</div>
          </div>
          <div class="rounded-lg border border-current/20 bg-bg-900/35 px-2 py-2">
            <div class="text-[10px] text-gray-400">阻断</div>
            <div class="text-base font-bold">${decisionCounts.blocked || 0}</div>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap gap-1.5">
          ${(topRisks.length ? topRisks.slice(0, 3).map(item => `${item.label} × ${item.count}`) : nextActions.slice(0, 3))
            .map(item => `<span class="rounded-full border border-current/20 bg-bg-900/45 px-2 py-1 text-[10px] text-gray-300">${escapeHtml(item)}</span>`)
            .join('') || '<span class="text-[10px] text-gray-400">当前没有额外交付风险。</span>'}
        </div>
      </div>
      <div data-product-delivery-template-selector class="mt-3 rounded-lg border border-line/40 bg-bg-900/35 p-2.5">
        <div class="flex items-center justify-between">
          <span class="text-[10px] font-semibold text-gray-300">交付包模板</span>
        </div>
        <div class="mt-2 grid grid-cols-3 gap-1.5">
          ${DELIVERY_TEMPLATES.map(t => {
            const isCurrent = (showcase.deliveryTemplateId || 'full') === t.id;
            return `
              <button data-delivery-template="${t.id}" class="rounded px-2 py-1.5 text-[9px] transition ${isCurrent ? 'bg-accent/15 border border-accent/30 text-accent' : 'bg-bg-800 border border-line text-gray-400 hover:text-gray-200'}">
                ${t.label}
              </button>
            `;
          }).join('')}
        </div>
        <div class="mt-1 text-[9px] text-gray-600">
          ${getDeliveryTemplate(showcase).description}
        </div>
      </div>
      <div data-product-client-perspective-delivery="${clientPerspective.overallTier || 'needs_work'}" data-product-client-perspective-delivery-rate="${clientPerspective.clientReadyRate || 0}" class="mt-4 rounded-lg border ${clientPerspective.clientReadyRate >= 80 ? 'border-emerald-500/30 bg-emerald-500/5' : clientPerspective.clientReadyRate >= 60 ? 'border-amber-500/30 bg-amber-500/5' : 'border-rose-500/30 bg-rose-500/5'} p-3">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-semibold text-gray-100">客户视角质检</span>
              <span class="rounded-full border px-2 py-0.5 text-[10px] ${clientPerspective.clientReadyRate >= 80 ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : clientPerspective.clientReadyRate >= 60 ? 'border-amber-500/30 bg-amber-500/10 text-amber-300' : 'border-rose-500/30 bg-rose-500/10 text-rose-300'}">${escapeHtml(clientPerspective.overallLabel || '待评估')}</span>
            </div>
            <p class="mt-1 text-[11px] leading-relaxed text-gray-300">${escapeHtml(clientPerspective.summary || '先补齐商品图和 Prompt，再生成客户视角评估。')}</p>
          </div>
          <div class="shrink-0 text-right">
            <div class="text-[10px] text-gray-400">客户可接单率</div>
            <div class="text-lg font-bold ${clientPerspective.clientReadyRate >= 80 ? 'text-emerald-300' : clientPerspective.clientReadyRate >= 60 ? 'text-amber-300' : 'text-rose-300'}">${clientPerspective.clientReadyRate || 0}%</div>
          </div>
        </div>
        <div class="mt-3 grid grid-cols-4 gap-2">
          <div class="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-2 py-2">
            <div class="text-[10px] text-emerald-300/80">优选</div>
            <div class="text-base font-bold text-emerald-300">${clientTierCounts.excellent}</div>
          </div>
          <div class="rounded-lg border border-amber-500/20 bg-amber-500/5 px-2 py-2">
            <div class="text-[10px] text-amber-300/80">可接单</div>
            <div class="text-base font-bold text-amber-300">${clientTierCounts.good}</div>
          </div>
          <div class="rounded-lg border border-rose-500/20 bg-rose-500/5 px-2 py-2">
            <div class="text-[10px] text-rose-300/80">需优化</div>
            <div class="text-base font-bold text-rose-300">${clientTierCounts.needsWork}</div>
          </div>
          <div class="rounded-lg border border-line/60 bg-bg-900/45 px-2 py-2">
            <div class="text-[10px] text-gray-400">均分</div>
            <div class="text-base font-bold ${clientPerspective.averageClientScore >= 70 ? 'text-emerald-300' : 'text-amber-300'}">${clientPerspective.averageClientScore || 0}</div>
          </div>
        </div>
        ${clientPerspective.topIssues?.length ? `
          <div class="mt-3 flex flex-wrap gap-1.5">
            ${clientPerspective.topIssues.slice(0, 3).map(item => `<span class="rounded-full border border-amber-500/20 bg-amber-500/5 px-2 py-1 text-[10px] text-amber-300/80">${escapeHtml(item.shotTitle)}: ${escapeHtml(item.issue)}</span>`).join('')}
          </div>
        ` : ''}
        ${(clientPerspective.clientReadyRate || 0) < 80 || (clientPerspective.averageClientScore || 0) < 70 ? `
          <div class="mt-2 text-[10px] text-rose-400">⚠️ 客户视角未达标，先优化后再发客户</div>
        ` : ''}
      </div>
      <div data-product-confirmation-link class="mt-4 rounded-lg border border-line/40 bg-bg-900/35 p-3">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="text-xs font-semibold text-gray-100">客户确认链接</div>
            <p class="mt-1 text-[10px] leading-relaxed text-gray-400">生成可分享的交付确认摘要，支持一键复制发送给客户确认。</p>
          </div>
          <button id="btnProductGenerateConfirmation" class="shrink-0 px-3 py-1.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-[10px] text-emerald-300 transition">生成链接</button>
        </div>
        <div id="product-confirmation-result" class="mt-3 hidden">
          <textarea id="product-confirmation-text" readonly class="w-full bg-bg-800 border border-line rounded p-2 text-[10px] text-gray-300 leading-relaxed resize-none h-24"></textarea>
          <button id="btnProductCopyConfirmation" class="mt-1.5 px-2.5 py-1 rounded bg-bg-800 hover:bg-bg-700 border border-line text-[10px] text-gray-300 transition">复制确认文案</button>
        </div>
      </div>
      ${(() => {
        const optSuggestions = buildProductOptimizationSuggestions(showcase);
        if (!optSuggestions.suggestions.length) return '';
        return `
          <div data-product-optimization-suggestions="ready" class="mt-4 rounded-lg border border-sky-500/20 bg-sky-500/5 p-3">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-xs font-semibold text-gray-100">优化建议</span>
                  <span class="rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] text-sky-300">${optSuggestions.summary}</span>
                </div>
                <p class="mt-1 text-[11px] leading-relaxed text-gray-400">以下建议基于客户视角质检结果自动生成，可一键应用到对应 Prompt。</p>
              </div>
              ${optSuggestions.autoApplicable ? `<button class="product-apply-all-suggestions px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-[10px] text-sky-300 transition">一键应用可自动优化的建议</button>` : ''}
            </div>
            <div class="mt-3 space-y-2">
              ${optSuggestions.suggestions.map(s => `
                <div data-product-suggestion="${s.id}" class="rounded-lg border border-line/50 bg-bg-900/45 p-2.5">
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <span class="text-[11px] font-semibold ${s.priority === 'high' ? 'text-rose-300' : 'text-amber-300'}">${s.priority === 'high' ? '🔴' : '🟡'} ${escapeHtml(s.label)}</span>
                        <span class="text-[10px] text-gray-500">影响 ${s.affectedShots.length} 张</span>
                      </div>
                      <div class="mt-1 text-[10px] text-gray-400">${escapeHtml(s.issue)}</div>
                      <div class="mt-1 text-[10px] text-sky-300/80">💡 ${escapeHtml(s.action)}</div>
                    </div>
                    ${s.autoApplicable ? `<button class="product-apply-suggestion shrink-0 px-2 py-1 rounded bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 text-[9px] text-sky-300 transition" data-suggestion-id="${s.id}" data-suggestion-append="${escapeHtml(s.autoAppend || '')}">应用</button>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      })()}
      <div data-product-client-quote-sheet="ready" class="mt-4 rounded-lg border border-accent/20 bg-accent/5 p-3">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div class="text-xs font-semibold text-accent">报价说明</div>
            <div class="mt-1 text-sm font-semibold text-gray-100">${escapeHtml(quoteSheet.recommendedPackage?.name || pack.serviceOffer.recommendedPackage.name)} · ${escapeHtml(quoteSheet.recommendedPackage?.priceLabel || pack.serviceOffer.recommendedPackage.priceLabel)}</div>
            <p class="mt-1 text-[11px] leading-relaxed text-gray-400">${escapeHtml(quoteHighlights[1] || `当前精选作品：${pack.portfolio.selectedShots.length} 张`)}</p>
          </div>
          <span class="shrink-0 rounded-full border px-2 py-1 text-[10px] ${quoteSheet.safeToSend ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}">${quoteSheet.safeToSend ? '可发客户' : '先复核'}</span>
        </div>
        <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-3">
          <div class="rounded-lg border border-line/50 bg-bg-900/45 p-3">
            <div class="text-[11px] font-semibold text-gray-200">交付范围</div>
            <div class="mt-2 space-y-1 text-[11px] leading-relaxed text-gray-400">
              ${(quoteScope.slice(0, 3).length ? quoteScope.slice(0, 3) : ['按客户商品需求交付主图、海报、详情页、社媒图和风格对比素材。']).map(item => `<div>· ${escapeHtml(item)}</div>`).join('')}
            </div>
          </div>
          <div class="rounded-lg border border-line/50 bg-bg-900/45 p-3">
            <div class="text-[11px] font-semibold text-gray-200">复核规则</div>
            <div class="mt-2 space-y-1 text-[11px] leading-relaxed text-gray-400">
              ${(quoteRules.slice(0, 3).length ? quoteRules.slice(0, 3) : ['失败图、阻断图和文字风险图先重跑或人工复核后再交付。']).map(item => `<div>· ${escapeHtml(item)}</div>`).join('')}
            </div>
          </div>
        </div>
      </div>
      ${renderProductClientConversationPanel(conversationPack)}
      <div data-product-storefront-page="${escapeHtml(storefront.status || 'draft')}" class="mt-4 rounded-lg border border-line/60 bg-bg-800/35 p-3">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <div class="text-xs font-semibold text-gray-100">接单橱窗页</div>
              <span class="rounded-full border px-2 py-0.5 text-[10px] ${storefrontStatusClass(storefront.status)}">${escapeHtml(storefront.statusLabel || '待生成素材')}</span>
              <button id="btnProductCopyStorefront" class="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] text-accent transition hover:bg-accent/20">复制文案</button>
            </div>
            <div class="mt-1 text-sm font-semibold text-gray-100">${escapeHtml(storefront.hero?.title || pack.serviceOffer.headline)}</div>
            <p class="mt-1 line-clamp-2 text-[11px] leading-relaxed text-gray-400">${escapeHtml(storefront.hero?.subtitle || pack.serviceOffer.subheadline)}</p>
          </div>
          <div class="shrink-0 grid grid-cols-3 gap-2 text-center">
            <div class="rounded-lg border border-line/50 bg-bg-900/45 px-2 py-2">
              <div class="text-[10px] text-gray-500">作品</div>
              <div class="text-base font-bold text-emerald-300">${storefrontMetrics.selectedShots || 0}</div>
            </div>
            <div class="rounded-lg border border-line/50 bg-bg-900/45 px-2 py-2">
              <div class="text-[10px] text-gray-500">背书</div>
              <div class="text-base font-bold text-sky-300">${storefrontMetrics.proofShots || 0}</div>
            </div>
            <div class="rounded-lg border border-line/50 bg-bg-900/45 px-2 py-2">
              <div class="text-[10px] text-gray-500">检查</div>
              <div class="text-base font-bold text-accent">${storefrontMetrics.checklistPassed || 0}/${storefrontMetrics.checklistTotal || 0}</div>
            </div>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap gap-1.5">
          ${storefrontChecklist || '<span class="text-[10px] text-gray-500">暂无橱窗发布检查。</span>'}
        </div>
        <div class="mt-3 grid grid-cols-2 gap-2">
          ${storefrontShots.length ? storefrontShots.map(item => `
            <div data-product-storefront-shot="${escapeHtml(item.id)}" class="overflow-hidden rounded-lg border border-line/50 bg-bg-900/45">
              <img loading="lazy" src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.title)}" class="aspect-[4/3] w-full object-cover" />
              <div class="px-2 py-2">
                <div class="truncate text-[11px] font-semibold text-gray-100">${escapeHtml(item.title)}</div>
                <div class="mt-0.5 text-[10px] text-gray-500">${escapeHtml(item.purpose)} · ${item.qualityScore}</div>
              </div>
            </div>
          `).join('') : '<div class="col-span-2 rounded-lg border border-line/50 bg-bg-900/45 px-3 py-4 text-[11px] text-gray-500">暂无可放入橱窗的精选作品，先生成商品图。</div>'}
        </div>
        <div class="mt-3 rounded-lg border border-line/50 bg-bg-900/35 p-3">
          <div class="text-[11px] font-semibold text-gray-200">真实样图背书</div>
          <div class="mt-2 flex flex-wrap gap-1.5">
            ${storefrontProof.map(item => `<span data-product-storefront-proof="${escapeHtml(item.id)}" class="rounded-full border border-line/60 bg-bg-800/55 px-2 py-1 text-[10px] text-gray-400">${escapeHtml(item.categoryLabel)} · ${escapeHtml(item.title)}</span>`).join('') || '<span class="text-[10px] text-gray-500">暂无真实样图背书。</span>'}
          </div>
        </div>
      </div>
      <div data-product-order-simulation="${escapeHtml(simulation.status || 'draft')}" class="mt-4 rounded-lg border border-line/60 bg-bg-800/35 p-3">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <div class="text-xs font-semibold text-gray-100">真实接单流程模拟</div>
              <span class="rounded-full border px-2 py-0.5 text-[10px] ${orderSimulationClass(simulation.status)}">${escapeHtml(simulation.statusLabel || '待模拟')}</span>
              <button id="btnProductCopyOrderSimulation" class="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] text-accent transition hover:bg-accent/20">复制模拟</button>
            </div>
            <p class="mt-1 text-[11px] leading-relaxed text-gray-400">从客户咨询、资料收集、报价、首轮出图、复核、交付到复购建议，检查这套商品图能不能按真实接单推进。</p>
          </div>
          <div class="shrink-0 grid grid-cols-3 gap-2 text-center">
            <div class="rounded-lg border border-line/50 bg-bg-900/45 px-2 py-2">
              <div class="text-[10px] text-gray-500">得分</div>
              <div class="text-base font-bold text-accent">${simulation.score || 0}</div>
            </div>
            <div class="rounded-lg border border-line/50 bg-bg-900/45 px-2 py-2">
              <div class="text-[10px] text-gray-500">通过率</div>
              <div class="text-base font-bold text-emerald-300">${simulation.readinessRate || 0}%</div>
            </div>
            <div class="rounded-lg border border-line/50 bg-bg-900/45 px-2 py-2">
              <div class="text-[10px] text-gray-500">阶段</div>
              <div class="text-base font-bold text-sky-300">${(simulation.stages || []).filter(stage => stage.status === 'done').length}/${(simulation.stages || []).length}</div>
            </div>
          </div>
        </div>
        <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${simulationStages || '<div class="text-[11px] text-gray-500">暂无接单模拟阶段。</div>'}
        </div>
        <div class="mt-3 flex flex-wrap gap-1.5">
          ${simulationNextActions || '<span class="text-[10px] text-gray-500">当前模拟可继续推进。</span>'}
        </div>
      </div>
      <div class="mt-4 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-4">
        <div class="space-y-4">
          <div class="rounded-lg border border-line/60 bg-bg-800/45 p-3">
            <div class="text-[11px] font-semibold text-gray-200">我做什么 / 卖什么</div>
            <div class="mt-2 flex flex-wrap gap-2">${renderPillList(pack.serviceOffer.sellWhat, '交付范围')}</div>
            <div class="mt-3 text-[11px] leading-relaxed text-gray-400">${escapeHtml(pack.serviceOffer.proof)}</div>
            <div class="mt-2 text-[11px] leading-relaxed text-accent/90">${escapeHtml(pack.serviceOffer.callToAction)}</div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">${packageRows}</div>
          <div class="rounded-lg border border-line/60 bg-bg-800/45 p-3">
            <div class="text-[11px] font-semibold text-gray-200">精选作品集</div>
            <div class="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
              ${selected.map((item, index) => `
                <figure class="overflow-hidden rounded-lg border border-line/50 bg-bg-900">
                  <img loading="lazy" src="${escapeHtml(item.shot.imageUrl)}" alt="${escapeHtml(item.shot.title)}" class="aspect-square w-full object-cover" />
                  <figcaption class="px-2 py-2">
                    <div class="text-[11px] font-semibold text-gray-100">${escapeHtml(item.shot.title || '商品图')}</div>
                    <div class="mt-0.5 text-[10px] text-gray-500">${index + 1} · ${escapeHtml(item.purpose)} · ${item.quality.score}</div>
                  </figcaption>
                </figure>
              `).join('')}
            </div>
          </div>
        </div>
        <div class="space-y-4">
          <div class="rounded-lg border border-line/60 bg-bg-800/45 p-3">
            <div class="text-[11px] font-semibold text-gray-200">自动重跑计划</div>
            <div class="mt-3 space-y-2">${rerunRows || '<div class="text-[11px] text-gray-500">当前没有必须重跑的商品图。</div>'}</div>
          </div>
          <div class="rounded-lg border border-line/60 bg-bg-800/45 p-3">
            <div class="text-[11px] font-semibold text-gray-200">交付清单提示</div>
            <div class="mt-2 space-y-1.5 text-[11px] leading-relaxed text-gray-400">
              <div>作品集：${escapeHtml(pack.exportFiles.portfolio)}</div>
              <div>交付清单：${escapeHtml(pack.exportFiles.manifest)}</div>
              <div>样片状态：${pack.portfolio.ready ? '可直接给客户看' : '建议补足精选图后再发'}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function productDecisionToneClass(tone = 'sky') {
  return {
    emerald: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
    sky: 'border-sky-500/25 bg-sky-500/10 text-sky-300',
    amber: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
    rose: 'border-rose-500/25 bg-rose-500/10 text-rose-300',
  }[tone] || 'border-line bg-bg-800 text-gray-400';
}

function renderProductSimpleDecisionBoard(showcase, outputReport) {
  const board = buildProductDisplayDecisionBoard(showcase, { outputReport });
  const bucketRows = Object.values(board.buckets).map(bucket => `
    <div data-product-decision-bucket="${escapeHtml(bucket.id)}" class="rounded-lg border border-line/60 bg-bg-900/35 p-3">
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="text-[11px] font-semibold text-gray-100">${escapeHtml(bucket.label)}</div>
            <span class="rounded-full border px-2 py-0.5 text-[10px] ${productDecisionToneClass(bucket.tone)}">${bucket.count}</span>
          </div>
          <p class="mt-1 text-[10px] leading-relaxed text-gray-500">${escapeHtml(bucket.description)}</p>
        </div>
      </div>
      <div class="mt-3 space-y-2">
        ${bucket.items.slice(0, 3).map(item => `
          <div data-product-decision-item="${escapeHtml(item.shotId)}" class="flex items-center justify-between gap-3 rounded-lg border border-line/50 bg-bg-800/35 px-3 py-2">
            <div class="min-w-0">
              <div class="truncate text-[11px] font-semibold text-gray-200">${escapeHtml(item.title)}</div>
              <div class="mt-0.5 truncate text-[10px] text-gray-500">${escapeHtml(item.nextAction)} · ${item.score}</div>
            </div>
            <span class="shrink-0 rounded-full border px-2 py-0.5 text-[10px] ${deliveryDecisionClass(item.deliveryDecision?.level)}">${escapeHtml(item.deliveryDecision?.label || '待判断')}</span>
          </div>
        `).join('') || '<div class="rounded-lg border border-line/50 bg-bg-800/35 px-3 py-4 text-center text-[11px] text-gray-500">暂无</div>'}
      </div>
    </div>
  `).join('');
  return `
    <div data-product-simple-decision-board="ready" class="mt-4 rounded-lg border border-line/60 bg-bg-800/35 p-3">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div class="text-xs font-semibold text-gray-100">成图筛选看板</div>
          <p class="mt-1 text-[11px] leading-relaxed text-gray-500">不用理解所有质检术语，只按这四组处理：展示、下载、重跑、隐藏。</p>
        </div>
        <div class="shrink-0 rounded-lg border border-line/50 bg-bg-900/45 px-3 py-2 text-[11px] text-gray-400">${escapeHtml(board.nextAction)}</div>
      </div>
      <div class="mt-3 grid grid-cols-1 gap-2 2xl:grid-cols-2">
        ${bucketRows}
      </div>
    </div>
  `;
}

function renderProductPortfolioLibrary(showcase) {
  const library = buildProductImagePortfolioLibrary(showcase);
  const isMarked = isShowcasePortfolioCase(showcase);
  const caseBtn = library.items.length > 0
    ? `<button id="btnPortfolioToggleCaseMark" class="px-3 py-1.5 rounded-lg text-xs font-medium transition ${isMarked ? 'bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300' : 'bg-accent/15 hover:bg-accent/25 border border-accent/30 text-accent'}">
        ${isMarked ? '⭐ 已标记为接单案例（点击取消）' : '☆ 标记为接单案例'}
       </button>`
    : '<span class="text-[10px] text-gray-600">生成成图后可标记为案例</span>';
  const filters = library.filters || {};
  const filterGroups = [
    { id: 'decision', label: '状态', options: filters.decisionOptions || [] },
    { id: 'category', label: '风格', options: filters.categoryOptions || [] },
    { id: 'model', label: '模型', options: (filters.modelOptions || []).slice(0, 8) },
  ];
  const categoryRows = (library.categories.length ? library.categories : library.allCategories.slice(0, 4)).map(category => `
    <div data-product-portfolio-category="${escapeHtml(category.id)}" class="rounded-lg border border-line/60 bg-bg-900/35 p-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="text-[11px] font-semibold text-gray-100">${escapeHtml(category.label)}</div>
          <p class="mt-1 line-clamp-2 text-[10px] leading-relaxed text-gray-500">${escapeHtml(category.description)}</p>
        </div>
        <span class="rounded-full border border-line/60 bg-bg-800 px-2 py-0.5 text-[10px] text-gray-400">${category.count || 0}</span>
      </div>
      <div class="mt-3 grid grid-cols-3 gap-1.5">
        ${(category.items || []).map(item => `
          <div data-product-portfolio-library-item="${escapeHtml(item.shotId)}" data-product-portfolio-item-decision="${escapeHtml((item.decisionTags || []).join(' '))}" data-product-portfolio-item-category="${escapeHtml(item.categoryId)}" data-product-portfolio-item-model="${escapeHtml(item.model)}" class="overflow-hidden rounded-md border border-line/50 bg-bg-800/45">
            <img loading="lazy" src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.title)}" class="aspect-square w-full object-cover" />
          </div>
        `).join('') || '<div class="col-span-3 rounded-md border border-line/50 bg-bg-800/35 px-2 py-5 text-center text-[10px] text-gray-500">暂无成图</div>'}
      </div>
    </div>
  `).join('');
  return `
    <div data-product-portfolio-library="ready" data-product-portfolio-library-total="${library.total}" class="mt-4 rounded-lg border border-line/60 bg-bg-800/35 p-3">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div class="text-xs font-semibold text-gray-100">商品图作品库</div>
          <p class="mt-1 text-[11px] leading-relaxed text-gray-500">${escapeHtml(library.summary)}</p>
        </div>
        <div class="flex items-center gap-2">
          ${caseBtn}
          <button id="btnProductExportPortfolioLibrary" class="rounded-lg border border-line bg-bg-700 px-3 py-2 text-[11px] text-gray-200 transition hover:bg-bg-600" ${library.total ? '' : 'disabled'}>导出作品库 JSON</button>
        </div>
      </div>
      <div data-product-portfolio-filter-panel="ready" data-product-portfolio-filter-total="${library.total}" class="mt-3 rounded-lg border border-line/50 bg-bg-900/35 p-3">
        <div class="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div class="text-[11px] font-semibold text-gray-200">作品筛选</div>
            <p class="mt-1 text-[10px] leading-relaxed text-gray-500">${escapeHtml(filters.quickSummary || '暂无可筛选成图')}</p>
          </div>
          <div data-product-portfolio-filter-count="${library.total}" class="shrink-0 rounded-full border border-line/60 bg-bg-800 px-2.5 py-1 text-[10px] text-gray-400">显示 ${library.total}/${library.total}</div>
        </div>
        <div class="mt-3 space-y-2">
          ${filterGroups.map(group => `
            <div data-product-portfolio-filter-group="${escapeHtml(group.id)}" class="flex flex-wrap items-center gap-1.5">
              <span class="mr-1 text-[10px] text-gray-500">${escapeHtml(group.label)}</span>
              ${(group.options || []).map((option, index) => `
                <button type="button" data-product-portfolio-filter="${escapeHtml(group.id)}" data-product-portfolio-filter-value="${escapeHtml(option.id)}" aria-pressed="${index === 0 ? 'true' : 'false'}" class="product-portfolio-filter-btn rounded-full border px-2.5 py-1 text-[10px] transition ${index === 0 ? 'border-accent/40 bg-accent/15 text-accent' : 'border-line/70 bg-bg-800 text-gray-400 hover:text-gray-200'}">
                  ${escapeHtml(option.label)} <span class="text-gray-500">${option.count}</span>
                </button>
              `).join('')}
            </div>
          `).join('')}
        </div>
      </div>
      <div class="mt-3 grid grid-cols-1 gap-2 2xl:grid-cols-2">
        ${categoryRows}
      </div>
      <div data-product-portfolio-filter-empty="true" class="mt-3 hidden rounded-lg border border-amber-500/25 bg-amber-500/5 px-3 py-3 text-center text-[11px] text-amber-300">当前筛选没有匹配成图，换一个状态或风格看看。</div>
      ${library.suggestedShowcaseItems.length ? `
        <div class="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-[11px] leading-relaxed text-emerald-300">
          可加入接单案例：${library.suggestedShowcaseItems.slice(0, 4).map(item => escapeHtml(item.title)).join('、')}
        </div>
      ` : ''}
    </div>
  `;
}

function renderProductBatchCostEstimate(showcase, batchSummary) {
  const estimate = estimateProductBatchCost(showcase, { summary: batchSummary });
  const tone = estimate.safeToRun ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300';
  return `
    <div data-product-batch-cost-estimate="ready" data-product-batch-cost-jobs="${estimate.estimatedJobs}" class="mt-3 rounded-lg border border-line/60 bg-bg-900/35 p-3">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-semibold text-gray-100">批量成本 / 重试提示</span>
            <span class="rounded-full border px-2 py-0.5 text-[10px] ${tone}">${escapeHtml(estimate.modelMode.label)}</span>
          </div>
          <p class="mt-1 text-[11px] leading-relaxed text-gray-500">${escapeHtml(estimate.note)}</p>
        </div>
        <div class="shrink-0 text-left sm:text-right text-[10px] leading-relaxed text-gray-500">
          <div>预计任务 ${estimate.estimatedJobs} 个</div>
          <div>建议 ${estimate.estimatedBatches} 批，每批 ≤ ${estimate.recommendedBatchSize}</div>
        </div>
      </div>
      <div class="mt-3 grid grid-cols-3 gap-2">
        <div class="rounded-lg border border-line/50 bg-bg-800/45 px-3 py-2">
          <div class="text-[10px] text-gray-500">预计尝试</div>
          <div class="text-base font-bold text-accent">${estimate.estimatedAttempts}</div>
        </div>
        <div class="rounded-lg border border-line/50 bg-bg-800/45 px-3 py-2">
          <div class="text-[10px] text-gray-500">重试候选</div>
          <div class="text-base font-bold ${estimate.retryCandidates ? 'text-amber-300' : 'text-emerald-300'}">${estimate.retryCandidates}</div>
        </div>
        <div class="rounded-lg border border-line/50 bg-bg-800/45 px-3 py-2">
          <div class="text-[10px] text-gray-500">自动重试</div>
          <div class="text-base font-bold ${estimate.retryPlan.enabled ? 'text-sky-300' : 'text-gray-300'}">${estimate.retryPlan.enabled ? estimate.retryPlan.maxAutoRetries : 0}</div>
        </div>
      </div>
      <div class="mt-3 rounded-lg border border-line/50 bg-bg-800/35 px-3 py-2 text-[11px] leading-relaxed text-gray-400">${escapeHtml(estimate.nextAction)} ${escapeHtml(estimate.retryPlan.reason)}</div>
    </div>
  `;
}

function renderProductOutputManager(showcase, outputReport) {
  const batchSummary = buildProductBatchActionSummary(showcase);
  const firstIssue = [...outputReport.issues, ...outputReport.warnings][0] || '成品状态正常，可以下载或复制出图提示词。';
  const audit = outputReport.audit || { decisionCounts: {}, topRisks: [], priorityItems: [], outputAuditRate: 0 };
  const decisionCounts = {
    deliverable: audit.decisionCounts?.deliverable || 0,
    review: audit.decisionCounts?.review || 0,
    rerun: audit.decisionCounts?.rerun || 0,
    blocked: audit.decisionCounts?.blocked || 0,
  };
  const commercialCounts = {
    showcase_ready: audit.commercialCounts?.showcase_ready || 0,
    review_required: audit.commercialCounts?.review_required || 0,
    not_recommended: audit.commercialCounts?.not_recommended || 0,
  };
  const commercialReadyRate = outputReport.metrics?.commercialReadyRate ?? audit.commercialReadyRate ?? 0;
  const averageCommercialScore = outputReport.metrics?.averageCommercialScore || 0;
  const clientPerspective = buildProductClientPerspectiveReport(showcase);
  const clientTierCounts = clientPerspective.tierCounts || { excellent: 0, good: 0, needsWork: 0, total: 0 };
  const modelToneClass = {
    emerald: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    sky: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
    amber: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  }[batchSummary.modelMode.tone] || 'border-line bg-bg-800 text-gray-400';
  const safety = batchSummary.safety || {};
  const safetyToneClass = {
    ready: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    review: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    blocked: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  }[safety.status] || 'border-line bg-bg-800 text-gray-400';
  const safetyCheckRows = (safety.checks || []).slice(0, 5).map(check => `
    <div class="flex items-start justify-between gap-3 rounded-lg border border-line/50 bg-bg-900/40 px-3 py-2">
      <div class="min-w-0">
        <div class="text-[11px] font-semibold text-gray-200">${escapeHtml(check.label)}</div>
        <div class="mt-0.5 line-clamp-2 text-[10px] leading-relaxed text-gray-500">${escapeHtml(check.detail)}</div>
      </div>
      <span class="shrink-0 rounded-full border px-2 py-0.5 text-[10px] ${check.passed ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300' : check.level === 'warn' ? 'border-amber-500/25 bg-amber-500/10 text-amber-300' : 'border-rose-500/25 bg-rose-500/10 text-rose-300'}">${check.passed ? '通过' : check.level === 'warn' ? '复核' : '阻止'}</span>
    </div>
  `).join('');
  const taskBoard = buildProductBatchTaskBoard(showcase);
  const taskStatusItems = [
    { id: 'pending', label: '等待', value: taskBoard.statusCounts.pending || 0 },
    { id: 'running', label: '生成中', value: taskBoard.statusCounts.running || 0 },
    { id: 'completed', label: '完成', value: taskBoard.statusCounts.completed || 0 },
    { id: 'failed', label: '失败', value: taskBoard.statusCounts.failed || 0 },
  ];
  const storageToneClass = taskBoard.queueStatus.storageFallbackRisk
    ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
    : taskBoard.queueStatus.storageLargeQueue
      ? 'border-sky-500/30 bg-sky-500/10 text-sky-300'
      : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
  const recentTaskRows = taskBoard.recentTasks.map(task => `
    <div data-product-batch-task-row="${escapeHtml(task.id)}" data-product-batch-task-status="${escapeHtml(task.status || 'pending')}" class="flex items-center justify-between gap-3 rounded-lg border border-line/50 bg-bg-900/35 px-3 py-2">
      <div class="min-w-0">
        <div class="truncate text-[11px] font-semibold text-gray-200">${escapeHtml(task.shotTitle)}</div>
        <div class="mt-0.5 truncate text-[10px] text-gray-500">${escapeHtml(task.model || '默认模型')} · ${escapeHtml(task.size || '1024x1024')}</div>
      </div>
      <div class="shrink-0 text-right">
        <span class="rounded-full border px-2 py-0.5 text-[10px] ${taskStatusClass(task.status)}">${escapeHtml(taskStatusLabel(task.status))}</span>
        <div class="mt-1 text-[10px] text-gray-500">${Math.max(0, Math.min(100, Number(task.progress || 0)))}%</div>
      </div>
    </div>
  `).join('');
  return `
    <div class="rounded-xl border border-line bg-bg-900/40 p-4">
      <div class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 class="text-sm font-semibold text-gray-100">成图和下载</h2>
          <p class="text-[11px] text-gray-500 mt-0.5">这里看哪些图已经生成、哪些失败、哪些可以直接发给客户。</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="btnProductDownloadAllOutputs" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition" ${outputReport.metrics.downloadable ? '' : 'disabled'}>下载全部成图</button>
          <button id="btnProductDownloadManifest" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition">下载客户清单</button>
          <button id="btnProductCopyAllPrompts" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition">复制全部提示词</button>
          <button id="btnProductGenerateAll" class="px-3 py-2 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-xs text-accent transition">批量生成</button>
          <button id="btnProductRetryFailedShots" class="px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs text-rose-300 transition" ${outputReport.metrics.failed ? '' : 'disabled'}>重试失败</button>
        </div>
      </div>
      <div data-product-batch-commander="ready" class="mt-4 rounded-lg border border-line/60 bg-bg-800/35 p-3">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-semibold text-gray-100">批量生成控制</span>
              <span class="rounded-full border px-2 py-0.5 text-[10px] ${modelToneClass}">${escapeHtml(batchSummary.modelMode.label)}</span>
            </div>
            <p class="mt-1 text-[11px] leading-relaxed text-gray-500">${escapeHtml(batchSummary.nextAction)} · ${escapeHtml(batchSummary.modelMode.note)}</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button id="btnProductGenerateMissing" class="px-3 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 border border-line text-xs text-gray-200 transition" ${batchSummary.groups.missingIds.length && batchSummary.canGenerate ? '' : 'disabled'}>生成缺图</button>
            <button id="btnProductQueueQualityReruns" class="px-3 py-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs text-amber-300 transition" ${batchSummary.groups.rerunIds.length && batchSummary.canGenerate ? '' : 'disabled'}>重跑风险图</button>
            <button id="btnProductCopyRerunBrief" class="px-3 py-2 rounded-lg bg-bg-700 hover:bg-bg-600 border border-line text-xs text-gray-200 transition" ${batchSummary.groups.rerunIds.length ? '' : 'disabled'}>复制重跑清单</button>
          </div>
        </div>
        <div class="mt-3 grid grid-cols-3 gap-2">
          <div class="rounded-lg border border-line/50 bg-bg-900/40 px-3 py-2">
            <div class="text-[10px] text-gray-500">缺图</div>
            <div class="text-lg font-bold ${batchSummary.groups.missingIds.length ? 'text-amber-400' : 'text-gray-100'}">${batchSummary.groups.missingIds.length}</div>
          </div>
          <div class="rounded-lg border border-line/50 bg-bg-900/40 px-3 py-2">
            <div class="text-[10px] text-gray-500">风险图</div>
            <div class="text-lg font-bold ${batchSummary.groups.rerunIds.length ? 'text-rose-400' : 'text-emerald-400'}">${batchSummary.groups.rerunIds.length}</div>
          </div>
          <div class="rounded-lg border border-line/50 bg-bg-900/40 px-3 py-2">
            <div class="text-[10px] text-gray-500">可交付</div>
            <div class="text-lg font-bold text-emerald-400">${batchSummary.groups.readyIds.length}</div>
          </div>
        </div>
        <div data-product-batch-task-board="ready" data-product-batch-task-total="${taskBoard.total}" data-product-batch-task-active="${taskBoard.active}" data-product-batch-task-linked="${taskBoard.linkedShots}" data-product-batch-task-storage="${escapeHtml(taskBoard.queueStatus.storageBackend || '')}" class="mt-3 rounded-lg border border-line/60 bg-bg-900/35 p-3">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-semibold text-gray-100">生成任务</span>
                <span class="rounded-full border px-2 py-0.5 text-[10px] ${storageToneClass}">${escapeHtml(taskBoard.storageLabel)} · ${taskBoard.queueStatus.storageApproxKb || 0} KB</span>
              </div>
              <p class="mt-1 text-[11px] leading-relaxed text-gray-500">${escapeHtml(taskBoard.nextAction)} · 覆盖 ${taskBoard.linkedShots}/${(showcase.shots || []).length} 张方案</p>
            </div>
            <div class="shrink-0 text-left sm:text-right text-[10px] leading-relaxed text-gray-500">
              <div>${taskBoard.queueStatus.storageReady ? '队列已同步' : '队列同步中'}</div>
              <div>${taskBoard.queueStatus.storageFallbackRisk ? 'localStorage 兜底风险' : taskBoard.queueStatus.storageLargeQueue ? '大队列注意分批' : '队列存储正常'}</div>
            </div>
          </div>
          <div class="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
            ${taskStatusItems.map(item => `
              <div data-product-batch-task-count="${escapeHtml(item.id)}" class="rounded-lg border border-line/50 bg-bg-800/45 px-3 py-2">
                <div class="text-[10px] text-gray-500">${escapeHtml(item.label)}</div>
                <div class="mt-1 text-base font-bold ${item.id === 'failed' && item.value ? 'text-rose-300' : item.id === 'completed' ? 'text-emerald-300' : item.id === 'running' ? 'text-sky-300' : 'text-amber-300'}">${item.value}</div>
              </div>
            `).join('')}
          </div>
          <div class="mt-3 space-y-2">
            ${recentTaskRows || '<div class="rounded-lg border border-line/50 bg-bg-800/40 px-3 py-4 text-center text-[11px] text-gray-500">暂无商品图队列任务。</div>'}
          </div>
        </div>
        <div data-product-batch-safety="${escapeHtml(safety.status || 'ready')}" class="mt-3 rounded-lg border border-line/60 bg-bg-900/35 p-3">
          <div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-semibold text-gray-100">生成前检查</span>
                <span class="rounded-full border px-2 py-0.5 text-[10px] ${safetyToneClass}">${safety.status === 'blocked' ? '阻止入队' : safety.status === 'review' ? '允许但需复核' : '可入队'}</span>
              </div>
              <p class="mt-1 text-[11px] leading-relaxed text-gray-500">${escapeHtml(safety.recommendedAction || '可以安全入队。')}</p>
            </div>
            <div class="shrink-0 text-left sm:text-right text-[10px] leading-relaxed text-gray-500">
              <div>本批 ${safety.targetCount || 0}/${safety.maxBatchSize || 0}</div>
              <div>队列 ${safety.projectedQueueCount || 0}/${safety.maxQueueSize || 0}</div>
            </div>
          </div>
          <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-2">
            ${safetyCheckRows || '<div class="text-[11px] text-gray-500">暂无安全阀检查项。</div>'}
          </div>
        </div>
      </div>
      ${renderProductSimpleDecisionBoard(showcase, outputReport)}
      ${renderProductBatchCostEstimate(showcase, batchSummary)}
      <div class="mt-4 grid grid-cols-2 md:grid-cols-5 gap-3">
        <div class="rounded-lg border border-line/70 bg-bg-800/45 p-3">
          <div class="text-[11px] text-gray-500">成品分</div>
          <div class="text-xl font-bold ${outputReport.ready ? 'text-emerald-400' : 'text-accent'}">${outputReport.score}</div>
        </div>
        <div class="rounded-lg border border-line/70 bg-bg-800/45 p-3">
          <div class="text-[11px] text-gray-500">可下载</div>
          <div class="text-xl font-bold text-emerald-400">${outputReport.metrics.downloadable}</div>
        </div>
        <div class="rounded-lg border border-line/70 bg-bg-800/45 p-3">
          <div class="text-[11px] text-gray-500">失败</div>
          <div class="text-xl font-bold ${outputReport.metrics.failed ? 'text-rose-400' : 'text-gray-100'}">${outputReport.metrics.failed}</div>
        </div>
        <div class="rounded-lg border border-line/70 bg-bg-800/45 p-3">
          <div class="text-[11px] text-gray-500">队列中</div>
          <div class="text-xl font-bold ${outputReport.metrics.pending ? 'text-amber-400' : 'text-gray-100'}">${outputReport.metrics.pending}</div>
        </div>
        <div class="rounded-lg border border-line/70 bg-bg-800/45 p-3">
          <div class="text-[11px] text-gray-500">模板图</div>
          <div class="text-xl font-bold text-gray-100">${outputReport.metrics.templateShots}</div>
        </div>
      </div>
      <div class="mt-3 rounded-lg border border-line/50 bg-bg-800/35 px-3 py-2">
        <div class="flex items-center justify-between gap-3 text-[11px]">
          <span class="text-gray-500">交付检查通过率</span>
          <span class="${outputReport.metrics.qualityCheckRate >= 80 ? 'text-emerald-300' : outputReport.metrics.qualityCheckRate >= 60 ? 'text-amber-300' : 'text-rose-300'}">${outputReport.metrics.qualityCheckRate || 0}%</span>
        </div>
        <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-bg-700">
          <div class="h-full rounded-full bg-accent" style="width:${Math.max(0, Math.min(100, outputReport.metrics.qualityCheckRate || 0))}%"></div>
        </div>
      </div>
      <div data-product-output-audit="ready" class="mt-3 rounded-lg border border-line/50 bg-bg-800/35 p-3">
        <div class="flex items-center justify-between gap-3">
          <div>
            <div class="text-[11px] font-semibold text-gray-200">能不能交付</div>
            <div class="mt-0.5 text-[10px] text-gray-500">按成图状态、占位图、线稿风险和提示词完整度综合判断。</div>
          </div>
          <span class="${audit.outputAuditRate >= 80 ? 'text-emerald-300' : audit.outputAuditRate >= 50 ? 'text-amber-300' : 'text-rose-300'} text-sm font-bold">${audit.outputAuditRate || 0}%</span>
        </div>
        <div class="mt-3 grid grid-cols-4 gap-2">
          <div class="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-2 py-2">
            <div class="text-[10px] text-emerald-300/80">直交</div>
            <div class="text-lg font-bold text-emerald-300">${decisionCounts.deliverable}</div>
          </div>
          <div class="rounded-lg border border-amber-500/20 bg-amber-500/5 px-2 py-2">
            <div class="text-[10px] text-amber-300/80">复核</div>
            <div class="text-lg font-bold text-amber-300">${decisionCounts.review}</div>
          </div>
          <div class="rounded-lg border border-rose-500/20 bg-rose-500/5 px-2 py-2">
            <div class="text-[10px] text-rose-300/80">重跑</div>
            <div class="text-lg font-bold text-rose-300">${decisionCounts.rerun}</div>
          </div>
          <div class="rounded-lg border border-line/60 bg-bg-900/45 px-2 py-2">
            <div class="text-[10px] text-gray-500">阻断</div>
            <div class="text-lg font-bold text-gray-200">${decisionCounts.blocked}</div>
          </div>
        </div>
        ${audit.topRisks?.length ? `
          <div class="mt-3 flex flex-wrap gap-1.5">
            ${audit.topRisks.slice(0, 4).map(item => `<span class="rounded-full border border-line/60 bg-bg-900/55 px-2 py-1 text-[10px] text-gray-400">${escapeHtml(item.label)} × ${item.count}</span>`).join('')}
          </div>
        ` : ''}
      </div>
      <div data-product-commercial-quality="ready" class="mt-3 rounded-lg border border-line/50 bg-bg-800/35 p-3">
        <div class="flex items-center justify-between gap-3">
          <div>
            <div class="text-[11px] font-semibold text-gray-200">接单展示质量</div>
            <div class="mt-0.5 text-[10px] text-gray-500">根据真实成图、提示词完整度、样例测试和交付风险计算。</div>
          </div>
          <span class="${commercialReadyRate >= 80 ? 'text-emerald-300' : commercialReadyRate >= 50 ? 'text-amber-300' : 'text-rose-300'} text-sm font-bold">${commercialReadyRate}%</span>
        </div>
        <div class="mt-3 grid grid-cols-4 gap-2">
          <div class="rounded-lg border border-line/60 bg-bg-900/45 px-2 py-2">
            <div class="text-[10px] text-gray-500">分数</div>
            <div class="text-lg font-bold ${averageCommercialScore >= 80 ? 'text-emerald-300' : averageCommercialScore >= 60 ? 'text-amber-300' : 'text-rose-300'}">${averageCommercialScore}</div>
          </div>
          <div class="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-2 py-2">
            <div class="text-[10px] text-emerald-300/80">可展示</div>
            <div class="text-lg font-bold text-emerald-300">${commercialCounts.showcase_ready}</div>
          </div>
          <div class="rounded-lg border border-amber-500/20 bg-amber-500/5 px-2 py-2">
            <div class="text-[10px] text-amber-300/80">需复核</div>
            <div class="text-lg font-bold text-amber-300">${commercialCounts.review_required}</div>
          </div>
          <div class="rounded-lg border border-rose-500/20 bg-rose-500/5 px-2 py-2">
            <div class="text-[10px] text-rose-300/80">不建议交付</div>
            <div class="text-lg font-bold text-rose-300">${commercialCounts.not_recommended}</div>
          </div>
        </div>
      </div>
      <div data-product-client-perspective="${clientPerspective.overallTier || 'needs_work'}" data-product-client-perspective-rate="${clientPerspective.clientReadyRate || 0}" class="mt-3 rounded-lg border border-line/50 bg-bg-800/35 p-3">
        <div class="flex items-center justify-between gap-3">
          <div>
            <div class="text-[11px] font-semibold text-gray-200">客户看到后的效果</div>
            <div class="mt-0.5 text-[10px] text-gray-500">从客户视角评估成图的视觉吸引力、产品还原度和平台适配性</div>
          </div>
          <span class="${clientPerspective.clientReadyRate >= 80 ? 'text-emerald-300' : clientPerspective.clientReadyRate >= 50 ? 'text-amber-300' : 'text-rose-300'} text-sm font-bold">${clientPerspective.clientReadyRate || 0}%</span>
        </div>
        <div class="mt-3 grid grid-cols-4 gap-2">
          <div class="rounded-lg border border-line/60 bg-bg-900/45 px-2 py-2">
            <div class="text-[10px] text-gray-500">平均分</div>
            <div class="text-lg font-bold ${clientPerspective.averageClientScore >= 80 ? 'text-emerald-300' : clientPerspective.averageClientScore >= 60 ? 'text-amber-300' : 'text-rose-300'}">${clientPerspective.averageClientScore || 0}</div>
          </div>
          <div class="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-2 py-2">
            <div class="text-[10px] text-emerald-300/80">优秀</div>
            <div class="text-lg font-bold text-emerald-300">${clientTierCounts.excellent}</div>
          </div>
          <div class="rounded-lg border border-amber-500/20 bg-amber-500/5 px-2 py-2">
            <div class="text-[10px] text-amber-300/80">可用</div>
            <div class="text-lg font-bold text-amber-300">${clientTierCounts.good}</div>
          </div>
          <div class="rounded-lg border border-rose-500/20 bg-rose-500/5 px-2 py-2">
            <div class="text-[10px] text-rose-300/80">需修改</div>
            <div class="text-lg font-bold text-rose-300">${clientTierCounts.needsWork}</div>
          </div>
        </div>
        ${clientPerspective.topIssues?.length ? `
          <div class="mt-3 flex flex-wrap gap-1.5">
            ${clientPerspective.topIssues.slice(0, 3).map(item => `<span class="rounded-full border border-amber-500/20 bg-amber-500/5 px-2 py-1 text-[10px] text-amber-300/80">${escapeHtml(item.shotTitle)}: ${escapeHtml(item.issue)}</span>`).join('')}
          </div>
        ` : ''}
      </div>
      <div class="mt-3 rounded-lg border border-line/50 bg-bg-800/35 px-3 py-2 text-[11px] leading-relaxed text-gray-400">
        ${escapeHtml(firstIssue)}
      </div>
      ${renderProductPortfolioLibrary(showcase)}
      ${(() => {
        const project = getCurrentProject();
        if (!project) return '';
        const allCases = getPortfolioCases([project]);
        return buildPortfolioCaseGalleryHtml(allCases);
      })()}
      ${(() => {
        const project = getCurrentProject();
        const runs = project?.stressTestRuns || [];
        return buildStressTestWorkbenchHtml(runs);
      })()}
      ${outputReport.metrics.downloadable ? `
        <div class="mt-3 space-y-1.5">
          ${showcase.shots.filter(shot => shot.status === 'completed' && shot.imageUrl).slice(0, 4).map((shot, index) => `
            <div class="flex items-center justify-between gap-3 rounded-lg bg-bg-800/35 px-3 py-2 text-[11px] text-gray-400">
              <span class="truncate">${escapeHtml(shot.title || getProductImageShotType(shot.typeId).title)}</span>
              <span class="shrink-0 text-gray-500">${escapeHtml(getProductOutputFileName(showcase, shot, index))}</span>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function renderProductPromptQualityGate(report) {
  const level = report.score >= 88 ? 'strong' : report.score >= 76 ? 'ready' : report.score >= 60 ? 'warn' : 'bad';
  const scoreClass = {
    strong: 'text-emerald-400',
    ready: 'text-sky-400',
    warn: 'text-amber-400',
    bad: 'text-rose-400',
  }[level];
  const weakReports = report.shotReports.filter(item => !item.ready).slice(0, 4);
  return `
    <div class="rounded-xl border border-line bg-bg-900/40 p-4">
      <div class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 class="text-sm font-semibold text-gray-100">出图前提示词检查</h2>
          <p class="text-[11px] text-gray-500 mt-0.5">生成前会检查商品是否清楚、材质光影是否完整、平台要求和文字安全是否够用。</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="btnProductOptimizePrompts" class="px-3 py-2 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-xs text-accent transition">自动补全提示词</button>
          <button id="btnProductCopyPromptQualityReport" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition">复制检查结果</button>
        </div>
      </div>
      <div class="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
        <div class="rounded-lg border border-line/70 bg-bg-800/45 p-3">
          <div class="text-[11px] text-gray-500">提示词分数</div>
          <div class="${`text-xl font-bold ${scoreClass}`}">${report.score || 0}</div>
        </div>
        <div class="rounded-lg border border-line/70 bg-bg-800/45 p-3">
          <div class="text-[11px] text-gray-500">可生成</div>
          <div class="text-xl font-bold text-emerald-400">${report.readyCount}/${report.total}</div>
        </div>
        <div class="rounded-lg border border-line/70 bg-bg-800/45 p-3">
          <div class="text-[11px] text-gray-500">需补全</div>
          <div class="text-xl font-bold ${report.weakCount ? 'text-amber-400' : 'text-emerald-400'}">${report.weakCount}</div>
        </div>
        <div class="rounded-lg border border-line/70 bg-bg-800/45 p-3">
          <div class="text-[11px] text-gray-500">Status</div>
          <div class="text-sm font-bold ${report.ready ? 'text-emerald-400' : 'text-amber-400'}">${report.ready ? '可生成' : '检查中'}</div>
        </div>
      </div>
      <div class="mt-3 rounded-lg border border-line/50 bg-bg-800/35 px-3 py-2 text-[11px] leading-relaxed text-gray-400">
        ${escapeHtml(report.summary)}
      </div>
      ${report.topIssues.length ? `
        <div class="mt-3 flex flex-wrap gap-2">
          ${report.topIssues.map(item => `<span class="rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-300">${escapeHtml(item.label)} × ${item.count}</span>`).join('')}
        </div>
      ` : ''}
      ${weakReports.length ? `
        <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-2">
          ${weakReports.map(item => `
            <div class="rounded-lg border border-line/50 bg-bg-800/35 px-3 py-2">
              <div class="flex items-center justify-between gap-3">
                <span class="truncate text-xs font-semibold text-gray-200">${escapeHtml(item.title)}</span>
                <span class="shrink-0 text-[11px] text-amber-300">${item.score}</span>
              </div>
              <p class="mt-1 line-clamp-2 text-[11px] leading-relaxed text-gray-500">${escapeHtml([...item.issues, ...item.warnings].slice(0, 2).join(' · ') || '建议补全提示词')}</p>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function renderShotCard(shot, showcase = {}) {
  const shotType = getProductImageShotType(shot.typeId);
  const style = getProductImageStyle(shot.styleId || shotType.styleId);
  const visualStyle = getProductVisualStylePreset(shot.visualStylePresetId);
  const displayImageUrl = shot.archivedImageUrl || shot.imageUrl || '';
  const hasImage = !!displayImageUrl;
  const archiveStatus = shot.imageArchiveStatus || '';
  const quality = evaluateProductShotQuality(shot);
  const qualityNotes = [...quality.issues, ...quality.warnings].slice(0, 2).join(' · ');
  const passedChecks = quality.checks.filter(check => check.passed).length;
  const benchmark = quality.benchmark;
  const decision = quality.deliveryDecision || {};
  const commercial = quality.commercialDecision || {};
  return `
    <article class="rounded-lg border border-line/60 bg-bg-900/50 overflow-hidden">
      <div class="relative aspect-square bg-bg-800">
        ${hasImage
          ? `<img loading="lazy" src="${escapeHtml(displayImageUrl)}" class="absolute inset-0 w-full h-full object-cover" alt="${escapeHtml(shot.title)}" />`
          : `<div class="absolute inset-0 flex items-center justify-center px-5 text-center">
              <div>
                <div class="text-2xl mb-2">📦</div>
                <div class="text-xs text-gray-500">${escapeHtml(shotType.channel)}</div>
              </div>
            </div>`}
        <span class="${`absolute top-2 left-2 px-2 py-0.5 rounded-full border text-[10px] ${shotStatusClass(shot.status)}`}">${escapeHtml(shotStatusLabel(shot.status))}</span>
        <span class="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/55 text-[10px] text-gray-200">${escapeHtml(shot.size || shotType.size)}</span>
        <span class="${`absolute bottom-2 left-2 px-2 py-0.5 rounded-full border text-[10px] ${qualityBadgeClass(quality.level)}`}">${quality.score} · ${escapeHtml(quality.label)}</span>
      </div>
      <div class="p-3">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <h4 class="text-sm font-semibold text-gray-100 truncate">${escapeHtml(shot.title || shotType.title)}</h4>
            <p class="text-[11px] text-gray-500 truncate">${escapeHtml(style.name)} · ${escapeHtml(visualStyle.name)} · ${escapeHtml(shot.channel || shotType.channel)}</p>
          </div>
        </div>
        <p class="mt-2 text-[11px] leading-relaxed text-gray-500 line-clamp-3">${escapeHtml(shot.prompt || '')}</p>
        <div class="mt-2 flex flex-wrap gap-1">
          <span data-product-benchmark="${escapeHtml(benchmark.status)}" class="rounded-full border px-2 py-0.5 text-[10px] ${benchmarkBadgeClass(benchmark.status)}">${escapeHtml(benchmark.label)}</span>
          <span data-product-delivery-decision="${escapeHtml(decision.level || 'blocked')}" class="rounded-full border px-2 py-0.5 text-[10px] ${deliveryDecisionClass(decision.level)}">${escapeHtml(decision.label || '暂不可交付')}</span>
          <span data-product-commercial-decision="${escapeHtml(commercial.status || 'not_recommended')}" class="rounded-full border px-2 py-0.5 text-[10px] ${commercialDecisionClass(commercial.status)}">${escapeHtml(commercial.label || 'Not recommended')}</span>
          ${archiveStatus ? `<span data-product-image-archive-status="${escapeHtml(archiveStatus)}" class="rounded-full border px-2 py-0.5 text-[10px] ${archiveStatus === 'archived' ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300' : archiveStatus === 'failed' ? 'border-amber-500/25 bg-amber-500/10 text-amber-300' : 'border-line/60 bg-bg-800 text-gray-400'}">${archiveStatus === 'archived' ? '已本地归档' : archiveStatus === 'failed' ? '归档待处理' : '未归档'}</span>` : ''}
          ${quality.checks.slice(0, 5).map(check => `
            <span class="rounded-full border px-2 py-0.5 text-[10px] ${check.passed ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/25 bg-amber-500/10 text-amber-300'}">${check.passed ? '✓' : '!'} ${escapeHtml(check.label)}</span>
          `).join('')}
        </div>
        <div class="mt-2 text-[10px] text-gray-500">交付检查 ${passedChecks}/${quality.checks.length}</div>
        ${qualityNotes ? `<p class="mt-2 text-[11px] leading-relaxed text-amber-300/85 line-clamp-2">${escapeHtml(qualityNotes)}</p>` : ''}
        <div class="mt-3 flex flex-wrap gap-1.5">
          <button class="product-generate-shot px-2.5 py-1.5 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-[11px] text-accent transition" data-shot-id="${escapeHtml(shot.id)}">
            ${hasImage ? '重跑' : '生成'}
          </button>
          <button class="product-copy-prompt px-2.5 py-1.5 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-[11px] text-gray-300 transition" data-shot-id="${escapeHtml(shot.id)}">复制 Prompt</button>
          <button class="product-delete-shot px-2.5 py-1.5 rounded-lg bg-bg-800 hover:bg-rose-500/10 border border-line hover:border-rose-500/30 text-[11px] text-gray-400 hover:text-rose-300 transition" data-shot-id="${escapeHtml(shot.id)}">删除</button>
        </div>
        ${hasImage ? `<div class="mt-3">${buildAestheticScoreHtml(shot.id, shot, showcase)}</div>` : ''}
      </div>
    </article>
  `;
}

function renderPromoHeroSection(showcase) {
  const identityId = (showcase.promoHeroIdentityId || PROMO_HERO_IDENTITIES[0].id);
  const styleId = (showcase.promoHeroStyleId || PROMO_HERO_STYLES[0].id);
  const config = buildPromoHeroConfig(identityId, styleId, showcase);
  const hasBackgroundImage = !!config.backgroundImageUrl;
  const identityOptions = PROMO_HERO_IDENTITIES.map(i =>
    `<option value="${escapeHtml(i.id)}" ${i.id === identityId ? 'selected' : ''}>${escapeHtml(i.icon)} ${escapeHtml(i.name)}</option>`).join('');
  const styleOptions = PROMO_HERO_STYLES.map(s =>
    `<option value="${escapeHtml(s.id)}" ${s.id === styleId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('');

  return `
    <div class="rounded-xl border border-line bg-bg-900/40 p-4" data-product-section="promo-hero">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-4">
        <div>
          <h2 class="text-sm font-semibold text-gray-100 flex items-center gap-2">
            <span class="text-base">🖼️</span> 一键生成接单首图 / 宣传图
          </h2>
          <p class="text-[11px] text-gray-500 mt-0.5">选身份 + 选风格，自动生成带文字排版的宣传首图。客户一滑到就知道你是干什么的。</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="btnPromoHeroRefreshPreview" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition">刷新预览</button>
          <button id="btnPromoHeroDownloadPng" class="px-3 py-2 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-xs text-accent transition">下载 PNG 首图</button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4">
        <div class="space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label class="block">
              <span class="text-[11px] text-gray-500">选择身份</span>
              <select id="promoHeroIdentitySelect" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                ${identityOptions}
              </select>
            </label>
            <label class="block">
              <span class="text-[11px] text-gray-500">选择风格</span>
              <select id="promoHeroStyleSelect" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                ${styleOptions}
              </select>
            </label>
          </div>
          <label class="block">
            <span class="text-[11px] text-gray-500">大标题（留空用默认文案）</span>
            <input id="promoHeroTitleInput" value="${escapeHtml(showcase.serviceTitle || '')}" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" placeholder="例如：AI 商品图定制出图" />
          </label>
          <label class="block">
            <span class="text-[11px] text-gray-500">副标题（留空用默认文案）</span>
            <textarea id="promoHeroSubtitleInput" rows="2" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 resize-none focus:outline-none focus:border-accent" placeholder="例如：主图、海报、详情页、社媒封面一站式生成">${escapeHtml(showcase.serviceSubtitle || '')}</textarea>
          </label>
          <div class="rounded-lg border border-line/60 bg-bg-800/45 px-3 py-2 text-[11px] leading-relaxed text-gray-400">
            💡 已经有跑好的商品图？系统会自动把第一张成图套用到首图右侧展示区。当前状态：${hasBackgroundImage ? '已找到可套用成图' : '暂无成图，先显示排版占位'}。
          </div>
        </div>

        <div class="relative">
          <div id="promoHeroPreviewContainer" data-promo-hero-preview="${hasBackgroundImage ? 'has-image' : 'fallback'}" class="rounded-lg border border-line bg-bg-900/60 flex items-center justify-center overflow-hidden" style="min-height:260px">
            <div class="flex flex-col items-center gap-2 text-gray-500">
              <span class="text-3xl">🎯</span>
              <span class="text-[11px]">点击「刷新预览」查看效果</span>
              <span class="text-[10px] text-gray-600">或点击「下载 PNG 首图」直接导出</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderProductImageView() {
  const project = getCurrentProject();
  const container = $('#mainContent');
  if (!container || !project) return;

  const showcase = ensureProductShowcase(project);
  const report = evaluateProductShowcase(project);
  const outputReport = evaluateProductOutputs(project);
  const clientPack = buildProductClientDeliveryPackage(project);
  const promptQualityReport = buildProductPromptQualityReport(project);
  const workflowGuide = buildProductWorkflowGuide(showcase, outputReport, clientPack, promptQualityReport);
  const acceptanceReport = buildProductEndToEndAcceptance(project);
  const apiConfig = getApiConfig();
  const apiStatus = getApiStatus();
  const shots = showcase.shots || [];
  const completed = report.metrics.completed;
  const categoryTemplate = getResolvedProductCategoryTemplate(showcase);
  const platformGuide = getProductPlatformGuide(showcase.platformId);
  const portfolioPreset = getProductPortfolioPreset(showcase.portfolioPresetId);
  const promptTemplate = getProductPromptTemplate(showcase.promptTemplateId);
  const promptTemplateGroup = getProductPromptTemplateGroup(promptTemplate.groupId);
  const promptTemplateBenchmark = getProductPromptTemplateBenchmark(promptTemplate.id);
  const benchmarkSummary = getProductImageBenchmarkSummary();
  const visualStylePreset = getProductVisualStylePreset(showcase.visualStylePresetId);
  const servicePosterTemplate = getProductServicePosterTemplate(showcase.servicePosterTemplateId);

  container.innerHTML = `
    <div class="space-y-5">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div class="text-xs font-bold text-accent uppercase tracking-widest mb-1">商品图接单展示</div>
          <h1 class="text-2xl font-bold text-gray-100">商品图接单助手</h1>
          <p class="text-sm text-gray-500 mt-1">按“套模板 -> 改商品资料 -> 生成套图 -> 导出给客户”的顺序走就行。</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button id="btnProductFlowNext" data-product-flow-next="${escapeHtml(workflowGuide.next.action)}" class="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:bg-bg-700 disabled:text-gray-500" ${workflowGuide.next.disabled ? 'disabled' : ''}>下一步</button>
        </div>
      </div>

      ${renderShowcaseExamplePanel(showcase)}
      ${renderPromoHeroSection(showcase)}
      ${renderProductWorkflowGuide(showcase, outputReport, clientPack, promptQualityReport, workflowGuide)}
      ${renderProductWebPreview(showcase, clientPack, outputReport)}

      <div data-product-workspace-layout="three-column" class="grid grid-cols-1 gap-5 xl:grid-cols-[280px_minmax(0,1fr)_360px] 2xl:grid-cols-[320px_minmax(0,1fr)_390px] items-start">
        <section data-product-column="templates" class="order-2 xl:order-1 space-y-4 min-w-0 xl:sticky xl:top-20">
          ${renderProductTemplateMapPanel(showcase, promptTemplate, visualStylePreset, benchmarkSummary)}
          ${buildTemplateSuccessRateHtml(project, promptTemplate.id)}
        </section>

        <section data-product-column="builder" class="order-1 xl:order-2 space-y-4 min-w-0">
          <div class="rounded-xl border border-line bg-bg-900/40 p-4">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-3">
              <div class="flex items-center gap-2">
                <h2 class="text-sm font-semibold text-gray-100">客户商品资料</h2>
                <span class="px-2 py-0.5 rounded-full border text-[11px] ${apiStatus.mode === 'mock' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'}">${apiStatus.mode === 'mock' ? 'Mock 生图' : 'Live 生图'}</span>
              </div>
              <button id="btnProductDemoBrief" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition">填一份示例资料</button>
            </div>
            <div class="space-y-3">
              <label class="block">
                <span class="text-[11px] text-gray-500">商品名称</span>
                <input id="productNameInput" value="${escapeHtml(showcase.productName || '')}" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" placeholder="例如：玻尿酸修护精华" />
              </label>
              <label class="block">
                <span class="text-[11px] text-gray-500">品类</span>
                <input id="productCategoryInput" value="${escapeHtml(showcase.category || '')}" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" placeholder="护肤品 / 咖啡 / 耳机 / 首饰" />
              </label>
              <label class="block">
                <span class="text-[11px] text-gray-500">卖点</span>
                <textarea id="productSellingPointsInput" rows="2" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 resize-none focus:outline-none focus:border-accent" placeholder="用逗号分隔，如：保湿, 修护, 轻薄">${escapeHtml(showcase.sellingPoints || '')}</textarea>
              </label>
              <label class="block">
                <span class="text-[11px] text-gray-500">包装/外观细节</span>
                <textarea id="productPackageInput" rows="2" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 resize-none focus:outline-none focus:border-accent" placeholder="瓶身、材质、颜色、包装结构">${escapeHtml(showcase.packageDetails || '')}</textarea>
              </label>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label class="block">
                  <span class="text-[11px] text-gray-500">品牌调性</span>
                  <textarea id="productBrandStyleInput" rows="2" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 resize-none focus:outline-none focus:border-accent" placeholder="高级、自然、科技感、年轻化">${escapeHtml(showcase.brandStyle || '')}</textarea>
                </label>
                <label class="block">
                  <span class="text-[11px] text-gray-500">目标人群</span>
                  <input id="productAudienceInput" value="${escapeHtml(showcase.audience || '')}" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" placeholder="例如：都市白领女性" />
                </label>
              </div>
              <label class="block">
                <span class="text-[11px] text-gray-500">色彩方向</span>
                <input id="productColorPaletteInput" value="${escapeHtml(showcase.colorPalette || '')}" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" placeholder="白色, 银色, 冰蓝" />
              </label>
              <div>
                <span class="text-[11px] text-gray-500 block mb-1">参考图</span>
                ${renderReference(showcase)}
                ${showcase.referenceImageUrl ? `<button id="btnProductClearReference" class="mt-2 text-[11px] text-rose-400 hover:text-rose-300">移除参考图</button>` : ''}
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label class="block">
                  <span class="text-[11px] text-gray-500">品类模板</span>
                  <select id="productCategoryTemplateSelect" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                    ${categoryOptionList(showcase)}
                  </select>
                </label>
                <label class="block">
                  <span class="text-[11px] text-gray-500">投放平台</span>
                  <select id="productPlatformSelect" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                    ${optionList(PRODUCT_PLATFORM_GUIDES, platformGuide.id)}
                  </select>
                </label>
              </div>
              <div class="rounded-lg border border-line/60 bg-bg-800/45 px-3 py-2 text-[11px] leading-relaxed text-gray-400">
                系统会按 ${escapeHtml(categoryTemplate.name)} 和 ${escapeHtml(platformGuide.name)} 自动补全出图细节。
              </div>
              ${(() => {
                const recHtml = buildCategoryTemplateRecommendHtml(project, categoryTemplate.id);
                return recHtml ? `<div class="mt-2">${recHtml}</div>` : '';
              })()}
              <label class="block">
                <span class="text-[11px] text-gray-500">画面风格</span>
                <select id="productVisualStylePresetSelect" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                  ${visualStyleOptionList(visualStylePreset.id)}
                </select>
              </label>
              <div class="rounded-lg border border-line/60 bg-bg-800/45 px-3 py-2">
                <div class="text-[11px] font-semibold text-gray-200">${escapeHtml(visualStylePreset.name)}</div>
                <p class="mt-1 text-[11px] leading-relaxed text-gray-400">${escapeHtml(visualStylePreset.description)}</p>
                <p class="mt-2 text-[11px] leading-relaxed text-accent/85 line-clamp-3">示例：${escapeHtml(visualStylePreset.example)}</p>
              </div>
              <label class="block">
                <span class="text-[11px] text-gray-500">要给客户看的套图类型</span>
                <select id="productPortfolioPresetSelect" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                  ${optionList(PRODUCT_PORTFOLIO_PRESETS, portfolioPreset.id)}
                </select>
                <span class="mt-1 block text-[11px] leading-relaxed text-gray-500">${escapeHtml(portfolioPreset.description)}</span>
              </label>
              <details id="productAdvancedSettings" data-product-advanced-settings="ready" class="rounded-lg border border-line/60 bg-bg-800/35 p-3">
                <summary class="cursor-pointer text-xs font-semibold text-gray-200">高级设置：模型和单张图用途</summary>
                <div class="mt-3 space-y-3">
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label class="block">
                      <span class="text-[11px] text-gray-500">出图模型</span>
                      <select id="productImageModelSelect" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                        ${getProductImageModelOptions(showcase, apiConfig)}
                      </select>
                    </label>
                    <label class="block">
                      <span class="text-[11px] text-gray-500">单张图用途</span>
                      <select id="productPromptTemplateSelect" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent">
                        ${promptTemplateOptionList(promptTemplate.id)}
                      </select>
                    </label>
                  </div>
                  <label class="block">
                    <span class="text-[11px] text-gray-500">自定义模型 ID（可选）</span>
                    <input id="productImageModelCustomInput" value="${escapeHtml(showcase.imageModelCustom || '')}" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" placeholder="如果 RunningHub 有新模型，可手动填入" />
                  </label>
                  <div class="rounded-lg border border-accent/20 bg-accent/5 px-3 py-2">
                    <div class="flex items-center justify-between gap-2">
                      <div class="text-[11px] font-semibold text-accent">当前用途：${escapeHtml(promptTemplate.name)}</div>
                      <span data-product-benchmark="${escapeHtml(promptTemplateBenchmark.status)}" class="rounded-full border px-2 py-0.5 text-[10px] ${benchmarkBadgeClass(promptTemplateBenchmark.status)}">${escapeHtml(promptTemplateBenchmark.label)}</span>
                    </div>
                    <div class="mt-1 text-[11px] leading-relaxed text-gray-500">${escapeHtml(promptTemplateGroup.stage || promptTemplateGroup.name)} · ${escapeHtml(promptTemplateGroup.description || '')}</div>
                    <p class="mt-1 text-[11px] leading-relaxed text-gray-400 line-clamp-4">${escapeHtml(promptTemplate.prompt)}</p>
                    <div class="mt-2 text-[11px] leading-relaxed text-gray-500">
                      imge-2 已测 ${promptTemplateBenchmark.success}/${promptTemplateBenchmark.total || 0}，全部样例 ${benchmarkSummary.success}/${benchmarkSummary.total}；${escapeHtml(promptTemplateBenchmark.notes[0] || '该用途暂无真实样图。')}
                    </div>
                    <button id="btnProductAddTemplateShot" class="mt-2 w-full px-3 py-2 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-xs text-accent transition">按这个用途添加一张图</button>
                  </div>
                  ${renderProductPromptTemplateLayers(promptTemplate.id)}
                </div>
              </details>
              <button id="btnProductSaveBrief" class="w-full px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-sm text-gray-200 transition">保存商品资料</button>
            </div>
          </div>

          <div class="rounded-xl border border-line bg-bg-900/40 p-4">
            <div class="flex flex-col gap-3 md:flex-row md:items-end md:justify-between mb-4">
              <div>
                <h2 class="text-sm font-semibold text-gray-100">接单说明图</h2>
                <p class="text-[11px] text-gray-500 mt-0.5">用于说明你做什么、卖什么、能交付哪些商品图。</p>
              </div>
              <div class="flex flex-wrap gap-2">
                <select id="productServicePosterTemplateSelect" class="bg-bg-800 border border-line rounded-lg px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-accent">
                  ${optionList(PRODUCT_SERVICE_POSTER_TEMPLATES, servicePosterTemplate.id)}
                </select>
                <button id="btnProductApplyServicePosterTemplate" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition">套用模板</button>
                <select id="productServicePosterThemeSelect" class="bg-bg-800 border border-line rounded-lg px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-accent">
                  ${optionList(PRODUCT_SERVICE_POSTER_THEMES, showcase.servicePosterTheme || PRODUCT_SERVICE_POSTER_THEMES[0].id)}
                </select>
                <button id="btnProductSaveServicePoster" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition">保存说明图</button>
                <button id="btnProductDownloadServicePosterInline" class="px-3 py-2 rounded-lg bg-accent/15 hover:bg-accent/25 border border-accent/30 text-xs text-accent transition">下载 PNG</button>
              </div>
            </div>
            <div class="grid grid-cols-1 2xl:grid-cols-[320px_1fr] gap-4">
              <div class="space-y-3">
                <label class="block">
                  <span class="text-[11px] text-gray-500">说明图标题</span>
                  <input id="productServiceTitleInput" value="${escapeHtml(showcase.serviceTitle || '')}" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" />
                </label>
                <label class="block">
                  <span class="text-[11px] text-gray-500">副标题</span>
                  <textarea id="productServiceSubtitleInput" rows="2" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 resize-none focus:outline-none focus:border-accent">${escapeHtml(showcase.serviceSubtitle || '')}</textarea>
                </label>
                <label class="block">
                  <span class="text-[11px] text-gray-500">服务范围</span>
                  <textarea id="productServiceDeliverablesInput" rows="3" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 resize-none focus:outline-none focus:border-accent">${escapeHtml(showcase.serviceDeliverables || '')}</textarea>
                </label>
                <label class="block">
                  <span class="text-[11px] text-gray-500">合作流程</span>
                  <textarea id="productServiceProcessInput" rows="3" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 resize-none focus:outline-none focus:border-accent">${escapeHtml(showcase.serviceProcess || '')}</textarea>
                </label>
                <label class="block">
                  <span class="text-[11px] text-gray-500">证明/适用场景</span>
                  <textarea id="productServiceProofInput" rows="2" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 resize-none focus:outline-none focus:border-accent">${escapeHtml(showcase.serviceProof || '')}</textarea>
                </label>
                <label class="block">
                  <span class="text-[11px] text-gray-500">行动引导</span>
                  <input id="productServiceCtaInput" value="${escapeHtml(showcase.serviceCallToAction || '')}" class="mt-1 w-full bg-bg-800 border border-line rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-accent" />
                </label>
              </div>
              ${renderProductServicePoster(showcase)}
            </div>
          </div>

          <div id="productGeneratedShots" class="rounded-xl border border-line bg-bg-900/40 p-4">
            <div class="flex flex-col gap-3 md:flex-row md:items-end md:justify-between mb-4">
              <div>
                <h2 class="text-sm font-semibold text-gray-100">要生成的商品图</h2>
                <p class="text-[11px] text-gray-500 mt-0.5">默认覆盖主图、广告、场景、社媒、细节和套装图。</p>
              </div>
              <div class="flex flex-wrap gap-2">
                <button id="btnProductBuildPlan" class="px-3 py-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-xs text-emerald-300 transition">生成套图方案</button>
                <button id="btnProductAppendStyleCompare" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition">追加风格对比</button>
                <select id="productShotTypeSelect" class="bg-bg-800 border border-line rounded-lg px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-accent">
                  ${optionList(PRODUCT_IMAGE_SHOT_TYPES, PRODUCT_IMAGE_SHOT_TYPES[0].id)}
                </select>
                <select id="productShotStyleSelect" class="bg-bg-800 border border-line rounded-lg px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-accent">
                  ${optionList(PRODUCT_IMAGE_STYLES, PRODUCT_IMAGE_STYLES[0].id)}
                </select>
                <select id="productShotVisualStylePresetSelect" class="bg-bg-800 border border-line rounded-lg px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-accent">
                  ${visualStyleOptionList(visualStylePreset.id)}
                </select>
                <button id="btnProductAddShot" class="px-3 py-2 rounded-lg bg-bg-800 hover:bg-bg-700 border border-line text-xs text-gray-300 transition">添加单张</button>
              </div>
            </div>

            ${shots.length ? `
              <div class="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-3">
                ${shots.map(shot => renderShotCard(shot, showcase)).join('')}
              </div>
            ` : `
              <div class="rounded-lg border border-dashed border-line/70 bg-bg-900/50 py-16 text-center">
                <div class="text-3xl mb-2">📦</div>
                <div class="text-sm font-semibold text-gray-200">还没有商品图方案</div>
                <div class="text-xs text-gray-500 mt-1">先保存商品资料，再生成六图方案。</div>
              </div>
            `}
          </div>
        </section>

        <aside id="productDeliveryPanel" data-product-column="delivery" class="order-3 xl:order-3 space-y-4 min-w-0 xl:sticky xl:top-20">
          ${(() => buildOrderManagementHtml(project))()}
          ${(() => buildPricingCalculatorHtml(project))()}
          ${(() => buildUsageTrackerHtml(project))()}
          <div class="rounded-xl border border-line bg-bg-900/40 p-4">
            <div class="flex items-center justify-between gap-3">
              <div>
                <h2 class="text-sm font-semibold text-gray-100">检查和交付</h2>
                <p class="text-[11px] text-gray-500 mt-0.5">集中看分数、成图、重跑和客户包状态。</p>
              </div>
              <span class="rounded-full border px-2 py-0.5 text-[10px] ${report.ready ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}">${report.ready ? '可展示' : '待补齐'}</span>
            </div>
            <div class="mt-4 grid grid-cols-2 gap-3">
              <div class="rounded-lg border border-line bg-bg-900/50 p-3">
                <div class="text-[11px] text-gray-500">展示分</div>
                <div class="text-xl font-bold ${report.ready ? 'text-emerald-400' : 'text-accent'}">${report.score}</div>
              </div>
              <div class="rounded-lg border border-line bg-bg-900/50 p-3">
                <div class="text-[11px] text-gray-500">方案数</div>
                <div class="text-xl font-bold text-gray-100">${shots.length}</div>
              </div>
              <div class="rounded-lg border border-line bg-bg-900/50 p-3">
                <div class="text-[11px] text-gray-500">已成图</div>
                <div class="text-xl font-bold text-emerald-400">${completed}</div>
              </div>
              <div class="rounded-lg border border-line bg-bg-900/50 p-3">
                <div class="text-[11px] text-gray-500">知识库</div>
                <div class="text-xl font-bold ${report.knowledgeReady ? 'text-emerald-400' : 'text-amber-400'}">${report.knowledgeReady ? '已命中' : '通用'}</div>
              </div>
            </div>
            ${report.issues.length || report.warnings.length ? `
              <div class="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-[11px] text-amber-300">
                ${[...report.issues, ...report.warnings].slice(0, 2).map(item => escapeHtml(item)).join(' · ')}
              </div>
            ` : ''}
          </div>

          ${buildBestHeroImageHtml(shots, showcase)}

          ${renderProductPromptQualityGate(promptQualityReport)}

          ${renderProductOutputManager(showcase, outputReport)}

          ${renderClientDeliveryPack(project, showcase, clientPack)}
        </aside>
      </div>

      ${renderProductAcceptancePanel(acceptanceReport)}
      ${renderProductReferenceLibrary(showcase)}
    </div>
  `;
}
