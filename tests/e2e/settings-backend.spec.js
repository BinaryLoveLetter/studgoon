import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('studgoon_onboarding_done', 'true');
    localStorage.removeItem('studgoon_backend_config');
    localStorage.removeItem('studgoon_auth_token');
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => true,
    });
  });
});

test('backend settings can be configured without provider keys', async ({ page }) => {
  await page.addInitScript(() => {
    const nativeFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input?.url;
      if (url === 'http://127.0.0.1:8787/api/health') {
        return Promise.resolve(new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }));
      }
      return nativeFetch(input, init);
    };
  });

  await page.goto('/');
  await expect(page.locator('#mainContent')).toBeVisible();

  await page.locator('#btnSettings').click();
  await expect(page.locator('#modalContent')).toBeVisible();

  await page.locator('[data-settings-tab="backend"]').click();
  await page.locator('#modalBackendUrl').fill('http://127.0.0.1:8787/');
  await page.locator('#btnBackendHealth').click();

  await expect(page.locator('#backendTestResult')).toContainText(/通过|响应/);

  await Promise.all([
    page.waitForFunction(() => document.querySelector('#modalOverlay')?.classList.contains('hidden')),
    page.locator('#modalConfirm').click(),
  ]);

  const stored = await page.evaluate(() => localStorage.getItem('studgoon_backend_config'));
  expect(stored).toBe('{"backendUrl":"http://127.0.0.1:8787"}');
  expect(stored).not.toContain('apiKey');
  expect(await page.evaluate(() => localStorage.getItem('studgoon_auth_token'))).toBeNull();

  await page.locator('#btnSettings').click();
  await page.locator('[data-settings-tab="llm"]').click();
  await expect(page.locator('#modalLlmApiKey')).toHaveAttribute('placeholder', /后端代理.*留空/);
});
