/**
 * Settings → Widget, in five stages in the order people set a widget up: Style, Launcher, Home
 * screen, Chat and Where it shows, with every control it ever had.
 */

import type { Db } from '@helpwell/core/db';
import { SettingsStore } from '@helpwell/core/settings';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { clientScriptFile } from '../src/client/index.js';
import { HOME_BLOCKS_JS, WIDGET_STAGES_JS } from '../src/client/settings.js';
import { SHELL_JS } from '../src/client/shell.js';
import { textInput } from '../src/components.js';
import { createDashboard, type DashboardHandler } from '../src/index.js';
import { describeUrlPattern, greetingTemplate } from '../src/pages/widget-settings.js';
import { freshDb } from './helpers/db.js';

const BASE = '/admin/helpwell';

let db: Db;
let dashboard: DashboardHandler;

const settingsTab = async (tab: string) => {
  const response = await dashboard(new Request(`http://localhost${BASE}/settings?tab=${tab}`));
  expect(response.status).toBe(200);
  return response.text();
};
const widgetTab = () => settingsTab('widget');

/** Where `needle` first appears in the page, failing loudly when it does not. */
const at = (page: string, needle: string) => {
  const index = page.indexOf(needle);
  expect(index, needle).toBeGreaterThan(-1);
  return index;
};

beforeAll(async () => {
  db = (await freshDb()).db;
  await new SettingsStore(db).update({ product: { name: 'Acme' } });
  dashboard = createDashboard({
    db,
    basePath: BASE,
    apiPath: '/api/helpwell',
    isAdmin: () => true,
  });
});

afterAll(async () => {
  await new SettingsStore(db).update({
    widget: { greeting: { title: '', subtitle: '' } },
  });
});

describe('the widget tab', () => {
  it('is in five stages, in order, with a step for each', async () => {
    const page = await widgetTab();
    const titles = [...page.matchAll(/<h2 class="wg-group__title"[^>]*>([^<]+)<\/h2>/g)].map(
      (m) => m[1],
    );
    expect(titles).toEqual(['Style', 'Launcher', 'Home screen', 'Chat', 'Where it shows']);
    const ids = ['wg-style', 'wg-launcher', 'wg-home', 'wg-chat', 'wg-where'].map((id) =>
      at(page, `id="${id}"`),
    );
    expect([...ids].sort((x, y) => x - y)).toEqual(ids);
    for (const stage of ['style', 'launcher', 'home', 'chat', 'where']) {
      expect(page).toContain(`data-stage-tab="${stage}"`);
      expect(page).toContain(`data-stage="${stage}"`);
    }
    expect(page).toContain(`src="${BASE}/_assets/${clientScriptFile('widget-stages')}"`);
  });

  it('reads as a path: the last stage goes on to installing the widget', async () => {
    const page = await widgetTab();
    expect(page).toContain(
      `href="${BASE}/home?step=widget#step-widget" data-stage-finish><span>Next: Install</span>`,
    );
    expect(page).not.toContain('That is everything');
    // The script ticks off the steps before the open one.
    expect(WIDGET_STAGES_JS).toContain("if (index < at) tab.setAttribute('data-done', '')");
  });

  it('leaves the step after the last stage to a host that embeds the page', async () => {
    const embedded = createDashboard({
      db,
      basePath: BASE,
      apiPath: '/api/helpwell',
      isAdmin: () => true,
      embedded: true,
    });
    const page = await (
      await embedded(new Request(`http://localhost${BASE}/settings?tab=widget`))
    ).text();
    expect(page).not.toContain('data-stage-finish');
    expect(page).toContain('wg-stage__done');
  });

  it('starts the Home screen with the greeting, then the blocks, then the tabs', async () => {
    const page = await widgetTab();
    const home = at(page, 'id="wg-home"');
    const title = at(page, 'data-patch="widget.greeting.title"');
    const subtitle = at(page, 'data-patch="widget.greeting.subtitle"');
    const blocks = at(page, 'data-patch="widget.home.blocks"');
    const tabs = at(page, 'data-patch="widget.tabs.home"');
    expect(home).toBeLessThan(title);
    expect(title).toBeLessThan(subtitle);
    expect(subtitle).toBeLessThan(blocks);
    expect(blocks).toBeLessThan(tabs);
    // One status for the whole product: it has its own tab, not a card on Home.
    expect(page).not.toContain('data-patch="widget.statusUrl"');
  });

  it('writes out the standard greeting, conditional on the first name, and saves as you type', async () => {
    const page = await widgetTab();
    const title = /<input[^>]*data-patch="widget.greeting.title"[^>]*>/.exec(page)?.[0] ?? '';
    const subtitle = /<input[^>]*data-patch="widget.greeting.subtitle"[^>]*>/.exec(page)?.[0] ?? '';
    expect(title).toContain(
      'value="Hello {{ contact.first_name | default: &quot;from Acme&quot; }}"',
    );
    expect(title).toContain('maxlength="80"');
    expect(title).toContain(' data-live');
    expect(subtitle).toContain(
      'value="How can we help{{ contact.company | prepend: &quot; &quot; }}?"',
    );
    expect(subtitle).toContain('maxlength="160"');
    expect(subtitle).toContain(' data-live');
    expect(greetingTemplate('A'.repeat(200)).length).toBeLessThanOrEqual(80);
    expect(greetingTemplate('Say "hi" {now}')).toBe(
      'Hello {{ contact.first_name | default: "from Say hi now" }}',
    );
  });

  it('shows a saved greeting in its boxes, escaped', async () => {
    await new SettingsStore(db).update({
      widget: { greeting: { title: 'Welcome "friend"', subtitle: '<b>Ask</b> {product}' } },
    });
    const page = await widgetTab();
    expect(page).toContain('value="Welcome &quot;friend&quot;"');
    expect(page).toContain('value="&lt;b&gt;Ask&lt;/b&gt; {product}"');
    expect(page).not.toContain('<b>Ask</b>');
  });

  it('puts the corner, moving, image and distances under Launcher, movable by default', async () => {
    const page = await widgetTab();
    const launcher = at(page, 'id="wg-launcher"');
    const home = at(page, 'id="wg-home"');
    for (const patch of [
      'widget.position',
      'widget.movable',
      'widget.appearance.launcherIconUrl',
      'widget.offset.x',
      'widget.offset.y',
      'widget.zIndex',
    ]) {
      const where = at(page, `data-patch="${patch}"`);
      expect(where, patch).toBeGreaterThan(launcher);
      expect(where, patch).toBeLessThan(home);
    }
    expect(page).toMatch(/<input type="checkbox" checked data-patch="widget.movable">/);
    expect(page).toContain(
      'name="position" value="bottom-right" data-patch="widget.position" checked',
    );
    // The look stays in Style, before the launcher.
    expect(at(page, 'data-patch="widget.appearance.accent"')).toBeLessThan(launcher);
  });

  it('draws the accent as a swatch with its hex, and the patterns as pictures of themselves', async () => {
    const page = await widgetTab();
    expect(page).toContain('class="wg-color__swatch" style="background:#7A3BEB"');
    expect(page).toMatch(/<input class="db-input wg-color__hex" name="accent" value="#7A3BEB"/);
    expect(page).toContain('data-color-preset="#2563EB"');
    // Each pattern tile carries the same fill the widget's header draws.
    expect(page).toContain('background-image:radial-gradient(circle at 1.5px 1.5px');
    expect(page).toContain('data-show-when="pattern=image"');
  });

  it('offers the latest articles, chosen articles, a demo video and a webinar', async () => {
    const page = await widgetTab();
    for (const key of ['latest', 'picked', 'video', 'event', 'card']) {
      expect(page).toContain(`data-block-add="${key}"`);
      expect(page).toContain(`data-block-template="${key}"`);
    }
    expect(page).toContain('data-field="startsAt" data-kind="datetime"');
    expect(page).toContain('data-field="_mode"');
    // With nothing published there is nothing to pick, and it says so.
    expect(page).toContain('No published articles yet.');
    // Every block is on show: nothing folds away under More.
    expect(page).not.toContain('db-blocks__more');
    expect(page).toContain('data-block-add="status"');
  });

  it('takes a block that appears once out of the Add row while it is there', async () => {
    const page = await widgetTab();
    // The default Home has search, the conversation, what's new and the status.
    for (const key of ['search', 'newConversation', 'updates', 'status']) {
      expect(page).toMatch(new RegExp(`data-block-add="${key}" data-block-once hidden`));
    }
    // Blocks that can repeat, and ones not there yet, stay offered.
    expect(page).toMatch(/data-block-add="card">/);
    expect(page).toMatch(/data-block-add="latest" data-block-once>/);
  });

  it('marks the Status page block as needing a status page, with a way to connect one', async () => {
    const page = await widgetTab();
    expect(page).toContain('data-needs-setup data-block-add="status"');
    expect(page).toContain('Connect your status page to show this block');
    expect(page).toContain(`href="${BASE}/settings?tab=status">Connect a status page</a>`);
  });

  it('links Updates and Roadmap to where their items are added while they have none', async () => {
    const page = await widgetTab();
    expect(page).toContain(
      `Your changelog. Enabled once you have <a class="db-link" href="${BASE}/changelog">items configured</a>.`,
    );
    expect(page).toContain(
      `with voting. Enabled once you have <a class="db-link" href="${BASE}/roadmap">items configured</a>.`,
    );
    // A host that shows those pages itself sends the link there, out of its frame.
    const hosted = createDashboard({
      db,
      basePath: BASE,
      apiPath: '/api/helpwell',
      isAdmin: () => true,
      pageLinks: { roadmap: 'https://app.example.com/#changelog/p1/roadmap' },
    });
    const framed = await (
      await hosted(new Request(`http://localhost${BASE}/settings?tab=widget`))
    ).text();
    expect(framed).toContain(
      'href="https://app.example.com/#changelog/p1/roadmap" target="_top">items configured</a>',
    );
  });

  it('gives pages a Home screen of their own, saved together as page versions', async () => {
    await new SettingsStore(db).update({
      widget: {
        home: {
          pages: [
            {
              id: 'page_checkout',
              name: 'Checkout',
              match: ['/checkout**'],
              blocks: [{ type: 'card', title: 'Ten percent off today' }],
            },
          ],
        },
      },
    });
    const page = await widgetTab();
    expect(page).toContain('data-patch="widget.home.pages" data-patch-type="json"');
    expect(page).toContain('data-version-tab="default"');
    expect(page).toContain('data-version-tab="page_checkout"');
    expect(page).toContain('>Checkout</span>');
    expect(page).toContain('data-version="page_checkout"');
    // Its pages read in words: starts with /checkout.
    expect(page).toMatch(/<option value="starts" selected>Starts with<\/option>/);
    expect(page).toContain('value="/checkout"');
    expect(page).toContain('Ten percent off today');
    await new SettingsStore(db).update({ widget: { home: { pages: [] } } });
  });

  it('keeps a long list of page versions short: four in the row, the rest behind a search', async () => {
    const page = await widgetTab();
    expect(page).toContain('data-version-more hidden');
    expect(page).toContain('data-version-search');
    expect(HOME_BLOCKS_JS).toContain('var SHOWN = 4;');
    expect(HOME_BLOCKS_JS).toContain("'+ ' + hidden + ' more'");
  });

  it('takes a status page by its address on its own tab, naming the services whose live status it shows', async () => {
    const page = await settingsTab('status');
    expect(page).toContain('data-patch="widget.statusUrl"');
    for (const [id, name] of [
      ['statuspage', 'Atlassian Statuspage'],
      ['instatus', 'Instatus'],
      ['betterstack', 'Better Stack'],
    ]) {
      expect(page).toContain(name);
      expect(page).toContain(`data-status-provider-chip="${id}"`);
    }
    expect(page).toMatch(/name="statusMode" value="auto" data-patch="widget.status.mode" checked/);
    expect(page).toContain('data-show-when="statusMode=manual"');
    expect(page).toContain('data-widget-checks=');
    const widget = await widgetTab();
    expect(widget).not.toContain('Different things on different pages');
  });

  it('offers blocks of your own: an embedded page and a block your code draws', async () => {
    const page = await widgetTab();
    expect(page).toContain('data-block-add="embed"');
    expect(page).toContain('data-block-add="custom"');
    expect(page).toContain('data-block-mark="status"');
    expect(page).toContain("helpwell('registerHomeBlock', 'pricing-promo'");
  });

  it('shows the widget everywhere by default, with exceptions as rows in words', async () => {
    const page = await widgetTab();
    expect(page).toMatch(/name="whereMode" value="all" checked/);
    expect(page).toContain('Everywhere the script is installed');
    expect(page).toContain('Hide it on a page');
  });

  it('folds the launcher image and distances under Advanced', async () => {
    const page = await widgetTab();
    const fold = at(page, '<details class="db-card wg-advanced">');
    expect(at(page, 'data-patch="widget.offset.x"')).toBeGreaterThan(fold);
    expect(page).toContain('Match their device');
    expect(page).not.toContain('Follow the visitor');
  });

  it('lists the tabs in their saved order, each with a drag handle', async () => {
    const store = new SettingsStore(db);
    await store.update({ widget: { tabOrder: ['roadmap', 'home'] } });
    try {
      const page = await widgetTab();
      expect(at(page, 'data-tab-key="roadmap"')).toBeLessThan(at(page, 'data-tab-key="home"'));
      expect(at(page, 'data-tab-key="home"')).toBeLessThan(at(page, 'data-tab-key="messages"'));
      expect(page).toContain('aria-label="Move Roadmap"');
      expect(page).toContain('_assets/tab-order.');
    } finally {
      await store.update({
        widget: { tabOrder: ['home', 'messages', 'help', 'updates', 'roadmap'] },
      });
    }
  });

  it('keeps every control it had', async () => {
    const page = await widgetTab();
    for (const patch of [
      'widget.position',
      'widget.movable',
      'widget.offset.x',
      'widget.offset.y',
      'widget.zIndex',
      'widget.appearance.accent',
      'widget.appearance.theme',
      'widget.appearance.font',
      'widget.appearance.bubbleStyle',
      'widget.appearance.pattern',
      'widget.appearance.patternImageUrl',
      'widget.appearance.radius',
      'widget.appearance.launcherIconUrl',
      'widget.tabs.home',
      'widget.tabs.messages',
      'widget.tabs.help',
      'widget.tabs.updates',
      'widget.tabs.roadmap',
      'widget.tabOrder',
      'widget.home.blocks',
      'widget.preChat.requireWorkEmail',
      'widget.displayRules.include',
      'widget.displayRules.exclude',
      'widget.displayRules.audience',
      'widget.displayRules.devices',
      'widget.preChat.when',
      'widget.preChat.timing',
      'widget.preChat.fields',
      'widget.preChat.requireEmail',
      'widget.preChat.consentLine',
    ]) {
      expect(page, patch).toContain(`data-patch="${patch}"`);
    }
    const status = await settingsTab('status');
    for (const patch of [
      'widget.statusUrl',
      'widget.status.mode',
      'widget.status.level',
      'widget.status.message',
    ])
      expect(status, patch).toContain(`data-patch="${patch}"`);
  });
});

describe('the email card on the Chat stage', () => {
  it('shows the card with the boxes asked for and the consent line, while an email is required', async () => {
    await new SettingsStore(db).update({
      widget: { preChat: { requireEmail: true, fields: ['email', 'first_name', 'last_name'] } },
    });
    const page = await widgetTab();
    expect(page).toContain('data-show-when-on="widget.preChat.requireEmail">');
    expect(page).toContain('data-ecard-preview data-names="split"');
    expect(page).toContain('We&#39;ll use this to respond if we don&#39;t catch you here.');
    expect(page).toContain('data-patch="widget.preChat.requireWorkEmail"');
    // No host bounce checks: nothing said about them.
    expect(page).not.toContain('Check for bounces');

    await new SettingsStore(db).update({
      widget: { preChat: { requireEmail: false, fields: ['email', 'name'] } },
    });
    expect(await widgetTab()).toContain('data-show-when-on="widget.preChat.requireEmail" hidden>');
  });

  it("shows the host's bounce checks, and opens where they are set up", async () => {
    const withChecks = createDashboard({
      db,
      basePath: BASE,
      apiPath: '/api/helpwell',
      isAdmin: () => true,
      emailChecks: async () => ({ on: false, remaining: 0, href: 'https://app.test/#mail-setup' }),
    });
    const page = await (
      await withChecks(new Request(`http://localhost${BASE}/settings?tab=widget`))
    ).text();
    expect(page).toContain('Check for bounces');
    expect(page).toContain('href="https://app.test/#mail-setup" target="_top">Set up</a>');
  });
});

describe('page rules in words', () => {
  it('reads each saved glob back as a way to match and an address', () => {
    expect(describeUrlPattern('/pricing')).toEqual({ mode: 'is', value: '/pricing' });
    // A new row starts as "Contains".
    expect(describeUrlPattern('')).toEqual({ mode: 'contains', value: '' });
    expect(describeUrlPattern('/docs/**')).toEqual({ mode: 'starts', value: '/docs/' });
    expect(describeUrlPattern('**checkout**')).toEqual({ mode: 'contains', value: 'checkout' });
    expect(describeUrlPattern('**.pdf')).toEqual({ mode: 'ends', value: '.pdf' });
    expect(describeUrlPattern('/app/*/billing')).toEqual({
      mode: 'pattern',
      value: '/app/*/billing',
    });
    expect(describeUrlPattern('**')).toEqual({ mode: 'pattern', value: '**' });
  });

  it('keeps only the path of a pasted address', () => {
    expect(WIDGET_STAGES_JS).toContain("replace(/[?#].*$/, '')");
    expect(WIDGET_STAGES_JS).toContain("'**' + value + '**'");
  });
});

describe('the widget tab scripts', () => {
  it('saves the radius slider as a number', () => {
    expect(SHELL_JS).toContain("el.type === 'range'");
  });

  it('keeps a webinar time as ISO 8601, and starts a page version from the default blocks', () => {
    expect(HOME_BLOCKS_JS).toContain('toISOString()');
    expect(HOME_BLOCKS_JS).toContain('delete block.pages');
    expect(HOME_BLOCKS_JS).toContain('[data-version="default"] .db-blocks__list > .db-blocks__row');
  });

  it('tells the app which stage is open, so its preview can follow', () => {
    expect(WIDGET_STAGES_JS).toContain("type: 'helpwell:widget-settings', stage: id");
    expect(HOME_BLOCKS_JS).toContain(
      "type: 'helpwell:widget-settings', stage: 'home', version: version",
    );
  });

  it('refuses a typed accent that is not a colour, and remembers the stage', () => {
    expect(WIDGET_STAGES_JS).toContain('stopImmediatePropagation');
    expect(WIDGET_STAGES_JS).toContain("'#stage=' + id");
  });
});

describe('a box that saves as you type', () => {
  it('is marked data-live only when asked, and only when it saves at all', () => {
    expect(textInput('a', 'v', { patch: 'x.y', live: true }).toString()).toContain(' data-live');
    expect(textInput('a', 'v', { patch: 'x.y' }).toString()).not.toContain('data-live');
    expect(textInput('a', 'v', { live: true }).toString()).not.toContain('data-live');
  });

  it('is saved by the shell a moment after typing stops, once, and without a banner', () => {
    expect(SHELL_JS).toContain("closest('[data-patch][data-live]')");
    expect(SHELL_JS).toContain("new Event('change', { bubbles: true })");
    // What was already saved is not sent again when the box is left.
    expect(SHELL_JS).toContain('el.defaultValue');
    expect(SHELL_JS).toContain("el.setAttribute('data-saved', String(value))");
  });
});
