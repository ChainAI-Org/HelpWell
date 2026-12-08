/**
 * Knowledge base → New article → From template: the template library, at
 * `knowledge/_templates`.
 *
 * A two-pane browser. On the left, a search box, the categories and the
 * templates, each a real link, so the page works without its script and
 * every template has an address. On the right, the template picked, rendered
 * by the help center's own renderer with the product's name filled in, its
 * variants, and "Use this template", which opens the editor with it.
 *
 * The script (client/article-templates.ts) only adds instant filtering as
 * someone types, and arrow keys between templates. Everything else is links.
 */

import {
  ARTICLE_TEMPLATE_CATEGORIES,
  type ArticleTemplate,
  type ArticleTemplateCategory,
  articleTemplateVariants,
  fillArticleTemplate,
  templateSlots,
} from '@helpwell/core/content';
import { html, icon, join, type RawHtml, raw, renderMarkdown } from '@helpwell/ui';
import { clientScript } from '../client/index.js';
import { empty, pill } from '../components.js';
import type { DashboardContext } from '../layout.js';
import { markTemplateSlots, previewStyles } from './knowledge.js';

/** The glyph beside each category in the list. */
const CATEGORY_GLYPHS: Record<ArticleTemplateCategory, string> = {
  'Getting started': 'rocket',
  'How-to': 'book-open',
  Developers: 'zap',
  Integrations: 'puzzle',
  Troubleshooting: 'wrench',
  'Billing and plans': 'credit-card',
  'Account and security': 'shield',
  'Product updates': 'changelog',
  Reference: 'folder',
};

export interface TemplatesView {
  /** Every template, for the category counts. */
  all: readonly ArticleTemplate[];
  /** The ones the search and category leave. */
  matches: ArticleTemplate[];
  /** The one on show: the picked one, else the first match. */
  selected: ArticleTemplate | null;
  q: string;
  category: ArticleTemplateCategory | null;
  /** The product's name, filled into the preview. */
  productName: string;
  /** Carried through to the editor: the gap a new article answers. */
  gap?: string | null;
}

export function templatesPage(context: DashboardContext, view: TemplatesView): RawHtml {
  const base = `${context.basePath}/knowledge/_templates`;
  const link = (changes: { t?: string | null; category?: string | null; q?: string }) => {
    const params = new URLSearchParams();
    const q = changes.q ?? view.q;
    const category = changes.category === undefined ? view.category : changes.category;
    if (q) params.set('q', q);
    if (category) params.set('category', category);
    if (changes.t) params.set('t', changes.t);
    if (view.gap) params.set('gap', view.gap);
    const query = params.toString();
    return query ? `${base}?${query}` : base;
  };

  const counts = new Map<string, number>();
  for (const template of view.all) {
    counts.set(template.category, (counts.get(template.category) ?? 0) + 1);
  }

  const categoryLink = (
    label: string,
    value: ArticleTemplateCategory | null,
    count: number,
  ) => html`
    <li><a class="db-tpl-cat" href="${link({ category: value, t: null })}"${
      view.category === value ? raw(' aria-current="page"') : null
    }>${value ? raw(icon(CATEGORY_GLYPHS[value], 15)) : raw(icon('article', 15))}<span>${label}</span><span class="db-tpl-cat__count">${String(count)}</span></a></li>`;

  const groups = ARTICLE_TEMPLATE_CATEGORIES.map((category) => ({
    category,
    templates: view.matches.filter((t) => t.category === category),
  })).filter((group) => group.templates.length > 0);

  const list =
    groups.length === 0
      ? html`<p class="db-tpl-none" role="status">No template matches that. Try another word, or <a href="${link({ q: '', category: null, t: null })}">see them all</a>.</p>`
      : html`${join(
          groups.map(
            (group) => html`<section class="db-tpl-group" data-tpl-group>
  <h3 class="db-tpl-group__title">${group.category}</h3>
  <ul class="db-tpl-list">${join(
    group.templates.map(
      (template) =>
        html`<li data-tpl-item data-search="${searchText(template)}"><a class="db-tpl-item" href="${link({ t: template.id })}"${
          view.selected?.id === template.id ? raw(' aria-current="true"') : null
        }><span class="db-tpl-item__name">${template.name}</span><span class="db-tpl-item__summary">${template.summary}</span></a></li>`,
    ),
  )}</ul>
</section>`,
          ),
        )}<p class="db-tpl-none" data-tpl-none hidden role="status">No template matches that. Try another word.</p>`;

  return html`
<div class="db-tpl">
  <div class="db-tpl__browse">
    <form class="db-search db-tpl-search" method="get" action="${base}" role="search">
      ${raw(icon('search', 15))}
      <input type="search" name="q" value="${view.q}" placeholder="Search templates" aria-label="Search templates" data-tpl-search autocomplete="off">
      ${view.category ? html`<input type="hidden" name="category" value="${view.category}">` : null}
      ${view.gap ? html`<input type="hidden" name="gap" value="${view.gap}">` : null}
    </form>
    <nav aria-label="Template categories">
      <ul class="db-tpl-cats">
        ${categoryLink('All templates', null, view.all.length)}
        ${join(
          ARTICLE_TEMPLATE_CATEGORIES.map((category) =>
            categoryLink(category, category, counts.get(category) ?? 0),
          ),
        )}
      </ul>
    </nav>
    <div class="db-tpl-results" aria-label="Templates" data-tpl-list>${list}</div>
  </div>
  <div class="db-tpl__show">
    ${
      view.selected
        ? templateShow(context, view.selected, view.productName, (id) => link({ t: id }), view.gap)
        : empty('knowledge', 'Pick a template', 'Choose one on the left to see it here.')
    }
  </div>
</div>
${previewStyles()}
${templateStyles()}
${clientScript(context, 'article-templates')}`;
}

/** The words a template is found by, for the instant filter: the same fields as the server's search. */
function searchText(template: ArticleTemplate): string {
  return [template.name, template.summary, template.family, template.category, ...template.bestFor]
    .join(' ')
    .toLowerCase();
}

function templateShow(
  context: DashboardContext,
  template: ArticleTemplate,
  productName: string,
  linkTo: (id: string) => string,
  gap?: string | null,
): RawHtml {
  const filled = fillArticleTemplate(template, { name: productName });
  const variants = articleTemplateVariants(template);
  const slots = templateSlots(filled.body);
  const params = new URLSearchParams({ template: template.id });
  if (gap) params.set('gap', gap);
  const use = `${context.basePath}/knowledge/new?${params.toString()}`;
  const rendered = renderMarkdown(filled.body).html;

  return html`<article class="db-tpl-show" aria-labelledby="db-tpl-name">
  <header class="db-tpl-show__head">
    <div class="db-tpl-show__text">
      <h2 id="db-tpl-name" class="db-tpl-show__name">${template.name}</h2>
      <p class="db-tpl-show__summary">${template.summary}</p>
      <p class="db-tpl-show__meta">${join(
        template.bestFor.map((tag) => pill('neutral', tag)),
        ' ',
      )}</p>
    </div>
    <a class="db-btn db-btn--primary db-tpl-show__use" href="${use}">${raw(icon('plus', 15))}<span>Use this template</span></a>
  </header>
  ${
    variants.length > 1
      ? html`<div class="db-tpl-variants" role="group" aria-label="Versions of this template"><span class="db-tpl-variants__label">Versions</span><div class="db-segment">${join(
          variants.map(
            (variant) =>
              html`<a href="${linkTo(variant.id)}"${
                variant.id === template.id ? raw(' aria-current="page"') : null
              }>${variantLabel(variant)}</a>`,
          ),
        )}</div></div>`
      : null
  }
  <p class="db-tpl-show__fill">${fillHint(slots, productName)}</p>
  <div class="db-tpl-sheet">
    <div class="db-tpl-sheet__crumbs" aria-hidden="true">${productName} help center <span>/</span> ${filled.collection}</div>
    <div class="db-preview db-tpl-sheet__body">
      <h1 class="db-tpl-sheet__title">${filled.title}</h1>
      <p class="db-tpl-sheet__desc">${filled.description}</p>
      ${raw(markTemplateSlots(rendered))}
    </div>
  </div>
</article>`;
}

/** "Getting started guide, by role" is "By role" beside its siblings; the first is "Standard". */
function variantLabel(template: ArticleTemplate): string {
  if (template.name === template.family) return 'Standard';
  const rest = template.name.slice(template.family.length).replace(/^,\s*/, '');
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

function fillHint(slots: { todos: number; links: number }, productName: string): RawHtml {
  const parts: string[] = [];
  if (slots.todos > 0) {
    parts.push(
      `${slots.todos} ${slots.todos === 1 ? 'fact' : 'facts'} to fill in, marked [TODO: …]`,
    );
  }
  if (slots.links > 0) {
    parts.push(
      `${slots.links} ${slots.links === 1 ? 'link' : 'links'} to point at your own articles`,
    );
  }
  const named = `Shown with ${productName} as the product name.`;
  return parts.length > 0
    ? html`${named} It leaves ${parts.join(' and ')}, highlighted below.`
    : html`${named}`;
}

function templateStyles(): RawHtml {
  return raw(`<style>
.db-tpl { --tpl-on: #6A2FD6; }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .db-tpl { --tpl-on: #C9B8FF; } }
:root[data-hw-theme='dark'] .db-tpl { --tpl-on: #C9B8FF; }
.db-tpl { display: grid; gap: 18px; align-items: start; }
@media (min-width: 1000px) { .db-tpl { grid-template-columns: minmax(280px, 340px) minmax(0, 1fr); } }
.db-tpl__browse { display: grid; gap: 14px; }
@media (min-width: 1000px) {
  .db-tpl__browse { position: sticky; top: 16px; max-height: calc(100vh - 32px); grid-template-rows: auto auto minmax(0, 1fr); }
  .db-tpl-results { overflow-y: auto; overscroll-behavior: contain; padding-inline-end: 4px; }
}
/* Narrow screens: the list scrolls in its own box, so the picked template is never a long scroll away. */
@media (max-width: 999px) { .db-tpl-results { max-height: 46vh; overflow-y: auto; overscroll-behavior: contain; } }
.db-tpl-search { min-width: 0; }
.db-tpl-search input::-webkit-search-cancel-button { cursor: pointer; }
.db-tpl-cats { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.db-tpl-cat { display: inline-flex; align-items: center; gap: 7px; padding: 6px 11px; border-radius: 999px; background: var(--hw-control); color: var(--hw-ink2); font-size: 12.5px; font-weight: 620; }
.db-tpl-cat svg { width: 14px; height: 14px; flex: none; color: var(--hw-muted); }
.db-tpl-cat:hover { color: var(--hw-ink); background: var(--hw-inner); }
.db-tpl-cat[aria-current='page'] { background: var(--hw-accent-soft); color: var(--tpl-on); }
.db-tpl-cat[aria-current='page'] svg { color: var(--tpl-on); }
.db-tpl-cat__count { font-variant-numeric: tabular-nums; color: var(--hw-muted); font-weight: 600; }
.db-tpl-group + .db-tpl-group { margin-top: 14px; }
.db-tpl-group__title { margin: 0 0 6px; padding-inline: 10px; font-size: 13px; font-weight: 700; color: var(--hw-ink); }
.db-tpl-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.db-tpl-item { display: block; padding: 9px 10px; border-radius: 12px; color: var(--hw-ink2); transition: background 120ms ease-out; }
.db-tpl-item:hover { background: var(--hw-control); }
.db-tpl-item:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: 1px; }
.db-tpl-item[aria-current='true'] { background: var(--hw-accent-soft); }
.db-tpl-item[aria-current='true'] .db-tpl-item__name { color: var(--tpl-on); }
.db-tpl-item__name { display: block; font-weight: 650; font-size: 13.5px; color: var(--hw-ink); }
.db-tpl-item__summary { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-top: 2px; font-size: 12.5px; line-height: 1.45; color: var(--hw-muted); }
.db-tpl-none { margin: 6px 10px; color: var(--hw-muted); font-size: 13px; }
.db-tpl-none a { color: var(--hw-accent); text-decoration: underline; }
.db-tpl-show { display: grid; gap: 14px; min-width: 0; }
.db-tpl-show__head { display: flex; gap: 16px; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; }
.db-tpl-show__text { min-width: 0; flex: 1 1 320px; }
.db-tpl-show__name { margin: 0; font-size: 22px; line-height: 1.25; letter-spacing: -.01em; color: var(--hw-ink); }
.db-tpl-show__summary { margin: 6px 0 0; color: var(--hw-ink2); font-size: 14px; max-width: 64ch; }
.db-tpl-show__meta { margin: 10px 0 0; display: flex; flex-wrap: wrap; gap: 6px; }
.db-tpl-show__use { flex: none; }
.db-tpl-variants { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.db-tpl-variants__label { font-size: 13px; font-weight: 650; color: var(--hw-ink2); }
.db-tpl-variants .db-segment { flex-wrap: wrap; }
.db-tpl-show__fill { margin: 0; font-size: 13px; color: var(--hw-muted); }
.db-tpl-sheet { border-radius: 18px; background: var(--hw-surface); box-shadow: 0 1px 2px rgba(23,20,37,.06), 0 12px 32px -12px rgba(23,20,37,.18); overflow: hidden; }
.db-tpl-sheet__crumbs { padding: 12px 28px; font-size: 12.5px; color: var(--hw-muted); background: linear-gradient(180deg, color-mix(in srgb, var(--hw-accent) 9%, var(--hw-surface)), var(--hw-surface)); }
.db-tpl-sheet__crumbs span { margin-inline: 6px; opacity: .6; }
.db-tpl-sheet__body { padding: 8px 28px 32px; max-width: 760px; }
.db-tpl-sheet__title { margin: 8px 0 6px; font-size: 28px; line-height: 1.2; letter-spacing: -.015em; color: var(--hw-ink); }
.db-tpl-sheet__desc { margin: 0 0 22px; font-size: 16px; color: var(--hw-muted); }
@media (max-width: 640px) { .db-tpl-sheet__body, .db-tpl-sheet__crumbs { padding-inline: 16px; } }
@media (prefers-reduced-motion: reduce) { .db-tpl-item { transition: none; } }
</style>`);
}
