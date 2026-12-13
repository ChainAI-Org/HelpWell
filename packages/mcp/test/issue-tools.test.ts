/**
 * The Issues tools against a real PGlite database: listing errors the widget
 * caught, reading one by key, adding a task, and moving it along by status
 * and person names, with no contact ever in the answer.
 */

import type { Db } from '@helpwell/core/db';
import {
  capturedError,
  createRoadmap,
  recordCapturedErrors,
  saveIssuePerson,
} from '@helpwell/core/repos';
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

  it('nests, combines, merges and plans issues by key', async () => {
    const parent = (await runTool(db, 'create_issue', {
      title: 'AI chat spend limits and usage billing',
      kind: 'feature',
      description: 'Spec: https://docs.example.test/spend',
      dueOn: '2027-01-15',
      estimate: '2 weeks',
    })) as { key: string; dueOn: string; estimate: string };
    expect(parent).toMatchObject({ dueOn: '2027-01-15', estimate: '2 weeks' });
    const sub = (await runTool(db, 'create_issue', {
      title: 'Monthly cap',
      parent: parent.key,
    })) as { key: string; parent: { key: string } };
    expect(sub.parent.key).toBe(parent.key);
    const out = (await runTool(db, 'update_issue', { id: sub.key, parent: 'none' })) as {
      parent: unknown;
    };
    expect(out.parent).toBeNull();
    const combined = (await runTool(db, 'combine_issues', {
      ids: [sub.key, parent.key],
      title: 'Usage billing',
    })) as { key: string; subIssues: Array<{ key: string }> };
    expect(combined.subIssues.map((s) => s.key).sort()).toEqual([parent.key, sub.key].sort());
    const dupe = (await runTool(db, 'create_issue', { title: 'Spend caps' })) as { key: string };
    const kept = (await runTool(db, 'merge_issues', {
      id: sub.key,
      duplicates: [dupe.key],
    })) as { key: string };
    expect(kept.key).toBe(sub.key);
    expect(((await runTool(db, 'read_issue', { id: dupe.key })) as { key: string }).key).toBe(
      sub.key,
    );
    // Deleted by key: gone, and its sub-issue stays as its own issue.
    const doomed = (await runTool(db, 'create_issue', { title: 'Old idea' })) as { key: string };
    const child = (await runTool(db, 'create_issue', {
      title: 'Part of it',
      parent: doomed.key,
    })) as { key: string };
    expect(await runTool(db, 'delete_issue', { id: doomed.key })).toMatchObject({
      deleted: true,
      issue: doomed.key,
      issuesDeleted: 1,
    });
    const gone = await callTool(async () => db, 'read_issue', { id: doomed.key });
    expect(gone.isError).toBe(true);
    expect(
      ((await runTool(db, 'read_issue', { id: child.key })) as { parent: unknown }).parent,
    ).toBeNull();
    const none = await callTool(async () => db, 'add_issue_to_roadmap', { id: parent.key });
    expect(JSON.stringify(none.content)).toContain('no internal roadmap');
    // The starting public roadmap is never offered.
    await createRoadmap(db, { name: 'Q1 plan', visibility: 'internal' });
    expect(await runTool(db, 'list_issue_roadmaps', {})).toEqual([
      expect.objectContaining({ name: 'Q1 plan' }),
    ]);
    const card = (await runTool(db, 'add_issue_to_roadmap', {
      id: parent.key,
      roadmap: 'q1 plan',
    })) as { roadmapItemId: string };
    expect(card.roadmapItemId).toBeTruthy();
    const onPlan = (await runTool(db, 'create_issue', {
      title: 'Usage meter',
      roadmap: 'Q1 plan',
    })) as { key: string };
    expect(onPlan.key).toMatch(/^ACME-/);
  });
});
