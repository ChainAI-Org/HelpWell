/**
 * The Issues screens through the real handler: adding issues by form, the
 * list and the board, combining two into sub-issues, # links in a
 * description, and people with GitHub usernames in settings.
 */

import type { Db } from '@helpwell/core/db';
import { getIssue, listIssueStatuses } from '@helpwell/core/repos';
import { SettingsStore } from '@helpwell/core/settings';
import { beforeEach, describe, expect, it } from 'vitest';
import { createDashboard, type DashboardHandler } from '../src/index.js';
import { freshDb } from './helpers/db.js';

const BASE = '/admin/helpwell';
let db: Db;
let dashboard: DashboardHandler;

const request = (path: string, fields?: Record<string, string | string[]>) => {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(fields ?? {}))
    for (const one of [value].flat()) body.append(key, one);
  return dashboard(
    new Request(`http://localhost${BASE}${path}`, {
      method: fields ? 'POST' : 'GET',
      headers: {
        'x-admin': 'yes',
        ...(fields ? { 'content-type': 'application/x-www-form-urlencoded' } : {}),
      },
      ...(fields ? { body } : {}),
    }),
  );
};
const page = async (path: string) => (await request(path)).text();
const idFrom = (response: Response) =>
  new URL(response.headers.get('location') ?? '', 'http://localhost').searchParams.get('issue') ??
  '';

beforeEach(async () => {
  db = (await freshDb()).db;
  dashboard = createDashboard({
    db,
    basePath: BASE,
    apiPath: '/api/helpwell',
    isAdmin: (r) => r.headers.get('x-admin') === 'yes',
  });
  await new SettingsStore(db).update({ issues: { keyPrefix: 'ACME' } });
});

describe('Issues screens', () => {
  it('adds issues, lists them and shows them on the board', async () => {
    const created = await request('/issues/new', { title: 'Export spins forever', kind: 'bug' });
    expect(created.status).toBe(303);
    await request('/issues/new', { title: 'Dark mode', kind: 'feature', statusId: 'planned' });
    const list = await page('/issues');
    expect(list).toContain('ACME-1');
    expect(list).toContain('Export spins forever');
    expect(list).toContain('aria-current="page">Issues<');
    const board = await page('/issues?view=board');
    expect(board).toContain('is-board');
    expect(board).toContain('Dark mode');
    // The new-issue page opens only the Issues tab.
    const fresh = await page('/issues/new');
    const tabs = fresh.match(/<nav class="db-pagetabs"[\s\S]*?<\/nav>/)?.[0] ?? '';
    expect(tabs.match(/aria-current="page"/g)?.length).toBe(1);
  });

  it('combines two issues into sub-issues and links keys in the description', async () => {
    const a = idFrom(await request('/issues/new', { title: 'Export slow', kind: 'bug' }));
    const b = idFrom(await request('/issues/new', { title: 'Export times out', kind: 'bug' }));
    const combined = await request('/issues/bulk', {
      ids: [a, b],
      action: 'combine',
      title: 'CSV export fails',
      kind: 'bug',
    });
    const parent = idFrom(combined);
    await request(`/issues/${parent}`, { action: 'update', description: 'See #ACME-1.' });
    const panel = await page(`/issues?issue=${parent}`);
    expect(panel).toContain('CSV export fails');
    expect(panel).toContain('Export times out');
    expect(panel).toMatch(/href="[^"]*\/issues\?issue=[^"]*"[^>]*>#ACME-1</);
    expect(await page('/issues')).toContain('2 sub-issues');
  });

  it('keeps a dragged order and remembers "Your order", with sub-issues under their issue', async () => {
    const a = idFrom(await request('/issues/new', { title: 'Alpha', kind: 'bug' }));
    const b = idFrom(await request('/issues/new', { title: 'Beta', kind: 'bug' }));
    const c = idFrom(await request('/issues/new', { title: 'Gamma', kind: 'bug' }));
    const moved = await request('/issues/order', { ids: [c, a, b], moved: c });
    expect(moved.headers.get('location')).toContain('sort=manual');
    // Nested by a drop onto Alpha.
    await request('/issues/order', { ids: [b], parentId: a, moved: b });
    const remembered = await dashboard(
      new Request(`http://localhost${BASE}/issues`, {
        headers: { 'x-admin': 'yes', cookie: 'hw_issue_sort=manual' },
      }),
    );
    const list = await remembered.text();
    expect(list).toMatch(/<option value="manual" selected/);
    expect(list.indexOf('Gamma')).toBeLessThan(list.indexOf('Alpha'));
    expect(list).toMatch(new RegExp(`data-issue-row="${b}" data-parent="${a}" hidden`));
    expect(list).toContain(`data-issue-expand="${a}"`);
    expect(list).toContain('draggable="true"');
  });

  it('opens a calmer panel: coding agent, add a sub-issue new or existing, the rest under More', async () => {
    const parent = idFrom(await request('/issues/new', { title: 'Checkout fails', kind: 'bug' }));
    const other = idFrom(
      await request('/issues/new', { title: 'Card declined twice', kind: 'bug' }),
    );
    const panel = await page(`/issues?issue=${parent}`);
    expect(panel).toContain('Copy for coding agent');
    expect(panel).toContain('read_issue');
    expect(panel).toContain('Add an existing issue');
    expect(panel).toContain('data-issue-find data-free');
    expect(panel).toMatch(/class="is-more"[\s\S]*Merge duplicates[\s\S]*Ignore/);
    // Attaching an existing issue by its ID.
    await request(`/issues/${parent}`, { action: 'sub', title: '#ACME-2' });
    const after = await page(`/issues?issue=${parent}`);
    expect(after).toContain('0 of 1 done');
    expect(after).toContain('Card declined twice');
    expect(other).toBeTruthy();
  });

  it('edits board columns in place and comes back to the board', async () => {
    await request('/issues/new', { title: 'Export spins forever', kind: 'bug' });
    const board = await page('/issues?view=board');
    expect(board).toContain('data-col-name');
    expect(board).toContain('Add column');
    expect(board).toContain('id="is-cols"');
    const before = await listIssueStatuses(db);
    const fields: Record<string, string[]> = { id: [], name: [], color: [], closed: [] };
    // Rename and recolor the first column, and move the last open one to the front.
    const open = before.filter((s) => !s.closed);
    const order = [open.at(-1)!, ...before.filter((s) => s !== open.at(-1))];
    order.forEach((s, i) => {
      fields.id!.push(s.id);
      fields.name!.push(s.id === before[0]!.id ? 'Inbox' : s.name);
      fields.color!.push(s.id === before[0]!.id ? 'teal' : s.color);
      if (s.closed) fields.closed!.push(String(i));
    });
    const saved = await request('/issues/settings/statuses', {
      ...fields,
      back: `${BASE}/issues?view=board`,
    });
    expect(saved.status).toBe(303);
    expect(saved.headers.get('location')).toBe(`${BASE}/issues?view=board&notice=columns`);
    const after = await listIssueStatuses(db);
    expect(after[0]!.id).toBe(open.at(-1)!.id);
    expect(after.find((s) => s.id === before[0]!.id)).toMatchObject({
      name: 'Inbox',
      color: 'teal',
    });
    expect(await page('/issues?view=board&notice=columns')).toContain('Board saved.');
    // Somewhere else to go back to is refused: it goes to settings.
    const elsewhere = await request('/issues/settings/statuses', {
      ...fields,
      back: 'https://evil.example/',
    });
    expect(elsewhere.headers.get('location')).toContain('/issues/settings?notice=statuses');
  });

  it('takes an estimate as a number and a unit, and shows it back', async () => {
    const id = idFrom(
      await request('/issues/new', {
        title: 'Retry webhooks',
        kind: 'task',
        estimateAmount: '3',
        estimateUnit: 'days',
      }),
    );
    expect((await getIssue(db, id, { prefix: 'ACME' }))?.estimate).toBe('3 days');
    await request(`/issues/${id}`, {
      action: 'update',
      estimateAmount: '1',
      estimateUnit: 'points',
    });
    expect((await getIssue(db, id, { prefix: 'ACME' }))?.estimate).toBe('1 point');
    const panel = await page(`/issues?issue=${id}`);
    expect(panel).toContain('name="estimateAmount"');
    expect(panel).toMatch(/<option value="points" selected>Points<\/option>/);
    await request(`/issues/${id}`, {
      action: 'update',
      estimateAmount: '',
      estimateUnit: 'points',
    });
    expect((await getIssue(db, id, { prefix: 'ACME' }))?.estimate).toBeNull();
  });

  it('keeps people with their GitHub usernames and assigns to them', async () => {
    await request('/issues/settings/people', { name: 'Ada Park', githubLogin: '@adapark' });
    const settings = await page('/issues/settings');
    expect(settings).toContain('value="adapark"');
    const list = await page('/issues/new');
    expect(list).toContain('Ada Park');
  });
});
