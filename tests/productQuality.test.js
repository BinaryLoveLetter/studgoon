import { describe, expect, it } from 'vitest';
import {
  buildProductBatchActionSummary,
  buildProductBatchSafetyPlan,
  buildProductClientPerspectiveReport,
  buildProductOptimizationSuggestions,
  buildProductDisplayDecisionBoard,
  buildProductImagePortfolioLibrary,
  buildProductRerunPlan,
  evaluateProductOutputs,
  evaluateProductShotQuality,
  estimateProductBatchCost,
  getProductOutputFileName,
} from '../js/product/ProductQuality.js';
import {
  applyProductSamplePack,
  createProductShot,
  ensureProductShowcase,
} from '../js/product/ProductImageWorkflow.js';

function makeProject() {
  return {
    id: 'proj-product-quality',
    name: 'Product quality demo',
  };
}

describe('ProductQuality', () => {
  it('scores product outputs and keeps rerun planning independent from workflow orchestration', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'jewelry_premium_demo');
    showcase.shots.forEach((shot, index) => {
      shot.status = index === 0 ? 'failed' : 'completed';
      shot.imageUrl = index === 1 ? 'https://placehold.co/1024x1024' : `jewelry-${index}.png`;
    });
    showcase.shots[2].prompt = 'short';
    showcase.shots[2].neg = '';

    const outputReport = evaluateProductOutputs(project);
    const rerunPlan = buildProductRerunPlan(project);

    expect(outputReport.metrics.failed).toBe(1);
    expect(outputReport.metrics.mockImages).toBe(1);
    expect(outputReport.audit.decisionCounts.blocked).toBeGreaterThan(0);
    expect(outputReport.audit.decisionCounts.rerun).toBeGreaterThan(0);
    expect(outputReport.audit.priorityItems.length).toBeGreaterThan(0);
    expect(outputReport.audit.topRisks.length).toBeGreaterThan(0);
    expect(outputReport.issues.join(' ')).toContain('疑似占位图');
    expect(rerunPlan.ready).toBe(false);
    expect(rerunPlan.items.map(item => item.index)).toEqual(expect.arrayContaining([1, 2, 3]));
    expect(rerunPlan.items.some(item => item.promptPatch.includes('full product visible'))).toBe(true);
  });

  it('uses archived image URLs for the portfolio library while keeping the original URL', () => {
    const showcase = {
      productName: '归档商品',
      imageModel: 'imge-2',
      shots: [
        {
          id: 's-archived',
          typeId: 'main_product',
          styleId: 'clean_commercial',
          title: '归档主图',
          prompt: 'cinematic lighting, professional composition, ecommerce main product image',
          status: 'completed',
          imageUrl: 'https://cdn.example.test/original.png',
          archivedImageUrl: 'http://127.0.0.1:8787/api/storage/local/obj_1.png',
          imageArchiveStatus: 'archived',
          size: '1024x1024',
        },
      ],
    };

    const library = buildProductImagePortfolioLibrary(showcase);

    expect(library.items[0]).toMatchObject({
      imageUrl: 'http://127.0.0.1:8787/api/storage/local/obj_1.png',
      originalImageUrl: 'https://cdn.example.test/original.png',
      archiveStatus: 'archived',
    });
  });

  it('classifies output delivery decisions for direct delivery, review and rerun', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'electronics_marketplace_demo');
    const [stable, lineArt, placeholder] = showcase.shots;

    stable.promptTemplateId = 'amazon_compliance_main';
    stable.visualStylePresetId = 'studio_packshot_high_key';
    stable.status = 'completed';
    stable.imageUrl = 'stable.png';

    lineArt.promptTemplateId = 'instruction_line_detail';
    lineArt.visualStylePresetId = 'clean_instruction_line_art';
    lineArt.status = 'completed';
    lineArt.imageUrl = 'line-art.png';

    placeholder.status = 'completed';
    placeholder.imageUrl = 'https://placehold.co/1024x1024';

    const stableQuality = evaluateProductShotQuality(stable, showcase);
    const lineArtQuality = evaluateProductShotQuality(lineArt, showcase);
    const placeholderQuality = evaluateProductShotQuality(placeholder, showcase);
    const outputReport = evaluateProductOutputs(showcase);

    expect(stableQuality.deliveryDecision.level).toBe('deliverable');
    expect(stableQuality.directDeliverable).toBe(true);
    expect(stableQuality.commercialDecision.status).toBe('showcase_ready');
    expect(stableQuality.commercialDecision.readyForShowcase).toBe(true);
    expect(lineArtQuality.deliveryDecision.level).toBe('review');
    expect(lineArtQuality.commercialDecision.status).toBe('review_required');
    expect(lineArtQuality.deliveryDecision.reviewNotes.join(' ')).toContain('线稿');
    expect(placeholderQuality.deliveryDecision.level).toBe('rerun');
    expect(placeholderQuality.commercialDecision.status).toBe('not_recommended');
    expect(outputReport.metrics.directDeliverable).toBeGreaterThan(0);
    expect(outputReport.metrics.reviewRequired).toBeGreaterThan(0);
    expect(outputReport.metrics.rerunRequired).toBeGreaterThan(0);
    expect(outputReport.metrics.outputAuditRate).toBeGreaterThan(0);
    expect(outputReport.audit.commercialCounts.showcase_ready).toBeGreaterThan(0);
    expect(outputReport.audit.commercialCounts.review_required).toBeGreaterThan(0);
    expect(outputReport.audit.commercialCounts.not_recommended).toBeGreaterThan(0);
    expect(outputReport.metrics.averageCommercialScore).toBeGreaterThan(0);
    expect(outputReport.metrics.commercialReadyRate).toBeGreaterThan(0);
  });

  it('summarizes batch generation groups for missing, risk and ready shots', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    showcase.imageModel = 'imge-2';
    showcase.shots.forEach((shot, index) => {
      shot.status = index < 3 ? 'completed' : 'draft';
      shot.imageUrl = index < 3 ? `image-${index}.png` : '';
    });
    showcase.shots[1].imageUrl = 'https://placehold.co/1024x1024';

    const summary = buildProductBatchActionSummary(project);

    expect(summary.modelMode.id).toBe('low_cost');
    expect(summary.groups.missingIds.length).toBeGreaterThan(0);
    expect(summary.groups.rerunIds.length).toBeGreaterThan(0);
    expect(summary.metrics.missing).toBe(summary.groups.missingIds.length);
    expect(summary.rerunBrief).toContain('prompt patch');
    expect(summary.safety.safeToQueue).toBe(true);
    expect(summary.safety.status).toBe('review');
    expect(summary.safety.warnings.map(item => item.id)).toContain('benchmark_review');
    expect(summary.safety.targetCount).toBe(summary.groups.missingIds.length);
    expect(summary.safety.checks.some(check => check.id === 'target_count')).toBe(true);

    const estimate = estimateProductBatchCost(project, { summary });
    expect(estimate.modelMode.id).toBe('low_cost');
    expect(estimate.estimatedJobs).toBe(summary.groups.missingIds.length);
    expect(estimate.recommendedBatchSize).toBeGreaterThan(0);
    expect(estimate.retryPlan.targetShotIds).toEqual(expect.arrayContaining(summary.groups.rerunIds));
  });

  it('builds a simple display decision board and categorized image portfolio library', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'electronics_marketplace_demo');
    showcase.imageModel = 'imge-2';
    showcase.shots.forEach((shot, index) => {
      shot.status = 'completed';
      shot.imageUrl = `portfolio-${index}.png`;
      shot.prompt = `${shot.prompt} full product visible, product remains the hero, no readable text, commercial use, professional studio lighting`;
      shot.neg = 'low quality, blurry, watermark, fake logo';
    });
    showcase.shots[0].visualStylePresetId = 'studio_packshot_high_key';
    showcase.shots[1].visualStylePresetId = 'cinematic_shadow';
    showcase.shots[2].visualStylePresetId = 'flat_vector_illustration';
    showcase.shots[3].visualStylePresetId = 'clean_instruction_line_art';
    showcase.shots[4].imageUrl = 'https://placehold.co/1024x1024';

    const board = buildProductDisplayDecisionBoard(project);
    const library = buildProductImagePortfolioLibrary(project);

    expect(board.total).toBe(showcase.shots.length);
    expect(board.buckets.showcase.count + board.buckets.download.count).toBeGreaterThan(0);
    expect(board.buckets.rerun.count + board.buckets.hide.count).toBeGreaterThan(0);
    expect(board.summary).toContain('推荐展示');
    expect(library.total).toBeGreaterThan(0);
    expect(library.allCategories.map(item => item.id)).toEqual(expect.arrayContaining(['marketplace', 'poster', 'illustration', 'line_art']));
    expect(library.items[0]).toMatchObject({
      shotId: expect.any(String),
      fileName: expect.stringContaining('.png'),
      prompt: expect.any(String),
      model: 'imge-2',
    });
    expect(library.items.some(item => item.categoryId === 'illustration' || item.categoryId === 'line_art')).toBe(true);
    expect(library.filters.total).toBe(library.total);
    expect(library.filters.decisionOptions.map(item => item.id)).toEqual(expect.arrayContaining(['all', 'showcase_ready', 'deliverable', 'review_required', 'rerun']));
    expect(library.filters.categoryOptions.map(item => item.id)).toEqual(expect.arrayContaining(['all']));
    expect(library.filters.modelOptions).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'imge-2', count: library.total }),
    ]));
    expect(library.items.every(item => Array.isArray(item.decisionTags))).toBe(true);
  });

  it('blocks oversized product batches before they enter the task queue', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    showcase.imageModel = 'imge-2';
    showcase.shots = Array.from({ length: 14 }, (_, index) => createProductShot(showcase, 'hero_white', {
      id: `shot-${index + 1}`,
      title: `批量图 ${index + 1}`,
      status: 'draft',
      imageUrl: '',
    }));

    const safety = buildProductBatchSafetyPlan(project, {
      targetShotIds: showcase.shots.map(shot => shot.id),
      maxBatchSize: 6,
      maxQueueSize: 20,
      queueStatus: { pending: 2, running: 1 },
    });

    expect(safety.safeToQueue).toBe(false);
    expect(safety.status).toBe('blocked');
    expect(safety.targetCount).toBe(14);
    expect(safety.projectedQueueCount).toBe(17);
    expect(safety.blockedBy.map(item => item.id)).toContain('target_count');
    expect(safety.recommendedAction).toContain('超过上限');
  });

  it('warns but allows benchmark-review templates in a safe small batch', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    showcase.imageModel = 'imge-2';
    showcase.shots = [
      createProductShot(showcase, 'detail_macro', {
        id: 'review-shot',
        promptTemplateId: 'food_texture_closeup',
        status: 'draft',
        imageUrl: '',
      }),
    ];

    const safety = buildProductBatchSafetyPlan(project, {
      targetShotIds: ['review-shot'],
      maxBatchSize: 6,
      queueStatus: { pending: 0, running: 0 },
    });

    expect(safety.safeToQueue).toBe(true);
    expect(safety.status).toBe('review');
    expect(safety.reviewRiskShots).toHaveLength(1);
    expect(safety.warnings.map(item => item.id)).toContain('benchmark_review');
  });

  it('builds shot quality reports and safe filenames without delivery dependencies', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    showcase.productName = '香水/礼盒:测试*款';
    const shot = createProductShot(showcase, 'premium_poster', {
      title: '高级海报<>',
      size: '1024x1536',
      imageUrl: 'data:image/png;base64,abc',
      status: 'completed',
    });

    const quality = evaluateProductShotQuality(shot, showcase);

    expect(quality.downloadable).toBe(true);
    expect(quality.score).toBeGreaterThan(60);
    expect(getProductOutputFileName(showcase, shot, 2)).toBe('香水-礼盒-测试-款_高级海报--_1024x1536_03.png');
  });

  it('evaluates client perspective checks for visual appeal, brief fidelity and platform fit', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    showcase.productName = '草本精华面膜';
    showcase.brief = '高端护肤面膜，主打天然草本、清爽保湿、适合小红书种草推广';
    const shot = createProductShot(showcase, 'hero_white', {
      prompt: 'ecommerce product photography of 草本精华面膜, clean white background, professional studio lighting, composition centered, premium luxury skincare aesthetic, gold accents, softbox lighting, commercial use',
      neg: 'low quality, blurry, watermark, fake logo',
      status: 'completed',
      imageUrl: 'mask-hero.png',
      visualStylePresetId: 'studio_packshot_high_key',
      promptTemplateId: 'beauty_hero_white_bg',
      platformId: 'xiaohongshu',
    });

    const quality = evaluateProductShotQuality(shot, showcase);

    expect(quality.clientChecks).toBeDefined();
    expect(quality.clientChecks).toHaveLength(3);
    expect(quality.clientScore).toBeGreaterThanOrEqual(40);
    expect(quality.clientScore).toBeLessThanOrEqual(100);

    const visualAppeal = quality.clientChecks.find(c => c.id === 'visual_appeal');
    expect(visualAppeal).toBeDefined();
    expect(visualAppeal.passed).toBe(true);

    const briefFidelity = quality.clientChecks.find(c => c.id === 'brief_fidelity');
    expect(briefFidelity).toBeDefined();
    expect(briefFidelity.passed).toBe(true);

    const platformFit = quality.clientChecks.find(c => c.id === 'platform_fit');
    expect(platformFit).toBeDefined();

    const weakShot = createProductShot(showcase, 'detail_macro', {
      prompt: 'a bottle',
      neg: '',
      status: 'completed',
      imageUrl: 'weak.png',
      visualStylePresetId: 'food_texture_closeup',
      platformId: 'jd',
    });
    const weakQuality = evaluateProductShotQuality(weakShot, showcase);

    expect(weakQuality.clientChecks.every(c => !c.passed)).toBe(true);
    expect(weakQuality.clientScore).toBe(40);
  });

  it('generates client perspective report with tier classification and actionable suggestions', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    showcase.productName = '测试香水';
    showcase.brief = '法国进口香水，玫瑰花香，适合送礼';
    showcase.platform = 'xiaohongshu';
    applyProductSamplePack(showcase, 'jewelry_premium_demo');

    showcase.shots.forEach((shot, index) => {
      shot.status = 'completed';
      shot.imageUrl = `perfume-${index}.png`;
      shot.platformId = 'xiaohongshu';
      const nameWords = (showcase.productName || '').split(/[\s,，]+/).filter(Boolean);
      shot.prompt = `ecommerce product photography of ${nameWords.join(' ')}, white background, professional studio lighting, composition, commercial use, social media lifestyle aesthetic`;
      shot.neg = 'low quality, blurry, watermark';
      shot.visualStylePresetId = 'studio_packshot_high_key';
      shot.promptTemplateId = 'beauty_hero_white_bg';
    });

    const perspective = buildProductClientPerspectiveReport(showcase);

    expect(perspective.overallTier).toBeDefined();
    expect(['excellent', 'good', 'needs_work']).toContain(perspective.overallTier);
    expect(perspective.averageClientScore).toBeGreaterThanOrEqual(0);
    expect(perspective.clientReadyRate).toBeGreaterThanOrEqual(0);
    expect(perspective.tierCounts.total).toBe(showcase.shots.length);
    expect(perspective.tierCounts.excellent + perspective.tierCounts.good + perspective.tierCounts.needsWork).toBe(showcase.shots.length);
    expect(perspective.shotPerspectives).toHaveLength(showcase.shots.length);
    expect(perspective.topIssues.length).toBeGreaterThanOrEqual(0);
    expect(perspective.summary).toBeDefined();

    const firstPerspective = perspective.shotPerspectives[0];
    expect(firstPerspective.clientScore).toBeGreaterThanOrEqual(40);
    expect(firstPerspective.passedCount).toBeGreaterThanOrEqual(0);
    expect(firstPerspective.totalCount).toBe(3);
    expect(firstPerspective.suggestions.length).toBeGreaterThanOrEqual(0);
  });

  it('reports empty client perspective when no shots exist', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);

    const perspective = buildProductClientPerspectiveReport(showcase);

    expect(perspective.tierCounts.total).toBe(0);
    expect(perspective.averageClientScore).toBe(0);
    expect(perspective.clientReadyRate).toBe(0);
    expect(perspective.shotPerspectives).toHaveLength(0);
    expect(perspective.summary).toContain('先生成展示方案');
  });

  describe('buildProductOptimizationSuggestions', () => {
    it('returns empty suggestions for excellent showcase', () => {
      const showcase = ensureProductShowcase(makeProject());
      showcase.productName = '高级香水';
      showcase.shots = [
        { id: 's1', typeId: 'hero', title: '主图', prompt: 'cinematic lighting, professional composition, 高级香水, ecommerce, white background', status: 'completed', imageUrl: 'http://x/1.jpg' },
      ];
      const result = buildProductOptimizationSuggestions(showcase);
      expect(result.suggestions).toEqual([]);
      expect(result.autoApplicable).toBe(false);
    });

    it('returns suggestions for weak prompts', () => {
      const showcase = ensureProductShowcase(makeProject());
      showcase.productName = '测试商品';
      showcase.shots = [
        { id: 's1', typeId: 'hero', title: '主图', prompt: 'a product', status: 'completed', imageUrl: 'http://x/1.jpg' },
      ];
      const result = buildProductOptimizationSuggestions(showcase);
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('marks visual_appeal as autoApplicable', () => {
      const showcase = ensureProductShowcase(makeProject());
      showcase.productName = '测试商品';
      showcase.shots = [
        { id: 's1', typeId: 'hero', title: '主图', prompt: '测试商品 product shot', status: 'completed', imageUrl: 'http://x/1.jpg' },
      ];
      const result = buildProductOptimizationSuggestions(showcase);
      const visualSuggestion = result.suggestions.find(s => s.id === 'visual_appeal');
      if (visualSuggestion) {
        expect(visualSuggestion.autoApplicable).toBe(true);
        expect(visualSuggestion.autoAppend).toBeTruthy();
      }
    });

    it('marks brief_fidelity as not autoApplicable', () => {
      const showcase = ensureProductShowcase(makeProject());
      showcase.productName = '测试商品';
      showcase.shots = [
        { id: 's1', typeId: 'hero', title: '主图', prompt: 'cinematic lighting, ecommerce', status: 'completed', imageUrl: 'http://x/1.jpg' },
      ];
      const result = buildProductOptimizationSuggestions(showcase);
      const fidelitySuggestion = result.suggestions.find(s => s.id === 'brief_fidelity');
      if (fidelitySuggestion) {
        expect(fidelitySuggestion.autoApplicable).toBe(false);
      }
    });

    it('includes summary text', () => {
      const showcase = ensureProductShowcase(makeProject());
      const result = buildProductOptimizationSuggestions(showcase);
      expect(result.summary).toBeTruthy();
    });

    it('sorts high priority first', () => {
      const showcase = ensureProductShowcase(makeProject());
      showcase.productName = '测试商品';
      showcase.shots = [
        { id: 's1', typeId: 'hero', title: '主图', prompt: 'a product', status: 'completed', imageUrl: 'http://x/1.jpg' },
      ];
      const result = buildProductOptimizationSuggestions(showcase);
      if (result.suggestions.length > 1) {
        const highIdx = result.suggestions.findIndex(s => s.priority === 'high');
        const medIdx = result.suggestions.findIndex(s => s.priority === 'medium');
        if (highIdx >= 0 && medIdx >= 0) expect(highIdx).toBeLessThan(medIdx);
      }
    });
  });
});
