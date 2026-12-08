/**
 * Session recording, as far as the open-source layer goes: a grant from the
 * support extension, checked here and handed to the widget. HelpWell never
 * records anything itself and never sees what is recorded; the recorder
 * script the grant names posts straight to the grant's endpoint.
 */

import type { RecordingGrant } from './support-extension.js';

/** The longest token a grant may carry. */
export const MAX_RECORDING_TOKEN = 4000;
/** The longest app version the widget passes on. */
export const MAX_APP_VERSION = 64;

/**
 * https, or a path on the API's own origin (never `//host`). Plain http only for a server on this
 * machine (localhost), as in local development.
 */
function recordingUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const url = value.trim();
  if (!url || url.length > 2048) return null;
  if (url.startsWith('/')) return url.startsWith('//') ? null : url;
  try {
    const parsed = new URL(url);
    const local =
      parsed.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
    if ((parsed.protocol !== 'https:' && !local) || parsed.username || parsed.password) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

/** A grant the widget may use, or null for anything else. */
export function cleanRecordingGrant(value: unknown): RecordingGrant | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  const scriptUrl = recordingUrl(raw.scriptUrl);
  const endpoint = recordingUrl(raw.endpoint);
  const token = typeof raw.token === 'string' ? raw.token.trim() : '';
  if (!scriptUrl || !endpoint) return null;
  if (!token || token.length > MAX_RECORDING_TOKEN || !/^[\x21-\x7e]+$/.test(token)) return null;
  return { scriptUrl, endpoint, token };
}

/** The host app's version as the page gave it: short, printable, or undefined. */
export function cleanAppVersion(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const version = value.trim().slice(0, MAX_APP_VERSION);
  return /^[A-Za-z0-9._+\-/]+$/.test(version) ? version : undefined;
}
