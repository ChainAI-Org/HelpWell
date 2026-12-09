/**
 * Issues for the coding agent: what is breaking on the site and what the team
 * means to do, so the agent can pick an issue up, read its error, and move it
 * along when the fix is in.
 *
 * Contacts never leave: occurrences and linked conversations are counted, not
 * named, the same rule as `recent_conversations`. A change follows to GitHub
 * when GITHUB_TOKEN is set in the server's environment and the issue is there.
 */

import { HelpWellError } from '@helpwell/core';
import type { Db } from '@helpwell/core/db';
import {
  addIssueComment,
  createIssue,
  getIssue,
  githubAccessFrom,
  ISSUE_KINDS,
  type IssueSummary,
  listIssuePeople,
  listIssueStatuses,
  listIssues,
  pushIssueChange,
  updateIssue,
} from '@helpwell/core/repos';
import { type IssueSettings, SettingsStore } from '@helpwell/core/settings';
import type { ToolArgs } from './tools.js';

const SORTS = ['people', 'recent', 'newest'] as const;

async function issueSettings(db: Db): Promise<{ issues: IssueSettings; repo: string }> {
  const settings = await new SettingsStore(db).get();
  return { issues: settings.issues, repo: settings.changelog.repo };
}

function summary(issue: IssueSummary) {
  return {
    id: issue.id,
    key: issue.key,
    kind: issue.kind,
    title: issue.title,
    status: issue.status.name,
    statusId: issue.statusId,
    assignee: issue.assignee
      ? { name: issue.assignee.name, githubLogin: issue.assignee.githubLogin }
      : null,
    path: issue.path,
    people: issue.people,
    occurrences: issue.occurrences,
    conversations: issue.conversations,
    subIssues: issue.subIssueCount,
    dueOn: issue.dueOn,
    estimate: issue.estimate,
    github: issue.github?.url ?? null,
    lastSeen: issue.lastSeen.toISOString(),
    ...(issue.tier ? { why: issue.tierReason } : {}),
  };
}

export async function listIssuesTool(db: Db, args: ToolArgs) {
  const { issues: settings } = await issueSettings(db);
  const kind = enumArg(args, 'kind', ISSUE_KINDS);
  const sort = enumArg(args, 'sort', SORTS);
  const limit =
    typeof args?.limit === 'number' ? Math.min(Math.max(Math.trunc(args.limit), 1), 100) : 25;
  const list = await listIssues(db, {
    prefix: settings.keyPrefix,
    status: str(args, 'status') ?? 'open',
    ...(kind ? { kind } : {}),
    ...(sort ? { sort } : {}),
    ...(str(args, 'query') ? { q: str(args, 'query') } : {}),
    ...(str(args, 'page') ? { path: str(args, 'page') } : {}),
    // One-off warnings stay out of sight: only what is clearly a bug, as in the dashboard.
    tier: 'bug',
    limit,
  });
  return list.map(summary);
}

export async function readIssueTool(db: Db, args: ToolArgs) {
  const { issues: settings } = await issueSettings(db);
  const issue = await getIssue(db, required(args, 'id'), { prefix: settings.keyPrefix });
  if (!issue)
    throw new HelpWellError('not_found', 'No such issue. Use list_issues for ids and keys.');
  return {
    ...summary(issue),
    description: issue.description,
    message: issue.message,
    stack: typeof issue.detail.stack === 'string' ? issue.detail.stack : null,
    parent: issue.parent ? { key: issue.parent.key, title: issue.parent.title } : null,
    subIssues: issue.subIssues.map(summary),
    linked: issue.refs.map((ref) => ({ key: ref.key, title: ref.title, status: ref.status.name })),
    recent: issue.occurrences_
      .slice(0, 10)
      .map((o) => ({ at: o.at.toISOString(), path: o.path, browser: o.browser })),
    // What the team wrote, oldest first, and what happened to it, newest first.
    comments: issue.comments.map((c) => ({
      author: c.author,
      body: c.body,
      at: c.createdAt.toISOString(),
    })),
    history: issue.history.slice(0, 30).map((h) => ({
      at: h.at.toISOString(),
      by: h.actor,
      what: h.text,
    })),
  };
}

/** A note on an issue from the coding agent: what it found, what it changed, what is left. */
export async function commentIssueTool(db: Db, args: ToolArgs) {
  const { issues: settings } = await issueSettings(db);
  const issue = await getIssue(db, required(args, 'id'), { prefix: settings.keyPrefix });
  if (!issue)
    throw new HelpWellError('not_found', 'No such issue. Use list_issues for ids and keys.');
  const id = await addIssueComment(db, issue.id, {
    body: required(args, 'body'),
    author: 'Coding agent',
  });
  return { id, issue: issue.key };
}

export async function createIssueTool(db: Db, args: ToolArgs) {
  const { issues: settings } = await issueSettings(db);
  const id = await createIssue(db, {
    title: required(args, 'title'),
    kind: enumArg(args, 'kind', ISSUE_KINDS) ?? 'task',
    description: str(args, 'description') ?? '',
    statusId: await statusArg(db, args),
    assigneeId: await assigneeArg(db, args),
    origin: 'manual',
    by: 'agent',
  });
  const issue = await getIssue(db, id, { prefix: settings.keyPrefix });
  return issue ? summary(issue) : { id };
}

export async function updateIssueTool(db: Db, args: ToolArgs) {
  const { issues: settings, repo } = await issueSettings(db);
  const current = await getIssue(db, required(args, 'id'), { prefix: settings.keyPrefix });
  if (!current)
    throw new HelpWellError('not_found', 'No such issue. Use list_issues for ids and keys.');
  const statusId = await statusArg(db, args);
  const kind = enumArg(args, 'kind', ISSUE_KINDS);
  const change = await updateIssue(
    db,
    current.id,
    {
      ...(str(args, 'title') ? { title: str(args, 'title') } : {}),
      ...(kind ? { kind } : {}),
      ...(typeof args?.description === 'string' ? { description: args.description } : {}),
      ...(statusId ? { statusId } : {}),
      ...(args?.assignee !== undefined ? { assigneeId: await assigneeArg(db, args) } : {}),
    },
    { by: 'agent' },
  );
  if (change) {
    // GitHub is best effort: the change here stands whatever GitHub says.
    await pushIssueChange(db, current.id, change, {
      settings,
      fallbackRepository: repo,
      access: githubAccessFrom(process.env),
    }).catch(() => undefined);
  }
  const issue = await getIssue(db, current.id, { prefix: settings.keyPrefix });
  return issue ? summary(issue) : { id: current.id };
}

/* ---------------------------------------------------------------- helpers */

async function statusArg(db: Db, args: ToolArgs): Promise<string | undefined> {
  const wanted = str(args, 'status');
  if (!wanted) return undefined;
  const statuses = await listIssueStatuses(db);
  const match = statuses.find(
    (s) => s.id === wanted || s.name.toLowerCase() === wanted.toLowerCase(),
  );
  if (!match) {
    throw new HelpWellError(
      'bad_request',
      `No status "${wanted}". Statuses: ${statuses.map((s) => s.name).join(', ')}.`,
    );
  }
  return match.id;
}

/** A person by GitHub username or name; an empty string unassigns. */
async function assigneeArg(db: Db, args: ToolArgs): Promise<string | null | undefined> {
  const wanted = args?.assignee;
  if (wanted === undefined) return undefined;
  if (wanted === null || wanted === '') return null;
  if (typeof wanted !== 'string')
    throw new HelpWellError('bad_request', '"assignee" must be a string.');
  const needle = wanted.replace(/^@/, '').toLowerCase();
  const people = await listIssuePeople(db);
  const match = people.find(
    (p) => p.githubLogin?.toLowerCase() === needle || p.name.toLowerCase() === needle,
  );
  if (!match) {
    throw new HelpWellError(
      'bad_request',
      people.length
        ? `No person "${wanted}". People: ${people.map((p) => p.githubLogin ?? p.name).join(', ')}.`
        : 'Nobody is set up to assign issues to yet. A person adds people in Issues → Settings.',
    );
  }
  return match.id;
}

function str(args: ToolArgs, key: string): string | undefined {
  const value = args?.[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function required(args: ToolArgs, key: string): string {
  const value = str(args, key);
  if (!value)
    throw new HelpWellError('bad_request', `"${key}" is required and must be a non-empty string.`);
  return value;
}

function enumArg<T extends string>(
  args: ToolArgs,
  key: string,
  allowed: readonly T[],
): T | undefined {
  const value = str(args, key);
  if (!value) return undefined;
  const match = allowed.find((option) => option === value);
  if (!match)
    throw new HelpWellError('bad_request', `"${key}" must be one of: ${allowed.join(', ')}.`);
  return match;
}
