/**
 * Session recording, when a support extension records visits.
 *
 * The widget records nothing itself. It asks `GET /recording` whether this
 * visit should be recorded; a grant names a script, an endpoint and a token,
 * all the extension's. The script is loaded once and handed the endpoint and
 * token, and from then on it sends what it records straight to the endpoint.
 * Asked again when the visitor starts a conversation or is identified, even
 * while recording: an extension may keep an anonymous visit in the browser
 * until then, or tie the recording to the person, and its script takes the
 * new grant in place of the old. Also asked on a new page while nothing is
 * recording yet. Never in a dashboard preview.
 *
 * The script is expected to define `window.HelpWellRecorder` with `start`,
 * and optionally `page` (the route changed) and `stop`.
 */

import type { Api } from './api.js';
import { visitParams } from './engage/visit.js';
import { browserId } from './proactive.js';
import type { Store } from './state.js';

export interface RecordingGrant {
  scriptUrl: string;
  endpoint: string;
  token: string;
}

/** What a recorder script provides. */
export interface RecorderGlobal {
  start(options: { endpoint: string; token: string; appVersion?: string }): void;
  page?(): void;
  stop?(): void;
}

declare global {
  interface Window {
    HelpWellRecorder?: RecorderGlobal;
  }
}

export interface Recording {
  /** The page changed: tell a running recorder, or ask again. */
  page(): void;
  destroy(): void;
}

/** The API's own origin, for a grant that gave a path. */
function apiOrigin(apiUrl: string): string {
  try {
    return new URL(apiUrl, location.href).origin;
  } catch {
    return location.origin;
  }
}

/**
 * A grant URL made absolute: https, a path on the API's origin, or plain http on this machine
 * (local development). Null for anything else.
 */
export function grantUrl(value: unknown, apiUrl: string): string | null {
  if (typeof value !== 'string' || !value) return null;
  if (value.startsWith('/') && !value.startsWith('//')) return apiOrigin(apiUrl) + value;
  try {
    const url = new URL(value);
    const local =
      url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    return url.protocol === 'https:' || local ? url.href : null;
  } catch {
    return null;
  }
}

/** Loads the recorder once. A page that already has one (it bundled it itself) loads nothing. */
function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.HelpWellRecorder) return resolve();
    const existing = [
      ...document.querySelectorAll<HTMLScriptElement>('script[data-helpwell-recorder]'),
    ].find((script) => script.dataset.helpwellRecorder === src);
    const script = existing ?? document.createElement('script');
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener('error', () => reject(new Error('recorder did not load')), {
      once: true,
    });
    if (!existing) {
      script.src = src;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.dataset.helpwellRecorder = src;
      document.head.appendChild(script);
    }
  });
}

export function mountRecording(options: {
  api: Api;
  apiUrl: string;
  store: Store;
  appVersion?: string;
}): Recording {
  const { api, apiUrl, store, appVersion } = options;
  let running = false;
  let asking = false;
  let destroyed = false;
  let lastConversation = store.state.conversationId;
  let lastIdentified = store.state.identified;

  /** `again`: the visitor started a conversation or signed in, so a running recorder may change. */
  // A sign-in or a new conversation that lands while a grant is still on its way (the recorder
  // script is loading) is not lost: asked again as soon as that one is done.
  let askAgain = false;
  const ask = async (again = false) => {
    if (destroyed || (running && !again)) return;
    if (asking) {
      if (again) askAgain = true;
      return;
    }
    asking = true;
    try {
      const query = visitParams();
      query.set('anon', browserId());
      if (appVersion) query.set('version', appVersion);
      const answer = await api.recording(query);
      const grant = answer?.recording;
      if (!grant || destroyed) return;
      const scriptUrl = grantUrl(grant.scriptUrl, apiUrl);
      const endpoint = grantUrl(grant.endpoint, apiUrl);
      if (!scriptUrl || !endpoint || typeof grant.token !== 'string' || !grant.token) return;
      await loadScript(scriptUrl);
      if (destroyed || !window.HelpWellRecorder) return;
      window.HelpWellRecorder.start({
        endpoint,
        token: grant.token,
        ...(appVersion ? { appVersion } : {}),
      });
      running = true;
    } catch {
      // Recording is never worth a broken page: nothing is recorded.
    } finally {
      asking = false;
      if (askAgain && !destroyed) {
        askAgain = false;
        void ask(true);
      }
    }
  };

  const unsubscribe = store.subscribe((state) => {
    const started = state.conversationId && state.conversationId !== lastConversation;
    const signedIn = state.identified && !lastIdentified;
    lastConversation = state.conversationId;
    lastIdentified = state.identified;
    if (started || signedIn) void ask(true);
  });

  void ask();

  return {
    page() {
      if (running) window.HelpWellRecorder?.page?.();
      else void ask();
    },
    destroy() {
      destroyed = true;
      unsubscribe();
      if (running) window.HelpWellRecorder?.stop?.();
      running = false;
    },
  };
}
