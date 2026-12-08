/**
 * Knowledge base → New article → From template: the library, its search and
 * categories, the rendered preview, and the editor a template opens.
 */

import { ARTICLE_TEMPLATES, fillArticleTemplate } from '@helpwell/core/content';
import type { Db } from '@helpwell/core/db';
import { SettingsStore } from '@helpwell/core/settings';
import { renderMarkdown } from '@helpwell/ui';
import { beforeEach, describe, expect, it } from 'vitest';
import { ARTICLE_TEMPLATES_JS } from '../src/client/article-templates.js';
import { createDashboard } from '../src/index.js';
import { markTemplateSlots } from '../src/pages/knowledge.js';
import { freshDb } from './helpers/db.js';

const ORIGIN = 'http://localhost';
const BASE = '/admin';

let db: Db;

function mount() {
  const dashboard = createDashboard({
    db,
    basePath: BASE,
    apiPath: '/api',
    isAdmin: () => true,
    env: {},
  });
  return {
    get: async (path: string) => {
      const response = await dashboard(new Request(`${ORIGIN}${BASE}${path}`));
      return { status: response.status, text: await response.text() };
    },
    preview: (markdown: string) =>
      dashboard(
        new Request(`${ORIGIN}${BASE}/knowledge/_preview`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ markdown }),
        }),
      ),
  };
}

beforeEach(async () => {
  db = (await freshDb()).db;
  await new SettingsStore(db).update({ product: { name: 'Lumen' } });
});

describe('every template', () => {
  it('renders into the help center blocks with nothing left as raw syntax', () => {
    for (const template of ARTICLE_TEMPLATES) {
      const { html } = renderMarkdown(fillArticleTemplate(template, { name: 'Lumen' }).body);
      expect(html, template.id).not.toContain(':::');
      expect(html, template.id).not.toMatch(/(^|>)== /m);
      expect(html, template.id).not.toContain('[!');
      expect(html, template.id).not.toContain('{{');
      expect(html, template.id).not.toContain('```');
      // Each uses at least two of the rich blocks or a table.
      const blocks = ['hc-steps', 'hc-tabs', 'hc-accordion', 'hc-callout', 'hc-tablewrap'].filter(
        (cls) => html.includes(cls),
      );
      expect(blocks.length, template.id).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('the library', () => {
  it('is linked from the knowledge base and from a new article', async () => {
    const { get } = mount();
    expect((await get('/knowledge')).text).toContain(`href="${BASE}/knowledge/_templates"`);
    const blank = (await get('/knowledge/new')).text;
    expect(blank).toContain(`href="${BASE}/knowledge/_templates"`);
    expect(blank).toContain('From template');
  });

  it('lists every template by category and shows the first, filled in', async () => {
    const page = (await mount().get('/knowledge/_templates')).text;
    for (const template of ARTICLE_TEMPLATES) {
      expect(page).toContain(`>${template.name}</span>`);
    }
    expect(page).toContain('All templates<');
    expect(page).toContain('>Developers</span>');
    // The first template is on show, with the product's name in it, as the help center draws it.
    expect(page).toContain('id="db-tpl-name" class="db-tpl-show__name">Getting started guide</h2>');
    expect(page).toContain('Get started with Lumen</h1>');
    expect(page).toContain('class="hc-steps"');
    expect(page).not.toContain('{{brand.name}}');
    expect(page).toContain('<mark class="db-slot">[TODO:');
    expect(page).toContain(`href="${BASE}/knowledge/new?template=getting-started-guide"`);
    // Its versions, with the picked one marked.
    expect(page).toMatch(/aria-current="page">Standard<\/a>/);
    expect(page).toContain('>Five minutes</a>');
    expect(page).toContain('>By role</a>');
    // The filter script is a file, not inline.
    expect(page).toMatch(
      /<script src="\/admin\/_assets\/article-templates\.[0-9a-f]{12}\.js"><\/script>/,
    );
  });

  it('shows the template asked for, and marks it in the list', async () => {
    const page = (await mount().get('/knowledge/_templates?t=webhooks-guide')).text;
    expect(page).toContain('class="db-tpl-show__name">Webhooks guide</h2>');
    expect(page).toMatch(
      /href="\/admin\/knowledge\/_templates\?t=webhooks-guide" aria-current="true"/,
    );
    expect(page).toContain('Verify the signature');
  });

  it('searches every word in any order, within a category', async () => {
    const { get } = mount();
    const found = (await get('/knowledge/_templates?q=keys+api')).text;
    expect(found).toContain('>Authentication and API keys</span>');
    expect(found).not.toContain('>Glossary</span>');
    // The first match is on show.
    expect(found).toContain('class="db-tpl-show__name">Authentication and API keys</h2>');

    const billing = (await get('/knowledge/_templates?category=Billing+and+plans')).text;
    expect(billing).toContain('>Cancel or change your plan</span>');
    expect(billing).not.toContain('>Webhooks guide</span>');
    expect(billing).toMatch(/aria-current="page">.*<span>Billing and plans<\/span>/);

    // An unknown category is no filter; a search with no match says so, and links to them all.
    const unknown = (await get('/knowledge/_templates?category=Nope')).text;
    expect(unknown).toContain('>Glossary</span>');
    const none = (await get('/knowledge/_templates?q=zzzz')).text;
    expect(none).toContain('No template matches that.');
    expect(none).toContain('Pick a template');
  });

  it('escapes what it is given', async () => {
    const page = (await mount().get('/knowledge/_templates?q=%3Cscript%3Ealert(1)%3C/script%3E'))
      .text;
    expect(page).not.toContain('<script>alert(1)');
    expect(page).toContain('&lt;script&gt;alert(1)');
  });

  it('carries a gap through to the editor', async () => {
    const page = (await mount().get('/knowledge/_templates?gap=g1&t=glossary')).text;
    expect(page).toContain(`href="${BASE}/knowledge/new?template=glossary&amp;gap=g1"`);
  });
});

describe('the editor from a template', () => {
  it('opens with the template filled in, its slots counted, and asks before leaving', async () => {
    const page = (await mount().get('/knowledge/new?template=troubleshooting-article')).text;
    expect(page).toContain('value="Emails from Lumen are not arriving"');
    expect(page).toContain('value="Troubleshooting"');
    expect(page).toContain('If you or a teammate are not getting emails from Lumen');
    expect(page).toContain(
      'Started from the <b>Troubleshooting article</b> template. Nothing is saved yet.',
    );
    expect(page).toContain('fill in the 1 [TODO: …] placeholder');
    expect(page).toContain('data-helpwell-dirty');
    expect(page).toContain('<mark class="db-slot">[TODO:');
    expect(page).toContain('Choose another template');
  });

  it("keeps a gap's question as the title", async () => {
    const page = (
      await mount().get('/knowledge/new?template=feature-how-to&title=Can+I+export+to+Excel%3F')
    ).text;
    expect(page).toContain('value="Can I export to Excel?"');
    expect(page).toContain('A scheduled report emails a saved report');
  });

  it('opens a blank article for a template that does not exist', async () => {
    const page = (await mount().get('/knowledge/new?template=nope')).text;
    expect(page).not.toContain('Started from the');
    expect(page).not.toContain('data-helpwell-dirty');
  });

  it('highlights slots in the live preview too', async () => {
    const response = await mount().preview('Costs [TODO: price]. See [Billing](#).');
    const body = (await response.json()) as { html: string };
    expect(body.html).toContain('<mark class="db-slot">[TODO: price]</mark>');
    expect(body.html).toContain('class="db-slot-link"');
  });
});

describe('slot marks', () => {
  it('marks facts and empty links, and nothing else', () => {
    expect(
      markTemplateSlots('<p>[TODO: a] and <a href="#">x</a> and <a href="#top">y</a></p>'),
    ).toBe(
      '<p><mark class="db-slot">[TODO: a]</mark> and <a href="#" class="db-slot-link" title="Point this link at one of your articles">x</a> and <a href="#top">y</a></p>',
    );
    expect(markTemplateSlots('<p>[TODO without colon]</p>')).toBe('<p>[TODO without colon]</p>');
  });
});

describe('the filter script', () => {
  it('filters by every word and moves with the arrow keys', () => {
    expect(ARTICLE_TEMPLATES_JS).toContain("querySelector('[data-tpl-search]')");
    expect(ARTICLE_TEMPLATES_JS).toContain('words.every');
    expect(ARTICLE_TEMPLATES_JS).toContain("event.key !== 'ArrowDown'");
  });
});
