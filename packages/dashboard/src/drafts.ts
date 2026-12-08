/**
 * Drafts waiting: one panel that counts them by collection, a review that walks them one by one,
 * and Publish all with progress.
 *
 * Drafts come from `helpwell docs generate`, from a template, from a gap or from someone who saved
 * without publishing. Publishing one changes its front matter to `status: published` and saves it
 * the same way the editor does: through the host's `writeArticle` hook or the writable content
 * source, re-indexed and embedded on the way. A draft with nothing written in it yet is never
 * published; it is left as a draft and named, so nobody publishes an empty page by accident.
 *
 * Publish all streams one JSON line per draft when the browser asks for `application/x-ndjson`
 * (client/publish-all.ts draws the progress bar from them), and otherwise publishes them all and
 * redirects with the counts, so it works without the script too. Each draft is its own save, so a
 * host that stops a long request part way keeps everything published before it.
 */

import { isHelpWellError, webhookOptionsFor } from '@helpwell/core';
import {
  articleWriter,
  composeArticle,
  isEmptyArticleBody,
  parseFrontmatter,
  rewriteMediaUrls,
  titleCase,
} from '@helpwell/core/content';
import { type Db, rowsOf } from '@helpwell/core/db';
import { articleSource, listCollections, saveArticle } from '@helpwell/core/repos';
import { html, join, type RawHtml, raw, renderMarkdown, slugPath } from '@helpwell/ui';
import { sql } from 'drizzle-orm';
import { embedOnSave, mediaPaths, page } from './articles.js';
import { clientScript } from './client/index.js';
import { button, empty, notice } from './components.js';
import { byMode } from './content-mode.js';
import { can, type DashboardContext } from './layout.js';
import type { DashboardConfig } from './server.js';

export interface DraftRow {
  slug: string;
  title: string;
  collection: string;
}

/** Every draft, in the order the knowledge base lists them. */
export async function listDrafts(db: Db): Promise<DraftRow[]> {
  const result = await db.execute(sql`
    SELECT slug, title, collection FROM helpwell.article_index
    WHERE status = 'draft'
    ORDER BY collection, order_index, title
  `);
  return rowsOf<DraftRow>(result);
}

export type PublishResult =
  | { ok: true; slug: string; title: string; newSlug: string }
  | { ok: false; slug: string; title: string; reason: string };

/** Publish one draft: its front matter's status becomes published, saved like an editor save. */
export async function publishDraft(
  config: DashboardConfig,
  context: DashboardContext,
  slug: string,
): Promise<PublishResult> {
  const source = await articleSource(config.db, slug);
  if (!source) return { ok: false, slug, title: slug, reason: 'It is not in the index any more.' };
  const { data, content } = parseFrontmatter(source.markdown);
  const title = typeof data.title === 'string' && data.title ? data.title : slug;
  if (data.status !== 'draft') return { ok: false, slug, title, reason: 'It is not a draft.' };
  if (isEmptyArticleBody(content, title)) {
    return { ok: false, slug, title, reason: 'Nothing is written in it yet.' };
  }
  const write = articleWriter(config.writeArticle, config.content);
  if (!write) {
    return {
      ok: false,
      slug,
      title,
      reason: byMode(
        context,
        'This install cannot save files from the dashboard. Change its status in the repo.',
        'This install cannot save articles from the dashboard.',
      ),
    };
  }
  const markdown = composeArticle(
    {
      title,
      description: typeof data.description === 'string' ? data.description : '',
      status: 'published',
    },
    content,
    source.markdown,
  );
  try {
    const saved = await saveArticle(config.db, {
      path: source.path,
      markdown,
      write,
      media: mediaPaths(config, context),
      ...(await embedOnSave(config)),
      origin: 'dashboard',
      slug,
      webhooks: webhookOptionsFor(config),
    });
    return { ok: true, slug, title, newSlug: saved.slug };
  } catch (error) {
    if (!isHelpWellError(error)) throw error;
    return { ok: false, slug, title, reason: error.publicMessage };
  }
}

/* ----------------------------------------------------------------- panel */

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * The panel at the top of the knowledge base while drafts are waiting: how many, in which
 * collections, Review one by one and Publish all. `outcome` is the note after a Publish all
 * without the script.
 */
export function draftsPanel(
  context: DashboardContext,
  drafts: DraftRow[],
  titles: Map<string, string>,
  outcome?: { published: number; skipped: number },
): RawHtml | null {
  const base = `${context.basePath}/knowledge`;
  const done = outcome
    ? notice(
        outcome.skipped ? 'warn' : 'good',
        `Published ${plural(outcome.published, 'article')}.${
          outcome.skipped
            ? ` ${plural(outcome.skipped, 'draft')} stayed a draft: open ${outcome.skipped === 1 ? 'it' : 'them'} from Drafts to finish.`
            : ''
        }`,
      )
    : null;
  if (drafts.length === 0 || !can(context, 'content')) return done;

  const byCollection = new Map<string, number>();
  for (const draft of drafts)
    byCollection.set(draft.collection, (byCollection.get(draft.collection) ?? 0) + 1);

  return html`${done}<section class="db-drafts" aria-labelledby="db-drafts-title">
  <div class="db-drafts__lead">
    <span class="db-drafts__count" aria-hidden="true">${String(drafts.length)}</span>
    <div>
      <h2 class="db-drafts__title" id="db-drafts-title">${plural(drafts.length, 'draft')} waiting to publish</h2>
      <p class="db-drafts__say">Drafts stay out of the help center and the agent. Read them one by one, or publish them all at once.</p>
    </div>
  </div>
  <ul class="db-drafts__colls">${join(
    [...byCollection.entries()].map(
      ([id, n]) =>
        html`<li><span>${titles.get(id) ?? titleCase(id)}</span><b>${String(n)}</b></li>`,
    ),
  )}</ul>
  <form class="db-drafts__actions" method="post" action="${base}/_publish-all" data-publish-all data-total="${String(drafts.length)}">
    ${button('Review one by one', { href: `${base}/_review`, glyph: 'article' })}
    ${button(`Publish all ${String(drafts.length)}`, { tone: 'primary', glyph: 'check' })}
    <div class="db-drafts__progress" hidden role="status" aria-live="polite">
      <progress max="${String(drafts.length)}" value="0"></progress>
      <span class="db-drafts__progress-text">Starting…</span>
    </div>
  </form>
  ${clientScript(context, 'publish-all')}
</section>`;
}

/** The collections' names, by id, for the panel and the review. */
export async function collectionTitles(db: Db): Promise<Map<string, string>> {
  const collections = await listCollections(db, { includeIdentified: true });
  return new Map(collections.map((c) => [c.id, c.title]));
}

/* ---------------------------------------------------------------- review */

/** `GET /knowledge/_review[?slug=]`: one draft, read as the help center will show it. */
export async function reviewScreen(
  config: DashboardConfig,
  context: DashboardContext,
  url: URL,
): Promise<Response> {
  const base = `${context.basePath}/knowledge`;
  const drafts = await listDrafts(config.db);
  const skipped = url.searchParams.getAll('skip');
  const published = Number(url.searchParams.get('published') ?? 0) || 0;
  const left = drafts.filter((draft) => !skipped.includes(draft.slug));
  const asked = url.searchParams.get('slug');
  const current = left.find((draft) => draft.slug === asked) ?? left[0];

  if (!current) {
    return page(
      context,
      'Review drafts',
      empty(
        'check',
        drafts.length === 0 ? 'Every draft is reviewed' : 'That is every draft for now',
        published
          ? `You published ${plural(published, 'article')}.${drafts.length ? ` ${plural(drafts.length, 'draft')} you skipped ${drafts.length === 1 ? 'is' : 'are'} still under Drafts.` : ''}`
          : drafts.length
            ? `${plural(drafts.length, 'draft')} you skipped ${drafts.length === 1 ? 'is' : 'are'} still under Drafts.`
            : 'Nothing is waiting.',
        button('Back to the knowledge base', { href: `${base}?status=published`, glyph: 'back' }),
      ),
    );
  }

  const source = await articleSource(config.db, current.slug);
  const { content } = parseFrontmatter(source?.markdown ?? '');
  const titles = await collectionTitles(config.db);
  const position = drafts.length - left.length + left.indexOf(current) + 1;
  const keep = (extra: Record<string, string>) => {
    const params = new URLSearchParams();
    for (const slug of skipped) params.append('skip', slug);
    if (published) params.set('published', String(published));
    for (const [k, v] of Object.entries(extra)) params.append(k, v);
    return `${base}/_review?${params}`;
  };
  const empty_ = isEmptyArticleBody(content, current.title);
  const problem = url.searchParams.get('problem');

  return page(
    context,
    'Review drafts',
    html`<div class="db-review">
  <header class="db-review__bar">
    <div class="db-review__where">
      <span class="db-review__step">Draft ${String(position)} of ${String(drafts.length)}</span>
      <span class="db-review__coll">${titles.get(current.collection) ?? titleCase(current.collection)}</span>
    </div>
    <progress class="db-review__meter" max="${String(drafts.length)}" value="${String(position - 1)}" aria-label="Reviewed so far"></progress>
    <form class="db-review__actions" method="post" action="${base}/_review">
      <input type="hidden" name="slug" value="${current.slug}">
      <input type="hidden" name="published" value="${String(published)}">
      ${join(skipped.map((slug) => html`<input type="hidden" name="skip" value="${slug}">`))}
      ${button('Edit', { href: `${base}/${slugPath(current.slug)}?edit=1`, glyph: 'article' })}
      ${button('Skip', { href: keep({ skip: current.slug }), glyph: 'chevron' })}
      ${empty_ ? null : button('Publish and next', { tone: 'primary', glyph: 'check', name: 'action', value: 'publish' })}
    </form>
  </header>
  ${problem ? notice('warn', `Not published. ${problem}`) : null}
  ${empty_ ? notice('warn', 'Nothing is written in this draft yet. Edit it, or skip it for now.') : null}
  <article class="db-review__page db-preview">
    <h1>${current.title}</h1>
    ${raw(renderMarkdown(rewriteMediaUrls(content, source?.path ?? `${current.collection}/${current.slug}.md`, mediaPaths(config, context))).html)}
  </article>
</div>`,
    200,
    { subtitle: 'Read each draft as visitors will see it, then publish it or move on.' },
  );
}

/** `POST /knowledge/_review`: publish this draft, then the next one. */
export async function reviewPost(
  config: DashboardConfig,
  context: DashboardContext,
  request: Request,
): Promise<Response> {
  const form = await request.formData();
  const slug = String(form.get('slug') ?? '');
  const skipped = form.getAll('skip').map(String);
  let published = Number(form.get('published') ?? 0) || 0;
  const result = await publishDraft(config, context, slug);
  const params = new URLSearchParams();
  for (const s of skipped) params.append('skip', s);
  if (result.ok) published += 1;
  else params.append('skip', slug);
  if (published) params.set('published', String(published));
  if (!result.ok) params.set('problem', `${result.title}: ${result.reason}`);
  return redirect(`${context.basePath}/knowledge/_review?${params}`);
}

/* ----------------------------------------------------------- publish all */

/** `POST /knowledge/_publish-all`: every draft, streamed as progress or redirected with counts. */
export async function publishAllPost(
  config: DashboardConfig,
  context: DashboardContext,
  request: Request,
): Promise<Response> {
  const drafts = await listDrafts(config.db);
  const base = `${context.basePath}/knowledge`;
  const streamed = (request.headers.get('accept') ?? '').includes('application/x-ndjson');

  if (!streamed) {
    let ok = 0;
    for (const draft of drafts) if ((await publishDraft(config, context, draft.slug)).ok) ok += 1;
    return redirect(
      `${base}?${new URLSearchParams({ status: ok ? 'published' : 'draft', published: String(ok), skipped: String(drafts.length - ok) })}`,
    );
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (message: unknown) =>
        controller.enqueue(encoder.encode(`${JSON.stringify(message)}\n`));
      let ok = 0;
      const skipped: { title: string; reason: string }[] = [];
      try {
        for (const [index, draft] of drafts.entries()) {
          send({ type: 'progress', index, total: drafts.length, title: draft.title });
          const result = await publishDraft(config, context, draft.slug);
          if (result.ok) ok += 1;
          else skipped.push({ title: result.title, reason: result.reason });
        }
        send({
          type: 'done',
          published: ok,
          skipped,
          location: `${base}?${new URLSearchParams({ status: ok ? 'published' : 'draft', published: String(ok), skipped: String(skipped.length) })}`,
        });
      } catch {
        send({
          type: 'error',
          published: ok,
          message: `Stopped after ${plural(ok, 'article')}. Reload to see what is left, and try again.`,
        });
      }
      controller.close();
    },
  });
  return new Response(body, {
    headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function redirect(location: string): Response {
  return new Response(null, { status: 303, headers: { location } });
}
