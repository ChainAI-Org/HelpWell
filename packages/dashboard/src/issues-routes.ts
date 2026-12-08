/**
 * The Issues screens and their posts (pages/issues.ts draws them).
 *
 * GET  /issues                 list or board, `?issue=<id>` opens its panel
 * GET  /issues/new             New issue (`?conversation=`, `?parent=`, `?roadmap=`)
 * GET  /issues/settings        capture, IDs, statuses, people, GitHub
 * POST /issues/new             create
 * POST /issues/<id>            action=update | github | roadmap | merge | sub
 * POST /issues/bulk            action=combine | apply | merge, for the ticked rows
 * POST /issues/move            the board: a card dropped on another status
 * POST /issues/attach          a conversation added to an issue by its ID
 * POST /issues/settings/...    statuses, people, the GitHub project
 *
 * Every post redirects, back to where it came from when that is an Issues
 * page, so a refresh never posts twice.
 */

import { isHelpWellError } from '@helpwell/core';
import type { Db } from '@helpwell/core/db';
import {
  addConversationToIssue,
  addIssueToRoadmap,
  combineIssues,
  createIssue,
  findGithubProject,
  type GithubAccess,
  type GithubPerson,
  getConversation,
  getIssue,
  githubAccessFrom,
  ISSUE_KINDS,
  type IssueKind,
  type IssueSummary,
  type IssueSyncOptions,
  issueDraftFromConversation,
  issueRepository,
  listIssuePeople,
  listIssueStatuses,
  listIssues,
  listRepositoryPeople,
  listRoadmaps,
  mergeIssues,
  numberFromKey,
  orderIssues,
  projectFromUrl,
  pushIssueChange,
  removeIssuePerson,
  saveIssuePerson,
  saveIssueStatuses,
  sendIssueToGithub,
  updateIssue,
} from '@helpwell/core/repos';
import type { Settings, SettingsStore } from '@helpwell/core/settings';
import { button } from './components.js';
import { estimateFromForm, formHasEstimate } from './estimate.js';
import { can, type DashboardContext } from './layout.js';
import {
  type IssueFilters,
  issueSettingsPage,
  issuesPage,
  type NewIssueValues,
  newIssuePage,
} from './pages/issues.js';
import { htmlPage, redirect } from './respond.js';

export interface IssuesConfig {
  db: Db;
  env?: Record<string, string | undefined>;
  /** What Issues talks to api.github.com with; tests pass a fake. */
  githubFetch?: typeof fetch;
}

function access(config: IssuesConfig): GithubAccess | null {
  return githubAccessFrom(config.env ?? process.env, config.githubFetch);
}

function syncOptions(
  config: IssuesConfig,
  settings: Settings,
  request: Request,
  basePath: string,
): IssueSyncOptions {
  const origin = new URL(request.url).origin;
  return {
    settings: settings.issues,
    fallbackRepository: settings.changelog.repo,
    access: access(config),
    issueUrl: (key) => `${origin}${basePath}/issues?issue=${encodeURIComponent(key)}`,
  };
}

const prefixOf = (settings: Settings) => ({ prefix: settings.issues.keyPrefix });

/** The cookie that keeps the list on "Your order" once someone picked it or dragged a row. */
export const ISSUE_SORT_COOKIE = 'hw_issue_sort';

function filtersFrom(url: URL, cookie?: string | null): IssueFilters {
  const kept = new RegExp(`(?:^|;\\s*)${ISSUE_SORT_COOKIE}=(manual)`).exec(cookie ?? '')?.[1];
  const sort = url.searchParams.get('sort') ?? kept ?? null;
  return {
    view: url.searchParams.get('view') === 'board' ? 'board' : 'list',
    status: url.searchParams.get('status') || 'open',
    kind: (ISSUE_KINDS as readonly string[]).includes(url.searchParams.get('kind') ?? '')
      ? url.searchParams.get('kind')!
      : '',
    assignee: url.searchParams.get('assignee') ?? '',
    q: (url.searchParams.get('q') ?? '').slice(0, 200),
    sort: sort === 'recent' || sort === 'newest' || sort === 'manual' ? sort : 'people',
  };
}

const NOTICES: Record<string, string> = {
  created: 'Issue created.',
  combined: 'Combined into a new issue with the picked ones under it.',
  merged: 'Merged.',
  sent: 'Sent to GitHub.',
  updated: 'Saved.',
  attached: 'Added to the issue.',
  statuses: 'Statuses saved.',
  columns: 'Board saved.',
  people: 'Saved.',
  project: 'Project connected.',
  disconnected: 'Project disconnected.',
};

/** People who can be assigned issues on GitHub, kept for five minutes per repository. */
const peopleCache = new Map<string, { at: number; people: GithubPerson[] }>();

async function githubPeople(
  config: IssuesConfig,
  repository: string | null,
): Promise<{ people: GithubPerson[] | null; error: string | null }> {
  const github = access(config);
  if (!github || !repository) return { people: null, error: null };
  const cached = peopleCache.get(repository);
  if (cached && Date.now() - cached.at < 5 * 60_000) return { people: cached.people, error: null };
  try {
    const people = await listRepositoryPeople(github, repository);
    peopleCache.set(repository, { at: Date.now(), people });
    return { people, error: null };
  } catch (error) {
    return {
      people: null,
      error: isHelpWellError(error)
        ? error.publicMessage
        : 'GitHub did not answer. Type usernames instead.',
    };
  }
}

export async function issuesScreens(
  config: IssuesConfig,
  context: DashboardContext,
  rest: string[],
  url: URL,
  settings: Settings,
  cookie?: string | null,
): Promise<Response> {
  const db = config.db;
  const base = `${context.basePath}/issues`;
  const notice = NOTICES[url.searchParams.get('notice') ?? ''] ?? null;
  const edit = can(context, 'content');
  const newButton = edit
    ? button('New issue', { href: `${base}/new`, tone: 'primary', glyph: 'plus' })
    : null;

  if (rest[0] === 'settings') {
    const [statuses, people] = await Promise.all([listIssueStatuses(db), listIssuePeople(db)]);
    const repository = issueRepository(settings.issues, settings.changelog.repo);
    const github = await githubPeople(config, repository);
    const env = config.env ?? process.env;
    const origin = url.origin;
    return htmlPage(
      context,
      'issues',
      { title: 'Issues', actions: newButton, tab: '/issues/settings' },
      issueSettingsPage(context, {
        settings,
        statuses,
        people,
        githubPeople: github.people,
        githubError: github.error,
        tokenSet: Boolean(env.GITHUB_TOKEN?.trim()),
        webhookSecretSet: Boolean(env.GITHUB_WEBHOOK_SECRET?.trim()),
        webhookUrl: `${origin}${context.apiPath}/github/webhook`,
        repository,
        noticeText: notice,
        error: url.searchParams.get('error')?.slice(0, 300) ?? null,
      }),
    );
  }

  const [statuses, people, roadmaps] = await Promise.all([
    listIssueStatuses(db),
    listIssuePeople(db),
    listRoadmaps(db),
  ]);

  if (rest[0] === 'new') {
    const conversationId = url.searchParams.get('conversation') ?? '';
    const parentId = url.searchParams.get('parent') ?? '';
    const draft = conversationId ? await issueDraftFromConversation(db, conversationId) : null;
    const conversation = draft ? await getConversation(db, conversationId) : null;
    const parent = parentId ? await getIssue(db, parentId, prefixOf(settings)) : null;
    const values: NewIssueValues = {
      title: draft?.title ?? '',
      kind: draft?.kind ?? (url.searchParams.get('kind') as IssueKind) ?? 'bug',
      description: draft?.description ?? '',
      statusId: statuses.find((s) => !s.closed)?.id ?? '',
      assigneeId: '',
      dueOn: '',
      estimate: '',
      parentId: parent?.id ?? '',
      roadmapId: url.searchParams.get('roadmap') ?? '',
      conversationId: conversation ? conversationId : '',
    };
    if (!(ISSUE_KINDS as readonly string[]).includes(values.kind)) values.kind = 'bug';
    return htmlPage(
      context,
      'issues',
      { title: 'New issue', actions: button('All issues', { href: base, glyph: 'back' }) },
      newIssuePage(context, values, {
        statuses,
        people,
        roadmaps,
        parent: parent ? { id: parent.id, key: parent.key, title: parent.title } : null,
        conversation: conversation
          ? {
              id: conversation.id,
              who: conversation.contact.name ?? conversation.contact.email ?? 'a visitor',
            }
          : null,
      }),
    );
  }

  const filters = filtersFrom(url, cookie);
  const issues = await listIssues(db, {
    ...prefixOf(settings),
    status: filters.status,
    kind: (filters.kind || undefined) as IssueKind | undefined,
    assignee: filters.assignee || undefined,
    q: filters.q || undefined,
    sort: filters.sort,
  });
  // Sub-issues show under their issue in the list, so they can be opened and dragged too.
  const children: Record<string, IssueSummary[]> = {};
  if (filters.view === 'list' && !filters.q) {
    await Promise.all(
      issues
        .filter((issue) => issue.subIssueCount > 0)
        .slice(0, 100)
        .map(async (issue) => {
          children[issue.id] = await listIssues(db, {
            ...prefixOf(settings),
            status: 'all',
            parentId: issue.id,
            sort: 'manual',
          });
        }),
    );
  }
  const selectedId = url.searchParams.get('issue');
  const selected = selectedId ? await getIssue(db, selectedId, prefixOf(settings)) : null;
  return htmlPage(
    context,
    'issues',
    {
      title: 'Issues',
      subtitle:
        'Errors your site throws, bugs and requests from conversations, and the team’s tasks, in one tracker.',
      actions: newButton,
      tab: '/issues',
    },
    issuesPage(context, {
      issues,
      children,
      statuses,
      people,
      filters,
      selected,
      roadmaps,
      githubReady: Boolean(
        access(config) && issueRepository(settings.issues, settings.changelog.repo),
      ),
      noticeText: notice,
      errorText: url.searchParams.get('error')?.slice(0, 300) ?? null,
    }),
  );
}

/** Where a post goes back to: an Issues page of this dashboard, or the list. */
function backTo(context: DashboardContext, value: string, notice?: string): string {
  const base = `${context.basePath}/issues`;
  const safe =
    value.startsWith(base) && !value.startsWith('//') && !/[\r\n]/.test(value) ? value : base;
  if (!notice) return safe;
  const url = new URL(safe, 'http://x');
  url.searchParams.set('notice', notice);
  return `${url.pathname}${url.search}`;
}

function idsFromKeys(text: string, prefix: string): number[] {
  const out: number[] = [];
  for (const part of text.split(/[\s,]+/)) {
    const number = numberFromKey(part, prefix);
    if (number !== null) out.push(number);
  }
  return out;
}

async function idForKey(db: Db, key: string, settings: Settings): Promise<string | null> {
  const issue = await getIssue(db, key.trim().replace(/^#/, ''), prefixOf(settings));
  return issue?.id ?? null;
}

export async function issuesPost(
  config: IssuesConfig,
  store: SettingsStore,
  context: DashboardContext,
  rest: string[],
  request: Request,
  settings: Settings,
): Promise<Response> {
  const db = config.db;
  const base = `${context.basePath}/issues`;
  const form = await request.formData();
  const value = (name: string) => {
    const entry = form.get(name);
    return typeof entry === 'string' ? entry : '';
  };
  const sync = syncOptions(config, settings, request, context.basePath);
  if (!can(context, 'content')) return redirect(base);

  const fail = (to: string, error: unknown) => {
    const message = isHelpWellError(error) ? error.publicMessage : 'That did not save. Try again.';
    const url = new URL(to, 'http://x');
    url.searchParams.set('error', message);
    url.searchParams.delete('notice');
    return redirect(`${url.pathname}${url.search}`);
  };

  /* ------------------------------------------------------------- settings */
  if (rest[0] === 'settings') {
    // The board edits its columns through the same form, and goes back to the board.
    const board = value('back');
    const fromBoard = board === base || board.startsWith(`${base}?`);
    const back = fromBoard ? board : `${base}/settings`;
    if (!can(context, 'configure')) return redirect(back);
    try {
      if (rest[1] === 'statuses') {
        const ids = form.getAll('id').map(String);
        const names = form.getAll('name').map(String);
        const colors = form.getAll('color').map(String);
        const stages = form.getAll('roadmapStage').map(String);
        const github = form.getAll('githubStatus').map(String);
        const closed = new Set(form.getAll('closed').map(String));
        let list = ids.map((id, i) => ({
          id,
          name: names[i] ?? '',
          color: colors[i],
          closed: closed.has(String(i)),
          roadmapStage: stages[i] || null,
          githubStatus: github[i] || null,
        }));
        const remove = value('remove');
        if (remove) list = list.filter((_, i) => String(i) !== remove);
        const move = /^up:(\d+)$/.exec(value('move'));
        if (move) {
          const i = Number(move[1]);
          if (i > 0 && i < list.length) [list[i - 1], list[i]] = [list[i]!, list[i - 1]!];
        }
        const added = value('newName').trim();
        if (added) {
          // A new status goes before the first closed one, as an open status.
          const at = list.findIndex((s) => s.closed);
          const entry = {
            id: '',
            name: added,
            color: 'blue',
            closed: false,
            roadmapStage: null,
            githubStatus: null,
          };
          if (at < 0) list.push(entry);
          else list.splice(at, 0, entry);
        }
        await saveIssueStatuses(db, list);
        if (fromBoard) {
          const url = new URL(back, 'http://x');
          url.searchParams.set('notice', 'columns');
          url.searchParams.delete('error');
          return redirect(`${url.pathname}${url.search}`);
        }
        return redirect(`${back}?notice=statuses#statuses`);
      }
      if (rest[1] === 'people') {
        if (rest[2]) {
          if (value('action') === 'remove') await removeIssuePerson(db, rest[2]);
          else
            await saveIssuePerson(db, {
              id: rest[2],
              name: value('name'),
              githubLogin: value('githubLogin') || null,
            });
        } else {
          await saveIssuePerson(db, {
            name: value('name'),
            githubLogin: value('githubLogin') || null,
          });
        }
        return redirect(`${back}?notice=people#people`);
      }
      if (rest[1] === 'project') {
        if (value('action') === 'disconnect') {
          await store.update({ issues: { project: null } });
          return redirect(`${back}?notice=disconnected#github`);
        }
        const where = projectFromUrl(value('project'));
        if (!where)
          return redirect(
            `${back}?error=${encodeURIComponent('Paste the project’s address, like https://github.com/orgs/acme/projects/3.')}#github`,
          );
        const github = access(config);
        if (!github)
          return redirect(
            `${back}?error=${encodeURIComponent('Set GITHUB_TOKEN where HelpWell runs first.')}#github`,
          );
        const project = await findGithubProject(github, where);
        await store.update({ issues: { project } });
        return redirect(`${back}?notice=project#github`);
      }
    } catch (error) {
      return fail(back, error);
    }
    return redirect(back);
  }

  /* ------------------------------------------------------------------ new */
  if (rest[0] === 'new') {
    const kind = (ISSUE_KINDS as readonly string[]).includes(value('kind'))
      ? (value('kind') as IssueKind)
      : 'bug';
    try {
      const id = await createIssue(db, {
        title: value('title'),
        kind,
        description: value('description'),
        statusId: value('statusId') || null,
        assigneeId: value('assigneeId') || null,
        parentId: value('parentId') || null,
        dueOn: value('dueOn') || null,
        estimate: estimateFromForm(form),
        conversationId: value('conversationId') || null,
        roadmapId: value('roadmapId') || null,
      });
      if (settings.issues.githubMode === 'auto' && sync.access)
        await sendIssueToGithub(db, id, sync).catch(() => null);
      return redirect(`${base}?issue=${encodeURIComponent(id)}&notice=created`);
    } catch (error) {
      const [statuses, people, roadmaps] = await Promise.all([
        listIssueStatuses(db),
        listIssuePeople(db),
        listRoadmaps(db),
      ]);
      const parent = value('parentId')
        ? await getIssue(db, value('parentId'), prefixOf(settings))
        : null;
      const conversation = value('conversationId')
        ? await getConversation(db, value('conversationId'))
        : null;
      return htmlPage(
        context,
        'issues',
        { title: 'New issue' },
        newIssuePage(
          context,
          {
            title: value('title'),
            kind,
            description: value('description'),
            statusId: value('statusId'),
            assigneeId: value('assigneeId'),
            dueOn: value('dueOn'),
            estimate: estimateFromForm(form) ?? '',
            parentId: value('parentId'),
            roadmapId: value('roadmapId'),
            conversationId: value('conversationId'),
          },
          {
            statuses,
            people,
            roadmaps,
            parent: parent ? { id: parent.id, key: parent.key, title: parent.title } : null,
            conversation: conversation
              ? { id: conversation.id, who: conversation.contact.name ?? 'a visitor' }
              : null,
            error: isHelpWellError(error) ? error.publicMessage : 'That did not save. Try again.',
          },
        ),
        400,
      );
    }
  }

  /* ------------------------------------------------------------ the board */
  // Dragging a row in the list: one level in its new order, and the row that moved.
  if (rest[0] === 'order') {
    try {
      await orderIssues(db, {
        ids: form.getAll('ids').map(String),
        parentId: value('parentId') || null,
        moved: value('moved') || null,
      });
    } catch (error) {
      return fail(base, error);
    }
    return redirect(value('parentId') ? base : `${base}?sort=manual`);
  }

  if (rest[0] === 'move') {
    const id = value('id');
    try {
      const change = await updateIssue(db, id, { statusId: value('statusId') });
      if (change) await pushIssueChange(db, id, change, sync);
    } catch (error) {
      return fail(`${base}?view=board`, error);
    }
    return redirect(`${base}?view=board`);
  }

  /* ----------------------------------------------------------- attach */
  if (rest[0] === 'attach') {
    const conversationId = value('conversationId');
    const back = `${context.basePath}/conversations/${encodeURIComponent(conversationId)}`;
    const id = await idForKey(db, value('key'), settings);
    if (!id) return redirect(back);
    try {
      await addConversationToIssue(db, id, conversationId);
    } catch {
      return redirect(back);
    }
    return redirect(`${base}?issue=${encodeURIComponent(id)}&notice=attached`);
  }

  /* --------------------------------------------------------------- bulk */
  if (rest[0] === 'bulk') {
    const ids = [...new Set(form.getAll('ids').map(String).filter(Boolean))].slice(0, 200);
    const back = backTo(context, value('back'));
    if (!ids.length) return redirect(back);
    try {
      const action = value('action');
      if (action === 'combine') {
        const kind = (ISSUE_KINDS as readonly string[]).includes(value('kind'))
          ? (value('kind') as IssueKind)
          : undefined;
        const id = await combineIssues(db, ids, { title: value('title'), kind });
        if (settings.issues.githubMode === 'auto' && sync.access)
          await sendIssueToGithub(db, id, sync).catch(() => null);
        return redirect(`${base}?issue=${encodeURIComponent(id)}&notice=combined`);
      }
      if (action === 'merge') {
        await mergeIssues(db, ids[0]!, ids.slice(1));
        return redirect(backTo(context, `${base}?issue=${encodeURIComponent(ids[0]!)}`, 'merged'));
      }
      const statusId = value('statusId');
      const assignee = value('assigneeId');
      for (const id of ids) {
        const change = await updateIssue(db, id, {
          ...(statusId ? { statusId } : {}),
          ...(assignee ? { assigneeId: assignee === 'none' ? null : assignee } : {}),
        });
        if (change) await pushIssueChange(db, id, change, sync);
      }
      return redirect(backTo(context, value('back'), 'updated'));
    } catch (error) {
      return fail(back, error);
    }
  }

  /* ------------------------------------------------------------ one issue */
  const id = rest[0] ?? '';
  const back = backTo(context, value('back') || `${base}?issue=${encodeURIComponent(id)}`);
  try {
    const action = value('action');
    if (action === 'github') {
      await sendIssueToGithub(db, id, sync);
      return redirect(backTo(context, back, 'sent'));
    }
    if (action === 'roadmap') {
      await addIssueToRoadmap(db, id, value('roadmapId'));
      return redirect(backTo(context, back, 'updated'));
    }
    if (action === 'merge') {
      const issues = await listIssues(db, {
        ...prefixOf(settings),
        status: 'all',
        includeSubIssues: true,
        limit: 500,
      });
      const numbers = new Set(idsFromKeys(value('keys'), settings.issues.keyPrefix));
      const others = issues.filter((i) => numbers.has(i.number) && i.id !== id).map((i) => i.id);
      if (others.length) await mergeIssues(db, id, others);
      return redirect(backTo(context, back, others.length ? 'merged' : undefined));
    }
    if (action === 'sub') {
      const text = value('title').trim();
      const existing = /^#?[A-Z][A-Z0-9]{0,9}-\d+$/i.test(text)
        ? await idForKey(db, text, settings)
        : null;
      if (existing) await updateIssue(db, existing, { parentId: id });
      else await createIssue(db, { title: text, kind: 'task', parentId: id });
      return redirect(backTo(context, back, 'updated'));
    }
    // update: whichever fields the form carried.
    const patch: Parameters<typeof updateIssue>[2] = {};
    if (form.has('title')) patch.title = value('title');
    if (form.has('description')) patch.description = value('description');
    if (form.has('statusId')) patch.statusId = value('statusId');
    if (form.has('assigneeId')) patch.assigneeId = value('assigneeId') || null;
    if (form.has('dueOn')) patch.dueOn = value('dueOn') || null;
    if (formHasEstimate(form)) patch.estimate = estimateFromForm(form);
    if (form.has('parentId')) patch.parentId = value('parentId') || null;
    if (form.has('kind') && (ISSUE_KINDS as readonly string[]).includes(value('kind')))
      patch.kind = value('kind') as IssueKind;
    const change = await updateIssue(db, id, patch);
    if (change) await pushIssueChange(db, id, change, sync);
    return redirect(back);
  } catch (error) {
    return fail(back, error);
  }
}
