/**
 * Test: Dashboard Widget Toggle
 *
 * Verifies that toggling "Show Scheduled Posts in Dashboard Widget"
 * in SchedulePress General Settings shows or hides the widget on
 * the WordPress dashboard.
 */
import { test, expect, Page } from '@playwright/test';

const SETTINGS_URL  = '/wp-admin/admin.php?page=schedulepress';
const DASHBOARD_URL = '/wp-admin/index.php';

// Two labels share `for="is_show_dashboard_widget"` — target the visual switch
const TOGGLE_SWITCH = 'label.wprf-input-label[for="is_show_dashboard_widget"]';
const TOGGLE_WRAP   = '.wprf-toggle-wrap:has(input#is_show_dashboard_widget)';

// Each tab has its own Save button — use class + first() (General tab is first in DOM)
const SAVE_BTN = '.wprf-submit-button';

// Dashboard widget registered by wp_add_dashboard_widget('wp_scp_dashboard_widget', ...)
const DASHBOARD_WIDGET = '#wp_scp_dashboard_widget';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function goToSettings(page: Page) {
  await page.goto(SETTINGS_URL);
  await page.waitForLoadState('networkidle');
  await page.waitForSelector(TOGGLE_SWITCH, { timeout: 15_000 });
}

async function isToggleOn(page: Page): Promise<boolean> {
  const cls = await page.locator(TOGGLE_WRAP).getAttribute('class') ?? '';
  return cls.includes('wprf-checked');
}

async function clickToggle(page: Page) {
  await page.locator(TOGGLE_SWITCH).click();
}

async function saveSettings(page: Page) {
  // Click the first Save Changes button (General tab's button is first in DOM)
  await page.locator(SAVE_BTN).first().click();
  // Wait for all network activity to settle (covers ajax and REST saves)
  await page.waitForLoadState('networkidle');
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe('Dashboard Widget Toggle', () => {
  test.beforeEach(async ({ page }) => {
    await goToSettings(page);
  });

  test('widget is visible on dashboard when toggle is ON', async ({ page }) => {
    // Ensure toggle is ON
    if (!(await isToggleOn(page))) {
      await clickToggle(page);
      await saveSettings(page);
      await goToSettings(page);
    }
    expect(await isToggleOn(page)).toBe(true);

    // Go to WordPress dashboard and verify the widget exists
    await page.goto(DASHBOARD_URL);
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator(DASHBOARD_WIDGET)).toBeVisible();
  });

  test('widget is hidden on dashboard when toggle is OFF', async ({ page }) => {
    // Ensure toggle is OFF
    if (await isToggleOn(page)) {
      await clickToggle(page);
      await saveSettings(page);
      await goToSettings(page);
    }
    expect(await isToggleOn(page)).toBe(false);

    // Go to WordPress dashboard and verify the widget is not rendered
    await page.goto(DASHBOARD_URL);
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator(DASHBOARD_WIDGET)).toHaveCount(0);
  });

  test('toggle state persists after page reload', async ({ page }) => {
    const before = await isToggleOn(page);

    await clickToggle(page);
    await saveSettings(page);

    // Reload and re-check
    await goToSettings(page);
    expect(await isToggleOn(page)).toBe(!before);

    // Restore original state
    await clickToggle(page);
    await saveSettings(page);
  });
});
