/**
 * Playwright MCP Server - Sample Test Script
 * Usage: npx playwright test
 */

import { test, expect } from '@playwright/test';

test('Example: Login page accessibility', async ({ page }) => {
  // Navigate to your APEX application
  await page.goto('https://g0f64e949e59aa7-tbsdb20210810.adb.ap-mumbai-1.oraclecloudapps.com/ords/r/riws/oravioerp/login');

  // Check that login page loads
  await expect(page).toHaveTitle(/Login/);
  
  // Verify username field exists
  const usernameField = page.locator('input[name="username"]');
  await expect(usernameField).toBeVisible();
  
  // Verify password field exists
  const passwordField = page.locator('input[name="password"]');
  await expect(passwordField).toBeVisible();
  
  console.log('✓ Login page loaded successfully');
});

test('Example: Page navigation', async ({ page }) => {
  // Add your navigation tests here
  await page.goto('about:blank');
  expect(page.url()).toBe('about:blank');
  console.log('✓ Navigation test passed');
});
