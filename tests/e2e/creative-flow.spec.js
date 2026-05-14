import { test, expect } from '@playwright/test';
import { standardSetup, createTestProject, standardTeardown } from './helpers/setup.js';

test.describe('Creative Flow', () => {
  test.beforeEach(async ({ page }) => {
    await standardSetup(page);
    await page.goto('/');
    await createTestProject(page, 'Creative Flow Test');
    await page.reload();
    await page.waitForSelector('#navTabBar', { timeout: 5000 });
  });

  test.afterEach(async ({ page }) => {
    await standardTeardown(page);
  });

  test('assets view shows character list', async ({ page }) => {
    await page.locator('.nav-tab[data-view="assets"]').click();
    await page.waitForTimeout(500);
    await expect(page.locator('#characterList')).toBeAttached({ timeout: 3000 });
  });

  test('scripts view renders', async ({ page }) => {
    await page.locator('.nav-tab[data-view="scripts"]').click();
    await page.waitForTimeout(500);
    await expect(page.locator('#mainContent')).toBeAttached({ timeout: 3000 });
  });

  test('storyboards view renders', async ({ page }) => {
    await page.locator('.nav-tab[data-view="storyboards"]').click();
    await page.waitForTimeout(500);
    await expect(page.locator('#mainContent')).toBeAttached({ timeout: 3000 });
  });

  test('series view renders', async ({ page }) => {
    await page.locator('.nav-tab[data-view="series"]').click();
    await page.waitForTimeout(500);
    await expect(page.locator('#mainContent')).toBeAttached({ timeout: 3000 });
  });

  test('compose view renders', async ({ page }) => {
    await page.locator('.nav-tab[data-view="compose"]').click();
    await page.waitForTimeout(500);
    await expect(page.locator('#mainContent')).toBeAttached({ timeout: 3000 });
  });
});
