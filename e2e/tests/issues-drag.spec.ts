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
  // Near the top of the column, not over the middle of a card (that would nest it).
  await page.mouse.move(d.x + d.width / 2, d.y + d.height + 4, { steps: 12 });
  await page.waitForTimeout(300);
  await page.mouse.move(d.x + d.width / 2, d.y + d.height + 6);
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

test('a column is carried by its title, its header sits on one line, and New issue adds to a column', async ({
  context,
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Phones have no drag.');
  await signInAsAdmin(context);
  await page.setViewportSize({ width: 1800, height: 900 });
  await page.goto(`${DASHBOARD_PATH}/issues?view=board`);
  const order = () =>
    page
      .locator('.is-board .is-col[data-status]')
      .evaluateAll((els) => els.map((el) => el.getAttribute('data-status')));
  await expect.poll(async () => (await order()).length).toBeGreaterThan(2);
  const before = await order();
  const second = page.locator(`.is-col[data-status="${before[1]}"]`);
  const head = second.locator('.is-col__head');

  // The dot, the name and the count share one middle line.
  const middles = await head.evaluate((h) => {
    const mid = (el: Element) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const box = (el.textContent ? range : el).getBoundingClientRect();
      return box.top + box.height / 2;
    };
    return [
      mid(h.querySelector('.is-dot')!),
      mid(h.querySelector('.is-col__name')!),
      mid(h.querySelector('.is-col__count')!),
    ];
  });
  expect(Math.abs(middles[0]! - middles[1]!)).toBeLessThan(1.5);
  expect(Math.abs(middles[1]! - middles[2]!)).toBeLessThan(1.5);

  // Carried by its name to the left of the first column: the slot moves there while carried.
  const name = (await head.locator('.is-col__name').boundingBox())!;
  const first = (await page.locator(`.is-col[data-status="${before[0]}"]`).boundingBox())!;
  await page.mouse.move(name.x + 20, name.y + name.height / 2);
  await page.mouse.down();
  await page.mouse.move(first.x + 30, name.y + 60, { steps: 12 });
  await expect(second).toHaveClass(/is-col--moving/);
  await expect.poll(async () => (await order())[0]).toBe(before[1]);
  const landed = page.waitForEvent('load');
  await page.mouse.up();
  await landed;
  await expect.poll(async () => (await order()).slice(0, 2)).toEqual([before[1], before[0]]);
  // And back, so the other tests see the usual order.
  const back = (await page
    .locator(`.is-col[data-status="${before[0]}"] .is-col__name`)
    .boundingBox())!;
  const firstNow = (await page.locator(`.is-col[data-status="${before[1]}"]`).boundingBox())!;
  await page.mouse.move(back.x + 20, back.y + back.height / 2);
  await page.mouse.down();
  await page.mouse.move(firstNow.x + 30, back.y + 60, { steps: 12 });
  const landed2 = page.waitForEvent('load');
  await page.mouse.up();
  await landed2;
  await expect.poll(order).toEqual(before);

  // New issue at the foot of a column adds it there, and the field opens again for the next one.
  const stamp = Date.now().toString(36);
  const col = page.locator(`.is-col[data-status="${before[1]}"]`);
  await col.getByRole('button', { name: /New issue in/ }).click();
  const field = col.getByRole('textbox', { name: /New issue in/ });
  await expect(field).toBeFocused();
  await field.fill(`Quick ${stamp}`);
  const added = page.waitForEvent('load');
  await field.press('Enter');
  await added;
  await expect(
    page.locator(`.is-col[data-status="${before[1]}"] .is-card`, { hasText: `Quick ${stamp}` }),
  ).toBeVisible();
  await expect(
    page
      .locator(`.is-col[data-status="${before[1]}"]`)
      .getByRole('textbox', { name: /New issue in/ }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator(`.is-col[data-status="${before[1]}"] [data-col-quick]`)).toBeHidden();
  // The Completed column has no tile.
  await expect(page.locator('.is-col:has(.is-role--done) [data-col-new]')).toHaveCount(0);
});

test('a description being typed survives a change of status or assignee', async ({
  admin,
  context,
  page,
}) => {
  const stamp = Date.now().toString(36);
  const made = (await admin.post('/admin/issues', { title: `Keep ${stamp}`, kind: 'task' })) as {
    id: string;
  };
  await signInAsAdmin(context);
  await page.goto(`${DASHBOARD_PATH}/issues?issue=${encodeURIComponent(made.id)}`);
  await page.getByText('Add a description').click();
  const field = page.locator('.is-edit--desc textarea');
  await expect(field).toBeFocused();
  await field.pressSequentially('Half a thought');
  const select = page.locator('[data-issue-status] select');
  const other = await select.evaluate(
    (el) => [...(el as HTMLSelectElement).options].find((o) => !o.selected)!.value,
  );
  const reloaded = page.waitForEvent('load');
  await select.selectOption(other);
  await reloaded;
  // Saved on the way out, or kept as a draft that comes back open: either way, nothing is lost.
  const desc = page.locator('.is-edit--desc');
  await expect
    .poll(
      async () =>
        `${await desc.locator('textarea').inputValue()} ${await desc.locator('summary').textContent()}`,
    )
    .toContain('Half a thought');
  if (await desc.evaluate((d) => (d as HTMLDetailsElement).open))
    await desc.getByRole('button', { name: 'Done' }).click();
  await expect(desc.locator('summary')).toContainText('Half a thought');
  await page.reload();
  await expect(desc).not.toHaveAttribute('open', '');
});

test('the description saves itself while typing and says so', async ({ admin, context, page }) => {
  const stamp = Date.now().toString(36);
  const made = (await admin.post('/admin/issues', { title: `Auto ${stamp}`, kind: 'task' })) as {
    id: string;
  };
  await signInAsAdmin(context);
  await page.goto(`${DASHBOARD_PATH}/issues?issue=${encodeURIComponent(made.id)}`);
  await page.getByText('Add a description').click();
  const field = page.locator('.is-edit--desc textarea');
  await field.pressSequentially('First paragraph');
  const state = page.locator('[data-save-state]');
  await expect(state).toHaveText('Unsaved changes');
  await expect(state).toHaveText('Saved');
  // Still open; on the server already.
  await expect(page.locator('.is-edit--desc')).toHaveAttribute('open', '');
  await page.reload();
  await expect(page.locator('.is-edit--desc summary')).toContainText('First paragraph');
});

test('a card held over another goes in as its sub-issue, and a sub-issue carried out is its own card', async ({
  admin,
  context,
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Phones have no drag.');
  const stamp = Date.now().toString(36);
  for (const n of ['Host', 'Guest'])
    await admin.post('/admin/issues', { title: `Nest ${stamp} ${n}`, kind: 'task' });
  await signInAsAdmin(context);
  await page.setViewportSize({ width: 1800, height: 900 });
  // No search: a search lists matching sub-issues as cards of their own.
  await page.goto(`${DASHBOARD_PATH}/issues?view=board`);
  const wrap = (t: string) =>
    page
      .locator('[data-card]')
      .filter({ has: page.locator('.is-card__title', { hasText: `Nest ${stamp} ${t}` }) });
  await expect(wrap('Host')).toHaveCount(1);
  await expect(wrap('Guest')).toHaveCount(1);

  // Held over the middle of Host: Host is marked, and the drop nests Guest in it.
  const g = (await wrap('Guest').boundingBox())!;
  const h = (await wrap('Host').boundingBox())!;
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await page.mouse.down();
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2, { steps: 12 });
  await page.waitForTimeout(300);
  const hb = (await wrap('Host').boundingBox())!;
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  // It pulses for a second first, then lights up as the place it goes into.
  await expect(wrap('Host')).toHaveClass(/is-cardwrap--wait/);
  await expect(wrap('Host')).not.toHaveClass(/is-cardwrap--into/);
  await expect(wrap('Host')).toHaveClass(/is-cardwrap--into/, { timeout: 2000 });
  const landed = page.waitForEvent('load');
  await page.mouse.up();
  await landed;
  await expect(wrap('Guest')).toHaveCount(0);
  const host = wrap('Host');
  const sub = host.locator('.is-card__sub', { hasText: 'Guest' });
  // It was just nested into, so its sub-issues show.
  await expect(sub).toBeVisible();

  // The sub-issue carried out below Host: it is its own card again.
  const s = (await sub.boundingBox())!;
  await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2);
  await page.mouse.down();
  const below = (await host.boundingBox())!;
  await page.mouse.move(below.x + below.width / 2, below.y + below.height + 60, { steps: 12 });
  await page.waitForTimeout(300);
  await page.mouse.move(below.x + below.width / 2, below.y + below.height + 64);
  const out = page.waitForEvent('load');
  await page.mouse.up();
  await out;
  await expect(wrap('Guest')).toHaveCount(1);
  await expect(host.locator('[data-card-subs]')).toHaveCount(0);
});

test('a sub-issue is made a parent issue from its Part of line', async ({
  admin,
  context,
  page,
}) => {
  const stamp = Date.now().toString(36);
  const host = (await admin.post('/admin/issues', { title: `Up ${stamp} host`, kind: 'task' })) as {
    id: string;
  };
  const sub = (await admin.post('/admin/issues', {
    title: `Up ${stamp} sub`,
    kind: 'task',
    parentId: host.id,
  })) as { id: string };
  await signInAsAdmin(context);
  await page.goto(`${DASHBOARD_PATH}/issues?issue=${encodeURIComponent(sub.id)}`);
  const line = page.locator('.is-partof');
  await expect(line).toContainText(`Up ${stamp} host`);
  await line.hover();
  await line.getByRole('button', { name: 'Make parent issue' }).click();
  await expect(page.locator('.is-partof')).toHaveCount(0);
  const after = await admin.get<{ parent: unknown }>(`/admin/issues/${sub.id}`);
  expect(after.parent).toBeNull();
});
