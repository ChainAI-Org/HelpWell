/**
 * Issues over HTTP (repos/issues.ts).
 *
 * Public, for the widget: `POST /errors` takes the JavaScript errors the
 * widget saw on the customer's page. Off when `issues.captureErrors` is off,
 * rate limited per visitor, and nothing from a browser extension or a
 * cross-origin script the browser will not describe is kept.
 *
 * Public, for GitHub: `POST /github/webhook` takes the repository's webhook,
 * signed with GITHUB_WEBHOOK_SECRET; anything unsigned is refused.
 *
 * Admin: list, read, create, change, reorder, combine, merge and delete issues, send one to
 * GitHub, and keep the statuses and people. The dashboard renders the same
 * reads itself; these are for scripts, the CLI and agents.
 */

import { rateLimit } from '../../agent/guards.js';
import { HelpWellError } from '../../errors.js';
import { githubAccessFrom, verifyGithubSignature } from '../../issues/github.js';
import {
  browserOf,
  capturedError,
  ISSUE_KINDS,
  ISSUE_TIERS,
  type IssueKind,
  type IssueTier,
  isBot,
  isNoise,
} from '../../issues/model.js';
import {
  type IssueSyncOptions,
  pushIssueChange,
  receiveGithubEvent,
  sendIssueToGithub,
} from '../../issues/sync.js';
import {
  addConversationToIssue,
  addIssueComment,
  addIssueToRoadmap,
  type CreateIssueInput,
  combineIssues,
  createIssue,
  deleteIssues,
  editIssueComment,
  getIssue,
  listIssuePages,
  listIssuePeople,
  listIssueStatuses,
  listIssues,
  mergeIssues,
  orderIssues,
  recordCapturedErrors,
  removeIssueComment,
  removeIssuePerson,
  saveIssuePerson,
  saveIssueStatuses,
  searchIssues,
  setIssueTier,
  startIssue,
  type UpdateIssueInput,
  updateIssue,
} from '../../repos/issues.js';
import type { RequestContext } from '../context.js';
import { requireAdmin } from '../context.js';
import { intParam, json, noContent, oneOf, type Router, readJson } from '../router.js';

const SORTS = ['people', 'recent', 'newest', 'manual'] as const;

function syncOptions(context: RequestContext): IssueSyncOptions {
  return {
    settings: context.settings.issues,
    fallbackRepository: context.settings.changelog.repo,
    access: githubAccessFrom(context.config.env ?? process.env, context.config.githubFetch),
  };
}

function prefixOf(context: RequestContext) {
  return { prefix: context.settings.issues.keyPrefix };
}

function createInput(body: Record<string, unknown>): CreateIssueInput {
  const text = (key: string) => (typeof body[key] === 'string' ? (body[key] as string) : undefined);
  const nullable = (key: string) => (body[key] === null ? null : text(key));
  return {
    title: text('title') ?? '',
    kind:
      body.kind === undefined ? undefined : (oneOf(body.kind, ISSUE_KINDS, 'kind') as IssueKind),
    description: text('description'),
    statusId: nullable('statusId'),
    assigneeId: nullable('assigneeId'),
    parentId: nullable('parentId'),
    dueOn: nullable('dueOn'),
    estimate: nullable('estimate'),
    conversationId: nullable('conversationId'),
    roadmapId: nullable('roadmapId'),
    by: byOf(body),
  };
}

/** Who made a change, for the issue's History: a name, or `agent` for a coding agent. */
function byOf(body: Record<string, unknown>): string | null {
  return typeof body.by === 'string' && body.by.trim() ? body.by.trim().slice(0, 80) : null;
}

/** After an issue is made: in auto mode it goes to GitHub straight away (never failing the make). */
async function autoSend(context: RequestContext, ids: string[]): Promise<void> {
  if (context.settings.issues.githubMode !== 'auto' || !ids.length) return;
  const options = syncOptions(context);
  if (!options.access) return;
  for (const id of ids) await sendIssueToGithub(context.db, id, options).catch(() => null);
}

export function issueRoutes(router: Router<RequestContext>): Router<RequestContext> {
  /* --------------------------------------------------------------- widget */

  router.post('/errors', async ({ context }) => {
    if (!context.settings.issues.captureErrors) return json({ kept: 0 });
    // Crawlers, uptime checks and test robots are not people.
    if (isBot(context.request.headers.get('user-agent'))) return json({ kept: 0 });
    const body = await readJson<{ errors?: unknown }>(context.request);
    const list = Array.isArray(body.errors) ? body.errors.slice(0, 10) : [];
    const browser = browserOf(context.request.headers.get('user-agent'));
    const errors = list
      .map((item) => capturedError(item))
      .filter((e): e is NonNullable<typeof e> => Boolean(e) && !isNoise(e!))
      .map((e) => ({ ...e, browser: e.browser ?? browser }));
    if (!errors.length) return json({ kept: 0 });
    const person = context.visitorKey();
    // A page in a loop throws the same error forever: a visitor reports at most 30 a minute.
    const limited = await rateLimit(context.db, `errors:${person}`, 30, 60_000);
    if (!limited.allowed) return json({ kept: 0 });
    const result = await recordCapturedErrors(context.db, errors, {
      person,
      contactId: context.peekContactId(),
      reopenOnReturn: context.settings.issues.reopenOnReturn,
      page: context.request.headers.get('origin') ?? context.request.headers.get('referer'),
    });
    // Only Bugs go to GitHub on their own: a Warning goes once it becomes one.
    await autoSend(context, result.bugs);
    return json({ kept: errors.length });
  });

  /* --------------------------------------------------------------- GitHub */

  router.post('/github/webhook', async ({ context }) => {
    const env = context.config.env ?? process.env;
    const secret = env.GITHUB_WEBHOOK_SECRET?.trim() ?? '';
    const body = await context.request.text();
    if (body.length > 1_000_000) throw new HelpWellError('bad_request', 'Body is too large');
    if (!verifyGithubSignature(secret, body, context.request.headers.get('x-hub-signature-256'))) {
      throw new HelpWellError('unauthorized', 'Bad GitHub signature', {
        publicMessage: 'That delivery is not signed with this install’s webhook secret.',
      });
    }
    const event = context.request.headers.get('x-github-event') ?? '';
    if (event === 'ping') return json({ ok: true });
    let payload: unknown;
    try {
      payload = JSON.parse(body);
    } catch {
      throw new HelpWellError('bad_request', 'Body must be JSON');
    }
    const issueId = await receiveGithubEvent(context.db, event, payload, {
      settings: context.settings.issues,
    });
    return json({ ok: true, issue: issueId });
  });

  /* ---------------------------------------------------------------- admin */

  router.get('/admin/issues', async ({ query, context }) => {
    requireAdmin(context);
    const kind = query.get('kind');
    return json({
      issues: await listIssues(context.db, {
        ...prefixOf(context),
        status: query.get('status') || undefined,
        kind: kind ? (oneOf(kind, ISSUE_KINDS, 'kind') as IssueKind) : undefined,
        assignee: query.get('assignee') || undefined,
        path: query.get('path') || undefined,
        tier: query.get('tier')
          ? (oneOf(query.get('tier'), ISSUE_TIERS, 'tier') as IssueTier)
          : undefined,
        q: query.get('q') || undefined,
        sort: query.get('sort') ? oneOf(query.get('sort'), SORTS, 'sort') : undefined,
        includeSubIssues: query.get('subIssues') === 'true',
        limit: intParam(query, 'limit', { default: 200, max: 500 }),
      }),
    });
  });

  router.post('/admin/issues', async ({ context }) => {
    requireAdmin(context);
    const body = await readJson<Record<string, unknown>>(context.request);
    const id = await createIssue(context.db, createInput(body));
    await autoSend(context, [id]);
    return json(await getIssue(context.db, id, prefixOf(context)), { status: 201 });
  });

  router.get('/admin/issues/search', async ({ query, context }) => {
    requireAdmin(context);
    return json({
      issues: await searchIssues(context.db, query.get('q') ?? '', {
        ...prefixOf(context),
        exceptId: query.get('except'),
        free: query.get('free') === '1',
      }),
    });
  });

  // Dragging in the list or on the board: { ids, parentId?, moved?, statusId? }, one level in its new order.
  router.post('/admin/issues/order', async ({ context }) => {
    requireAdmin(context);
    const body = await readJson<Record<string, unknown>>(context.request);
    await orderIssues(context.db, {
      ids: Array.isArray(body.ids) ? body.ids.map(String) : [],
      parentId: typeof body.parentId === 'string' ? body.parentId : null,
      moved: typeof body.moved === 'string' ? body.moved : null,
      statusId: typeof body.statusId === 'string' ? body.statusId : null,
    });
    return json({ ok: true });
  });

  router.post('/admin/issues/combine', async ({ context }) => {
    requireAdmin(context);
    const body = await readJson<Record<string, unknown>>(context.request);
    const ids = Array.isArray(body.ids) ? body.ids.map(String) : [];
    const id = await combineIssues(context.db, ids, createInput(body));
    await autoSend(context, [id]);
    return json(await getIssue(context.db, id, prefixOf(context)), { status: 201 });
  });

  router.get('/admin/issue-pages', async ({ context }) => {
    requireAdmin(context);
    return json({ pages: await listIssuePages(context.db) });
  });

  router.get('/admin/issue-statuses', async ({ context }) => {
    requireAdmin(context);
    return json({ statuses: await listIssueStatuses(context.db) });
  });

  router.add('PUT', '/admin/issue-statuses', async ({ context }) => {
    requireAdmin(context);
    const body = await readJson<{ statuses?: unknown }>(context.request);
    if (!Array.isArray(body.statuses))
      throw new HelpWellError('bad_request', 'statuses must be a list');
    return json({ statuses: await saveIssueStatuses(context.db, body.statuses) });
  });

  router.get('/admin/issue-people', async ({ context }) => {
    requireAdmin(context);
    return json({ people: await listIssuePeople(context.db) });
  });

  router.post('/admin/issue-people', async ({ context }) => {
    requireAdmin(context);
    const body = await readJson<{ name?: string; githubLogin?: string | null }>(context.request);
    return json(
      await saveIssuePerson(context.db, { name: body.name ?? '', githubLogin: body.githubLogin }),
      { status: 201 },
    );
  });

  router.patch('/admin/issue-people/:id', async ({ params, context }) => {
    requireAdmin(context);
    const body = await readJson<{ name?: string; githubLogin?: string | null }>(context.request);
    return json(
      await saveIssuePerson(context.db, {
        id: params.id!,
        name: body.name ?? '',
        githubLogin: body.githubLogin,
      }),
    );
  });

  router.delete('/admin/issue-people/:id', async ({ params, context }) => {
    requireAdmin(context);
    if (!(await removeIssuePerson(context.db, params.id!)))
      throw new HelpWellError('not_found', 'No such person');
    return noContent();
  });

  router.get('/admin/issues/:id', async ({ params, context }) => {
    requireAdmin(context);
    const issue = await getIssue(context.db, params.id!, prefixOf(context));
    if (!issue) throw new HelpWellError('not_found', 'No such issue');
    return json(issue);
  });

  router.patch('/admin/issues/:id', async ({ params, context }) => {
    requireAdmin(context);
    const body = await readJson<Record<string, unknown>>(context.request);
    const issue = await getIssue(context.db, params.id!, prefixOf(context));
    if (!issue) throw new HelpWellError('not_found', 'No such issue');
    const patch: UpdateIssueInput = {};
    for (const key of [
      'title',
      'description',
      'statusId',
      'assigneeId',
      'parentId',
      'dueOn',
      'estimate',
    ] as const) {
      if (body[key] !== undefined) (patch as Record<string, unknown>)[key] = body[key];
    }
    if (body.kind !== undefined) patch.kind = oneOf(body.kind, ISSUE_KINDS, 'kind') as IssueKind;
    const change = await updateIssue(context.db, issue.id, patch, { by: byOf(body) });
    if (change) await pushIssueChange(context.db, issue.id, change, syncOptions(context));
    return json(await getIssue(context.db, issue.id, prefixOf(context)));
  });

  // Bug or Warning, by hand: the choice sticks.
  router.post('/admin/issues/:id/tier', async ({ params, context }) => {
    requireAdmin(context);
    const body = await readJson<Record<string, unknown>>(context.request);
    const issue = await getIssue(context.db, params.id!, prefixOf(context));
    if (!issue) throw new HelpWellError('not_found', 'No such issue');
    const tier = oneOf(body.tier, ISSUE_TIERS, 'tier') as IssueTier;
    if (!(await setIssueTier(context.db, issue.id, tier, { by: byOf(body) })))
      throw new HelpWellError('bad_request', 'Only a caught error is a Bug or a Warning.');
    return json(await getIssue(context.db, issue.id, prefixOf(context)));
  });

  // Copy for coding agent: an open issue before the Working column moves into it.
  router.post('/admin/issues/:id/start', async ({ params, context }) => {
    requireAdmin(context);
    const body = await readJson<Record<string, unknown>>(context.request).catch(() => ({}));
    const issue = await getIssue(context.db, params.id!, prefixOf(context));
    if (!issue) throw new HelpWellError('not_found', 'No such issue');
    const change = await startIssue(context.db, issue.id, { by: byOf(body) });
    if (change) await pushIssueChange(context.db, issue.id, change, syncOptions(context));
    return json(await getIssue(context.db, issue.id, prefixOf(context)));
  });

  router.post('/admin/issues/:id/comments', async ({ params, context }) => {
    requireAdmin(context);
    const body = await readJson<{ body?: string; author?: string | null }>(context.request);
    const issue = await getIssue(context.db, params.id!, prefixOf(context));
    if (!issue) throw new HelpWellError('not_found', 'No such issue');
    const id = await addIssueComment(context.db, issue.id, {
      body: String(body.body ?? ''),
      author: typeof body.author === 'string' ? body.author : null,
    });
    return json(
      { id, issue: await getIssue(context.db, issue.id, prefixOf(context)) },
      { status: 201 },
    );
  });

  router.patch('/admin/issue-comments/:id', async ({ params, context }) => {
    requireAdmin(context);
    const body = await readJson<{ body?: string }>(context.request);
    if (!(await editIssueComment(context.db, params.id!, String(body.body ?? ''))))
      throw new HelpWellError('not_found', 'No such comment');
    return json({ ok: true });
  });

  router.delete('/admin/issue-comments/:id', async ({ params, context }) => {
    requireAdmin(context);
    if (!(await removeIssueComment(context.db, params.id!)))
      throw new HelpWellError('not_found', 'No such comment');
    return noContent();
  });

  router.post('/admin/issues/:id/merge', async ({ params, context }) => {
    requireAdmin(context);
    const body = await readJson<{ ids?: unknown }>(context.request);
    const ids = Array.isArray(body.ids) ? body.ids.map(String) : [];
    if (
      !(await mergeIssues(context.db, params.id!, ids, {
        by: byOf(body as Record<string, unknown>),
      }))
    )
      throw new HelpWellError('not_found', 'No such issue');
    return json(await getIssue(context.db, params.id!, prefixOf(context)));
  });

  // Deletes it for good; `?subIssues=delete` takes its sub-issues too, otherwise they stay.
  router.delete('/admin/issues/:id', async ({ params, context }) => {
    requireAdmin(context);
    const issue = await getIssue(context.db, params.id!, prefixOf(context));
    if (!issue) throw new HelpWellError('not_found', 'No such issue');
    const subIssues = new URL(context.request.url).searchParams.get('subIssues') === 'delete';
    return json({
      deleted: await deleteIssues(context.db, [issue.id], { withSubIssues: subIssues }),
    });
  });

  router.post('/admin/issues/:id/github', async ({ params, context }) => {
    requireAdmin(context);
    const issue = await getIssue(context.db, params.id!, prefixOf(context));
    if (!issue) throw new HelpWellError('not_found', 'No such issue');
    return json({ github: await sendIssueToGithub(context.db, issue.id, syncOptions(context)) });
  });

  router.post('/admin/issues/:id/conversations', async ({ params, context }) => {
    requireAdmin(context);
    const body = await readJson<{ conversationId?: string }>(context.request);
    if (!(await addConversationToIssue(context.db, params.id!, String(body.conversationId ?? ''))))
      throw new HelpWellError('not_found', 'No such issue');
    return json(await getIssue(context.db, params.id!, prefixOf(context)));
  });

  router.post('/admin/issues/:id/roadmap', async ({ params, context }) => {
    requireAdmin(context);
    const body = await readJson<{ roadmapId?: string }>(context.request);
    const itemId = await addIssueToRoadmap(context.db, params.id!, String(body.roadmapId ?? ''));
    return json({ itemId });
  });

  return router;
}
