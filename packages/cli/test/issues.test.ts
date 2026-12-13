/**
 * `helpwell issues` end to end on an embedded database: add an issue with
 * every field, nest it, move it by status name, comment, combine, merge,
 * and put it on an internal roadmap, each by its key, as a person or a
 * coding agent would from a terminal.
 */

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDb, type Db } from '@helpwell/core/db';
import { createRoadmap, getIssue } from '@helpwell/core/repos';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { init } from '../src/commands/init.js';
import { sync } from '../src/commands/sync.js';
import { run } from '../src/run.js';

let dir: string;
let output: string[];

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'helpwell-issues-'));
  output = [];
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.HELPWELL_DATABASE_URL;
  delete process.env.DATABASE_URL;
  delete process.env.GITHUB_TOKEN;
  // Only stdout is the JSON document; what a person would read goes to stderr.
  vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
    output.push(String(chunk));
    return true;
  });
  vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
});

afterEach(() => {
  vi.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true });
});

async function withDb<T>(fn: (db: Db) => Promise<T>): Promise<T> {
  const handle = await createDb({ url: `pglite://${join(dir, 'helpwell', 'data')}` });
  try {
    return await fn(handle.db);
  } finally {
    await handle.close();
  }
}

/** Runs one command with --json and returns what it printed as its result. */
async function json(...argv: string[]) {
  output = [];
  const { exitCode } = await run([...argv, '--json'], dir);
  const body = JSON.parse(output.join(''));
  return { exitCode, ...body };
}

describe('helpwell issues', () => {
  it('adds, nests, moves, comments, combines, merges and plans issues by key', async () => {
    await init({ cwd: dir, name: 'Acme' });
    await sync({ cwd: dir });
    await withDb((db) => createRoadmap(db, { name: 'Q1 plan', visibility: 'internal' }));

    const made = await json(
      'issues',
      'create',
      '--title',
      'AI chat spend limits and usage billing',
      '--kind',
      'feature',
      '--description',
      'Spec: https://docs.example.test/spend',
      '--status',
      'planned',
      '--due',
      '2027-01-15',
      '--estimate',
      '2 weeks',
      '--roadmap',
      'Q1 plan',
    );
    expect(made.exitCode).toBe(0);
    const key = made.result.key as string;
    expect(made.result).toMatchObject({
      kind: 'feature',
      dueOn: '2027-01-15',
      estimate: '2 weeks',
      status: { name: 'Planned' },
    });
    expect(made.result.roadmap).toMatchObject({ name: 'Q1 plan' });

    const sub = (await json('issues', 'create', '--title', 'Monthly cap', '--parent', key)).result;
    expect(sub.parent.key).toBe(key);

    const moved = await json(
      'issues',
      'update',
      sub.key,
      '--status',
      'In progress',
      '--parent',
      'none',
    );
    expect(moved.result).toMatchObject({ status: { name: 'In progress' }, parent: null });

    const commented = await json('issues', 'comment', key, '--body', 'Started the spec.');
    expect(commented.result.issue).toBe(key);

    const listed = await json('issues', 'list', '--kind', 'feature');
    expect(listed.result.map((i: { key: string }) => i.key)).toContain(key);

    const combined = await json('issues', 'combine', key, sub.key, '--title', 'Usage billing');
    expect(combined.result.subIssues).toHaveLength(2);

    const other = (await json('issues', 'create', '--title', 'Spend caps')).result;
    const kept = await json('issues', 'merge', sub.key, other.key);
    expect(kept.result.key).toBe(sub.key);

    const doomed = (await json('issues', 'create', '--title', 'Old idea')).result;
    const deleted = await json('issues', 'delete', doomed.key);
    expect(deleted.result.deleted).toEqual([doomed.id]);

    const shown = await json('issues', 'show', key);
    expect(shown.result.comments).toMatchObject([
      { author: expect.any(String), body: 'Started the spec.' },
    ]);
    expect(shown.result.parent.key).toBe(combined.result.key);

    const roadmaps = await json('issues', 'roadmaps');
    expect(roadmaps.result).toEqual([expect.objectContaining({ name: 'Q1 plan' })]);
    const planned = await json('issues', 'roadmap', other.key);
    // A merged issue answers as the one it went into.
    expect(planned.result.issue).toBe(sub.key);

    const bad = await json('issues', 'update', key, '--status', 'Shipping');
    expect(bad.exitCode).toBe(1);
    expect(JSON.stringify(bad)).toContain('Statuses:');
    await withDb(async (db) => {
      expect(await getIssue(db, key, { prefix: made.result.key.split('-')[0] })).toBeTruthy();
    });
  }, 120_000);
});
