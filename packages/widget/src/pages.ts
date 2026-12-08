/**
 * Telling the help desk where the visitor is (POST /pages).
 *
 * Each page they open is reported, a single-page app's route changes
 * included (navigation.ts). While the tab is in front of them the open page
 * is refreshed once a minute, so a teammate reads "Now on /pricing" beside
 * the conversation; closing the tab or leaving says so, as far as the browser
 * allows. The address goes without its fragment, and the server drops query
 * parameters that look like secrets before it keeps anything.
 *
 * Browsing alone never creates a contact. Until HelpWell knows the visitor
 * (they chat, sign in or fill a form) the API answers `tracked: false`, and
 * this tab keeps its trail in sessionStorage instead. The next report after
 * they become known carries that trail, so the team still sees what they
 * read before asking.
 */

import type { Api } from './api.js';
import { watchNavigation } from './navigation.js';
import type { Store } from './state.js';

export const PAGE_REFRESH_MS = 60_000;
const TRAIL_MAX = 20;
const TRAIL_KEY = 'helpwell:pages';

interface TrailEntry {
  url: string;
  title: string | null;
  at: string;
}

function here(): string {
  return location.origin + location.pathname + location.search;
}

function title(): string | null {
  const text = document.title?.trim();
  return text ? text.slice(0, 300) : null;
}

function readTrail(): TrailEntry[] {
  try {
    const raw = sessionStorage.getItem(TRAIL_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list)
      ? list.filter(
          (e): e is TrailEntry =>
            Boolean(e) && typeof e.url === 'string' && typeof e.at === 'string',
        )
      : [];
  } catch {
    return [];
  }
}

function writeTrail(list: TrailEntry[]): void {
  try {
    if (list.length) sessionStorage.setItem(TRAIL_KEY, JSON.stringify(list.slice(-TRAIL_MAX)));
    else sessionStorage.removeItem(TRAIL_KEY);
  } catch {
    // Storage may be off (a private window, a sandboxed frame): the trail is only a nicety.
  }
}

export interface PageTracker {
  /** Report the page again now: the visitor just became known (chat, sign-in). */
  poke(): void;
  /**
   * Stop reporting while the widget shows a made-up preview state (preview-states.ts), whose
   * sample conversation is nobody's; reports again when it is put back.
   */
  pause(paused: boolean): void;
  destroy(): void;
}

export function trackPages(options: { api: Api; store: Store; refreshMs?: number }): PageTracker {
  const { api, store } = options;
  let view: string | null = null;
  /** The page `view` is about, so a late answer for an earlier page is dropped. */
  let viewUrl: string | null = null;
  let destroyed = false;
  let sending = false;
  let again = false;

  let paused = false;
  /** The last answer said HelpWell knows them. */
  let tracked = false;
  /** The page is being closed (or kept in the back-forward cache): nothing until it shows again. */
  let gone = false;

  const report = async () => {
    if (destroyed || paused) return;
    if (sending) {
      again = true;
      return;
    }
    sending = true;
    const url = here();
    const at = new Date().toISOString();
    // The trail's last page may be this one, reported before they were known: it is this view.
    const trail = readTrail();
    if (trail.at(-1)?.url === url) trail.pop();
    try {
      const answer = await options.api.pages({
        url,
        title: title(),
        ...(trail.length ? { earlier: trail } : {}),
      });
      tracked = Boolean(answer?.tracked);
      if (answer?.tracked) {
        writeTrail([]);
        view = typeof answer.view === 'string' ? answer.view : null;
        viewUrl = view ? url : null;
      } else {
        view = null;
        viewUrl = null;
        const kept = readTrail();
        if (kept.at(-1)?.url !== url) writeTrail([...kept, { url, title: title(), at }]);
      }
    } catch {
      // Offline or refused: the next page or refresh tries again.
    } finally {
      sending = false;
      if (again) {
        again = false;
        void report();
      }
    }
  };

  const refresh = async () => {
    if (destroyed || paused || gone || document.visibilityState === 'hidden') return;
    // Someone HelpWell does not know is not asked about every minute: their next page is enough.
    if (!tracked) return;
    if (!view || viewUrl !== here()) return void report();
    try {
      const answer = await api.pages({ view });
      if (answer?.tracked && !answer.view) void report();
    } catch {
      // The next minute tries again.
    }
  };

  const leave = () => {
    gone = true;
    if (!view) return;
    const left = view;
    view = null;
    // keepalive lets the call outlive the page that is closing.
    void api.pages({ view: left, left: true }, { keepalive: true }).catch(() => {});
  };

  const onVisibility = () => {
    if (document.visibilityState === 'visible') void refresh();
  };
  const onPageShow = (event: PageTransitionEvent) => {
    // Back to a page from the back-forward cache: it is open again.
    if (!event.persisted) return;
    gone = false;
    void report();
  };

  const timer = setInterval(() => void refresh(), options.refreshMs ?? PAGE_REFRESH_MS);
  const stopNavigation = watchNavigation(() => void report());
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', leave);
  window.addEventListener('pageshow', onPageShow);

  // Starting a conversation or signing in is when HelpWell first knows them.
  let known = { conversationId: store.state.conversationId, identified: store.state.identified };
  const unsubscribe = store.subscribe((state) => {
    if (paused) return;
    const becameKnown =
      (state.conversationId && !known.conversationId) || (state.identified && !known.identified);
    known = { conversationId: state.conversationId, identified: state.identified };
    if (becameKnown && !view) void report();
  });

  void report();

  return {
    poke: () => void report(),
    pause(next) {
      if (paused === next) return;
      paused = next;
      // The preview's sample conversation is put back: what is real is known again.
      if (!next)
        known = { conversationId: store.state.conversationId, identified: store.state.identified };
    },
    destroy() {
      destroyed = true;
      clearInterval(timer);
      stopNavigation();
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', leave);
      window.removeEventListener('pageshow', onPageShow);
    },
  };
}
