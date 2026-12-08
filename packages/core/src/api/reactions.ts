/**
 * Emoji reactions in a human conversation (support-extension.ts, `react`).
 *
 * HelpWell stores none of them: the extension keeps the reactions with its
 * own copy of the message. This is only what HelpWell checks on the way in
 * (one emoji, nothing else) and on the way out (a short, well-formed list the
 * widget can draw).
 */

import type { SupportReaction } from './support-extension.js';

/** The emoji the widget offers under a person's reply. Any single emoji is accepted. */
export const WIDGET_REACTIONS = ['👍', '❤️', '😂', '🎉', '😮', '🙏'] as const;

const EMOJI_PARTS = /^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|‍|️|⃣)+$/u;
const EMOJI_CORE = /\p{Extended_Pictographic}|\p{Regional_Indicator}|⃣/u;

/** One emoji, skin tones and joined sequences included; never text, digits or several. */
export function isSingleEmoji(value: unknown): value is string {
  if (typeof value !== 'string' || !value || value.length > 32) return false;
  if (!EMOJI_PARTS.test(value) || !EMOJI_CORE.test(value)) return false;
  const segmenter = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  if (!segmenter) return true;
  return [...new segmenter(undefined, { granularity: 'grapheme' }).segment(value)].length === 1;
}

/** An extension's reactions, kept only when they are well formed: at most 40, counts of one or more. */
export function cleanReactions(value: unknown): SupportReaction[] {
  if (!Array.isArray(value)) return [];
  const out: SupportReaction[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (out.length >= 40) break;
    if (typeof item !== 'object' || item === null) continue;
    const { emoji, count, mine } = item as Record<string, unknown>;
    if (!isSingleEmoji(emoji) || seen.has(emoji)) continue;
    const n = Math.floor(Number(count));
    if (!Number.isFinite(n) || n < 1) continue;
    seen.add(emoji);
    out.push({ emoji, count: Math.min(n, 9999), mine: mine === true });
  }
  return out;
}
