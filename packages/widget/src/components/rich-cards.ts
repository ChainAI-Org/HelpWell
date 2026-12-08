/**
 * The richer pieces the knowledge base and the changelog are drawn with, on
 * Home and in the Help tab: rows with the article's collection icon, and
 * collection tiles. Colors come from the collection's tint, where lavender
 * is the widget's own accent, never HelpWell's.
 */

import { iconOr } from '@helpwell/ui';
import { h, svg } from '../dom.js';
import { icons } from '../icons.js';
import { safeMediaUrl } from '../media.js';
import { iconEl } from './common.js';

/** The glyph that says "help center article" everywhere it appears. */
export const ARTICLE_GLYPH =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5V20"/><path d="M12 6.5C10.6 5 8.6 4.2 5.8 4.2H3.5v13.3h2.3c2.8 0 4.8.8 6.2 2.5"/><path d="M12 6.5c1.4-1.5 3.4-2.3 6.2-2.3h2.3v13.3h-2.3c-2.8 0-4.8.8-6.2 2.5"/></svg>';

/** The glyph for a changelog entry. */
export const UPDATE_GLYPH =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.3l-1.9-5.5-5.6-1.9L10.1 9z"/><path d="M19 3v3M17.5 4.5h3"/></svg>';

/** The tints a collection can have, as the help center names them. Lavender follows the accent. */
const TINTS = new Set(['lavender', 'peach', 'butter', 'mint']);
export function tintOf(value: string | null | undefined): string {
  return value && TINTS.has(value) ? value : 'lavender';
}

/** A collection as the knowledge base's cards draw it: its own icon and tint. */
export interface CategoryLook {
  title: string;
  /** The icon as SVG markup. */
  glyph: string;
  tint: string;
}

/** Collection id -> its icon, tint and title, from `/collections`. */
export function categoryLooks(
  items: { id: string; title: string; icon?: string | null; tint?: string | null }[],
): Map<string, CategoryLook> {
  return new Map(
    items.map((item) => [
      item.id,
      { title: item.title, glyph: iconOr(item.icon, 'book-open', 18), tint: tintOf(item.tint) },
    ]),
  );
}

export interface RichRowOptions {
  glyph: string;
  title: string;
  meta?: string | null;
  /** A small picture in place of the glyph. */
  thumb?: string | null;
  /** The collection's tint for the icon tile; lavender is the accent. */
  tint?: string | null;
  onClick?: () => void;
}

/** A row with an icon tile (or a thumbnail), a title and a line under it. */
export function richRow(options: RichRowOptions): HTMLElement {
  const thumb = options.thumb ? safeMediaUrl(options.thumb) : null;
  return h(
    options.onClick ? 'button' : 'div',
    {
      class: 'richRow',
      'data-tint': tintOf(options.tint),
      ...(options.onClick ? { type: 'button', on: { click: options.onClick } } : {}),
    },
    thumb
      ? h('img', { class: 'richRow__thumb', src: thumb, alt: '', loading: 'lazy' })
      : h('span', { class: 'richRow__icon', 'aria-hidden': 'true' }, svg(options.glyph)),
    h(
      'span',
      { class: 'richRow__main' },
      h('span', { class: 'richRow__title', text: options.title }),
      options.meta ? h('span', { class: 'richRow__meta', text: options.meta }) : null,
    ),
    h('span', { class: 'richRow__chevron' }, iconEl('chevron')),
  );
}

/** A stack of rows on one raised surface. */
export function richList(...rows: HTMLElement[]): HTMLElement {
  return h('div', { class: 'richList' }, ...rows);
}

/** A help center collection: its own icon in a tinted tile, its words, how many articles. */
export function collectionTile(options: {
  icon?: string | null;
  tint?: string | null;
  title: string;
  description?: string | null;
  articles: number;
  onClick?: () => void;
}): HTMLElement {
  const tint = tintOf(options.tint);
  return h(
    options.onClick ? 'button' : 'div',
    {
      class: 'kbTile',
      'data-tint': tint,
      ...(options.onClick ? { type: 'button', on: { click: options.onClick } } : {}),
    },
    h(
      'span',
      { class: 'kbTile__icon', 'aria-hidden': 'true' },
      svg(iconOr(options.icon, 'book-open', 20)),
    ),
    h(
      'span',
      { class: 'kbTile__main' },
      h('span', { class: 'kbTile__title', text: options.title }),
      options.description ? h('span', { class: 'kbTile__desc', text: options.description }) : null,
      h('span', {
        class: 'kbTile__count',
        text: `${options.articles} ${options.articles === 1 ? 'article' : 'articles'}`,
      }),
    ),
    h('span', { class: 'kbTile__go', 'aria-hidden': 'true' }, svg(icons.chevron)),
  );
}
