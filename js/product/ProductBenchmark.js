export const PRODUCT_IMAGE_BENCHMARK_VERSION = 'imge-2-product-benchmark-20260511-live18';

export const PRODUCT_IMAGE_BENCHMARK_CASES = [
  {
    id: 'skincare_white_main',
    templateId: 'amazon_compliance_main',
    categoryTemplateId: 'skincare',
    visualStylePresetId: 'commercial_photo_clean',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'skincare_white_main.png',
    notes: ['Clean white-background skincare packshot with blank label area.'],
  },
  {
    id: 'skincare_hard_shadow',
    templateId: 'hard_shadow_social_poster',
    categoryTemplateId: 'skincare',
    visualStylePresetId: 'hard_shadow_graphic_photo',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'skincare_hard_shadow.png',
    notes: ['Usable hard-shadow skincare poster with full product visibility.'],
  },
  {
    id: 'fragrance_luxury_poster',
    templateId: 'luxury_reflection',
    categoryTemplateId: 'fragrance',
    visualStylePresetId: 'low_key_studio',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'fragrance_luxury_poster.png',
    notes: ['High-end fragrance still life with blank label plate and strong material rendering.'],
  },
  {
    id: 'food_texture_closeup',
    templateId: 'food_texture_closeup',
    categoryTemplateId: 'packaged_food',
    visualStylePresetId: 'food_appetite_closeup',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'food_texture_closeup.png',
    notes: ['Package label stayed blank in the reviewed sample.', 'Packaged food still needs manual text review before delivery.'],
  },
  {
    id: 'jewelry_macro',
    templateId: 'jewelry_macro_detail',
    categoryTemplateId: 'jewelry',
    visualStylePresetId: 'jewelry_sparkle_macro',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'jewelry_macro.png',
    notes: ['Jewelry macro sample has usable sparkle, metal edge and scale cues.'],
  },
  {
    id: 'electronics_amazon_main',
    templateId: 'amazon_compliance_main',
    categoryTemplateId: 'electronics',
    visualStylePresetId: 'studio_packshot_high_key',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'electronics_amazon_main.png',
    notes: ['Clean marketplace main image with no logo or text pollution.'],
  },
  {
    id: 'home_window_light',
    templateId: 'xiaohongshu_lifestyle',
    categoryTemplateId: 'home_living',
    visualStylePresetId: 'soft_window_light',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'home_window_light.png',
    notes: ['Soft window-light home scene is usable for lifestyle display.'],
  },
  {
    id: 'apparel_bundle',
    templateId: 'marketplace_bundle',
    categoryTemplateId: 'apparel',
    visualStylePresetId: 'studio_packshot_high_key',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'apparel_bundle.png',
    notes: ['Bundle composition is clean and suitable for client portfolio display.'],
  },
  {
    id: 'instruction_line_detail',
    templateId: 'instruction_line_detail',
    categoryTemplateId: 'skincare',
    visualStylePresetId: 'clean_instruction_line_art',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'instruction_line_detail.png',
    notes: ['No label text pollution, but line-art structure should be manually checked.'],
  },
  {
    id: 'flat_vector_service',
    templateId: 'benefit_scene_detail',
    categoryTemplateId: 'general',
    visualStylePresetId: 'flat_vector_illustration',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'flat_vector_service.png',
    notes: ['Flat-vector service scene returned a clean four-tile product-service visual with no readable text.', 'Service explanation images need manual layout review before delivery.'],
  },
  {
    id: 'coffee_tea_summer_refreshing',
    templateId: 'summer_refreshing',
    categoryTemplateId: 'coffee_tea',
    visualStylePresetId: 'commercial_photo_clean',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'coffee_tea_summer_refreshing.png',
    reportDir: 'local-artifacts/product-commercial-quality-v1/live-v2/20260511-145938',
    notes: ['Cold brew bottle scene is crisp, label stays blank, and refreshing props support a social-commerce display.'],
  },
  {
    id: 'coffee_tea_material_macro',
    templateId: 'material_macro',
    categoryTemplateId: 'coffee_tea',
    visualStylePresetId: 'commercial_photo_clean',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'coffee_tea_material_macro.png',
    reportDir: 'local-artifacts/product-commercial-quality-v1/live-v2/20260511-145938',
    notes: ['Tea tin material detail keeps the product recognizable with a clean blank label plate.'],
  },
  {
    id: 'electronics_douyin_hook_cover',
    templateId: 'douyin_hook_cover',
    categoryTemplateId: 'electronics',
    visualStylePresetId: 'commercial_photo_clean',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'electronics_douyin_hook_cover.png',
    reportDir: 'local-artifacts/product-commercial-quality-v1/live-v2/20260511-145938',
    notes: ['Bluetooth speaker cover has strong contrast, clear product scale and no generated text.'],
  },
  {
    id: 'packaged_food_white_main',
    templateId: 'white_main_clean',
    categoryTemplateId: 'packaged_food',
    visualStylePresetId: 'commercial_photo_clean',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'packaged_food_white_main.png',
    reportDir: 'local-artifacts/product-commercial-quality-v1/live-v2/20260511-145938',
    notes: ['Clean blank snack pouch main image with restrained almonds as product context.', 'Packaged food still needs manual text and claim review before delivery.'],
  },
  {
    id: 'home_living_bundle',
    templateId: 'marketplace_bundle',
    categoryTemplateId: 'home_living',
    visualStylePresetId: 'commercial_photo_clean',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'home_living_bundle.png',
    reportDir: 'local-artifacts/product-commercial-quality-v1/live-v2/20260511-145938',
    notes: ['Ceramic dinnerware bundle has clean scale cues and a usable marketplace composition.'],
  },
  {
    id: 'apparel_material_macro',
    templateId: 'material_macro',
    categoryTemplateId: 'apparel',
    visualStylePresetId: 'commercial_photo_clean',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'apparel_material_macro.png',
    reportDir: 'local-artifacts/product-commercial-quality-v1/live-v2/20260511-145938',
    notes: ['Backpack fabric and zipper detail are sharp enough for a material-detail client sample.'],
  },
  {
    id: 'fragrance_new_year_promo',
    templateId: 'new_year_promo',
    categoryTemplateId: 'fragrance',
    visualStylePresetId: 'commercial_photo_clean',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'fragrance_new_year_promo.png',
    reportDir: 'local-artifacts/product-commercial-quality-v1/live-v2/20260511-145938',
    notes: ['Fragrance gift-box scene keeps festive mood restrained and avoids generated Chinese characters.'],
  },
  {
    id: 'skincare_premium_vertical_ad',
    templateId: 'premium_vertical_ad',
    categoryTemplateId: 'skincare',
    visualStylePresetId: 'commercial_photo_clean',
    status: 'SUCCESS',
    review: 'deliverable_candidate',
    promptQualityScore: 100,
    outputFile: 'skincare_premium_vertical_ad.png',
    reportDir: 'local-artifacts/product-commercial-quality-v1/live-v2/20260511-145938',
    notes: ['Brightening cream jar ad has clean hero composition, premium highlights and no text pollution.'],
  },
];

export const PRODUCT_COMMERCIAL_BENCHMARK_TARGETS = [
  {
    id: 'skincare_white_main',
    categoryTemplateId: 'skincare',
    templateId: 'amazon_compliance_main',
    useCase: '平台白底主图',
    phase: 'live_v1',
    reviewPolicy: 'showcase_ready',
  },
  {
    id: 'skincare_hard_shadow',
    categoryTemplateId: 'skincare',
    templateId: 'hard_shadow_social_poster',
    useCase: '社媒硬光海报',
    phase: 'live_v1',
    reviewPolicy: 'showcase_ready',
  },
  {
    id: 'fragrance_luxury_poster',
    categoryTemplateId: 'fragrance',
    templateId: 'luxury_reflection',
    useCase: '香水高级广告',
    phase: 'live_v1',
    reviewPolicy: 'showcase_ready',
  },
  {
    id: 'food_texture_closeup',
    categoryTemplateId: 'packaged_food',
    templateId: 'food_texture_closeup',
    useCase: '食品质感近景',
    phase: 'live_v1',
    reviewPolicy: 'manual_review',
  },
  {
    id: 'jewelry_macro',
    categoryTemplateId: 'jewelry',
    templateId: 'jewelry_macro_detail',
    useCase: '珠宝微距',
    phase: 'live_v1',
    reviewPolicy: 'showcase_ready',
  },
  {
    id: 'electronics_amazon_main',
    categoryTemplateId: 'electronics',
    templateId: 'amazon_compliance_main',
    useCase: '数码平台主图',
    phase: 'live_v1',
    reviewPolicy: 'showcase_ready',
  },
  {
    id: 'home_window_light',
    categoryTemplateId: 'home_living',
    templateId: 'xiaohongshu_lifestyle',
    useCase: '家居生活方式图',
    phase: 'live_v1',
    reviewPolicy: 'showcase_ready',
  },
  {
    id: 'apparel_bundle',
    categoryTemplateId: 'apparel',
    templateId: 'marketplace_bundle',
    useCase: '服饰套装组合图',
    phase: 'live_v1',
    reviewPolicy: 'showcase_ready',
  },
  {
    id: 'instruction_line_detail',
    categoryTemplateId: 'skincare',
    templateId: 'instruction_line_detail',
    useCase: '产品说明线稿',
    phase: 'live_v1',
    reviewPolicy: 'manual_review',
  },
  {
    id: 'flat_vector_service',
    categoryTemplateId: 'general',
    templateId: 'benefit_scene_detail',
    useCase: '服务说明图',
    phase: 'live_v1',
    reviewPolicy: 'manual_review',
  },
  {
    id: 'coffee_tea_summer_refreshing',
    categoryTemplateId: 'coffee_tea',
    templateId: 'summer_refreshing',
    useCase: '饮品清爽海报',
    phase: 'live_v2',
    reviewPolicy: 'showcase_ready',
  },
  {
    id: 'coffee_tea_material_macro',
    categoryTemplateId: 'coffee_tea',
    templateId: 'material_macro',
    useCase: '咖啡茶饮材质细节',
    phase: 'live_v2',
    reviewPolicy: 'showcase_ready',
  },
  {
    id: 'electronics_douyin_hook_cover',
    categoryTemplateId: 'electronics',
    templateId: 'douyin_hook_cover',
    useCase: '数码短视频封面',
    phase: 'live_v2',
    reviewPolicy: 'showcase_ready',
  },
  {
    id: 'packaged_food_white_main',
    categoryTemplateId: 'packaged_food',
    templateId: 'white_main_clean',
    useCase: '食品白底主图',
    phase: 'live_v2',
    reviewPolicy: 'manual_review',
  },
  {
    id: 'home_living_bundle',
    categoryTemplateId: 'home_living',
    templateId: 'marketplace_bundle',
    useCase: '家居套装组合图',
    phase: 'live_v2',
    reviewPolicy: 'showcase_ready',
  },
  {
    id: 'apparel_material_macro',
    categoryTemplateId: 'apparel',
    templateId: 'material_macro',
    useCase: '服饰材质细节',
    phase: 'live_v2',
    reviewPolicy: 'showcase_ready',
  },
  {
    id: 'fragrance_new_year_promo',
    categoryTemplateId: 'fragrance',
    templateId: 'new_year_promo',
    useCase: '节日礼盒氛围图',
    phase: 'live_v2',
    reviewPolicy: 'showcase_ready',
  },
  {
    id: 'skincare_premium_vertical_ad',
    categoryTemplateId: 'skincare',
    templateId: 'premium_vertical_ad',
    useCase: '护肤高级竖版广告',
    phase: 'live_v2',
    reviewPolicy: 'showcase_ready',
  },
];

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

function toBenchmarkAssetPath(reportDir = '', outputFile = '') {
  return [reportDir, outputFile].filter(Boolean).join('/').replace(/\\/g, '/');
}

function requiresManualReview(item = {}, templateBenchmark = {}) {
  const notes = Array.isArray(item.notes) ? item.notes : [];
  return templateBenchmark.status === 'review_required'
    || notes.some(note => /manual|review|check|复核|检查/i.test(note));
}

function getBenchmarkShowcaseStatus(item = {}, templateBenchmark = {}) {
  if (item.status !== 'SUCCESS') {
    return {
      status: 'not_recommended',
      label: '不建议交付',
      readyForShowcase: false,
      reviewRequired: false,
    };
  }
  if (requiresManualReview(item, templateBenchmark)) {
    return {
      status: 'review_required',
      label: '需复核',
      readyForShowcase: false,
      reviewRequired: true,
    };
  }
  return {
    status: 'showcase_ready',
    label: '可展示',
    readyForShowcase: true,
    reviewRequired: false,
  };
}

function getBenchmarkTargetLabel(target = {}) {
  const category = PRODUCT_BENCHMARK_CATEGORY_LABELS[target.categoryTemplateId] || target.categoryTemplateId;
  const template = PRODUCT_BENCHMARK_TEMPLATE_LABELS[target.templateId] || target.templateId;
  return `${category} / ${template}`;
}

export function getProductCommercialBenchmarkPlan() {
  const liveCasesById = new Map(PRODUCT_IMAGE_BENCHMARK_CASES.map(item => [item.id, item]));
  const targets = PRODUCT_COMMERCIAL_BENCHMARK_TARGETS.map(target => {
    const liveCase = liveCasesById.get(target.id);
    const templateBenchmark = getProductPromptTemplateBenchmark(target.templateId);
    const liveReady = !!liveCase && liveCase.status === 'SUCCESS';
    const manualReview = target.reviewPolicy === 'manual_review'
      || (!!liveCase && requiresManualReview(liveCase, templateBenchmark));
    const status = liveReady
      ? manualReview ? 'review_required' : 'showcase_ready'
      : 'needs_live_benchmark';
    return {
      ...target,
      label: getBenchmarkTargetLabel(target),
      status,
      liveReady,
      manualReview,
      promptQualityScore: liveCase?.promptQualityScore || 0,
      outputFile: liveCase?.outputFile || '',
      benchmarkStatus: liveReady ? templateBenchmark.status : 'planned',
      benchmarkLabel: liveReady ? templateBenchmark.label : 'Needs live benchmark',
      notes: liveReady
        ? Array.from(new Set([...(liveCase.notes || []), ...(templateBenchmark.notes || [])]))
        : ['Waiting for a valid RunningHub key to run this imge-2 benchmark case.'],
    };
  });
  const liveTargets = targets.filter(item => item.liveReady).length;
  const showcaseReady = targets.filter(item => item.status === 'showcase_ready').length;
  const reviewRequired = targets.filter(item => item.status === 'review_required').length;
  const needsLive = targets.filter(item => item.status === 'needs_live_benchmark').length;
  return {
    version: PRODUCT_IMAGE_BENCHMARK_VERSION,
    total: targets.length,
    liveTargets,
    showcaseReady,
    reviewRequired,
    needsLive,
    coverageRate: targets.length ? Math.round((liveTargets / targets.length) * 100) : 0,
    targets,
    nextLiveCaseIds: targets.filter(item => item.status === 'needs_live_benchmark').map(item => item.id),
  };
}

export function getProductImageBenchmarkSummary() {
  const total = PRODUCT_IMAGE_BENCHMARK_CASES.length;
  const success = PRODUCT_IMAGE_BENCHMARK_CASES.filter(item => item.status === 'SUCCESS').length;
  const promptReady = PRODUCT_IMAGE_BENCHMARK_CASES.filter(item => item.promptQualityScore >= 90).length;
  const reportDirs = Array.from(new Set([
    'local-artifacts/product-benchmark-imge-2-next/20260511-live10',
    ...PRODUCT_IMAGE_BENCHMARK_CASES.map(item => item.reportDir).filter(Boolean),
  ]));
  return {
    version: PRODUCT_IMAGE_BENCHMARK_VERSION,
    model: 'imge-2',
    generatedAt: '2026-05-11T15:16:54.315Z',
    reportDir: reportDirs[0],
    reportDirs,
    total,
    success,
    promptReady,
    successRate: total ? Math.round((success / total) * 100) : 0,
    promptReadyRate: total ? Math.round((promptReady / total) * 100) : 0,
  };
}

export function getProductBenchmarkGalleryItems() {
  const summary = getProductImageBenchmarkSummary();
  return PRODUCT_IMAGE_BENCHMARK_CASES
    .filter(item => item.status === 'SUCCESS' && item.outputFile)
    .map((item, index) => {
      const templateBenchmark = getProductPromptTemplateBenchmark(item.templateId);
      const assetPath = toBenchmarkAssetPath(item.reportDir || summary.reportDir, item.outputFile);
      const showcaseStatus = getBenchmarkShowcaseStatus(item, templateBenchmark);
      return {
        id: item.id,
        index: index + 1,
        title: PRODUCT_BENCHMARK_TEMPLATE_LABELS[item.templateId] || item.templateId,
        categoryLabel: PRODUCT_BENCHMARK_CATEGORY_LABELS[item.categoryTemplateId] || item.categoryTemplateId,
        useCase: PRODUCT_COMMERCIAL_BENCHMARK_TARGETS.find(target => target.id === item.id)?.useCase || PRODUCT_BENCHMARK_TEMPLATE_LABELS[item.templateId] || item.templateId,
        templateId: item.templateId,
        categoryTemplateId: item.categoryTemplateId,
        visualStylePresetId: item.visualStylePresetId,
        model: summary.model,
        imageFile: item.outputFile,
        assetPath,
        imageUrl: assetPath ? `/${assetPath}` : '',
        promptQualityScore: item.promptQualityScore,
        benchmarkStatus: templateBenchmark.status,
        benchmarkLabel: templateBenchmark.label,
        showcaseStatus: showcaseStatus.status,
        showcaseLabel: showcaseStatus.label,
        reviewLabel: showcaseStatus.reviewRequired ? '交付前复核' : '展示候选',
        reviewRequired: showcaseStatus.reviewRequired,
        readyForShowcase: showcaseStatus.readyForShowcase,
        platformLabel: PRODUCT_COMMERCIAL_BENCHMARK_TARGETS.find(target => target.id === item.id)?.phase || '',
        notes: Array.from(new Set([...(item.notes || []), ...(templateBenchmark.notes || [])])),
      };
    });
}

export function getProductBenchmarkGalleryFilters() {
  const items = getProductBenchmarkGalleryItems();
  const buildOptions = (key, labelKey = key) => Array.from(new Map(
    items.map(item => [item[key], item[labelKey] || item[key]]).filter(([value]) => value)
  ).entries()).map(([id, label]) => ({ id, label }));
  const counts = items.reduce((result, item) => {
    result.byStatus[item.showcaseStatus] = (result.byStatus[item.showcaseStatus] || 0) + 1;
    result.byCategory[item.categoryTemplateId] = (result.byCategory[item.categoryTemplateId] || 0) + 1;
    result.byTemplate[item.templateId] = (result.byTemplate[item.templateId] || 0) + 1;
    return result;
  }, { byStatus: {}, byCategory: {}, byTemplate: {} });
  return {
    total: items.length,
    statusOptions: [
      { id: 'showcase_ready', label: '可展示' },
      { id: 'review_required', label: '需复核' },
      { id: 'not_recommended', label: '不建议交付' },
    ].filter(option => counts.byStatus[option.id]),
    categoryOptions: buildOptions('categoryTemplateId', 'categoryLabel'),
    templateOptions: buildOptions('templateId', 'title'),
    counts,
  };
}

export function getProductPromptTemplateBenchmark(templateId = '') {
  const cases = PRODUCT_IMAGE_BENCHMARK_CASES.filter(item => item.templateId === templateId);
  const plannedCases = PRODUCT_COMMERCIAL_BENCHMARK_TARGETS.filter(item => item.templateId === templateId);
  if (!cases.length) {
    return {
      version: PRODUCT_IMAGE_BENCHMARK_VERSION,
      templateId,
      status: 'untested',
      label: 'Not benchmarked',
      total: 0,
      plannedTotal: plannedCases.length,
      success: 0,
      successRate: 0,
      cases: [],
      notes: plannedCases.length
        ? [`Planned for ${plannedCases.length} commercial benchmark case(s), waiting for live imge-2 output.`]
        : ['No live imge-2 benchmark case yet.'],
    };
  }
  const success = cases.filter(item => item.status === 'SUCCESS').length;
  const notes = Array.from(new Set(cases.flatMap(item => item.notes || [])));
  const hasTimeout = cases.some(item => item.status === 'TIMEOUT');
  const hasReviewNote = notes.some(note => /manual|review|check|timeout|rerun/i.test(note));
  const status = success === cases.length && !hasReviewNote
    ? 'stable'
    : success > 0
      ? 'review_required'
      : 'rerun_required';
  return {
    version: PRODUCT_IMAGE_BENCHMARK_VERSION,
    templateId,
    status,
    label: status === 'stable' ? 'imge-2 tested' : status === 'review_required' ? 'Review before delivery' : 'Rerun required',
    total: cases.length,
    plannedTotal: plannedCases.length,
    success,
    timeout: hasTimeout,
    successRate: cases.length ? Math.round((success / cases.length) * 100) : 0,
    cases,
    notes,
  };
}

export function getProductShotBenchmarkProfile(shot = {}) {
  const benchmark = getProductPromptTemplateBenchmark(shot.promptTemplateId || '');
  const visualStyleId = String(shot.visualStylePresetId || '').trim();
  const isLineArt = ['manga_line_art', 'product_concept_line_drawing', 'clean_instruction_line_art'].includes(visualStyleId);
  const warnings = [];
  if (benchmark.status === 'review_required') {
    warnings.push('Live imge-2 benchmark recommends manual review before delivery.');
  }
  if (benchmark.status === 'rerun_required') {
    warnings.push('Live imge-2 benchmark requires rerun before using this template as a delivery proof.');
  }
  if (isLineArt) {
    warnings.push('Line-art and service explanation images need manual structure review after generation.');
  }
  return {
    ...benchmark,
    visualStyleRisk: isLineArt ? 'line_art_review' : 'standard',
    warnings,
    readyForBatch: benchmark.status === 'stable' || (benchmark.status === 'review_required' && !isLineArt),
  };
}
