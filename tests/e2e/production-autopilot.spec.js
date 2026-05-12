import { expect, test } from '@playwright/test';

function readAutopilotContract(page) {
  return page.evaluate(() => {
    const globalState = window.__STUDGOON_AUTOPILOT_E2E__ || {};
    const index = JSON.parse(localStorage.getItem('studgoon_projects_index') || '[]');
    const entry = index.find(item => item.name === 'E2E 自动制片验收');
    const project = entry ? JSON.parse(localStorage.getItem(`studgoon_project_${entry.id}`) || 'null') : null;
    const panels = project?.storyboards?.flatMap(board => board.panels || []) || [];
    const assets = project?.characters?.flatMap(ch => ch.assets || []) || [];
    const comicPanels = project?.comicPages?.flatMap(page => page.panels || []) || [];
    const completedAssets = assets.filter(asset => asset.status === 'completed' && asset.imageUrl);
    const panelMediaCount = panels.filter(panel => {
      if (panel.imageUrl) return true;
      return (panel.assetIds || []).some(assetId => completedAssets.some(asset => asset.id === assetId));
    }).length;
    const representedComicPanels = new Set(comicPanels.map(panel => panel.storyboardPanelId).filter(Boolean));
    const queueFailed = globalState.lastResult?.finalQueueStatus?.failed || 0;
    return {
      autoRunning: globalState.autoRunning ?? null,
      characters: project?.characters?.length || 0,
      scripts: project?.scripts?.length || 0,
      storyboards: project?.storyboards?.length || 0,
      panels: panels.length,
      completedAssets: completedAssets.length,
      panelMediaCount,
      comicPages: project?.comicPages?.length || 0,
      representedComicPanels: representedComicPanels.size,
      deliveryMode: globalState.lastResult?.deliveryMode || '',
      composeReady: !!globalState.lastResult?.composeReady,
      delivered: !!globalState.lastResult?.delivered,
      ready: !!globalState.lastResult?.ready,
      queueComplete: !!globalState.lastResult?.finalQueueStatus?.isComplete,
      queueFailed,
      comicReady: !!globalState.lastResult?.comicDelivery?.ready,
      deliveryReady: !!globalState.lastResult?.deliveryCheck?.ready,
      readinessReady: !!globalState.lastResult?.readinessReport?.ready,
      readinessScore: globalState.lastResult?.readinessReport?.score || 0,
      readinessSections: (globalState.lastResult?.readinessReport?.sections || []).map(section => section.key),
      deliveryError: globalState.lastResult?.deliveryError || '',
      lastError: globalState.lastError || '',
    };
  });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('studgoon_onboarding_done', 'true');
    localStorage.setItem('studgoon_api_config', JSON.stringify({
      provider: 'runninghub',
      apiMode: 'mock',
    }));
    localStorage.setItem('studgoon_compose_state', JSON.stringify({ outputProfile: 'studio' }));
    window.__STUDGOON_AUTOPILOT_E2E__ = {
      runOptions: {
        autoCompose: false,
        download: false,
        queueTimeoutMs: 60_000,
      },
    };
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => true,
    });
  });
});

test('production autopilot reaches a comic delivery contract without video api', async ({ page }) => {
  test.setTimeout(90_000);

  await page.goto('/');
  await expect(page.locator('#mainContent')).toBeVisible();

  await page.locator('#btnNewProject').click();
  await page.locator('#modalProjectName').fill('E2E 自动制片验收');
  await page.locator('#modalProjectDesc').fill('失忆侦探在雨夜发现搭档隐藏关键秘密，被迫追查真相并迎来反转。');
  await page.locator('#modalAutoGenerate').uncheck();
  await Promise.all([
    page.waitForFunction(() => document.querySelector('#modalOverlay')?.classList.contains('hidden')),
    page.locator('#modalConfirm').click(),
  ]);

  await page.locator('.step-btn[data-step="2"]').click();
  await expect(page.locator('[data-short-drama-agent-panel]')).toBeVisible();
  await expect(page.locator('#btnRunShortDramaPipeline')).toBeVisible();
  await expect(page.locator('#btnImportShortDramaAgentToProject')).toHaveCount(0);
  await page.getByRole('button', { name: /制片|鍒剁墖/ }).first().click();

  await expect.poll(() => readAutopilotContract(page), {
    timeout: 75_000,
    intervals: [1_000],
  }).toMatchObject({
    autoRunning: false,
    deliveryMode: 'comic',
    composeReady: true,
    delivered: true,
    ready: true,
    queueComplete: true,
    queueFailed: 0,
    comicReady: true,
    deliveryReady: true,
    readinessReady: true,
    deliveryError: '',
    lastError: '',
  });

  const contract = await readAutopilotContract(page);
  expect(contract.characters).toBeGreaterThanOrEqual(2);
  expect(contract.scripts).toBeGreaterThanOrEqual(1);
  expect(contract.storyboards).toBeGreaterThanOrEqual(1);
  expect(contract.panels).toBeGreaterThanOrEqual(4);
  expect(contract.completedAssets).toBeGreaterThanOrEqual(contract.panels);
  expect(contract.panelMediaCount).toBe(contract.panels);
  expect(contract.comicPages).toBeGreaterThanOrEqual(1);
  expect(contract.representedComicPanels).toBe(contract.panels);
  expect(contract.readinessScore).toBeGreaterThanOrEqual(75);
  expect(contract.readinessSections).toEqual([
    'apiSample',
    'characterConsistency',
    'imageQuality',
    'comicPageQuality',
    'finalExport',
  ]);

  await expect(page.getByRole('heading', { name: /制片控制台/ })).toBeVisible();
  await expect(page.getByText('图文已交付').first()).toBeVisible();
  await expect(page.getByText('P0 最终验收').first()).toBeVisible();

  await page.getByRole('button', { name: /打开漫剧/ }).click();
  await expect(page.getByRole('heading', { name: /漫剧编辑器/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /导出PNG/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /导出PDF/ })).toBeVisible();
});
