/**
 * Moving issues by hand: on the board a carried card makes room for itself in
 * its column (the others glide aside) and the board keeps that order; dropped
 * in another column it takes that status; a closed column's cards step back
 * (grey check, struck-through title) and are themselves again once carried
 * out. In the list a carried row makes room the same way. While typing, a
 * known #ID shows as a purple chip and @ tags a person.
 */

import { DASHBOARD_PATH, expect, signInAsAdmin, test } from '../fixtures';

test('board cards and list rows reorder as they are carried, and the order is kept', async ({
  admin,
  context,
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Phones have no drag.');
  const stamp = Date.now().toString(36);
  for (const n of [1, 2, 3])
    await admin.post('/admin/issues', { title: `Carry ${stamp} ${n}`, kind: 'task' });
  await signInAsAdmin(context);
  await page.setViewportSize({ width: 1800, height: 900 });
  const search = `q=${encodeURIComponent(`Carry ${stamp}`)}`;
  await page.goto(`${DASHBOARD_PATH}/issues?view=board&${search}`);
  const first = page.locator('.is-col').first();
  const titles = () =>
    first.locator('.is-card__title').evaluateAll((els) => els.map((el) => el.textContent ?? ''));
  await expect.poll(titles).toHaveLength(3);
  const start = await titles();
  const card = (t: string) => first.locator('.is-card', { hasText: t });

  // The top card carried down past the last: the others move up while it is carried.
  const from = (await card(start[0]!).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  const to = (await card(start[2]!).boundingBox())!;
  await page.mouse.move(to.x + to.width / 2, to.y + to.height - 6, { steps: 12 });
  await expect.poll(titles).toEqual([start[1], start[2], start[0]]);
  await page.mouse.move(to.x + to.width / 2, to.y + to.height - 4);
  const landed0 = page.waitForEvent('load');
  await page.mouse.up();
  await landed0;
  // Settled after the page comes back.
  await page.waitForTimeout(450);
  expect(page.url()).toContain('sort=manual');
  await expect.poll(titles).toEqual([start[1], start[2], start[0]]);
  await page.reload();
  await expect.poll(titles).toEqual([start[1], start[2], start[0]]);

  // Into the closed column: it takes that status and steps back.
  const closed = page.locator('.is-col--closed').first();
  const moving = card(start[1]!);
  const a = (await moving.boundingBox())!;
  const b = (await closed.locator('.is-col__head').boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height + 40, { steps: 12 });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height + 44);
  // Its slot already waits in that column while it is carried.
  await expect(closed.locator('.is-cardwrap--carried')).toHaveCount(1);
  const landed1 = page.waitForEvent('load');
  await page.mouse.up();
  await landed1;
  // Settled after the page comes back.
  await page.waitForTimeout(450);
  const done = closed.locator('.is-card', { hasText: start[1]! });
  await expect(done).toBeVisible();
  await expect(done.locator('.is-card__title')).toHaveCSS('text-decoration-line', 'line-through');
  await expect(done.locator('.is-card__title')).toHaveCSS('font-weight', '450');

  // ...and carried back out, it is itself again.
  const c = (await done.boundingBox())!;
  const d = (await first.locator('.is-col__head').boundingBox())!;
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await page.mouse.down();
  await page.mouse.move(d.x + d.width / 2, d.y + d.height + 40, { steps: 12 });
  await page.mouse.move(d.x + d.width / 2, d.y + d.height + 44);
  const landed2 = page.waitForEvent('load');
  await page.mouse.up();
  await landed2;
  // Settled after the page comes back.
  await page.waitForTimeout(450);
  const back = first.locator('.is-card', { hasText: start[1]! });
  await expect(back).toBeVisible();
  await expect(back.locator('.is-card__title')).toHaveCSS('text-decoration-line', 'none');

  // The list (no search, which flattens it): the last of ours carried to the top edge of the
  // first goes before it.
  await page.goto(`${DASHBOARD_PATH}/issues?sort=manual`);
  const ours = new Set(
    (
      await admin.get<{ issues: { id: string }[] }>(`/admin/issues?${search}&status=all`)
    ).issues.map((i) => i.id),
  );
  const rows = () =>
    page
      .locator('tr.is-row')
      .evaluateAll((els) => els.map((el) => el.getAttribute('data-issue-row')))
      .then((ids) => ids.filter((id) => id && ours.has(id)));
  await expect.poll(rows).toHaveLength(3);
  const before = await rows();
  const row = (id: string) => page.locator(`tr[data-issue-row="${id}"]`);
  const r1 = (await row(before[2]!).boundingBox())!;
  await page.mouse.move(r1.x + 300, r1.y + r1.height / 2);
  await page.mouse.down();
  const r0 = (await row(before[0]!).boundingBox())!;
  await page.mouse.move(r0.x + 300, r0.y + 3, { steps: 12 });
  await expect.poll(rows).toEqual([before[2], before[0], before[1]]);
  await expect(page.locator('.drop-into')).toHaveCount(0);
  await page.mouse.move(r0.x + 300, r0.y + 4);
  const landed3 = page.waitForEvent('load');
  await page.mouse.up();
  await landed3;
  // Settled after the page comes back.
  await page.waitForTimeout(450);
  await page.reload();
  await expect.poll(rows).toEqual([before[2], before[0], before[1]]);
});

test('typing # shows a known issue as a purple chip, and @ tags a person', async ({
  admin,
  context,
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'The same box at every size.');
  const stamp = Date.now().toString(36);
  const target = await admin.post<{ key: string }>('/admin/issues', {
    title: `Linked ${stamp}`,
    kind: 'task',
  });
  const mine = await admin.post<{ id: string }>('/admin/issues', {
    title: `Writer ${stamp}`,
    kind: 'task',
  });
  await signInAsAdmin(context);
  const name = `Robin Vale ${stamp}`;
  // A person to tag, added the way Issues settings does.
  await page.goto(`${DASHBOARD_PATH}/issues/settings`);
  await page.request.post(`${new URL(page.url()).origin}${DASHBOARD_PATH}/issues/settings/people`, {
    form: { name, githubLogin: '' },
    headers: { origin: new URL(page.url()).origin },
  });
  await page.goto(`${DASHBOARD_PATH}/issues?issue=${mine.id}`);
  await page.locator('.is-edit--desc summary').click();
  const box = page.locator('.is-edit--desc textarea[name="description"]');
  await box.click();
  await box.pressSequentially(`See #${target.key} and ask @Rob`);
  // The @ list offers the person; picking writes the whole name.
  const option = page.locator('.hw-mentions li', { hasText: name });
  await expect(option).toBeVisible();
  await option.click();
  await expect(box).toHaveValue(`See #${target.key} and ask @${name} `);
  const back = page.locator('.hw-hl__back');
  await expect(back.locator('mark.hw-hl__ref')).toHaveText(`#${target.key}`);
  await expect(back.locator('mark.hw-hl__tag')).toHaveText(`@${name}`);
  await expect(back.locator('mark.hw-hl__ref')).toHaveCSS('color', 'rgb(106, 47, 214)');
  await page.screenshot({ path: 'test-results/oss-typing-chips.png' });
  // Saved, the description shows the link chip and the tag.
  await page.locator('.is-edit--desc button[type="submit"]').first().click();
  const desc = page.locator('.is-panel .is-desc').first();
  await expect(desc.locator(`a[href*="/issues?issue="]`)).toHaveText(`#${target.key}`);
  await expect(desc.locator('a[href^="#person-"]')).toHaveText(`@${name}`);
});
