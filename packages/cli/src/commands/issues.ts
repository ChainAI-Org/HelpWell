/**
 * `helpwell issues` — the Issues tracker from a terminal, for a person or a
 * coding agent: list and read issues, add one (as a sub-issue or on an
 * internal roadmap), move it along, comment, combine several under a new one,
 * merge duplicates, delete issues, and plan issues on a roadmap.
 *
 * Issues are named by their key (`ACME-12`) or id. Statuses and people are
 * named the way the board shows them: "In progress", a GitHub username or a
 * name. It works on the same database as the running app, so the dashboard
 * shows every change at once, and a status or assignee change follows to
 * GitHub when the issue is there and GITHUB_TOKEN is set.
 */

import { execFileSync } from 'node:child_process';
import { HelpWellError } from '@helpwell/core';
import type { Db } from '@helpwell/core/db';
import {
  addIssueComment,
  addIssueToRoadmap,
  combineIssues,
  createIssue,
  deleteIssues,
  getIssue,
  githubAccessFrom,
  ISSUE_KINDS,
  type IssueKind,
  type IssueSummary,
  listIssuePeople,
  listIssueStatuses,
  listIssues,
  listRoadmaps,
  mergeIssues,
  pushIssueChange,
  updateIssue,
} from '@helpwell/core/repos';
import { SettingsStore } from '@helpwell/core/settings';
import { loadProject, openDb } from '../project.js';
import { detail, heading, ok, say, table } from '../ui.js';

export interface IssuesOptions {
  cwd: string;
  url?: string;
}

/** Fields a new or changed issue takes, as the flags give them. */
export interface IssueFields {
  title?: string;
  kind?: string;
  description?: string;
  status?: string;
  assignee?: string;
  /** An issue key or id to go under; "none" takes it back out. */
  parent?: string;
  /** YYYY-MM-DD; "none" clears it. */
  due?: string;
  /** "3 days", "5 points"; "none" clears it. */
  estimate?: string;
  /** An internal roadmap by name or id. */
  roadmap?: string;
}

type Issue = NonNullable<Awaited<ReturnType<typeof getIssue>>>;

async function withDb<T>(
  options: IssuesOptions,
  fn: (db: Db, prefix: string, repo: string) => Promise<T>,
): Promise<T> {
  const project = loadProject(options.cwd);
  const handle = await openDb(project.paths, { url: options.url });
  try {
    const settings = await new SettingsStore(handle.db).get();
    return await fn(handle.db, settings.issues.keyPrefix, settings.changelog.repo);
  } finally {
    await handle.close();
  }
}

export function issueLine(issue: IssueSummary): [string, string] {
  const who = issue.assignee ? `, ${issue.assignee.githubLogin ?? issue.assignee.name}` : '';
  const subs = issue.subIssueCount ? `, ${issue.subIssueCount} sub-issues` : '';
  return [issue.key, `${issue.title} (${issue.kind}, ${issue.status.name}${who}${subs})`];
}

export async function issuesList(
  options: IssuesOptions & { status?: string; kind?: string; query?: string; limit?: number },
): Promise<IssueSummary[]> {
  return withDb(options, async (db, prefix) => {
    const kind = kindOf(options.kind);
    const list = await listIssues(db, {
      prefix,
      status: options.status ? await statusOf(db, options.status, true) : 'open',
      ...(kind ? { kind } : {}),
      ...(options.query ? { q: options.query } : {}),
      tier: 'bug',
      limit: Math.min(Math.max(Math.trunc(options.limit ?? 25), 1), 100),
    });
    heading('Issues');
    if (!list.length) detail('None.');
    else table(list.map(issueLine));
    say();
    return list;
  });
}

export async function issuesShow(options: IssuesOptions & { id: string }): Promise<Issue> {
  return withDb(options, async (db, prefix) => {
    const issue = await found(db, options.id, prefix);
    heading(`${issue.key} ${issue.title}`);
    table([
      ['Type', issue.kind],
      ['Status', issue.status.name],
      ['Assignee', issue.assignee?.name ?? 'Nobody'],
      ...(issue.parent
        ? ([['Part of', `${issue.parent.key} ${issue.parent.title}`]] as const)
        : []),
      ...(issue.dueOn ? ([['Due', issue.dueOn]] as const) : []),
      ...(issue.estimate ? ([['Estimate', issue.estimate]] as const) : []),
      ...(issue.github ? ([['GitHub', issue.github.url]] as const) : []),
    ] as [string, string][]);
    if (issue.description) {
      say();
      say(issue.description);
    }
    if (issue.subIssues.length) {
      say();
      say('Sub-issues');
      table(issue.subIssues.map(issueLine));
    }
    if (issue.comments.length) {
      say();
      say('Comments');
      for (const c of issue.comments) detail(`${c.author ?? 'Someone'}: ${c.body}`);
    }
    say();
    return issue;
  });
}

export async function issuesCreate(options: IssuesOptions & IssueFields): Promise<Issue> {
  return withDb(options, async (db, prefix) => {
    if (!options.title?.trim()) throw new HelpWellError('bad_request', 'Give it a --title.');
    const id = await createIssue(db, {
      title: options.title,
      kind: kindOf(options.kind) ?? 'task',
      description: options.description ?? '',
      statusId: options.status ? await statusOf(db, options.status) : undefined,
      assigneeId: options.assignee ? await personOf(db, options.assignee) : undefined,
      parentId: options.parent ? await parentOf(db, options.parent, prefix) : undefined,
      ...(options.due ? { dueOn: options.due } : {}),
      ...(options.estimate ? { estimate: options.estimate } : {}),
      ...(options.roadmap ? { roadmapId: await roadmapOf(db, options.roadmap) } : {}),
      origin: 'manual',
      by: author(),
    });
    const issue = await found(db, id, prefix);
    ok(`Added ${issue.key}: ${issue.title}`);
    say();
    return issue;
  });
}

export async function issuesUpdate(
  options: IssuesOptions & IssueFields & { id: string },
): Promise<Issue> {
  return withDb(options, async (db, prefix, repo) => {
    const current = await found(db, options.id, prefix);
    const kind = kindOf(options.kind);
    const change = await updateIssue(
      db,
      current.id,
      {
        ...(options.title ? { title: options.title } : {}),
        ...(kind ? { kind } : {}),
        ...(options.description !== undefined ? { description: options.description } : {}),
        ...(options.status ? { statusId: await statusOf(db, options.status) } : {}),
        ...(options.assignee !== undefined
          ? { assigneeId: options.assignee ? await personOf(db, options.assignee) : null }
          : {}),
        ...(options.parent ? { parentId: await parentOf(db, options.parent, prefix) } : {}),
        ...(options.due ? { dueOn: options.due === 'none' ? null : options.due } : {}),
        ...(options.estimate
          ? { estimate: options.estimate === 'none' ? null : options.estimate }
          : {}),
      },
      { by: author() },
    );
    if (!change) throw new HelpWellError('not_found', `No issue ${options.id}.`);
    const settings = (await new SettingsStore(db).get()).issues;
    // GitHub is best effort: the change here stands whatever GitHub says.
    await pushIssueChange(db, current.id, change, {
      settings,
      fallbackRepository: repo,
      access: githubAccessFrom(process.env),
    }).catch(() => undefined);
    const issue = await found(db, current.id, prefix);
    ok(`Updated ${issue.key}: ${issue.status.name}`);
    say();
    return issue;
  });
}

export async function issuesComment(
  options: IssuesOptions & { id: string; body?: string; author?: string },
): Promise<{ id: string; issue: string }> {
  return withDb(options, async (db, prefix) => {
    if (!options.body?.trim()) throw new HelpWellError('bad_request', 'Write the --body.');
    const issue = await found(db, options.id, prefix);
    const id = await addIssueComment(db, issue.id, {
      body: options.body,
      author: options.author ?? author(),
    });
    ok(`Commented on ${issue.key}.`);
    say();
    return { id, issue: issue.key };
  });
}

export async function issuesCombine(
  options: IssuesOptions & IssueFields & { ids: string[] },
): Promise<Issue> {
  return withDb(options, async (db, prefix) => {
    if (!options.title?.trim())
      throw new HelpWellError('bad_request', 'Give the new issue a --title.');
    if (!options.ids.length)
      throw new HelpWellError('bad_request', 'Name the issues to combine, e.g. ACME-3 ACME-7.');
    const ids: string[] = [];
    for (const id of options.ids) ids.push((await found(db, id, prefix)).id);
    const kind = kindOf(options.kind);
    const made = await combineIssues(db, ids, {
      title: options.title,
      ...(kind ? { kind } : {}),
      description: options.description ?? '',
      statusId: options.status ? await statusOf(db, options.status) : undefined,
      assigneeId: options.assignee ? await personOf(db, options.assignee) : undefined,
      origin: 'manual',
      by: author(),
    });
    const issue = await found(db, made, prefix);
    ok(`Added ${issue.key} with ${issue.subIssues.length} sub-issues.`);
    say();
    return issue;
  });
}

export async function issuesMerge(
  options: IssuesOptions & { id: string; duplicates: string[] },
): Promise<Issue> {
  return withDb(options, async (db, prefix) => {
    const into = await found(db, options.id, prefix);
    if (!options.duplicates.length)
      throw new HelpWellError('bad_request', 'Name the duplicates after the issue to keep.');
    const ids: string[] = [];
    for (const id of options.duplicates) ids.push((await found(db, id, prefix)).id);
    await mergeIssues(db, into.id, ids, { by: author() });
    const issue = await found(db, into.id, prefix);
    ok(`Merged ${ids.length} into ${issue.key}.`);
    say();
    return issue;
  });
}

export async function issuesDelete(
  options: IssuesOptions & { id: string; withSubIssues?: boolean },
): Promise<{ deleted: string[] }> {
  return withDb(options, async (db, prefix) => {
    const issue = await found(db, options.id, prefix);
    const deleted = await deleteIssues(db, [issue.id], { withSubIssues: options.withSubIssues });
    ok(
      `Deleted ${issue.key}${deleted.length > 1 ? ` and ${deleted.length - 1} more that went with it` : ''}.`,
    );
    say();
    return { deleted };
  });
}

export async function issuesRoadmaps(
  options: IssuesOptions,
): Promise<{ id: string; name: string }[]> {
  return withDb(options, async (db) => {
    const internal = await internalRoadmaps(db);
    heading('Internal roadmaps');
    if (!internal.length) detail('None yet. Issues only go on internal roadmaps.');
    else table(internal.map((r) => [r.name, r.id]));
    say();
    return internal;
  });
}

export async function issuesRoadmap(
  options: IssuesOptions & { id: string; roadmap?: string },
): Promise<{ issue: string; roadmapItemId: string }> {
  return withDb(options, async (db, prefix) => {
    const issue = await found(db, options.id, prefix);
    const roadmapId = options.roadmap
      ? await roadmapOf(db, options.roadmap)
      : (await internalRoadmaps(db))[0]?.id;
    if (!roadmapId)
      throw new HelpWellError('bad_request', 'There is no internal roadmap yet. Add one first.');
    const itemId = await addIssueToRoadmap(db, issue.id, roadmapId, { by: author() });
    ok(`${issue.key} is on the roadmap.`);
    say();
    return { issue: issue.key, roadmapItemId: itemId };
  });
}

/* ---------------------------------------------------------------- helpers */

/** Who did it, for the issue's History: the git user, or the CLI. */
function author(): string {
  try {
    const name = execFileSync('git', ['config', 'user.name'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (name) return name.slice(0, 80);
  } catch {
    // No git, or no name set.
  }
  return 'HelpWell CLI';
}

async function found(db: Db, idOrKey: string, prefix: string): Promise<Issue> {
  const issue = await getIssue(db, idOrKey.trim().replace(/^#/, ''), { prefix });
  if (!issue)
    throw new HelpWellError('not_found', `No issue ${idOrKey}. \`helpwell issues\` lists them.`);
  return issue;
}

function kindOf(value: string | undefined): IssueKind | undefined {
  if (!value) return undefined;
  const match = ISSUE_KINDS.find((k) => k === value);
  if (!match)
    throw new HelpWellError('bad_request', `--kind must be one of: ${ISSUE_KINDS.join(', ')}.`);
  return match;
}

/** A status by name or id; with `filter`, also open, closed or all. */
async function statusOf(db: Db, wanted: string, filter = false): Promise<string> {
  if (filter && ['open', 'closed', 'all'].includes(wanted)) return wanted;
  const statuses = await listIssueStatuses(db);
  const match = statuses.find(
    (s) => s.id === wanted || s.name.toLowerCase() === wanted.toLowerCase(),
  );
  if (!match)
    throw new HelpWellError(
      'bad_request',
      `No status "${wanted}". Statuses: ${statuses.map((s) => s.name).join(', ')}.`,
    );
  return match.id;
}

async function personOf(db: Db, wanted: string): Promise<string> {
  const needle = wanted.replace(/^@/, '').toLowerCase();
  const people = await listIssuePeople(db);
  const match = people.find(
    (p) => p.githubLogin?.toLowerCase() === needle || p.name.toLowerCase() === needle,
  );
  if (!match)
    throw new HelpWellError(
      'bad_request',
      people.length
        ? `No person "${wanted}". People: ${people.map((p) => p.githubLogin ?? p.name).join(', ')}.`
        : 'Nobody is set up to assign issues to yet. Add people in Issues → Settings.',
    );
  return match.id;
}

async function parentOf(db: Db, wanted: string, prefix: string): Promise<string | null> {
  if (wanted === 'none') return null;
  return (await found(db, wanted, prefix)).id;
}

async function internalRoadmaps(db: Db): Promise<{ id: string; name: string }[]> {
  return (await listRoadmaps(db))
    .filter((r) => r.visibility === 'internal')
    .map((r) => ({ id: r.id, name: r.name }));
}

async function roadmapOf(db: Db, wanted: string): Promise<string> {
  const internal = await internalRoadmaps(db);
  const match = internal.find(
    (r) => r.id === wanted || r.name.toLowerCase() === wanted.toLowerCase(),
  );
  if (!match)
    throw new HelpWellError(
      'bad_request',
      internal.length
        ? `No internal roadmap "${wanted}". Roadmaps: ${internal.map((r) => r.name).join(', ')}.`
        : 'There is no internal roadmap yet. Add one first.',
    );
  return match.id;
}
