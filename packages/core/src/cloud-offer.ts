/**
 * HelpWell Cloud, as the open source build points to it: the links that say where a click came
 * from, and the one optional request that asks HelpWell for tips and updates by email.
 *
 * Nothing here runs by itself. A link is followed only when someone clicks it, and
 * `subscribeToUpdates` is called only after a person typed their address and asked for the
 * emails (in `helpwell init` or on the dashboard's Get set up page). It sends that address and
 * where it was typed, nothing else about the install.
 */

/** Where HelpWell Cloud lives. */
export const CLOUD_APP_URL = 'https://app.helpwell.ai';
export const CLOUD_SITE_URL = 'https://helpwell.ai';

/** Where the opt-in goes: a public, rate-limited endpoint on HelpWell Cloud. */
export const UPDATES_ENDPOINT = `${CLOUD_APP_URL}/oss/updates`;

/** Where in the open source build a Cloud link sits, for `utm_medium`. */
export type CloudLinkPlace =
  | 'dashboard-rail'
  | 'dashboard-preview'
  | 'dashboard-home'
  | 'dashboard-settings'
  | 'dashboard-conversation'
  | 'dashboard-contacts'
  | 'cli'
  | 'readme';

/**
 * A link to HelpWell Cloud that says it came from the open source build: `utm_source=helpwell-oss`,
 * the place as `utm_medium`, and what it was about (a feature) as `utm_content`. Cloud's sign-up
 * page keeps these with the new workspace, so a trial can be traced back to the install.
 */
export function cloudLink(
  target: 'trial' | 'pricing' | 'site',
  place: CloudLinkPlace,
  content?: string,
): string {
  const url = new URL(
    target === 'trial'
      ? `${CLOUD_APP_URL}/signup`
      : target === 'pricing'
        ? `${CLOUD_SITE_URL}/pricing`
        : `${CLOUD_SITE_URL}/`,
  );
  url.searchParams.set('utm_source', 'helpwell-oss');
  url.searchParams.set('utm_medium', place);
  url.searchParams.set('utm_campaign', 'oss-upgrade');
  if (content) url.searchParams.set('utm_content', content);
  return url.toString();
}

/** An email address worth sending: one @, a dot in the domain, no spaces, at most 254 characters. */
export function plausibleEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export interface SubscribeOptions {
  email: string;
  /** Where the person asked: the CLI's `init` or the dashboard. */
  source: 'cli' | 'dashboard';
  /** The open source version, so HelpWell knows which release they started on. */
  version?: string;
  fetch?: typeof fetch;
  endpoint?: string;
  /** Give up after this long. Default 8 seconds: nobody waits on a newsletter. */
  timeoutMs?: number;
}

export type SubscribeResult =
  | { ok: true }
  | { ok: false; reason: 'invalid' | 'rate_limited' | 'unavailable' };

/**
 * Ask HelpWell for tips and updates by email. Call it only for a person who typed their address
 * and said yes. It never throws: a failure is a result the caller can mention and move past.
 */
export async function subscribeToUpdates(options: SubscribeOptions): Promise<SubscribeResult> {
  const email = options.email.trim();
  if (!plausibleEmail(email)) return { ok: false, reason: 'invalid' };
  const send = options.fetch ?? globalThis.fetch;
  try {
    const response = await send(options.endpoint ?? UPDATES_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        email,
        source: options.source,
        ...(options.version ? { version: options.version } : {}),
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(options.timeoutMs ?? 8000),
    });
    if (response.ok) return { ok: true };
    if (response.status === 429) return { ok: false, reason: 'rate_limited' };
    if (response.status === 400) return { ok: false, reason: 'invalid' };
    return { ok: false, reason: 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
