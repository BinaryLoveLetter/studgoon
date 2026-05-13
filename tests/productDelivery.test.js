import { describe, expect, it } from 'vitest';
import {
  buildProductDeliveryBrief,
  buildProductClientDeliveryPackage,
  buildProductClientQuoteSheet,
  buildProductDeliveryManifest,
  buildProductFinalDeliveryChecklist,
  buildProductOrderSimulation,
  buildProductPortfolioSelection,
  buildProductServiceOffer,
  buildProductStorefrontPage,
  buildProductClientConversationPack,
  renderProductClientConversationMarkdown,
  renderProductClientDeliveryMarkdown,
  renderProductFinalDeliveryChecklistMarkdown,
  renderProductOrderSimulationMarkdown,
  renderProductStorefrontHtml,
  renderProductStorefrontMarkdown,
  scanProductDeliveryPayloadForSecrets,
  DELIVERY_TEMPLATES,
  selectDeliveryTemplate,
  getDeliveryTemplate,
  generateClientConfirmationLink,
} from '../js/product/ProductDelivery.js';
import {
  applyProductSamplePack,
  ensureProductShowcase,
} from '../js/product/ProductImageWorkflow.js';
import { DEFAULT_PRODUCT_IMAGE_MODEL } from '../js/product/ProductPromptTemplates.js';

function makeProject() {
  return {
    id: 'proj-product-delivery',
    name: 'Product delivery demo',
  };
}

describe('ProductDelivery', () => {
  it('builds a safe delivery manifest with portfolio and rerun metadata', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    showcase.shots.forEach((shot, index) => {
      shot.status = index < 5 ? 'completed' : 'draft';
      shot.imageUrl = index < 5 ? `image-${index}.png` : '';
    });

    const manifest = buildProductDeliveryManifest(project);

    expect(manifest.version).toBe(1);
    expect(manifest.samplePackId).toBe('skincare_client_demo');
    expect(manifest.summary.total).toBe(8);
    expect(manifest.summary.downloadable).toBe(5);
    expect(manifest.summary.outputAuditRate).toBeGreaterThanOrEqual(0);
    expect(manifest.summary.directDeliverable + manifest.summary.reviewRequired + manifest.summary.rerunRequired + manifest.summary.blockedOutputs).toBe(8);
    expect(manifest.summary.deliveryStatus).toBe(manifest.deliveryBrief.status);
    expect(manifest.summary.deliveryStatusLabel).toBe(manifest.deliveryBrief.statusLabel);
    expect(manifest.summary.finalChecklistStatus).toBe('blocked');
    expect(manifest.finalChecklist.safeToDeliver).toBe(false);
    expect(manifest.finalChecklist.checks).toHaveLength(11);
    expect(manifest.finalChecklist.blockingChecks.length).toBeGreaterThan(0);
    expect(manifest.summary.selectedPortfolioShots).toBeGreaterThan(0);
    expect(manifest.deliveryBrief.clientSummary.length).toBeGreaterThanOrEqual(4);
    expect(manifest.deliveryBrief.qualitySummary.decisionCounts.blocked).toBeGreaterThan(0);
    expect(manifest.deliveryBrief.nextActions.length).toBeGreaterThan(0);
    expect(manifest.portfolio.recommendedPackageId).toBeTruthy();
    expect(manifest.serviceOffer.packages.length).toBeGreaterThanOrEqual(3);
    expect(manifest.quoteSheet.packageOptions.length).toBeGreaterThanOrEqual(3);
    expect(manifest.quoteSheet.proofPoints.join('\n')).toContain('真实');
    expect(manifest.rerunPlan.items.length).toBeGreaterThan(0);
    expect(manifest.shots[0]).toMatchObject({
      model: DEFAULT_PRODUCT_IMAGE_MODEL,
      status: 'completed',
      deliveryDecision: expect.objectContaining({
        level: expect.any(String),
      }),
    });
    expect(JSON.stringify(manifest)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
    expect(manifest.clientPerspective.clientReadyRate).toBeGreaterThanOrEqual(0);
    expect(manifest.clientPerspective.averageClientScore).toBeGreaterThanOrEqual(0);
    expect(manifest.clientPerspective.overallTier).toBeTruthy();
    expect(manifest.clientPerspective.shotPerspectives.length).toBe(manifest.shots.length);
    expect(manifest.summary.clientReadyRate).toBeGreaterThanOrEqual(0);
    expect(manifest.summary.averageClientScore).toBeGreaterThanOrEqual(0);
    expect(manifest.shots[0].clientScore).toEqual(expect.any(Number));
    expect(manifest.shots[0].clientChecks).toEqual(expect.any(Array));
    expect(manifest.finalChecklist.metrics.clientReadyRate).toBeGreaterThanOrEqual(0);
    expect(manifest.finalChecklist.metrics.averageClientScore).toBeGreaterThanOrEqual(0);
    expect(manifest.finalChecklist.metrics.clientPerspectiveTier).toBeTruthy();
    if (manifest.finalChecklist.metrics.clientNeedsWork > 0) {
      expect(manifest.finalChecklist.manualReviewItems.some(i => i.includes('客户视角需优化'))).toBe(true);
    }
  });

  it('selects client portfolio shots and renders a reusable client markdown package', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'fragrance_luxury_demo');
    showcase.imageModel = 'imge-2';
    showcase.shots.forEach((shot, index) => {
      shot.status = 'completed';
      shot.imageUrl = `fragrance-${index}.png`;
    });

    const portfolio = buildProductPortfolioSelection(project);
    const brief = buildProductDeliveryBrief(showcase, portfolio);
    const offer = buildProductServiceOffer(showcase, portfolio);
    const quote = buildProductClientQuoteSheet(showcase, portfolio, brief, offer);
    const storefront = buildProductStorefrontPage(showcase, portfolio, brief, offer, quote);
    const simulation = buildProductOrderSimulation(project, { portfolio, deliveryBrief: brief, serviceOffer: offer, quoteSheet: quote, storefrontPage: storefront });
    const finalChecklist = buildProductFinalDeliveryChecklist(project, { portfolio, deliveryBrief: brief, serviceOffer: offer, quoteSheet: quote, storefrontPage: storefront, orderSimulation: simulation });
    const pack = buildProductClientDeliveryPackage(project);
    const markdown = renderProductClientDeliveryMarkdown(project);
    const storefrontMarkdown = renderProductStorefrontMarkdown(project);
    const simulationMarkdown = renderProductOrderSimulationMarkdown(project);
    const finalChecklistMarkdown = renderProductFinalDeliveryChecklistMarkdown(project);
    const storefrontHtml = renderProductStorefrontHtml(project);
    const conversationPack = buildProductClientConversationPack(project);
    const conversationMarkdown = renderProductClientConversationMarkdown(project);

    expect(portfolio.ready).toBe(true);
    expect(portfolio.selectedShots.length).toBeGreaterThanOrEqual(6);
    expect(portfolio.coverage.purposes.length).toBeGreaterThanOrEqual(4);
    expect(offer.recommendedPackage.id).toBeTruthy();
    expect(quote.quoteHighlights.join('\n')).toContain('推荐套餐');
    expect(quote.deliveryScope.length).toBeGreaterThanOrEqual(3);
    expect(quote.clientInputs.length).toBeGreaterThanOrEqual(4);
    expect(quote.proofPoints.join('\n')).toContain('imge-2');
    expect(storefront.status).toBe('ready');
    expect(storefront.readyToPublish).toBe(true);
    expect(storefront.galleryShots.length).toBeGreaterThanOrEqual(6);
    expect(storefront.proofGallery.length).toBeGreaterThanOrEqual(4);
    expect(storefront.metrics.commercialReadyRate).toBeGreaterThan(0);
    expect(storefront.shareCopy).toContain(offer.headline);
    expect(simulation.status).toBe('ready');
    expect(simulation.safeToProceed).toBe(true);
    expect(simulation.stages).toHaveLength(7);
    expect(simulation.stages.every(stage => stage.status === 'done')).toBe(true);
    expect(simulation.conversation.length).toBe(7);
    expect(simulation.orderBrief.packageName).toBe(offer.recommendedPackage.name);
    expect(finalChecklist.notBlocked).toBe(true);
    expect(finalChecklist.readyToSend).toBe(false);
    expect(finalChecklist.safeToDeliver).toBe(false);
    expect(finalChecklist.status).toBe('review');
    expect(finalChecklist.checks).toHaveLength(11);
    expect(finalChecklist.blockingChecks).toHaveLength(0);
    expect(finalChecklist.checks.every(check => check.status === 'pass')).toBe(true);
    expect(finalChecklist.checks.find(check => check.id === 'client_perspective')).toMatchObject({
      passed: true,
      group: '质检',
    });
    expect(brief.status).toBe('ready');
    expect(brief.qualitySummary.outputAuditRate).toBeGreaterThan(0);
    expect(brief.qualitySummary.clientReadyRate).toBeGreaterThanOrEqual(80);
    expect(brief.qualitySummary.averageClientScore).toBeGreaterThanOrEqual(70);
    expect(brief.clientSummary.join('\n')).toContain('客户视角');
    expect(pack.ready).toBe(true);
    expect(pack.storefrontPage.status).toBe('ready');
    expect(pack.manifest.summary.storefrontReady).toBe(true);
    expect(pack.orderSimulation.status).toBe('ready');
    expect(pack.manifest.summary.orderSimulationReady).toBe(true);
    expect(pack.finalChecklist.notBlocked).toBe(true);
    expect(pack.finalChecklist.readyToSend).toBe(false);
    expect(pack.finalChecklist.safeToDeliver).toBe(false);
    expect(pack.manifest.summary.finalChecklistNotBlocked).toBe(true);
    expect(pack.manifest.summary.finalChecklistReady).toBe(false);
    expect(pack.manifest.summary.finalChecklistStatus).toBe('review');
    expect(pack.deliveryBrief.statusLabel).toBe('可发客户');
    expect(pack.deliveryBrief.clientSummary.join('\n')).toContain('输出质检');
    expect(markdown).toContain('客户交付包');
    expect(markdown).toContain('交付摘要');
    expect(markdown).toContain('报价说明');
    expect(markdown).toContain('交付前最终检查');
    expect(markdown).toContain('客户需要提供');
    expect(markdown).toContain('真实样例背书');
    expect(markdown).toContain('质检摘要');
    expect(markdown).toContain('交付决策');
    expect(markdown).toContain('服务套餐');
    expect(storefrontMarkdown).toContain('商品图接单橱窗页');
    expect(storefrontMarkdown).toContain('发布检查');
    expect(simulationMarkdown).toContain('商品图真实接单流程模拟');
    expect(simulationMarkdown).toContain('模拟沟通话术');
    expect(finalChecklistMarkdown).toContain('商品图交付前最终检查清单');
    expect(finalChecklistMarkdown).toContain('最终状态');
    expect(storefrontHtml).toContain('<!doctype html>');
    expect(storefrontHtml).toContain('<html lang="zh-CN">');
    expect(storefrontHtml).toContain('接单展示');
    expect(storefrontHtml).toContain('精选作品');
    expect(storefrontHtml).toContain('服务套餐');
    expect(storefrontHtml).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
    expect(conversationPack.intakeMessage).toContain('商品图');
    expect(conversationPack.quoteMessage).toContain(conversationPack.recommendedPackage.name);
    expect(conversationPack.missingInfoMessage).toBeTruthy();
    expect(conversationPack.deliveryMessage).toContain('精选作品');
    expect(conversationMarkdown).toContain('商品图客户沟通话术');
    expect(conversationMarkdown).toContain('需求确认');
    expect(conversationMarkdown).toContain('报价说明');
    expect(conversationMarkdown).toContain('补资料提醒');
    expect(conversationMarkdown).toContain('交付说明');
    expect(conversationMarkdown).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
    expect(JSON.stringify(pack)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
    expect(markdown).toContain('客户视角评估');
    expect(finalChecklistMarkdown).toContain('客户视角');
    expect(pack.clientPerspective.overallTier).toBeTruthy();
    expect(pack.clientPerspective.clientReadyRate).toBeGreaterThanOrEqual(80);
    expect(pack.manifest.clientPerspective.clientReadyRate).toBe(pack.clientPerspective.clientReadyRate);
    expect(pack.finalChecklist.checks.find(c => c.id === 'client_perspective')).toBeTruthy();
    expect(pack.finalChecklist.metrics.clientReadyRate).toBeGreaterThanOrEqual(0);
  });

  it('marks the final checklist ready only when no blockers or manual reviews remain', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'fragrance_luxury_demo');
    showcase.shots.forEach((shot, index) => {
      shot.status = 'completed';
      shot.imageUrl = `ready-${index}.png`;
    });

    const outputs = {
      ready: true,
      score: 96,
      issues: [],
      warnings: [],
      metrics: {
        total: showcase.shots.length,
        downloadable: showcase.shots.length,
        completed: showcase.shots.length,
        failed: 0,
        pending: 0,
        averageShotScore: 92,
        styleCoverage: 100,
        qualityCheckRate: 100,
        outputAuditRate: 100,
        directDeliverable: showcase.shots.length,
        reviewRequired: 0,
        rerunRequired: 0,
        blockedOutputs: 0,
        commercialReadyRate: 100,
        averageCommercialScore: 92,
      },
    };
    const portfolio = buildProductPortfolioSelection(showcase);
    const rerunPlan = { items: [], summary: '无需重跑' };
    const deliveryBrief = buildProductDeliveryBrief(showcase, portfolio, outputs, rerunPlan);
    const serviceOffer = buildProductServiceOffer(showcase, portfolio);
    const quoteSheet = buildProductClientQuoteSheet(showcase, portfolio, deliveryBrief, serviceOffer);
    const storefrontPage = {
      ...buildProductStorefrontPage(showcase, portfolio, deliveryBrief, serviceOffer, quoteSheet),
      status: 'ready',
      statusLabel: '可发布',
      readyToPublish: true,
      metrics: {
        checklistPassed: 5,
        checklistTotal: 5,
      },
    };
    const orderSimulation = buildProductOrderSimulation(project, {
      outputs,
      portfolio,
      rerunPlan,
      deliveryBrief,
      serviceOffer,
      quoteSheet,
      storefrontPage,
    });

    const checklist = buildProductFinalDeliveryChecklist(project, {
      outputs,
      portfolio,
      rerunPlan,
      deliveryBrief,
      serviceOffer,
      quoteSheet,
      storefrontPage,
      orderSimulation,
    });

    expect(checklist.status).toBe('ready');
    expect(checklist.notBlocked).toBe(true);
    expect(checklist.readyToSend).toBe(true);
    expect(checklist.safeToDeliver).toBe(true);
    expect(checklist.manualReviewRequired).toBe(false);
  });

  it('blocks delivery when exported product payload contains secret-like text without exposing the value', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'fragrance_luxury_demo');
    showcase.shots.forEach((shot, index) => {
      shot.status = 'completed';
      shot.imageUrl = `secret-scan-${index}.png`;
    });
    const secretLikeText = ['Bear', 'er demo_token_value_for_delivery_scan_1234567890'].join('');
    showcase.shots[0].prompt = `${showcase.shots[0].prompt} ${secretLikeText}`;

    const checklist = buildProductFinalDeliveryChecklist(project);
    const pack = buildProductClientDeliveryPackage(project);
    const exportSafety = checklist.checks.find(check => check.id === 'export_safety');
    const serialized = JSON.stringify(checklist);
    const exported = JSON.stringify(pack);

    expect(exportSafety.passed).toBe(false);
    expect(checklist.status).toBe('blocked');
    expect(checklist.notBlocked).toBe(false);
    expect(checklist.readyToSend).toBe(false);
    expect(checklist.secretScan.safe).toBe(false);
    expect(checklist.secretScan.matches.length).toBeGreaterThan(0);
    expect(serialized).not.toContain(secretLikeText);
    expect(serialized).toContain('[masked:');
    expect(exported).not.toContain(secretLikeText);
    expect(exported).toContain('[redacted:bearer_token]');
  });

  it('scans nested delivery payload fields for secret-like values', () => {
    const value = ['api', 'Key=demo_value_for_scanner_1234567890'].join('');
    const scan = scanProductDeliveryPayloadForSecrets({
      product: {
        sellingPoints: value,
      },
    });

    expect(scan.safe).toBe(false);
    expect(scan.checkedFields).toBe(1);
    expect(scan.matches[0]).toMatchObject({
      path: 'product.sellingPoints',
      patternId: expect.any(String),
    });
    expect(JSON.stringify(scan)).not.toContain(value);
  });
});

describe('DELIVERY_TEMPLATES', () => {
  it('has three templates', () => {
    expect(DELIVERY_TEMPLATES.length).toBe(3);
  });

  it('compact has minimal sections', () => {
    const compact = DELIVERY_TEMPLATES.find(t => t.id === 'compact');
    expect(compact.sections.length).toBe(3);
  });

  it('branded has the most sections', () => {
    const branded = DELIVERY_TEMPLATES.find(t => t.id === 'branded');
    expect(branded.sections.length).toBeGreaterThan(5);
  });

  it('selectDeliveryTemplate sets template id on showcase', () => {
    const showcase = {};
    selectDeliveryTemplate(showcase, 'compact');
    expect(showcase.deliveryTemplateId).toBe('compact');
  });

  it('getDeliveryTemplate returns correct template', () => {
    const template = getDeliveryTemplate({});
    expect(template.id).toBe('full');
  });

  it('getDeliveryTemplate returns fallback for unknown id', () => {
    const showcase = { deliveryTemplateId: 'unknown' };
    const template = getDeliveryTemplate(showcase);
    expect(template).toBeDefined();
    expect(template.id).toBe('full');
  });

  it('getDeliveryTemplate respects showcase.deliveryTemplateId', () => {
    const showcase = { deliveryTemplateId: 'compact' };
    const template = getDeliveryTemplate(showcase);
    expect(template.id).toBe('compact');
  });
});

describe('generateClientConfirmationLink', () => {
  it('returns confirmation data with id', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    const result = generateClientConfirmationLink(project);
    expect(result.id).toBeTruthy();
    expect(result.generatedAt).toBeGreaterThan(0);
  });

  it('includes product name', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    const result = generateClientConfirmationLink(project);
    expect(result.productName).toBeTruthy();
  });

  it('includes status and score', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    const result = generateClientConfirmationLink(project);
    expect(result.status).toBeTruthy();
    expect(typeof result.score).toBe('number');
  });

  it('includes shot counts', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    const result = generateClientConfirmationLink(project);
    expect(result.totalShots).toBeGreaterThan(0);
    expect(typeof result.completedShots).toBe('number');
  });

  it('generates shareable text', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    const result = generateClientConfirmationLink(project);
    expect(result.shareableText).toContain('商品图交付确认');
    expect(result.shareableText).toContain('成图进度');
    expect(result.shareableText).toContain('客户视角可接单率');
  });

  it('shareable text includes delivery status indicator', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    const result = generateClientConfirmationLink(project);
    expect(result.shareableText).toMatch(/✅|⚠️/);
  });
});

describe('checklist weight display', () => {
  it('every check has a weight', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    const checklist = buildProductFinalDeliveryChecklist(project);
    for (const check of checklist.checks) {
      expect(typeof check.weight).toBe('number');
      expect(check.weight).toBeGreaterThan(0);
    }
  });

  it('score uses weighted calculation', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    const checklist = buildProductFinalDeliveryChecklist(project);
    const totalWeight = checklist.checks.reduce((s, c) => s + c.weight, 0);
    const passedWeight = checklist.checks.reduce((s, c) => s + (c.passed ? c.weight : 0), 0);
    const expectedScore = totalWeight ? Math.round((passedWeight / totalWeight) * 100) : 0;
    expect(checklist.score).toBe(expectedScore);
  });

  it('high-weight checks are generation and output_audit', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    const checklist = buildProductFinalDeliveryChecklist(project);
    const gen = checklist.checks.find(c => c.id === 'generation');
    const audit = checklist.checks.find(c => c.id === 'output_audit');
    expect(gen.weight).toBeGreaterThanOrEqual(10);
    expect(audit.weight).toBeGreaterThanOrEqual(10);
  });

  it('markdown includes weight column', () => {
    const project = makeProject();
    const showcase = ensureProductShowcase(project);
    applyProductSamplePack(showcase, 'skincare_client_demo');
    const md = renderProductFinalDeliveryChecklistMarkdown(project);
    expect(md).toContain('权重');
    expect(md).toContain('加权');
    expect(md).toContain('权重分布');
  });
});
