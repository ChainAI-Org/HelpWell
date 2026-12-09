/**
 * Issues over HTTP: the widget's error reports, the admin routes, sending an
 * issue to GitHub (with a fake GitHub) and the signed GitHub webhook.
 */

import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createHelpWellHandler } from '../src/api.js';
import type { Db } from '../src/db/client.js';
import { getIssue, listIssues, saveIssuePerson } from '../src/repos/issues.js';
import { SettingsStore } from '../src/settings/store.js';
import { freshDb, type TestDb } from './helpers/db.js';
import { type Client, client } from './helpers/http.js';

const ADMIN = 'test-admin-token-0123456789abcdef0123456789abcdef';
const SECRET = 'webhook-secret-for-tests';

let t: TestDb;
let db: Db;
let calls: { method: string; url: string; body: unknown }[];
let visitor: Client;
let another: Client;
let admin: Client;
let nextNumber = 41;

/** A GitHub that answers the calls Issues makes and remembers them. */
const fakeGithub: typeof fetch = async (input, init) => {
  const url = String(input);
  const body = init?.body ? JSON.parse(String(init.body)) : null;
  calls.push({ method: init?.method ?? 'GET', url, body });
  if (url.endsWith('/graphql')) {
    const query = String(body.query);
    if (query.includes('addProjectV2ItemById'))
      return Response.json({ data: { addProjectV2ItemById: { item: { id: 'PVTI_1' } } } });
    return Response.json({
      data: { updateProjectV2ItemFieldValue: { projectV2Item: { id: 'PVTI_1' } } },
    });
  }
  if (url.includes('/assignees'))
    return Response.json([
      { login: 'ada-l', avatar_url: 'https://avatars.example/ada', type: 'User' },
      { login: 'dependabot', type: 'Bot' },
    ]);
  if (init?.method === 'POST' && url.endsWith('/issues')) {
    const number = nextNumber++;
    return Response.json(
      {
        number,
        html_url: `https://github.com/acme/app/issues/${number}`,
        node_id: `I_${number}`,
        state: 'open',
      },
      { status: 201 },
    );
  }
  if (init?.method === 'PATCH') {
    const number = Number(url.split('/').pop());
    return Response.json({
      number,
      html_url: `https://github.com/acme/app/issues/${number}`,
      node_id: `I_${number}`,
      state: body.state ?? 'open',
    });
  }
  return new Response('{"message":"Not Found"}', { status: 404 });
};

beforeEach(async () => {
  t = await freshDb();
  db = t.db;
  calls = [];
  nextNumber = 41;
  const store = new SettingsStore(db);
  await store.update({
    issues: {
      keyPrefix: 'ACME',
      repository: 'acme/app',
      project: {
        owner: 'acme',
        ownerType: 'organization',
        number: 3,
        id: 'PVT_1',
        title: 'Engineering',
        url: 'https://github.com/orgs/acme/projects/3',
        statusFieldId: 'PVTSSF_1',
        options: [
          { id: 'opt_triage', name: 'Triage' },
          { id: 'opt_progress', name: 'In Progress' },
          { id: 'opt_done', name: 'Done' },
        ],
      },
    },
  });
  const handler = createHelpWellHandler({
    db,
    basePath: '/api/helpwell',
    secureCookies: false,
    adminToken: ADMIN,
    env: { GITHUB_TOKEN: 'ghp_test', GITHUB_WEBHOOK_SECRET: SECRET },
    githubFetch: fakeGithub,
  });
  visitor = client(handler, { ip: '203.0.113.5' });
  another = client(handler, { ip: '198.51.100.7' });
  admin = client(handler, { adminToken: ADMIN });
});

afterEach(async () => {
  await t.close();
});

const report = (message: string) => ({
  errors: [
    {
      kind: 'error',
      message,
      stack: `TypeError: ${message}\n    at pay (https://app.example/assets/pay.ts:12:3)`,
      path: '/pay?session=abc',
    },
  ],
});

describe('POST /errors', () => {
  it('keeps the widget’s errors as one issue, and skips noise', async () => {
    const first = await visitor.call('/errors', { body: report('Payment total is NaN') });
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ kept: 1 });
    await visitor.call('/errors', { body: report('Payment total is NaN') });
    const noise = await visitor.call('/errors', {
      body: { errors: [{ message: 'Script error.' }] },
    });
    expect(await noise.json()).toEqual({ kept: 0 });
    const [issue] = await listIssues(db, { prefix: 'ACME' });
    expect(issue?.key).toBe('ACME-1');
    expect(issue?.occurrences).toBe(2);
    expect(issue?.people).toBe(1);
    expect(issue?.path).toBe('/pay');
    expect(calls).toHaveLength(0);
  });

  it('keeps nothing a robot reports', async () => {
    const response = await visitor.call('/errors', {
      body: report('Crawled'),
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' },
    });
    expect(await response.json()).toEqual({ kept: 0 });
  });

  it('keeps nothing when error capture is off', async () => {
    await new SettingsStore(db).update({ issues: { captureErrors: false } });
    const response = await visitor.call('/errors', { body: report('Off') });
    expect(await response.json()).toEqual({ kept: 0 });
    expect(await listIssues(db, { prefix: 'ACME' })).toHaveLength(0);
  });

  it('answers nothing, and tells the widget not to capture, when the host turns Issues off', async () => {
    const off = createHelpWellHandler({
      db,
      basePath: '/api/helpwell',
      secureCookies: false,
      adminToken: ADMIN,
      issues: false,
    });
    const stranger = client(off, { ip: '203.0.113.9' });
    expect((await stranger.call('/errors', { body: report('Hosted') })).status).toBe(404);
    expect((await client(off, { adminToken: ADMIN }).call('/admin/issues')).status).toBe(404);
    const config = (await (await stranger.call('/config')).json()) as {
      issues: { captureErrors: boolean };
    };
    expect(config.issues.captureErrors).toBe(false);
    expect(await listIssues(db, { prefix: 'ACME' })).toHaveLength(0);
  });

  it('sends an error to GitHub in auto mode once it is a bug, never as a warning', async () => {
    await new SettingsStore(db).update({ issues: { githubMode: 'auto' } });
    await visitor.call('/errors', { body: report('Checkout crashed') });
    // One person so far: a warning, kept quiet.
    expect(calls).toHaveLength(0);
    await another.call('/errors', { body: report('Checkout crashed') });
    const created = calls.find(
      (c) => c.method === 'POST' && c.url.endsWith('/repos/acme/app/issues'),
    );
    expect(created?.body).toMatchObject({ title: 'Checkout crashed', labels: ['bug'] });
    expect(String((created?.body as { body: string } | undefined)?.body)).toContain('pay.ts:12');
    // Nothing that names the visitor goes to GitHub.
    expect(JSON.stringify(created?.body)).not.toContain('203.0.113.5');
  });
});

describe('admin routes', () => {
  it('needs the admin', async () => {
    expect((await visitor.call('/admin/issues')).status).toBe(401);
  });

  it('keeps a dragged order, and lists by it', async () => {
    const make = async (title: string) =>
      ((await (await admin.call('/admin/issues', { body: { title } })).json()) as { id: string })
        .id;
    const a = await make('First');
    const b = await make('Second');
    const ok = await admin.call('/admin/issues/order', { body: { ids: [b, a], moved: b } });
    expect(ok.status).toBe(200);
    const list = (await (await admin.call('/admin/issues?sort=manual')).json()) as {
      issues: { title: string }[];
    };
    expect(list.issues.map((i) => i.title)).toEqual(['Second', 'First']);
    expect((await admin.call('/admin/issues/order', { body: { ids: [] } })).status).toBe(400);
  });

  it('creates, changes and combines issues', async () => {
    const a = await (await admin.call('/admin/issues', { body: { title: 'Export spins' } })).json();
    const b = await (
      await admin.call('/admin/issues', { body: { title: 'Export times out', kind: 'bug' } })
    ).json();
    expect(a.key).toBe('ACME-1');
    const patched = await (
      await admin.call(`/admin/issues/${b.id}`, {
        method: 'PATCH',
        body: { statusId: 'in_progress', estimate: '2 days' },
      })
    ).json();
    expect(patched.statusId).toBe('in_progress');
    const combined = await (
      await admin.call('/admin/issues/combine', {
        body: { ids: [a.id, b.id], title: 'CSV export fails' },
      })
    ).json();
    expect(combined.subIssues).toHaveLength(2);
    const list = await (await admin.call('/admin/issues')).json();
    expect(list.issues.map((i: { key: string }) => i.key)).toEqual(['ACME-3']);
    const found = await (await admin.call('/admin/issues/search?q=csv')).json();
    expect(found.issues[0].key).toBe('ACME-3');
    expect((await admin.call('/admin/issues/ACME-2')).status).toBe(200);
  });

  it('keeps comments, starts an issue for a coding agent and lists pages', async () => {
    const made = await (await admin.call('/admin/issues', { body: { title: 'Pay fails' } })).json();
    const added = await admin.call(`/admin/issues/${made.id}/comments`, {
      body: { body: 'Seen on Safari', author: 'Ada' },
    });
    expect(added.status).toBe(201);
    const { id, issue } = await added.json();
    expect(issue.comments[0]).toMatchObject({ id, author: 'Ada', body: 'Seen on Safari' });
    expect(
      (
        await admin.call(`/admin/issue-comments/${id}`, {
          method: 'PATCH',
          body: { body: 'Safari 18' },
        })
      ).status,
    ).toBe(200);
    expect((await admin.call(`/admin/issue-comments/${id}`, { method: 'DELETE' })).status).toBe(
      204,
    );
    const started = await (
      await admin.call(`/admin/issues/${made.id}/start`, { body: { by: 'agent' } })
    ).json();
    expect(started.status.name).toBe('In progress');
    expect(started.history[0]).toMatchObject({
      actor: 'agent',
      text: 'moved it from To review to In progress',
    });
    expect((await (await admin.call('/admin/issue-pages')).json()).pages).toEqual([]);
  });

  it('sends an issue to GitHub with its assignee, on the project, and follows changes', async () => {
    const ada = await saveIssuePerson(db, { name: 'Ada', githubLogin: 'ada-l' });
    const made = await (
      await admin.call('/admin/issues', { body: { title: 'Fix login', assigneeId: ada.id } })
    ).json();
    const sent = await (await admin.call(`/admin/issues/${made.id}/github`, { body: {} })).json();
    expect(sent.github).toMatchObject({ repository: 'acme/app', number: 41, itemId: 'PVTI_1' });
    const create = calls.find((c) => c.method === 'POST' && c.url.endsWith('/issues'));
    expect(create?.body).toMatchObject({ assignees: ['ada-l'] });
    // Status Triage on the project, as "To review" names.
    expect(calls.some((c) => JSON.stringify(c.body).includes('opt_triage'))).toBe(true);

    calls = [];
    await admin.call(`/admin/issues/${made.id}`, { method: 'PATCH', body: { statusId: 'fixed' } });
    const patch = calls.find((c) => c.method === 'PATCH');
    expect(patch?.body).toEqual({ state: 'closed', state_reason: 'completed' });
    expect(calls.some((c) => JSON.stringify(c.body).includes('opt_done'))).toBe(true);
    expect((await getIssue(db, made.id, { prefix: 'ACME' }))?.github?.state).toBe('closed');
  });

  it('keeps statuses and people', async () => {
    const saved = await admin.call('/admin/issue-statuses', {
      method: 'PUT',
      body: { statuses: [{ name: 'Open' }, { name: 'Done', closed: true }] },
    });
    expect((await saved.json()).statuses.map((s: { name: string }) => s.name)).toEqual([
      'Open',
      'Done',
    ]);
    const person = await (
      await admin.call('/admin/issue-people', { body: { name: 'Grace', githubLogin: 'grace-h' } })
    ).json();
    expect(person.githubLogin).toBe('grace-h');
    expect(
      (await admin.call(`/admin/issue-people/${person.id}`, { method: 'DELETE' })).status,
    ).toBe(204);
  });
});

describe('POST /github/webhook', () => {
  const deliver = (event: string, payload: unknown, secret = SECRET) => {
    const body = JSON.stringify(payload);
    const signature = `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
    return visitor.call('/github/webhook', {
      raw: { body, type: 'application/json' },
      headers: { 'x-github-event': event, 'x-hub-signature-256': signature },
    });
  };

  it('refuses an unsigned delivery', async () => {
    expect((await deliver('issues', {}, 'wrong-secret')).status).toBe(401);
  });

  it('closes, reopens and reassigns from GitHub', async () => {
    const ada = await saveIssuePerson(db, { name: 'Ada', githubLogin: 'ada-l' });
    const made = await (await admin.call('/admin/issues', { body: { title: 'Fix login' } })).json();
    await admin.call(`/admin/issues/${made.id}/github`, { body: {} });
    const repository = { full_name: 'acme/app' };

    await deliver('issues', {
      action: 'assigned',
      repository,
      issue: { number: 41, assignees: [{ login: 'ada-l' }] },
    });
    expect((await getIssue(db, made.id, { prefix: 'ACME' }))?.assignee?.id).toBe(ada.id);

    await deliver('issues', {
      action: 'closed',
      repository,
      issue: { number: 41, state_reason: 'completed' },
    });
    expect((await getIssue(db, made.id, { prefix: 'ACME' }))?.statusId).toBe('fixed');

    await deliver('issues', { action: 'reopened', repository, issue: { number: 41 } });
    expect((await getIssue(db, made.id, { prefix: 'ACME' }))?.status.closed).toBe(false);

    await deliver('issues', {
      action: 'closed',
      repository,
      issue: { number: 41, state_reason: 'not_planned' },
    });
    expect((await getIssue(db, made.id, { prefix: 'ACME' }))?.statusId).toBe('ignored');
  });

  it('moves an issue when its project card moves', async () => {
    const made = await (await admin.call('/admin/issues', { body: { title: 'Speed up' } })).json();
    await admin.call(`/admin/issues/${made.id}/github`, { body: {} });
    const response = await deliver('projects_v2_item', {
      action: 'edited',
      projects_v2_item: { node_id: 'PVTI_1', project_node_id: 'PVT_1' },
      changes: {
        field_value: { field_node_id: 'PVTSSF_1', to: { id: 'opt_progress', name: 'In Progress' } },
      },
    });
    expect((await response.json()).issue).toBe(made.id);
    expect((await getIssue(db, made.id, { prefix: 'ACME' }))?.statusId).toBe('in_progress');
  });
});
