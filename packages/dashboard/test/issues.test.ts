/**
 * The Issues screens through the real handler: adding issues by form, the
 * list and the board, combining two into sub-issues, # links in a
 * description, and people with GitHub usernames in settings.
 */

import type { Db } from '@helpwell/core/db';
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

  it('keeps people with their GitHub usernames and assigns to them', async () => {
    await request('/issues/settings/people', { name: 'Ada Park', githubLogin: '@adapark' });
    const settings = await page('/issues/settings');
    expect(settings).toContain('value="adapark"');
    const list = await page('/issues/new');
    expect(list).toContain('Ada Park');
  });
});
