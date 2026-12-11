/**
 * Issues and GitHub, both ways.
 *
 * Out: `sendIssueToGithub` makes a GitHub issue for an issue (with its
 * assignee's GitHub username, on the project when one is set), and
 * `pushIssueChange` follows a status or assignee change made in HelpWell.
 * Nothing private goes to GitHub: no visitor names, emails or conversation
 * text, only the issue's own title and description and a captured error's
 * message, stack and page.
 *
 * In: `receiveGithubEvent` reads the repository's webhook. A GitHub issue
 * closed as completed is Fixed here, closed as not planned is Ignored,
 * reopened goes back to the first open status; an assignee follows by GitHub
 * username; a project item moved to a Status option moves the issue to the
 * status that names it.
 */

import type { Db } from '../db/client.js';
import { HelpWellError } from '../errors.js';
import {
  fixedStatus,
  getIssue,
  type IssueChange,
  type IssueDetail,
  type IssueGithub,
  issueIdByGithub,
  issueIdByProjectItem,
  listIssueStatuses,
  personByLogin,
  setIssueGithub,
  updateIssue,
} from '../repos/issues.js';
import type { IssueSettings } from '../settings/schema.js';
import {
  addToGithubProject,
  createGithubIssue,
  type GithubAccess,
  setGithubProjectStatus,
  updateGithubIssue,
} from './github.js';
import {
  firstFrame,
  IGNORED_ISSUE_STATUS,
  ISSUE_KIND_LABELS,
  repositoryName,
  untagged,
} from './model.js';

export interface IssueSyncOptions {
  settings: IssueSettings;
  /** The changelog's repo, used when Issues names none. */
  fallbackRepository?: string;
  access: GithubAccess | null;
  /** Where the issue opens in the dashboard, for the link on GitHub. Unset: no link. */
  issueUrl?: (key: string) => string | null;
}

/** The repository issues go to, or null when none is set. */
export function issueRepository(settings: IssueSettings, fallback?: string): string | null {
  return repositoryName(settings.repository) ?? repositoryName(fallback ?? '');
}

/** What the GitHub issue says. */
export function githubIssueBody(issue: IssueDetail, link: string | null): string {
  const lines: string[] = [];
  if (issue.description) lines.push(untagged(issue.description), '');
  if (issue.origin === 'captured' && issue.message) {
    lines.push('### Error', '', '```', issue.message.slice(0, 1000), '```', '');
    const stack = typeof issue.detail.stack === 'string' ? issue.detail.stack : '';
    if (stack)
      lines.push(
        '<details><summary>Stack</summary>',
        '',
        '```',
        stack.slice(0, 3000),
        '```',
        '',
        '</details>',
        '',
      );
    const where = firstFrame({
      stack: stack || null,
      source: typeof issue.detail.source === 'string' ? issue.detail.source : null,
      line: typeof issue.detail.line === 'number' ? issue.detail.line : null,
    });
    const facts = [
      where ? `Where: \`${where}\`` : null,
      issue.path ? `Page: \`${issue.path}\`` : null,
      `Seen ${issue.occurrences} time${issue.occurrences === 1 ? '' : 's'} by ${issue.people} ${issue.people === 1 ? 'person' : 'people'}`,
    ].filter(Boolean);
    lines.push(facts.join(' · '), '');
  } else if (issue.conversations) {
    lines.push(
      `Reported in ${issue.conversations} conversation${issue.conversations === 1 ? '' : 's'}.`,
      '',
    );
  }
  lines.push(
    `---`,
    `${ISSUE_KIND_LABELS[issue.kind]} ${issue.key}${link ? ` · [Open in HelpWell](${link})` : ''}`,
  );
  return lines.join('\n');
}

/**
 * Make the GitHub issue for an issue that has none, put it on the project and
 * move it to the status there that matches. Returns its link.
 */
export async function sendIssueToGithub(
  db: Db,
  issueId: string,
  options: IssueSyncOptions,
): Promise<IssueGithub> {
  const prefix = options.settings.keyPrefix;
  const issue = await getIssue(db, issueId, { prefix });
  if (!issue)
    throw new HelpWellError('not_found', 'No such issue', { publicMessage: 'That issue is gone.' });
  if (issue.github) return issue.github;
  const repository = issueRepository(options.settings, options.fallbackRepository);
  if (!repository)
    throw new HelpWellError('bad_request', 'No repository', {
      publicMessage: 'Set the GitHub repository in Issues settings first.',
    });
  if (!options.access)
    throw new HelpWellError('bad_request', 'No GitHub token', {
      publicMessage: 'Set GITHUB_TOKEN where HelpWell runs so it can create GitHub issues.',
    });
  const created = await createGithubIssue(options.access, repository, {
    title: issue.title,
    body: githubIssueBody(issue, options.issueUrl?.(issue.key) ?? null),
    assignees: issue.assignee?.githubLogin ? [issue.assignee.githubLogin] : [],
    labels: issue.kind === 'bug' ? ['bug'] : issue.kind === 'feature' ? ['enhancement'] : [],
  }).catch(async (error) => {
    // A label the repository does not have, or an assignee without access, refuses the whole
    // issue: try once more with neither.
    if (!(error instanceof HelpWellError) || !/GitHub 422/.test(error.message)) throw error;
    return createGithubIssue(options.access!, repository, {
      title: issue.title,
      body: githubIssueBody(issue, options.issueUrl?.(issue.key) ?? null),
    });
  });
  const github: IssueGithub = {
    repository,
    number: created.number,
    url: created.url,
    nodeId: created.nodeId,
    itemId: null,
    state: created.state,
  };
  const project = options.settings.project;
  if (project && options.settings.addToProject) {
    try {
      github.itemId = await addToGithubProject(options.access, project.id, created.nodeId);
      const option = project.options.find(
        (o) => o.name.toLowerCase() === (issue.status.githubStatus ?? '').toLowerCase(),
      );
      if (option && project.statusFieldId)
        await setGithubProjectStatus(
          options.access,
          { id: project.id, statusFieldId: project.statusFieldId },
          github.itemId,
          option.id,
        );
    } catch {
      // The issue is made; a project the token cannot reach leaves it off the board.
    }
  }
  await setIssueGithub(db, issue.id, github);
  return github;
}

/** A change made in HelpWell, followed on GitHub. Never throws: GitHub catches up next time. */
export async function pushIssueChange(
  db: Db,
  issueId: string,
  change: IssueChange,
  options: IssueSyncOptions,
): Promise<void> {
  if (!options.access) return;
  const issue = await getIssue(db, issueId, { prefix: options.settings.keyPrefix });
  const github = issue?.github;
  if (!issue || !github) return;
  try {
    const patch: Parameters<typeof updateGithubIssue>[3] = {};
    if (change.status) {
      const closed = change.status.closed;
      if (closed !== (github.state === 'closed')) {
        patch.state = closed ? 'closed' : 'open';
        patch.stateReason = closed
          ? change.status.id === IGNORED_ISSUE_STATUS || !change.status.roadmapStage
            ? 'not_planned'
            : 'completed'
          : 'reopened';
      }
    }
    if (change.assignee)
      patch.assignees = issue.assignee?.githubLogin ? [issue.assignee.githubLogin] : [];
    if (change.title) patch.title = issue.title;
    if (Object.keys(patch).length) {
      const after = await updateGithubIssue(
        options.access,
        github.repository,
        github.number,
        patch,
      );
      if (after.state !== github.state)
        await setIssueGithub(db, issue.id, { ...github, state: after.state });
    }
    const project = options.settings.project;
    if (change.status && project?.statusFieldId && github.itemId) {
      const option = project.options.find(
        (o) => o.name.toLowerCase() === (change.status!.githubStatus ?? '').toLowerCase(),
      );
      if (option)
        await setGithubProjectStatus(
          options.access,
          { id: project.id, statusFieldId: project.statusFieldId },
          github.itemId,
          option.id,
        );
    }
  } catch {
    // GitHub is not the source of truth for HelpWell; a failed push is not a failed change.
  }
}

type Payload = Record<string, unknown>;
const record = (value: unknown): Payload =>
  value && typeof value === 'object' ? (value as Payload) : {};

/**
 * One webhook delivery from the repository (or the organization, for
 * projects). Returns the issue it changed, or null when it was not about one.
 */
export async function receiveGithubEvent(
  db: Db,
  event: string,
  payload: unknown,
  options: { settings: IssueSettings },
): Promise<string | null> {
  const body = record(payload);
  const action = String(body.action ?? '');
  if (event === 'issues') {
    const ghIssue = record(body.issue);
    const repository = String(record(body.repository).full_name ?? '');
    const number = Number(ghIssue.number);
    if (!repository || !Number.isInteger(number)) return null;
    const issueId = await issueIdByGithub(db, repository, number);
    if (!issueId) return null;
    const issue = await getIssue(db, issueId, { prefix: options.settings.keyPrefix });
    if (!issue?.github) return null;
    const statuses = await listIssueStatuses(db);
    if (action === 'closed' || action === 'reopened') {
      const state = action === 'closed' ? 'closed' : 'open';
      await setIssueGithub(db, issueId, { ...issue.github, state });
      if (action === 'closed' && !issue.status.closed) {
        // Not planned is Ignored here (added to the board the first time it is needed).
        const statusId =
          ghIssue.state_reason === 'not_planned' ? IGNORED_ISSUE_STATUS : fixedStatus(statuses).id;
        await updateIssue(db, issueId, { statusId }, { by: 'github' });
      }
      if (action === 'reopened' && issue.status.closed) {
        const open = statuses.find((s) => !s.closed)!;
        await updateIssue(db, issueId, { statusId: open.id }, { by: 'github' });
      }
      return issueId;
    }
    if (action === 'assigned' || action === 'unassigned') {
      const logins = (Array.isArray(ghIssue.assignees) ? ghIssue.assignees : [])
        .map((a) => String(record(a).login ?? ''))
        .filter(Boolean);
      let assigneeId: string | null = null;
      for (const login of logins) {
        const person = await personByLogin(db, login);
        if (person) {
          assigneeId = person.id;
          break;
        }
      }
      // Someone HelpWell does not know is left as GitHub has it; HelpWell keeps its own.
      if (assigneeId || logins.length === 0)
        await updateIssue(db, issueId, { assigneeId }, { by: 'github' });
      return issueId;
    }
    if (action === 'edited' && typeof ghIssue.title === 'string' && ghIssue.title.trim()) {
      await updateIssue(db, issueId, { title: ghIssue.title.slice(0, 200) }, { by: 'github' });
      return issueId;
    }
    return null;
  }
  if (event === 'projects_v2_item' && action === 'edited') {
    const project = options.settings.project;
    const item = record(body.projects_v2_item);
    const changes = record(body.changes);
    const field = record(changes.field_value);
    if (!project || item.project_node_id !== project.id) return null;
    if (field.field_node_id !== project.statusFieldId) return null;
    const issueId = await issueIdByProjectItem(db, String(item.node_id ?? ''));
    if (!issueId) return null;
    const to = record(field.to);
    const optionName =
      typeof to.name === 'string'
        ? to.name
        : project.options.find((o) => o.id === String(to.id ?? ''))?.name;
    if (!optionName) return null;
    const statuses = await listIssueStatuses(db);
    const status = statuses.find(
      (s) => (s.githubStatus ?? '').toLowerCase() === optionName.toLowerCase(),
    );
    if (!status) return null;
    await updateIssue(db, issueId, { statusId: status.id }, { by: 'github' });
    return issueId;
  }
  return null;
}
