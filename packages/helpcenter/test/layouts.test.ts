/**
 * The help center layouts (`helpCenter.layout`). Each draws its own home,
 * collection and article pages; classic, the default, draws exactly what the
 * help center always drew.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join as joinPath } from 'node:path';
import type { Db } from '@helpwell/core/db';
import { HELP_CENTER_LAYOUTS, type HelpCenterLayout, SettingsStore } from '@helpwell/core/settings';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  commonProblems,
  createHelpCenter,
  DRAWN_LAYOUTS,
  drawnLayout,
  type HelpCenterHandler,
  neighbours,
  splitCodeSections,
} from '../src/index.js';
import { freshDb } from './helpers/db.js';
import { API_BODY, seedLayoutDemo } from './helpers/layout-fixture.js';

let db: Db;
let store: SettingsStore;

async function helpCenter(layout?: HelpCenterLayout): Promise<HelpCenterHandler> {
  if (layout) await store.update({ helpCenter: { layout } });
  return createHelpCenter({ db, basePath: '/help', apiPath: '/api/helpwell', media: false });
}

async function get(help: HelpCenterHandler, path: string) {
  const response = await help(new Request(`https://acme.test${path}`));
  return { status: response.status, html: await response.text() };
}

beforeEach(async () => {
  db = (await freshDb()).db;
  store = new SettingsStore(db);
  await seedLayoutDemo(db);
});

describe('the layout setting', () => {
  it('defaults to classic, and every layout but classic is drawn', async () => {
    expect((await store.get()).helpCenter.layout).toBe('classic');
    expect(HELP_CENTER_LAYOUTS.map((l) => l.id)).toEqual(['classic', ...DRAWN_LAYOUTS]);
    expect(drawnLayout({ layout: 'classic' })).toBeNull();
    expect(drawnLayout({ layout: 'made-up' })).toBeNull();
    expect(drawnLayout({})).toBeNull();
    expect(drawnLayout({ layout: 'docs' })).toBe('docs');
  });

  it('refuses a layout that does not exist', async () => {
    await expect(
      store.update({ helpCenter: { layout: 'brutalist' as HelpCenterLayout } }),
    ).rejects.toThrow();
  });

  it('leaves the classic pages exactly as they were', async () => {
    const before = await helpCenter();
    const pages = ['/help', '/help/c/billing', '/help/billing/invoices'];
    const classic = await Promise.all(pages.map((p) => get(before, p)));
    const explicit = await helpCenter('classic');
    for (const [index, path] of pages.entries()) {
      const again = await get(explicit, path);
      expect(again.html).toBe(classic[index]!.html);
      expect(again.html).toContain('<body>');
      expect(again.html).not.toContain('hc-l-');
      expect(again.html).not.toContain('.hc-docs');
    }
    expect(classic[0]!.html).toContain('class="hc-hero');
  });
});

describe.each(DRAWN_LAYOUTS)('the %s layout', (layout) => {
  it('draws the home, collection and article pages', async () => {
    const help = await helpCenter(layout);
    for (const path of [
      '/help',
      '/help/c/getting-started',
      '/help/getting-started/create-account',
    ]) {
      const page = await get(help, path);
      expect(page.status, path).toBe(200);
      expect(page.html).toContain(`<body class="hc-l-${layout}">`);
      // The theme still applies: tokens, the scheme switch, the skip link.
      expect(page.html).toContain('--hw-accent');
      expect(page.html).toContain('data-hc-theme');
      expect(page.html).toContain('href="#main"');
      expect(page.html).not.toContain('class="hc-hero hc-hero--');
    }
    const article = await get(help, '/help/getting-started/create-account');
    expect(article.html).toContain('<h1>Create your account</h1>');
    expect(article.html).toContain('id="verify-your-email"');
    expect(article.html).toContain('id="hc-rate"');
    expect(article.html).toContain('aria-label="Breadcrumb"');
  });

  it('keeps reserved collections out of every page', async () => {
    await store.update({ helpCenter: { layout } });
    const { indexCollections, indexArticles } = await import('@helpwell/core/search');
    await indexArticles(db, [
      {
        slug: 'internal/secret',
        collection: 'internal',
        title: 'Secret runbook',
        description: null,
        headings: [],
        status: 'published',
        appliesTo: null,
        order: 0,
        readingMinutes: 1,
        path: 'internal/secret.md',
        updatedAt: new Date(),
        contentHash: 'secret',
        body: 'Hidden.',
      },
    ]);
    await indexCollections(db, [
      {
        id: 'internal',
        title: 'Internal',
        description: null,
        icon: 'folder',
        tint: 'mint',
        order: 9,
        askAgent: false,
        visibility: 'identified',
        articles: [],
      },
    ]);
    const help = await helpCenter();
    for (const path of ['/help', '/help/c/billing', '/help/getting-started/create-account']) {
      expect((await get(help, path)).html).not.toContain('Secret runbook');
    }
  });
});

describe('what each layout draws', () => {
  it('hub: a brand hero with search, topic cards and popular articles', async () => {
    const home = (await get(await helpCenter('hub'), '/help')).html;
    expect(home).toContain('class="hc-hub-hero"');
    expect(home).toContain('role="search"');
    expect(home).toMatch(/class="hc-hub-card"[^>]*href="\/help\/c\/getting-started"/);
    const collection = (await get(await helpCenter('hub'), '/help/c/getting-started')).html;
    expect(collection).toContain('class="hc-band"');
    expect(collection).toContain('class="hc-tiles"');
  });

  it('docs: every article in the sidebar, the current one marked, and previous and next', async () => {
    const help = await helpCenter('docs');
    const page = (await get(help, '/help/getting-started/invite-team')).html;
    expect(page).toContain('<span class="hc-header__label">Docs</span>');
    expect(page).toContain('hc-header-search');
    expect(page).toContain('aria-label="Documentation"');
    for (const title of ['Create your account', 'Download invoices', 'Orders API']) {
      expect(page).toContain(title);
    }
    expect(page).toMatch(/href="\/help\/getting-started\/invite-team" aria-current="page"/);
    expect(page).toMatch(/hc-pager__prev" href="\/help\/getting-started\/create-account"/);
    expect(page).toMatch(/hc-pager__next" href="\/help\/getting-started\/first-project"/);
    // The phone fold and the desktop tree carry the same links.
    expect(page).toContain('<details class="hc-docs__fold">');
    const home = (await get(help, '/help')).html;
    expect(home).toContain('Acme documentation');
    expect(home).toContain('class="hc-docs-sections"');
  });

  it('api: code samples in their own column beside the prose they belong to', async () => {
    const page = (await get(await helpCenter('api'), '/help/api/orders')).html;
    expect(page).toContain('<span class="hc-header__label">API</span>');
    const rows = page.split('class="hc-api-row').slice(1);
    const authenticate = rows.find((row) => row.includes('id="authenticate"'))!;
    expect(authenticate).toContain('<figcaption>bash</figcaption>');
    expect(authenticate).toContain('Bearer sk_test_123');
    const create = rows.find((row) => row.includes('id="create-an-order"'))!;
    expect(create).toContain('<figcaption>js</figcaption>');
    expect(create).toContain('<figcaption>json</figcaption>');
    // Code inside steps stays with its step, in the prose.
    expect(create.split('hc-api-code')[0]).toContain('npm install acme');
    const errors = rows.find((row) => row.includes('id="errors"'))!;
    expect(errors).not.toContain('hc-sample');
    // Heading ids stay unique across the rendered pieces.
    const ids = [...page.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('guide: numbered chapters, a progress track and the next step', async () => {
    const help = await helpCenter('guide');
    const home = (await get(help, '/help')).html;
    expect(home).toContain('class="hc-chapters"');
    expect(home).toContain('4 chapters, 7 steps');
    const page = (await get(help, '/help/getting-started/invite-team')).html;
    expect(page).toContain('Step 2 of 3 in Getting started');
    expect(page).toContain('role="img" aria-label="Step 2 of 3"');
    expect(page).toMatch(/hc-guide-pager__next" href="\/help\/getting-started\/first-project"/);
    const last = (await get(help, '/help/getting-started/first-project')).html;
    expect(last).toContain('Last step in this chapter');
  });

  it('troubleshooting: opens on the problems, with a way to reach a person', async () => {
    await store.update({ product: { supportEmail: 'help@acme.test' } });
    const help = await helpCenter('troubleshooting');
    const home = (await get(help, '/help')).html;
    expect(home).toContain('What is going wrong?');
    const problems = home.split('Common problems')[1]!.split('Browse by topic')[0]!;
    expect(problems).toContain('I cannot sign in');
    expect(problems).toContain('Emails are not arriving');
    expect(problems).not.toContain('Download invoices');
    expect(home).toContain('<details class="hc-problem" open>');
    expect(home).toContain('Still stuck?');
    expect(home).toContain('href="mailto:help@acme.test"');
  });

  it('changelog: the latest updates lead the home page, and sit beside articles', async () => {
    const help = await helpCenter('changelog');
    const home = (await get(help, '/help')).html;
    const latest = home.indexOf('Latest updates');
    expect(latest).toBeGreaterThan(-1);
    expect(latest).toBeLessThan(home.indexOf('Getting started'));
    expect(home.indexOf('Faster search')).toBeLessThan(home.indexOf('Bulk invites'));
    expect(home).toContain('href="/help/changelog/2.2.0"');
    const article = (await get(help, '/help/billing/invoices')).html;
    expect(article).toContain('Recent updates');

    // With the public changelog off, nothing points at it.
    await store.update({ changelog: { publicPage: false } });
    const off = (await get(await helpCenter(), '/help')).html;
    expect(off).not.toContain('Latest updates');
    expect(off).not.toContain('/help/changelog');
  });
});

describe('helpers', () => {
  it('splits an article at its H2s, taking out only top-level code', () => {
    const sections = splitCodeSections(API_BODY);
    expect(sections.map((s) => s.prose.split('\n')[0])).toEqual([
      'Every request is authenticated with a secret key.',
      '## Authenticate',
      '## Create an order',
      '## Errors',
    ]);
    expect(sections[1]!.code.map((c) => c.lang)).toEqual(['bash']);
    expect(sections[2]!.code.map((c) => c.lang)).toEqual(['js', 'json']);
    expect(sections[2]!.prose).toContain('npm install acme');
    expect(splitCodeSections('Just prose.')).toEqual([{ prose: 'Just prose.', code: [] }]);
    // An H2 inside a fence is code, not a section.
    expect(splitCodeSections('```md\n## Not a heading\n```')).toHaveLength(1);
  });

  it('finds neighbours across collections and picks problems by name', () => {
    const nav = [
      { id: 'a', title: 'A', articles: [art('a/1'), art('a/2')] },
      { id: 'known-issues', title: 'Known issues', articles: [art('k/1')] },
    ];
    expect(neighbours(nav, 'a/2')).toEqual({ previous: art('a/1'), next: art('k/1') });
    expect(neighbours(nav, 'missing')).toEqual({ previous: null, next: null });
    expect(commonProblems(nav, [])).toEqual([art('k/1')]);
    expect(commonProblems([nav[0]!], [])).toEqual([art('a/1'), art('a/2')]);
  });
});

function art(slug: string) {
  return { slug, title: slug, description: null, readingMinutes: 1 };
}

/*
 * HELPWELL_LAYOUT_PREVIEWS=<dir> writes every layout's pages to that folder,
 * for looking at them in a browser. Off in ordinary runs.
 */
const previews = process.env.HELPWELL_LAYOUT_PREVIEWS;
describe.runIf(Boolean(previews))('previews', () => {
  it('writes every layout', async () => {
    mkdirSync(previews!, { recursive: true });
    for (const layout of ['classic', ...DRAWN_LAYOUTS] as HelpCenterLayout[]) {
      const help = await helpCenter(layout);
      for (const [name, path] of [
        ['home', '/help'],
        ['collection', '/help/c/getting-started'],
        ['article', layout === 'api' ? '/help/api/orders' : '/help/getting-started/invite-team'],
      ]) {
        writeFileSync(joinPath(previews!, `${layout}-${name}.html`), (await get(help, path!)).html);
      }
    }
  });
});
