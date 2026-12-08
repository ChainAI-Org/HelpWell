/**
 * The widget's Blog posts block: the newest posts from the product's own blog,
 * read from its RSS or Atom feed. Only feeds named in a saved Home block are
 * ever fetched (see the `/blog` route), through the same guarded fetch as
 * status pages, and each is remembered for ten minutes.
 *
 * A small hand parser rather than an XML library: a feed is a list of items
 * with a title, a link, a date and a summary, and anything it cannot read is
 * left out rather than shown wrong.
 */

import { fetchPublicText } from './status-page.js';

export interface BlogPost {
  title: string;
  /** The post itself; always https or http. */
  url: string;
  /** Plain text, at most a couple of sentences. */
  excerpt: string;
  /** ISO time, or null when the feed does not say. */
  publishedAt: string | null;
}

/** The longest excerpt kept, in characters. */
const EXCERPT_LENGTH = 220;

/** Ten minutes per feed: posts are not minute-by-minute news. */
export const BLOG_CACHE_MS = 10 * 60_000;
const MAX_CACHED = 200;

/** Read the posts out of an RSS 2.0 or Atom document; [] for anything else. */
export function parseFeed(xml: string): BlogPost[] {
  const atom = /<feed[\s>]/i.test(xml) && !/<rss[\s>]/i.test(xml);
  const blocks = atom ? elements(xml, 'entry') : elements(xml, 'item');
  const posts: BlogPost[] = [];
  for (const block of blocks) {
    const title = plain(first(block, 'title') ?? '');
    const url = atom ? atomLink(block) : plain(first(block, 'link') ?? '') || guidLink(block);
    if (!title || !url || !/^https?:\/\//i.test(url)) continue;
    const summary =
      first(block, 'description') ??
      first(block, 'summary') ??
      first(block, 'content:encoded') ??
      first(block, 'content') ??
      '';
    const date =
      first(block, 'pubDate') ??
      first(block, 'published') ??
      first(block, 'updated') ??
      first(block, 'dc:date');
    const when = date ? Date.parse(plain(date)) : Number.NaN;
    posts.push({
      title,
      url,
      excerpt: clip(plain(summary)),
      publishedAt: Number.isNaN(when) ? null : new Date(when).toISOString(),
    });
  }
  return posts;
}

/** Every `<name …>…</name>` in the document, inner text only. */
function elements(xml: string, name: string): string[] {
  const out: string[] = [];
  const pattern = new RegExp(
    `<${escapeRegExp(name)}(?:\\s[^>]*)?>([\\s\\S]*?)</${escapeRegExp(name)}>`,
    'gi',
  );
  for (const match of xml.matchAll(pattern)) out.push(match[1] ?? '');
  return out;
}

function first(xml: string, name: string): string | null {
  return elements(xml, name)[0] ?? null;
}

/** Atom's `<link href>`: the alternate one, or the first. */
function atomLink(entry: string): string {
  const links = [...entry.matchAll(/<link\b([^>]*)\/?>/gi)].map((m) => m[1] ?? '');
  const pick = links.find((attrs) => /rel=["']alternate["']/i.test(attrs)) ?? links[0] ?? '';
  return decode(/href=["']([^"']+)["']/i.exec(pick)?.[1] ?? '').trim();
}

/** RSS items that only carry a permalink guid. */
function guidLink(item: string): string {
  const guid = /<guid\b([^>]*)>([\s\S]*?)<\/guid>/i.exec(item);
  if (!guid || /isPermaLink=["']false["']/i.test(guid[1] ?? '')) return '';
  return plain(guid[2] ?? '');
}

/** Text with CDATA unwrapped, tags dropped, entities decoded and space collapsed. */
function plain(value: string): string {
  const unwrapped = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  // Escaped HTML inside RSS descriptions is HTML too, once decoded.
  const decoded = decode(unwrapped);
  // Block tags part words; inline ones (strong, a, em) sit inside them.
  const text = decoded
    .replace(/<\/?(?:p|br|div|li|ul|ol|h[1-6]|blockquote|figure|tr|td)\b[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, '');
  return decode(text).replace(/\s+/g, ' ').trim();
}

function clip(text: string): string {
  if (text.length <= EXCERPT_LENGTH) return text;
  const cut = text.slice(0, EXCERPT_LENGTH);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), EXCERPT_LENGTH - 30)).trimEnd()}…`;
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
};

function decode(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === '#') {
      const n =
        code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/* ------------------------------------------------------------------ read */

const cache = new Map<string, { at: number; posts: BlogPost[] }>();

export interface ReadBlogFeedOptions {
  fetchText?: (url: string) => Promise<string>;
  now?: () => number;
}

/** The feed's posts, newest first; [] when it cannot be read (and that is remembered too). */
export async function readBlogFeed(
  url: string,
  options: ReadBlogFeedOptions = {},
): Promise<BlogPost[]> {
  const now = options.now?.() ?? Date.now();
  const hit = cache.get(url);
  if (hit && now - hit.at < BLOG_CACHE_MS) return hit.posts;
  let posts: BlogPost[] = [];
  try {
    const fetchText =
      options.fetchText ??
      ((target: string) =>
        fetchPublicText(target, {
          accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
          maxBytes: 2 * 1024 * 1024,
        }));
    posts = parseFeed(await fetchText(url)).sort(
      (a, b) => Date.parse(b.publishedAt ?? '') - Date.parse(a.publishedAt ?? '') || 0,
    );
  } catch {
    posts = [];
  }
  if (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value as string);
  cache.set(url, { at: now, posts });
  return posts;
}

export function clearBlogCache(): void {
  cache.clear();
}
