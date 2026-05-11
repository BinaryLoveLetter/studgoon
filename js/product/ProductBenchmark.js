export const PRODUCT_IMAGE_BENCHMARK_VERSION = 'imge-2-product-benchmark-20260511-live10';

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
    notes: ['Flat-vector service scene returned a clean four-tile product-service visual with no readable text.'],
  },
];

const PRODUCT_BENCHMARK_CATEGORY_LABELS = {
  skincare: '护肤美妆',
  fragrance: '香水香氛',
  packaged_food: '食品饮品',
  jewelry: '首饰珠宝',
  electronics: '数码电商',
  home_living: '家居生活',
  apparel: '服饰配件',
  general: '服务说明',
};

const PRODUCT_BENCHMARK_TEMPLATE_LABELS = {
  amazon_compliance_main: '白底主图',
  hard_shadow_social_poster: '硬光海报',
  luxury_reflection: '高级广告',
  food_texture_closeup: '质感近景',
  jewelry_macro_detail: '珠宝微距',
  xiaohongshu_lifestyle: '生活方式图',
  marketplace_bundle: '套装组合图',
  instruction_line_detail: '说明线稿',
  benefit_scene_detail: '服务说明图',
};

function toBenchmarkAssetPath(reportDir = '', outputFile = '') {
  return [reportDir, outputFile].filter(Boolean).join('/').replace(/\\/g, '/');
}

function requiresManualReview(item = {}, templateBenchmark = {}) {
  const notes = Array.isArray(item.notes) ? item.notes : [];
  return templateBenchmark.status === 'review_required'
    || notes.some(note => /manual|review|check|复核|检查/i.test(note));
}

export function getProductImageBenchmarkSummary() {
  const total = PRODUCT_IMAGE_BENCHMARK_CASES.length;
  const success = PRODUCT_IMAGE_BENCHMARK_CASES.filter(item => item.status === 'SUCCESS').length;
  const promptReady = PRODUCT_IMAGE_BENCHMARK_CASES.filter(item => item.promptQualityScore >= 90).length;
  return {
    version: PRODUCT_IMAGE_BENCHMARK_VERSION,
    model: 'imge-2',
    generatedAt: '2026-05-11T13:42:41.050Z',
    reportDir: 'local-artifacts/product-benchmark-imge-2-next/20260511-live10',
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
      const assetPath = toBenchmarkAssetPath(summary.reportDir, item.outputFile);
      const reviewRequired = requiresManualReview(item, templateBenchmark);
      return {
        id: item.id,
        index: index + 1,
        title: PRODUCT_BENCHMARK_TEMPLATE_LABELS[item.templateId] || item.templateId,
        categoryLabel: PRODUCT_BENCHMARK_CATEGORY_LABELS[item.categoryTemplateId] || item.categoryTemplateId,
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
        reviewLabel: reviewRequired ? '交付前复核' : '展示候选',
        reviewRequired,
        readyForShowcase: !reviewRequired,
        notes: Array.from(new Set([...(item.notes || []), ...(templateBenchmark.notes || [])])),
      };
    });
}

export function getProductPromptTemplateBenchmark(templateId = '') {
  const cases = PRODUCT_IMAGE_BENCHMARK_CASES.filter(item => item.templateId === templateId);
  if (!cases.length) {
    return {
      version: PRODUCT_IMAGE_BENCHMARK_VERSION,
      templateId,
      status: 'untested',
      label: 'Not benchmarked',
      total: 0,
      success: 0,
      successRate: 0,
      cases: [],
      notes: ['No live imge-2 benchmark case yet.'],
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
