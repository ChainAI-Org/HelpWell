/**
 * The Issues tools against a real PGlite database: listing errors the widget
 * caught, reading one by key, adding a task, and moving it along by status
 * and person names, with no contact ever in the answer.
 */

import type { Db } from '@helpwell/core/db';
import { capturedError, recordCapturedErrors, saveIssuePerson } from '@helpwell/core/repos';
import { SettingsStore } from '@helpwell/core/settings';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { callTool } from '../src/server.js';
import { runTool } from '../src/tools.js';
import { freshDb, type TestDb } from './helpers/db.js';

let t: TestDb;
let db: Db;

beforeAll(async () => {
  delete process.env.GITHUB_TOKEN;
  t = await freshDb();
  db = t.db;
  await new SettingsStore(db).update({ issues: { keyPrefix: 'ACME' } });
  await saveIssuePerson(db, { name: 'Ada Park', githubLogin: 'adapark' });
});

afterAll(async () => {
  await t.close();
});

describe('issue tools', () => {
  it('lists and reads a captured error by its key', async () => {
    const stack = 'TypeError: x is undefined\n    at pay (https://app.example/assets/pay.ts:12:3)';
    for (const visitor of ['v1', 'v2']) {
      const error = capturedError({
        kind: 'error',
        message: 'x is undefined',
        stack,
        path: '/pay',
      });
      if (!error) throw new Error('not an error');
      await recordCapturedErrors(db, [error], {
        person: visitor,
        contactId: null,
        reopenOnReturn: true,
      });
    }
    const list = (await runTool(db, 'list_issues', {})) as Array<{ key: string; people: number }>;
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ key: 'ACME-1', people: 2 });
    const issue = (await runTool(db, 'read_issue', { id: 'ACME-1' })) as Record<string, unknown>;
    expect(issue.stack).toContain('pay.ts:12');
    expect(JSON.stringify(issue)).not.toContain('contact');
  });

  it('adds a task and moves it by status and person names', async () => {
    const created = (await runTool(db, 'create_issue', {
      title: 'Write the export docs',
      description: 'After #ACME-1 is fixed.',
    })) as { key: string; kind: string; status: string };
    expect(created).toMatchObject({ key: 'ACME-2', kind: 'task', status: 'To review' });
    const moved = (await runTool(db, 'update_issue', {
      id: 'ACME-2',
      status: 'in progress',
      assignee: '@adapark',
    })) as { status: string; assignee: { name: string } };
    expect(moved.status).toBe('In progress');
    expect(moved.assignee.name).toBe('Ada Park');
    const read = (await runTool(db, 'read_issue', { id: 'ACME-2' })) as {
      linked: Array<{ key: string }>;
    };
    expect(read.linked.map((l) => l.key)).toEqual(['ACME-1']);
  });

  it('comments as the coding agent and reads comments and history back', async () => {
    await runTool(db, 'comment_issue', { id: 'ACME-2', body: 'Opened a pull request.' });
    const read = (await runTool(db, 'read_issue', { id: 'ACME-2' })) as {
      comments: Array<{ author: string; body: string }>;
      history: Array<{ by: string | null; what: string }>;
    };
    expect(read.comments).toMatchObject([
      { author: 'Coding agent', body: 'Opened a pull request.' },
    ]);
    expect(read.history.slice(0, 2)).toEqual([
      expect.objectContaining({ by: 'agent', what: 'moved it from To review to In progress' }),
      expect.objectContaining({ by: 'agent', what: 'assigned it to Ada Park' }),
    ]);
  });

  it('says what exists when a status or person is unknown', async () => {
    const bad = await callTool(async () => db, 'update_issue', {
      id: 'ACME-2',
      status: 'Shipping',
    });
    expect(bad.isError).toBe(true);
    expect(JSON.stringify(bad.content)).toContain('Testing');
    const nobody = await callTool(async () => db, 'update_issue', {
      id: 'ACME-2',
      assignee: 'sam',
    });
    expect(JSON.stringify(nobody.content)).toContain('adapark');
  });
});
