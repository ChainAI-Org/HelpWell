import { type Db, schema } from '@helpwell/core/db';
import { cloudOffersState } from '@helpwell/core/repos';
import { SettingsStore } from '@helpwell/core/settings';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDashboard, type DashboardConfig, type DashboardHandler } from '../src/index.js';
import { freshDb } from './helpers/db.js';

const ORIGIN = 'http://localhost';
const BASE = '/admin/helpwell';

let db: Db;
let dashboard: DashboardHandler;
let updatesFetch: ReturnType<typeof vi.fn>;

function make(extra: Partial<DashboardConfig> = {}): DashboardHandler {
  return createDashboard({
    db,
    basePath: BASE,
    apiPath: '/api/helpwell',
    isAdmin: (request) => request.headers.get('x-admin') === 'yes',
    updatesFetch: updatesFetch as unknown as typeof fetch,
    ...extra,
  });
}

const get = (path: string, handler = dashboard) =>
  handler(new Request(`${ORIGIN}${BASE}${path}`, { headers: { 'x-admin': 'yes' } }));
const body = async (path: string, handler = dashboard) => (await get(path, handler)).text();
const post = (path: string, fields: Record<string, string>) =>
  dashboard(
    new Request(`${ORIGIN}${BASE}${path}`, {
      method: 'POST',
      headers: { 'x-admin': 'yes', 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(fields),
    }),
  );

beforeEach(async () => {
  db = (await freshDb()).db;
  updatesFetch = vi.fn(async () => new Response('{"ok":true}', { status: 200 }));
  dashboard = make();
  await new SettingsStore(db).update({ product: { name: 'Acme' } });
});

describe('HelpWell Cloud previews', () => {
  it('lists Cloud features in the rail, locked, with an Upgrade link tagged for this install', async () => {
    const page = await body('/reports');
    expect(page).toContain('HelpWell Cloud');
    for (const key of ['live-chat', 'email', 'journeys', 'enrichment', 'replays'])
      expect(page).toContain(`${BASE}/cloud/${key}`);
    expect(page).toContain('db-nav__lock');
    expect(page).toContain(
      'https://app.helpwell.ai/signup?utm_source=helpwell-oss&amp;utm_medium=dashboard-rail&amp;utm_campaign=oss-upgrade&amp;utm_content=rail-upgrade',
    );
  });

  it('opens a preview with a Start Cloud trial button, and no page for an unknown feature', async () => {
    const response = await get('/cloud/live-chat');
    expect(response.status).toBe(200);
    const page = await response.text();
    expect(page).toContain('Start Cloud trial');
    expect(page).toContain(
      'utm_medium=dashboard-preview&amp;utm_campaign=oss-upgrade&amp;utm_content=live-chat',
    );
    expect(page).toContain('/cloud/live-chat" aria-current="page"');
    expect(page).not.toMatch(/card required/i);
    expect((await get('/cloud/nope')).status).toBe(404);
  });

  it('hides everything in one click and brings it back from Settings', async () => {
    await post('/cloud', { action: 'hide' });
    expect(await body('/reports')).not.toContain('/cloud/live-chat');
    expect(await body('/home')).not.toContain('id="db-cloudcard-title"');
    const settings = await body('/settings');
    expect(settings).toContain('Show Cloud in the menu');
    await post('/cloud', { action: 'show', back: 'settings' });
    expect(await body('/reports')).toContain('/cloud/live-chat');
  });

  it('puts the Get set up card away on its own', async () => {
    expect(await body('/home')).toContain('id="db-cloudcard-title"');
    await post('/cloud', { action: 'card-hide' });
    expect(await body('/home')).not.toContain('id="db-cloudcard-title"');
    expect(await body('/reports')).toContain('/cloud/live-chat');
  });

  it('sends nothing until someone types an address and signs up', async () => {
    await body('/home');
    await body('/cloud/journeys');
    expect(updatesFetch).not.toHaveBeenCalled();

    const response = await post('/cloud', { action: 'subscribe', email: 'dev@acme.com' });
    expect(response.headers.get('location')).toContain('/home?updates=ok');
    expect(updatesFetch).toHaveBeenCalledTimes(1);
    const [url, init] = updatesFetch.mock.calls[0]!;
    expect(url).toBe('https://app.helpwell.ai/oss/updates');
    expect(JSON.parse(String(init.body))).toMatchObject({
      email: 'dev@acme.com',
      source: 'dashboard',
    });
    expect((await cloudOffersState(db)).subscribedAt).not.toBeNull();
    expect(await body('/home')).toContain('on the list');
  });

  it('says so when the address is wrong or HelpWell cannot be reached', async () => {
    const bad = await post('/cloud', { action: 'subscribe', email: 'not an email' });
    expect(bad.headers.get('location')).toContain('updates=invalid');
    expect(updatesFetch).not.toHaveBeenCalled();

    updatesFetch.mockImplementationOnce(async () => {
      throw new Error('offline');
    });
    const down = await post('/cloud', { action: 'subscribe', email: 'dev@acme.com' });
    expect(down.headers.get('location')).toContain('updates=unavailable');
    expect((await cloudOffersState(db)).subscribedAt).toBeNull();
    expect(await body('/home?updates=unavailable')).toContain('couldn’t reach HelpWell');
  });

  it('notes live chat on a conversation the AI left unresolved, and not on a resolved one', async () => {
    await db.insert(schema.conversations).values([
      { id: 'cnv_open', status: 'unresolved', messageCount: 1 },
      { id: 'cnv_done', status: 'resolved', messageCount: 1 },
    ]);
    expect(await body('/conversations/cnv_open')).toContain('Want to answer this one yourself?');
    expect(await body('/conversations/cnv_done')).not.toContain(
      'Want to answer this one yourself?',
    );
  });

  it('is off for a host that turns it off, and for an embedded dashboard', async () => {
    for (const handler of [make({ cloudOffers: false }), make({ embedded: true })]) {
      expect(await body('/reports', handler)).not.toContain('/cloud/live-chat');
      expect(await body('/home', handler)).not.toContain('id="db-cloudcard-title"');
      expect(await body('/settings', handler)).not.toContain('db-card db-cloudset');
      expect((await get('/cloud/live-chat', handler)).status).toBe(404);
    }
  });
});
