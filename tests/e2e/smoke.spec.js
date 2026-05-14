import { test, expect } from '@playwright/test';
import { standardSetup, createTestProject, standardTeardown } from './helpers/setup.js';

test.describe('Smoke Tests', () => {
  test.beforeEach(async ({ page }) => {
    await standardSetup(page);
  });

  test.afterEach(async ({ page }) => {
    await standardTeardown(page);
  });

  test('page loads and renders main content', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#mainContent')).toBeVisible({ timeout: 10000 });
    await expect(page).toHaveTitle(/StudGoon/);
  });

  test('nav tab bar is visible after load', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#navTabBar')).toBeVisible({ timeout: 5000 });
    const tabs = page.locator('.nav-tab');
    const count = await tabs.count();
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test('project selector renders after creating project', async ({ page }) => {
    await page.goto('/');
    await createTestProject(page, 'Smoke Project');
    await page.reload();
    await page.waitForSelector('#projectSelect', { timeout: 5000 });
    await expect(page.locator('#projectSelect')).toBeVisible();
  });
});
