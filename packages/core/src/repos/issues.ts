/**
 * Issues: the team's one tracker (migration 0019).
 *
 * - **Captured**: the widget reports JavaScript errors on the customer's
 *   pages. Errors with the same fingerprint are one issue, counted by how
 *   often and by how many people (`recordCapturedErrors`). A fixed one seen
 *   again reopens, when the install wants that.
 * - **Reported**: a teammate turns a conversation into an issue, or adds the
 *   conversation to one that looks the same.
 * - **Added by hand**: a bug, feature request or task from New issue.
 *
 * Every issue has a number shown with the install's prefix (`ACME-12`), a
 * status from the install's own list, and an assignee from its people, each of
 * whom has a GitHub username. Combine makes one new issue and puts the chosen
 * ones under it as sub-issues, kept whole, one level deep. `#ACME-12` in a
 * description links another issue.
 *
 * A status names the roadmap stage it moves a linked card to. Issues only
 * ever go on internal roadmaps: a public roadmap never links one.
 */

import { sql } from 'drizzle-orm';
import type { Db } from '../db/client.js';
import { rowsOf } from '../db/rows.js';
import { HelpWellError } from '../errors.js';
import { idPrefix, newId } from '../ids.js';
import {
  type CapturedError,
  classifyCaptured,
  errorFingerprint,
  errorTitle,
  FIRST_ISSUE_STATUS,
  firstFrame,
  IGNORED_DEFAULT,
  IGNORED_ISSUE_STATUS,
  ISSUE_KIND_LABELS,
  ISSUE_KINDS,
  ISSUE_REF,
  ISSUE_ROADMAP_STAGES,
  ISSUE_STATUS_COLORS,
  ISSUE_TIERS,
  type IssueKind,
  type IssueOrigin,
  type IssueRoadmapStage,
  type IssueStatus,
  type IssueStatusColor,
  type IssueTier,
  issueKey,
  MAX_ISSUE_STATUSES,
  numberFromKey,
  onOtherSite,
} from '../issues/model.js';
import { listRoadmaps } from './roadmap.js';

/** An issue's link to GitHub. */
export interface IssueGithub {
  repository: string;
  number: number;
  url: string;
  nodeId: string | null;
  /** The issue's item on the GitHub project, once it is on one. */
  itemId: string | null;
  state: 'open' | 'closed';
}

export interface IssuePerson {
  id: string;
  name: string;
  githubLogin: string | null;
}

export interface IssueSummary {
  id: string;
  number: number;
  /** `ACME-12`. */
  key: string;
  kind: IssueKind;
  origin: IssueOrigin;
  title: string;
  /** The small line under the title: where a captured error comes from, or how it arrived. */
  sub: string;
  path: string | null;
  statusId: string;
  status: IssueStatus;
  assignee: IssuePerson | null;
  parentId: string | null;
  subIssueCount: number;
  dueOn: string | null;
  estimate: string | null;
  github: IssueGithub | null;
  roadmapItemId: string | null;
  people: number;
  occurrences: number;
  conversations: number;
  firstSeen: Date;
  lastSeen: Date;
  regressedAt: Date | null;
  closedAt: Date | null;
  createdAt: Date;
  /** A caught error is a Bug or a quiet Warning; null for anything else. */
  tier: IssueTier | null;
  /** Why it is that tier, in a sentence. */
  tierReason: string | null;
  /** The team moved it by hand, so the counts never move it back. */
  tierSet: boolean;
}

export interface IssueOccurrence {
  id: string;
  at: Date;
  path: string | null;
  message: string | null;
  browser: string | null;
  contactId: string | null;
  contactName: string | null;
}

export interface IssueConversation {
  id: string;
  at: Date;
  contactId: string | null;
  contactName: string | null;
  snippet: string;
}

/** `#ACME-12` in a description, found: its title and status, or null when there is no such issue. */
export interface IssueRef {
  key: string;
  id: string;
  title: string;
  status: IssueStatus;
}

export interface IssueDetail extends IssueSummary {
  description: string;
  message: string | null;
  detail: Record<string, unknown>;
  parent: { id: string; key: string; title: string } | null;
  subIssues: IssueSummary[];
  occurrences_: IssueOccurrence[];
  conversationList: IssueConversation[];
  refs: IssueRef[];
  roadmap: { id: string; name: string; itemId: string } | null;
  comments: IssueComment[];
  history: IssueHistoryEntry[];
}

/** What the team wrote on an issue. */
export interface IssueComment {
  id: string;
  /** The name it was written under, or null for the team. */
  author: string | null;
  body: string;
  createdAt: Date;
  editedAt: Date | null;
}

/** One thing that happened to an issue, worded: "moved it from Planned to In progress". */
export interface IssueHistoryEntry {
  id: string;
  at: Date;
  /** Who did it: a name, `agent` (a coding agent through MCP), `github`, `helpwell`, or null for the team. */
  actor: string | null;
  action: string;
  text: string;
}

type IssueRow = {
  id: string;
  number: number;
  kind: IssueKind;
  origin: IssueOrigin;
  title: string;
  description: string | null;
  message: string | null;
  detail: Record<string, unknown> | string | null;
  path: string | null;
  status_id: string;
  assignee_id: string | null;
  assignee_name: string | null;
  assignee_login: string | null;
  parent_id: string | null;
  sub_count: number | string | null;
  due_on: string | Date | null;
  estimate: string | null;
  github: IssueGithub | string | null;
  roadmap_item_id: string | null;
  people: number;
  occurrences: number;
  conversations: number | string | null;
  first_seen: string | Date;
  last_seen: string | Date;
  regressed_at: string | Date | null;
  closed_at: string | Date | null;
  created_at: string | Date;
  tier?: IssueTier | null;
  tier_set?: boolean | null;
};

const date = (value: string | Date) => (value instanceof Date ? value : new Date(value));
const maybeDate = (value: string | Date | null) => (value ? date(value) : null);
const day = (value: string | Date | null): string | null => {
  if (!value) return null;
  if (typeof value === 'string') return value.slice(0, 10);
  // A Postgres `date` read back by a driver is midnight UTC.
  return value.toISOString().slice(0, 10);
};
const json = <T>(value: T | string | null): T | null =>
  typeof value === 'string' ? (JSON.parse(value) as T) : value;

function bad(message: string): HelpWellError {
  return new HelpWellError('bad_request', message, { publicMessage: message });
}

function gone(what = 'That issue'): HelpWellError {
  return new HelpWellError('not_found', `${what} is gone.`, { publicMessage: `${what} is gone.` });
}

/* ------------------------------------------------------------------ statuses */

type StatusRow = {
  id: string;
  name: string;
  color: string;
  closed: boolean;
  position: number;
  roadmap_stage: string | null;
  github_status: string | null;
  completion?: boolean | null;
  started?: boolean | null;
};

const toStatus = (row: StatusRow): IssueStatus => ({
  id: row.id,
  name: row.name,
  color: (ISSUE_STATUS_COLORS as readonly string[]).includes(row.color)
    ? (row.color as IssueStatusColor)
    : 'purple',
  closed: Boolean(row.closed),
  position: Number(row.position),
  roadmapStage: (ISSUE_ROADMAP_STAGES as readonly string[]).includes(row.roadmap_stage ?? '')
    ? (row.roadmap_stage as IssueRoadmapStage)
    : null,
  githubStatus: row.github_status,
  completion: Boolean(row.completion),
  started: Boolean(row.started),
});

/** The install's statuses, in order. */
export async function listIssueStatuses(db: Db): Promise<IssueStatus[]> {
  const result = await db.execute(
    sql`SELECT * FROM helpwell.issue_statuses ORDER BY position ASC, id ASC`,
  );
  return rowsOf<StatusRow>(result).map(toStatus);
}

export interface IssueStatusInput {
  id?: string | null;
  name: string;
  color?: string;
  closed?: boolean;
  roadmapStage?: string | null;
  githubStatus?: string | null;
  /** The Completed column (always closed). At most one; a second is dropped. */
  completion?: boolean;
  /** The Working column (always open). At most one, and never the Completed one too. */
  started?: boolean;
}

function slug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'status'
  );
}

/**
 * Replace the statuses with this list, in this order. At least one open and
 * one closed; names are each their own. A status that is removed hands its
 * issues to the first open (or closed) one left.
 */
export async function saveIssueStatuses(db: Db, input: IssueStatusInput[]): Promise<IssueStatus[]> {
  if (!Array.isArray(input) || input.length < 2)
    throw bad('Keep at least one open and one closed status.');
  if (input.length > MAX_ISSUE_STATUSES) throw bad('Use at most 20 statuses.');
  const used = new Set<string>();
  const names = new Set<string>();
  const list: IssueStatus[] = input.map((item, position) => {
    const name = String(item.name ?? '').trim();
    if (!name) throw bad('Name every status.');
    if (name.length > 40) throw bad('Keep status names under 40 characters.');
    if (names.has(name.toLowerCase())) throw bad('Each status needs its own name.');
    names.add(name.toLowerCase());
    let id = item.id && /^[\w-]{1,60}$/.test(item.id) ? item.id : slug(name);
    while (used.has(id)) id = `${id}_${position}`;
    used.add(id);
    const color = (ISSUE_STATUS_COLORS as readonly string[]).includes(item.color ?? '')
      ? (item.color as IssueStatusColor)
      : 'purple';
    const stage = (ISSUE_ROADMAP_STAGES as readonly string[]).includes(item.roadmapStage ?? '')
      ? (item.roadmapStage as IssueRoadmapStage)
      : null;
    return {
      id,
      name,
      color,
      closed: Boolean(item.closed),
      position,
      roadmapStage: stage,
      githubStatus: item.githubStatus?.trim().slice(0, 80) || null,
      completion: Boolean(item.completion),
      started: Boolean(item.started),
    };
  });
  // At most one Completed column, which counts as closed, and at most one Working column, which
  // counts as open.
  const done = list.findIndex((s) => s.completion);
  const going = list.findIndex((s, n) => s.started && n !== done);
  list.forEach((s, n) => {
    s.completion = n === done;
    s.started = n === going;
    if (s.completion) s.closed = true;
    if (s.started) s.closed = false;
  });
  if (!list.some((s) => !s.closed) || !list.some((s) => s.closed))
    throw bad('Keep at least one open and one closed status.');
  const firstOpen = list.find((s) => !s.closed)!;
  const firstClosed = list.find((s) => s.closed)!;
  const before = await listIssueStatuses(db);
  await db.transaction(async (tx) => {
    for (const old of before) {
      if (list.some((s) => s.id === old.id)) continue;
      const to = old.closed ? firstClosed : firstOpen;
      await tx.execute(
        sql`UPDATE helpwell.issues SET status_id = ${to.id}, updated_at = now() WHERE status_id = ${old.id}`,
      );
    }
    await tx.execute(sql`DELETE FROM helpwell.issue_statuses`);
    for (const s of list) {
      await tx.execute(sql`
        INSERT INTO helpwell.issue_statuses (id, name, color, closed, position, roadmap_stage, github_status, completion, started)
        VALUES (${s.id}, ${s.name}, ${s.color}, ${s.closed}, ${s.position}, ${s.roadmapStage}, ${s.githubStatus}, ${s.completion}, ${s.started})
      `);
    }
  });
  return list;
}

function firstOpen(statuses: IssueStatus[]): IssueStatus {
  return (
    statuses.find((s) => s.id === FIRST_ISSUE_STATUS && !s.closed) ??
    statuses.find((s) => !s.closed) ??
    statuses[0]!
  );
}

/**
 * The status a fix goes to, and where checking an issue off puts it: the Completed column, else the
 * closed one that moves a card to Shipped, else the first closed.
 */
export function fixedStatus(statuses: IssueStatus[]): IssueStatus {
  return (
    statuses.find((s) => s.completion && s.closed) ??
    statuses.find((s) => s.closed && s.roadmapStage === 'shipped') ??
    statuses.find((s) => s.closed) ??
    statuses[0]!
  );
}

/** The Working column Copy for coding agent moves an issue to, when the board has one. */
export function startedStatus(statuses: IssueStatus[]): IssueStatus | null {
  return statuses.find((s) => s.started && !s.closed) ?? null;
}

/** Where an issue that is not done goes back to: the first open status. */
export function reopenStatus(statuses: IssueStatus[]): IssueStatus {
  return firstOpen(statuses);
}

/**
 * The column an ignored issue goes to: a closed one that is not the Completed column and ships
 * nothing, added to the end of the board (as Ignored) the first time it is needed.
 */
export async function ignoredStatus(db: Db): Promise<IssueStatus> {
  const statuses = await listIssueStatuses(db);
  const found =
    statuses.find((s) => s.id === IGNORED_ISSUE_STATUS && s.closed && !s.completion) ??
    statuses.find((s) => s.closed && !s.completion && !s.roadmapStage);
  if (found) return found;
  const taken = statuses.some((s) => s.id === IGNORED_DEFAULT.id);
  const made: IssueStatus = {
    ...IGNORED_DEFAULT,
    id: taken ? `ignored_${statuses.length}` : IGNORED_DEFAULT.id,
    position: Math.max(0, ...statuses.map((s) => s.position + 1)),
  };
  await db.execute(sql`
    INSERT INTO helpwell.issue_statuses (id, name, color, closed, position, roadmap_stage, github_status, completion, started)
    VALUES (${made.id}, ${made.name}, ${made.color}, true, ${made.position}, null, ${made.githubStatus}, false, false)
    ON CONFLICT (id) DO NOTHING
  `);
  return made;
}

/* -------------------------------------------------------------------- people */

type PersonRow = { id: string; name: string; github_login: string | null };
const toPerson = (row: PersonRow): IssuePerson => ({
  id: row.id,
  name: row.name,
  githubLogin: row.github_login,
});

/** Everyone issues can be assigned to, by name. */
export async function listIssuePeople(db: Db): Promise<IssuePerson[]> {
  const result = await db.execute(
    sql`SELECT id, name, github_login FROM helpwell.issue_people ORDER BY lower(name) ASC`,
  );
  return rowsOf<PersonRow>(result).map(toPerson);
}

/** A person issues can be assigned to: a name, and the GitHub username their issues go to. */
export async function saveIssuePerson(
  db: Db,
  input: { id?: string | null; name: string; githubLogin?: string | null },
): Promise<IssuePerson> {
  const login = input.githubLogin?.trim().replace(/^@/, '') || null;
  if (login && !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(login))
    throw bad('That is not a GitHub username.');
  const name = (input.name ?? '').trim() || login || '';
  if (!name) throw bad('Give the person a name.');
  if (name.length > 80) throw bad('Keep the name under 80 characters.');
  if (login) {
    const taken = rowsOf<{ id: string }>(
      await db.execute(
        sql`SELECT id FROM helpwell.issue_people WHERE lower(github_login) = lower(${login})`,
      ),
    )[0];
    if (taken && taken.id !== input.id) throw bad(`@${login} is already linked to someone.`);
  }
  if (input.id) {
    const rows = rowsOf<PersonRow>(
      await db.execute(sql`
        UPDATE helpwell.issue_people SET name = ${name}, github_login = ${login}
        WHERE id = ${input.id} RETURNING id, name, github_login
      `),
    );
    if (!rows[0]) throw gone('That person');
    return toPerson(rows[0]);
  }
  const id = newId(idPrefix.issuePerson);
  await db.execute(
    sql`INSERT INTO helpwell.issue_people (id, name, github_login) VALUES (${id}, ${name}, ${login})`,
  );
  return { id, name, githubLogin: login };
}

/** Remove a person; their issues become unassigned. */
export async function removeIssuePerson(db: Db, id: string): Promise<boolean> {
  const rows = rowsOf(
    await db.execute(sql`DELETE FROM helpwell.issue_people WHERE id = ${id} RETURNING id`),
  );
  return rows.length > 0;
}

/** The person with this GitHub username, if anyone has it. */
export async function personByLogin(db: Db, login: string): Promise<IssuePerson | null> {
  const row = rowsOf<PersonRow>(
    await db.execute(
      sql`SELECT id, name, github_login FROM helpwell.issue_people WHERE lower(github_login) = lower(${login})`,
    ),
  )[0];
  return row ? toPerson(row) : null;
}

/* --------------------------------------------------------------------- read */

export interface IssueReadOptions {
  /** What issue IDs start with (`settings.issues.keyPrefix`). */
  prefix: string;
}

export interface ListIssuesOptions extends IssueReadOptions {
  /** `open` (the default), `closed`, `all`, or one status's id. */
  status?: string;
  kind?: IssueKind;
  /** A person's id, or `none` for unassigned. */
  assignee?: string;
  /** Words in the title, description, message or path, or an issue's key. */
  q?: string;
  /** `people` (the default, most reached first), `recent` (last seen) or `newest` (created). */
  sort?: 'people' | 'recent' | 'newest' | 'manual';
  /** Sub-issues show under their issue, not in the list, unless this is set. */
  includeSubIssues?: boolean;
  /** Only sub-issues of this one. */
  parentId?: string;
  /** Only issues seen on this page (a path such as `/checkout`). */
  path?: string;
  /** `bug`: everything but Warnings (what the Issues list shows); `warning`: only Warnings. */
  tier?: IssueTier;
  limit?: number;
}

const SELECT = sql`
  SELECT i.*, p.name AS assignee_name, p.github_login AS assignee_login,
    (SELECT count(*) FROM helpwell.issues s WHERE s.parent_id = i.id AND s.merged_into IS NULL) AS sub_count,
    (SELECT count(*) FROM helpwell.issue_links l WHERE l.issue_id = i.id) AS conversations
  FROM helpwell.issues i
  LEFT JOIN helpwell.issue_people p ON p.id = i.assignee_id
`;

function subLine(row: IssueRow): string {
  if (row.origin === 'captured') {
    const detail = json<Record<string, unknown>>(row.detail) ?? {};
    return (
      firstFrame({
        stack: typeof detail.stack === 'string' ? detail.stack : null,
        source: typeof detail.source === 'string' ? detail.source : null,
        line: typeof detail.line === 'number' ? detail.line : null,
      }) ?? 'JavaScript error'
    );
  }
  if (row.origin === 'reported') return 'From a conversation';
  if (row.origin === 'github') return 'From GitHub';
  return 'Added by the team';
}

function toSummary(row: IssueRow, statuses: IssueStatus[], prefix: string): IssueSummary {
  const status =
    statuses.find((s) => s.id === row.status_id) ??
    ({
      id: row.status_id,
      name: row.status_id,
      color: 'gray',
      closed: false,
      position: 99,
      roadmapStage: null,
      githubStatus: null,
      completion: false,
      started: false,
    } satisfies IssueStatus);
  return {
    id: row.id,
    number: Number(row.number),
    key: issueKey(prefix, Number(row.number)),
    kind: row.kind,
    origin: row.origin,
    title: row.title,
    sub: subLine(row),
    path: row.path,
    statusId: row.status_id,
    status,
    assignee: row.assignee_id
      ? { id: row.assignee_id, name: row.assignee_name ?? '', githubLogin: row.assignee_login }
      : null,
    parentId: row.parent_id,
    subIssueCount: Number(row.sub_count ?? 0),
    dueOn: day(row.due_on),
    estimate: row.estimate,
    github: json<IssueGithub>(row.github),
    roadmapItemId: row.roadmap_item_id,
    people: Number(row.people),
    occurrences: Number(row.occurrences),
    conversations: Number(row.conversations ?? 0),
    firstSeen: date(row.first_seen),
    lastSeen: date(row.last_seen),
    regressedAt: maybeDate(row.regressed_at),
    closedAt: maybeDate(row.closed_at),
    createdAt: date(row.created_at),
    ...tierOf(row),
  };
}

/** The tier an issue shows and why: the team's choice, or what its counts say. */
function tierOf(row: IssueRow): Pick<IssueSummary, 'tier' | 'tierReason' | 'tierSet'> {
  const tier = row.tier === 'bug' || row.tier === 'warning' ? row.tier : null;
  if (!tier) return { tier: null, tierReason: null, tierSet: false };
  if (row.tier_set)
    return {
      tier,
      tierReason: tier === 'bug' ? 'The team marked it a bug.' : 'The team marked it a warning.',
      tierSet: true,
    };
  const detail = json<Record<string, unknown>>(row.detail) ?? {};
  return {
    tier,
    tierReason: classifyCaptured({
      people: Number(row.people),
      conversations: Number(row.conversations ?? 0),
      otherSite: detail.party === 'other',
    }).reason,
    tierSet: false,
  };
}

/** The list: open issues by default, most people reached first. */
export async function listIssues(db: Db, options: ListIssuesOptions): Promise<IssueSummary[]> {
  const statuses = await listIssueStatuses(db);
  const where = [sql`i.merged_into IS NULL`];
  const status = options.status ?? 'open';
  const closedIds = statuses.filter((s) => s.closed).map((s) => s.id);
  if (status === 'open' || status === 'closed') {
    const list = closedIds.length
      ? sql.join(
          closedIds.map((id) => sql`${id}`),
          sql`,`,
        )
      : null;
    if (status === 'open') where.push(list ? sql`i.status_id NOT IN (${list})` : sql`true`);
    else where.push(list ? sql`i.status_id IN (${list})` : sql`false`);
  } else if (status !== 'all') where.push(sql`i.status_id = ${status}`);
  if (options.kind) where.push(sql`i.kind = ${options.kind}`);
  if (options.path) where.push(sql`i.path = ${options.path}`);
  if (options.tier === 'warning') where.push(sql`i.tier = 'warning'`);
  else if (options.tier === 'bug') where.push(sql`i.tier IS DISTINCT FROM 'warning'`);
  if (options.assignee === 'none') where.push(sql`i.assignee_id IS NULL`);
  else if (options.assignee) where.push(sql`i.assignee_id = ${options.assignee}`);
  if (options.parentId) where.push(sql`i.parent_id = ${options.parentId}`);
  else if (!options.includeSubIssues && !options.q) where.push(sql`i.parent_id IS NULL`);
  const q = options.q?.trim();
  if (q) {
    const number = numberFromKey(q, options.prefix);
    const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    where.push(
      number !== null
        ? sql`i.number = ${number}`
        : sql`(i.title ILIKE ${like} OR i.description ILIKE ${like} OR i.message ILIKE ${like} OR i.path ILIKE ${like})`,
    );
  }
  const order =
    options.sort === 'manual'
      ? // The team's own order, from dragging; issues never placed come after. Sub-issues
        // never placed keep the order they were numbered in.
        options.parentId
        ? sql`i.sort_position NULLS LAST, i.number ASC`
        : sql`i.sort_position NULLS LAST, i.last_seen DESC`
      : options.sort === 'recent'
        ? sql`i.last_seen DESC`
        : options.sort === 'newest'
          ? sql`i.created_at DESC`
          : sql`i.people DESC, i.occurrences DESC, i.last_seen DESC`;
  const limit = Math.min(Math.max(options.limit ?? 200, 1), 500);
  const result = await db.execute(
    sql`${SELECT} WHERE ${sql.join(where, sql` AND `)} ORDER BY ${order} LIMIT ${limit}`,
  );
  return rowsOf<IssueRow>(result).map((row) => toSummary(row, statuses, options.prefix));
}

async function issueRow(db: Db, idOrKey: string, prefix: string): Promise<IssueRow | null> {
  const number = numberFromKey(idOrKey, prefix);
  const result = await db.execute(
    number !== null
      ? sql`${SELECT} WHERE i.number = ${number}`
      : sql`${SELECT} WHERE i.id = ${idOrKey}`,
  );
  const row = rowsOf<IssueRow & { merged_into: string | null }>(result)[0];
  // A merged issue answers as the one it went into.
  if (row?.merged_into) return issueRow(db, row.merged_into, prefix);
  return row ?? null;
}

/** The keys a description names that are issues here, with their titles and statuses. */
export async function resolveIssueRefs(
  db: Db,
  text: string,
  options: IssueReadOptions,
): Promise<IssueRef[]> {
  const numbers = new Set<number>();
  for (const match of text.matchAll(ISSUE_REF)) {
    const number = numberFromKey(match[1]!, options.prefix);
    if (number !== null) numbers.add(number);
  }
  if (!numbers.size) return [];
  const statuses = await listIssueStatuses(db);
  const result = await db.execute(sql`
    SELECT id, number, title, status_id FROM helpwell.issues
    WHERE merged_into IS NULL AND number IN (${sql.join(
      [...numbers].slice(0, 50).map((n) => sql`${n}`),
      sql`,`,
    )})
  `);
  return rowsOf<{ id: string; number: number; title: string; status_id: string }>(result).map(
    (row) => ({
      key: issueKey(options.prefix, Number(row.number)),
      id: row.id,
      title: row.title,
      status: statuses.find((s) => s.id === row.status_id) ?? statuses[0]!,
    }),
  );
}

/** One issue with everything its panel shows. Takes an id or a key (`ACME-12`). */
export async function getIssue(
  db: Db,
  idOrKey: string,
  options: IssueReadOptions,
): Promise<IssueDetail | null> {
  const row = await issueRow(db, idOrKey, options.prefix);
  if (!row) return null;
  const statuses = await listIssueStatuses(db);
  const summary = toSummary(row, statuses, options.prefix);
  const [commentRows, historyRows] = await Promise.all([
    db.execute(sql`
      SELECT id, author, body, created_at, edited_at FROM helpwell.issue_comments
      WHERE issue_id = ${row.id} ORDER BY created_at ASC LIMIT 500
    `),
    db.execute(sql`
      SELECT id, actor, action, detail, at FROM helpwell.issue_history
      WHERE issue_id = ${row.id} ORDER BY at DESC, seq DESC LIMIT 200
    `),
  ]);
  const comments: IssueComment[] = rowsOf<{
    id: string;
    author: string | null;
    body: string;
    created_at: string | Date;
    edited_at: string | Date | null;
  }>(commentRows).map((c) => ({
    id: c.id,
    author: c.author,
    body: c.body,
    createdAt: date(c.created_at),
    editedAt: maybeDate(c.edited_at),
  }));
  const history: IssueHistoryEntry[] = rowsOf<{
    id: string;
    actor: string | null;
    action: string;
    detail: Record<string, unknown> | string | null;
    at: string | Date;
  }>(historyRows).map((h) => ({
    id: h.id,
    at: date(h.at),
    actor: h.actor,
    action: h.action,
    text: historyText(h.action, json<Record<string, unknown>>(h.detail) ?? {}, options.prefix),
  }));
  const [subIssues, parentRow, events, links, refs, roadmapRows] = await Promise.all([
    listIssues(db, { ...options, status: 'all', parentId: row.id, sort: 'manual' }),
    row.parent_id
      ? db.execute(sql`SELECT id, number, title FROM helpwell.issues WHERE id = ${row.parent_id}`)
      : Promise.resolve(null),
    db.execute(sql`
      SELECT e.id, e.at, e.path, e.message, e.detail, e.contact_id, c.name AS contact_name
      FROM helpwell.issue_events e LEFT JOIN helpwell.contacts c ON c.id = e.contact_id
      WHERE e.issue_id = ${row.id} ORDER BY e.at DESC LIMIT 20
    `),
    db.execute(sql`
      SELECT l.ref_id, l.at, cv.contact_id, c.name AS contact_name,
        (SELECT m.body FROM helpwell.messages m WHERE m.conversation_id = l.ref_id AND m.role = 'customer'
          ORDER BY m.created_at ASC LIMIT 1) AS snippet
      FROM helpwell.issue_links l
      LEFT JOIN helpwell.conversations cv ON cv.id = l.ref_id
      LEFT JOIN helpwell.contacts c ON c.id = cv.contact_id
      WHERE l.issue_id = ${row.id} AND l.kind = 'conversation'
      ORDER BY l.at DESC LIMIT 50
    `),
    // `#ACME-12` in the description and in comments.
    resolveIssueRefs(
      db,
      [row.description ?? '', ...comments.map((c) => c.body)].join('\n'),
      options,
    ),
    row.roadmap_item_id
      ? db.execute(sql`
          SELECT r.id, r.name FROM helpwell.roadmap_items i JOIN helpwell.roadmaps r ON r.id = i.roadmap_id
          WHERE i.id = ${row.roadmap_item_id}
        `)
      : Promise.resolve(null),
  ]);
  const parent = parentRow
    ? rowsOf<{ id: string; number: number; title: string }>(parentRow)[0]
    : undefined;
  const roadmap = roadmapRows ? rowsOf<{ id: string; name: string }>(roadmapRows)[0] : undefined;
  return {
    ...summary,
    description: row.description ?? '',
    message: row.message,
    detail: json<Record<string, unknown>>(row.detail) ?? {},
    parent: parent
      ? { id: parent.id, key: issueKey(options.prefix, Number(parent.number)), title: parent.title }
      : null,
    subIssues,
    occurrences_: rowsOf<{
      id: string;
      at: string | Date;
      path: string | null;
      message: string | null;
      detail: Record<string, unknown> | string | null;
      contact_id: string | null;
      contact_name: string | null;
    }>(events).map((e) => {
      const detail = json<Record<string, unknown>>(e.detail) ?? {};
      return {
        id: e.id,
        at: date(e.at),
        path: e.path,
        message: e.message,
        browser: typeof detail.browser === 'string' ? detail.browser : null,
        contactId: e.contact_id,
        contactName: e.contact_name,
      };
    }),
    conversationList: rowsOf<{
      ref_id: string;
      at: string | Date;
      contact_id: string | null;
      contact_name: string | null;
      snippet: string | null;
    }>(links).map((l) => ({
      id: l.ref_id,
      at: date(l.at),
      contactId: l.contact_id,
      contactName: l.contact_name,
      snippet: (l.snippet ?? '').slice(0, 200),
    })),
    refs,
    roadmap:
      roadmap && row.roadmap_item_id
        ? { id: roadmap.id, name: roadmap.name, itemId: row.roadmap_item_id }
        : null,
    comments,
    history,
  };
}

/** For `#` in a description: issues whose key or title matches, newest first. */
export async function searchIssues(
  db: Db,
  q: string,
  options: IssueReadOptions & {
    exceptId?: string | null;
    limit?: number;
    /** Only issues that can become a sub-issue: not one already, and with none of their own. */
    free?: boolean;
  },
): Promise<{ id: string; key: string; title: string; status: IssueStatus }[]> {
  const statuses = await listIssueStatuses(db);
  const term = q.trim().replace(/^#/, '');
  const number = /^\d{1,7}$/.test(term) ? Number(term) : numberFromKey(term, options.prefix);
  const like = `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const result = await db.execute(sql`
    SELECT id, number, title, status_id FROM helpwell.issues
    WHERE merged_into IS NULL
      ${options.exceptId ? sql`AND id <> ${options.exceptId}` : sql``}
      ${options.free ? sql`AND parent_id IS NULL AND NOT EXISTS (SELECT 1 FROM helpwell.issues c WHERE c.parent_id = helpwell.issues.id AND c.merged_into IS NULL)` : sql``}
      ${term ? (number !== null ? sql`AND (number = ${number} OR title ILIKE ${like})` : sql`AND title ILIKE ${like}`) : sql``}
    ORDER BY created_at DESC LIMIT ${Math.min(options.limit ?? 8, 20)}
  `);
  return rowsOf<{ id: string; number: number; title: string; status_id: string }>(result).map(
    (row) => ({
      id: row.id,
      key: issueKey(options.prefix, Number(row.number)),
      title: row.title,
      status: statuses.find((s) => s.id === row.status_id) ?? statuses[0]!,
    }),
  );
}

/** Open issues, for the dashboard's badge. */
export async function openIssueCount(db: Db): Promise<number> {
  const result = await db.execute(sql`
    SELECT count(*) AS n FROM helpwell.issues i
    WHERE i.merged_into IS NULL AND i.parent_id IS NULL AND i.tier IS DISTINCT FROM 'warning'
      AND i.status_id NOT IN (SELECT id FROM helpwell.issue_statuses WHERE closed)
  `);
  return Number(rowsOf<{ n: number | string }>(result)[0]?.n ?? 0);
}

/** Open Warnings, for the Warnings tab's count. */
export async function openWarningCount(db: Db): Promise<number> {
  const result = await db.execute(sql`
    SELECT count(*) AS n FROM helpwell.issues i
    WHERE i.merged_into IS NULL AND i.tier = 'warning'
      AND i.status_id NOT IN (SELECT id FROM helpwell.issue_statuses WHERE closed)
  `);
  return Number(rowsOf<{ n: number | string }>(result)[0]?.n ?? 0);
}

/**
 * Sort a caught error again from its counts, unless the team chose. Returns
 * true when it just became a Bug.
 */
async function retier(db: Db, issueId: string): Promise<boolean> {
  const row = rowsOf<{
    origin: IssueOrigin;
    tier: IssueTier | null;
    tier_set: boolean;
    people: number;
    detail: Record<string, unknown> | string | null;
    conversations: number | string;
  }>(
    await db.execute(sql`
      SELECT i.origin, i.tier, i.tier_set, i.people, i.detail,
        (SELECT count(*) FROM helpwell.issue_links l WHERE l.issue_id = i.id) AS conversations
      FROM helpwell.issues i WHERE i.id = ${issueId}
    `),
  )[0];
  if (row?.origin !== 'captured' || row.tier_set) return false;
  const detail = json<Record<string, unknown>>(row.detail) ?? {};
  const { tier } = classifyCaptured({
    people: Number(row.people),
    conversations: Number(row.conversations),
    otherSite: detail.party === 'other',
  });
  if (tier === row.tier) return false;
  await db.execute(sql`UPDATE helpwell.issues SET tier = ${tier} WHERE id = ${issueId}`);
  if (row.tier && tier === 'bug') await remember(db, issueId, 'promoted', {}, 'helpwell');
  return tier === 'bug' && row.tier === 'warning';
}

/**
 * The team moves a caught error to Bug or Warning by hand; the choice sticks
 * whatever the counts say later. False when there is no such caught error.
 */
export async function setIssueTier(
  db: Db,
  id: string,
  tier: IssueTier,
  actor: IssueActor = {},
): Promise<boolean> {
  if (!(ISSUE_TIERS as readonly string[]).includes(tier)) throw bad('Pick Bug or Warning.');
  const row = rowsOf<{ tier: IssueTier | null }>(
    await db.execute(
      sql`SELECT tier FROM helpwell.issues WHERE id = ${id} AND origin = 'captured' AND merged_into IS NULL`,
    ),
  )[0];
  if (!row) return false;
  await db.execute(
    sql`UPDATE helpwell.issues SET tier = ${tier}, tier_set = true, updated_at = now() WHERE id = ${id}`,
  );
  if (row.tier !== tier) await remember(db, id, 'tier', { to: tier }, actor.by);
  return true;
}

/** The pages issues were seen on, busiest first: for the list's Page filter. */
export async function listIssuePages(db: Db): Promise<{ path: string; count: number }[]> {
  const result = await db.execute(sql`
    SELECT path, count(*) AS n FROM helpwell.issues
    WHERE merged_into IS NULL AND path IS NOT NULL AND path <> '' AND tier IS DISTINCT FROM 'warning'
    GROUP BY path ORDER BY count(*) DESC, path ASC LIMIT 50
  `);
  return rowsOf<{ path: string; n: number | string }>(result).map((r) => ({
    path: r.path,
    count: Number(r.n),
  }));
}

/* ------------------------------------------------------------------ history */

/** Who changed something, when known: a name, `agent`, `github` or `helpwell`. */
export interface IssueActor {
  by?: string | null;
}

async function remember(
  db: Db,
  issueId: string,
  action: string,
  detail: Record<string, unknown>,
  by: string | null | undefined,
): Promise<void> {
  await db.execute(sql`
    INSERT INTO helpwell.issue_history (id, issue_id, actor, action, detail, at)
    VALUES (${newId(idPrefix.issueHistory)}, ${issueId}, ${by?.trim().slice(0, 80) || null}, ${action},
      ${JSON.stringify(detail)}::jsonb, clock_timestamp())
  `);
}

const str = (value: unknown) => (typeof value === 'string' ? value : '');

/** One history row in words, from the names it saved at the time. */
export function historyText(
  action: string,
  detail: Record<string, unknown>,
  prefix: string,
): string {
  const key = (n: unknown) => (typeof n === 'number' ? issueKey(prefix, n) : '');
  const keys = (list: unknown) =>
    Array.isArray(list) ? list.map(key).filter(Boolean).join(', ') : '';
  switch (action) {
    case 'created':
      return detail.origin === 'captured'
        ? 'found it on the page'
        : detail.origin === 'reported'
          ? 'made it from a conversation'
          : detail.origin === 'github'
            ? 'brought it in from GitHub'
            : 'created the issue';
    case 'combined':
      return `combined ${keys(detail.numbers) || 'issues'} into this issue`;
    case 'status':
      return detail.from
        ? `moved it from ${str(detail.from)} to ${str(detail.to)}`
        : `moved it to ${str(detail.to)}`;
    case 'assignee':
      return detail.to ? `assigned it to ${str(detail.to)}` : 'unassigned it';
    case 'title':
      return `renamed it to "${str(detail.to)}"`;
    case 'kind':
      return `changed the type to ${str(detail.to)}`;
    case 'description':
      return 'edited the description';
    case 'due':
      return detail.to ? `set the due date to ${str(detail.to)}` : 'cleared the due date';
    case 'estimate':
      return detail.to ? `set the estimate to ${str(detail.to)}` : 'cleared the estimate';
    case 'parent':
      return detail.to
        ? `put it under ${key(detail.to)}`
        : `took it out from under ${key(detail.from) || 'its parent'}`;
    case 'merged':
      return `merged ${keys(detail.numbers)} into this issue`;
    case 'github':
      return `sent it to GitHub as ${str(detail.repository)}#${String(detail.number ?? '')}`;
    case 'roadmap':
      return `added it to the ${str(detail.roadmap) || 'internal'} roadmap`;
    case 'conversation':
      return 'added a conversation';
    case 'returned':
      return 'saw it come back, so it reopened';
    case 'tier':
      return detail.to === 'warning' ? 'marked it a warning' : 'marked it a bug';
    case 'promoted':
      return 'made it a bug: it stopped being a one-off';
    default:
      return action;
  }
}

/* ------------------------------------------------------------------ comments */

function cleanComment(value: unknown): string {
  const body = typeof value === 'string' ? value.trim() : '';
  if (!body) throw bad('Write a comment first.');
  if (body.length > 10_000) throw bad('Keep a comment under 10,000 characters.');
  return body;
}

/** Comment on an issue: returns the comment's id. `#ACME-12` in it links that issue. */
export async function addIssueComment(
  db: Db,
  issueId: string,
  input: { body: string; author?: string | null },
): Promise<string> {
  const body = cleanComment(input.body);
  const issue = rowsOf<{ id: string; merged_into: string | null }>(
    await db.execute(sql`SELECT id, merged_into FROM helpwell.issues WHERE id = ${issueId}`),
  )[0];
  if (!issue) throw gone();
  const id = newId(idPrefix.issueComment);
  await db.execute(sql`
    INSERT INTO helpwell.issue_comments (id, issue_id, author, body)
    VALUES (${id}, ${issue.merged_into ?? issue.id}, ${input.author?.trim().slice(0, 80) || null}, ${body})
  `);
  await db.execute(
    sql`UPDATE helpwell.issues SET updated_at = now() WHERE id = ${issue.merged_into ?? issue.id}`,
  );
  return id;
}

/** Change a comment's words. False when it is gone. */
export async function editIssueComment(db: Db, id: string, body: string): Promise<boolean> {
  const text = cleanComment(body);
  const result = await db.execute(sql`
    UPDATE helpwell.issue_comments SET body = ${text}, edited_at = now() WHERE id = ${id} RETURNING id
  `);
  return rowsOf(result).length > 0;
}

/** Remove a comment. False when it was already gone. */
export async function removeIssueComment(db: Db, id: string): Promise<boolean> {
  const result = await db.execute(
    sql`DELETE FROM helpwell.issue_comments WHERE id = ${id} RETURNING id`,
  );
  return rowsOf(result).length > 0;
}

/** The issue a comment is on, so a route can check it belongs where it was asked. */
export async function issueIdOfComment(db: Db, id: string): Promise<string | null> {
  const row = rowsOf<{ issue_id: string }>(
    await db.execute(sql`SELECT issue_id FROM helpwell.issue_comments WHERE id = ${id}`),
  )[0];
  return row?.issue_id ?? null;
}

/* -------------------------------------------------------------------- write */

export interface CreateIssueInput {
  title: string;
  kind?: IssueKind;
  description?: string;
  statusId?: string | null;
  assigneeId?: string | null;
  parentId?: string | null;
  dueOn?: string | null;
  estimate?: string | null;
  origin?: IssueOrigin;
  /** A conversation it came from: linked, and the issue is `reported`. */
  conversationId?: string | null;
  /** An internal roadmap a card for it goes on. */
  roadmapId?: string | null;
  /** A GitHub issue it already is (an issue that came in from GitHub). */
  github?: IssueGithub | null;
  /** Who made it, for its History. */
  by?: string | null;
}

function cleanTitle(value: unknown): string {
  const title = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (!title) throw bad('Give the issue a title.');
  if (title.length > 200) throw bad('Keep the title under 200 characters.');
  return title;
}

function cleanDay(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw bad('Use a date.');
  if (Number.isNaN(new Date(`${value}T00:00:00Z`).getTime())) throw bad('Use a date.');
  return value;
}

function cleanEstimate(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (text.length > 30) throw bad('Keep the estimate under 30 characters.');
  return text || null;
}

function cleanDescription(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (text.length > 20_000) throw bad('Keep the description under 20,000 characters.');
  return text || null;
}

function cleanKind(value: unknown): IssueKind {
  if (value === undefined || value === null || value === '') return 'bug';
  if (!(ISSUE_KINDS as readonly string[]).includes(String(value)))
    throw bad('Pick Bug, Feature request or Task.');
  return value as IssueKind;
}

async function nextNumber(db: Db): Promise<number> {
  const result = await db.execute(sql`
    UPDATE helpwell.issue_counter SET next = next + 1 WHERE id = 'issues' RETURNING next - 1 AS number
  `);
  const number = rowsOf<{ number: number | string }>(result)[0]?.number;
  if (number === undefined) {
    // The counter row is made by the migration; one lost to a hand edit comes back.
    const max = rowsOf<{ n: number | string | null }>(
      await db.execute(sql`SELECT max(number) AS n FROM helpwell.issues`),
    )[0]?.n;
    const next = Number(max ?? 0) + 1;
    await db.execute(
      sql`INSERT INTO helpwell.issue_counter (id, next) VALUES ('issues', ${next + 1}) ON CONFLICT (id) DO UPDATE SET next = ${next + 1}`,
    );
    return next;
  }
  return Number(number);
}

async function personExists(db: Db, id: string): Promise<boolean> {
  return (
    rowsOf(await db.execute(sql`SELECT 1 FROM helpwell.issue_people WHERE id = ${id}`)).length > 0
  );
}

/**
 * Where a sub-issue can go: under an issue that is not itself a sub-issue
 * (one level deep), and never under itself.
 */
async function checkParent(db: Db, parentId: string, childId: string | null): Promise<void> {
  const parent = rowsOf<{ id: string; parent_id: string | null; merged_into: string | null }>(
    await db.execute(
      sql`SELECT id, parent_id, merged_into FROM helpwell.issues WHERE id = ${parentId}`,
    ),
  )[0];
  if (!parent || parent.merged_into) throw gone('The parent issue');
  if (parent.id === childId) throw bad('An issue cannot sit under itself.');
  if (parent.parent_id) throw bad('Sub-issues go one level deep: pick an issue that is not one.');
  if (childId) {
    const children = rowsOf(
      await db.execute(sql`SELECT 1 FROM helpwell.issues WHERE parent_id = ${childId} LIMIT 1`),
    );
    if (children.length) throw bad('This issue has sub-issues of its own, so it cannot be one.');
  }
}

/** New issue: returns its id. */
export async function createIssue(db: Db, input: CreateIssueInput): Promise<string> {
  const title = cleanTitle(input.title);
  const kind = cleanKind(input.kind);
  const statuses = await listIssueStatuses(db);
  const status = input.statusId
    ? statuses.find((s) => s.id === input.statusId)
    : firstOpen(statuses);
  if (!status) throw bad('That status is gone.');
  if (input.assigneeId && !(await personExists(db, input.assigneeId))) throw gone('That person');
  if (input.parentId) await checkParent(db, input.parentId, null);
  const dueOn = cleanDay(input.dueOn);
  const estimate = cleanEstimate(input.estimate);
  const description = cleanDescription(input.description);
  let contactId: string | null = null;
  if (input.conversationId) {
    const conversation = rowsOf<{ contact_id: string | null }>(
      await db.execute(
        sql`SELECT contact_id FROM helpwell.conversations WHERE id = ${input.conversationId}`,
      ),
    )[0];
    if (!conversation) throw gone('That conversation');
    contactId = conversation.contact_id;
  }
  const origin: IssueOrigin = input.origin ?? (input.conversationId ? 'reported' : 'manual');
  const id = newId(idPrefix.issue);
  await db.transaction(async (tx) => {
    const number = await nextNumber(tx as unknown as Db);
    await tx.execute(sql`
      INSERT INTO helpwell.issues (id, number, kind, origin, title, description, status_id, assignee_id,
        parent_id, due_on, estimate, github, people, closed_at)
      VALUES (${id}, ${number}, ${kind}, ${origin}, ${title}, ${description}, ${status.id},
        ${input.assigneeId ?? null}, ${input.parentId ?? null}, ${dueOn}, ${estimate},
        ${input.github ? JSON.stringify(input.github) : null}::jsonb, 0,
        ${status.closed ? sql`now()` : null})
    `);
    if (input.conversationId) {
      await tx.execute(sql`
        INSERT INTO helpwell.issue_links (issue_id, kind, ref_id, contact_id)
        VALUES (${id}, 'conversation', ${input.conversationId}, ${contactId})
        ON CONFLICT DO NOTHING
      `);
      await recount(tx as unknown as Db, id);
    }
  });
  await remember(db, id, 'created', { origin }, input.by);
  if (input.roadmapId) await addIssueToRoadmap(db, id, input.roadmapId, { by: input.by });
  return id;
}

export interface UpdateIssueInput {
  title?: string;
  kind?: IssueKind;
  description?: string | null;
  statusId?: string;
  assigneeId?: string | null;
  /** Put it under another issue, or (null) take it back out. */
  parentId?: string | null;
  dueOn?: string | null;
  estimate?: string | null;
}

/** What an update changed, for GitHub and the roadmap to follow. */
export interface IssueChange {
  status: IssueStatus | null;
  assignee: boolean;
  title: boolean;
}

/** Change an issue. Returns what changed, or null when there is no such issue. */
export async function updateIssue(
  db: Db,
  id: string,
  input: UpdateIssueInput,
  actor: IssueActor = {},
): Promise<IssueChange | null> {
  const current = rowsOf<{
    id: string;
    status_id: string;
    assignee_id: string | null;
    title: string;
    kind: IssueKind;
    description: string | null;
    due_on: string | Date | null;
    estimate: string | null;
    parent_id: string | null;
    roadmap_item_id: string | null;
  }>(
    await db.execute(
      sql`SELECT id, status_id, assignee_id, title, kind, description, due_on, estimate, parent_id, roadmap_item_id
        FROM helpwell.issues WHERE id = ${id} AND merged_into IS NULL`,
    ),
  )[0];
  if (!current) return null;
  const sets = [sql`updated_at = now()`];
  const notes: [string, Record<string, unknown>][] = [];
  const change: IssueChange = { status: null, assignee: false, title: false };
  if (input.title !== undefined) {
    const title = cleanTitle(input.title);
    if (title !== current.title) {
      change.title = true;
      notes.push(['title', { from: current.title, to: title }]);
    }
    sets.push(sql`title = ${title}`);
  }
  if (input.kind !== undefined) {
    const kind = cleanKind(input.kind);
    if (kind !== current.kind)
      notes.push(['kind', { from: ISSUE_KIND_LABELS[current.kind], to: ISSUE_KIND_LABELS[kind] }]);
    sets.push(sql`kind = ${kind}`);
  }
  if (input.description !== undefined) {
    const description = cleanDescription(input.description);
    if ((description ?? '') !== (current.description ?? '')) notes.push(['description', {}]);
    sets.push(sql`description = ${description}`);
  }
  if (input.dueOn !== undefined) {
    const due = cleanDay(input.dueOn);
    if (due !== day(current.due_on)) notes.push(['due', { from: day(current.due_on), to: due }]);
    sets.push(sql`due_on = ${due}`);
  }
  if (input.estimate !== undefined) {
    const estimate = cleanEstimate(input.estimate);
    if (estimate !== current.estimate)
      notes.push(['estimate', { from: current.estimate, to: estimate }]);
    sets.push(sql`estimate = ${estimate}`);
  }
  if (input.assigneeId !== undefined && input.assigneeId !== current.assignee_id) {
    if (input.assigneeId && !(await personExists(db, input.assigneeId))) throw gone('That person');
    sets.push(sql`assignee_id = ${input.assigneeId}`);
    change.assignee = true;
    const name = input.assigneeId
      ? rowsOf<{ name: string }>(
          await db.execute(
            sql`SELECT name FROM helpwell.issue_people WHERE id = ${input.assigneeId}`,
          ),
        )[0]?.name
      : null;
    notes.push(['assignee', { to: name ?? null }]);
  }
  if (input.parentId !== undefined && (input.parentId || null) !== current.parent_id) {
    if (input.parentId) await checkParent(db, input.parentId, id);
    sets.push(sql`parent_id = ${input.parentId || null}`);
    const keyOf = async (issueId: string | null) => {
      if (!issueId) return null;
      const n = rowsOf<{ number: number }>(
        await db.execute(sql`SELECT number FROM helpwell.issues WHERE id = ${issueId}`),
      )[0]?.number;
      return n === undefined ? null : Number(n);
    };
    notes.push([
      'parent',
      { from: await keyOf(current.parent_id), to: await keyOf(input.parentId || null) },
    ]);
  }
  if (input.statusId !== undefined && input.statusId !== current.status_id) {
    const statuses = await listIssueStatuses(db);
    // Ignore asks for Ignored by name: added to the board the first time it is needed.
    let status = statuses.find((s) => s.id === input.statusId);
    if (!status && input.statusId === IGNORED_ISSUE_STATUS) status = await ignoredStatus(db);
    if (!status) throw bad('That status is gone.');
    if (status.id !== current.status_id) {
      sets.push(sql`status_id = ${status.id}`);
      sets.push(
        status.closed ? sql`closed_at = COALESCE(closed_at, now())` : sql`closed_at = NULL`,
      );
      // Just closed, it goes to the top of the team's own order: a completed card lands
      // first. Sub-issues keep their place under their parent.
      const was = statuses.find((s) => s.id === current.status_id);
      if (status.closed && !was?.closed && !current.parent_id)
        sets.push(
          sql`sort_position = (SELECT COALESCE(MIN(o.sort_position), 0) - 1 FROM helpwell.issues o WHERE o.parent_id IS NULL)`,
        );
      change.status = status;
      notes.push([
        'status',
        { from: statuses.find((s) => s.id === current.status_id)?.name ?? null, to: status.name },
      ]);
    }
  }
  await db.execute(sql`UPDATE helpwell.issues SET ${sql.join(sets, sql`, `)} WHERE id = ${id}`);
  for (const [action, detail] of notes) await remember(db, id, action, detail, actor.by);
  // The card on the roadmap follows the status.
  if (change.status?.roadmapStage && current.roadmap_item_id) {
    await db.execute(sql`
      UPDATE helpwell.roadmap_items SET status = ${change.status.roadmapStage}, updated_at = now()
      WHERE id = ${current.roadmap_item_id}
    `);
  }
  return change;
}

/**
 * Copy for coding agent: an open issue that sits before the Working column moves into it, so the
 * board shows someone is on it. One already there, past it, or closed stays where it is. Returns
 * what changed, or null when nothing moved.
 */
export async function startIssue(
  db: Db,
  id: string,
  actor: IssueActor = {},
): Promise<IssueChange | null> {
  const statuses = await listIssueStatuses(db);
  const working = startedStatus(statuses);
  if (!working) return null;
  const row = rowsOf<{ status_id: string }>(
    await db.execute(
      sql`SELECT status_id FROM helpwell.issues WHERE id = ${id} AND merged_into IS NULL`,
    ),
  )[0];
  if (!row) return null;
  const now = statuses.find((s) => s.id === row.status_id);
  if (!now || now.closed || now.position >= working.position) return null;
  return updateIssue(db, id, { statusId: working.id }, actor);
}

/** Dragging in the list: one level, in its new order, and the issue that moved. */
export interface OrderIssuesInput {
  /** The top-level issues, or `parentId`'s sub-issues, in their new order. */
  ids: string[];
  parentId?: string | null;
  /** The issue that was dragged: put under `parentId` (or out to the top) first. */
  moved?: string | null;
  /** On the board, the column the dragged card was dropped in. */
  statusId?: string | null;
}

/**
 * Dragging an issue in the list. The one that moved goes under `parentId`, or
 * out to the top level, by the same rules as anywhere else (sub-issues are one
 * level deep); then each issue of that level takes its place in `ids`. Issues
 * that are not on that level are left alone.
 */
export async function orderIssues(db: Db, input: OrderIssuesInput): Promise<void> {
  const parentId = input.parentId || null;
  const ids = [...new Set((input.ids ?? []).filter((id) => typeof id === 'string' && id))].slice(
    0,
    300,
  );
  if (!ids.length) throw bad('Say the order the issues go in.');
  if (input.moved) {
    const row = rowsOf<{ parent_id: string | null }>(
      await db.execute(
        sql`SELECT parent_id FROM helpwell.issues WHERE id = ${input.moved} AND merged_into IS NULL`,
      ),
    )[0];
    if (!row) throw gone('That issue');
    if ((row.parent_id ?? null) !== parentId) await updateIssue(db, input.moved, { parentId });
    if (input.statusId) await updateIssue(db, input.moved, { statusId: input.statusId });
  }
  await db.execute(sql`
    UPDATE helpwell.issues AS i SET sort_position = v.pos
    FROM (VALUES ${sql.join(
      ids.map((id, n) => sql`(${id}::text, ${n}::integer)`),
      sql`,`,
    )}) AS v(id, pos)
    WHERE i.id = v.id AND i.parent_id IS NOT DISTINCT FROM ${parentId}::text
  `);
}

/**
 * Combine: one new issue for the chosen ones, which stay whole under it as
 * sub-issues. A chosen issue that had sub-issues brings them along, all at one
 * level. Returns the new issue's id.
 */
export async function combineIssues(
  db: Db,
  ids: string[],
  input: CreateIssueInput,
): Promise<string> {
  const unique = [...new Set(ids.filter((id) => typeof id === 'string' && id))].slice(0, 100);
  if (!unique.length) throw bad('Pick the issues to combine.');
  const chosen = rowsOf<{ id: string; kind: IssueKind; first_seen: string | Date }>(
    await db.execute(sql`
      SELECT id, kind, first_seen FROM helpwell.issues
      WHERE merged_into IS NULL AND id IN (${sql.join(
        unique.map((id) => sql`${id}`),
        sql`,`,
      )})
    `),
  );
  if (!chosen.length) throw gone('Those issues');
  const kinds = [...new Set(chosen.map((c) => c.kind))];
  const numbers = rowsOf<{ number: number }>(
    await db.execute(sql`
      SELECT number FROM helpwell.issues WHERE id IN (${sql.join(
        chosen.map((c) => sql`${c.id}`),
        sql`,`,
      )}) ORDER BY number
    `),
  ).map((r) => Number(r.number));
  const made = await createIssue(db, {
    ...input,
    kind: input.kind ?? (kinds.length === 1 ? kinds[0] : 'bug'),
    parentId: null,
  });
  const list = sql.join(
    chosen.map((c) => sql`${c.id}`),
    sql`,`,
  );
  await db.execute(sql`
    UPDATE helpwell.issues SET parent_id = ${made}, updated_at = now()
    WHERE id IN (${list}) OR parent_id IN (${list})
  `);
  await db.execute(sql`
    UPDATE helpwell.issues SET
      first_seen = COALESCE((SELECT min(first_seen) FROM helpwell.issues WHERE parent_id = ${made}), first_seen),
      last_seen = COALESCE((SELECT max(last_seen) FROM helpwell.issues WHERE parent_id = ${made}), last_seen)
    WHERE id = ${made}
  `);
  await remember(db, made, 'combined', { numbers }, input.by);
  return made;
}

/**
 * Several issues that are one problem become one: their conversations,
 * fingerprints, occurrences and people move to `intoId`, and they answer as
 * it from then on.
 */
export async function mergeIssues(
  db: Db,
  intoId: string,
  ids: string[],
  actor: IssueActor = {},
): Promise<boolean> {
  const into = rowsOf<{ id: string; parent_id: string | null }>(
    await db.execute(
      sql`SELECT id, parent_id FROM helpwell.issues WHERE id = ${intoId} AND merged_into IS NULL`,
    ),
  )[0];
  if (!into) return false;
  const others = [...new Set(ids)].filter((id) => id !== intoId);
  if (!others.length) throw bad('Choose another issue to merge.');
  await db.transaction(async (tx) => {
    for (const id of others) {
      const from = rowsOf<{
        id: string;
        occurrences: number;
        first_seen: string | Date;
        last_seen: string | Date;
        github: IssueGithub | string | null;
        roadmap_item_id: string | null;
      }>(
        await tx.execute(
          sql`SELECT * FROM helpwell.issues WHERE id = ${id} AND merged_into IS NULL`,
        ),
      )[0];
      if (!from) continue;
      await tx.execute(sql`
        INSERT INTO helpwell.issue_links (issue_id, kind, ref_id, contact_id, at)
        SELECT ${intoId}, kind, ref_id, contact_id, at FROM helpwell.issue_links WHERE issue_id = ${id}
        ON CONFLICT DO NOTHING
      `);
      await tx.execute(
        sql`INSERT INTO helpwell.issue_reach (issue_id, person) SELECT ${intoId}, person FROM helpwell.issue_reach WHERE issue_id = ${id} ON CONFLICT DO NOTHING`,
      );
      await tx.execute(
        sql`UPDATE helpwell.issue_fingerprints SET issue_id = ${intoId} WHERE issue_id = ${id}`,
      );
      await tx.execute(
        sql`UPDATE helpwell.issue_events SET issue_id = ${intoId} WHERE issue_id = ${id}`,
      );
      await tx.execute(
        sql`UPDATE helpwell.issues SET parent_id = ${into.parent_id ?? intoId} WHERE parent_id = ${id}`,
      );
      await tx.execute(
        sql`UPDATE helpwell.issues SET merged_into = ${intoId}, parent_id = NULL, updated_at = now() WHERE id = ${id}`,
      );
      const github = json<IssueGithub>(from.github);
      await tx.execute(sql`
        UPDATE helpwell.issues SET
          occurrences = occurrences + ${Number(from.occurrences)},
          first_seen = LEAST(first_seen, ${date(from.first_seen).toISOString()}),
          last_seen = GREATEST(last_seen, ${date(from.last_seen).toISOString()}),
          github = COALESCE(github, ${github ? JSON.stringify(github) : null}::jsonb),
          roadmap_item_id = COALESCE(roadmap_item_id, ${from.roadmap_item_id}),
          updated_at = now()
        WHERE id = ${intoId}
      `);
    }
    await recount(tx as unknown as Db, intoId);
  });
  const merged = rowsOf<{ number: number }>(
    await db.execute(sql`
      SELECT number FROM helpwell.issues WHERE merged_into = ${intoId} AND id IN (${sql.join(
        others.map((id) => sql`${id}`),
        sql`,`,
      )}) ORDER BY number
    `),
  ).map((r) => Number(r.number));
  if (merged.length) await remember(db, intoId, 'merged', { numbers: merged }, actor.by);
  return true;
}

/**
 * Deletes issues for good, with their comments, history, links and fingerprints (so a caught
 * error that happens again opens a new issue; Ignore is the way to keep it out) and the
 * duplicates merged into them. Sub-issues stay as their own issues unless `withSubIssues`.
 * A roadmap card and a GitHub issue stay where they are, no longer linked. Numbers come from a
 * counter, so a deleted issue's number is never given to another: an old #HW-12 just stops
 * being a link. Returns the ids deleted (asked-for issues and what went with them).
 */
export async function deleteIssues(
  db: Db,
  ids: string[],
  options: { withSubIssues?: boolean } = {},
): Promise<string[]> {
  const wanted = [...new Set(ids.map(String).filter(Boolean))].slice(0, 200);
  if (!wanted.length) throw bad('Choose an issue to delete.');
  const list = (values: string[]) =>
    sql.join(
      values.map((v) => sql`${v}`),
      sql`,`,
    );
  return db.transaction(async (tx) => {
    // A merged issue's id opens the one it went into: that is the one the person saw.
    const top = rowsOf<{ id: string }>(
      await tx.execute(sql`
        SELECT DISTINCT coalesce(merged_into, id) AS id FROM helpwell.issues WHERE id IN (${list(wanted)})
      `),
    ).map((r) => r.id);
    if (!top.length) return [];
    const subs = options.withSubIssues
      ? rowsOf<{ id: string }>(
          await tx.execute(
            sql`SELECT id FROM helpwell.issues WHERE parent_id IN (${list(top)}) AND merged_into IS NULL`,
          ),
        ).map((r) => r.id)
      : [];
    const main = [...new Set([...top, ...subs])];
    const duplicates = rowsOf<{ id: string }>(
      await tx.execute(sql`SELECT id FROM helpwell.issues WHERE merged_into IN (${list(main)})`),
    ).map((r) => r.id);
    const all = [...new Set([...main, ...duplicates])];
    await tx.execute(
      sql`UPDATE helpwell.issues SET parent_id = NULL, updated_at = now() WHERE parent_id IN (${list(all)}) AND NOT (id IN (${list(all)}))`,
    );
    await tx.execute(sql`DELETE FROM helpwell.issues WHERE id IN (${list(all)})`);
    return all;
  });
}

/** People: everyone it reached, once each, from the widget and from conversations. */
async function recount(db: Db, issueId: string): Promise<void> {
  await db.execute(sql`
    UPDATE helpwell.issues SET people = (
      SELECT count(*) FROM (
        SELECT person FROM helpwell.issue_reach WHERE issue_id = ${issueId}
        UNION
        SELECT coalesce(contact_id, ref_id) FROM helpwell.issue_links WHERE issue_id = ${issueId}
      ) reached
    ) WHERE id = ${issueId}
  `);
}

/* ---------------------------------------------------------- captured errors */

export interface RecordErrorsOptions {
  /** Who saw it: the contact, or a stable anonymous key for a visitor not yet known. */
  person: string;
  contactId: string | null;
  /** Reopen a closed issue that comes back. */
  reopenOnReturn: boolean;
  now?: Date;
  /** The page the widget ran on (its origin), to tell the site's own scripts from others'. */
  page?: string | null;
}

/** Each issue keeps this many of its newest occurrences. */
const EVENTS_KEPT = 50;

/**
 * The widget's report: each error joins the issue with its fingerprint, or
 * starts one. Returns the issues touched, and which of them are new (for
 * sending to GitHub automatically).
 */
export async function recordCapturedErrors(
  db: Db,
  errors: CapturedError[],
  options: RecordErrorsOptions,
): Promise<{
  issueIds: string[];
  created: string[];
  reopened: string[];
  /** Issues that are Bugs now and were not before: new ones that start as bugs, and promoted Warnings. */
  bugs: string[];
}> {
  const now = options.now ?? new Date();
  const touched = new Set<string>();
  const created: string[] = [];
  const reopened: string[] = [];
  const statuses = await listIssueStatuses(db);
  const open = firstOpen(statuses);
  for (const error of errors.slice(0, 10)) {
    const fingerprint = errorFingerprint(error);
    const detail = {
      kind: error.kind,
      stack: error.stack,
      source: error.source,
      line: error.line,
      column: error.column,
      browser: error.browser,
      // own or other: whether the script that threw is on the page's own site.
      party: (() => {
        const other = onOtherSite(error.source, options.page ?? null);
        return other === null ? null : other ? 'other' : 'own';
      })(),
    };
    let issueId = rowsOf<{ issue_id: string }>(
      await db.execute(
        sql`SELECT issue_id FROM helpwell.issue_fingerprints WHERE fingerprint = ${fingerprint}`,
      ),
    )[0]?.issue_id;
    if (issueId) {
      // An issue merged away answers as the one it went into.
      const row = rowsOf<{ id: string; merged_into: string | null }>(
        await db.execute(sql`SELECT id, merged_into FROM helpwell.issues WHERE id = ${issueId}`),
      )[0];
      issueId = row?.merged_into ?? row?.id;
    }
    if (!issueId) {
      issueId = newId(idPrefix.issue);
      const id = issueId;
      await db.transaction(async (tx) => {
        const number = await nextNumber(tx as unknown as Db);
        await tx.execute(sql`
          INSERT INTO helpwell.issues (id, number, kind, origin, title, message, detail, path, status_id,
            occurrences, first_seen, last_seen, tier)
          VALUES (${id}, ${number}, 'bug', 'captured', ${errorTitle(error)}, ${error.message},
            ${JSON.stringify(detail)}::jsonb, ${error.path}, ${open.id}, 0, ${now.toISOString()}, ${now.toISOString()},
            ${classifyCaptured({ people: 1, conversations: 0, otherSite: detail.party === 'other' }).tier})
        `);
        await tx.execute(sql`
          INSERT INTO helpwell.issue_fingerprints (fingerprint, issue_id) VALUES (${fingerprint}, ${id})
          ON CONFLICT (fingerprint) DO UPDATE SET issue_id = EXCLUDED.issue_id
        `);
      });
      await remember(db, issueId, 'created', { origin: 'captured' }, 'helpwell');
      created.push(issueId);
    } else {
      const row = rowsOf<{ status_id: string }>(
        await db.execute(sql`SELECT status_id FROM helpwell.issues WHERE id = ${issueId}`),
      )[0];
      const status = statuses.find((s) => s.id === row?.status_id);
      const ignored = status?.closed && !status.roadmapStage;
      if (status?.closed && !ignored && options.reopenOnReturn && !reopened.includes(issueId)) {
        await db.execute(sql`
          UPDATE helpwell.issues SET status_id = ${open.id}, closed_at = NULL, regressed_at = ${now.toISOString()}
          WHERE id = ${issueId}
        `);
        reopened.push(issueId);
        await remember(db, issueId, 'returned', { to: open.name }, 'helpwell');
      }
    }
    await db.execute(sql`
      INSERT INTO helpwell.issue_events (id, issue_id, person, contact_id, path, message, detail, at)
      VALUES (${newId(idPrefix.issueEvent)}, ${issueId}, ${options.person}, ${options.contactId},
        ${error.path}, ${error.message}, ${JSON.stringify(detail)}::jsonb, ${now.toISOString()})
    `);
    await db.execute(sql`
      INSERT INTO helpwell.issue_reach (issue_id, person) VALUES (${issueId}, ${options.person})
      ON CONFLICT DO NOTHING
    `);
    await db.execute(sql`
      UPDATE helpwell.issues SET occurrences = occurrences + 1,
        last_seen = GREATEST(last_seen, ${now.toISOString()}), path = COALESCE(path, ${error.path})
      WHERE id = ${issueId}
    `);
    await db.execute(sql`
      DELETE FROM helpwell.issue_events WHERE issue_id = ${issueId} AND id NOT IN (
        SELECT id FROM helpwell.issue_events WHERE issue_id = ${issueId} ORDER BY at DESC LIMIT ${EVENTS_KEPT}
      )
    `);
    await recount(db, issueId);
    touched.add(issueId);
  }
  // Sorted again from the new counts: a second person makes a Warning a Bug.
  const bugs: string[] = [];
  for (const id of touched) {
    const promoted = await retier(db, id);
    if (promoted) bugs.push(id);
  }
  if (created.length) {
    const fresh = rowsOf<{ id: string }>(
      await db.execute(sql`
        SELECT id FROM helpwell.issues WHERE tier = 'bug' AND id IN (${sql.join(
          created.map((id) => sql`${id}`),
          sql`,`,
        )})
      `),
    ).map((r) => r.id);
    for (const id of fresh) if (!bugs.includes(id)) bugs.push(id);
  }
  return { issueIds: [...touched], created, reopened, bugs };
}

/* ------------------------------------------------------------ conversations */

/** Add a conversation to an issue (it looks the same). */
export async function addConversationToIssue(
  db: Db,
  issueId: string,
  conversationId: string,
  actor: IssueActor = {},
): Promise<boolean> {
  const conversation = rowsOf<{ contact_id: string | null }>(
    await db.execute(
      sql`SELECT contact_id FROM helpwell.conversations WHERE id = ${conversationId}`,
    ),
  )[0];
  if (!conversation) throw gone('That conversation');
  const issue = rowsOf<{ id: string; merged_into: string | null }>(
    await db.execute(sql`SELECT id, merged_into FROM helpwell.issues WHERE id = ${issueId}`),
  )[0];
  if (!issue) return false;
  const target = issue.merged_into ?? issue.id;
  const added = await db.execute(sql`
    INSERT INTO helpwell.issue_links (issue_id, kind, ref_id, contact_id)
    VALUES (${target}, 'conversation', ${conversationId}, ${conversation.contact_id})
    ON CONFLICT DO NOTHING RETURNING issue_id
  `);
  await db.execute(sql`UPDATE helpwell.issues SET updated_at = now() WHERE id = ${target}`);
  if (rowsOf(added).length) await remember(db, target, 'conversation', {}, actor.by);
  // Someone contacted support about it: a Warning becomes a Bug.
  await retier(db, target);
  await recount(db, target);
  return true;
}

/** Take a conversation off an issue. */
export async function removeConversationFromIssue(
  db: Db,
  issueId: string,
  conversationId: string,
): Promise<void> {
  await db.execute(sql`
    DELETE FROM helpwell.issue_links WHERE issue_id = ${issueId} AND kind = 'conversation' AND ref_id = ${conversationId}
  `);
  await recount(db, issueId);
}

/** The issues a conversation is on, for its page. */
export async function issuesForConversation(
  db: Db,
  conversationId: string,
  options: IssueReadOptions,
): Promise<IssueSummary[]> {
  const statuses = await listIssueStatuses(db);
  const result = await db.execute(sql`
    ${SELECT}
    WHERE i.merged_into IS NULL AND i.id IN (
      SELECT issue_id FROM helpwell.issue_links WHERE kind = 'conversation' AND ref_id = ${conversationId}
    )
    ORDER BY i.created_at DESC
  `);
  return rowsOf<IssueRow>(result).map((row) => toSummary(row, statuses, options.prefix));
}

/**
 * A first draft of an issue from a conversation: the visitor's first message
 * as the title, and what they said, in order, as the description.
 */
export async function issueDraftFromConversation(
  db: Db,
  conversationId: string,
): Promise<{ title: string; description: string; kind: IssueKind } | null> {
  const rows = rowsOf<{ role: string; body: string }>(
    await db.execute(sql`
      SELECT role, body FROM helpwell.messages WHERE conversation_id = ${conversationId}
      ORDER BY created_at ASC LIMIT 30
    `),
  );
  if (!rows.length) {
    const exists = rowsOf(
      await db.execute(sql`SELECT 1 FROM helpwell.conversations WHERE id = ${conversationId}`),
    );
    return exists.length ? { title: '', description: '', kind: 'bug' } : null;
  }
  const said = rows.filter((r) => r.role === 'customer').map((r) => r.body.trim());
  const first = (said[0] ?? '').replace(/\s+/g, ' ');
  const title = first.length > 120 ? `${first.slice(0, 117).replace(/\s+\S*$/, '')}…` : first;
  const asks = /\b(could you|can you|please add|would love|feature|wish|it would be nice)\b/i;
  return {
    title,
    description: said
      .slice(0, 8)
      .map((line) => `> ${line.slice(0, 600).replace(/\n+/g, ' ')}`)
      .join('\n>\n'),
    kind:
      asks.test(said.join(' ')) && !/\b(error|broken|bug|crash|fails?)\b/i.test(first)
        ? 'feature'
        : 'bug',
  };
}

/* ----------------------------------------------------------------- roadmaps */

/**
 * Put an issue on an internal roadmap as a card, at the stage its status
 * names. A public roadmap never links an issue.
 */
export async function addIssueToRoadmap(
  db: Db,
  issueId: string,
  roadmapId: string,
  actor: IssueActor = {},
): Promise<string> {
  const roadmaps = await listRoadmaps(db);
  const roadmap = roadmaps.find((r) => r.id === roadmapId);
  if (!roadmap) throw gone('That roadmap');
  if (roadmap.visibility !== 'internal')
    throw bad('Issues only go on internal roadmaps. Pick one your customers do not see.');
  const issue = rowsOf<{
    id: string;
    title: string;
    description: string | null;
    status_id: string;
    roadmap_item_id: string | null;
  }>(
    await db.execute(
      sql`SELECT id, title, description, status_id, roadmap_item_id FROM helpwell.issues WHERE id = ${issueId}`,
    ),
  )[0];
  if (!issue) throw gone();
  if (issue.roadmap_item_id) return issue.roadmap_item_id;
  const statuses = await listIssueStatuses(db);
  const stage = statuses.find((s) => s.id === issue.status_id)?.roadmapStage ?? 'under_review';
  const itemId = newId(idPrefix.roadmap);
  await db.execute(sql`
    INSERT INTO helpwell.roadmap_items (id, title, body, status, roadmap_id)
    VALUES (${itemId}, ${issue.title.slice(0, 140)}, ${(issue.description ?? '').slice(0, 2000) || null}, ${stage}, ${roadmapId})
  `);
  await db.execute(
    sql`UPDATE helpwell.issues SET roadmap_item_id = ${itemId}, updated_at = now() WHERE id = ${issueId}`,
  );
  await remember(db, issueId, 'roadmap', { roadmap: roadmap.name }, actor.by);
  return itemId;
}

/** For an internal roadmap's cards: the issue each is linked to. */
export async function issuesForRoadmapItems(
  db: Db,
  itemIds: string[],
  options: IssueReadOptions,
): Promise<Record<string, IssueSummary>> {
  if (!itemIds.length) return {};
  const statuses = await listIssueStatuses(db);
  const result = await db.execute(sql`
    ${SELECT}
    WHERE i.merged_into IS NULL AND i.roadmap_item_id IN (${sql.join(
      itemIds.slice(0, 500).map((id) => sql`${id}`),
      sql`,`,
    )})
  `);
  const out: Record<string, IssueSummary> = {};
  for (const row of rowsOf<IssueRow>(result)) {
    if (row.roadmap_item_id) out[row.roadmap_item_id] = toSummary(row, statuses, options.prefix);
  }
  return out;
}

/** Roadmap cards sent to Issues: each card with no issue gets one, linked to it. */
export async function issuesFromRoadmapItems(db: Db, itemIds: string[]): Promise<number> {
  const linked = new Set(
    rowsOf<{ roadmap_item_id: string }>(
      await db.execute(sql`
        SELECT roadmap_item_id FROM helpwell.issues WHERE merged_into IS NULL AND roadmap_item_id IN (${sql.join(
          itemIds.map((id) => sql`${id}`),
          sql`,`,
        )})
      `),
    ).map((r) => r.roadmap_item_id),
  );
  const items = rowsOf<{
    id: string;
    title: string;
    body: string | null;
    status: string;
    visibility: string;
  }>(
    await db.execute(sql`
      SELECT i.id, i.title, i.body, i.status, r.visibility FROM helpwell.roadmap_items i
      JOIN helpwell.roadmaps r ON r.id = i.roadmap_id
      WHERE i.id IN (${sql.join(
        itemIds.map((id) => sql`${id}`),
        sql`,`,
      )})
    `),
  );
  const statuses = await listIssueStatuses(db);
  let done = 0;
  for (const item of items) {
    if (linked.has(item.id) || item.visibility !== 'internal') continue;
    const status =
      statuses.find((s) => s.roadmapStage === item.status && !s.closed) ??
      (item.status === 'shipped' ? fixedStatus(statuses) : firstOpen(statuses));
    const id = await createIssue(db, {
      title: item.title,
      description: item.body ?? '',
      kind: 'task',
      statusId: status.id,
    });
    await db.execute(sql`UPDATE helpwell.issues SET roadmap_item_id = ${item.id} WHERE id = ${id}`);
    done++;
  }
  return done;
}

/* ------------------------------------------------------------------- GitHub */

/** Record an issue's GitHub link. */
export async function setIssueGithub(
  db: Db,
  issueId: string,
  github: IssueGithub | null,
  actor: IssueActor = {},
): Promise<void> {
  const before = rowsOf<{ github: IssueGithub | string | null }>(
    await db.execute(sql`SELECT github FROM helpwell.issues WHERE id = ${issueId}`),
  )[0];
  const was = before ? json<IssueGithub>(before.github) : null;
  if (github && (!was || was.number !== github.number || was.repository !== github.repository))
    await remember(
      db,
      issueId,
      'github',
      { repository: github.repository, number: github.number },
      actor.by,
    );
  await db.execute(sql`
    UPDATE helpwell.issues SET github = ${github ? JSON.stringify(github) : null}::jsonb,
      repository = ${github?.repository ?? null}, updated_at = now()
    WHERE id = ${issueId}
  `);
}

/** The issue a GitHub issue belongs to. */
export async function issueIdByGithub(
  db: Db,
  repository: string,
  number: number,
): Promise<string | null> {
  const row = rowsOf<{ id: string }>(
    await db.execute(sql`
      SELECT id FROM helpwell.issues
      WHERE merged_into IS NULL AND github IS NOT NULL
        AND lower(github->>'repository') = lower(${repository}) AND (github->>'number')::int = ${number}
      LIMIT 1
    `),
  )[0];
  return row?.id ?? null;
}

/** The issue a GitHub project item belongs to. */
export async function issueIdByProjectItem(db: Db, itemId: string): Promise<string | null> {
  const row = rowsOf<{ id: string }>(
    await db.execute(sql`
      SELECT id FROM helpwell.issues WHERE merged_into IS NULL AND github->>'itemId' = ${itemId} LIMIT 1
    `),
  )[0];
  return row?.id ?? null;
}
