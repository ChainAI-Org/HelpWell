/**
 * Deleting issues: Delete issue at the end of the panel's More menu (its
 * sub-issues stay unless ticked), and Delete in the bulk bar for the ticked
 * rows. Both ask first.
 */

import { DASHBOARD_PATH, expect, signInAsAdmin, test } from '../fixtures';

test('an issue is deleted from its More menu, its sub-issue kept; ticked ones from the bulk bar', async ({
  admin,
  context,
  page,
}) => {
  const stamp = Date.now().toString(36);
  const host = await admin.post<{ id: string; key: string }>('/admin/issues', {
    title: `Delete host ${stamp}`,
    kind: 'task',
  });
  const sub = await admin.post<{ id: string; key: string }>('/admin/issues', {
    title: `Delete sub ${stamp}`,
    kind: 'task',
    parentId: host.id,
  });
  await signInAsAdmin(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${DASHBOARD_PATH}/issues?issue=${encodeURIComponent(host.id)}`);
  const panel = page.locator('.is-panel');
  await expect(panel).toContainText(`Delete host ${stamp}`);
  await panel.locator('.is-more__btn').click();
  const item = panel.locator('.is-menu__item--delete');
  await expect(item).toBeVisible();
  await expect(item).toContainText('Also delete its sub-issue');
  const shots = process.env.ISSUE_DELETE_SHOTS;
  if (shots) {
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${shots}/oss-1-menu.png` });
  }
  let asked = '';
  page.once('dialog', (dialog) => {
    asked = dialog.message();
    void dialog.accept();
  });
  await item.getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('.is-row', { hasText: `Delete sub ${stamp}` })).toBeVisible();
  expect(asked).toContain(`Delete ${host.key}?`);
  await expect(page.locator('.is-row', { hasText: `Delete host ${stamp}` })).toHaveCount(0);
  await expect(page).not.toHaveURL(/issue=/);
  const left = await admin.get<{ parent: unknown }>(`/admin/issues/${sub.id}`);
  expect(left.parent).toBeNull();

  // Ticked in the list, deleted together.
  for (const n of [1, 2])
    await admin.post('/admin/issues', { title: `Bin ${stamp} ${n}`, kind: 'task' });
  await page.goto(`${DASHBOARD_PATH}/issues?q=${encodeURIComponent(`Bin ${stamp}`)}`);
  for (const n of [1, 2])
    await page
      .locator('.is-row', { hasText: `Bin ${stamp} ${n}` })
      .locator('input[name="ids"]')
      .check();
  const bulkDelete = page.locator('.is-bulk').getByRole('button', { name: 'Delete' });
  await expect(bulkDelete).toBeVisible();
  if (shots) {
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${shots}/oss-2-bulk.png` });
  }
  page.once('dialog', (dialog) => void dialog.accept());
  await bulkDelete.click();
  await expect(page.locator('.is-row', { hasText: `Bin ${stamp}` })).toHaveCount(0);

  // A phone: the menu item and its button fit the screen.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${DASHBOARD_PATH}/issues?issue=${encodeURIComponent(sub.id)}`);
  await expect(panel).toContainText(`Delete sub ${stamp}`);
  await panel.locator('.is-more__btn').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await panel.locator('.is-more__btn').click();
  await expect(item.getByRole('button', { name: 'Delete' })).toBeInViewport();
  if (shots) {
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${shots}/oss-3-phone.png` });
  }
});
