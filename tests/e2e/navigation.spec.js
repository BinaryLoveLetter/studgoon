import { test, expect } from '@playwright/test';
import { standardSetup, createTestProject, standardTeardown } from './helpers/setup.js';

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await standardSetup(page);
    await page.goto('/');
    await createTestProject(page, 'Nav Test Project');
    await page.reload();
    await page.waitForSelector('#navTabBar', { timeout: 5000 });
  });

  test.afterEach(async ({ page }) => {
    await standardTeardown(page);
  });

  test('all 5 nav tabs exist', async ({ page }) => {
    const tabs = page.locator('.nav-tab');
    const count = await tabs.count();
    expect(count).toBe(5);
  });

  test('pipeline button exists', async ({ page }) => {
    await expect(page.locator('#btnPipeline')).toBeVisible({ timeout: 3000 });
  });

  test('clicking scripts tab activates it', async ({ page }) => {
    await page.locator('.nav-tab[data-view="scripts"]').click();
    await page.waitForTimeout(500);
    const tab = page.locator('.nav-tab[data-view="scripts"]');
    const classes = await tab.getAttribute('class');
    expect(classes).toContain('active');
  });
});
