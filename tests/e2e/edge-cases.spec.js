import { test, expect } from '@playwright/test';
import { standardSetup, standardTeardown } from './helpers/setup.js';

test.describe('Edge Cases', () => {
  test.beforeEach(async ({ page }) => {
    await standardSetup(page);
    await page.goto('/');
  });

  test.afterEach(async ({ page }) => {
    await standardTeardown(page);
  });

  test('offline banner element exists', async ({ page }) => {
    await expect(page.locator('#offlineBanner')).toBeAttached({ timeout: 3000 });
  });

  test('main content visible with empty project', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('studgoon_data', JSON.stringify({ projects: [], promptTemplates: [] }));
    });
    await page.reload();
    await page.waitForTimeout(500);
    await expect(page.locator('#mainContent')).toBeAttached({ timeout: 5000 });
  });

  test('sidebar element exists', async ({ page }) => {
    await expect(page.locator('#sidebar')).toBeAttached({ timeout: 3000 });
  });
});
