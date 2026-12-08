/**
 * Drafts waiting: the panel that counts them by collection, the review that walks them one by
 * one, and Publish all, streamed as progress or posted without the script. Publishing saves
 * through the host's `writeArticle` hook and re-indexes, exactly like the editor's Save.
 */

import { parseArticle } from '@helpwell/core/content';
import type { Db } from '@helpwell/core/db';
import { indexArticles, indexCollections } from '@helpwell/core/search';
import { SettingsStore } from '@helpwell/core/settings';
import { beforeEach, describe, expect, it } from 'vitest';
import { createDashboard, type DashboardHandler } from '../src/index.js';
import { freshDb } from './helpers/db.js';

const ORIGIN = 'http://localhost';
const BASE = '/admin/helpwell';

const draft = (title: string, body: string) =>
  `---\ntitle: ${title}\ndescription: About ${title.toLowerCase()}.\nstatus: draft\n---\n\n${body}\n`;

let db: Db;
let written: Map<string, string>;
let dashboard: DashboardHandler;

function mount(writeArticle?: (path: string, markdown: string) => void): DashboardHandler {
  return createDashboard({
    db,
    basePath: BASE,
    apiPath: '/api/helpwell',
    isAdmin: (request) => request.headers.get('x-admin') === 'yes',
    docsDir: 'docs',
    writeArticle,
    env: {},
  });
}

const get = (path: string, handler = dashboard) =>
  handler(new Request(`${ORIGIN}${BASE}${path}`, { headers: { 'x-admin': 'yes' } }));

const post = (
  path: string,
  fields: Record<string, string> | URLSearchParams,
  headers: Record<string, string> = {},
  handler = dashboard,
) =>
  handler(
    new Request(`${ORIGIN}${BASE}${path}`, {
      method: 'POST',
      headers: {
        'x-admin': 'yes',
        origin: ORIGIN,
        'content-type': 'application/x-www-form-urlencoded',
        ...headers,
      },
      body: fields instanceof URLSearchParams ? fields : new URLSearchParams(fields),
    }),
  );

beforeEach(async () => {
  db = (await freshDb()).db;
  await new SettingsStore(db).update({ product: { name: 'Acme' } });
  written = new Map();
  dashboard = mount((path, markdown) => {
    written.set(path, markdown);
  });
  await indexArticles(db, [
    parseArticle(draft('Exporting invoices', 'Press **Export** on Billing.'), {
      collection: 'billing',
      file: 'exporting-invoices.md',
    }),
    parseArticle(draft('Changing your plan', 'Upgrades take effect now.'), {
      collection: 'billing',
      file: 'changing-your-plan.md',
    }),
    parseArticle(draft('Inviting teammates', ''), {
      collection: 'team',
      file: 'inviting-teammates.md',
    }),
    parseArticle('---\ntitle: Welcome\nstatus: published\n---\n\nHello and welcome.\n', {
      collection: 'getting-started',
      file: 'welcome.md',
    }),
  ]);
  const collection = (id: string, title: string) => ({
    id,
    title,
    description: null,
    icon: 'book-open',
    tint: 'lavender' as const,
    order: 1,
    askAgent: true,
    visibility: 'public' as const,
    articles: [],
  });
  await indexCollections(db, [
    collection('billing', 'Billing'),
    collection('team', 'Team'),
    collection('getting-started', 'Getting started'),
  ]);
});

const statusOf = (path: string) => /status: (\w+)/.exec(written.get(path) ?? '')?.[1];

describe('the drafts panel', () => {
  it('counts the drafts by collection, with Review one by one and Publish all', async () => {
    const page = await (await get('/knowledge')).text();
    expect(page).toContain('3 drafts waiting to publish');
    expect(page).toMatch(/<span>Billing<\/span><b>2<\/b>/);
    expect(page).toMatch(/<span>Team<\/span><b>1<\/b>/);
    expect(page).toContain(`href="${BASE}/knowledge/_review"`);
    expect(page).toContain('Publish all 3');
    expect(page).toContain('data-publish-all');
    expect(page).toMatch(/_assets\/publish-all\.[0-9a-f]{12}\.js/);
  });

  it('is not there when nothing is waiting, or for someone who cannot edit content', async () => {
    const limited = createDashboard({
      db,
      basePath: BASE,
      apiPath: '/api/helpwell',
      isAdmin: () => true,
      access: () => ({ content: false, configure: false }),
      env: {},
    } as Parameters<typeof createDashboard>[0]);
    expect(await (await get('/knowledge', limited)).text()).not.toContain('waiting to publish');
    expect((await post('/knowledge/_publish-all', {}, {}, limited)).status).toBe(403);
  });
});

describe('reviewing drafts one by one', () => {
  it('shows the first draft as visitors will read it, and where it is in the list', async () => {
    const page = await (await get('/knowledge/_review')).text();
    expect(page).toContain('Draft 1 of 3');
    expect(page).toContain('Billing');
    expect(page).toContain('Changing your plan');
    expect(page).toContain('Upgrades take effect now.');
    expect(page).toContain('Publish and next');
  });

  it('publishes through the hook and moves on to the next draft', async () => {
    const response = await post('/knowledge/_review', {
      slug: 'billing/changing-your-plan',
      action: 'publish',
    });
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe(`${BASE}/knowledge/_review?published=1`);
    expect(statusOf('billing/changing-your-plan.md')).toBe('published');
    const next = await (await get('/knowledge/_review?published=1')).text();
    expect(next).toContain('Draft 1 of 2');
    expect(next).toContain('Exporting invoices');
  });

  it('skips a draft without touching it, and offers no Publish for an empty one', async () => {
    const page = await (
      await get(
        '/knowledge/_review?skip=billing/changing-your-plan&skip=billing/exporting-invoices',
      )
    ).text();
    expect(page).toContain('Draft 3 of 3');
    expect(page).toContain('Nothing is written in this draft yet');
    expect(page).not.toContain('Publish and next');
    expect(written.size).toBe(0);
  });

  it('says when every draft is done', async () => {
    const page = await (
      await get(
        '/knowledge/_review?skip=billing/changing-your-plan&skip=billing/exporting-invoices&skip=team/inviting-teammates',
      )
    ).text();
    expect(page).toContain('That is every draft for now');
  });
});

describe('Publish all', () => {
  it('without the script: publishes every written draft, keeps the empty one, says how many', async () => {
    const response = await post('/knowledge/_publish-all', {});
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe(
      `${BASE}/knowledge?status=published&published=2&skipped=1`,
    );
    expect(statusOf('billing/changing-your-plan.md')).toBe('published');
    expect(statusOf('billing/exporting-invoices.md')).toBe('published');
    expect(written.has('team/inviting-teammates.md')).toBe(false);
    const page = await (await get('/knowledge?status=published&published=2&skipped=1')).text();
    expect(page).toContain('Published 2 articles. 1 draft stayed a draft');
    expect(page).toContain('1 draft waiting to publish');
  });

  it('with the script: one progress line per draft, then what happened', async () => {
    const response = await post('/knowledge/_publish-all', {}, { accept: 'application/x-ndjson' });
    expect(response.headers.get('content-type')).toContain('application/x-ndjson');
    const lines = (await response.text())
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    expect(lines.filter((l) => l.type === 'progress').map((l) => [l.index, l.total])).toEqual([
      [0, 3],
      [1, 3],
      [2, 3],
    ]);
    const done = lines.at(-1);
    expect(done.type).toBe('done');
    expect(done.published).toBe(2);
    expect(done.skipped).toEqual([
      { title: 'Inviting teammates', reason: 'Nothing is written in it yet.' },
    ]);
    expect(done.location).toBe(`${BASE}/knowledge?status=published&published=2&skipped=1`);
  });

  it('publishes nothing and says why when this install cannot save files', async () => {
    const bare = mount();
    const response = await post('/knowledge/_publish-all', {}, {}, bare);
    expect(response.headers.get('location')).toBe(
      `${BASE}/knowledge?status=draft&published=0&skipped=3`,
    );
    expect(written.size).toBe(0);
  });
});

describe('a host that reviews drafts its own way', () => {
  it('turns the panel, the review and Publish all off', async () => {
    const off = createDashboard({
      db,
      basePath: BASE,
      apiPath: '/api/helpwell',
      isAdmin: () => true,
      draftReview: false,
      writeArticle: (path: string, markdown: string) => {
        written.set(path, markdown);
      },
      env: {},
    });
    expect(await (await get('/knowledge', off)).text()).not.toContain('waiting to publish');
    expect((await post('/knowledge/_publish-all', {}, {}, off)).status).not.toBe(303);
    expect(written.size).toBe(0);
  });
});
