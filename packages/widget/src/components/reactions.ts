/**
 * Emoji reactions in a conversation with a person, when the support
 * extension takes them (`config.support.reactions`).
 *
 * The visitor reacts to a teammate's replies: a small smile button beside the
 * reply opens six quick emoji, and a chip they made can be tapped to take it
 * back. What the team reacted to the visitor's own messages shows under them
 * as chips with counts. The thread is redrawn on every poll, so whether the
 * quick emoji are open is the caller's state, passed back in each time.
 */

import type { Reaction } from '../api.js';
import { h } from '../dom.js';
import type { ChatMessage } from '../state.js';
import { iconEl } from './common.js';

/** The visitor's quick choices. Any single emoji is accepted by the server. */
export const QUICK_REACTIONS = ['👍', '❤️', '😂', '🎉', '😮', '🙏'] as const;

export interface ReactionRowOptions {
  message: ChatMessage;
  /** The visitor may react: a person's reply, with reactions switched on. */
  canReact: boolean;
  /** The quick emoji are open under this message. */
  open: boolean;
  /** They opened just now: animate them in. Redrawn by a poll, they stay still. */
  fresh?: boolean;
  /** Whether a chip is new since the thread was last drawn, so it pops in once. */
  isNew?: (emoji: string) => boolean;
  /** Beside a reply with an avatar, so the row lines up with the bubble. */
  indent: boolean;
  toggle(emoji: string): void;
  setOpen(open: boolean): void;
}

/** The visitor's reaction added, or taken back when they already had it. */
export function toggleMine(list: Reaction[] | undefined, emoji: string): Reaction[] {
  const current = list ?? [];
  const found = current.find((r) => r.emoji === emoji);
  if (!found) return [...current, { emoji, count: 1, mine: true }];
  if (!found.mine)
    return current.map((r) => (r === found ? { ...r, count: r.count + 1, mine: true } : r));
  return current
    .map((r) => (r === found ? { ...r, count: r.count - 1, mine: false } : r))
    .filter((r) => r.count > 0);
}

function label(r: Reaction, own: boolean): string {
  if (own)
    return r.mine ? `You reacted with ${r.emoji}. Tap to take it back.` : `React with ${r.emoji}`;
  return `${r.count === 1 ? 'The team' : `${r.count} people on the team`} reacted with ${r.emoji}`;
}

export function reactionRow(options: ReactionRowOptions): HTMLElement | null {
  const { message, canReact } = options;
  const reactions = message.reactions ?? [];
  if (!reactions.length && !canReact) return null;
  const own = message.role !== 'customer';
  const row = h('div', {
    class: `reacts reacts--${message.role === 'customer' ? 'customer' : 'agent'}${options.indent ? ' reacts--indent' : ''}${reactions.length ? ' reacts--has' : ''}${options.open ? ' reacts--open' : ''}`,
    role: 'group',
    'aria-label': own ? 'Reactions to this reply' : 'Reactions from the team',
  });

  for (const r of reactions) {
    const inner = [
      h('span', { 'aria-hidden': 'true', text: r.emoji }),
      h('b', { text: String(r.count) }),
    ];
    if (canReact && own) {
      row.appendChild(
        h(
          'button',
          {
            type: 'button',
            class: `react${r.mine ? ' react--mine' : ''}${options.isNew?.(r.emoji) ? ' react--new' : ''}`,
            'aria-pressed': String(r.mine),
            'aria-label': label(r, true),
            title: r.mine ? 'You reacted' : `React with ${r.emoji}`,
            'data-focus-key': `react:${message.id}:${r.emoji}`,
            on: { click: () => options.toggle(r.emoji) },
          },
          ...inner,
        ),
      );
    } else {
      row.appendChild(
        h(
          'span',
          { class: 'react', role: 'img', 'aria-label': label(r, false), title: label(r, false) },
          ...inner,
        ),
      );
    }
  }

  if (!canReact) return row;

  const add = h('button', {
    type: 'button',
    class: 'iconBtn reactAdd',
    'aria-label': 'Add a reaction',
    'aria-expanded': String(options.open),
    'data-focus-key': `react-add:${message.id}`,
    on: { click: () => options.setOpen(!options.open) },
  });
  add.appendChild(iconEl('reaction'));
  const anchor = h('span', { class: 'reactAnchor' }, add);

  if (options.open) {
    const picker = h('div', {
      class: `reactPicker${options.fresh ? ' reactPicker--enter' : ''}`,
      role: 'group',
      'aria-label': 'Pick a reaction',
      on: {
        keydown: (event: KeyboardEvent) => {
          if (event.key !== 'Escape') return;
          event.stopPropagation();
          options.setOpen(false);
        },
      },
    });
    for (const emoji of QUICK_REACTIONS) {
      const mine = reactions.some((r) => r.emoji === emoji && r.mine);
      picker.appendChild(
        h('button', {
          type: 'button',
          class: `reactPick${mine ? ' reactPick--mine' : ''}`,
          'aria-pressed': String(mine),
          'aria-label': mine ? `Take back ${emoji}` : `React with ${emoji}`,
          'data-focus-key': `react-pick:${message.id}:${emoji}`,
          text: emoji,
          on: { click: () => options.toggle(emoji) },
        }),
      );
    }
    anchor.appendChild(picker);
  }
  row.appendChild(anchor);
  return row;
}
