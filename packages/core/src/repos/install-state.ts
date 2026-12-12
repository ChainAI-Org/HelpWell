/**
 * Facts about this install that are not settings.
 *
 * The dashboard's "Get set up" checklist needs to know a few things no config
 * file should hold: whether the widget has ever loaded on a real page, and what
 * the person told the checklist (that they dismissed it, or that they set up
 * the MCP server, which HelpWell cannot see for itself). They live in
 * `helpwell.install_state` (migration 0010) rather than in the settings
 * document, because `helpwell sync` replaces that document from the repo.
 *
 * The widget sighting is written from the API route the widget calls on every
 * page load, so it has to cost nothing: one small write the first time a site
 * is seen, then at most one an hour per site and process, and it never throws
 * into the request it rides on. Sites are kept apart, so a busy help center or
 * a host's own preview never hides the customer's site from the checklist.
 */

import { sql } from 'drizzle-orm';
import type { Db } from '../db/client.js';
import { rowsOf } from '../db/rows.js';

const WIDGET_KEY = 'widget_seen';
const CHECKLIST_KEY = 'checklist';
const IDENTITY_KEY = 'identity_seen';
const CLOUD_KEY = 'cloud_offers';

/** How often one process refreshes "last seen" for a site. A new site is always written. */
const REFRESH_MS = 60 * 60 * 1000;

/** The most sites one sighting keeps: the most recently seen win. */
const MAX_SITES = 20;

/** When each database last had a sighting written by this process, per site (origin). */
const lastWrite = new WeakMap<Db, Map<string, number>>();

export interface WidgetSighting {
  /** The first time the widget loaded outside the help centre. */
  firstSeenAt: Date;
  /** The page it loaded on, when the browser said (origin and path, no query). */
  firstPage: string | null;
  lastSeenAt: Date;
  lastPage: string | null;
  /**
   * Each site (origin) the widget loaded on, most recent first, with the
   * latest page there. A host can tell its own pages apart from the
   * customer's with it, which the first and latest page alone cannot.
   */
  sites: { origin: string; page: string; seenAt: Date }[];
}

/**
 * How signed identify tokens are going: the last one HelpWell accepted and
 * the last one it turned down, with why, so the install page can say which.
 */
export interface IdentitySighting {
  lastOkAt: Date | null;
  lastOkPage: string | null;
  lastErrorAt: Date | null;
  lastErrorPage: string | null;
  /** An `IdentityRejection` (api/identity.ts): signature, expired, malformed… */
  lastError: string | null;
}

export interface ChecklistState {
  /** Set once the finished checklist has been put away. */
  dismissedAt: Date | null;
  /** Optional steps the person marked done themselves, by key. */
  done: string[];
}

/**
 * Record that the widget loaded. `helpCenterPath` is the help centre's own
 * mount (it embeds the widget too), whose pages do not count as an install.
 */
export async function noteWidgetSeen(
  db: Db,
  request: Request,
  options: { helpCenterPath?: string; now?: Date } = {},
): Promise<void> {
  try {
    const now = options.now ?? new Date();
    const page = pageOf(request);
    if (page && options.helpCenterPath && isUnder(page, options.helpCenterPath)) return;

    // Throttled per site: one site's traffic never spends another site's write.
    const origin = page ? new URL(page).origin : '';
    let written = lastWrite.get(db);
    if (!written) {
      written = new Map();
      lastWrite.set(db, written);
    }
    const previous = written.get(origin);
    if (previous !== undefined && now.getTime() - previous < REFRESH_MS) return;
    if (written.size >= 200) written.clear();
    written.set(origin, now.getTime());

    const at = now.toISOString();
    const current = await read(db, WIDGET_KEY);
    const sites = sitesOf(current?.sites).filter((site) => site.origin !== origin);
    if (page) sites.unshift({ origin, page, seenAt: now });
    const value = {
      firstSeenAt: typeof current?.firstSeenAt === 'string' ? current.firstSeenAt : at,
      firstPage:
        typeof current?.firstSeenAt === 'string'
          ? typeof current.firstPage === 'string'
            ? current.firstPage
            : null
          : page,
      lastSeenAt: at,
      lastPage: page,
      sites: sites.slice(0, MAX_SITES).map((site) => ({
        origin: site.origin,
        page: site.page,
        seenAt: site.seenAt.toISOString(),
      })),
    };
    const json = JSON.stringify(value);
    await db.execute(sql`
      INSERT INTO helpwell.install_state (key, value, updated_at)
      VALUES (${WIDGET_KEY}, ${json}::jsonb, ${at})
      ON CONFLICT (key) DO UPDATE SET value = ${json}::jsonb, updated_at = ${at}
    `);
  } catch {
    // A sighting is a nicety for the checklist. The widget's config must load.
  }
}

/** When each database last had an accepted token written by this process. */
const lastIdentityOk = new WeakMap<Db, number>();
/** The last rejection written per database, and when, so a new reason is written at once. */
const lastIdentityError = new WeakMap<Db, { at: number; reason: string }>();

/** Each outcome is refreshed at most once a minute per process, so a new secret shows soon. */
const IDENTITY_REFRESH_MS = 60 * 1000;

/**
 * Record how an identify call went. Written from the identify route, so like
 * the widget sighting it costs at most one small write a minute, and
 * never throws into the request. A change of outcome (or of reason) is always
 * written, so the install page never shows a fixed problem as current.
 */
export async function noteIdentity(
  db: Db,
  request: Request,
  outcome: { ok: true } | { ok: false; reason: string },
  options: { now?: Date } = {},
): Promise<void> {
  try {
    const now = options.now ?? new Date();
    const time = now.getTime();
    const ok = lastIdentityOk.get(db);
    const failed = lastIdentityError.get(db);
    if (outcome.ok) {
      const changed = failed !== undefined && (ok === undefined || failed.at > ok);
      if (!changed && ok !== undefined && time - ok < IDENTITY_REFRESH_MS) return;
      lastIdentityOk.set(db, time);
    } else {
      const changed =
        failed === undefined ||
        failed.reason !== outcome.reason ||
        (ok !== undefined && ok > failed.at);
      if (!changed && time - failed.at < IDENTITY_REFRESH_MS) return;
      lastIdentityError.set(db, { at: time, reason: outcome.reason });
    }
    const at = now.toISOString();
    const page = pageOf(request);
    const value = JSON.stringify(
      outcome.ok
        ? { lastOkAt: at, lastOkPage: page }
        : { lastErrorAt: at, lastErrorPage: page, lastError: outcome.reason.slice(0, 40) },
    );
    await db.execute(sql`
      INSERT INTO helpwell.install_state (key, value, updated_at)
      VALUES (${IDENTITY_KEY}, ${value}::jsonb, ${at})
      ON CONFLICT (key) DO UPDATE
        SET value = helpwell.install_state.value || ${value}::jsonb, updated_at = ${at}
    `);
  } catch {
    // Only the install page reads this. Sign-in itself must not fail over it.
  }
}

/** The last accepted and last rejected identify token, or null when none has arrived. */
export async function identitySighting(db: Db): Promise<IdentitySighting | null> {
  const value = await read(db, IDENTITY_KEY);
  if (!value) return null;
  const text = (key: string) => (typeof value[key] === 'string' ? (value[key] as string) : null);
  return {
    lastOkAt: dateOf(value.lastOkAt),
    lastOkPage: text('lastOkPage'),
    lastErrorAt: dateOf(value.lastErrorAt),
    lastErrorPage: text('lastErrorPage'),
    lastError: text('lastError'),
  };
}

/** The widget's first and latest sighting, or null when it has never loaded. */
export async function widgetSighting(db: Db): Promise<WidgetSighting | null> {
  const value = await read(db, WIDGET_KEY);
  if (!value) return null;
  const firstSeenAt = dateOf(value.firstSeenAt);
  if (!firstSeenAt) return null;
  return {
    firstSeenAt,
    firstPage: typeof value.firstPage === 'string' ? value.firstPage : null,
    lastSeenAt: dateOf(value.lastSeenAt) ?? firstSeenAt,
    lastPage: typeof value.lastPage === 'string' ? value.lastPage : null,
    sites: sitesOf(value.sites),
  };
}

/** The stored sites, well formed and most recent first. */
function sitesOf(value: unknown): WidgetSighting['sites'] {
  if (!Array.isArray(value)) return [];
  const sites: WidgetSighting['sites'] = [];
  for (const item of value as unknown[]) {
    if (!item || typeof item !== 'object') continue;
    const { origin, page, seenAt } = item as Record<string, unknown>;
    const at = dateOf(seenAt);
    if (typeof origin === 'string' && typeof page === 'string' && at)
      sites.push({ origin, page, seenAt: at });
  }
  return sites.sort((a, b) => b.seenAt.getTime() - a.seenAt.getTime());
}

export async function checklistState(db: Db): Promise<ChecklistState> {
  const value = await read(db, CHECKLIST_KEY);
  return {
    dismissedAt: dateOf(value?.dismissedAt),
    done: Array.isArray(value?.done)
      ? (value.done as unknown[]).filter((item): item is string => typeof item === 'string')
      : [],
  };
}

/** Dismiss or bring back the checklist, or mark an optional step done or not done. */
export async function updateChecklistState(
  db: Db,
  change: { dismissed?: boolean; done?: { key: string; value: boolean } },
  now = new Date(),
): Promise<ChecklistState> {
  const current = await checklistState(db);
  const done = new Set(current.done);
  if (change.done) {
    const key = change.done.key.slice(0, 40);
    if (change.done.value) done.add(key);
    else done.delete(key);
  }
  const next: ChecklistState = {
    dismissedAt:
      change.dismissed === undefined
        ? current.dismissedAt
        : change.dismissed
          ? (current.dismissedAt ?? now)
          : null,
    done: [...done].sort(),
  };
  const value = JSON.stringify({
    dismissedAt: next.dismissedAt?.toISOString() ?? null,
    done: next.done,
  });
  await db.execute(sql`
    INSERT INTO helpwell.install_state (key, value, updated_at)
    VALUES (${CHECKLIST_KEY}, ${value}::jsonb, ${now.toISOString()})
    ON CONFLICT (key) DO UPDATE SET value = ${value}::jsonb, updated_at = ${now.toISOString()}
  `);
  return next;
}

/**
 * What the person chose about the HelpWell Cloud previews in the dashboard: hidden from the rail,
 * the "What Cloud adds" card put away, and whether they asked for tips and updates by email. The
 * address itself is never kept here; it goes to HelpWell once, when they ask.
 */
export interface CloudOffersState {
  /** The rail's Cloud group and the page notes were hidden. Null: shown. */
  hiddenAt: Date | null;
  /** The card on Get set up was put away. */
  cardHiddenAt: Date | null;
  /** They asked for tips and updates by email (from the dashboard or `helpwell init`). */
  subscribedAt: Date | null;
}

export async function cloudOffersState(db: Db): Promise<CloudOffersState> {
  const value = await read(db, CLOUD_KEY);
  return {
    hiddenAt: dateOf(value?.hiddenAt),
    cardHiddenAt: dateOf(value?.cardHiddenAt),
    subscribedAt: dateOf(value?.subscribedAt),
  };
}

/** Hide or show the Cloud previews, put the card away, or note a subscription. */
export async function updateCloudOffersState(
  db: Db,
  change: { hidden?: boolean; cardHidden?: boolean; subscribed?: boolean },
  now = new Date(),
): Promise<CloudOffersState> {
  const current = await cloudOffersState(db);
  const pick = (flag: boolean | undefined, at: Date | null) =>
    flag === undefined ? at : flag ? (at ?? now) : null;
  const next: CloudOffersState = {
    hiddenAt: pick(change.hidden, current.hiddenAt),
    cardHiddenAt: pick(change.cardHidden, current.cardHiddenAt),
    subscribedAt: pick(change.subscribed, current.subscribedAt),
  };
  const value = JSON.stringify({
    hiddenAt: next.hiddenAt?.toISOString() ?? null,
    cardHiddenAt: next.cardHiddenAt?.toISOString() ?? null,
    subscribedAt: next.subscribedAt?.toISOString() ?? null,
  });
  await db.execute(sql`
    INSERT INTO helpwell.install_state (key, value, updated_at)
    VALUES (${CLOUD_KEY}, ${value}::jsonb, ${now.toISOString()})
    ON CONFLICT (key) DO UPDATE SET value = ${value}::jsonb, updated_at = ${now.toISOString()}
  `);
  return next;
}

async function read(db: Db, key: string): Promise<Record<string, unknown> | null> {
  const result = await db.execute(
    sql`SELECT value FROM helpwell.install_state WHERE key = ${key} LIMIT 1`,
  );
  const value = rowsOf<{ value: unknown }>(result)[0]?.value;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

/**
 * The page the widget loaded on, from the Referer the browser sent with the
 * config request: origin and path only, so a query string's token never lands
 * in the database. A site whose Referrer-Policy sends none (no-referrer) still
 * sends Origin on the widget's cross-site calls, which names the site without
 * its path. Null when neither says, or it is not a web URL.
 */
function pageOf(request: Request): string | null {
  for (const header of ['referer', 'origin']) {
    const value = request.headers.get(header);
    if (!value || value === 'null') continue;
    try {
      const url = new URL(value);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
      return `${url.origin}${url.pathname}`.slice(0, 500);
    } catch {}
  }
  return null;
}

function isUnder(page: string, mount: string): boolean {
  const base = `/${mount.replace(/^\/+|\/+$/g, '')}`;
  if (base === '/') return false;
  try {
    const path = new URL(page).pathname;
    return path === base || path.startsWith(`${base}/`);
  } catch {
    return false;
  }
}

function dateOf(value: unknown): Date | null {
  if (typeof value !== 'string' && !(value instanceof Date)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
