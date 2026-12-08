/**
 * Article templates: a library of ready, well-structured help articles to
 * start from, offered by the dashboard's "From template" picker.
 *
 * Each template is the Markdown the editor opens with, written with the block
 * vocabulary the help center renders (callouts, steps, tabs, accordions,
 * tables and code), plus the title, description and collection it suggests.
 * Two kinds of slot are left for the team:
 *
 * - `{{brand.name}}`: the product's name. `fillArticleTemplate` swaps it for
 *   the name in Settings, so the article reads as the product's own.
 * - `[TODO: what is needed]`: a fact only the team knows, such as a price or
 *   a limit. The same form a drafted article uses where a fact is missing, so
 *   the editor counts and highlights both the same way.
 *
 * The example text around the slots is real guidance, not filler: what a good
 * version of that article says, in the order a reader needs it.
 */

import { accountTemplates } from './account.js';
import { billingTemplates } from './billing.js';
import { developerTemplates } from './developers.js';
import { gettingStartedTemplates } from './getting-started.js';
import { howToTemplates } from './how-to.js';
import { integrationTemplates } from './integrations.js';
import { referenceTemplates } from './reference.js';
import { troubleshootingTemplates } from './troubleshooting.js';
import { updateTemplates } from './updates.js';

/** The library's shelves, in the order the picker lists them. */
export const ARTICLE_TEMPLATE_CATEGORIES = [
  'Getting started',
  'How-to',
  'Developers',
  'Integrations',
  'Troubleshooting',
  'Billing and plans',
  'Account and security',
  'Product updates',
  'Reference',
] as const;

export type ArticleTemplateCategory = (typeof ARTICLE_TEMPLATE_CATEGORIES)[number];

export interface ArticleTemplate {
  /** Stable and kebab-case: links and the published catalogue use it. */
  id: string;
  /** The name the picker shows, exactly. */
  name: string;
  /** Groups the variants of one kind of article: the first variant's name. */
  family: string;
  category: ArticleTemplateCategory;
  /** One plain sentence on what it is for. */
  summary: string;
  /** The kinds of product it suits best. */
  bestFor: string[];
  /** The article title it suggests. May hold `{{brand.name}}`. */
  title: string;
  /** The one-line description it suggests. May hold `{{brand.name}}`. */
  description: string;
  /** The collection it suggests, by title. */
  collection: string;
  /** Markdown with no H1: the editor's title is the article's H1. */
  body: string;
}

/** The product's name, wherever a template names it. */
export const BRAND_NAME_TOKEN = '{{brand.name}}';

/** A fact the team fills in: `[TODO: …]`, the same form drafted articles use. */
export const TEMPLATE_TODO = /\[TODO:[^\]\n]*\]/g;

/** Every template, grouped by category in the picker's order. */
export const ARTICLE_TEMPLATES: readonly ArticleTemplate[] = Object.freeze(
  [
    ...gettingStartedTemplates,
    ...howToTemplates,
    ...developerTemplates,
    ...integrationTemplates,
    ...troubleshootingTemplates,
    ...billingTemplates,
    ...accountTemplates,
    ...updateTemplates,
    ...referenceTemplates,
  ].sort(
    (a, b) =>
      ARTICLE_TEMPLATE_CATEGORIES.indexOf(a.category) -
      ARTICLE_TEMPLATE_CATEGORIES.indexOf(b.category),
  ),
);

/** One template by its id, or null. */
export function getArticleTemplate(id: string): ArticleTemplate | null {
  return ARTICLE_TEMPLATES.find((template) => template.id === id) ?? null;
}

/** The other templates of the same family, the template itself included, in library order. */
export function articleTemplateVariants(template: ArticleTemplate): ArticleTemplate[] {
  return ARTICLE_TEMPLATES.filter((other) => other.family === template.family);
}

/**
 * The templates matching a search and a category. Every word of the query
 * must appear in the name, summary, family, category or "best for" list, in
 * any order and any case, so "api keys" finds "Authentication and API keys".
 */
export function searchArticleTemplates(
  query = '',
  category: string | null = null,
): ArticleTemplate[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return ARTICLE_TEMPLATES.filter((template) => {
    if (category && template.category !== category) return false;
    if (words.length === 0) return true;
    const haystack = [
      template.name,
      template.summary,
      template.family,
      template.category,
      ...template.bestFor,
    ]
      .join(' ')
      .toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}

/** A link a template leaves for the team to point at one of their own articles: `[Billing](#)`. */
export const TEMPLATE_LINK = /\]\(#\)/g;

/**
 * What a body still leaves for the team: `[TODO: …]` facts, and links still
 * pointing at `#` rather than one of their articles.
 */
export function templateSlots(markdown: string): { todos: number; links: number } {
  return {
    todos: (markdown.match(TEMPLATE_TODO) ?? []).length,
    links: (markdown.match(TEMPLATE_LINK) ?? []).length,
  };
}

/**
 * A template ready for the editor: `{{brand.name}}` replaced by the product's
 * name everywhere it appears. `[TODO: …]` slots are kept for the team.
 */
export function fillArticleTemplate(
  template: ArticleTemplate,
  brand: { name: string },
): Pick<ArticleTemplate, 'title' | 'description' | 'collection' | 'body'> {
  const name = brand.name.trim() || 'your product';
  const fill = (text: string) => text.split(BRAND_NAME_TOKEN).join(name);
  return {
    title: fill(template.title),
    description: fill(template.description),
    collection: template.collection,
    body: fill(template.body),
  };
}
