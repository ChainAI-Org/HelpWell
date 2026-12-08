/**
 * The Blog posts block: reading RSS and Atom feeds, and the route that only
 * ever reads a feed a saved Home block names.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearBlogCache, parseFeed, readBlogFeed } from '../src/api/blog-feed.js';
import { createHelpWellHandler } from '../src/api.js';
import { SettingsStore } from '../src/settings/store.js';
import { freshDb, type TestDb } from './helpers/db.js';
import { client } from './helpers/http.js';

const RSS = `<?xml version="1.0"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>
  <title>Acme blog</title>
  <item>
    <title>Older &amp; wiser</title>
    <link>https://acme.com/blog/older</link>
    <pubDate>Mon, 06 Oct 2026 10:00:00 GMT</pubDate>
    <description><![CDATA[<p>We shipped <strong>exports</strong>.</p>]]></description>
  </item>
  <item>
    <title>Newest post</title>
    <link>https://acme.com/blog/newest</link>
    <pubDate>Thu, 30 Oct 2026 10:00:00 GMT</pubDate>
    <description>&lt;p&gt;Dark mode is here, in every screen.&lt;/p&gt;</description>
  </item>
  <item><title>No link</title></item>
  <item><title>Bad link</title><link>javascript:alert(1)</link></item>
</channel></rss>`;

const ATOM = `<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <title type="html">Atom post</title>
    <link rel="alternate" href="https://acme.com/atom-post"/>
    <updated>2026-10-29T08:00:00Z</updated>
    <summary>A summary that runs on. ${'word '.repeat(80)}</summary>
  </entry>
</feed>`;

describe('parseFeed', () => {
  it('reads RSS: titles, links, dates and plain-text excerpts, leaving out what it cannot use', () => {
    const posts = parseFeed(RSS);
    expect(posts).toEqual([
      {
        title: 'Older & wiser',
        url: 'https://acme.com/blog/older',
        excerpt: 'We shipped exports.',
        publishedAt: '2026-10-06T10:00:00.000Z',
      },
      {
        title: 'Newest post',
        url: 'https://acme.com/blog/newest',
        excerpt: 'Dark mode is here, in every screen.',
        publishedAt: '2026-10-30T10:00:00.000Z',
      },
    ]);
  });

  it('reads Atom, and keeps an excerpt short', () => {
    const [post] = parseFeed(ATOM);
    expect(post).toMatchObject({ title: 'Atom post', url: 'https://acme.com/atom-post' });
    expect(post?.excerpt.length).toBeLessThanOrEqual(221);
    expect(post?.excerpt.endsWith('…')).toBe(true);
    expect(parseFeed('<html>not a feed</html>')).toEqual([]);
  });
});

describe('GET /blog', () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await freshDb();
    clearBlogCache();
  });
  afterEach(() => t.close());

  it('serves the newest posts of a feed a Home block names, and refuses any other URL', async () => {
    const feed = 'https://acme.com/feed';
    await new SettingsStore(t.db).update({
      widget: { home: { blocks: [{ type: 'blog', url: feed, count: 2 }] } },
    });
    // The fetch is the guarded one in production; here the feed is read once into the cache.
    await readBlogFeed(feed, { fetchText: async () => RSS });
    const visitor = client(
      createHelpWellHandler({ db: t.db, basePath: '/api/helpwell', secureCookies: false }),
    );
    const ok = await visitor.call(`/blog?feed=${encodeURIComponent(feed)}`, { method: 'GET' });
    expect(ok.status).toBe(200);
    const { items } = (await ok.json()) as { items: { title: string }[] };
    expect(items.map((item) => item.title)).toEqual(['Newest post', 'Older & wiser']);

    const other = await visitor.call(
      `/blog?feed=${encodeURIComponent('https://169.254.169.254/latest')}`,
      { method: 'GET' },
    );
    expect(other.status).toBe(404);
  });
});
