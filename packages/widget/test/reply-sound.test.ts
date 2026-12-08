/**
 * The sound a person's reply plays in the chat, when the support extension's
 * presence names one. The agent's own answers, and replies already on screen,
 * stay silent.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

const played = vi.hoisted(() => [] as string[]);
vi.mock('@helpwell/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@helpwell/ui')>()),
  playAlertSound: (sound: string) => played.push(sound),
}));

import type { WidgetConfig } from '../src/api.js';
import { IDLE_POLL_MS } from '../src/live.js';
import { flush, mountWidget, unmount } from './helpers/mount.js';

afterEach(() => {
  unmount();
  vi.useRealTimers();
  played.length = 0;
});

const live = { support: { human: true, typing: true, presence: true } } as Partial<WidgetConfig>;

const message = (id: string, role: string, body: string, at: string) => ({
  id,
  role,
  body,
  citations: [],
  feedback: null,
  createdAt: at,
});
const first = [
  message('msg_1', 'customer', 'Can someone call me?', '2026-09-01T10:00:00.000Z'),
  message('msg_2', 'agent', 'Someone from the team will look at this.', '2026-09-01T10:00:01.000Z'),
];
const thread = (messages: unknown[], mode = 'human') => ({
  id: 'cnv_1',
  status: 'unresolved',
  mode,
  messages,
});

async function chatWith(presence: Record<string, unknown>, mode = 'human') {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['setTimeout', 'clearTimeout'] });
  const w = await mountWidget({
    config: live,
    routes: {
      'GET /conversations/cnv_1': thread(first, mode),
      'GET /conversations/cnv_1/presence': presence,
    },
  });
  w.widget.open({ name: 'chat', conversationId: 'cnv_1' });
  await flush(30);
  return w;
}

describe('reply sound', () => {
  it('plays the chosen sound once when a teammate replies, never for what was there', async () => {
    const w = await chatWith({ typing: null, replySound: 'pop' });
    expect(played).toEqual([]);
    w.server.set(
      'GET /conversations/cnv_1',
      thread([...first, message('msg_3', 'human', 'Calling now.', '2026-09-01T10:01:00.000Z')]),
    );
    await vi.advanceTimersByTimeAsync(IDLE_POLL_MS + 100);
    expect(played).toEqual(['pop']);
    // The next poll brings nothing new: silent.
    await vi.advanceTimersByTimeAsync(IDLE_POLL_MS + 100);
    expect(played).toEqual(['pop']);
  });

  it('is silent without a sound, with one it does not know, and for the agent', async () => {
    for (const presence of [{ typing: null }, { typing: null, replySound: 'airhorn' }]) {
      const w = await chatWith(presence);
      w.server.set(
        'GET /conversations/cnv_1',
        thread([...first, message('msg_3', 'human', 'Hi.', '2026-09-01T10:01:00.000Z')]),
      );
      await vi.advanceTimersByTimeAsync(IDLE_POLL_MS + 100);
      vi.useRealTimers();
      unmount();
    }
    const w = await chatWith({ typing: null, replySound: 'pop' });
    w.server.set(
      'GET /conversations/cnv_1',
      thread([...first, message('msg_3', 'agent', 'More detail.', '2026-09-01T10:01:00.000Z')]),
    );
    await vi.advanceTimersByTimeAsync(IDLE_POLL_MS + 100);
    expect(played).toEqual([]);
  });
});
