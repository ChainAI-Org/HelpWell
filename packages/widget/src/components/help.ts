/**
 * The Help tab: collections, an article, and the search that spans both.
 */

import { headerPatternFill, withoutRepeatedTitle } from '@helpwell/ui';
import type { ViewContext } from '../context.js';
import { h, replace } from '../dom.js';
import { renderRich } from '../media.js';
import { skeletonSwap } from '../skeleton.js';
import {
  empty,
  formatDate,
  iconEl,
  page,
  skeletonCards,
  skeletonLines,
  titleCase,
} from './common.js';
import { searchBox } from './home.js';
import {
  ARTICLE_GLYPH,
  type CategoryLook,
  categoryLooks,
  collectionTile,
  richList,
  richRow,
} from './rich-cards.js';

export function helpView(context: ViewContext): HTMLElement {
  const results = h('div', {});
  const list = h('div', {});
  const wrap = h('div', {});
  const popular = h('div', {});
  const sub = h('p', { class: 'helpHero__sub', text: 'Search the docs, or browse below.' });
  const pattern = context.state.config?.widget.appearance?.pattern ?? 'waves';
  const fill = headerPatternFill(pattern) ?? headerPatternFill('waves');

  // The search under a wash of the accent, then the collections as tiles with their own icons,
  // then the articles people open first.
  const view = page(
    h(
      'div',
      { class: 'section', style: { paddingBottom: '0' } },
      h(
        'div',
        { class: 'helpHero' },
        h('span', {
          class: 'helpHero__wash',
          'aria-hidden': 'true',
          style: fill ? { backgroundImage: fill.image, backgroundSize: fill.size } : {},
        }),
        h('h2', { class: 'helpHero__title', text: 'How can we help?' }),
        sub,
        searchBox(context, results, 'Search articles…'),
      ),
      results,
    ),
    h(
      'div',
      { class: 'section' },
      h(
        'div',
        { class: 'blockHead' },
        h('h3', { class: 'blockHead__title', text: 'Browse by topic' }),
      ),
      wrap,
    ),
    popular,
  );

  const reveal = skeletonSwap(wrap, skeletonCards(4), list);

  const collections = context.api.collections(context.signal);
  void collections
    .then(({ items }) => {
      if (items.length === 0) {
        replace(list, empty('help', 'No articles yet', 'The docs live in the product repo.'));
      } else {
        const total = items.reduce((sum, entry) => sum + (Number(entry.articles) || 0), 0);
        sub.textContent = `${total} ${total === 1 ? 'article' : 'articles'} in ${items.length} ${items.length === 1 ? 'topic' : 'topics'}.`;
        replace(
          list,
          h(
            'div',
            { class: 'kbGrid' },
            ...items.map((entry) =>
              collectionTile({
                icon: entry.icon,
                tint: entry.tint,
                title: entry.title,
                description: entry.description,
                articles: entry.articles,
                onClick: () =>
                  context.go({ name: 'collection', collection: entry.id, title: entry.title }),
              }),
            ),
          ),
        );
      }
      reveal();
    })
    .catch(() => {
      replace(list, empty('offline', 'Could not load the help center'));
      reveal();
    });

  // The first few in the help center's own order: what the team put up front.
  void Promise.all([
    context.api.articles(undefined, context.signal),
    collections
      .then(({ items }) => categoryLooks(items))
      .catch(() => new Map<string, CategoryLook>()),
  ])
    .then(([{ items }, categories]) => {
      const top = items.slice(0, 4);
      if (!top.length) return;
      replace(
        popular,
        h(
          'div',
          { class: 'section' },
          h(
            'div',
            { class: 'blockHead' },
            h('h3', { class: 'blockHead__title', text: 'Popular articles' }),
          ),
          richList(
            ...top.map((article) =>
              richRow({
                glyph: categories.get(article.collection)?.glyph ?? ARTICLE_GLYPH,
                tint: categories.get(article.collection)?.tint ?? null,
                title: article.title,
                meta: article.description ?? `${article.reading_minutes} min read`,
                onClick: () =>
                  context.go({ name: 'article', slug: article.slug, from: context.state.view }),
              }),
            ),
          ),
        ),
      );
    })
    .catch(() => {
      // The collections are enough on their own.
    });

  return view;
}

export function collectionView(context: ViewContext, collection: string): HTMLElement {
  const list = h('div', {});
  const wrap = h('div', { style: { padding: '12px 12px 8px' } });
  const reveal = skeletonSwap(
    wrap,
    h('div', { style: { padding: '16px' } }, skeletonCards(5)),
    list,
  );

  void context.api
    .articles(collection, context.signal)
    .then(({ items }) => {
      replace(
        list,
        richList(
          ...items.map((article) =>
            richRow({
              glyph: ARTICLE_GLYPH,
              title: article.title,
              meta: article.description ?? `${article.reading_minutes} min read`,
              onClick: () =>
                context.go({ name: 'article', slug: article.slug, from: context.state.view }),
            }),
          ),
        ),
      );
      reveal();
    })
    .catch(() => {
      replace(list, empty('offline', 'Could not load these articles'));
      reveal();
    });

  return page(wrap);
}

export function articleView(context: ViewContext, slug: string): HTMLElement {
  const content = h('div', {});
  const wrap = h('div', { class: 'article' });
  const reveal = skeletonSwap(
    wrap,
    h('div', { style: { paddingTop: '16px' } }, skeletonLines(7)),
    content,
  );

  void context.api
    .article(slug, context.signal)
    .then(({ article, related }) => {
      const meta = [
        article.collection_title ?? titleCase(article.collection),
        context.state.config?.helpCenter.readingTime ? `${article.reading_minutes} min read` : null,
        article.updated_at ? `Updated ${formatDate(article.updated_at)}` : null,
      ]
        .filter(Boolean)
        .join(' · ');

      const body = h('div', { class: 'article__body' });
      // The body is Markdown from the customer's repo, rendered through the
      // same strict path as everything else so a stray script tag is inert.
      // The view draws the title above the body, so an opening `# Title`
      // that repeats it is dropped rather than shown twice.
      body.appendChild(renderRich(withoutRepeatedTitle(article.body, article.title)));

      replace(
        content,
        h('h1', { text: article.title }),
        h('p', { class: 'article__meta', text: meta }),
        article.applies_to
          ? h('p', { class: 'chip', text: `Applies to ${article.applies_to}` })
          : null,
        body,
        context.state.config?.helpCenter.ratings ? ratingBlock(context, slug) : null,
        related.length > 0
          ? h(
              'div',
              { style: { marginTop: '24px' } },
              h('h3', { class: 'section__title', text: 'Related' }),
              ...related.map((hit) =>
                h(
                  'button',
                  {
                    class: 'card',
                    type: 'button',
                    on: {
                      click: () =>
                        context.go({
                          name: 'article',
                          slug: hit.slug,
                          from: context.state.view,
                        }),
                    },
                  },
                  h('p', { class: 'card__title', text: hit.title }),
                ),
              ),
            )
          : null,
        // Always an escape hatch: the article may not have covered it.
        h(
          'div',
          { style: { marginTop: '20px' } },
          h('button', {
            class: 'ghost',
            type: 'button',
            text: 'Still stuck? Ask the assistant',
            on: { click: () => context.go({ name: 'chat', conversationId: null }) },
          }),
        ),
      );
      reveal();
    })
    .catch(() => {
      replace(content, empty('offline', 'Could not load this article'));
      reveal();
    });

  return page(wrap);
}

function ratingBlock(context: ViewContext, slug: string): HTMLElement {
  const block = h('div', { class: 'rate' });
  const question = h('p', { class: 'rate__q', text: 'Was this helpful?' });
  const buttons = h('div', { class: 'rate__buttons' });

  const rate = (value: 'up' | 'down') => {
    up.setAttribute('aria-pressed', String(value === 'up'));
    down.setAttribute('aria-pressed', String(value === 'down'));
    void context.api.rateArticle(slug, value).catch(() => {
      // Silent: a lost rating is not the reader's problem.
    });

    question.textContent =
      value === 'up' ? 'Thanks for letting us know.' : 'Thanks — we will improve this.';
    if (value === 'down') {
      replace(
        buttons,
        h('button', {
          class: 'ghost',
          type: 'button',
          text: 'Tell the assistant what was missing',
          on: { click: () => context.go({ name: 'chat', conversationId: null }) },
        }),
      );
    }
  };

  const up = h('button', {
    class: 'rate__btn',
    type: 'button',
    'aria-pressed': 'false',
    on: { click: () => rate('up') },
  });
  up.append(iconEl('thumbUp'), h('span', { text: 'Yes' }));

  const down = h('button', {
    class: 'rate__btn',
    type: 'button',
    'aria-pressed': 'false',
    on: { click: () => rate('down') },
  });
  down.append(iconEl('thumbDown'), h('span', { text: 'No' }));

  buttons.append(up, down);
  block.append(question, buttons);
  return block;
}
