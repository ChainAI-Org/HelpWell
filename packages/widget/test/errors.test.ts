/**
 * Reporting the page's JavaScript errors (errors.ts): batched, once per error
 * per page, at most ten, and never the widget's own, an extension's or a
 * cross-origin "Script error.".
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Api } from '../src/api.js';
import { captureErrors, type ErrorCapture } from '../src/errors.js';

let batches: Record<string, unknown>[][];
let capture: ErrorCapture | null;

function api(): Api {
  return new Api({
    baseUrl: '/api/helpwell',
    fetch: async (_input, init) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as { errors: Record<string, unknown>[] };
      batches.push(body.errors);
      return new Response(JSON.stringify({ kept: body.errors.length }), {
        headers: { 'content-type': 'application/json' },
      });
    },
  });
}

function throwOnPage(
  message: string,
  filename = 'https://app.example/assets/app.js',
  error?: Error,
) {
  window.dispatchEvent(new ErrorEvent('error', { message, filename, lineno: 12, colno: 4, error }));
}

beforeEach(() => {
  vi.useFakeTimers();
  batches = [];
  capture = null;
  history.replaceState(null, '', '/checkout?coupon=SPRING#pay');
});

afterEach(() => {
  capture?.destroy();
  vi.useRealTimers();
});

describe('captureErrors', () => {
  it('sends the page’s errors together, once each, with the path only', async () => {
    capture = captureErrors({ api: api(), widgetSrc: 'https://app.example/api/helpwell' });
    const error = new TypeError('total is undefined');
    throwOnPage('Uncaught TypeError: total is undefined', undefined, error);
    throwOnPage('Uncaught TypeError: total is undefined', undefined, error);
    window.dispatchEvent(
      Object.assign(new Event('unhandledrejection'), {
        reason: new Error('Payment API down'),
        promise: Promise.resolve(),
      }),
    );
    expect(batches).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(2_100);
    expect(batches).toHaveLength(1);
    const [first, second] = batches[0]!;
    expect(batches[0]).toHaveLength(2);
    expect(first).toMatchObject({
      kind: 'error',
      message: 'Uncaught TypeError: total is undefined',
      source: 'https://app.example/assets/app.js',
      line: 12,
      column: 4,
      path: '/checkout',
    });
    expect(String(first!.stack)).toContain('total is undefined');
    expect(second).toMatchObject({
      kind: 'rejection',
      message: 'Unhandled rejection: Error: Payment API down',
    });
  });

  it('skips noise and the widget’s own errors', async () => {
    capture = captureErrors({ api: api(), widgetSrc: 'https://app.example/api/helpwell' });
    throwOnPage('Script error.');
    throwOnPage('ResizeObserver loop completed with undelivered notifications.');
    throwOnPage('Boom', 'chrome-extension://abc/content.js');
    throwOnPage('Widget bug', 'https://app.example/api/helpwell/widget.js');
    await vi.advanceTimersByTimeAsync(2_100);
    expect(batches).toHaveLength(0);
  });

  it('reports at most ten a page, and sends what is waiting when the page hides', async () => {
    capture = captureErrors({ api: api() });
    for (let i = 0; i < 15; i++) throwOnPage(`Error number ${i}`);
    window.dispatchEvent(new Event('pagehide'));
    await vi.advanceTimersByTimeAsync(0);
    expect(batches).toHaveLength(1);
    expect(batches[0]).toHaveLength(10);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(batches).toHaveLength(1);
  });

  it('stops listening once destroyed', async () => {
    capture = captureErrors({ api: api() });
    capture.destroy();
    capture = null;
    throwOnPage('After');
    await vi.advanceTimersByTimeAsync(3_000);
    expect(batches).toHaveLength(0);
  });
});
