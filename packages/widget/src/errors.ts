/**
 * Reporting the page's JavaScript errors as issues (POST /errors).
 *
 * The widget already runs on every page of the customer's app, so it can see
 * what goes wrong there: an error nobody caught, or a promise nobody handled.
 * Each one goes to the help desk, where errors that look the same become one
 * issue, counted by how often and by how many people. No session recording is
 * involved: only the message, the stack, the script and line, and the page's
 * path (never its query or fragment).
 *
 * Kept small and quiet on purpose:
 * - the same error is reported once per page load, and at most 10 a page;
 * - reports wait a moment and go together, and go on leaving the page too;
 * - errors from the widget's own code, browser extensions and cross-origin
 *   scripts the browser will not describe ("Script error.") are skipped;
 * - nothing here can throw into the page: a failed report is dropped.
 *
 * Off when `issues.captureErrors` is off in Settings.
 */

import type { Api, CapturedPageError } from './api.js';

const MAX_PER_PAGE = 10;
const SEND_AFTER_MS = 2_000;

export interface ErrorCapture {
  destroy(): void;
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

/** What a rejection's reason says, whatever it is. */
function describe(reason: unknown): { message: string | null; stack: string | null } {
  if (reason instanceof Error)
    return {
      message: text(`${reason.name}: ${reason.message}`, 1000),
      stack: text(reason.stack, 4000),
    };
  if (typeof reason === 'string') return { message: text(reason, 1000), stack: null };
  try {
    return { message: text(JSON.stringify(reason), 1000), stack: null };
  } catch {
    return { message: null, stack: null };
  }
}

/** Errors thrown by the widget itself are its own problem, not the customer's. */
function fromWidget(entry: CapturedPageError, widgetSrc: string | null): boolean {
  if (!widgetSrc) return false;
  return (entry.source ?? '').startsWith(widgetSrc) || (entry.stack ?? '').includes(widgetSrc);
}

export function captureErrors(options: {
  api: Api;
  /** The widget's own script URL, so its errors are skipped. */
  widgetSrc?: string | null;
}): ErrorCapture {
  const seen = new Set<string>();
  let queue: CapturedPageError[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  let sent = 0;

  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    if (!queue.length) return;
    const batch = queue;
    queue = [];
    options.api.errors(batch).catch(() => {
      // A report that does not arrive is dropped: never retried into a loop.
    });
  };

  const add = (entry: CapturedPageError) => {
    if (sent >= MAX_PER_PAGE) return;
    if (/^Script error\.?$/i.test(entry.message) || /ResizeObserver loop/i.test(entry.message))
      return;
    if (/(chrome|moz|safari(-web)?)-extension:\/\//i.test(`${entry.source}\n${entry.stack}`))
      return;
    if (fromWidget(entry, options.widgetSrc ?? null)) return;
    const key = `${entry.message}|${entry.source}|${entry.line}`;
    if (seen.has(key)) return;
    seen.add(key);
    sent++;
    queue.push(entry);
    if (!timer) timer = setTimeout(flush, SEND_AFTER_MS);
  };

  const path = () => location.pathname || '/';

  const onError = (event: ErrorEvent) => {
    try {
      // A resource that failed to load (an <img>) fires error without a message.
      const message = text(event.message, 1000) ?? describe(event.error).message;
      if (!message) return;
      add({
        kind: 'error',
        message,
        stack: event.error instanceof Error ? text(event.error.stack, 4000) : null,
        source: text(event.filename, 500),
        line: Number.isFinite(event.lineno) && event.lineno > 0 ? event.lineno : null,
        column: Number.isFinite(event.colno) && event.colno > 0 ? event.colno : null,
        path: path(),
      });
    } catch {
      // Reporting must never become the page's next error.
    }
  };

  const onRejection = (event: PromiseRejectionEvent) => {
    try {
      const { message, stack } = describe(event.reason);
      if (!message) return;
      add({
        kind: 'rejection',
        message: /^Uncaught/.test(message) ? message : `Unhandled rejection: ${message}`,
        stack,
        source: null,
        line: null,
        column: null,
        path: path(),
      });
    } catch {
      // As above.
    }
  };

  const onHide = () => {
    if (document.visibilityState === 'hidden') flush();
  };

  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onRejection);
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', flush);

  return {
    destroy() {
      flush();
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
    },
  };
}
