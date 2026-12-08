/**
 * The help center themes (`helpCenter.design`): named designs drawn over the
 * layouts. Each must render every page in its own type and neutrals while
 * keeping the brand's colour and logo, and a help center without one must be
 * drawn exactly as it was.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join as joinPath } from 'node:path';
import type { Db } from '@helpwell/core/db';
import {
  HELP_CENTER_THEMES,
  type HelpCenterThemeSpec,
  SettingsStore,
} from '@helpwell/core/settings';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyTheme,
  createHelpCenter,
  type HelpCenterHandler,
  type SiteContext,
  themeFontFamilies,
  themeStyles,
} from '../src/index.js';
import { freshDb } from './helpers/db.js';
import { seedLayoutDemo } from './helpers/layout-fixture.js';

let db: Db;
let store: SettingsStore;

const BRAND = '#0F7B6C';

async function themed(theme: HelpCenterThemeSpec | null): Promise<HelpCenterHandler> {
  await store.update({
    helpCenter: theme
      ? { design: theme.id, layout: theme.layout, theme: { accent: BRAND } }
      : { design: null, theme: { accent: BRAND } },
  });
  return createHelpCenter({ db, basePath: '/help', apiPath: '/api/helpwell', media: false });
}

async function get(help: HelpCenterHandler, path: string) {
  const response = await help(new Request(`https://acme.test${path}`));
  return { status: response.status, html: await response.text() };
}

function articlePath(theme: HelpCenterThemeSpec): string {
  return theme.layout === 'api' ? '/help/api/orders' : '/help/getting-started/invite-team';
}

beforeEach(async () => {
  db = (await freshDb()).db;
  store = new SettingsStore(db);
  await seedLayoutDemo(db);
});

describe('the design setting', () => {
  it('defaults to none, and keeps the pages exactly as they were', async () => {
    expect((await store.get()).helpCenter.design).toBeNull();
    const before = await createHelpCenter({ db, basePath: '/help', media: false });
    const pages = ['/help', '/help/c/billing', '/help/billing/invoices'];
    const plain = await Promise.all(pages.map((p) => get(before, p)));
    await store.update({ helpCenter: { design: null } });
    const after = await createHelpCenter({ db, basePath: '/help', media: false });
    for (const [index, path] of pages.entries()) {
      const again = await get(after, path);
      expect(again.html).toBe(plain[index]!.html);
      expect(again.html).not.toContain('data-hc-design');
      expect(again.html).not.toContain('theme: ');
      expect(again.html).not.toContain('Newsreader');
    }
  });

  it('forgets a theme id it does not know rather than failing', async () => {
    await store.update({ helpCenter: { design: 'no-such-theme' as never } });
    expect((await store.get()).helpCenter.design).toBeNull();
  });

  it('a site without a theme is left as it is', () => {
    const site = { design: null, font: 'Plus Jakarta Sans', hero: 'glow' } as SiteContext;
    expect(applyTheme(site)).toBe(site);
  });
});

describe.each(HELP_CENTER_THEMES.map((theme) => [theme.id, theme] as const))(
  'the %s theme',
  (_id, theme) => {
    it('draws the home, collection and article pages in its own design', async () => {
      const help = await themed(theme);
      for (const path of ['/help', '/help/c/getting-started', articlePath(theme)]) {
        const page = await get(help, path);
        expect(page.status, path).toBe(200);
        expect(page.html).toContain(`data-hc-design="${theme.id}"`);
        expect(page.html).toContain(`theme: ${theme.id}`);
        expect(page.html).toContain(
          theme.layout === 'classic' ? '<body>' : `<body class="hc-l-${theme.layout}">`,
        );
        // The brand's own colour leads the theme's.
        expect(page.html).toContain(`--hc-brand: ${BRAND}`);
        // The theme's faces, declared from the help center's own font route.
        expect(page.html).toContain(`--hc-font: ${JSON.stringify(theme.type.body)}`);
        for (const family of themeFontFamilies(theme)) {
          expect(page.html).toContain(`font-family: ${JSON.stringify(family)}`);
        }
        expect(page.html).toContain('/help/_fonts/');
      }
    });

    it('follows the design rules: no capitals labels, no side rails, reduced motion', () => {
      const css = themeStyles(theme, { accent: BRAND });
      expect(css).not.toMatch(/text-transform:\s*uppercase/);
      expect(css).not.toMatch(/border-(left|inline-start)(-width)?:\s*[1-9]/);
      expect(css).not.toMatch(/border-(left|inline-start):\s*(var|max|calc)/);
      expect(css).toContain('prefers-reduced-motion: reduce');
      expect(css).toContain('cubic-bezier(.65,0,.35,1)');
      // Light and dark are both drawn.
      expect(css).toContain(`--hw-ground: ${theme.light.ground}`);
      expect(css).toContain(`--hw-ground: ${theme.dark.ground}`);
      // A typed accent cannot escape into the stylesheet.
      expect(themeStyles(theme, { accent: 'red;}body{display:none' })).toContain(
        '--hc-brand: #7A3BEB',
      );
    });
  },
);

describe('theme details', () => {
  it('a dark-first theme starts dark when the help center follows the system', async () => {
    const night = HELP_CENTER_THEMES.find((theme) => theme.scheme === 'dark')!;
    const help = await themed(night);
    expect((await get(help, '/help')).html).toMatch(/<html[^>]*data-hw-theme="dark"/);
    await store.update({ helpCenter: { theme: { defaultTheme: 'light' } } });
    const light = await createHelpCenter({ db, basePath: '/help', media: false });
    expect((await get(light, '/help')).html).toMatch(/<html[^>]*data-hw-theme="light"/);
  });

  it('a light theme leaves the starting scheme to the reader', async () => {
    const paper = HELP_CENTER_THEMES.find((theme) => theme.id === 'soft-paper')!;
    const html = (await get(await themed(paper), '/help')).html;
    expect(html).not.toMatch(/<html[^>]*data-hw-theme=/);
  });

  it('the docs portal names the latest version in its header, linked to the changelog', async () => {
    const portal = HELP_CENTER_THEMES.find((theme) => theme.versionChip)!;
    await store.update({ changelog: { publicPage: true } });
    const html = (await get(await themed(portal), '/help')).html;
    expect(html).toContain(
      '<a class="hc-version" href="/help/changelog">v2.2.0 <small>latest</small></a>',
    );

    await store.update({ changelog: { publicPage: false } });
    const hidden = (await get(await themed(portal), '/help')).html;
    expect(hidden).not.toContain('class="hc-version"');
  });

  it('only the docs portal draws the version', async () => {
    await store.update({ changelog: { publicPage: true } });
    const swiss = HELP_CENTER_THEMES.find((theme) => theme.id === 'swiss')!;
    expect((await get(await themed(swiss), '/help')).html).not.toContain('class="hc-version"');
  });

  it('keeps the brand logo and replaces the hero and fonts', async () => {
    await store.update({ helpCenter: { theme: { logoUrl: 'https://acme.test/logo.svg' } } });
    const magazine = HELP_CENTER_THEMES.find((theme) => theme.id === 'magazine')!;
    const html = (await get(await themed(magazine), '/help')).html;
    expect(html).toContain('<img src="https://acme.test/logo.svg" alt="Acme">');
    expect(html).not.toContain('class="hc-hero hc-hero--glow');
    expect(html).not.toContain('class="hc-ucard"');
  });
});

/*
 * HELPWELL_THEME_PREVIEWS=<dir> writes every theme's pages to that folder,
 * for looking at them in a browser. Off in ordinary runs.
 */
const previews = process.env.HELPWELL_THEME_PREVIEWS;
describe('how much color', () => {
  const theme = HELP_CENTER_THEMES.find((t) => t.id === 'swiss')!;
  it('keeps the theme’s own neutrals by default', () => {
    const css = themeStyles(theme, { accent: BRAND });
    expect(css).toContain(`--hw-ground: ${theme.light.ground};`);
    expect(css).not.toContain('.hc-header { background: var(--hc-block)');
  });
  it('tints the grounds and surfaces with the brand', () => {
    const css = themeStyles(theme, { accent: BRAND, tone: 'tinted' });
    expect(css).toContain(
      `--hw-ground: color-mix(in srgb, var(--hc-brand) 9%, ${theme.light.ground});`,
    );
    expect(css).not.toContain('.hc-header { background: var(--hc-block)');
  });
  it('bold also puts the header in the brand color', () => {
    const css = themeStyles(theme, { accent: BRAND, tone: 'bold' });
    expect(css).toContain('color-mix(in srgb, var(--hc-brand) 9%');
    expect(css).toContain('.hc-header { background: var(--hc-block)');
  });
  it('is part of a preview link', async () => {
    const help = await themed(theme);
    const preview = Buffer.from(JSON.stringify({ theme: { tone: 'bold' } })).toString('base64url');
    const { html } = await get(help, `/help?preview=${preview}`);
    expect(html).toContain('.hc-header { background: var(--hc-block)');
  });
});

describe.runIf(Boolean(previews))('previews', () => {
  it('writes every theme', async () => {
    mkdirSync(previews!, { recursive: true });
    await store.update({ changelog: { publicPage: true } });
    for (const theme of HELP_CENTER_THEMES) {
      const help = await themed(theme);
      for (const [name, path] of [
        ['home', '/help'],
        ['collection', '/help/c/getting-started'],
        ['article', articlePath(theme)],
      ] as const) {
        writeFileSync(
          joinPath(previews!, `${theme.id}-${name}.html`),
          (await get(help, path)).html,
        );
      }
    }
  }, 120_000);
});
