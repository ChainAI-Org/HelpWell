/**
 * The Issues title row is one line, on a phone too: the title, icon-only List/Board, Filter and
 * Search, then the settings gear and New issue at the far right. Search slides a field open below
 * the row and takes the cursor; pressing it again closes it and clears the search.
 */

import { DASHBOARD_PATH, expect, signInAsAdmin, test } from '../fixtures';

for (const [name, width, height] of [
  ['desktop', 1440, 900],
  ['phone', 390, 844],
] as const) {
  test(`the Issues toolbar is one row and Search opens below it (${name})`, async ({
    admin,
    context,
    page,
  }) => {
    const stamp = Date.now().toString(36);
    for (const title of [`Toolbar ${stamp}`, 'Export CSV times out', 'Add dark mode to reports'])
      await admin.post('/admin/issues', { title, kind: 'task' });
    await signInAsAdmin(context);
    await page.setViewportSize({ width, height });
    await page.goto(`${DASHBOARD_PATH}/issues`);
    const top = page.locator('.db-top');
    const search = top.getByRole('button', { name: 'Search issues' });
    await expect(search).toBeVisible();
    const parts = [
      'h1',
      '.is-views',
      '.is-filter > summary',
      '[data-is-search]',
      '.is-gear',
      '.is-newbtn',
    ];
    const boxes = await top.evaluate(
      (el, sel) => sel.map((s) => el.querySelector(s)!.getBoundingClientRect().toJSON()),
      parts,
    );
    const middles = boxes.map((b) => Math.round(b.top + b.height / 2));
    expect(Math.max(...middles) - Math.min(...middles)).toBeLessThanOrEqual(3);
    // Left to right in that order, New issue last and inside the window.
    for (let i = 1; i < boxes.length; i++)
      expect(boxes[i]!.left).toBeGreaterThan(boxes[i - 1]!.left);
    expect(boxes.at(-1)!.right).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    const shots = process.env.ISSUE_TOOLBAR_SHOTS;
    if (shots) await page.screenshot({ path: `${shots}/oss-${name}-1.png` });

    const field = page.getByRole('searchbox', { name: 'Search issues' });
    await expect(field).not.toBeInViewport();
    await search.click();
    await expect(search).toHaveAttribute('aria-expanded', 'true');
    await expect(field).toBeFocused();
    await field.fill(stamp);
    await field.press('Enter');
    await expect(page).toHaveURL(/q=/);
    await expect(page.locator('.is-row')).toHaveCount(1);
    await expect(field).toBeInViewport();
    if (shots) {
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${shots}/oss-${name}-2-search.png` });
    }
    // Pressing Search again closes it and the whole list is back.
    await page.getByRole('button', { name: 'Search issues' }).click();
    await expect(page).not.toHaveURL(/q=/);
    await expect.poll(() => page.locator('.is-row').count()).toBeGreaterThan(1);
    await expect(page.getByRole('button', { name: 'Search issues' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });
}
