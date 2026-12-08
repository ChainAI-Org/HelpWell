/**
 * Where a visitor is, and where they have been (migration 0015).
 *
 * The widget records each page a visitor opens, including a single-page app's
 * route changes, and keeps the newest one fresh once a minute while the tab is
 * in front of them (`touchPageView`). Closing the tab or leaving the site says
 * so when the browser lets it (`leavePage`). A teammate then reads "Now on
 * /pricing" beside a conversation, and the contact's history shows the pages
 * grouped into visits: a gap of 30 minutes starts a new one, as analytics
 * tools count sessions.
 *
 * The newest view is where they are. An older one is never closed for them:
 * with two tabs open, both stay fresh, and closing either says so on its own.
 *
 * Only the address and the page title are kept, never anything typed on the
 * page. Query parameters that usually carry a secret (a reset token, a
 * one-time code) are dropped before anything is stored, and the fragment
 * always is. A visitor's views older than 90 days are pruned as a new visit of
 * theirs starts, so the table never grows past what support needs.
 */

import { sql } from 'drizzle-orm';
import type { Db } from '../db/client.js';
import { rowsOf } from '../db/rows.js';
import { idPrefix, newId } from '../ids.js';

/** A quiet half hour ends a visit. */
export const VISIT_GAP_MS = 30 * 60_000;
/** The widget refreshes the open page every minute; two missed refreshes and they are gone. */
export const LIVE_FOR_MS = 150_000;
/** How long views are kept. */
export const PAGE_VIEW_RETENTION_DAYS = 90;
/** The same page reported twice this quickly (a double mount, a redirect) is one view. */
const SAME_VIEW_MS = 5_000;
const MAX_URL = 2000;
const MAX_TITLE = 300;

/** Query parameters whose values are credentials more often than not. */
const SECRET_PARAM =
  /^(?:token|access_token|id_token|refresh_token|auth|authorization|code|key|api_key|apikey|secret|password|pass|pwd|otp|sig|signature|session|sid|jwt|ticket|nonce|state)$|token|secret|password/i;

/**
 * The address as it is kept: http(s) only, no fragment, no parameters that
 * look like secrets. Null for anything else.
 */
export function cleanPageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_URL * 2) return null;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  url.hash = '';
  url.username = '';
  url.password = '';
  for (const name of [...url.searchParams.keys()]) {
    if (SECRET_PARAM.test(name)) url.searchParams.delete(name);
  }
  const href = url.href;
  return href.length > MAX_URL ? null : href;
}

function cleanTitle(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  // Control characters (a NUL byte among them) are nothing a title shows.
  const title = raw.replace(/\p{Cc}+/gu, ' ').trim();
  return title ? title.slice(0, MAX_TITLE) : null;
}

export interface PageView {
  id: string;
  sessionId: string;
  url: string;
  title: string | null;
  viewedAt: Date;
  lastSeenAt: Date;
  leftAt: Date | null;
}

/** The page they have open, as a teammate reads it. */
export interface CurrentPage extends PageView {
  /** The tab is open and in front of them right now. */
  live: boolean;
}

/** One visit: its pages in the order they opened them. */
export interface Visit {
  id: string;
  startedAt: Date;
  /** When they were last on any page of it. */
  endedAt: Date;
  pages: PageView[];
}

export interface VisitorPages {
  /** Their newest page, or null when the widget never saw them. */
  current: CurrentPage | null;
  /** Newest visit first. */
  visits: Visit[];
}

type Row = {
  id: string;
  session_id: string;
  url: string;
  title: string | null;
  viewed_at: string | Date;
  last_seen_at: string | Date;
  left_at: string | Date | null;
};

const toView = (row: Row): PageView => ({
  id: row.id,
  sessionId: row.session_id,
  url: row.url,
  title: row.title,
  viewedAt: new Date(row.viewed_at),
  lastSeenAt: new Date(row.last_seen_at),
  leftAt: row.left_at ? new Date(row.left_at) : null,
});

const iso = (at: Date) => at.toISOString();

/**
 * A page they opened. Joins their current visit when they were on any page in
 * the last half hour, and starts a new one otherwise. Null when the address is
 * not one that is kept. `created` is false when it was the page they already
 * had open a moment ago.
 */
export async function recordPageView(
  db: Db,
  input: { contactId: string; url: unknown; title?: unknown; now?: Date },
): Promise<{ view: PageView; created: boolean } | null> {
  const url = cleanPageUrl(input.url);
  if (!url) return null;
  const title = cleanTitle(input.title);
  const now = input.now ?? new Date();

  const last = rowsOf<Row>(
    await db.execute(sql`
      SELECT id, session_id, url, title, viewed_at, last_seen_at, left_at
      FROM helpwell.page_views WHERE contact_id = ${input.contactId}
      ORDER BY viewed_at DESC, id DESC LIMIT 1
    `),
  ).map(toView)[0];

  if (
    last &&
    last.url === url &&
    !last.leftAt &&
    now.getTime() - last.viewedAt.getTime() < SAME_VIEW_MS
  ) {
    return { view: last, created: false };
  }

  const fresh = !last || now.getTime() - last.lastSeenAt.getTime() >= VISIT_GAP_MS;
  const sessionId = fresh ? newId(idPrefix.visit, now.getTime()) : last.sessionId;
  if (fresh) {
    const cutoff = new Date(now.getTime() - PAGE_VIEW_RETENTION_DAYS * 86_400_000);
    await db.execute(sql`
      DELETE FROM helpwell.page_views
      WHERE contact_id = ${input.contactId} AND viewed_at < ${iso(cutoff)}::timestamptz
    `);
  }
  const id = newId(idPrefix.pageView, now.getTime());
  await db.execute(sql`
    INSERT INTO helpwell.page_views (id, contact_id, session_id, url, title, viewed_at, last_seen_at)
    VALUES (${id}, ${input.contactId}, ${sessionId}, ${url}, ${title},
            ${iso(now)}::timestamptz, ${iso(now)}::timestamptz)
  `);
  return {
    view: { id, sessionId, url, title, viewedAt: now, lastSeenAt: now, leftAt: null },
    created: true,
  };
}

/** The tab is still open on this page. False when the view is not theirs, or was left. */
export async function touchPageView(
  db: Db,
  contactId: string,
  id: string,
  now = new Date(),
): Promise<boolean> {
  const rows = rowsOf<{ id: string }>(
    await db.execute(sql`
      UPDATE helpwell.page_views SET last_seen_at = ${iso(now)}::timestamptz
      WHERE id = ${id} AND contact_id = ${contactId} AND left_at IS NULL
      RETURNING id
    `),
  );
  return rows.length > 0;
}

/** They closed the tab or left the page. False when the view is not theirs. */
export async function leavePage(
  db: Db,
  contactId: string,
  id: string,
  now = new Date(),
): Promise<boolean> {
  const rows = rowsOf<{ id: string }>(
    await db.execute(sql`
      UPDATE helpwell.page_views
      SET left_at = ${iso(now)}::timestamptz,
          last_seen_at = GREATEST(last_seen_at, ${iso(now)}::timestamptz)
      WHERE id = ${id} AND contact_id = ${contactId} AND left_at IS NULL
      RETURNING id
    `),
  );
  return rows.length > 0;
}

/**
 * Their current page and their visits, newest first: the last `limit` views
 * (200 by default), which is weeks of history for most people.
 */
export async function visitorPages(
  db: Db,
  contactId: string,
  options: { limit?: number; now?: Date } = {},
): Promise<VisitorPages> {
  const limit = Math.max(1, Math.min(options.limit ?? 200, 1000));
  const now = options.now ?? new Date();
  const views = rowsOf<Row>(
    await db.execute(sql`
      SELECT id, session_id, url, title, viewed_at, last_seen_at, left_at
      FROM helpwell.page_views WHERE contact_id = ${contactId}
      ORDER BY viewed_at DESC, id DESC LIMIT ${limit}
    `),
  ).map(toView);

  const newest = views[0];
  const current: CurrentPage | null = newest
    ? {
        ...newest,
        live: !newest.leftAt && now.getTime() - newest.lastSeenAt.getTime() < LIVE_FOR_MS,
      }
    : null;

  const visits: Visit[] = [];
  const byId = new Map<string, Visit>();
  for (const view of views) {
    let visit = byId.get(view.sessionId);
    if (!visit) {
      visit = { id: view.sessionId, startedAt: view.viewedAt, endedAt: view.lastSeenAt, pages: [] };
      byId.set(view.sessionId, visit);
      visits.push(visit);
    }
    visit.pages.unshift(view);
    if (view.viewedAt < visit.startedAt) visit.startedAt = view.viewedAt;
    const end = view.leftAt && view.leftAt > view.lastSeenAt ? view.leftAt : view.lastSeenAt;
    if (end > visit.endedAt) visit.endedAt = end;
  }
  return { current, visits };
}

/**
 * The anonymous visitor's pages become the signed-in person's, when someone
 * who already had a contact signs in from a new browser.
 */
export async function adoptPageViews(db: Db, fromContactId: string, toContactId: string) {
  if (fromContactId === toContactId) return;
  await db.execute(sql`
    UPDATE helpwell.page_views SET contact_id = ${toContactId} WHERE contact_id = ${fromContactId}
  `);
}

/** Everything kept about a contact's browsing goes when the contact is erased. */
export async function deletePageViews(db: Db, contactId: string): Promise<void> {
  await db.execute(sql`DELETE FROM helpwell.page_views WHERE contact_id = ${contactId}`);
}
