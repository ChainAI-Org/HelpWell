/**
 * The help center layouts (`helpCenter.layout`): six arrangements of the
 * home, collection and article pages beside the classic one in home.ts and
 * article.ts.
 *
 * - **hub**: a bold block of the brand colour with a big search, topic cards
 *   lifted over its edge, and popular articles in two columns.
 * - **docs**: every collection and article in a sidebar, the article in the
 *   middle, "On this page" on the right, and previous and next at the end.
 * - **guide**: collections as numbered chapters and articles as steps, with
 *   a progress track and a large "Next" on every article.
 * - **api**: the sidebar, a dark developer intro, and each H2 section of an
 *   article split in two: the prose, and its code samples in a dark column
 *   beside it.
 * - **troubleshooting**: opens on common problems, each a disclosure with the
 *   short answer, and closes every article with a way to reach a person.
 * - **changelog**: the latest updates lead the home page on a dated timeline,
 *   with recent updates beside every article.
 *
 * Every layout is plain server-rendered HTML in the theme's tokens, so the
 * accent, fonts, logo and light or dark scheme from Settings apply to all of
 * them, and they work without JavaScript. On a phone the sidebars fold into
 * a disclosure at the top and the code column drops under its prose.
 */

export { DRAWN_LAYOUTS, type DrawnLayout, drawnLayout } from '../layout-ids.js';

import { html, icon, iconOr, join, type RawHtml, raw, safeHref, slugPath } from '@helpwell/ui';
import { askButton, type SiteContext, siteLink, supportMailto } from '../layout.js';
import type { DrawnLayout } from '../layout-ids.js';
import {
  type ArticleView,
  formatDate,
  type RelatedArticle,
  ratingBlock,
  ratingScript,
} from './article.js';
import type { ChangelogEntryView } from './changelog.js';
import {
  type ArticleCard,
  articleRow,
  type CollectionCard,
  paletteTints,
  searchForm,
} from './home.js';

/** Whether a layout shows every collection and article on every page. */
export function layoutNeedsNav(layout: DrawnLayout | null): boolean {
  return (
    layout === 'docs' || layout === 'api' || layout === 'guide' || layout === 'troubleshooting'
  );
}

/** Whether a layout shows the latest changelog entries outside the changelog. */
export function layoutNeedsUpdates(layout: DrawnLayout | null): boolean {
  return layout === 'changelog';
}

export interface NavArticle {
  slug: string;
  title: string;
  description: string | null;
  readingMinutes: number;
}

export interface NavCollection {
  id: string;
  title: string;
  articles: NavArticle[];
}

/** What a layout may need beyond the page itself. */
export interface LayoutData {
  /** Every visible collection with its published articles, in order. */
  nav?: NavCollection[];
  /** The newest changelog entries. */
  updates?: ChangelogEntryView[];
}

/* ------------------------------------------------------------------ home */

export function layoutHome(
  layout: DrawnLayout,
  site: SiteContext,
  data: { collections: CollectionCard[]; popular: ArticleCard[] },
  extra: LayoutData,
): RawHtml {
  switch (layout) {
    case 'hub':
      return hubHome(site, data);
    case 'docs':
    case 'api':
      return withSidebar(layout, site, extra.nav ?? [], null, docsHome(layout, site, data, extra));
    case 'guide':
      return guideHome(site, extra.nav ?? []);
    case 'troubleshooting':
      return troubleHome(site, data, extra.nav ?? []);
    case 'changelog':
      return changelogHome(site, data, extra.updates ?? []);
  }
}

function hubHome(
  site: SiteContext,
  data: { collections: CollectionCard[]; popular: ArticleCard[] },
) {
  const collections = paletteTints(data.collections, site.tints);
  return html`
<div class="hc-hub-hero">
  <div class="hc-hub-hero__inner">
    <h1>How can we help?</h1>
    <p>${site.agent ? `Search the ${site.productName} help center, or ask ${site.agent.name}.` : `Search the ${site.productName} help center.`}</p>
    ${site.search ? searchForm(site) : null}
    ${askButton(site)}
  </div>
</div>
<div class="hc-shell hc-rise">
  ${
    collections.length === 0
      ? emptyState()
      : html`<section class="hc-hub-grid" aria-label="Topics">${join(
          collections.map(
            (
              entry,
            ) => html`<a class="hc-hub-card" data-tint="${entry.tint}" href="${collectionHref(site, entry.id)}">
      <span class="hc-hub-card__icon">${raw(iconOr(entry.icon, 'knowledge', 20))}</span>
      <span class="hc-hub-card__title">${entry.title}</span>
      ${entry.description ? html`<span class="hc-hub-card__desc">${entry.description}</span>` : null}
      <span class="hc-hub-card__count">${count(entry.articles)}</span>
    </a>`,
          ),
        )}</section>`
  }
  ${
    data.popular.length > 0
      ? html`<section class="hc-hub-popular" aria-labelledby="hc-popular">
          <h2 id="hc-popular">Popular articles</h2>
          <ul>${join(
            data.popular.map(
              (article) =>
                html`<li><a href="${articleHref(site, article.slug)}">${article.title}${raw(icon('chevron', 15))}</a></li>`,
            ),
          )}</ul>
        </section>`
      : null
  }
</div>`;
}

function docsHome(
  layout: 'docs' | 'api',
  site: SiteContext,
  data: { collections: CollectionCard[] },
  extra: LayoutData,
) {
  const nav = extra.nav ?? [];
  const descriptions = new Map(data.collections.map((c) => [c.id, c.description]));
  return html`
  <div class="hc-docs-intro">
    <h1>${layout === 'api' ? `${site.productName} developer docs` : `${site.productName} documentation`}</h1>
    <p>${
      layout === 'api'
        ? 'Guides and reference for building with the API, with code beside every explanation.'
        : 'Everything about using it, from your first steps to the details.'
    }</p>
    ${askButton(site)}
  </div>
  ${
    nav.length === 0
      ? emptyState()
      : html`<div class="hc-docs-sections">${join(
          nav.map(
            (
              collection,
            ) => html`<section class="hc-docs-section" aria-labelledby="hc-c-${collection.id}">
      <h2 id="hc-c-${collection.id}"><a href="${collectionHref(site, collection.id)}">${collection.title}</a></h2>
      ${descriptions.get(collection.id) ? html`<p>${descriptions.get(collection.id)}</p>` : null}
      <ul>${join(
        collection.articles
          .slice(0, 6)
          .map(
            (article) =>
              html`<li><a href="${articleHref(site, article.slug)}">${article.title}</a></li>`,
          ),
      )}</ul>
      ${
        collection.articles.length > 6
          ? html`<a class="hc-docs-more" href="${collectionHref(site, collection.id)}">All ${String(collection.articles.length)} articles</a>`
          : null
      }
    </section>`,
          ),
        )}</div>`
  }`;
}

function guideHome(site: SiteContext, nav: NavCollection[]) {
  const total = nav.reduce((sum, c) => sum + c.articles.length, 0);
  return html`
<div class="hc-guide hc-rise">
  <header class="hc-guide__head">
    <h1>Get started with ${site.productName}</h1>
    <p>${String(nav.length)} ${nav.length === 1 ? 'chapter' : 'chapters'}, ${String(total)} ${total === 1 ? 'step' : 'steps'}. Work through them in order, or jump to the one you need.</p>
    ${site.search ? searchForm(site) : null}
  </header>
  ${
    nav.length === 0
      ? emptyState()
      : html`<ol class="hc-chapters">${join(
          nav.map(
            (collection, index) => html`<li class="hc-chapter">
      <span class="hc-chapter__num" aria-hidden="true">${String(index + 1)}</span>
      <div class="hc-chapter__body">
        <h2><a href="${collectionHref(site, collection.id)}">${collection.title}</a></h2>
        <ol class="hc-chapter__steps">${join(
          collection.articles.map(
            (article) =>
              html`<li><a href="${articleHref(site, article.slug)}">${article.title}</a>${
                (site.readingTime ?? true)
                  ? html`<span class="hc-chapter__min">${String(article.readingMinutes)} min</span>`
                  : null
              }</li>`,
          ),
        )}</ol>
      </div>
    </li>`,
          ),
        )}</ol>`
  }
  ${stillStuck(site)}
</div>`;
}

function troubleHome(
  site: SiteContext,
  data: { collections: CollectionCard[]; popular: ArticleCard[] },
  nav: NavCollection[],
) {
  const problems = commonProblems(nav, data.popular);
  return html`
<div class="hc-trouble hc-rise">
  <header class="hc-trouble__head">
    <h1>What is going wrong?</h1>
    <p>Describe the problem in a few words, or pick it from the list.</p>
    ${site.search ? searchForm(site) : null}
  </header>
  ${
    problems.length > 0
      ? html`<section aria-labelledby="hc-common"><h2 id="hc-common" class="hc-trouble__title">Common problems</h2>${problemList(site, problems)}</section>`
      : null
  }
  ${
    data.collections.length > 0
      ? html`<section aria-labelledby="hc-topics"><h2 id="hc-topics" class="hc-trouble__title">Browse by topic</h2>
          <ul class="hc-topics">${join(
            data.collections.map(
              (c) =>
                html`<li><a href="${collectionHref(site, c.id)}">${raw(iconOr(c.icon, 'knowledge', 16))}<span>${c.title}</span><span class="hc-topics__n">${String(c.articles)}</span></a></li>`,
            ),
          )}</ul></section>`
      : emptyState()
  }
  ${stillStuck(site)}
</div>`;
}

/**
 * The problems a troubleshooting home opens on: the articles of collections
 * named for problems, else the most read, else the first articles there are.
 */
export function commonProblems(
  nav: NavCollection[],
  popular: ArticleCard[],
  limit = 6,
): NavArticle[] {
  const named = nav.filter((c) =>
    /troubl|problem|issue|error|fix|known/i.test(`${c.id} ${c.title}`),
  );
  const fromNamed = named.flatMap((c) => c.articles);
  if (fromNamed.length > 0) return fromNamed.slice(0, limit);
  if (popular.length > 0) return popular.slice(0, limit);
  return nav.flatMap((c) => c.articles).slice(0, limit);
}

function problemList(site: SiteContext, problems: NavArticle[]): RawHtml {
  return html`<div class="hc-problems">${join(
    problems.map(
      (problem, index) => html`<details class="hc-problem"${index === 0 ? raw(' open') : null}>
      <summary><span>${problem.title}</span>${raw(icon('chevron', 16))}</summary>
      <div class="hc-problem__body">
        ${problem.description ? html`<p>${problem.description}</p>` : null}
        <a href="${articleHref(site, problem.slug)}">Read the fix</a>
      </div>
    </details>`,
    ),
  )}</div>`;
}

function changelogHome(
  site: SiteContext,
  data: { collections: CollectionCard[]; popular: ArticleCard[] },
  updates: ChangelogEntryView[],
) {
  const collections = paletteTints(data.collections, site.tints);
  return html`
<div class="hc-shell hc-rise">
  <header class="hc-cl-head">
    <h1>What is new in ${site.productName}</h1>
    <p>The latest changes first, then everything you need to use them.</p>
    ${site.search ? searchForm(site) : null}
  </header>
  ${
    site.changelogEnabled && updates.length > 0
      ? html`<section class="hc-cl-latest" aria-labelledby="hc-latest">
          <div class="hc-cl-latest__head"><h2 id="hc-latest">Latest updates</h2><a href="${siteLink(site, '/changelog')}">All updates</a></div>
          <ol class="hc-timeline">${join(updates.map((entry) => timelineEntry(site, entry)))}</ol>
        </section>`
      : null
  }
  ${
    collections.length === 0
      ? emptyState()
      : html`<section aria-labelledby="hc-guides"><h2 id="hc-guides" class="hc-cl-title">Guides</h2>
          <div class="hc-cl-grid">${join(
            collections.map(
              (
                c,
              ) => html`<a class="hc-cl-card" data-tint="${c.tint}" href="${collectionHref(site, c.id)}">
        <span class="hc-hub-card__icon">${raw(iconOr(c.icon, 'knowledge', 18))}</span>
        <span><strong>${c.title}</strong><small>${count(c.articles)}</small></span>
      </a>`,
            ),
          )}</div></section>`
  }
</div>`;
}

function timelineEntry(site: SiteContext, entry: ChangelogEntryView): RawHtml {
  const href = siteLink(site, `/changelog/${encodeURIComponent(entry.version || entry.id)}`);
  return html`<li class="hc-timeline__item">
    <time>${formatDate(entry.publishedAt ?? '', site)}</time>
    <div>
      <div class="hc-timeline__tags">${entry.version ? html`<span class="hc-tag">${entry.version}</span>` : null}${join(
        entry.tags.map((tag) => html`<span class="hc-chip">${tag}</span>`),
      )}</div>
      <h3><a href="${href}">${entry.title}</a></h3>
      ${entry.summary ? html`<p>${entry.summary}</p>` : null}
    </div>
  </li>`;
}

/* ------------------------------------------------------------ collection */

export function layoutCollection(
  layout: DrawnLayout,
  site: SiteContext,
  data: { collection: CollectionCard; articles: ArticleCard[] },
  extra: LayoutData,
): RawHtml {
  const { collection, articles } = data;
  switch (layout) {
    case 'hub':
      return html`
<div class="hc-band"><div class="hc-band__inner">
  ${crumbs(site, [{ label: collection.title }])}
  <h1>${collection.title}</h1>
  ${collection.description ? html`<p>${collection.description}</p>` : null}
</div></div>
<div class="hc-shell hc-rise">
  <ul class="hc-tiles">${join(
    articles.map(
      (article) => html`<li><a href="${articleHref(site, article.slug)}">
      <strong>${article.title}</strong>
      ${article.description ? html`<span>${article.description}</span>` : null}
    </a></li>`,
    ),
  )}</ul>
</div>`;
    case 'docs':
    case 'api':
      return withSidebar(
        layout,
        site,
        extra.nav ?? [],
        { collection: collection.id },
        html`${crumbs(site, [{ label: collection.title }])}
  <h1 class="hc-docs-title">${collection.title}</h1>
  ${collection.description ? html`<p class="hc-lede">${collection.description}</p>` : null}
  <ul class="hc-list">${join(articles.map((a) => articleRow(site, a)))}</ul>`,
      );
    case 'guide': {
      return html`
<div class="hc-guide hc-rise">
  ${crumbs(site, [{ label: collection.title }])}
  <h1 class="hc-guide__title">${collection.title}</h1>
  ${collection.description ? html`<p class="hc-lede">${collection.description}</p>` : null}
  ${track(articles.length, 0)}
  <ol class="hc-steps-list">${join(
    articles.map(
      (article, index) => html`<li>
      <span class="hc-steps-list__num" aria-hidden="true">${String(index + 1)}</span>
      <a href="${articleHref(site, article.slug)}"><strong>${article.title}</strong>${
        article.description ? html`<span>${article.description}</span>` : null
      }</a>
    </li>`,
    ),
  )}</ol>
</div>`;
    }
    case 'troubleshooting':
      return html`
<div class="hc-trouble hc-rise">
  ${crumbs(site, [{ label: collection.title }])}
  <h1 class="hc-guide__title">${collection.title}</h1>
  <p class="hc-lede">${collection.description ?? 'Find your symptom and follow the fix.'}</p>
  ${problemList(site, articles)}
  ${stillStuck(site)}
</div>`;
    case 'changelog':
      return html`
<div class="hc-shell hc-rise">
  <div class="hc-layout">
    <div>
      ${crumbs(site, [{ label: collection.title }])}
      <h1 class="hc-docs-title">${collection.title}</h1>
      ${collection.description ? html`<p class="hc-lede">${collection.description}</p>` : null}
      <ul class="hc-list">${join(articles.map((a) => articleRow(site, a)))}</ul>
    </div>
    ${recentUpdates(site, extra.updates ?? [])}
  </div>
</div>`;
  }
}

/* --------------------------------------------------------------- article */

export function layoutArticle(
  layout: DrawnLayout,
  site: SiteContext,
  article: ArticleView,
  related: RelatedArticle[],
  extra: LayoutData,
): RawHtml {
  const trail = [
    {
      label: article.collectionTitle ?? article.collection,
      href: collectionHref(site, article.collection),
    },
    { label: article.title },
  ];
  const body = html`<div class="hc-body">${raw(article.bodyHtml)}</div>`;
  const toc = article.headings.filter((h) => h.depth === 2 || h.depth === 3);
  const tocNav =
    toc.length > 1
      ? html`<nav class="hc-otp" aria-label="On this page"><p>On this page</p><ol>${join(
          toc.map(
            (h) => html`<li data-depth="${String(h.depth)}"><a href="#${h.id}">${h.text}</a></li>`,
          ),
        )}</ol></nav>`
      : null;
  const end = html`${ratingBlock(site, article)}${relatedList(site, related)}`;

  switch (layout) {
    case 'hub':
      return html`
<div class="hc-band"><div class="hc-band__inner">
  ${crumbs(site, trail)}
  <h1>${article.title}</h1>
  ${article.description ? html`<p>${article.description}</p>` : null}
</div></div>
<div class="hc-shell hc-rise">
  <div class="hc-layout">
    <article class="hc-article">${meta(site, article)}${body}${end}${still(site)}</article>
    ${tocNav ? html`<aside class="hc-toc-wrap">${tocNav}</aside>` : null}
  </div>
</div>
${ratingScript(site, article.slug)}`;
    case 'docs': {
      const { previous, next } = neighbours(extra.nav ?? [], article.slug);
      return html`${withSidebar(
        'docs',
        site,
        extra.nav ?? [],
        { collection: article.collection, slug: article.slug },
        html`<div class="hc-docs-article">
    <article class="hc-article">
      ${crumbs(site, trail)}
      <h1>${article.title}</h1>
      ${article.description ? html`<p class="hc-lede">${article.description}</p>` : null}
      ${meta(site, article)}
      ${body}
      ${pager(site, previous, next)}
      ${end}
      ${still(site)}
    </article>
    ${tocNav ? html`<aside class="hc-toc-wrap">${tocNav}</aside>` : null}
  </div>`,
      )}${ratingScript(site, article.slug)}`;
    }
    case 'api': {
      const { previous, next } = neighbours(extra.nav ?? [], article.slug);
      const sections = article.sections ?? [{ proseHtml: article.bodyHtml, code: [] }];
      return html`${withSidebar(
        'api',
        site,
        extra.nav ?? [],
        { collection: article.collection, slug: article.slug },
        html`<article class="hc-article hc-api-article">
    <div class="hc-api-row hc-api-row--head">
      <div class="hc-api-prose">
        ${crumbs(site, trail)}
        <h1>${article.title}</h1>
        ${article.description ? html`<p class="hc-lede">${article.description}</p>` : null}
        ${meta(site, article)}
      </div>
      <div class="hc-api-code" aria-hidden="true"></div>
    </div>
    ${join(
      sections.map(
        (
          section,
        ) => html`<div class="hc-api-row${section.code.length === 0 ? ' hc-api-row--prose' : ''}">
      <div class="hc-api-prose hc-body">${raw(section.proseHtml)}</div>
      ${
        section.code.length > 0
          ? html`<div class="hc-api-code">${join(
              section.code.map(
                (sample) =>
                  html`<figure class="hc-sample">${
                    sample.lang ? html`<figcaption>${sample.lang}</figcaption>` : null
                  }${raw(sample.html)}</figure>`,
              ),
            )}</div>`
          : html`<div class="hc-api-code" aria-hidden="true"></div>`
      }
    </div>`,
      ),
    )}
    <div class="hc-api-row hc-api-row--prose"><div class="hc-api-prose">${pager(site, previous, next)}${end}${still(site)}</div><div class="hc-api-code" aria-hidden="true"></div></div>
  </article>`,
      )}${ratingScript(site, article.slug)}`;
    }
    case 'guide': {
      const chapter = (extra.nav ?? []).find((c) => c.id === article.collection);
      const steps = chapter?.articles ?? [];
      const at = steps.findIndex((s) => s.slug === article.slug);
      const previous = at > 0 ? steps[at - 1]! : null;
      const next = at >= 0 && at < steps.length - 1 ? steps[at + 1]! : null;
      return html`
<div class="hc-guide hc-rise">
  ${crumbs(site, trail)}
  ${
    at >= 0
      ? html`<p class="hc-guide__step">Step ${String(at + 1)} of ${String(steps.length)} in ${chapter?.title ?? ''}</p>${track(steps.length, at + 1)}`
      : null
  }
  <article class="hc-article">
    <h1>${article.title}</h1>
    ${article.description ? html`<p class="hc-lede">${article.description}</p>` : null}
    ${meta(site, article)}
    ${body}
    ${guidePager(site, previous, next)}
    ${end}
  </article>
  ${stillStuck(site)}
</div>
${ratingScript(site, article.slug)}`;
    }
    case 'troubleshooting':
      return html`
<div class="hc-trouble hc-rise">
  ${crumbs(site, trail)}
  <article class="hc-article">
    <h1>${article.title}</h1>
    ${article.description ? html`<p class="hc-lede">${article.description}</p>` : null}
    ${meta(site, article)}
    ${body}
    ${end}
  </article>
  ${stillStuck(site)}
</div>
${ratingScript(site, article.slug)}`;
    case 'changelog':
      return html`
<div class="hc-shell hc-rise">
  ${crumbs(site, trail)}
  <div class="hc-layout">
    <article class="hc-article"><h1>${article.title}</h1>${meta(site, article)}${body}${end}${still(site)}</article>
    <aside class="hc-side">${tocNav}${recentUpdates(site, extra.updates ?? [])}</aside>
  </div>
</div>
${ratingScript(site, article.slug)}`;
  }
}

/* ----------------------------------------------------------- code split */

/**
 * The developer layout's split of an article's Markdown: a section per H2
 * (and one for anything before the first), each section's top-level code
 * fences taken out of its prose. Code inside steps, tabs or other blocks
 * stays where it is, since it belongs to them.
 */
export function splitCodeSections(
  markdown: string,
): { prose: string; code: { lang: string; source: string }[] }[] {
  const sections: { prose: string[]; code: { lang: string; source: string }[] }[] = [
    { prose: [], code: [] },
  ];
  const lines = markdown.split('\n');
  let depth = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const current = sections[sections.length - 1]!;
    const fence = /^ {0,3}```(.*)$/.exec(line);
    if (fence) {
      // A whole fence, to its closing line.
      const block = [line];
      let j = i + 1;
      while (j < lines.length && !/^ {0,3}```/.test(lines[j]!)) block.push(lines[j++]!);
      if (j < lines.length) block.push(lines[j]!);
      if (depth === 0) current.code.push({ lang: fence[1]!.trim(), source: block.join('\n') });
      else current.prose.push(...block);
      i = j;
      continue;
    }
    if (/^:::\w/.test(line)) depth++;
    else if (line.trim() === ':::' && depth > 0) depth--;
    if (depth === 0 && /^## /.test(line) && current.prose.join('').trim() + current.code.length) {
      sections.push({ prose: [line], code: [] });
      continue;
    }
    current.prose.push(line);
  }
  return sections
    .map((s) => ({ prose: s.prose.join('\n').trim(), code: s.code }))
    .filter((s) => s.prose || s.code.length > 0);
}

/* ---------------------------------------------------------------- pieces */

function withSidebar(
  layout: 'docs' | 'api',
  site: SiteContext,
  nav: NavCollection[],
  current: { collection: string; slug?: string } | null,
  main: RawHtml,
): RawHtml {
  const tree = html`<nav class="hc-sidenav" aria-label="${layout === 'api' ? 'Developer docs' : 'Documentation'}">${join(
    nav.map(
      (collection) => html`<div class="hc-sidenav__group">
      <a class="hc-sidenav__title" href="${collectionHref(site, collection.id)}"${
        current && !current.slug && current.collection === collection.id
          ? raw(' aria-current="page"')
          : null
      }>${collection.title}</a>
      <ul>${join(
        collection.articles.map(
          (article) =>
            html`<li><a href="${articleHref(site, article.slug)}"${
              current?.slug === article.slug ? raw(' aria-current="page"') : null
            }>${article.title}</a></li>`,
        ),
      )}</ul>
    </div>`,
    ),
  )}</nav>`;
  return html`
<div class="hc-docs hc-docs--${layout}">
  <aside class="hc-docs__side">
    <details class="hc-docs__fold"><summary>${raw(icon('knowledge', 16))}<span>Browse the docs</span></summary>${tree}</details>
    <div class="hc-docs__tree">${tree}</div>
  </aside>
  <div class="hc-docs__main hc-rise">${main}</div>
</div>`;
}

function crumbs(site: SiteContext, trail: { label: string; href?: string }[]): RawHtml {
  return html`<nav class="hc-breadcrumb" aria-label="Breadcrumb"><a href="${siteLink(site)}">Help</a>${join(
    trail.map((step) =>
      step.href
        ? html`<span aria-hidden="true">/</span><a href="${step.href}">${step.label}</a>`
        : html`<span aria-hidden="true">/</span><span aria-current="page">${step.label}</span>`,
    ),
  )}</nav>`;
}

function meta(site: SiteContext, article: ArticleView): RawHtml {
  return html`<div class="hc-article__meta">
    ${(site.readingTime ?? true) ? html`<span>${String(article.readingMinutes)} min read</span>` : null}
    <span>Updated ${formatDate(article.updatedAt, site)}</span>
    ${article.appliesTo ? html`<span class="hc-chip">${article.appliesTo}</span>` : null}
    ${article.editUrl ? html`<a href="${raw(safeHref(article.editUrl))}" target="_blank" rel="noopener noreferrer">Edit this page</a>` : null}
  </div>`;
}

function relatedList(site: SiteContext, related: RelatedArticle[]): RawHtml | null {
  if (related.length === 0) return null;
  return html`<div class="hc-section hc-related"><h2>Related</h2><ul class="hc-list">${join(
    related.map(
      (item) =>
        html`<li><a href="${articleHref(site, item.slug)}"><div class="hc-list__main"><p class="hc-list__title">${item.title}</p></div></a></li>`,
    ),
  )}</ul></div>`;
}

function still(site: SiteContext): RawHtml | null {
  return site.agent
    ? html`<p class="hc-still" data-hc-ask-row hidden>Still stuck? ${askButton(site)}</p>`
    : null;
}

/** The dark "Still stuck?" box: the assistant, else the support email, else nothing. */
function stillStuck(site: SiteContext): RawHtml | null {
  const contact = site.supportEmail
    ? html`<a class="hc-stuck__mail" href="${supportMailto(site.supportEmail)}">Contact support</a>`
    : null;
  if (!site.agent && !contact) return null;
  return html`<aside class="hc-stuck" aria-label="Still stuck">
    <div><strong>Still stuck?</strong><span>${site.agent ? `Ask ${site.agent.name}, or talk to the team.` : 'Write to the team and a person will answer.'}</span></div>
    <div class="hc-stuck__actions">${askButton(site, 'Ask a question')}${contact}</div>
  </aside>`;
}

function recentUpdates(site: SiteContext, updates: ChangelogEntryView[]): RawHtml | null {
  if (!site.changelogEnabled || updates.length === 0) return null;
  return html`<nav class="hc-recent" aria-labelledby="hc-recent"><p id="hc-recent">Recent updates</p><ol>${join(
    updates.map(
      (entry) =>
        html`<li><a href="${siteLink(site, `/changelog/${encodeURIComponent(entry.version || entry.id)}`)}">${entry.title}</a><time>${formatDate(entry.publishedAt ?? '', site)}</time></li>`,
    ),
  )}</ol><a class="hc-recent__all" href="${siteLink(site, '/changelog')}">All updates</a></nav>`;
}

/** The progress track: one segment per step, the first `done` filled. */
function track(steps: number, done: number): RawHtml | null {
  if (steps < 2) return null;
  return html`<div class="hc-track" role="img" aria-label="${done > 0 ? `Step ${done} of ${steps}` : `${steps} steps`}">${join(
    Array.from(
      { length: steps },
      (_, i) => html`<span${i < done ? raw(' class="on"') : null}></span>`,
    ),
  )}</div>`;
}

/** The article before and after this one, in sidebar order. */
export function neighbours(
  nav: NavCollection[],
  slug: string,
): { previous: NavArticle | null; next: NavArticle | null } {
  const flat = nav.flatMap((c) => c.articles);
  const at = flat.findIndex((a) => a.slug === slug);
  if (at === -1) return { previous: null, next: null };
  return { previous: flat[at - 1] ?? null, next: flat[at + 1] ?? null };
}

function pager(
  site: SiteContext,
  previous: NavArticle | null,
  next: NavArticle | null,
): RawHtml | null {
  if (!previous && !next) return null;
  return html`<nav class="hc-pager" aria-label="More articles">${
    previous
      ? html`<a class="hc-pager__prev" href="${articleHref(site, previous.slug)}"><small>Previous</small><span>${previous.title}</span></a>`
      : html`<span></span>`
  }${
    next
      ? html`<a class="hc-pager__next" href="${articleHref(site, next.slug)}"><small>Next</small><span>${next.title}</span></a>`
      : null
  }</nav>`;
}

function guidePager(
  site: SiteContext,
  previous: NavArticle | null,
  next: NavArticle | null,
): RawHtml | null {
  if (!previous && !next) return null;
  return html`<nav class="hc-guide-pager" aria-label="Steps">${
    previous
      ? html`<a class="hc-guide-pager__back" href="${articleHref(site, previous.slug)}">${raw(icon('back', 15))}<span>${previous.title}</span></a>`
      : html`<span></span>`
  }${
    next
      ? html`<a class="hc-guide-pager__next" href="${articleHref(site, next.slug)}"><small>Next step</small><span>${next.title}</span></a>`
      : html`<span class="hc-guide-pager__done">${raw(icon('check', 16))}<span>Last step in this chapter</span></span>`
  }</nav>`;
}

function emptyState(): RawHtml {
  return html`<div class="hc-empty"><h2>Nothing here yet</h2><p>Published articles appear here.</p></div>`;
}

function count(n: number): string {
  return `${n} ${n === 1 ? 'article' : 'articles'}`;
}

function collectionHref(site: SiteContext, id: string): string {
  return siteLink(site, `/c/${encodeURIComponent(id)}`);
}

function articleHref(site: SiteContext, slug: string): string {
  return siteLink(site, `/${slugPath(slug)}`);
}
