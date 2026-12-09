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
const idFrom = (response: Response) => {
  const params = new URL(response.headers.get('location') ?? '', 'http://localhost').searchParams;
  // A new issue lands on the list (`arrive`); Combine opens the new one (`issue`).
  return params.get('issue') ?? params.get('arrive') ?? '';
};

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
    // A new issue is not opened: it lands on the list.
    expect(created.headers.get('location')).toMatch(/\/issues\?arrive=[^&]+&notice=created$/);
    const list = await page('/issues');
    expect(list).toContain('ACME-1');
    expect(list).toContain('Export spins forever');
    // The tools sit in the title row, with the settings gear and no tabs.
    expect(list).toContain('class="is-tools"');
    expect(list).toContain('aria-label="Issue settings"');
    expect(list).not.toContain('<nav class="db-pagetabs"');
    // Only a name is needed; the form says so on Description.
    expect(await page('/issues/new')).toContain(
      'Description <span class="db-field__opt">(optional)</span>',
    );
    const board = await page('/issues?view=board');
    expect(board).toContain('is-board');
    expect(board).toContain('Dark mode');
    const fromBoard = await request('/issues/new', { title: 'Typo', kind: 'task', view: 'board' });
    expect(fromBoard.headers.get('location')).toContain('/issues?view=board&arrive=');
    const settings = await page('/issues/settings');
    expect(settings).toContain('Issue settings');
    expect(settings).toContain('aria-label="Close settings"');
    // The panel edits the name and description in place, with no Edit button.
    const panel = await page(`/issues?issue=${idFrom(created)}`);
    expect(panel).toContain('<span class="db-sr">Edit the name</span>');
    expect(panel).toContain('<span class="is-desc__add">Add a description</span>');
    expect(panel).not.toContain('class="is-link">Edit<');
  });

  it('filters by page, type and status from one menu, with chips that remove each', async () => {
    await request('/issues/new', { title: 'Dark mode', kind: 'feature' });
    const list = await page('/issues?kind=feature&status=closed');
    expect(list).toContain('class="is-filter__n">2<');
    expect(list).toMatch(/class="is-chip"[^>]*aria-label="Remove Type: Feature request"/);
    expect(list).toMatch(/href="[^"]*\/issues\?status=closed"[^>]*aria-label="Remove Type/);
    expect(list).toContain('No issues match');
  });

  it('keeps comments and History in the panel, and Ignore adds the Ignored column', async () => {
    const id = idFrom(await request('/issues/new', { title: 'Pay fails', kind: 'bug' }));
    await request('/issues/settings/people', { name: 'Ada Park', githubLogin: 'adapark' });
    const commented = await request(`/issues/${id}`, {
      action: 'comment',
      body: 'Seen on Safari, see #ACME-1',
      author: 'Ada Park',
      back: `${BASE}/issues?issue=${id}`,
    });
    expect(commented.headers.get('location')).toContain('notice=commented');
    await request(`/issues/${id}`, { action: 'update', statusId: 'planned' });
    let panel = await page(`/issues?issue=${id}`);
    expect(panel).toContain('Seen on Safari');
    expect(panel).toContain('moved it from To review to Planned');
    expect(panel.indexOf('moved it from')).toBeLessThan(panel.indexOf('Seen on Safari'));
    expect(panel).toContain('name="author"');
    const ignored = await request(`/issues/${id}`, {
      action: 'ignore',
      back: `${BASE}/issues?issue=${id}`,
    });
    expect(ignored.headers.get('location')).toContain('notice=ignored');
    panel = await page(`/issues?issue=${id}`);
    expect(panel).toContain('moved it from Planned to Ignored');
    expect((await listIssueStatuses(db)).at(-1)?.name).toBe('Ignored');
  });

  it('completes and reopens from the card check, and copying for an agent starts the issue', async () => {
    const id = idFrom(await request('/issues/new', { title: 'Retry webhooks', kind: 'task' }));
    const board = await page('/issues?view=board');
    expect(board).toContain('class="is-done"');
    expect(board).toContain('Completed</span>');
    expect(board).toContain('Working</span>');
    await request(`/issues/${id}`, { action: 'complete', back: `${BASE}/issues?view=board` });
    expect((await getIssue(db, id, { prefix: 'ACME' }))?.status.name).toBe('Closed');
    // The Completed column shows on the open board, with what was just closed.
    expect(await page('/issues?view=board')).toMatch(/data-card="[^"]+"[^>]*>|is-cardwrap--done/);
    await request(`/issues/${id}`, { action: 'complete', back: `${BASE}/issues?view=board` });
    expect((await getIssue(db, id, { prefix: 'ACME' }))?.status.name).toBe('To review');
    const started = await request(`/issues/${id}`, { action: 'start', json: '1' });
    expect(await started.json()).toMatchObject({ moved: true, status: { name: 'In progress' } });
    const panel = await page(`/issues?issue=${id}`);
    expect(panel).toContain('data-issue-start=');
    expect(panel).toContain('to &quot;Testing&quot; with update_issue');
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
