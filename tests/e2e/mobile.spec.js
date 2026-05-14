import { test, expect } from '@playwright/test';
import { standardSetup, createTestProject, standardTeardown } from './helpers/setup.js';

test.describe('Mobile Viewport (Android)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 915 });
    await standardSetup(page);
    await page.goto('/');
  });

  test.afterEach(async ({ page }) => {
    await standardTeardown(page);
  });

  test('nav tab bar is scrollable on mobile', async ({ page }) => {
    const tabBar = page.locator('#navTabBar');
    await expect(tabBar).toBeVisible({ timeout: 5000 });
    const overflow = await tabBar.evaluate(el => getComputedStyle(el).overflowX);
    expect(overflow).toContain('auto');
  });

  test('hamburger menu toggles sidebar on mobile', async ({ page }) => {
    // Aggressively dismiss onboarding
    await page.evaluate(() => {
      const overlay = document.getElementById('onboardingOverlay');
      if (overlay) overlay.remove();
    });

    const toggle = page.locator('#btnToggleSidebar');
    await expect(toggle).toBeVisible({ timeout: 3000 });

    const sidebar = page.locator('#sidebar');

    // Open sidebar
    await toggle.click({ force: true });
    await page.waitForTimeout(400);
    await expect(sidebar).toHaveClass(/(?<![-\w])ml-0/);

    // Close sidebar via toggle again
    await toggle.click({ force: true });
    await page.waitForTimeout(400);
    await expect(sidebar).not.toHaveClass(/(?<![-\w])ml-0/);
  });

  test('mobile prompt bottom sheet works', async ({ page }) => {
    await createTestProject(page, 'Mobile Test Project');
    await page.reload();
    await page.waitForSelector('#navTabBar', { timeout: 5000 });

    const fab = page.locator('#btnPromptMobile');
    if (await fab.isVisible({ timeout: 2000 }).catch(() => false)) {
      await fab.click();
      await page.waitForTimeout(300);
      await expect(page.locator('#promptSheet')).toBeVisible({ timeout: 2000 });

      await page.locator('#promptSheet [data-close]').first().click();
      await page.waitForTimeout(300);
    }
  });

  test('main content renders without horizontal overflow on mobile', async ({ page }) => {
    await createTestProject(page, 'Overflow Test');
    await page.reload();
    await page.waitForSelector('#navTabBar', { timeout: 5000 });

    const mainContent = page.locator('#mainContent');
    await expect(mainContent).toBeVisible({ timeout: 5000 });

    const hasOverflow = await mainContent.evaluate(el => {
      return el.scrollWidth > el.clientWidth + 2;
    });
    expect(hasOverflow).toBe(false);
  });
});
