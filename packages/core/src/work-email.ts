/**
 * "Require work email": the email card and the pre-chat form turn away free
 * mailbox providers (gmail.com, outlook.com…) and throwaway addresses
 * (mailinator.com…), the way a B2B sign-up form does. A plain list lookup on
 * the domain: no network call, nothing to pay for, and the same answer on the
 * server as in the widget (the widget carries a copy of these lists for an
 * instant answer; a test keeps the two equal). The server's answer is the one
 * that counts.
 */

/** Free mailbox providers: anyone can open one, so they say nothing about a company. */
export const FREE_EMAIL_DOMAINS: readonly string[] = [
  'aol.com',
  'gmail.com',
  'googlemail.com',
  'gmx.com',
  'gmx.de',
  'gmx.net',
  'hey.com',
  'hotmail.co.uk',
  'hotmail.com',
  'hotmail.fr',
  'icloud.com',
  'inbox.com',
  'live.com',
  'mac.com',
  'mail.com',
  'mail.ru',
  'me.com',
  'msn.com',
  'outlook.com',
  'pm.me',
  'proton.me',
  'protonmail.com',
  'qq.com',
  'rocketmail.com',
  'tutanota.com',
  'web.de',
  'yahoo.co.uk',
  'yahoo.com',
  'yahoo.fr',
  'yandex.com',
  'yandex.ru',
  'ymail.com',
  'zoho.com',
];

/** Throwaway inbox services: an address that stops working in minutes. */
export const DISPOSABLE_EMAIL_DOMAINS: readonly string[] = [
  '10minutemail.com',
  'dispostable.com',
  'emailondeck.com',
  'fakeinbox.com',
  'getairmail.com',
  'getnada.com',
  'guerrillamail.com',
  'guerrillamail.net',
  'maildrop.cc',
  'mailinator.com',
  'mailnesia.com',
  'mintemail.com',
  'mohmal.com',
  'sharklasers.com',
  'spamgourmet.com',
  'temp-mail.org',
  'tempmail.com',
  'tempmailo.com',
  'throwawaymail.com',
  'trashmail.com',
  'yopmail.com',
];

const FREE = new Set(FREE_EMAIL_DOMAINS);
const DISPOSABLE = new Set(DISPOSABLE_EMAIL_DOMAINS);

/** Why an address is not a work address, or null when it is one (or is not an address at all). */
export function workEmailProblem(email: string): 'free' | 'disposable' | null {
  const domain = email.trim().toLowerCase().split('@')[1]?.replace(/\.$/, '') ?? '';
  if (!domain) return null;
  if (DISPOSABLE.has(domain)) return 'disposable';
  if (FREE.has(domain)) return 'free';
  return null;
}

/** What the visitor reads when the card turns their address away. */
export const WORK_EMAIL_MESSAGE =
  'Please use your work email. Free and throwaway addresses are not accepted here.';
