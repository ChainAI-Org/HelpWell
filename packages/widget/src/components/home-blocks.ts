/**
 * The blocks the Home tab is built from, and the seam for new ones.
 *
 * `widget.home.blocks` is an ordered list. Each entry names a type; the
 * renderer for that type draws it, or draws nothing when it has nothing to
 * say (no open conversation, no status configured). A type with no renderer
 * is skipped, never an error, so a config written for a newer widget, or a
 * block whose renderer a feature registers later (`form`), cannot break Home.
 *
 * `registerHomeBlock(type, renderer)` adds or replaces a renderer.
 */

import { iconOr, videoEmbed } from '@helpwell/ui';
import type { BlogPost, HomeBlock, HomeBlockPages } from '../api.js';
import type { ViewContext } from '../context.js';
import { h, markedSnippet, replace, svg } from '../dom.js';
import { icons } from '../icons.js';
import { renderRich, safeMediaUrl, videoFacade } from '../media.js';
import { safeHttpUrl } from '../sanitize.js';
import { matchPath } from '../state.js';
import { STATUS_TEXT } from '../status.js';
import { iconEl, relativeTime, row, section, titleCase } from './common.js';
import {
  ARTICLE_GLYPH,
  type CategoryLook,
  categoryLooks,
  richList,
  richRow,
  UPDATE_GLYPH,
} from './rich-cards.js';

/** Draws one block. Return null to draw nothing. */
export type HomeBlockRenderer = (block: HomeBlock, context: ViewContext) => Node | null;

const registered = new Map<string, HomeBlockRenderer>();

/**
 * Teach Home a block type, or replace how a built-in one draws. Returns a
 * function that takes it away again.
 */
export function registerHomeBlock(type: string, renderer: HomeBlockRenderer): () => void {
  registered.set(type, renderer);
  return () => {
    if (registered.get(type) === renderer) registered.delete(type);
  };
}

/** What Home showed before it had blocks, in the same order. */
export const DEFAULT_HOME_BLOCKS: HomeBlock[] = [
  { type: 'search' },
  { type: 'conversation' },
  { type: 'newConversation' },
  { type: 'updates', title: "What's new", count: 3 },
  { type: 'status' },
];

/** One block, or null. A renderer that throws costs its block, not the tab. */
export function renderHomeBlock(block: HomeBlock, context: ViewContext): Node | null {
  if (!block || typeof block !== 'object' || typeof block.type !== 'string') return null;
  const renderer = registered.get(block.type) ?? BUILT_IN[block.type];
  if (!renderer) return null;
  if (!onThisPage(block.pages, currentPath())) return null;
  try {
    const drawn = renderer(block, context);
    return drawn ?? (context.store.state.samples ? sampleBlock(block) : null);
  } catch (error) {
    console.warn(`helpwell: the "${block.type}" block on Home did not render.`, error);
    return null;
  }
}

/**
 * Whether a block's page rules let it show on this path: exclude wins, and no
 * include means every page. The same globs as the widget's display rules.
 */
export function onThisPage(pages: HomeBlockPages | undefined, path: string): boolean {
  if (!pages || typeof pages !== 'object') return true;
  const include = Array.isArray(pages.include) ? pages.include.filter(Boolean) : [];
  const exclude = Array.isArray(pages.exclude) ? pages.exclude.filter(Boolean) : [];
  if (exclude.some((pattern) => matchPath(pattern, path))) return false;
  return include.length === 0 || include.some((pattern) => matchPath(pattern, path));
}

function currentPath(): string {
  return typeof location === 'undefined' ? '/' : location.pathname;
}

/** How long after it starts an event stays on Home: people still join late. */
const EVENT_GRACE_MS = 2 * 60 * 60 * 1000;

/* -------------------------------------------------------------- built in */

const BUILT_IN: Record<string, HomeBlockRenderer> = {
  search: (_block, context) => {
    const results = h('div', {});
    return h('div', { class: 'section' }, searchBox(context, results), results);
  },

  // An open conversation is the most likely reason they came back. One the
  // team closed is left off: a new question starts fresh, with the agent, and
  // the closed one stays under Messages.
  conversation: (_block, context) => {
    const { store } = context;
    const id = store.state.conversationId;
    if (!id || store.state.conversationClosed) return null;
    // The team may have closed it since the chat last looked. Finding that
    // out redraws Home without it.
    if (context.state.config?.support && !store.state.samples) {
      void context.api
        .conversation(id, context.signal)
        .then((thread) => {
          if (thread.closed === true && store.state.conversationId === id)
            store.set({ conversationClosed: true });
        })
        .catch(() => {});
    }
    const messages = store.state.messages;
    const latest = messages[messages.length - 1];
    return section(
      'Your conversation',
      row({
        title: 'Continue where you left off',
        sub: latest?.body.slice(0, 70) ?? '',
        onClick: () => context.go({ name: 'chat', conversationId: store.state.conversationId }),
      }),
    );
  },

  newConversation: (_block, context) =>
    h(
      'div',
      { class: 'section' },
      h(
        'button',
        {
          class: 'primary',
          type: 'button',
          on: { click: () => context.go({ name: 'chat', conversationId: null }) },
        },
        iconEl('message'),
        h('span', {
          text:
            context.store.state.conversationId && !context.store.state.conversationClosed
              ? 'Ask something else'
              : 'Ask a question',
        }),
      ),
    ),

  // Recent updates, but only when the customer has that tab turned on.
  updates: (block, context) => {
    const samples = context.store.state.samples;
    if (!context.state.config?.changelog.widgetTab) return samples ? sampleBlock(block) : null;
    const { title, count } = block as { title?: string; count?: number };
    const slot = h('div', { class: 'section' });
    void context.api
      .changelog(null, clampCount(count, 3), context.signal)
      .then(({ items }) => {
        if (items.length === 0) {
          if (samples) replace(slot, sampleBlock(block) ?? h('div'));
          return;
        }
        replace(
          slot,
          ...updatesBlock(
            title || "What's new",
            items.map((entry) => ({
              title: entry.title,
              summary: entry.summary,
              version: entry.version,
              at: entry.publishedAt,
              onClick: () => context.go({ name: 'entry', id: entry.id }),
            })),
          ),
        );
      })
      .catch(() => {
        // The home tab still works without it.
      });
    return slot;
  },

  blog: (block, context) => {
    const { title, url, count } = block as { title?: string; url?: string; count?: number };
    const feed = safeHttpUrl(url);
    const samples = context.store.state.samples;
    if (!feed) return samples ? sampleBlock(block) : null;
    const slot = h('div', { class: 'section' });
    void context.api
      .blog(feed, context.signal)
      .then(({ items }) => {
        const shown = items.slice(0, clampCount(count, 3));
        if (!shown.length) {
          if (samples) replace(slot, sampleBlock(block) ?? h('div'));
          return;
        }
        replace(slot, ...blogBlock(title || 'From the blog', shown));
      })
      .catch(() => {
        if (samples) replace(slot, sampleBlock(block) ?? h('div'));
      });
    return slot;
  },

  status: (_block, context) => {
    // An empty text node holds the place, so with nothing to show Home is
    // exactly what it was before this block existed.
    const draw = () =>
      statusSection(context) ??
      ((context.store.state.samples && sampleBlock(_block)) || document.createTextNode(''));
    let current: Node = draw();
    // The status usually lands a moment after Home is drawn.
    let shown = context.store.state.status;
    const unsubscribe = context.store.subscribe((state) => {
      if (state.status === shown) return;
      shown = state.status;
      const next = draw();
      current.parentNode?.replaceChild(next, current);
      current = next;
    });
    context.signal.addEventListener('abort', unsubscribe, { once: true });
    return current;
  },

  articles: (block, context) => {
    const { title, collection, slugs, limit, sort } = block as {
      title?: string;
      collection?: string;
      slugs?: string[];
      limit?: number;
      sort?: string;
    };
    const slot = h('div', { class: 'section' });
    const wanted = (slugs ?? []).filter(Boolean);
    // Each article wears its collection's icon and tint; without them it still draws, with the book.
    const looks = context.api
      .collections(context.signal)
      .then(({ items }) => categoryLooks(items))
      .catch(() => new Map<string, CategoryLook>());
    void Promise.all([context.api.articles(collection || undefined, context.signal), looks])
      .then(([{ items }, categories]) => {
        const picked = wanted.length
          ? wanted
              .map((slug) => items.find((item) => item.slug === slug))
              .filter((item): item is (typeof items)[number] => Boolean(item))
          : sort === 'latest'
            ? [...items].sort((a, b) => stamp(b.updated_at) - stamp(a.updated_at))
            : items;
        const shownItems = picked.slice(0, clampCount(limit, 5));
        if (shownItems.length === 0) {
          if (context.store.state.samples) replace(slot, sampleBlock(block) ?? h('div'));
          return;
        }
        replace(
          slot,
          ...articlesBlock(
            title || (sort === 'latest' ? 'Latest articles' : 'Popular articles'),
            shownItems.map((article) => ({
              title: article.title,
              description: article.description,
              collection:
                categories.get(article.collection)?.title ?? titleCase(article.collection),
              glyph: categories.get(article.collection)?.glyph ?? ARTICLE_GLYPH,
              tint: categories.get(article.collection)?.tint ?? null,
              minutes: article.reading_minutes,
              at: article.updated_at ?? null,
              onClick: () =>
                context.go({ name: 'article', slug: article.slug, from: context.state.view }),
            })),
          ),
        );
      })
      .catch(() => {
        // Nothing to show is better than an error on Home.
        if (context.store.state.samples) replace(slot, sampleBlock(block) ?? h('div'));
      });
    return slot;
  },

  links: (block) => {
    const { title, items } = block as {
      title?: string;
      items?: { label?: string; url?: string; icon?: string }[];
    };
    const links = (items ?? [])
      .map((item) => ({ ...item, href: safeHttpUrl(item.url) }))
      .filter((item) => item.href && item.label);
    if (links.length === 0) return null;
    return h(
      'div',
      { class: 'section' },
      title ? h('h3', { class: 'section__title', text: title }) : null,
      h(
        'div',
        { class: 'rowlist rowlist--card' },
        ...links.map((item) =>
          h(
            'a',
            {
              class: 'row row--link',
              href: item.href!,
              target: '_blank',
              rel: 'noopener noreferrer',
            },
            h('span', { class: 'row__icon' }, svg(icons[iconName(item.icon)])),
            h(
              'span',
              { class: 'row__main' },
              h('span', { class: 'row__title', text: item.label! }),
            ),
            h('span', { class: 'row__chevron' }, iconEl('external')),
          ),
        ),
      ),
    );
  },

  card: (block) => {
    const { title, body, image, cta } = block as {
      title?: string;
      body?: string;
      image?: string;
      cta?: { label?: string; url?: string };
    };
    const src = image ? safeMediaUrl(image) : null;
    const href = cta?.url ? safeHttpUrl(cta.url) : null;
    if (!title && !body && !src) return null;
    const content = h('div', { class: 'homeCard__body' });
    if (body) {
      content.appendChild(renderRich(body));
    }
    return h(
      'div',
      { class: 'section' },
      h(
        'div',
        { class: 'homeCard' },
        src ? h('img', { class: 'homeCard__image', src, alt: '', loading: 'lazy' }) : null,
        title ? h('p', { class: 'homeCard__title', text: title }) : null,
        body ? content : null,
        href && cta?.label
          ? h('a', {
              class: 'ghost homeCard__cta',
              href,
              target: '_blank',
              rel: 'noopener noreferrer',
              text: cta.label,
            })
          : null,
      ),
    );
  },

  // A demo video: a card that plays in the panel after a click.
  video: (block) => {
    const { title, url, caption } = block as { title?: string; url?: string; caption?: string };
    const embed = url ? videoEmbed(url) : null;
    if (!embed) return null;
    const label = title || 'Watch the demo';
    let player: Node;
    if (embed.provider === 'file') {
      const src = safeMediaUrl(embed.src);
      if (!src) return null;
      player = h('video', {
        class: 'homeVideo__file',
        src,
        controls: true,
        preload: 'metadata',
        playsinline: true,
        'aria-label': label,
      });
    } else {
      const target = { provider: embed.provider, src: embed.src, url: embed.url };
      // Always a card that plays where it sits; one the page's CSP refuses becomes a link.
      player = videoFacade(target, label);
    }
    return h(
      'div',
      { class: 'section' },
      h(
        'div',
        { class: 'homeCard homeVideo' },
        player,
        caption ? h('p', { class: 'homeVideo__caption', text: caption }) : null,
      ),
    );
  },

  // A page of the customer's own, in a sandboxed frame: https only.
  embed: (block) => {
    const { title, url, height } = block as { title?: string; url?: string; height?: number };
    const src = embedUrl(url);
    if (!src) return null;
    const tall = Math.min(800, Math.max(80, Math.round(Number(height) || 240)));
    return h(
      'div',
      { class: 'section' },
      title ? h('h3', { class: 'section__title', text: title }) : null,
      h('iframe', {
        class: 'homeEmbed',
        src,
        title: title || 'Embedded content',
        loading: 'lazy',
        referrerpolicy: 'strict-origin-when-cross-origin',
        sandbox:
          'allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-same-origin',
        style: { height: `${tall}px` },
      }),
    );
  },

  // Drawn by the site's own code: whatever it registered under this block's name.
  custom: (block, context) => {
    const { name } = block as { name?: string };
    const renderer = name ? registered.get(name) : undefined;
    return renderer ? renderer(block, context) : null;
  },

  // A webinar or live event, in the visitor's own time zone, until a while after it starts.
  event: (block) => {
    const { title, startsAt, body, image, cta } = block as {
      title?: string;
      startsAt?: string;
      body?: string;
      image?: string;
      cta?: { label?: string; url?: string };
    };
    if (!title) return null;
    const start = startsAt ? new Date(startsAt) : null;
    const when = start && !Number.isNaN(start.getTime()) ? start : null;
    if (when && Date.now() > when.getTime() + EVENT_GRACE_MS) return null;
    const href = cta?.url ? safeHttpUrl(cta.url) : null;
    const src = image ? safeMediaUrl(image) : null;
    const live = when !== null && Date.now() >= when.getTime();
    return h(
      'div',
      { class: 'section' },
      h(
        'div',
        { class: 'homeCard homeEvent' },
        src ? h('img', { class: 'homeCard__image', src, alt: '', loading: 'lazy' }) : null,
        h(
          'div',
          { class: 'homeEvent__head' },
          when
            ? h(
                'span',
                { class: 'homeEvent__date', 'aria-hidden': 'true' },
                h('span', {
                  class: 'homeEvent__month',
                  text: when.toLocaleDateString(undefined, { month: 'short' }),
                }),
                h('span', { class: 'homeEvent__day', text: String(when.getDate()) }),
              )
            : null,
          h(
            'span',
            { class: 'homeEvent__text' },
            h('span', { class: 'homeEvent__kicker', text: live ? 'Live now' : 'Upcoming' }),
            h('span', { class: 'homeCard__title', text: title }),
            when
              ? h('time', {
                  class: 'homeEvent__when',
                  datetime: when.toISOString(),
                  text: when.toLocaleString(undefined, {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                    timeZoneName: 'short',
                  }),
                })
              : null,
          ),
        ),
        body ? h('p', { class: 'homeCard__body homeEvent__body', text: body }) : null,
        href
          ? h('a', {
              class: 'primary homeEvent__cta',
              href,
              target: '_blank',
              rel: 'noopener noreferrer',
              text: cta?.label || (live ? 'Join now' : 'Save my seat'),
            })
          : null,
      ),
    );
  },
};

/* --------------------------------------------------------------- samples */

/**
 * What a block looks like before it has anything to show, for the dashboard's
 * preview only (`state.samples`): made-up rows for the blocks that fill
 * themselves (articles, updates, status, the open conversation), and a dashed
 * outline naming the block for one still to be filled in.
 */
function sampleBlock(block: HomeBlock): Node | null {
  const noop = () => {};
  const { title } = block as { title?: string };
  const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
  switch (block.type) {
    case 'conversation':
      return section(
        'Your conversation',
        row({ title: 'Continue where you left off', sub: 'Thanks, that fixed it!', onClick: noop }),
      );
    case 'articles': {
      const { sort, slugs } = block as { sort?: string; slugs?: string[] };
      const latest = sort === 'latest' && !(slugs ?? []).length;
      return h(
        'div',
        { class: 'section' },
        ...articlesBlock(
          title || (latest ? 'Latest articles' : 'Popular articles'),
          (
            [
              [
                'Getting started',
                'Set up your account in five minutes.',
                'Basics',
                'rocket',
                'lavender',
                4,
                1,
              ],
              [
                'Inviting your team',
                'Add teammates and choose their roles.',
                'Team',
                'users',
                'mint',
                2,
                3,
              ],
              [
                'Billing and invoices',
                'Change your plan or download an invoice.',
                'Billing',
                'credit-card',
                'peach',
                3,
                6,
              ],
            ] as const
          ).map(([name, description, collection, glyph, tint, minutes, days]) => ({
            title: name,
            description,
            collection,
            glyph: iconOr(glyph, 'book-open', 18),
            tint,
            minutes,
            at: ago(days),
            onClick: noop,
          })),
        ),
      );
    }
    case 'updates':
      return h(
        'div',
        { class: 'section' },
        ...updatesBlock(title || "What's new", [
          {
            title: 'Dark mode is here',
            summary: 'Every screen, in the theme your system uses.',
            version: '2.4',
            at: ago(2),
            onClick: noop,
          },
          {
            title: 'Faster search',
            summary: null,
            version: '2.3',
            at: ago(8),
            onClick: noop,
          },
          {
            title: 'Export to CSV',
            summary: null,
            version: '2.2',
            at: ago(20),
            onClick: noop,
          },
        ]),
      );
    default: {
      const label = SAMPLE_LABELS[block.type];
      if (!label) return null;
      return h(
        'div',
        { class: 'section' },
        h(
          'div',
          { class: 'homeSample' },
          h('span', { class: 'homeSample__name', text: label[0] }),
          h('span', { class: 'homeSample__hint', text: label[1] }),
        ),
      );
    }
  }
}

interface ArticleItem {
  title: string;
  description: string | null | undefined;
  collection: string;
  /** The collection's icon, as SVG markup, and its tint. */
  glyph: string;
  tint: string | null;
  minutes: number;
  at: string | null;
  onClick: () => void;
}

/** Articles on Home: rows with each article's collection icon, its words under the title. */
function articlesBlock(title: string, items: ArticleItem[]): Node[] {
  const meta = (item: ArticleItem) =>
    [
      item.minutes ? `${item.minutes} min read` : null,
      item.at ? `Updated ${relativeTime(item.at)}` : null,
    ]
      .filter(Boolean)
      .join(' · ');
  const head = h(
    'div',
    { class: 'blockHead' },
    h('h3', { class: 'blockHead__title', text: title }),
  );
  if (!items.length) return [head];
  return [
    head,
    richList(
      ...items.map((item) =>
        richRow({
          glyph: item.glyph,
          tint: item.tint,
          title: item.title,
          meta: item.description || meta(item),
          onClick: item.onClick,
        }),
      ),
    ),
  ];
}

interface UpdateItem {
  title: string;
  summary: string | null;
  version: string | null;
  at: string | null;
  onClick: () => void;
}

/**
 * The changelog on Home, read like a short post list: the version and when on a small line, the
 * title set in bold, and the excerpt in regular text under it.
 */
function updatesBlock(title: string, items: UpdateItem[]): Node[] {
  const head = h(
    'div',
    { class: 'blockHead' },
    h('h3', { class: 'blockHead__title', text: title }),
  );
  if (!items.length) return [head];
  return [
    head,
    h(
      'div',
      { class: 'postList' },
      ...items.map((item) => {
        const when = [
          item.version ? `Version ${item.version.replace(/^v/i, '')}` : null,
          item.at ? relativeTime(item.at) : null,
        ]
          .filter(Boolean)
          .join(' · ');
        return h(
          'button',
          { class: 'post', type: 'button', on: { click: item.onClick } },
          when
            ? h(
                'span',
                { class: 'post__when' },
                svg(UPDATE_GLYPH, 'post__icon'),
                h('span', { text: when }),
              )
            : null,
          h('span', { class: 'post__title', text: item.title }),
          item.summary ? h('span', { class: 'post__excerpt', text: item.summary }) : null,
        );
      }),
    ),
  ];
}

/**
 * Blog posts on Home: like the changelog, a date line, the title in bold and the excerpt as text,
 * each opening the post itself in a new tab.
 */
function blogBlock(title: string, posts: BlogPost[]): Node[] {
  return [
    h('div', { class: 'blockHead' }, h('h3', { class: 'blockHead__title', text: title })),
    h(
      'div',
      { class: 'postList' },
      ...posts.flatMap((post) => {
        const href = safeHttpUrl(post.url);
        if (!href) return [];
        return [
          h(
            'a',
            { class: 'post', href, target: '_blank', rel: 'noopener noreferrer' },
            post.publishedAt
              ? h(
                  'span',
                  { class: 'post__when' },
                  svg(iconOr('rss', 'external', 13), 'post__icon'),
                  h('span', { text: relativeTime(post.publishedAt) }),
                )
              : null,
            h('span', { class: 'post__title', text: post.title }),
            post.excerpt ? h('span', { class: 'post__excerpt', text: post.excerpt }) : null,
          ),
        ];
      }),
    ),
  ];
}

/** The outline's words for a block still to be filled in: its name, and what it needs. */
const SAMPLE_LABELS: Record<string, [string, string]> = {
  // Never a made-up status: until a status page is connected, the block says it needs one.
  status: ['Status page', 'Connect your status page to show it here.'],
  card: ['Offer or card', 'Add a title, text or image to show it.'],
  links: ['Links', 'Add a link to show it.'],
  video: ['Demo video', 'Add a YouTube, Vimeo, Wistia or Loom link.'],
  event: ['Webinar invite', 'Add a title and a time to show it.'],
  blog: ['Blog posts', "Add your blog's feed URL to show its newest posts."],
  embed: ['Embed', 'Add an https page to show it.'],
  custom: ['Custom block', "Drawn by your site's code."],
};

/** An https URL for an embed's frame, or null. */
function embedUrl(value: unknown): string | null {
  const safe = safeHttpUrl(value);
  if (!safe) return null;
  try {
    return new URL(safe, location.href).protocol === 'https:' ? safe : null;
  } catch {
    return null;
  }
}

/* ----------------------------------------------------------------- parts */

/**
 * The status row: what is happening and a link to the page. When the status
 * is unknown but there is a page, a plain link to it, as Home always had.
 */
function statusSection(context: ViewContext): HTMLElement | null {
  const status = context.state.status;
  const url = safeHttpUrl(status?.url ?? context.state.config?.widget.statusUrl);

  if (status?.level) {
    const message = status.message || STATUS_TEXT[status.level];
    const children = [
      h('span', { class: 'statusRow__dot', 'data-level': status.level }),
      h('span', { class: 'statusRow__text', text: message }),
      url
        ? h('span', { class: 'statusRow__link' }, h('span', { text: 'Status' }), iconEl('external'))
        : null,
    ];
    return h(
      'div',
      { class: 'section section--tight' },
      url
        ? h(
            'a',
            {
              class: 'statusRow',
              'data-level': status.level,
              href: url,
              target: '_blank',
              rel: 'noopener noreferrer',
            },
            ...children,
          )
        : h('div', { class: 'statusRow', 'data-level': status.level, role: 'status' }, ...children),
    );
  }

  // Where to look when the product itself is the problem.
  if (!url) return null;
  return h(
    'div',
    { class: 'section', style: { textAlign: 'center', paddingTop: '0' } },
    h(
      'a',
      { class: 'statusLink', href: url, target: '_blank', rel: 'noopener noreferrer' },
      iconEl('external'),
      h('span', { text: 'Status' }),
    ),
  );
}

function iconName(name: string | undefined): keyof typeof icons {
  return name && Object.hasOwn(icons, name) ? (name as keyof typeof icons) : 'external';
}

function stamp(value: string | undefined): number {
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time) ? 0 : time;
}

function clampCount(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
    ? Math.min(value, 10)
    : fallback;
}

/**
 * Search that answers as you type, debounced so a fast typist does not send
 * eight queries for one word.
 */
export function searchBox(
  context: ViewContext,
  results: HTMLElement,
  placeholder = 'Search for help…',
): HTMLElement {
  const input = h('input', { type: 'search', placeholder, 'aria-label': placeholder });
  const box = h('div', { class: 'searchbox' }, iconEl('search'), input);

  let timer: ReturnType<typeof setTimeout> | undefined;
  let sequence = 0;

  // A query typed just before the view changed must not fire into the void.
  context.signal.addEventListener('abort', () => clearTimeout(timer), { once: true });

  input.addEventListener('input', () => {
    clearTimeout(timer);
    const query = input.value.trim();

    if (!query) {
      replace(results);
      return;
    }

    timer = setTimeout(async () => {
      const mine = ++sequence;
      try {
        const { results: hits } = await context.api.search(query, 8, context.signal);
        // Ignore a response that arrived after a newer one.
        if (mine !== sequence) return;

        if (hits.length === 0) {
          replace(
            results,
            h(
              'div',
              { style: { padding: '18px 2px', color: 'var(--hw-muted)', fontSize: '13px' } },
              h('p', { text: `Nothing matched "${query}".`, style: { margin: '0 0 10px' } }),
              h('button', {
                class: 'ghost',
                type: 'button',
                text: 'Ask the assistant instead',
                on: { click: () => context.go({ name: 'chat', conversationId: null }) },
              }),
            ),
          );
          return;
        }

        replace(
          results,
          h('div', { style: { marginTop: '10px' } }),
          ...hits.map((hit) => {
            const card = h('button', {
              class: 'card',
              type: 'button',
              on: {
                click: () =>
                  context.go({ name: 'article', slug: hit.slug, from: context.state.view }),
              },
            });
            card.appendChild(h('p', { class: 'card__title', text: hit.title }));
            // The snippet carries <mark> from the server; nothing else survives.
            card.appendChild(
              h('p', {
                class: 'card__meta',
                html: markedSnippet(hit.snippet || hit.description || ''),
              }),
            );
            return card;
          }),
        );
      } catch {
        if (context.signal.aborted) return;
        replace(
          results,
          h('p', {
            style: { padding: '14px 2px', color: 'var(--hw-muted)', fontSize: '13px' },
            text: 'Search is unavailable right now.',
          }),
        );
      }
    }, 220);
  });

  return box;
}
