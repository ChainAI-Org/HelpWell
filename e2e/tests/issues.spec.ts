/**
 * Issues end to end: an error thrown on a Ridgeline page with the widget
 * becomes one issue, however often it happens. One person's error is a quiet
 * warning the dashboard does not show; once a second person hits it, it is a
 * bug, and the dashboard shows it with the people it reached, in the list and
 * on the board.
 */

import { DASHBOARD_PATH, expect, signInAsAdmin, test, Widget } from '../fixtures';

test('an error on a page with the widget becomes one issue in the dashboard', async ({
  admin,
  browser,
  context,
  page,
  widget,
}) => {
  const marker = `totals is undefined ${Date.now().toString(36)}`;
  await page.goto('/');
  await expect(widget.launcher).toBeVisible();

  // Thrown twice, as the page's own code would: one issue, two occurrences.
  const sent = page.waitForResponse((r) => r.url().endsWith('/errors') && r.ok());
  await page.evaluate((message) => {
    for (const delay of [0, 50])
      setTimeout(() => {
        throw new TypeError(message);
      }, delay);
  }, marker);
  // The widget sends after a short pause, or when the page goes away.
  await sent;

  const found = await admin.get<{
    issues: Array<{ id: string; key: string; occurrences: number; tier: string }>;
  }>(`/admin/issues?q=${encodeURIComponent(marker)}`);
  expect(found.issues).toHaveLength(1);
  const issue = found.issues[0]!;
  // One person so far: a warning, which the dashboard keeps out of sight.
  expect(issue.tier).toBe('warning');

  // A second visitor hits the same error: now it is a bug.
  const other = await browser.newContext();
  const second = await other.newPage();
  await second.goto(new URL('/', page.url()).href);
  await expect(new Widget(second).launcher).toBeVisible();
  const again = second.waitForResponse((r) => r.url().endsWith('/errors') && r.ok());
  await second.evaluate((message) => {
    setTimeout(() => {
      throw new TypeError(message);
    }, 0);
  }, marker);
  await again;
  await other.close();
  const now = await admin.get<{ issues: Array<{ tier: string; people: number }> }>(
    `/admin/issues?q=${encodeURIComponent(marker)}`,
  );
  expect(now.issues[0]).toMatchObject({ tier: 'bug', people: 2 });

  await signInAsAdmin(context);
  await page.goto(`${DASHBOARD_PATH}/issues?q=${encodeURIComponent(marker)}`);
  const row = page.locator('.is-row', { hasText: marker });
  await expect(row).toBeVisible();
  await expect(row).toContainText(issue.key);
  await row.click();
  const panel = page.locator('.is-panel');
  await expect(panel).toContainText(marker);
  await expect(panel.locator('.is-code').first()).toContainText(marker);

  await page.goto(`${DASHBOARD_PATH}/issues?view=board&q=${encodeURIComponent(marker)}`);
  await expect(
    page.locator('.is-col').first().locator('.is-card', { hasText: marker }),
  ).toBeVisible();
});
