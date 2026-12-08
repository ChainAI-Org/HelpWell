/**
 * Telling the help desk where the visitor is (pages.ts): each page and route
 * change, the trail kept until they are known, the minute refresh and leaving.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Api } from '../src/api.js';
import { type PageTracker, trackPages } from '../src/pages.js';
import { Store } from '../src/state.js';
import { flush } from './helpers/server.js';

interface Call {
  body: Record<string, unknown>;
  keepalive: boolean;
}

let calls: Call[];
let known: boolean;
let tracker: PageTracker | null;

function api(): Api {
  return new Api({
    baseUrl: '/api/helpwell',
    fetch: async (_input, init) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      calls.push({ body, keepalive: Boolean(init?.keepalive) });
      const view = body.left ? null : known ? (body.view ?? `pgv_${calls.length}`) : null;
      return new Response(JSON.stringify({ tracked: known, view }), {
        headers: { 'content-type': 'application/json' },
      });
    },
  });
}

beforeEach(() => {
  calls = [];
  known = false;
  tracker = null;
  sessionStorage.clear();
  history.replaceState(null, '', '/pricing?plan=growth#faq');
  document.title = 'Pricing';
});

afterEach(() => {
  tracker?.destroy();
});

describe('trackPages', () => {
  it('keeps the trail while the visitor is unknown and sends it once they start a chat', async () => {
    const store = new Store();
    tracker = trackPages({ api: api(), store });
    await flush(5);
    expect(calls[0]!.body).toEqual({
      url: `${location.origin}/pricing?plan=growth`,
      title: 'Pricing',
    });

    history.pushState(null, '', '/billing');
    document.title = 'Billing';
    await new Promise((resolve) => setTimeout(resolve, 200));
    await flush(5);
    expect(calls).toHaveLength(2);
    expect(calls[1]!.body).toMatchObject({
      url: `${location.origin}/billing`,
      earlier: [{ url: `${location.origin}/pricing?plan=growth`, title: 'Pricing' }],
    });

    // They send a message: HelpWell knows them now, and gets everything this tab saw.
    known = true;
    store.set({ conversationId: 'cnv_1' });
    await flush(5);
    expect(calls).toHaveLength(3);
    expect(calls[2]!.body).toMatchObject({
      url: `${location.origin}/billing`,
      earlier: [{ url: `${location.origin}/pricing?plan=growth` }],
    });
    // The billing page reported while unknown is this view, not an earlier one.
    expect((calls[2]!.body.earlier as unknown[]).length).toBe(1);
    expect(sessionStorage.getItem('helpwell:pages')).toBeNull();
  });

  it('refreshes the open page and says when they leave it', async () => {
    known = true;
    tracker = trackPages({ api: api(), store: new Store(), refreshMs: 30 });
    await flush(5);
    const view = calls[0]!.body.url ? 'pgv_1' : null;
    expect(view).toBe('pgv_1');

    await new Promise((resolve) => setTimeout(resolve, 45));
    await flush(5);
    expect(calls.some((call) => call.body.view === 'pgv_1' && !call.body.left)).toBe(true);

    window.dispatchEvent(new Event('pagehide'));
    await flush(5);
    expect(calls.at(-1)).toEqual({ body: { view: 'pgv_1', left: true }, keepalive: true });
  });

  it('reports nothing while paused for a preview state', async () => {
    known = true;
    const store = new Store();
    tracker = trackPages({ api: api(), store });
    await flush(5);
    const before = calls.length;
    tracker.pause(true);
    store.set({ conversationId: 'cnv_sample' });
    tracker.poke();
    await flush(5);
    expect(calls).toHaveLength(before);
  });
});
