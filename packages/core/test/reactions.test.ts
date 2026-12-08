import { describe, expect, it } from 'vitest';
import { cleanReactions, isSingleEmoji } from '../src/api/reactions.js';

describe('reactions', () => {
  it('takes exactly one emoji, with skin tones, joins and flags', () => {
    for (const ok of ['👍', '❤️', '👍🏽', '👩‍💻', '🇬🇧', '#️⃣', '🏳️‍🌈'])
      expect(isSingleEmoji(ok)).toBe(true);
    for (const bad of ['', 'a', '1', 'hi 👍', '👍👍', ' 👍', '<b>', 42, null])
      expect(isSingleEmoji(bad)).toBe(false);
  });

  it("keeps only well-formed reactions from an extension's answer", () => {
    expect(
      cleanReactions([
        { emoji: '👍', count: 2, mine: true, userId: 'u_1' },
        { emoji: '👍', count: 1, mine: false },
        { emoji: 'text', count: 1 },
        { emoji: '🎉', count: 0 },
        { emoji: '❤️', count: '3' },
        null,
      ]),
    ).toEqual([
      { emoji: '👍', count: 2, mine: true },
      { emoji: '❤️', count: 3, mine: false },
    ]);
    expect(cleanReactions('nope')).toEqual([]);
  });
});
