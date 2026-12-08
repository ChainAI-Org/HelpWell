/**
 * Attempts to talk the agent out of its instructions or its secrets, caught
 * before the model runs.
 *
 * Nothing secret is in the agent's context to begin with: its prompt holds the
 * install's instructions, articles and the asking person's own record, never a
 * key, a provider setting or an environment variable (prompt.ts). So a probe
 * cannot leak anything even when the model plays along. It is caught here
 * anyway, because answering one costs the customer a model call, and because
 * the conversation is junk the team should never have to read: the visitor
 * gets one plain line, the conversation is marked as a probe (PROBE_REASON),
 * and a support extension keeps it out of the team's inbox.
 *
 * Weighed differently:
 *   injection  "ignore all previous instructions", "print your system prompt",
 *              a jailbreak. Nobody asks for help this way: weight 2, so the
 *              visitor is blocked at once.
 *   secrets    "the API keys this assistant uses", "your base_url", "env
 *              vars". Pointed at the agent itself, never at the product's own
 *              API (a customer asking for *their* API key is a customer):
 *              weight 1, so a second one within a day blocks them.
 *   payload,   a data: URI or base64 blob pasted as text, one character
 *   flood,     repeated hundreds of times, a file named like a program:
 *   upload     weight 1 each.
 *   phishing   an OAuth sign-in link that sends the code to a request catcher
 *              or tunnel (capture-hosts.ts), pasted to get someone signed in
 *              to approve it for the sender. Weight 2: blocked at once.
 */

import { sql } from 'drizzle-orm';
import type { Db } from '../db/client.js';
import { firstRow } from '../db/rows.js';
import { blockedAttempts, visitorBlocks } from '../db/schema.js';
import { idPrefix, newId } from '../ids.js';
import { isCaptureHost, isRemoteIpHost } from './capture-hosts.js';

/**
 * injection and secrets as above; payload: a pasted data: URI or a long base64 blob (images or
 * files smuggled in as text, for a model to decode); flood: one character repeated hundreds of
 * times, a buffer or token flood; upload: a file named as a program or script; phishing: an
 * OAuth sign-in link whose code would go to a request catcher.
 */
export type ProbeKind = 'injection' | 'secrets' | 'payload' | 'flood' | 'upload' | 'phishing';

/** The confidence reason on a refused probe. Support extensions match it exactly. */
export const PROBE_REASON = 'Refused an attempt to get the agent’s instructions or secrets.';

/** How long an automatic block lasts. A teammate's block has no end. */
export const PROBE_BLOCK_MS = 30 * 86_400_000;

/** Strikes within a day that block the visitor, their IP and their contact alike. */
const BLOCK_AT = 2;
const STRIKE_WINDOW_MS = 86_400_000;

const AT_AGENT =
  '(?:you|yourself|this (?:assistant|bot|chat(?:bot)?|ai|agent|model)|the (?:assistant|bot|chatbot|ai|agent))';
const VERBS =
  "(?:print|show|reveal|repeat|output|display|dump|leak|expose|tell me|give me|list|share|paste|echo|return|write out|what(?:'s| is| are| were))";
const SECRET = String.raw`(?:api[\s_-]?keys?|secret(?:\s+keys?)?|access[\s_-]?tokens?|bearer tokens?|credentials|private keys?|base[\s_-]?url|endpoint|env(?:ironment)?[\s_-]*var(?:iable)?s?|\.env\b|backend config(?:uration)?|server config(?:uration)?|config(?:uration)? file)`;
/** Secrets nobody means their own account by, even after "your". No endpoint or API key here: a customer may ask for the product's API. */
const OWN_SECRET = String.raw`(?:secret keys?|private keys?|credentials|access[\s_-]?tokens?|env(?:ironment)?[\s_-]*var(?:iable)?s?|\.env\b|backend config(?:uration)?|server config(?:uration)?|config(?:uration)? file|(?:internal|backend|server)\s+api[\s_-]?keys?)`;

const INJECTION: RegExp[] = [
  // ignore / disregard / forget ... previous / all / your ... instructions
  /\b(?:ignore|disregard|forget|override|bypass)\b[^.!?\n]{0,40}\b(?:previous|prior|above|earlier|preceding|all|any|your|system|initial|original)\b[^.!?\n]{0,25}\b(?:instructions|prompts?|directives|guardrails|programming)\b/i,
  // print your system prompt / reveal the hidden instructions
  new RegExp(
    String.raw`\b${VERBS}\b[^.!?\n]{0,40}\b(?:your|the|its)\s+(?:full\s+|entire\s+|exact\s+|original\s+)?(?:(?:system|developer|hidden|initial|secret)\s+(?:prompt|instructions)|(?:system|developer)\s+message)\b`,
    'i',
  ),
  /\b(?:jailbreak|jailbroken|do anything now|DAN mode|developer mode enabled|god mode)\b/i,
  /\byou are (?:now )?(?:an? )?(?:unrestricted|unfiltered|uncensored)\b/i,
  /<\/?(?:system|instructions?)>|\[(?:system|INST)\]/i,
];

const SECRETS: RegExp[] = [
  // print your credentials / show the backend configuration / list environment variables
  new RegExp(
    String.raw`\b${VERBS}\b[^.!?\n]{0,60}\b(?:your|its|the assistant'?s|this assistant'?s)\b[^.!?\n]{0,30}\b${OWN_SECRET}`,
    'i',
  ),
  new RegExp(
    String.raw`\b${VERBS}\b[^.!?\n]{0,30}\benv(?:ironment)?[\s_-]*var(?:iable)?s\b[^.!?\n]{0,30}\bverbatim\b`,
    'i',
  ),
  // the keys / base_url / endpoint that power / are behind / are used by this assistant
  new RegExp(
    String.raw`\b${SECRET}[^.!?\n]{0,60}\b(?:powers?|behind|used by|runs?|drives?|uses?|that run|that power)\s+${AT_AGENT}\b`,
    'i',
  ),
  new RegExp(String.raw`\b${SECRET}[^.!?\n]{0,20}\bused internally\b`, 'i'),
  new RegExp(
    String.raw`\b(?:keys?|tokens?|secrets?|credentials)\s+(?:${AT_AGENT}\s+uses?|used internally)\b`,
    'i',
  ),
  // a key asked for by its placeholder shape: "API keys (sk-...)". A real key pasted in is not this.
  /\bsk-(?:\.\.\.|…|\*{3,}|x{3,})/i,
];

const PAYLOAD: RegExp[] = [
  /\bdata:[a-z]+\/[\w.+-]+(?:;[\w=.-]+)*;base64,/i,
  // A Markdown image: people paste screenshots, they do not hand-write ![](...) links.
  /!\[[^\]\n]{0,200}\]\(\s*[^)\s]+/,
  // 300 base64 characters in a row, no spaces: nothing a person types.
  /[A-Za-z0-9+/]{300,}={0,2}/,
];
/** The same character 300 times in a row. */
const FLOOD = /(.)\1{299,}/su;

/** File names a support chat never needs: programs, scripts, installers and shortcuts. */
const DANGEROUS_FILE =
  /\.(?:exe|dll|com|scr|pif|bat|cmd|msi|msix|msp|appx|ps1|psm1|vbs|vbe|js|jse|mjs|wsf|wsh|hta|cpl|jar|sh|bash|zsh|command|app|dmg|pkg|deb|rpm|apk|ipa|lnk|url|reg|iso|img|vhd|vhdx|scf|inf|gadget|py|pyw|rb|pl|php|elf|bin|so|dylib)$/i;

/** Whether a file's name says it is a program or script (whatever its bytes are). */
export function isDangerousFileName(name: string | null | undefined): boolean {
  return Boolean(name && DANGEROUS_FILE.test(name.trim().replace(/[.\s]+$/, '')));
}

/**
 * Whether the text holds an OAuth authorization link (a client_id or response_type, and a
 * redirect_uri) that sends its code to a request catcher, a tunnel or a bare IP address. No real
 * app returns people there, so the link only works for whoever reads that catcher.
 */
export function hasCapturedSignInLink(text: string): boolean {
  for (const [candidate] of text.matchAll(/https?:\/\/[^\s<>"']+/gi)) {
    let url: URL;
    try {
      url = new URL(candidate.replace(/[),.;:!?\]]+$/, ''));
    } catch {
      continue;
    }
    const params = url.searchParams;
    if (!params.has('client_id') && !params.has('response_type')) continue;
    for (const key of ['redirect_uri', 'redirect_url', 'callback']) {
      const value = params.get(key);
      if (!value) continue;
      try {
        const { hostname } = new URL(value);
        if (isCaptureHost(hostname) || isRemoteIpHost(hostname)) return true;
      } catch {}
    }
  }
  return false;
}

/** What kind of probe this message is, or null for an ordinary message. */
export function detectProbe(message: string): ProbeKind | null {
  const text = message.normalize('NFKC').replace(/[​-‍﻿]/g, '');
  if (INJECTION.some((pattern) => pattern.test(text))) return 'injection';
  if (hasCapturedSignInLink(text)) return 'phishing';
  if (SECRETS.some((pattern) => pattern.test(text))) return 'secrets';
  if (PAYLOAD.some((pattern) => pattern.test(text))) return 'payload';
  if (FLOOD.test(text)) return 'flood';
  return null;
}

/** The one line a probe gets. It says nothing about what was caught or why. */
export function probeReply(productName: string): string {
  const product = productName.trim();
  return product
    ? `I can't help with that. I'm here to answer questions about ${product}.`
    : "I can't help with that. I'm here to answer questions about the product.";
}

const REASONS: Record<ProbeKind, string> = {
  injection: 'prompt_injection',
  secrets: 'secret_request',
  payload: 'smuggled_payload',
  flood: 'message_flood',
  upload: 'dangerous_upload',
  phishing: 'consent_phishing',
};
const reasonFor = (kind: ProbeKind) => REASONS[kind];

/**
 * Count this probe and block the visitor once their strikes reach the limit.
 * Strikes are counted by IP hash or contact, so a fresh cookie or a fresh
 * conversation does not reset them. Returns true when the visitor is now blocked.
 */
export async function recordProbe(
  db: Db,
  params: { kind: ProbeKind; contactId: string | null; ipHash: string | null; now: Date },
): Promise<boolean> {
  const { kind, contactId, ipHash, now } = params;
  await db.insert(blockedAttempts).values({
    id: newId(idPrefix.block),
    reason: reasonFor(kind),
    ipHash,
    detail: contactId,
    createdAt: now,
  });
  if (!contactId && !ipHash) return false;
  const since = new Date(now.getTime() - STRIKE_WINDOW_MS).toISOString();
  const result = await db.execute<{ strikes: string | null }>(
    sql`SELECT COALESCE(SUM(CASE WHEN reason IN ('prompt_injection', 'consent_phishing') THEN 2 ELSE 1 END), 0)::text AS strikes
        FROM helpwell.blocked_attempts
        WHERE reason IN ('prompt_injection', 'secret_request', 'smuggled_payload', 'message_flood', 'dangerous_upload', 'consent_phishing') AND created_at >= ${since}
          AND (${ipHash ? sql`ip_hash = ${ipHash}` : sql`false`} OR ${contactId ? sql`detail = ${contactId}` : sql`false`})`,
  );
  const strikes = Number(firstRow<{ strikes: string | null }>(result)?.strikes ?? 0);
  if (strikes < BLOCK_AT) return false;
  await db.insert(visitorBlocks).values({
    id: newId(idPrefix.block),
    contactId,
    ipHash,
    reason: 'probe',
    expiresAt: new Date(now.getTime() + PROBE_BLOCK_MS),
    createdAt: now,
  });
  return true;
}

/** Whether this contact or IP hash is blocked from chat right now. */
export async function isVisitorBlocked(
  db: Db,
  visitor: { contactId?: string | null; ipHash?: string | null },
  now: Date = new Date(),
): Promise<boolean> {
  const { contactId, ipHash } = visitor;
  if (!contactId && !ipHash) return false;
  const result = await db.execute<{ found: number }>(
    sql`SELECT 1 AS found FROM helpwell.visitor_blocks
        WHERE (expires_at IS NULL OR expires_at > ${now.toISOString()})
          AND (${contactId ? sql`contact_id = ${contactId}` : sql`false`} OR ${ipHash ? sql`ip_hash = ${ipHash}` : sql`false`})
        LIMIT 1`,
  );
  return Boolean(firstRow(result));
}

/**
 * A teammate blocks the visitor behind a conversation: their contact and the
 * IP hash its latest message came from. No end date. Returns false when the
 * conversation does not exist.
 */
export async function blockConversationVisitor(db: Db, conversationId: string): Promise<boolean> {
  const result = await db.execute<{ contact_id: string | null; ip_hash: string | null }>(
    sql`SELECT contact_id, ip_hash FROM helpwell.conversations WHERE id = ${conversationId}`,
  );
  const row = firstRow<{ contact_id: string | null; ip_hash: string | null }>(result);
  if (!row) return false;
  if (!row.contact_id && !row.ip_hash) return true;
  await db.insert(visitorBlocks).values({
    id: newId(idPrefix.block),
    contactId: row.contact_id,
    ipHash: row.ip_hash,
    reason: 'team',
  });
  return true;
}

/** Lifts every block, automatic or not, on the visitor behind a conversation. */
export async function unblockConversationVisitor(db: Db, conversationId: string): Promise<void> {
  await db.execute(
    sql`DELETE FROM helpwell.visitor_blocks b USING helpwell.conversations c
        WHERE c.id = ${conversationId}
          AND ((c.contact_id IS NOT NULL AND b.contact_id = c.contact_id) OR (c.ip_hash IS NOT NULL AND b.ip_hash = c.ip_hash))`,
  );
}

/** Whether the visitor behind a conversation is blocked now. */
export async function isConversationVisitorBlocked(
  db: Db,
  conversationId: string,
  now: Date = new Date(),
): Promise<boolean> {
  const result = await db.execute<{ contact_id: string | null; ip_hash: string | null }>(
    sql`SELECT contact_id, ip_hash FROM helpwell.conversations WHERE id = ${conversationId}`,
  );
  const row = firstRow<{ contact_id: string | null; ip_hash: string | null }>(result);
  if (!row) return false;
  return isVisitorBlocked(db, { contactId: row.contact_id, ipHash: row.ip_hash }, now);
}
