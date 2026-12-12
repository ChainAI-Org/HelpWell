/**
 * `helpwell init` ends by pointing at HelpWell Cloud (with a link that says it came from the CLI)
 * and, only for a person at the keyboard, asks once about tips and updates by email. Nothing is
 * sent unless they type an address.
 */

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { init } from '../src/commands/init.js';

let dir: string;
let output: string[];
let calls: { url: string; body: unknown }[];

const fakeFetch = (async (input: string | URL | Request, request: RequestInit = {}) => {
  calls.push({ url: String(input), body: JSON.parse(String(request.body ?? 'null')) });
  return new Response('{"ok":true}', { status: 200 });
}) as typeof fetch;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'helpwell-init-updates-'));
  output = [];
  calls = [];
  vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
    output.push(String(chunk));
    return true;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true });
});

describe('helpwell init and HelpWell Cloud', () => {
  it('ends with a Cloud link tagged for the CLI, and asks nothing when nobody is at the keyboard', async () => {
    const result = await init({ cwd: dir, name: 'Acme', fetch: fakeFetch });
    expect(output.join('')).toContain(
      'https://app.helpwell.ai/signup?utm_source=helpwell-oss&utm_medium=cli&utm_campaign=oss-upgrade&utm_content=init',
    );
    expect(result.updates).toBeUndefined();
    expect(calls).toHaveLength(0);
  });

  it('sends nothing when the person presses Enter', async () => {
    const ask = vi.fn(async () => '');
    const result = await init({ cwd: dir, name: 'Acme', fetch: fakeFetch, interactive: true, ask });
    expect(ask).toHaveBeenCalledTimes(1);
    expect(result.updates).toBe('skipped');
    expect(calls).toHaveLength(0);
  });

  it('signs up the address they type, once, asking again only after a typo', async () => {
    const ask = vi.fn().mockResolvedValueOnce('dev at acme').mockResolvedValueOnce('dev@acme.com');
    const result = await init({
      cwd: dir,
      name: 'Acme',
      fetch: fakeFetch,
      interactive: true,
      ask,
      version: '9.9.9',
    });
    expect(result.updates).toBe('subscribed');
    expect(calls).toEqual([
      {
        url: 'https://app.helpwell.ai/oss/updates',
        body: { email: 'dev@acme.com', source: 'cli', version: '9.9.9' },
      },
    ]);
  });

  it('takes --email without asking, and --no-updates never asks', async () => {
    const ask = vi.fn(async () => 'dev@acme.com');
    expect(
      (await init({ cwd: dir, name: 'Acme', fetch: fakeFetch, email: 'ops@acme.com', ask }))
        .updates,
    ).toBe('subscribed');
    expect(ask).not.toHaveBeenCalled();
    expect((calls[0]!.body as { email: string }).email).toBe('ops@acme.com');

    const quiet = await init({
      cwd: dir,
      name: 'Acme',
      fetch: fakeFetch,
      interactive: true,
      updates: false,
      ask,
      force: true,
    });
    expect(quiet.updates).toBeUndefined();
    expect(ask).not.toHaveBeenCalled();
    expect(calls).toHaveLength(1);
  });

  it('says nothing was sent when HelpWell cannot be reached, and still finishes', async () => {
    const down = (async () => {
      throw new Error('offline');
    }) as typeof fetch;
    const result = await init({ cwd: dir, name: 'Acme', fetch: down, email: 'dev@acme.com' });
    expect(result.updates).toBe('failed');
    expect(result.written.length).toBeGreaterThan(0);
    expect(output.join('')).toContain('nothing was sent');
  });
});
