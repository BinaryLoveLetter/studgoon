import { expect, test } from '@playwright/test';

function readProductContract(page) {
  return page.evaluate(async () => {
    async function readTaskQueue() {
      const readLegacy = () => JSON.parse(localStorage.getItem('studgoon_task_queue') || '[]');
      if (!window.indexedDB) return readLegacy();

      return new Promise(resolve => {
        const request = indexedDB.open('studgoon_db');
        request.onerror = () => resolve(readLegacy());
        request.onsuccess = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains('task_queues')) {
            db.close();
            resolve(readLegacy());
            return;
          }
          const tx = db.transaction('task_queues', 'readonly');
          const store = tx.objectStore('task_queues');
          const getRequest = store.get('default');
          getRequest.onsuccess = () => {
            db.close();
            resolve(getRequest.result?.tasks || readLegacy());
          };
          getRequest.onerror = () => {
            db.close();
            resolve(readLegacy());
          };
        };
      });
    }
    const index = JSON.parse(localStorage.getItem('studgoon_projects_index') || '[]');
    const entry = index.find(item => item.name === 'E2E 商品图展示');
    const project = entry ? JSON.parse(localStorage.getItem(`studgoon_project_${entry.id}`) || 'null') : null;
    const queue = await readTaskQueue();
    const shots = project?.productShowcase?.shots || [];
    const productTasks = queue.filter(task => task.source === 'product-showcase');
    return {
      productName: project?.productShowcase?.productName || '',
      categoryTemplateId: project?.productShowcase?.categoryTemplateId || '',
      platformId: project?.productShowcase?.platformId || '',
      portfolioPresetId: project?.productShowcase?.portfolioPresetId || '',
      serviceTitle: project?.productShowcase?.serviceTitle || '',
      servicePosterTheme: project?.productShowcase?.servicePosterTheme || '',
      imageModel: project?.productShowcase?.imageModel || '',
      imageModelCustom: project?.productShowcase?.imageModelCustom || '',
      promptTemplateId: project?.productShowcase?.promptTemplateId || '',
      visualStylePresetId: project?.productShowcase?.visualStylePresetId || '',
      showcaseExampleId: project?.productShowcase?.showcaseExampleId || '',
      samplePackId: project?.productShowcase?.samplePackId || '',
      servicePosterTemplateId: project?.productShowcase?.servicePosterTemplateId || '',
      shots: shots.length,
      latestShotPromptTemplateId: shots.at(-1)?.promptTemplateId || '',
      visualStyleShots: shots.filter(shot => shot.visualStylePresetId === project?.productShowcase?.visualStylePresetId).length,
      styleCompareShots: shots.filter(shot => shot.samplePackRole === 'style_compare').length,
      templateShots: shots.filter(shot => shot.promptTemplateId).length,
      pendingShots: shots.filter(shot => shot.status === 'pending' || shot.status === 'running').length,
      productTasks: productTasks.length,
      productTaskModels: [...new Set(productTasks.map(task => task.model))],
      productTaskVisualStyles: [...new Set(productTasks.map(task => task.meta?.visualStylePresetId || ''))],
      productPromptScoreMin: Math.min(...productTasks.map(task => task.meta?.promptQualityScore || 0)),
      productPromptScoreReady: Math.min(...productTasks.map(task => task.meta?.promptQualityScore || 0)) >= 80,
      productPromptScoresReady: productTasks.every(task => (task.meta?.promptQualityScore || 0) >= 80),
      hasProductShotIds: productTasks.every(task => !!task.productShotId),
      hasClientPack: !!document.querySelector('#btnProductDownloadClientPack'),
      hasDeliveryZipExport: !!document.querySelector('#btnProductDownloadDeliveryZip'),
      archivedImageBadges: document.querySelectorAll('[data-product-image-archive-status="archived"]').length,
      portfolioArchivedImages: document.querySelectorAll('[data-product-portfolio-library-item] img[src*="/api/storage/local/"]').length,
      hasRealSampleLibrary: !!document.querySelector('.product-use-sample-pack'),
      hasPromptQualityGate: !!document.querySelector('#btnProductOptimizePrompts'),
      hasBatchCommander: !!document.querySelector('[data-product-batch-commander="ready"]'),
      hasBatchTaskBoard: !!document.querySelector('[data-product-batch-task-board="ready"]'),
      batchTaskBoardTotal: Number(document.querySelector('[data-product-batch-task-board]')?.getAttribute('data-product-batch-task-total') || 0),
      batchTaskBoardActive: Number(document.querySelector('[data-product-batch-task-board]')?.getAttribute('data-product-batch-task-active') || 0),
      batchTaskBoardLinked: Number(document.querySelector('[data-product-batch-task-board]')?.getAttribute('data-product-batch-task-linked') || 0),
      batchTaskRows: document.querySelectorAll('[data-product-batch-task-row]').length,
      batchTaskCountPending: Number(document.querySelector('[data-product-batch-task-count="pending"]')?.textContent?.replace(/\D+/g, '') || 0),
      batchTaskCountRunning: Number(document.querySelector('[data-product-batch-task-count="running"]')?.textContent?.replace(/\D+/g, '') || 0),
      batchTaskCountCompleted: Number(document.querySelector('[data-product-batch-task-count="completed"]')?.textContent?.replace(/\D+/g, '') || 0),
      batchTaskCountFailed: Number(document.querySelector('[data-product-batch-task-count="failed"]')?.textContent?.replace(/\D+/g, '') || 0),
      batchSafetyStatus: document.querySelector('[data-product-batch-safety]')?.getAttribute('data-product-batch-safety') || '',
      hasOutputAudit: !!document.querySelector('[data-product-output-audit="ready"]'),
      hasDeliveryBrief: !!document.querySelector('[data-product-delivery-brief]'),
      deliveryBriefStatus: document.querySelector('[data-product-delivery-brief]')?.getAttribute('data-product-delivery-brief') || '',
      hasClientQuoteSheet: !!document.querySelector('[data-product-client-quote-sheet="ready"]'),
      hasProductStorefrontPage: !!document.querySelector('[data-product-storefront-page]'),
      productStorefrontStatus: document.querySelector('[data-product-storefront-page]')?.getAttribute('data-product-storefront-page') || '',
      productStorefrontShots: document.querySelectorAll('[data-product-storefront-shot]').length,
      productStorefrontProofs: document.querySelectorAll('[data-product-storefront-proof]').length,
      hasProductOrderSimulation: !!document.querySelector('[data-product-order-simulation]'),
      productOrderSimulationStatus: document.querySelector('[data-product-order-simulation]')?.getAttribute('data-product-order-simulation') || '',
      productOrderSimulationStages: document.querySelectorAll('[data-product-order-simulation-stage]').length,
      hasProductFinalChecklist: !!document.querySelector('[data-product-final-checklist]'),
      productFinalChecklistStatus: document.querySelector('[data-product-final-checklist]')?.getAttribute('data-product-final-checklist') || '',
      productFinalChecklistChecks: document.querySelectorAll('[data-product-final-check]').length,
      productFinalChecklistFailures: document.querySelectorAll('[data-product-final-check-status="fail"]').length,
      hasClientPerspectiveDelivery: !!document.querySelector('[data-product-client-perspective-delivery]'),
      clientPerspectiveDeliveryRate: parseInt(document.querySelector('[data-product-client-perspective-delivery-rate]')?.getAttribute('data-product-client-perspective-delivery-rate') || '0', 10),
      hasEndToEndAcceptance: !!document.querySelector('[data-product-e2e-acceptance]'),
      endToEndAcceptanceStatus: document.querySelector('[data-product-e2e-acceptance]')?.getAttribute('data-product-e2e-acceptance') || '',
      endToEndAcceptanceStages: document.querySelectorAll('[data-product-e2e-stage]').length,
      hasProductOrderWizard: !!document.querySelector('[data-product-order-wizard="ready"]'),
      hasProductTemplateStarter: !!document.querySelector('[data-product-template-starter="ready"]'),
      hasPromoHero: !!document.querySelector('[data-product-section="promo-hero"]'),
      promoHeroPreviewState: document.querySelector('[data-promo-hero-preview]')?.getAttribute('data-promo-hero-preview') || '',
      hasPromoHeroDownload: !!document.querySelector('#btnPromoHeroDownloadPng'),
      hasPortfolioCaseGallery: !!document.querySelector('[data-product-section="portfolio-case-gallery"]'),
      hasPortfolioCaseExport: !!document.querySelector('#btnPortfolioExportHtml'),
      hasPortfolioSnapshotExport: !!document.querySelector('#btnPortfolioExportSnapshotPack'),
      hasPortfolioSnapshotPng: !!document.querySelector('#btnPortfolioDownloadSnapshotPng'),
      hasStressTestWorkbench: !!document.querySelector('[data-product-section="stress-test-workbench"]'),
      stressTestDryRunButtons: document.querySelectorAll('.stress-test-dryrun-btn').length,
      stressTestLiveButtons: document.querySelectorAll('.stress-test-live-btn').length,
      stressTestResultCards: document.querySelectorAll('[data-product-stress-report]').length,
      hasClientFacingMdExport: !!document.querySelector('#btnProductDownloadClientFacingMd'),
      hasInternalReviewExport: !!document.querySelector('#btnProductDownloadInternalReview'),
      hasOrderManagement: !!document.querySelector('#btnProductOrderSaveInfo'),
      hasPricingCalculator: !!document.querySelector('#btnProductCopyQuote'),
      hasProductTemplateMap: !!document.querySelector('[data-product-template-map="ready"]'),
      hasProductReferenceLibrary: !!document.querySelector('[data-product-reference-library="ready"]'),
      hasProductWebPreview: !!document.querySelector('[data-product-web-preview="ready"]'),
      productWebPreviewState: document.querySelector('[data-product-web-preview]')?.getAttribute('data-product-web-preview-state') || '',
      productWebPreviewHero: document.querySelector('[data-product-web-preview-hero]')?.getAttribute('data-product-web-preview-hero') || '',
      productWebPreviewItems: document.querySelectorAll('[data-product-web-preview-item]').length,
      productWebPreviewImages: document.querySelectorAll('[data-product-web-preview-image="true"]').length,
      hasDownloadStorefrontHtml: !!document.querySelector('.product-download-storefront-html'),
      downloadStorefrontHtmlButtons: document.querySelectorAll('.product-download-storefront-html').length,
      hasSimpleDecisionBoard: !!document.querySelector('[data-product-simple-decision-board="ready"]'),
      productDecisionBuckets: document.querySelectorAll('[data-product-decision-bucket]').length,
      productDecisionItems: document.querySelectorAll('[data-product-decision-item]').length,
      hasPortfolioLibrary: !!document.querySelector('[data-product-portfolio-library="ready"]'),
      portfolioLibraryTotal: Number(document.querySelector('[data-product-portfolio-library]')?.getAttribute('data-product-portfolio-library-total') || 0),
      portfolioLibraryCategories: document.querySelectorAll('[data-product-portfolio-category]').length,
      portfolioLibraryItems: document.querySelectorAll('[data-product-portfolio-library-item]').length,
      hasPortfolioFilterPanel: !!document.querySelector('[data-product-portfolio-filter-panel="ready"]'),
      portfolioFilterButtons: document.querySelectorAll('[data-product-portfolio-filter]').length,
      portfolioFilterVisibleText: document.querySelector('[data-product-portfolio-filter-count]')?.textContent?.trim() || '',
      portfolioFilterVisibleItems: [...document.querySelectorAll('[data-product-portfolio-library-item]')].filter(item => !item.classList.contains('hidden')).length,
      hasBatchCostEstimate: !!document.querySelector('[data-product-batch-cost-estimate="ready"]'),
      batchCostJobs: Number(document.querySelector('[data-product-batch-cost-estimate]')?.getAttribute('data-product-batch-cost-jobs') || 0),
      hasClientConversation: !!document.querySelector('[data-product-client-conversation="ready"]'),
      clientConversationStatus: document.querySelector('[data-product-client-conversation]')?.getAttribute('data-product-client-conversation-status') || '',
      clientConversationCards: document.querySelectorAll('[data-product-client-conversation-card]').length,
      hasCopyClientConversation: !!document.querySelector('#btnProductCopyClientConversation'),
      hasCopyMissingInfo: !!document.querySelector('#btnProductCopyMissingInfo'),
      hasExportPortfolioLibrary: !!document.querySelector('#btnProductExportPortfolioLibrary'),
      flowGuideBeforeWebPreview: !!document.querySelector('[data-product-flow-guide="ready"]') && !!document.querySelector('[data-product-web-preview="ready"]')
        ? document.querySelector('[data-product-flow-guide="ready"]').compareDocumentPosition(document.querySelector('[data-product-web-preview="ready"]')) & Node.DOCUMENT_POSITION_FOLLOWING
        : 0,
      webPreviewBeforeWorkspace: !!document.querySelector('[data-product-web-preview="ready"]') && !!document.querySelector('[data-product-workspace-layout="three-column"]')
        ? document.querySelector('[data-product-web-preview="ready"]').compareDocumentPosition(document.querySelector('[data-product-workspace-layout="three-column"]')) & Node.DOCUMENT_POSITION_FOLLOWING
        : 0,
      templateStarterBeforeGallery: !!document.querySelector('[data-product-template-starter="ready"]') && !!document.querySelector('[data-product-template-gallery="ready"]')
        ? document.querySelector('[data-product-template-starter="ready"]').compareDocumentPosition(document.querySelector('[data-product-template-gallery="ready"]')) & Node.DOCUMENT_POSITION_FOLLOWING
        : 0,
      workspaceBeforeReferenceLibrary: !!document.querySelector('[data-product-workspace-layout="three-column"]') && !!document.querySelector('[data-product-reference-library="ready"]')
        ? document.querySelector('[data-product-workspace-layout="three-column"]').compareDocumentPosition(document.querySelector('[data-product-reference-library="ready"]')) & Node.DOCUMENT_POSITION_FOLLOWING
        : 0,
      hasProductTemplateGallery: !!document.querySelector('[data-product-template-gallery="ready"]'),
      hasProductBenchmarkGallery: !!document.querySelector('[data-product-benchmark-gallery="ready"]'),
      hasShowcaseGalleryV2: !!document.querySelector('[data-product-showcase-gallery-v2="ready"]'),
      hasCommercialBenchmarkPlan: !!document.querySelector('[data-product-commercial-benchmark-plan="ready"]'),
      hasCommercialQuality: !!document.querySelector('[data-product-commercial-quality="ready"]'),
      productBenchmarkGalleryItems: document.querySelectorAll('[data-product-benchmark-gallery-item]').length,
      productBenchmarkGalleryStatuses: [...document.querySelectorAll('[data-product-benchmark-gallery-item]')].map(item => item.getAttribute('data-product-benchmark-gallery-status')),
      showcaseGalleryStatuses: [...document.querySelectorAll('[data-product-benchmark-gallery-item]')].map(item => item.getAttribute('data-product-showcase-status')),
      hasQualityRerunButton: !!document.querySelector('#btnProductQueueQualityReruns'),
      deliveryDecisionBadges: [...document.querySelectorAll('[data-product-delivery-decision]')].map(item => item.getAttribute('data-product-delivery-decision')),
      commercialDecisionBadges: [...document.querySelectorAll('[data-product-commercial-decision]')].map(item => item.getAttribute('data-product-commercial-decision')),
      benchmarkBadges: [...document.querySelectorAll('[data-product-benchmark]')].map(item => item.textContent?.trim()),
    };
  });
}

async function openProductAdvancedSettings(page) {
  const advanced = page.locator('#productAdvancedSettings');
  await expect(advanced).toBeVisible();
  if ((await advanced.getAttribute('open')) === null) {
    await page.locator('#productAdvancedSettings summary').click();
  }
  await expect(page.locator('#productImageModelSelect')).toBeVisible();
  await expect(page.locator('#productPromptTemplateSelect')).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('studgoon_onboarding_done', 'true');
    localStorage.setItem('studgoon_api_config', JSON.stringify({
      provider: 'runninghub',
      apiMode: 'mock',
    }));
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => true,
    });
  });
});

test('product image workspace builds and queues a portfolio plan', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#mainContent')).toBeVisible();

  await page.locator('#btnNewProject').click();
  await page.locator('#modalProjectName').fill('E2E 商品图展示');
  await page.locator('#modalProjectDesc').fill('用于接单展示的商品图样板。');
  await page.locator('#modalAutoGenerate').uncheck();
  await Promise.all([
    page.waitForFunction(() => document.querySelector('#modalOverlay')?.classList.contains('hidden')),
    page.locator('#modalConfirm').click(),
  ]);

  await page.getByTitle('更多功能').hover();
  await page.getByText('商品图接单').click();

  await expect(page.getByRole('heading', { name: /商品图接单助手/ })).toBeVisible();
  await expect(page.locator('[data-product-flow-guide="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-flow-step="brief"]')).toHaveAttribute('data-product-flow-status', 'active');
  await expect(page.locator('#btnProductFlowNext')).toHaveAttribute('data-product-flow-next', 'apply-sample-pack');
  await expect(page.locator('[data-product-template-starter="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-section="promo-hero"]')).toBeVisible();
  await expect(page.locator('#btnPromoHeroDownloadPng')).toBeVisible();
  await expect(page.locator('[data-product-order-wizard="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-web-preview="ready"]')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Web 端成图预览' })).toBeVisible();
  await expect(page.locator('.product-download-storefront-html').first()).toBeVisible();
  await expect(page.locator('[data-product-web-preview="ready"]')).toHaveAttribute('data-product-web-preview-state', 'empty');
  await expect(page.locator('[data-product-web-preview-item]')).toHaveCount(4);
  await expect(page.locator('[data-product-web-preview-image="false"]')).toHaveCount(4);
  await expect(page.getByRole('heading', { name: '先点一个模板，系统会帮你填好大部分内容' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '我想直接出一整套图' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '我想照着案例改' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '我已经有客户资料' })).toBeVisible();
  await expect(page.locator('[data-product-workspace-layout="three-column"]')).toBeVisible();
  await expect(page.locator('[data-product-column="templates"]')).toBeVisible();
  await expect(page.locator('[data-product-column="builder"]')).toBeVisible();
  await expect(page.locator('[data-product-column="delivery"]')).toBeVisible();
  await expect(page.locator('[data-product-reference-library="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-template-gallery="ready"]')).toBeVisible();
  await expect(page.getByRole('heading', { name: '商品模板图' })).toBeVisible();
  await expect(page.locator('[data-product-benchmark-gallery="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-showcase-gallery-v2="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-commercial-benchmark-plan="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-benchmark-gallery-item]')).toHaveCount(18);
  await expect(page.locator('[data-product-template-map="ready"]')).toBeVisible();
  await expect(page.getByRole('heading', { name: '当前选择' })).toBeVisible();
  await expect(page.locator('#productCategoryTemplateSelect')).toBeVisible();
  await expect(page.locator('#productPlatformSelect')).toBeVisible();
  await expect(page.locator('#productPortfolioPresetSelect')).toBeVisible();
  await expect(page.locator('[data-product-advanced-settings="ready"]')).toBeVisible();
  await expect(page.getByText('高级设置：模型和单张图用途')).toBeVisible();
  await openProductAdvancedSettings(page);
  await expect(page.locator('#productPromptTemplateSelect')).toBeVisible();
  await expect(page.locator('[data-product-template-layers="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-template-layer="ecommerce"]')).toBeVisible();
  await expect(page.locator('[data-product-template-layer="poster"]')).toBeVisible();
  await expect(page.locator('[data-product-template-layer="poster"] .product-use-template-layer[data-template-id="premium_vertical_ad"]').first()).toBeVisible();
  await expect(page.locator('#productVisualStylePresetSelect')).toBeVisible();
  await expect(page.locator('#productVisualStylePresetSelect')).toContainText('漫画线稿');
  await expect(page.locator('#productSamplePackSelect')).toBeVisible();
  await expect(page.locator('#productSamplePackSelect')).toContainText('数码电商样片包');
  await expect(page.locator('#btnProductDownloadManifest')).toBeVisible();
  await expect(page.getByText('交付检查通过率')).toBeVisible();
  await expect(page.getByText('示例：').first()).toBeVisible();
  await expect(page.locator('#productShowcaseExampleSelect')).toBeVisible();
  await expect(page.getByRole('heading', { name: '先点一个模板，系统会帮你填好大部分内容' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '成图和下载' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '客户交付包' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '出图前提示词检查' })).toBeVisible();
  await expect(page.locator('[data-product-batch-commander="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-batch-task-board="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-simple-decision-board="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-decision-bucket]')).toHaveCount(4);
  await expect(page.locator('[data-product-batch-cost-estimate="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-portfolio-library="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-portfolio-filter-panel="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-portfolio-filter="decision"]')).toHaveCount(5);
  await expect(page.locator('[data-product-section="portfolio-case-gallery"]')).toBeVisible();
  await expect(page.locator('#btnPortfolioExportSnapshotPack')).toBeVisible();
  await expect(page.locator('#btnPortfolioDownloadSnapshotPng')).toBeVisible();
  await expect(page.locator('[data-product-section="stress-test-workbench"]')).toBeVisible();
  await expect(page.locator('.stress-test-dryrun-btn')).toHaveCount(8);
  await expect(page.locator('.stress-test-live-btn')).toHaveCount(8);
  await expect(page.locator('[data-product-client-conversation="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-client-conversation-card]')).toHaveCount(4);
  await expect(page.locator('[data-product-batch-task-board]')).toHaveAttribute('data-product-batch-task-total', '0');
  await expect(page.locator('[data-product-output-audit="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-commercial-quality="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-delivery-brief]')).toBeVisible();
  await expect(page.locator('[data-product-client-quote-sheet="ready"]')).toBeVisible();
  await expect(page.locator('[data-product-storefront-page]')).toBeVisible();
  await expect(page.locator('[data-product-order-simulation]')).toBeVisible();
  await expect(page.locator('[data-product-final-checklist]')).toBeVisible();
  await expect(page.locator('[data-product-client-perspective-delivery]')).toBeVisible();
  await expect(page.locator('[data-product-client-perspective-delivery-rate]')).toBeVisible();
  await expect(page.locator('[data-product-e2e-acceptance]')).toHaveAttribute('data-product-e2e-acceptance', 'needs_work');
  await expect(page.locator('#btnProductGenerateMissing')).toBeVisible();
  await expect(page.locator('#btnProductQueueQualityReruns')).toBeVisible();
  await expect(page.locator('#btnProductCopyRerunBrief')).toBeVisible();
  await expect(page.locator('#btnProductUseLowCostModel')).toBeVisible();
  await expect(page.locator('#btnProductDownloadClientPack')).toBeVisible();
  await expect(page.locator('#btnProductDownloadDeliveryZip')).toBeVisible();
  await expect(page.locator('#btnProductDownloadClientFacingMd')).toBeVisible();
  await expect(page.locator('#btnProductDownloadInternalReview')).toBeVisible();
  await expect(page.locator('#btnProductOrderSaveInfo')).toBeVisible();
  await expect(page.locator('#btnProductCopyQuote')).toBeVisible();
  await expect(page.locator('#btnProductCopyClientConversation')).toBeVisible();
  await expect(page.locator('#btnProductCopyMissingInfo')).toBeVisible();
  await expect(page.locator('#btnProductExportPortfolioLibrary')).toBeVisible();
  await expect(page.locator('#btnProductOptimizePrompts')).toBeVisible();
  await expect(page.locator('[data-product-batch-safety]')).toBeVisible();
  await expect(page.locator('#productImageModelSelect')).toHaveValue('gpt_image_2');
  await expect(page.locator('#productImageModelSelect')).toContainText('GPT Image 2');
  await expect(page.locator('#productImageModelSelect')).toContainText('悠船 V6');
  await page.mouse.move(24, 520);
  await page.locator('#btnProductFlowNext').click();
  await expect(page.locator('[data-product-flow-step="brief"]')).toHaveAttribute('data-product-flow-status', 'done');
  await expect(page.locator('#btnProductFlowNext')).not.toHaveAttribute('data-product-flow-next', 'apply-sample-pack');
  await openProductAdvancedSettings(page);
  await page.locator('#productImageModelSelect').selectOption('rhart_pro_t2i');
  await expect(page.locator('#productImageModelSelect')).toHaveValue('rhart_pro_t2i');
  await page.locator('#productSamplePackSelect').selectOption('electronics_marketplace_demo');
  await page.locator('#btnProductApplySamplePack').click();
  await expect(page.locator('#productNameInput')).toHaveValue('降噪蓝牙耳机');
  await expect(page.getByRole('heading', { name: '产品结构线稿' })).toBeVisible();
  await expect(page.locator('[data-product-web-preview-item]')).toHaveCount(6);
  await page.locator('#productShowcaseExampleSelect').selectOption('electronics_noise_canceling_earbuds');
  await page.locator('#btnProductApplyExample').click();
  await expect(page.locator('#productNameInput')).toHaveValue('降噪蓝牙耳机');
  await expect(page.locator('#productCategoryTemplateSelect')).toHaveValue('electronics');
  await expect(page.locator('#productPlatformSelect')).toHaveValue('jd');
  await expect(page.locator('#productPromptTemplateSelect')).toHaveValue('marketplace_bundle');
  await expect(page.locator('#productVisualStylePresetSelect')).toHaveValue('studio_packshot_high_key');
  await expect(page.locator('#productServiceTitleInput')).toHaveValue('AI 数码商品图批量定制');
  await expect(page.getByRole('heading', { name: '白底主图' }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: '接单说明图' })).toBeVisible();
  await page.locator('#btnProductDemoBrief').click();
  await openProductAdvancedSettings(page);
  await expect(page.locator('#productCategoryTemplateSelect')).toHaveValue('skincare');
  await expect(page.locator('#productPlatformSelect')).toHaveValue('xiaohongshu');
  await page.locator('#productVisualStylePresetSelect').selectOption('manga_line_art');
  await expect(page.locator('#productVisualStylePresetSelect')).toHaveValue('manga_line_art');
  await expect(page.getByText(/Manga line art of a perfume bottle/)).toBeVisible();
  await page.locator('#btnProductAppendStyleCompare').click();
  await expect(page.getByText('漫画线稿对比')).toBeVisible();
  await expect(page.locator('#productServiceTitleInput')).toHaveValue('AI 商品图定制出图');
  await expect(page.locator('#productServicePosterTemplateSelect')).toBeVisible();
  await expect(page.locator('#productServicePosterTemplateSelect')).toContainText('服务菜单版');
  await expect(page.getByText('AI 商品图定制出图').first()).toBeVisible();
  await page.locator('#productServicePosterThemeSelect').selectOption('premium_gold');
  await page.locator('#btnProductSaveServicePoster').click();
  await page.locator('#btnProductUseLowCostModel').click();
  await expect(page.locator('#productImageModelSelect')).toHaveValue('imge-2');
  await page.locator('#btnProductBuildPlan').click();
  await page.locator('#btnProductOptimizePrompts').click();
  await page.locator('.stress-test-dryrun-btn').first().click();
  await expect(page.locator('[data-product-stress-report]').first()).toBeVisible();
  await expect(page.locator('[data-product-web-preview-item]')).toHaveCount(6);
  await expect(page.locator('[data-product-web-preview-hero]')).not.toHaveAttribute('data-product-web-preview-hero', 'empty');
  await openProductAdvancedSettings(page);
  await page.locator('#productPromptTemplateSelect').selectOption('amazon_compliance_main');
  await openProductAdvancedSettings(page);
  await page.locator('[data-product-template-layer="poster"] .product-use-template-layer[data-template-id="premium_vertical_ad"]').first().click();
  await openProductAdvancedSettings(page);
  await expect(page.locator('#productPromptTemplateSelect')).toHaveValue('premium_vertical_ad');
  await page.locator('[data-product-template-layer="ecommerce"] .product-use-template-layer[data-template-id="white_main_clean"]').first().click();
  await openProductAdvancedSettings(page);
  await expect(page.locator('#productPromptTemplateSelect')).toHaveValue('white_main_clean');
  await page.locator('[data-product-template-layer="ecommerce"] .product-use-template-layer[data-template-id="amazon_compliance_main"]').first().click();
  await openProductAdvancedSettings(page);
  await expect(page.locator('#productPromptTemplateSelect')).toHaveValue('amazon_compliance_main');
  await page.locator('#btnProductAddTemplateShot').click();

  await expect(page.getByRole('heading', { name: '白底主图' }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: '高级广告海报' }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Amazon compliance main' })).toBeVisible();
  await page.evaluate(async () => {
    const state = await import('/js/state.js');
    const data = await import('/js/data.js');
    const app = await import('/js/app.js');
    const project = state.getCurrentProject();
    const showcase = project?.productShowcase;
    const shot = showcase?.shots?.[0];
    if (shot) {
      shot.status = 'completed';
      shot.imageUrl = 'https://cdn.example.test/e2e-product-original.png';
      shot.archivedImageUrl = 'http://127.0.0.1:8787/api/storage/local/e2e-product.png';
      shot.imageArchiveStatus = 'archived';
      data.saveData(state.getData());
      app.render();
    }
  });
  await expect(page.locator('[data-product-image-archive-status="archived"]').first()).toBeVisible();
  await expect(page.locator('[data-product-portfolio-library-item] img[src*="/api/storage/local/"]').first()).toBeVisible();

  await page.locator('#btnProductGenerateAll').click();
  await page.locator('#btnProductCopyAllPrompts').click();
  await page.locator('#btnProductCopyClientOffer').click();

  await expect.poll(() => readProductContract(page), {
    timeout: 10_000,
    intervals: [500],
  }).toMatchObject({
    productName: '玻尿酸修护精华',
    categoryTemplateId: 'skincare',
    platformId: 'xiaohongshu',
    portfolioPresetId: 'starter_service_pack',
    serviceTitle: 'AI 商品图定制出图',
    servicePosterTheme: 'premium_gold',
    imageModel: 'imge-2',
    imageModelCustom: '',
    promptTemplateId: 'amazon_compliance_main',
    visualStylePresetId: 'manga_line_art',
    showcaseExampleId: 'skincare_repair_serum',
    samplePackId: 'skincare_client_demo',
    servicePosterTemplateId: 'clean_service',
    shots: 7,
    latestShotPromptTemplateId: 'amazon_compliance_main',
    visualStyleShots: 7,
    templateShots: 1,
    productTasks: 7,
    hasBatchTaskBoard: true,
    batchTaskBoardTotal: 7,
    batchTaskBoardLinked: 7,
    productTaskModels: ['imge-2'],
    productTaskVisualStyles: ['manga_line_art'],
    productPromptScoreReady: true,
    productPromptScoresReady: true,
    hasProductShotIds: true,
    hasClientPack: true,
    hasDeliveryZipExport: true,
    archivedImageBadges: 1,
    portfolioArchivedImages: 0,
    hasRealSampleLibrary: true,
    hasPromptQualityGate: true,
    hasBatchCommander: true,
    batchSafetyStatus: 'blocked',
    hasOutputAudit: true,
    hasDeliveryBrief: true,
    deliveryBriefStatus: 'blocked',
    hasClientQuoteSheet: true,
    hasProductStorefrontPage: true,
    productStorefrontStatus: 'blocked',
    hasProductOrderSimulation: true,
    productOrderSimulationStatus: 'blocked',
    productOrderSimulationStages: 7,
    hasProductFinalChecklist: true,
    productFinalChecklistStatus: 'blocked',
    productFinalChecklistChecks: 11,
    hasClientPerspectiveDelivery: true,
    hasEndToEndAcceptance: true,
    endToEndAcceptanceStatus: 'running',
    endToEndAcceptanceStages: 8,
    hasProductOrderWizard: true,
    hasProductTemplateStarter: true,
    hasPromoHero: true,
    promoHeroPreviewState: 'has-image',
    hasPromoHeroDownload: true,
    hasPortfolioCaseGallery: true,
    hasPortfolioCaseExport: true,
    hasPortfolioSnapshotExport: true,
    hasPortfolioSnapshotPng: true,
    hasStressTestWorkbench: true,
    stressTestDryRunButtons: 8,
    stressTestLiveButtons: 8,
    stressTestResultCards: 1,
    hasClientFacingMdExport: true,
    hasInternalReviewExport: true,
    hasOrderManagement: true,
    hasPricingCalculator: true,
    hasProductTemplateMap: true,
    hasProductReferenceLibrary: true,
    hasProductWebPreview: true,
    productWebPreviewState: 'partial',
    productWebPreviewItems: 6,
    productWebPreviewImages: 1,
    hasDownloadStorefrontHtml: true,
    hasSimpleDecisionBoard: true,
    productDecisionBuckets: 4,
    hasPortfolioLibrary: true,
    hasPortfolioFilterPanel: true,
    hasBatchCostEstimate: true,
    hasClientConversation: true,
    clientConversationCards: 4,
    hasCopyClientConversation: true,
    hasCopyMissingInfo: true,
    hasExportPortfolioLibrary: true,
    flowGuideBeforeWebPreview: 4,
    webPreviewBeforeWorkspace: 4,
    templateStarterBeforeGallery: 4,
    workspaceBeforeReferenceLibrary: 4,
    hasProductTemplateGallery: true,
    hasProductBenchmarkGallery: true,
    hasShowcaseGalleryV2: true,
    hasCommercialBenchmarkPlan: true,
    hasCommercialQuality: true,
    productBenchmarkGalleryItems: 18,
    hasQualityRerunButton: true,
  });
  const afterGenerate = await readProductContract(page);
  expect(afterGenerate.deliveryDecisionBadges.length).toBeGreaterThan(0);
  expect(afterGenerate.deliveryDecisionBadges).toEqual(expect.arrayContaining(['blocked']));
  expect(afterGenerate.commercialDecisionBadges.length).toBeGreaterThan(0);
  expect(afterGenerate.commercialDecisionBadges).toEqual(expect.arrayContaining(['not_recommended']));
  expect(afterGenerate.productStorefrontProofs).toBeGreaterThanOrEqual(3);
  expect(afterGenerate.productOrderSimulationStages).toBe(7);
  expect(afterGenerate.productFinalChecklistChecks).toBe(11);
  expect(afterGenerate.productFinalChecklistFailures).toBeGreaterThan(0);
  expect(afterGenerate.hasClientPerspectiveDelivery).toBe(true);
  expect(afterGenerate.clientPerspectiveDeliveryRate).toBeGreaterThanOrEqual(0);
  expect(afterGenerate.downloadStorefrontHtmlButtons).toBeGreaterThanOrEqual(1);
  expect(afterGenerate.productDecisionItems).toBeGreaterThan(0);
  expect(afterGenerate.batchCostJobs).toBeGreaterThanOrEqual(0);
  expect(afterGenerate.portfolioLibraryCategories).toBeGreaterThan(0);
  expect(afterGenerate.portfolioLibraryTotal).toBeGreaterThanOrEqual(0);
  expect(afterGenerate.portfolioFilterButtons).toBeGreaterThanOrEqual(7);
  expect(afterGenerate.portfolioFilterVisibleText).toMatch(/显示 \d+\/\d+/);
  expect(afterGenerate.portfolioFilterVisibleItems).toBe(afterGenerate.portfolioLibraryItems);
  expect(afterGenerate.clientConversationStatus).toBeTruthy();
  expect(afterGenerate.productBenchmarkGalleryStatuses).toEqual(expect.arrayContaining(['stable', 'review_required']));
  expect(afterGenerate.showcaseGalleryStatuses).toEqual(expect.arrayContaining(['showcase_ready', 'review_required']));
  expect(afterGenerate.benchmarkBadges).toEqual(expect.arrayContaining(['Not benchmarked', 'imge-2 tested']));
});
