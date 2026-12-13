/**
 * Issues (repos/issues.ts): numbers with a prefix, statuses, sub-issues and
 * Combine, merging, `#` links, errors the widget captured grouped into one
 * issue, conversations, and internal roadmaps.
 */

import { sql } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Db } from '../src/db/client.js';
import { rowsOf } from '../src/db/rows.js';
import {
  capturedError,
  errorFingerprint,
  firstFrame,
  isBot,
  isNoise,
  numberFromKey,
  repositoryName,
  scrubErrorText,
} from '../src/issues/model.js';
import {
  addConversationToIssue,
  addIssueComment,
  addIssueToRoadmap,
  combineIssues,
  createIssue,
  deleteIssues,
  editIssueComment,
  getIssue,
  ignoredStatus,
  issueDraftFromConversation,
  issuesForConversation,
  issuesForRoadmapItems,
  issuesFromRoadmapItems,
  listIssuePages,
  listIssueStatuses,
  listIssues,
  mergeIssues,
  openIssueCount,
  orderIssues,
  recordCapturedErrors,
  removeIssueComment,
  removeIssuePerson,
  saveIssuePerson,
  saveIssueStatuses,
  searchIssues,
  setIssueTier,
  startIssue,
  updateIssue,
} from '../src/repos/issues.js';
import { createRoadmap, getRoadmapItem } from '../src/repos/roadmap.js';
import { freshDb, type TestDb } from './helpers/db.js';

let t: TestDb;
let db: Db;
const opts = { prefix: 'ACME' };

beforeEach(async () => {
  t = await freshDb();
  db = t.db;
});

afterEach(async () => {
  await t.close();
});

const error = (message: string, extra: Record<string, unknown> = {}) =>
  capturedError({
    kind: 'error',
    message,
    stack: `TypeError: ${message}\n    at save (https://app.example/assets/checkout.ts:88:12)`,
    path: '/checkout?coupon=SPRING',
    browser: 'Chrome',
    ...extra,
  })!;

describe('issue numbers and the list', () => {
  it('numbers issues in order and finds them by key', async () => {
    const a = await createIssue(db, { title: 'Export times out', kind: 'bug' });
    const b = await createIssue(db, { title: 'Dark mode', kind: 'feature' });
    const one = await getIssue(db, a, opts);
    const two = await getIssue(db, 'ACME-2', opts);
    expect(one?.key).toBe('ACME-1');
    expect(two?.id).toBe(b);
    expect(two?.kind).toBe('feature');
    expect((await listIssues(db, { ...opts, q: 'acme-2' })).map((i) => i.id)).toEqual([b]);
    expect(await openIssueCount(db)).toBe(2);
  });

  it('refuses an empty title, a bad date and an unknown kind', async () => {
    await expect(createIssue(db, { title: '  ' })).rejects.toThrow(/title/);
    await expect(createIssue(db, { title: 'x', dueOn: '31/12/2026' })).rejects.toThrow(/date/);
    await expect(createIssue(db, { title: 'x', kind: 'epic' as never })).rejects.toThrow(/Bug/);
  });

  it('keeps due date and estimate, and closes with a closed status', async () => {
    const id = await createIssue(db, { title: 'Ship it', dueOn: '2026-12-31', estimate: '3 days' });
    const change = await updateIssue(db, id, { statusId: 'fixed' });
    expect(change?.status?.id).toBe('fixed');
    const issue = await getIssue(db, id, opts);
    expect(issue?.dueOn).toBe('2026-12-31');
    expect(issue?.estimate).toBe('3 days');
    expect(issue?.closedAt).not.toBeNull();
    expect(await listIssues(db, opts)).toHaveLength(0);
    expect(await listIssues(db, { ...opts, status: 'closed' })).toHaveLength(1);
  });
});

describe('statuses', () => {
  it('starts with the five defaults and saves a new list, moving issues off a removed one', async () => {
    const statuses = await listIssueStatuses(db);
    expect(statuses.map((s) => s.name)).toEqual([
      'To review',
      'Planned',
      'In progress',
      'Testing',
      'Closed',
    ]);
    expect(statuses.find((s) => s.started)?.id).toBe('in_progress');
    expect(statuses.find((s) => s.completion)?.id).toBe('fixed');
    const id = await createIssue(db, { title: 'x', statusId: 'testing' });
    await saveIssueStatuses(db, [
      { id: 'to_review', name: 'Inbox', color: 'red' },
      { name: 'Doing', color: 'blue', roadmapStage: 'in_progress' },
      { id: 'fixed', name: 'Done', closed: true, roadmapStage: 'shipped' },
    ]);
    expect((await listIssueStatuses(db)).map((s) => s.name)).toEqual(['Inbox', 'Doing', 'Done']);
    expect((await getIssue(db, id, opts))?.statusId).toBe('to_review');
  });

  it('keeps one Completed column (closed) and one Working column (open)', async () => {
    const saved = await saveIssueStatuses(db, [
      { name: 'A' },
      { name: 'B', started: true, closed: true },
      { name: 'C', started: true },
      { name: 'D', completion: true },
      { name: 'E', completion: true, closed: true },
    ]);
    expect(saved.map((s) => [s.name, s.started, s.completion, s.closed])).toEqual([
      ['A', false, false, false],
      ['B', true, false, false],
      ['C', false, false, false],
      ['D', false, true, true],
      ['E', false, false, true],
    ]);
    const id = await createIssue(db, { title: 'x' });
    expect((await startIssue(db, id))?.status?.name).toBe('B');
    // Already there: nothing moves.
    expect(await startIssue(db, id)).toBeNull();
  });

  it('adds Ignored the first time an issue is ignored', async () => {
    const id = await createIssue(db, { title: 'x' });
    expect((await listIssueStatuses(db)).some((s) => s.id === 'ignored')).toBe(false);
    await updateIssue(db, id, { statusId: 'ignored' });
    const statuses = await listIssueStatuses(db);
    expect(statuses.at(-1)).toMatchObject({ id: 'ignored', name: 'Ignored', closed: true });
    expect((await getIssue(db, id, opts))?.status.name).toBe('Ignored');
    expect((await ignoredStatus(db)).id).toBe('ignored');
  });

  it('moves an issue forward to the Working column for a coding agent, never back', async () => {
    const id = await createIssue(db, { title: 'x' });
    expect((await startIssue(db, id, { by: 'agent' }))?.status?.id).toBe('in_progress');
    await updateIssue(db, id, { statusId: 'testing' });
    expect(await startIssue(db, id)).toBeNull();
    expect((await getIssue(db, id, opts))?.statusId).toBe('testing');
  });

  it('needs one open and one closed, each named once', async () => {
    await expect(saveIssueStatuses(db, [{ name: 'A' }, { name: 'B' }])).rejects.toThrow(
      /open and one closed/,
    );
    await expect(
      saveIssueStatuses(db, [{ name: 'A' }, { name: 'a', closed: true }]),
    ).rejects.toThrow(/own name/);
  });
});

describe('comments and history', () => {
  it('keeps comments, links issues they name, and lets them be edited and removed', async () => {
    const other = await createIssue(db, { title: 'Other' });
    const id = await createIssue(db, { title: 'Checkout fails' });
    const otherKey = (await getIssue(db, other, opts))!.key;
    const commentId = await addIssueComment(db, id, {
      body: `Same as #${otherKey}`,
      author: 'Ada',
    });
    let issue = await getIssue(db, id, opts);
    expect(issue?.comments).toMatchObject([{ id: commentId, author: 'Ada' }]);
    expect(issue?.refs.map((r) => r.key)).toEqual([otherKey]);
    expect(await editIssueComment(db, commentId, 'Fixed now')).toBe(true);
    issue = await getIssue(db, id, opts);
    expect(issue?.comments[0]?.body).toBe('Fixed now');
    expect(issue?.comments[0]?.editedAt).not.toBeNull();
    expect(await removeIssueComment(db, commentId)).toBe(true);
    expect((await getIssue(db, id, opts))?.comments).toEqual([]);
    await expect(addIssueComment(db, id, { body: '  ' })).rejects.toThrow(/Write a comment/);
  });

  it('words what happened, newest first, with who did it', async () => {
    const person = await saveIssuePerson(db, { name: 'Grace', githubLogin: 'grace' });
    const parent = await createIssue(db, { title: 'Parent' });
    const id = await createIssue(db, { title: 'Bug', by: 'Ada' });
    await updateIssue(db, id, { statusId: 'planned', assigneeId: person.id }, { by: 'Ada' });
    await updateIssue(db, id, { title: 'Bug at checkout', estimate: '3 days' }, { by: 'agent' });
    await updateIssue(db, id, { parentId: parent });
    // Nothing changed: nothing recorded.
    await updateIssue(db, id, { title: 'Bug at checkout' });
    const history = (await getIssue(db, id, opts))!.history;
    const parentKey = (await getIssue(db, parent, opts))!.key;
    expect(history.map((h) => h.text)).toEqual([
      `put it under ${parentKey}`,
      'set the estimate to 3 days',
      'renamed it to "Bug at checkout"',
      'moved it from To review to Planned',
      'assigned it to Grace',
      'created the issue',
    ]);
    expect(history.find((h) => h.action === 'title')?.actor).toBe('agent');
    expect(history.at(-1)?.actor).toBe('Ada');
  });
});

describe('Bug or Warning', () => {
  it('keeps a one-off error as a warning, and makes it a bug when a second person hits it', async () => {
    const one = {
      person: 'anon_1',
      contactId: null,
      reopenOnReturn: true,
      page: 'https://app.example',
    };
    const first = await recordCapturedErrors(db, [error('boom')], one);
    expect(first.bugs).toEqual([]);
    const id = first.issueIds[0]!;
    expect((await getIssue(db, id, opts))?.tier).toBe('warning');
    expect(await listIssues(db, { ...opts, tier: 'bug' })).toHaveLength(0);
    expect(await listIssues(db, { ...opts, tier: 'warning' })).toHaveLength(1);
    expect(await openIssueCount(db)).toBe(0);
    const second = await recordCapturedErrors(db, [error('boom')], { ...one, person: 'anon_2' });
    expect(second.bugs).toEqual([id]);
    const issue = await getIssue(db, id, opts);
    expect(issue).toMatchObject({
      tier: 'bug',
      tierReason: 'Your code threw this error for 2 people.',
    });
    expect(issue?.history[0]?.text).toBe('made it a bug: it stopped being a one-off');
  });

  it('keeps another site’s script a warning, and the team’s choice sticks', async () => {
    const options = {
      person: 'anon_1',
      contactId: null,
      reopenOnReturn: true,
      page: 'https://app.example',
    };
    const other = error('cdn broke', {
      source: 'https://cdn.other.example/x.js',
      stack: 'Error: cdn broke\n    at x (https://cdn.other.example/x.js:1:1)',
    });
    const { issueIds } = await recordCapturedErrors(db, [other], options);
    await recordCapturedErrors(db, [other], { ...options, person: 'anon_2' });
    const id = issueIds[0]!;
    expect((await getIssue(db, id, opts))?.tierReason).toMatch(/another site/);
    expect(await setIssueTier(db, id, 'bug', { by: 'Ada' })).toBe(true);
    await recordCapturedErrors(db, [other], { ...options, person: 'anon_3' });
    expect(await getIssue(db, id, opts)).toMatchObject({ tier: 'bug', tierSet: true });
    // A hand-made issue has no tier.
    expect(await setIssueTier(db, await createIssue(db, { title: 'x' }), 'bug')).toBe(false);
  });

  it('drops web view, extension and non-address scripts as noise, and robots', () => {
    const at = (message: string, source: string | null = null) =>
      isNoise(capturedError({ message, source })!);
    expect(at('Error invoking postMessage: Java object is gone')).toBe(true);
    expect(at('Extension context invalidated.')).toBe(true);
    expect(at('x is undefined', 'navigation_performance_logger_android')).toBe(true);
    expect(at('x is undefined', 'https://app.example/main.js')).toBe(false);
    expect(isBot('Mozilla/5.0 (compatible; Googlebot/2.1)')).toBe(true);
    expect(isBot('Mozilla/5.0 (Macintosh) Chrome/131')).toBe(false);
  });
});

describe('page filter', () => {
  it('lists the pages issues were seen on and filters by one', async () => {
    const options = { person: 'anon_1', contactId: null, reopenOnReturn: true };
    await recordCapturedErrors(db, [error('a', { path: '/checkout' })], options);
    await recordCapturedErrors(db, [error('b', { path: '/checkout' })], options);
    await recordCapturedErrors(db, [error('c', { path: '/settings' })], options);
    // Warnings (one person each) are not listed; a second person makes them bugs.
    expect(await listIssuePages(db)).toEqual([]);
    const two = { ...options, person: 'anon_2' };
    await recordCapturedErrors(db, [error('a', { path: '/checkout' })], two);
    await recordCapturedErrors(db, [error('b', { path: '/checkout' })], two);
    await recordCapturedErrors(db, [error('c', { path: '/settings' })], two);
    expect(await listIssuePages(db)).toEqual([
      { path: '/checkout', count: 2 },
      { path: '/settings', count: 1 },
    ]);
    expect(await listIssues(db, { ...opts, path: '/settings' })).toHaveLength(1);
    const found = (await listIssues(db, { ...opts, path: '/settings' }))[0]!;
    expect((await getIssue(db, found.id, opts))?.history.at(-1)?.text).toBe('found it on the page');
  });
});

describe('sub-issues, Combine and merge', () => {
  it('combines picked issues under one new issue, bringing their sub-issues along', async () => {
    const a = await createIssue(db, { title: 'CSV export spins' });
    const b = await createIssue(db, { title: 'Export times out' });
    const child = await createIssue(db, { title: 'Log the timeout', kind: 'task', parentId: b });
    const made = await combineIssues(db, [a, b], { title: 'CSV export fails for big reports' });
    const parent = await getIssue(db, made, opts);
    expect(parent?.subIssues.map((s) => s.id).sort()).toEqual([a, b, child].sort());
    expect(parent?.subIssueCount).toBe(3);
    // The list shows the new issue; its sub-issues sit under it.
    expect((await listIssues(db, opts)).map((i) => i.id)).toEqual([made]);
    expect((await getIssue(db, a, opts))?.parent?.id).toBe(made);
  });

  it('goes one level deep', async () => {
    const top = await createIssue(db, { title: 'Top' });
    const sub = await createIssue(db, { title: 'Sub', parentId: top });
    await expect(createIssue(db, { title: 'Deeper', parentId: sub })).rejects.toThrow(/one level/);
    await expect(updateIssue(db, top, { parentId: top })).rejects.toThrow(/itself/);
    const other = await createIssue(db, { title: 'Other' });
    await expect(updateIssue(db, top, { parentId: other })).rejects.toThrow(
      /sub-issues of its own/,
    );
  });

  it('merges issues into one: conversations and people move, the merged key answers as it', async () => {
    const convo = await conversation('cnv_1', 'con_1', 'The export button does nothing');
    const a = await createIssue(db, { title: 'Export broken', conversationId: convo });
    const b = await createIssue(db, { title: 'Export dead' });
    await recordCapturedErrors(db, [error('boom')], {
      person: 'anon_1',
      contactId: null,
      reopenOnReturn: true,
    });
    await mergeIssues(db, b, [a]);
    const into = await getIssue(db, b, opts);
    expect(into?.conversations).toBe(1);
    expect(into?.people).toBe(1);
    expect((await getIssue(db, 'ACME-1', opts))?.id).toBe(b);
    expect((await listIssues(db, opts)).map((i) => i.id)).not.toContain(a);
  });
});

describe('deleting', () => {
  it('deletes an issue with its comments and duplicates, keeps its sub-issues, never reuses its number', async () => {
    const a = await createIssue(db, { title: 'Old plan' });
    const sub = await createIssue(db, { title: 'Part of it', parentId: a });
    const dupe = await createIssue(db, { title: 'Old plan again' });
    await mergeIssues(db, a, [dupe]);
    await addIssueComment(db, a, { body: 'Dropping this.' });
    expect((await deleteIssues(db, [a])).sort()).toEqual([a, dupe].sort());
    expect(await getIssue(db, a, opts)).toBeNull();
    expect(await getIssue(db, 'ACME-1', opts)).toBeNull();
    expect((await getIssue(db, sub, opts))?.parent).toBeNull();
    const comments = rowsOf<{ n: number }>(
      await db.execute(
        sql`SELECT count(*)::int AS n FROM helpwell.issue_comments WHERE issue_id = ${a}`,
      ),
    );
    expect(Number(comments[0]?.n)).toBe(0);
    // The next issue gets a new number, not ACME-1 or ACME-3 again.
    const next = await createIssue(db, { title: 'Next' });
    expect((await getIssue(db, next, opts))?.key).toBe('ACME-4');
    // With its sub-issues.
    const top = await createIssue(db, { title: 'Top' });
    const child = await createIssue(db, { title: 'Child', parentId: top });
    expect((await deleteIssues(db, [top], { withSubIssues: true })).sort()).toEqual(
      [top, child].sort(),
    );
    expect(await getIssue(db, child, opts)).toBeNull();
  });
});

describe('your order, from dragging', () => {
  it('keeps a dragged order, nests an issue, moves a sub-issue out, and finds only free issues', async () => {
    const a = await createIssue(db, { title: 'Alpha' });
    const b = await createIssue(db, { title: 'Beta' });
    const c = await createIssue(db, { title: 'Gamma' });
    await orderIssues(db, { ids: [c, a, b], moved: c });
    const order = async () =>
      (await listIssues(db, { ...opts, sort: 'manual' })).map((i) => i.title);
    expect(await order()).toEqual(['Gamma', 'Alpha', 'Beta']);

    // Dropped among Alpha's sub-issues: Beta becomes one, then goes first.
    const s1 = await createIssue(db, { title: 'Alpha one', parentId: a });
    await orderIssues(db, { ids: [b, s1], parentId: a, moved: b });
    expect((await getIssue(db, a, opts))?.subIssues.map((i) => i.title)).toEqual([
      'Beta',
      'Alpha one',
    ]);
    expect(await order()).toEqual(['Gamma', 'Alpha']);

    // Only issues that are neither a sub-issue nor have their own can be attached.
    expect((await searchIssues(db, '', { ...opts, free: true })).map((i) => i.title)).toEqual([
      'Gamma',
    ]);

    // Dragged back out to the top, between Gamma and Alpha.
    await orderIssues(db, { ids: [c, b, a], moved: b });
    expect(await order()).toEqual(['Gamma', 'Beta', 'Alpha']);
    expect((await getIssue(db, b, opts))?.parentId).toBeNull();

    // An issue with sub-issues of its own cannot go under another.
    await expect(orderIssues(db, { ids: [a, s1], parentId: c, moved: a })).rejects.toThrow(
      /sub-issues of its own/,
    );

    // On the board: dropped in another column, it takes that status in the place shown.
    const closed = (await listIssueStatuses(db)).find((s) => s.closed)!;
    const every = async () =>
      (await listIssues(db, { ...opts, sort: 'manual', status: 'all' })).map((i) => i.title);
    await orderIssues(db, { ids: [b, c, a], moved: b, statusId: closed.id });
    expect((await getIssue(db, b, opts))?.status.closed).toBe(true);
    expect(await every()).toEqual(['Beta', 'Gamma', 'Alpha']);
    // Completed any other way, an issue goes to the top of the order.
    await updateIssue(db, a, { statusId: closed.id });
    expect((await every())[0]).toBe('Alpha');
  });
});

describe('# links and search', () => {
  it('resolves #KEY in a description and finds issues for the # list', async () => {
    const a = await createIssue(db, { title: 'Login loop' });
    const b = await createIssue(db, {
      title: 'SSO broken',
      description: 'Same as #ACME-1, and not #OTHER-4 or #ACME-99.',
    });
    const issue = await getIssue(db, b, opts);
    expect(issue?.refs.map((r) => [r.key, r.id])).toEqual([['ACME-1', a]]);
    expect((await searchIssues(db, 'login', opts)).map((r) => r.key)).toEqual(['ACME-1']);
    expect((await searchIssues(db, '#1', { ...opts, exceptId: a })).length).toBe(0);
    expect((await searchIssues(db, '', opts)).length).toBe(2);
  });
});

describe('errors the widget captured', () => {
  it('groups the same error into one issue, counting occurrences and people', async () => {
    const first = await recordCapturedErrors(
      db,
      [error('Cannot read properties of undefined (reading "id")')],
      {
        person: 'anon_1',
        contactId: null,
        reopenOnReturn: true,
      },
    );
    // Different quoted value and numbers: the same problem.
    const again = await recordCapturedErrors(
      db,
      [error('Cannot read properties of undefined (reading "total")')],
      { person: 'anon_2', contactId: null, reopenOnReturn: true },
    );
    await recordCapturedErrors(db, [error('Cannot read properties of undefined (reading "x")')], {
      person: 'anon_1',
      contactId: null,
      reopenOnReturn: true,
    });
    expect(first.created).toHaveLength(1);
    expect(again.created).toHaveLength(0);
    expect(again.issueIds).toEqual(first.issueIds);
    const issue = await getIssue(db, first.issueIds[0]!, opts);
    expect(issue?.origin).toBe('captured');
    expect(issue?.occurrences).toBe(3);
    expect(issue?.people).toBe(2);
    expect(issue?.sub).toBe('checkout.ts:88');
    expect(issue?.path).toBe('/checkout');
    expect(issue?.occurrences_).toHaveLength(3);
  });

  it('reopens a fixed issue that comes back, but never an ignored one', async () => {
    const options = { person: 'anon_1', contactId: null, reopenOnReturn: true };
    const [id] = (await recordCapturedErrors(db, [error('boom')], options)).issueIds;
    await updateIssue(db, id!, { statusId: 'fixed' });
    const back = await recordCapturedErrors(db, [error('boom')], options);
    expect(back.reopened).toEqual([id]);
    const issue = await getIssue(db, id!, opts);
    expect(issue?.status.closed).toBe(false);
    expect(issue?.regressedAt).not.toBeNull();

    await updateIssue(db, id!, { statusId: 'ignored' });
    expect((await recordCapturedErrors(db, [error('boom')], options)).reopened).toEqual([]);
    expect((await getIssue(db, id!, opts))?.statusId).toBe('ignored');
  });

  it('cleans what the widget sends and skips browser noise', () => {
    const cleaned = capturedError({
      message: 'Failed for ada@example.com at https://app.example/pay?card=4242424242424242',
      path: '/pay?token=abc#top',
    })!;
    expect(cleaned.message).toBe('Failed for [email] at https://app.example/pay');
    expect(cleaned.path).toBe('/pay');
    expect(scrubErrorText('id 1234567890123')).toBe('id [number]');
    expect(capturedError({ message: '' })).toBeNull();
    expect(isNoise(capturedError({ message: 'Script error.' })!)).toBe(true);
    expect(
      isNoise(capturedError({ message: 'x', stack: 'at chrome-extension://abc/content.js:1:1' })!),
    ).toBe(true);
    expect(errorFingerprint(error('a 12 b'))).toBe(errorFingerprint(error('a 99 b')));
    expect(firstFrame({ source: 'https://x.example/app.js?v=3', line: 7 })).toBe('app.js:7');
  });
});

describe('conversations', () => {
  it('turns a conversation into a reported issue and lists it on the conversation', async () => {
    const convo = await conversation('cnv_9', 'con_9', 'Exporting a report gives me a blank page');
    const draft = await issueDraftFromConversation(db, convo);
    expect(draft?.title).toBe('Exporting a report gives me a blank page');
    expect(draft?.kind).toBe('bug');
    const id = await createIssue(db, { title: draft!.title, conversationId: convo });
    const issue = await getIssue(db, id, opts);
    expect(issue?.origin).toBe('reported');
    expect(issue?.conversationList[0]?.snippet).toContain('blank page');
    expect((await issuesForConversation(db, convo, opts)).map((i) => i.id)).toEqual([id]);

    const other = await conversation('cnv_10', 'con_10', 'Same blank page here');
    await addConversationToIssue(db, id, other);
    expect((await getIssue(db, id, opts))?.people).toBe(2);
  });
});

describe('roadmaps', () => {
  it('puts an issue on an internal roadmap only, and its status moves the card', async () => {
    const internal = await createRoadmap(db, { name: 'Engineering', visibility: 'internal' });
    const id = await createIssue(db, { title: 'Faster exports', kind: 'feature' });
    await expect(addIssueToRoadmap(db, id, 'rmb_public')).rejects.toThrow(/internal/);
    const itemId = await addIssueToRoadmap(db, id, internal);
    expect((await getRoadmapItem(db, itemId))?.status).toBe('under_review');
    await updateIssue(db, id, { statusId: 'in_progress' });
    expect((await getRoadmapItem(db, itemId))?.status).toBe('in_progress');
    expect(Object.keys(await issuesForRoadmapItems(db, [itemId], opts))).toEqual([itemId]);
  });

  it('turns internal cards into tasks, and never a public card', async () => {
    const internal = await createRoadmap(db, { name: 'Engineering', visibility: 'internal' });
    await db.execute(sql`
      INSERT INTO helpwell.roadmap_items (id, title, status, roadmap_id) VALUES
        ('rmp_a', 'Audit log', 'planned', ${internal}),
        ('rmp_b', 'Public idea', 'planned', 'rmb_public')
    `);
    expect(await issuesFromRoadmapItems(db, ['rmp_a', 'rmp_b'])).toBe(1);
    expect(await issuesFromRoadmapItems(db, ['rmp_a'])).toBe(0);
    const [task] = await listIssues(db, opts);
    expect(task?.kind).toBe('task');
    expect(task?.statusId).toBe('planned');
  });
});

describe('people', () => {
  it('keeps one person per GitHub username, and unassigns when removed', async () => {
    const ada = await saveIssuePerson(db, { name: 'Ada', githubLogin: '@ada-l' });
    expect(ada.githubLogin).toBe('ada-l');
    await expect(saveIssuePerson(db, { name: 'Other', githubLogin: 'ADA-L' })).rejects.toThrow(
      /already linked/,
    );
    await expect(saveIssuePerson(db, { name: 'Bad', githubLogin: 'not a login' })).rejects.toThrow(
      /GitHub username/,
    );
    const id = await createIssue(db, { title: 'x', assigneeId: ada.id });
    expect((await getIssue(db, id, opts))?.assignee?.githubLogin).toBe('ada-l');
    await removeIssuePerson(db, ada.id);
    expect((await getIssue(db, id, opts))?.assignee).toBeNull();
  });
});

describe('helpers', () => {
  it('reads keys and repositories', () => {
    expect(numberFromKey('#acme-12', 'ACME')).toBe(12);
    expect(numberFromKey('OTHER-12', 'ACME')).toBeNull();
    expect(repositoryName('https://github.com/acme/app.git')).toBe('acme/app');
    expect(repositoryName('not a repo')).toBeNull();
  });
});

async function conversation(id: string, contactId: string, said: string): Promise<string> {
  await db.execute(
    sql`INSERT INTO helpwell.contacts (id, source, identified, name) VALUES (${contactId}, 'widget', true, 'Dana')`,
  );
  await db.execute(
    sql`INSERT INTO helpwell.conversations (id, contact_id) VALUES (${id}, ${contactId})`,
  );
  await db.execute(
    sql`INSERT INTO helpwell.messages (id, conversation_id, role, body) VALUES (${`msg_${id}`}, ${id}, 'customer', ${said})`,
  );
  return id;
}
