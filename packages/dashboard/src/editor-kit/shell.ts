/**
 * The editor page: the canvas's top bar, and its three columns (the thing
 * being made, the settings that decide who sees it, the live preview).
 *
 * `editorShell` returns the inside of the page's own `<form>`, so the form
 * keeps its action, its fields and its parser; the page wraps it:
 *
 *   html`<form class="ek-editor" method="post" …>${editorShell({ basePath, main, side, preview })}</form>`
 *
 * The `.ek-editor` class on that form is what turns the dashboard rail into
 * the icon rail and the header into the white top bar, on this page only.
 * `editorTopbar` goes in the page header (`PageHeader.lead`), and the page's
 * header `actions` hold its buttons (`kitButton({ look: 'primary', form })`).
 */

import { html, join, type RawHtml, raw, safeHref } from '@helpwell/ui';
import { clientScript } from '../client/index.js';
import type { Tone } from './card.js';
import { type KitIconName, kitIcon } from './icons.js';

export function editorShell(options: {
  /** Where the dashboard is mounted, for the script that marks the page first. */
  basePath: string;
  /** The wide column: the type tiles, then the cards that make the thing. */
  main: RawHtml;
  /**
   * The 340px column: "who sees it, and when". Left out, the page is the steps layout: one
   * column of numbered steps (`stepsColumn`) beside a preview that takes the rest of the width.
   */
  side?: RawHtml | null;
  /** The preview column, from `previewPanel`. */
  preview: RawHtml;
}): RawHtml {
  // Before the editor is drawn, so script-only states apply from the first paint.
  return html`${clientScript(options, 'editor-mark')}<div class="ek-layout${options.side ? '' : ' ek-layout--steps'}">
  <div class="ek-work">
    <div class="ek-col ek-col--main">${options.main}</div>
    ${options.side ? html`<div class="ek-col ek-col--side">${options.side}</div>` : null}
  </div>
  ${options.preview}
</div>`;
}

export interface TopbarOptions {
  /** The back arrow's target and name. `top`: a host's own screen, opened in its whole window. */
  back: { href: string; label: string; top?: boolean };
  /** The trail before the title: "Engage › Messages". */
  crumbs: readonly { label: string; href?: string; top?: boolean }[];
  /** The thing's name: the page's h1. */
  title: string;
  /** What kind of thing it is, as a chip after its name: "Tour". */
  kind?: { label: string; tone: Tone; icon?: KitIconName } | null;
  /** A status chip after the title: Live, Paused, New. */
  state?: { label: string; tone: 'good' | 'info' | 'neutral' | 'warn' } | null;
  /**
   * The saved-state line ("Saved just now"). `dirty` is what it says once
   * something changes, which the kit's script swaps in.
   */
  note?: { text: string; tone?: 'good' | 'warn' | 'bad'; dirty?: string } | null;
  /**
   * Views of the same thing, as tabs after the status: Build and Results. One is `current`; one
   * without an `href` cannot be opened yet, and `title` says why.
   */
  tabs?: {
    label: string;
    items: readonly { label: string; href?: string | null; current?: boolean; title?: string }[];
  } | null;
}

/**
 * The canvas's top bar: ← Crumb › Crumb › **Name** [Kind] [Live] [Build | Results] ● Saved. For
 * `PageHeader.lead`. The tabs come before the saved line so they sit in the same place on every
 * page that shows them, whether or not that page has anything to save.
 */
export function editorTopbar(options: TopbarOptions): RawHtml {
  const chevron = raw(kitIcon('chev-r', 12, 2));
  const top = (link: { top?: boolean }) => (link.top ? raw(' target="_top"') : null);
  return html`<div class="ek-topbar">
  <a class="ek-back" href="${raw(safeHref(options.back.href))}"${top(options.back)} aria-label="${options.back.label}" title="${options.back.label}">${raw(
    kitIcon('arrow-l', 18),
  )}</a>
  <div class="ek-crumb">${join(
    options.crumbs.map(
      (c) =>
        html`${c.href ? html`<a href="${raw(safeHref(c.href))}"${top(c)}>${c.label}</a>` : html`<span>${c.label}</span>`}${chevron}`,
    ),
  )}<h1 class="ek-crumb__title">${options.title}</h1></div>
  ${
    options.kind
      ? html`<span class="ek-kind ek-tone--${options.kind.tone}">${options.kind.icon ? raw(kitIcon(options.kind.icon, 13)) : null}${options.kind.label}</span>`
      : null
  }
  ${options.state ? html`<span class="ek-state ek-state--${options.state.tone}">${options.state.label}</span>` : null}
  ${
    options.tabs
      ? html`<nav class="ek-tabs" aria-label="${options.tabs.label}">${join(
          options.tabs.items.map((t) =>
            // The one being looked at is not a link: following it would reload the page.
            t.current
              ? html`<span class="ek-tab" aria-current="page">${t.label}</span>`
              : t.href
                ? html`<a class="ek-tab" href="${raw(safeHref(t.href))}">${t.label}</a>`
                : html`<span class="ek-tab" aria-disabled="true"${t.title ? html` title="${t.title}"` : null}>${t.label}</span>`,
          ),
        )}</nav>`
      : null
  }
  ${
    options.note
      ? html`<span class="ek-note" data-ek-status${options.note.tone ? html` data-tone="${options.note.tone}"` : null}${
          options.note.dirty ? html` data-dirty-text="${options.note.dirty}"` : null
        } role="status">${options.note.text}</span>`
      : null
  }
</div>`;
}
