/**
 * Test: Calendar Drag & Drop Rescheduling
 *
 * Creates a scheduled post via the WP REST API, opens the SchedulePress
 * editorial calendar, drags the event to a different day, then verifies
 * the post's scheduled date changed in WordPress.
 *
 * DOM facts (verified from source):
 *  - Calendar URL:       /wp-admin/admin.php?page=schedulepress-calendar
 *  - FullCalendar v6:    @fullcalendar/react with @fullcalendar/interaction
 *  - Day cell:           .fc-daygrid-day[data-date="YYYY-MM-DD"]
 *  - Event element:      .fc-daygrid-event
 *  - Nav buttons:        .fc-next-button / .fc-prev-button
 */
import { test, expect, Page } from '@playwright/test';
import { createScheduledPost, deletePost, getPostDate } from '../helpers/wp-api';

const BASE_URL     = process.env.WP_BASE_URL || 'http://localhost:8888';
const CALENDAR_URL = '/wp-admin/admin.php?page=schedulepress-calendar';

const FC_EVENT       = '.fc-daygrid-event';
const FC_DAY         = (date: string) => `.fc-daygrid-day[data-date="${date}"]`;
const FC_GRID_BODY   = '.fc-daygrid-body';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function waitForCalendar(page: Page) {
  await page.waitForLoadState('networkidle');
  await page.waitForSelector(FC_GRID_BODY, { timeout: 20_000 });
}

/**
 * Clicks Next/Prev until the FullCalendar view contains `targetDate`.
 */
async function navigateToMonth(page: Page, targetDate: Date) {
  const targetYear  = targetDate.getFullYear();
  const targetMonth = targetDate.getMonth(); // 0-indexed

  for (let i = 0; i < 12; i++) {
    // Read the date of the first visible day cell
    const firstDayAttr = await page
      .locator('.fc-daygrid-day[data-date]')
      .first()
      .getAttribute('data-date');

    if (!firstDayAttr) break;

    // Parse as local date (append T00:00 to avoid UTC shift)
    const displayed = new Date(firstDayAttr + 'T00:00:00');

    if (
      displayed.getFullYear() === targetYear &&
      displayed.getMonth()    === targetMonth
    ) return; // Already on the correct month

    const needNext =
      displayed.getFullYear() < targetYear ||
      (displayed.getFullYear() === targetYear && displayed.getMonth() < targetMonth);

    await page.locator(needNext ? '.fc-next-button' : '.fc-prev-button').click();
    await page.waitForTimeout(400); // Allow FullCalendar to animate
  }
}

/**
 * Drags a FullCalendar event using low-level mouse events.
 * `page.dragAndDrop()` misses FullCalendar's pointer listeners;
 * a manual move sequence is required.
 */
async function dragEventToDate(
  page: Page,
  sourceDateStr: string,
  targetDateStr: string
) {
  const sourceEvent = page.locator(`${FC_DAY(sourceDateStr)} ${FC_EVENT}`).first();
  const targetCell  = page.locator(FC_DAY(targetDateStr));

  const srcBox = await sourceEvent.boundingBox();
  const tgtBox = await targetCell.boundingBox();

  if (!srcBox || !tgtBox) {
    throw new Error(
      `Bounding box missing — source: ${!!srcBox}, target: ${!!tgtBox}`
    );
  }

  const sx = srcBox.x + srcBox.width  / 2;
  const sy = srcBox.y + srcBox.height / 2;
  const tx = tgtBox.x + tgtBox.width  / 2;
  const ty = tgtBox.y + tgtBox.height / 2;

  await page.mouse.move(sx, sy);
  await page.mouse.down();
  // Small initial nudge so FullCalendar recognises a drag (not a click)
  await page.mouse.move(sx, sy - 4, { steps: 3 });
  // Gradual move to the target so the drop is detected correctly
  await page.mouse.move(tx, ty, { steps: 25 });
  await page.waitForTimeout(400);
  await page.mouse.up();

  // Let FullCalendar process the drop and fire its REST update
  await page.waitForLoadState('networkidle');
}

// ---------------------------------------------------------------------------
// Date helpers
// ---------------------------------------------------------------------------

const toDateAttr = (d: Date) => d.toISOString().slice(0, 10); // "YYYY-MM-DD"

const sourceDays = 5; // schedule post this many days from now
const targetDays = 7; // drag destination

const now        = new Date();
const sourceDate = new Date(now); sourceDate.setDate(now.getDate() + sourceDays);
const targetDate = new Date(now); targetDate.setDate(now.getDate() + targetDays);

const sourceDateStr = toDateAttr(sourceDate);
const targetDateStr = toDateAttr(targetDate);

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe('Calendar Drag & Drop Rescheduling', () => {
  let postId: number;

  test.beforeAll(async ({ request }) => {
    const result = await createScheduledPost(
      request,
      `[E2E] Drag Drop – ${Date.now()}`,
      sourceDays
    );
    postId = result.id;
  });

  test.afterAll(async ({ request }) => {
    if (postId) await deletePost(request, postId);
  });

  test('dragging an event to a new day updates the post schedule', async ({ page }) => {
    await page.goto(BASE_URL + CALENDAR_URL);
    await waitForCalendar(page);

    // Navigate to the month containing the source date
    await navigateToMonth(page, sourceDate);

    // Confirm the event is visible on the source date
    await expect(page.locator(`${FC_DAY(sourceDateStr)} ${FC_EVENT}`).first())
      .toBeVisible({ timeout: 10_000 });

    // Drag to the target date
    await dragEventToDate(page, sourceDateStr, targetDateStr);

    // Event should appear on the target date in the UI
    await expect(
      page.locator(`${FC_DAY(targetDateStr)} ${FC_EVENT}`).first()
    ).toBeVisible({ timeout: 10_000 });

    // Confirm via REST API that the post's date was actually updated
    const updatedDate = await getPostDate(page.request, postId);
    expect(updatedDate.slice(0, 10)).toBe(targetDateStr);
  });

  test('event no longer appears on original date after drag', async ({ page }) => {
    await page.goto(BASE_URL + CALENDAR_URL);
    await waitForCalendar(page);
    await navigateToMonth(page, sourceDate);

    // Source cell should have no events
    await expect(
      page.locator(`${FC_DAY(sourceDateStr)} ${FC_EVENT}`)
    ).toHaveCount(0, { timeout: 10_000 });
  });
});
