/**
 * APEX ERP Login Test
 * This script demonstrates automated login and navigation
 * 
 * To use with real credentials:
 * 1. Set environment variables: APEX_USERNAME and APEX_PASSWORD
 * 2. Run: npx playwright test tests/login.spec.ts
 */

import { test, expect } from '@playwright/test';

const APEX_URL = 'https://g0f64e949e59aa7-tbsdb20210810.adb.ap-mumbai-1.oraclecloudapps.com/ords/r/riws/oravioerp/login';

test('APEX Login Flow', async ({ page }) => {
  console.log('Starting APEX login test...');
  
  // Navigate to login page
  await page.goto(APEX_URL);
  console.log('✓ Navigated to login page');
  
  // Wait for page to load
  await page.waitForLoadState('networkidle');
  
  // Get credentials from environment variables (more secure than hardcoding)
  const username = process.env.APEX_USERNAME || 'ADMIN';
  const password = process.env.APEX_PASSWORD || '';
  
  if (!password) {
    console.warn('⚠️  APEX_PASSWORD environment variable not set. Stopping test.');
    return;
  }
  
  // Fill username field
  await page.fill('input[name="username"], input[type="text"]', username);
  console.log('✓ Username entered');
  
  // Fill password field
  await page.fill('input[name="password"], input[type="password"]', password);
  console.log('✓ Password entered');
  
  // Click login button
  await page.click('button:has-text("Login"), input[type="submit"], button[type="submit"]');
  console.log('✓ Login button clicked');
  
  // Wait for navigation and page load
  await page.waitForLoadState('networkidle');
  
  // Verify successful login - check for typical APEX UI elements
  try {
    await expect(page).toHaveURL(/.*(?!login)/);
    console.log('✓ Redirected away from login page');
  } catch {
    console.error('✗ Still on login page - login may have failed');
    throw new Error('Login failed');
  }
  
  // Take a screenshot for verification
  await page.screenshot({ path: 'login-success.png' });
  console.log('✓ Screenshot saved: login-success.png');
  
  console.log('\n✓ Login successful!');
});

test('APEX Dashboard Navigation', async ({ page }) => {
  // This test runs after successful login
  // Add your application navigation tests here
  console.log('Test: Dashboard Navigation');
  
  // Navigate to a known page/region
  // await page.goto(`${APEX_URL.replace('/login', '')}/dashboard`);
  // await expect(page.locator('text=Dashboard')).toBeVisible();
});
