/**
 * Session recording in the widget: asked only when the support extension
 * records visits, never in a preview, the grant's script loaded once and
 * started with the grant's endpoint and token, asked again when a visitor
 * starts a conversation, and nothing at all when the answer is no.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WidgetConfig } from '../src/api.js';
import { grantUrl } from '../src/recording.js';
import { flush, mountWidget, unmount } from './helpers/mount.js';

afterEach(() => {
  unmount();
  delete window.HelpWellRecorder;
  vi.restoreAllMocks();
});

const recordingOn = { support: { human: true, recording: true } } as Partial<WidgetConfig>;
const grant = {
  scriptUrl: '/replay/recorder.js',
  endpoint: 'https://app.example.com/replay/ingest',
  token: 'tok.abc',
};

function asked(calls: { path: string }[]) {
  return calls.filter((call) => call.path.startsWith('/recording'));
}

/** The test DOM runs no fetched scripts: a recorder the page already has stands in. */
function fakeRecorder() {
  const recorder = { start: vi.fn(), page: vi.fn(), stop: vi.fn() };
  window.HelpWellRecorder = recorder;
  return recorder;
}

describe('session recording', () => {
  it('never asks without an extension that records', async () => {
    const w = await mountWidget({ config: { support: { human: true } } as Partial<WidgetConfig> });
    await flush(5);
    expect(asked(w.server.calls)).toHaveLength(0);
  });

  it('never asks in a dashboard preview', async () => {
    const w = await mountWidget(
      { config: recordingOn, routes: { 'GET /recording': { recording: grant } } },
      { preview: true },
    );
    await flush(5);
    expect(asked(w.server.calls)).toHaveLength(0);
  });

  it('adds the granted script to the page', async () => {
    await mountWidget({ config: recordingOn, routes: { 'GET /recording': { recording: grant } } });
    await flush(5);
    const scripts = document.head.querySelectorAll<HTMLScriptElement>(
      'script[data-helpwell-recorder]',
    );
    expect(scripts).toHaveLength(1);
    expect(scripts[0]!.src).toBe(`${location.origin}/replay/recorder.js`);
  });

  it('starts the recorder with the endpoint, token and app version, then follows routes', async () => {
    const { start, page } = fakeRecorder();
    const w = await mountWidget(
      { config: recordingOn, routes: { 'GET /recording': { recording: grant } } },
      { appVersion: '2.4.1' },
    );
    await flush(5);
    const calls = asked(w.server.calls);
    expect(calls).toHaveLength(1);
    const query = new URLSearchParams(calls[0]!.path.split('?')[1]);
    expect(query.get('path')).toBe('/');
    expect(query.get('version')).toBe('2.4.1');
    expect(query.get('anon')).toMatch(/^[A-Za-z0-9_-]{8,64}$/);

    expect(start).toHaveBeenCalledWith({
      endpoint: grant.endpoint,
      token: grant.token,
      appVersion: '2.4.1',
    });

    // A new route tells the running recorder, and asks nothing more.
    history.pushState({}, '', '/billing');
    await flush(20);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(page).toHaveBeenCalled();
    expect(asked(w.server.calls)).toHaveLength(1);
  });

  it('records nothing when the answer is no, and asks again once a conversation starts', async () => {
    const w = await mountWidget({
      config: recordingOn,
      routes: { 'GET /recording': { recording: null } },
    });
    await flush(5);
    expect(asked(w.server.calls)).toHaveLength(1);
    expect(document.head.querySelector('script[data-helpwell-recorder]')).toBeNull();

    const { start } = fakeRecorder();
    w.server.set('GET /recording', { recording: grant });
    w.widget.store.set({ conversationId: 'conv_1' });
    await flush(5);
    expect(asked(w.server.calls)).toHaveLength(2);
    expect(start).toHaveBeenCalledOnce();
  });

  it('asks again while recording once a conversation starts, and hands the recorder the new grant', async () => {
    const { start } = fakeRecorder();
    const w = await mountWidget({
      config: recordingOn,
      routes: { 'GET /recording': { recording: grant } },
    });
    await flush(5);
    expect(start).toHaveBeenCalledOnce();

    w.server.set('GET /recording', { recording: { ...grant, token: 'tok.chat' } });
    w.widget.store.set({ conversationId: 'conv_1' });
    await flush(5);
    expect(asked(w.server.calls)).toHaveLength(2);
    expect(start).toHaveBeenCalledTimes(2);
    expect(start.mock.calls[1]![0]).toMatchObject({ token: 'tok.chat' });
  });

  it('asks again for a sign-in that lands while the first grant is still on its way', async () => {
    const { start } = fakeRecorder();
    const w = await mountWidget({
      config: recordingOn,
      routes: { 'GET /recording': { recording: grant } },
    });
    // The app identifies its user a moment after the widget mounts, before the grant is back.
    w.server.set('GET /recording', { recording: { ...grant, token: 'tok.known' } });
    w.widget.store.set({ identified: true });
    await flush(10);
    expect(asked(w.server.calls)).toHaveLength(2);
    expect(start.mock.calls.at(-1)![0]).toMatchObject({ token: 'tok.known' });
  });

  it('refuses a grant that is not https or a path on the API origin', () => {
    expect(grantUrl('http://evil.example/r.js', '/api/helpwell')).toBeNull();
    expect(grantUrl('http://localhost:3210/r.js', '/api/helpwell')).toBe(
      'http://localhost:3210/r.js',
    );
    expect(grantUrl('//evil.example/r.js', '/api/helpwell')).toBeNull();
    expect(grantUrl('javascript:alert(1)', '/api/helpwell')).toBeNull();
    expect(grantUrl('/r.js', 'https://help.example.com/api/helpwell')).toBe(
      'https://help.example.com/r.js',
    );
    expect(grantUrl('https://app.example.com/r.js', '/api')).toBe('https://app.example.com/r.js');
  });
});
