/**
 * "Who sees it, and when": settings that read as one-line summaries and
 * open, one at a time, to be changed.
 *
 * Each is a `<details>` in one named group, so the browser keeps one open
 * (the kit's script does it where `name` is not supported yet). A closed
 * section's controls are still in the form, so anything left closed keeps
 * its setting when the form is saved.
 */

import { html, join, type RawHtml, raw } from '@helpwell/ui';
import { glyph, type Tone } from './card.js';
import type { KitIconName } from './icons.js';
import { kitIcon } from './icons.js';

export interface SummaryRowOptions {
  /** Used for the id (`<idPrefix><key>`) and the `data-summary` hook a script can rewrite. */
  key: string;
  icon: KitIconName;
  tone: Tone;
  /** The title when closed ("Frequency"). */
  title: string;
  /** The title when open, if longer ("Frequency and timing"). */
  openTitle?: string;
  /** Muted words at the end of the title ("12,480 people"). */
  meta?: string | null;
  /** The one sentence that says what is set. */
  summary: string | RawHtml;
  open?: boolean;
  /** The accordion group; rows sharing one open one at a time. */
  group: string;
  idPrefix?: string;
  /** The controls, shown when open. */
  body: RawHtml;
}

export function summaryRow(options: SummaryRowOptions): RawHtml {
  const title = options.openTitle
    ? html`<span class="ek-sum__closed">${options.title}</span><span class="ek-sum__open">${options.openTitle}</span>`
    : options.title;
  return html`<details class="ek-sum" name="${options.group}" data-ek-accordion id="${options.idPrefix ?? ''}${options.key}"${
    options.open ? raw(' open') : null
  }>
  <summary>${glyph(options.icon, options.tone)}<span class="ek-sum__body"><span class="ek-sum__top"><span>${title}</span>${
    options.meta
      ? html`<span class="ek-sum__meta" data-summary-meta="${options.key}">${options.meta}</span>`
      : null
  }</span><span class="ek-sum__text" data-summary="${options.key}">${options.summary}</span></span><span class="ek-sum__chev" aria-hidden="true">${raw(
    kitIcon('chev-r', 14, 2),
  )}</span></summary>
  <div class="ek-sum__panel">${options.body}</div>
</details>`;
}

/** The column the rows sit in, with its heading and the line under them. */
export function summaryColumn(options: {
  title: string;
  hint?: string;
  rows: readonly RawHtml[];
  foot?: string | RawHtml;
}): RawHtml {
  return html`<div class="ek-who">
  <div class="ek-who__head"><h2 class="ek-who__title">${options.title}</h2>${
    options.hint ? html`<span class="ek-who__hint">${options.hint}</span>` : null
  }</div>
  ${join([...options.rows])}
  ${options.foot ? html`<p class="ek-who__foot">${options.foot}</p>` : null}
</div>`;
}

export interface StepOptions {
  /** Used for the id (`<idPrefix><key>`) and the `data-summary` hook a script can rewrite. */
  key: string;
  /** Its place in the order the decisions are made: 1, 2, 3. */
  n: number;
  title: string;
  /** Muted words at the end of the title while it is open ("12,480 match now"). */
  note?: string | null;
  /** The one sentence that says what is set, read while it is closed. */
  summary: string | RawHtml;
  open?: boolean;
  /** Something inside needs fixing: said on the row, so a closed step does not hide it. */
  problem?: boolean;
  /** The accordion group; steps sharing one open one at a time. */
  group: string;
  idPrefix?: string;
  /** The controls, shown when open. */
  body: RawHtml;
}

/**
 * One numbered step of an editor that is read top to bottom: "2 Who sees it", then either the
 * sentence that says what is set, or its controls. Steps share a group, so one is open at a time,
 * and a closed step's controls are still in the form.
 */
export function stepRow(options: StepOptions): RawHtml {
  return html`<details class="ek-step" name="${options.group}" data-ek-accordion id="${options.idPrefix ?? ''}${options.key}"${
    options.open ? raw(' open') : null
  }${options.problem ? raw(' data-problem') : null}>
  <summary><span class="ek-step__n" aria-hidden="true">${options.n}</span><span class="ek-step__body"><span class="ek-step__top"><h2 class="ek-step__title">${options.title}</h2>${
    options.problem ? html`<span class="ek-step__flag">Needs fixing</span>` : null
  }${
    options.note
      ? html`<span class="ek-step__note" data-summary-meta="${options.key}">${options.note}</span>`
      : null
  }</span><span class="ek-step__text" data-summary="${options.key}">${options.summary}</span></span><span class="ek-step__chev" aria-hidden="true">${raw(
    kitIcon('chev-r', 15, 2),
  )}</span></summary>
  <div class="ek-step__panel">${options.body}</div>
</details>`;
}

/** The steps, in order, with anything said over them (a notice) and under them (a line). */
export function stepsColumn(options: {
  label: string;
  above?: RawHtml | null;
  steps: readonly RawHtml[];
  foot?: string | RawHtml | null;
}): RawHtml {
  return html`${options.above ?? null}<div class="ek-steps" role="group" aria-label="${options.label}">${join([...options.steps])}</div>${
    options.foot ? html`<p class="ek-foot">${options.foot}</p>` : null
  }`;
}
