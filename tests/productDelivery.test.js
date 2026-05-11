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
  renderProductClientDeliveryMarkdown,
  renderProductFinalDeliveryChecklistMarkdown,
  renderProductOrderSimulationMarkdown,
  renderProductStorefrontMarkdown,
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
    expect(manifest.finalChecklist.checks).toHaveLength(10);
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
    expect(finalChecklist.safeToDeliver).toBe(true);
    expect(finalChecklist.status).toBe('review');
    expect(finalChecklist.checks).toHaveLength(10);
    expect(finalChecklist.blockingChecks).toHaveLength(0);
    expect(finalChecklist.checks.every(check => check.status === 'pass')).toBe(true);
    expect(brief.status).toBe('ready');
    expect(brief.qualitySummary.outputAuditRate).toBeGreaterThan(0);
    expect(pack.ready).toBe(true);
    expect(pack.storefrontPage.status).toBe('ready');
    expect(pack.manifest.summary.storefrontReady).toBe(true);
    expect(pack.orderSimulation.status).toBe('ready');
    expect(pack.manifest.summary.orderSimulationReady).toBe(true);
    expect(pack.finalChecklist.safeToDeliver).toBe(true);
    expect(pack.manifest.summary.finalChecklistReady).toBe(true);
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
    expect(JSON.stringify(pack)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
  });
});
