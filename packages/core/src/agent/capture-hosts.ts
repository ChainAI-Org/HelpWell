/**
 * Hosts that exist to catch other people's requests: public request bins, webhook testers,
 * out-of-band callback collectors and throwaway tunnels. Anyone can get an address on one in
 * seconds, without an account, and read whatever arrives there.
 *
 * No real app sends its users back to one of these after a sign-in, so an OAuth link that
 * does is someone trying to collect a sign-in code they should not have (consent phishing).
 * Used by probes.ts to catch such links pasted into chat, and by hosts that run their own
 * OAuth server to refuse them as redirect addresses.
 */

/** Matched as the host itself or any subdomain of it. */
const CAPTURE_DOMAINS = [
  // Request bins and webhook testers
  'webhook.site',
  'webhook.cool',
  'webhookinbox.com',
  'webhook-test.com',
  'webhooktest.net',
  'typedwebhook.tools',
  'requestbin.com',
  'requestbin.net',
  'requestbin.io',
  'requestcatcher.com',
  'requestinspector.com',
  'requestrepo.com',
  'request.bin',
  'pipedream.net',
  'beeceptor.com',
  'hookbin.com',
  'hookb.in',
  'postb.in',
  'ptsv2.com',
  'ptsv3.com',
  'mockbin.org',
  'mockbin.io',
  'httpbin.org',
  'httpdump.app',
  'smee.io',
  'hkdk.events',
  'free.beeceptor.com',
  'putsreq.com',
  'reqbin.com',
  'webhookrelay.com',
  'pinghook.dev',
  // Out-of-band callback collectors used for probing
  'burpcollaborator.net',
  'oastify.com',
  'interact.sh',
  'interactsh.com',
  'oast.fun',
  'oast.live',
  'oast.me',
  'oast.online',
  'oast.pro',
  'oast.site',
  'canarytokens.com',
  'dnslog.cn',
  'ceye.io',
  // Throwaway tunnels to someone's own machine
  'ngrok.io',
  'ngrok.app',
  'ngrok.dev',
  'ngrok-free.app',
  'ngrok-free.dev',
  'trycloudflare.com',
  'loca.lt',
  'localtunnel.me',
  'serveo.net',
  'serveousercontent.com',
  'localhost.run',
  'lhr.life',
  'lhr.rocks',
  'pinggy.io',
  'pinggy.link',
  'pinggy.online',
  'tunnelmole.net',
  'telebit.io',
  'sharedwithexpose.com',
  'zrok.io',
  'loclx.io',
  'localxpose.io',
  'devtunnels.ms',
  'bore.pub',
  'playit.gg',
];

/** Whether a host name is a request catcher or throwaway tunnel (see above). */
export function isCaptureHost(hostname: string): boolean {
  const host = hostname
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.+$/, '');
  if (!host) return false;
  return CAPTURE_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

/** Whether a host is a bare IP address that is not this computer (127.0.0.1, ::1). */
export function isRemoteIpHost(hostname: string): boolean {
  const host = hostname
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '');
  if (host === '::1' || /^127\./.test(host)) return false;
  return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(':');
}
