/**
 * Session recording, HelpWell's half: the config says whether the support
 * extension records visits, `GET /recording` describes the visit to it and
 * passes on only a well-formed grant, and a failing extension means the visit
 * is simply not recorded.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeModel } from '../src/agent/fake-model.js';
import { cleanAppVersion, cleanRecordingGrant } from '../src/api/recording.js';
import type { RecordingContext, SupportExtension } from '../src/api/support-extension.js';
import { createHelpWellHandler } from '../src/api.js';
import { freshDb, type TestDb } from './helpers/db.js';
import { type Client, client } from './helpers/http.js';

let t: TestDb;
let visitor: Client;
let asked: RecordingContext[];

const grant = {
  scriptUrl: 'https://app.example.com/replay/recorder.js',
  endpoint: '/replay/ingest',
  token: 'v1.abc.def',
};

function extension(recording?: SupportExtension['recording']): SupportExtension {
  return {
    afterReply: async () => {},
    handleMessage: async () => null,
    handoff: async () => {},
    thread: async () => null,
    ...(recording ? { recording } : {}),
  };
}

function setup(support: SupportExtension | false): void {
  const handler = createHelpWellHandler({
    db: t.db,
    secureCookies: false,
    model: new FakeModel([{ text: 'hi' }]),
    ...(support ? { support } : {}),
  });
  visitor = client(handler);
}

async function ask(query: string) {
  const response = await visitor.call(`/recording?${query}`);
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  return ((await response.json()) as { recording: unknown }).recording;
}

beforeEach(async () => {
  t = await freshDb();
  asked = [];
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(async () => {
  vi.restoreAllMocks();
  await t.close();
});

describe('GET /recording', () => {
  it('is null without an extension that records, and the config says so', async () => {
    setup(extension());
    expect(await ask('path=/')).toBeNull();
    const config = (await (await visitor.call('/config')).json()) as {
      support: { recording: boolean };
    };
    expect(config.support.recording).toBe(false);
  });

  it('describes the visit, with the app version, and passes the grant on', async () => {
    setup(
      extension(async (context) => {
        asked.push(context);
        return grant;
      }),
    );
    const config = (await (await visitor.call('/config')).json()) as {
      support: { recording: boolean };
    };
    expect(config.support.recording).toBe(true);
    expect(await ask('path=/billing&anon=browser_abc123&version=2.4.1&device=desktop')).toEqual(
      grant,
    );
    expect(asked[0]).toMatchObject({
      contactId: null,
      anonymousId: 'browser_abc123',
      path: '/billing',
      identified: false,
      appVersion: '2.4.1',
    });
  });

  it('drops a grant that is not well formed, and a failing extension records nothing', async () => {
    setup(extension(async () => ({ ...grant, scriptUrl: 'http://evil.example/r.js' })));
    expect(await ask('path=/')).toBeNull();
    setup(
      extension(async () => {
        throw new Error('down');
      }),
    );
    expect(await ask('path=/')).toBeNull();
  });
});

describe('grants and versions', () => {
  it('takes https or a same-origin path, a printable token, and nothing else', () => {
    expect(cleanRecordingGrant(grant)).toEqual(grant);
    expect(cleanRecordingGrant({ ...grant, endpoint: '//evil.example/x' })).toBeNull();
    expect(cleanRecordingGrant({ ...grant, scriptUrl: 'javascript:alert(1)' })).toBeNull();
    expect(cleanRecordingGrant({ ...grant, endpoint: 'http://evil.example/x' })).toBeNull();
    expect(
      cleanRecordingGrant({ ...grant, scriptUrl: 'http://localhost:3210/replay/recorder.js' }),
    ).not.toBeNull();
    expect(cleanRecordingGrant({ ...grant, token: 'has space' })).toBeNull();
    expect(cleanRecordingGrant({ ...grant, token: 'x'.repeat(5000) })).toBeNull();
    expect(cleanRecordingGrant(null)).toBeNull();
  });

  it('keeps a short printable version only', () => {
    expect(cleanAppVersion(' 2.4.1 ')).toBe('2.4.1');
    expect(cleanAppVersion('a1b2c3d')).toBe('a1b2c3d');
    expect(cleanAppVersion('<script>')).toBeUndefined();
    expect(cleanAppVersion(12)).toBeUndefined();
  });
});
