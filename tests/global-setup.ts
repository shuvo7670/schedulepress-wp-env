/**
 * Global setup:
 *  1. Logs into WordPress and saves the session.
 *  2. Ensures pretty permalinks are enabled so the REST API (/wp-json/) works.
 *     Without this, both the settings save AND the WP REST API return Apache 404.
 */
import { test as setup, expect } from '@playwright/test';
import path from 'path';

const authFile = path.join(__dirname, '../.auth/user.json');

setup('authenticate', async ({ page }) => {
  const baseURL  = process.env.WP_BASE_URL      || 'http://localhost:8888';
  const username = process.env.WP_ADMIN_USER     || 'admin';
  const password = process.env.WP_ADMIN_PASSWORD || 'password';

  // ── 1. Login ────────────────────────────────────────────────────
  await page.goto(`${baseURL}/wp-login.php`);
  await page.fill('#user_login', username);
  await page.fill('#user_pass', password);
  await page.click('#wp-submit');

  await expect(page).toHaveURL(/wp-admin/);
  await expect(page.locator('#wpadminbar')).toBeVisible();

  // ── 2. Flush permalinks so /wp-json/ routes work ─────────────────
  await page.goto(`${baseURL}/wp-admin/options-permalink.php`);
  await page.waitForLoadState('domcontentloaded');

  const postNameRadio = page.locator('input[type="radio"][value="/%postname%/"]');
  if (!(await postNameRadio.isChecked())) {
    await postNameRadio.click();
  }

  await page.locator('#submit').click();
  await page.waitForLoadState('networkidle');

  // ── 3. Save session ─────────────────────────────────────────────
  await page.context().storageState({ path: authFile });
});
