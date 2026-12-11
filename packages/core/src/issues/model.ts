/**
 * Issues: the words and rules shared by the store (repos/issues.ts), the
 * dashboard, GitHub sync and the MCP tools. Pure: nothing here touches the
 * database or the network.
 */

import { createHash } from 'node:crypto';

/** Bug and Feature request come from the widget and conversations; Task is work added by hand. */
export const ISSUE_KINDS = ['bug', 'feature', 'task'] as const;
export type IssueKind = (typeof ISSUE_KINDS)[number];

export const ISSUE_KIND_LABELS: Record<IssueKind, string> = {
  bug: 'Bug',
  feature: 'Feature request',
  task: 'Task',
};

export const ISSUE_ORIGINS = ['captured', 'reported', 'manual', 'github'] as const;
export type IssueOrigin = (typeof ISSUE_ORIGINS)[number];

/** Roadmap stages an issue status moves a linked card to. */
export const ISSUE_ROADMAP_STAGES = ['under_review', 'planned', 'in_progress', 'shipped'] as const;
export type IssueRoadmapStage = (typeof ISSUE_ROADMAP_STAGES)[number];

export const ISSUE_STATUS_COLORS = [
  'red',
  'purple',
  'blue',
  'orange',
  'green',
  'gray',
  'pink',
  'teal',
  'yellow',
  'indigo',
  'cyan',
  'slate',
] as const;
export type IssueStatusColor = (typeof ISSUE_STATUS_COLORS)[number];

export interface IssueStatus {
  id: string;
  name: string;
  color: IssueStatusColor;
  closed: boolean;
  position: number;
  roadmapStage: IssueRoadmapStage | null;
  githubStatus: string | null;
  /** The Completed column: where an issue goes when it is checked off or fixed. Always closed. */
  completion: boolean;
  /** The Working column: where Copy for coding agent moves an issue. Always open. */
  started: boolean;
}

/** The column an ignored issue goes to, added the first time someone ignores one. */
export const IGNORED_DEFAULT: Omit<IssueStatus, 'position'> = {
  id: 'ignored',
  name: 'Ignored',
  color: 'gray',
  closed: true,
  roadmapStage: null,
  githubStatus: "Won't do",
  completion: false,
  started: false,
};

/** The status a new issue starts in, and the ones a fix and a dismissal go to. */
export const FIRST_ISSUE_STATUS = 'to_review';
export const FIXED_ISSUE_STATUS = 'fixed';
export const IGNORED_ISSUE_STATUS = 'ignored';

/** At most this many statuses. */
export const MAX_ISSUE_STATUSES = 20;

/** `#ACME-12` in a description: a link to another issue. */
export const ISSUE_REF = /#([A-Z][A-Z0-9]{0,9}-\d{1,7})\b/g;

/**
 * How `@Name` tags read in text: typed with @ in a description or comment, for one of `names`
 * (longest first, so "Sam Rivera" wins over "Sam"). Null when there is nobody to tag.
 */
export function personTagPattern(names: string[]): RegExp | null {
  const known = [...new Set(names.map((n) => n.trim()).filter(Boolean))].sort(
    (a, b) => b.length - a.length,
  );
  if (!known.length) return null;
  const escaped = known.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`(^|[^\\w@])@(${escaped.join('|')})(?![\\w])`, 'g');
}

/**
 * Text with each tag as just the name, for places outside the team: GitHub, where `@Name`
 * would ping a GitHub user. Without the names, an @ before a capitalized name goes.
 */
export const untagged = (text: string, names?: string[]): string => {
  const pattern = names ? personTagPattern(names) : /(^|[^\w@])@(?=[A-Z])/g;
  return pattern ? text.replace(pattern, names ? '$1$2' : '$1') : text;
};

/** `ACME-12`: the prefix and the number. */
export function issueKey(prefix: string, number: number): string {
  return `${prefix}-${number}`;
}

/** The number in a key, when the key has this install's prefix. */
export function numberFromKey(key: string, prefix: string): number | null {
  const match = /^#?([A-Z][A-Z0-9]{0,9})-(\d{1,7})$/i.exec(key.trim());
  if (!match || match[1]!.toUpperCase() !== prefix.toUpperCase()) return null;
  return Number(match[2]);
}

/** A GitHub repository, `owner/name`, or null when it is not one. */
export function repositoryName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/\/+$/, '');
  return /^[\w.-]+\/[\w.-]+$/.test(trimmed) ? trimmed : null;
}

/** A GitHub username, or null. */
export function githubLogin(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const login = value.trim().replace(/^@/, '');
  return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(login) ? login : null;
}

/* ------------------------------------------------------------ captured errors */

/** What the widget sends for one error on the customer's page. */
export interface CapturedError {
  /** `error` (thrown and not caught) or `rejection` (a promise nobody handled). */
  kind: 'error' | 'rejection';
  message: string;
  stack: string | null;
  source: string | null;
  line: number | null;
  column: number | null;
  /** The page's path, without its query or fragment. */
  path: string | null;
  browser: string | null;
}

const text = (value: unknown, max: number) =>
  typeof value === 'string' ? value.slice(0, max) : null;
const int = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;

/**
 * A query string's values, emails and long digit runs never reach the
 * database: a message or stack can quote a URL a customer typed their details
 * into.
 */
export function scrubErrorText(value: string): string {
  return value
    .replace(/(https?:\/\/[^\s'"?#]+)[?#][^\s'")]*/g, '$1')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]')
    .replace(/\b\d{9,}\b/g, '[number]');
}

/** One reported error, cleaned, or null when it is not one. */
export function capturedError(input: unknown): CapturedError | null {
  if (!input || typeof input !== 'object') return null;
  const value = input as Record<string, unknown>;
  const message = text(value.message, 1000)?.trim();
  if (!message) return null;
  const path = text(value.path, 500);
  return {
    kind: value.kind === 'rejection' ? 'rejection' : 'error',
    message: scrubErrorText(message),
    stack: value.stack ? scrubErrorText(text(value.stack, 4000) ?? '') : null,
    source: value.source ? scrubErrorText(text(value.source, 500) ?? '') : null,
    line: int(value.line),
    column: int(value.column),
    path: path ? path.split(/[?#]/)[0]!.slice(0, 300) || '/' : null,
    browser: text(value.browser, 40),
  };
}

const NOISE_MESSAGES = [
  // The browser's own note that a layout settled in more than one pass: harmless.
  /ResizeObserver loop/i,
  // A script on another site failed and the browser hides which one and why.
  /^(uncaught\s+)?script error\.?$/i,
  // Android and iOS apps' web views calling into their own code after it went away.
  /java object is gone/i,
  /error invoking postMessage/i,
  /__gCrWeb|__firefox__|webkit\.messageHandlers|window\.ethereum/i,
  // A browser extension's own page talking to itself.
  /extension context invalidated/i,
];

const EXTENSION = /(chrome|moz|safari(-web)?|ms-browser|edge)-extension:\/\//i;

/**
 * Noise that is never the app's own problem, dropped before it is stored: the
 * browser's harmless notes, cross-origin scripts the browser will not
 * describe, browser extensions, and scripts an app's web view puts into the
 * page (a source that is not an address).
 */
export function isNoise(error: CapturedError): boolean {
  const message = error.message.trim();
  if (NOISE_MESSAGES.some((re) => re.test(message))) return true;
  const source = (error.source ?? '').trim();
  if (EXTENSION.test(source) || EXTENSION.test(error.stack ?? '')) return true;
  if (source && !/^(https?:|blob:|\/)/i.test(source)) return true;
  return false;
}

/** Crawlers, uptime checks and test robots: not people, so what they hit is never an issue. */
export function isBot(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return /bot\b|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|puppeteer|playwright|phantomjs|selenium|webdriver|prerender/i.test(
    userAgent,
  );
}

/** A site without `www.` and down to its last two names: app.acme.com and cdn.acme.com are one. */
export function siteOf(host: string): string {
  const parts = host
    .toLowerCase()
    .replace(/^www\./, '')
    .split('.');
  if (parts.length <= 2) return parts.join('.');
  // co.uk, com.au and the like keep three names.
  const two = parts.slice(-2);
  const three = /^(co|com|org|net|ac|gov|edu)$/.test(two[0]!) && two[1]!.length === 2;
  return parts.slice(three ? -3 : -2).join('.');
}

/** Whether a script's address is on another site than the page it ran on; null when unknown. */
export function onOtherSite(address: string | null, page: string | null): boolean | null {
  if (!address || !page) return null;
  try {
    const base = new URL(page);
    const target = new URL(address, base);
    if (!/^https?:$/.test(target.protocol)) return null;
    return siteOf(target.hostname) !== siteOf(base.hostname);
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------- Bug or Warning */

/**
 * A caught error is a Bug or a quiet Warning. A Warning is kept, but it is not
 * in the Issues list (it has its own Warnings tab) and never goes to GitHub on
 * its own. It becomes a Bug when signals stack up: the app's own code threw it
 * for two or more people, or someone contacted support about it. An error from
 * a script on another site stays a Warning. When the team moves it by hand,
 * their choice stands.
 */
export const ISSUE_TIERS = ['bug', 'warning'] as const;
export type IssueTier = (typeof ISSUE_TIERS)[number];

/** People it takes for the app's own error to count as a bug on numbers alone. */
export const TIER_PEOPLE = 2;

export interface TierResult {
  tier: IssueTier;
  reason: string;
}

export function classifyCaptured(input: {
  people: number;
  conversations: number;
  /** The script that threw is on another site than the page. */
  otherSite: boolean;
}): TierResult {
  const n = Math.max(1, Math.round(input.people || 1));
  if (input.conversations > 0)
    return {
      tier: 'bug',
      reason:
        input.conversations === 1
          ? 'Someone contacted support after hitting it.'
          : `${input.conversations} conversations came in from people who hit it.`,
    };
  if (input.otherSite)
    return {
      tier: 'warning',
      reason: 'It comes from a script on another site, not your own code.',
    };
  if (n >= TIER_PEOPLE)
    return { tier: 'bug', reason: `Your code threw this error for ${n} people.` };
  return {
    tier: 'warning',
    reason: 'Only 1 person so far. It becomes a bug when one more person hits it.',
  };
}

/**
 * The same problem seen twice gets one fingerprint: numbers, ids, quoted
 * values and URLs' queries are dropped from the message, and the first frame
 * of the stack that is the app's own code says where.
 */
export function errorFingerprint(error: Pick<CapturedError, 'message' | 'stack' | 'source'>) {
  const message = error.message
    .replace(/^Uncaught\s+(\(in promise\)\s*)?/i, '')
    .toLowerCase()
    .replace(/https?:\/\/[^\s'"]+/g, (url) => url.split('?')[0]!)
    .replace(/(['"`]).*?\1/g, '"…"')
    .replace(/\b[0-9a-f]{8,}\b/g, ':id')
    .replace(/\d+/g, 'n')
    .replace(/\s+/g, ' ')
    .slice(0, 200);
  const where = (firstFrame(error) ?? '').replace(/:\d+$/, '');
  return createHash('sha256').update(`error|${message}|${where}`).digest('base64url').slice(0, 24);
}

/** The issue's title for an error: what went wrong, in a line. */
export function errorTitle(error: Pick<CapturedError, 'message'>): string {
  const message = error.message.replace(/^Uncaught\s+(\(in promise\)\s*)?/i, '').trim();
  return message.slice(0, 200) || 'Something went wrong';
}

/** The first frame of a stack that points into the app's own code: `checkout.ts:88`. */
export function firstFrame(
  error: Partial<Pick<CapturedError, 'stack' | 'source' | 'line'>>,
): string | null {
  for (const line of (error.stack ?? '').split('\n').slice(0, 12)) {
    const match = /([\w.-]+\.(?:[mc]?[jt]sx?|vue|svelte)):(\d+)(?::\d+)?\)?\s*$/.exec(line.trim());
    if (match && !/node_modules|vendor|chunk-/.test(line)) return `${match[1]}:${match[2]}`;
  }
  const source = (error.source ?? '').split(/[?#]/)[0]!.split('/').pop();
  return source && error.line ? `${source}:${error.line}` : null;
}

/** A browser's name from its user agent, coarsely. */
export function browserOf(userAgent: string | null | undefined): string | null {
  const ua = userAgent ?? '';
  if (/Edg\//.test(ua)) return 'Edge';
  if (/OPR\//.test(ua)) return 'Opera';
  if (/Firefox\//.test(ua)) return 'Firefox';
  if (/Chrome\//.test(ua)) return 'Chrome';
  if (/Safari\//.test(ua)) return 'Safari';
  return null;
}
