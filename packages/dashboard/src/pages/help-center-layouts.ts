/**
 * The help center layout picker (`helpCenter.layout`): a card per layout,
 * each with a small drawing of its home page, its name and what it is for.
 * The cards are radio buttons, so arrows move between them and the choice
 * saves the moment it changes, like every other setting on the page.
 */

import { HELP_CENTER_LAYOUTS, type HelpCenterLayout } from '@helpwell/core/settings';
import { html, join, type RawHtml, raw } from '@helpwell/ui';

export function layoutPicker(current: HelpCenterLayout, options: { href?: string } = {}): RawHtml {
  return html`<fieldset class="db-hcl" data-setting="helpCenter.layout">
  <legend class="db-hcl__legend">Layout</legend>
  <div class="db-hcl__grid">${join(
    HELP_CENTER_LAYOUTS.map(
      (layout) => html`<label class="db-hcl__opt">
      <input type="radio" name="helpCenterLayout" value="${layout.id}" data-patch="helpCenter.layout"${
        layout.id === current ? raw(' checked') : null
      }>
      <span class="db-hcl__card">
        <span class="db-hcl__thumb" aria-hidden="true">${raw(THUMBS[layout.id])}</span>
        <span class="db-hcl__name">${layout.name}${layout.id === 'classic' ? html` <span class="db-hcl__default">Default</span>` : null}</span>
        <span class="db-hcl__summary">${layout.summary}</span>
      </span>
    </label>`,
    ),
  )}</div>
  ${
    options.href
      ? html`<p class="db-hcl__note"><a href="${options.href}" target="_blank" rel="noopener">Open the help center</a> to see it.</p>`
      : null
  }
</fieldset>
${pickerStyles()}`;
}

/* Drawings at 160 by 100: ground, surfaces, the accent and lines of text. */
const svg = (body: string) =>
  `<svg viewBox="0 0 160 100" width="160" height="100" focusable="false">${body}</svg>`;
const line = (x: number, y: number, w: number, cls = 'l') =>
  `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="3" rx="1.5"/>`;

const THUMBS: Record<HelpCenterLayout, string> = {
  classic: svg(
    `<rect class="g" width="160" height="100"/>
     ${line(55, 12, 50, 'k')}${line(45, 19, 70)}
     <rect class="s" x="45" y="26" width="70" height="9" rx="4.5"/>
     <rect class="s" x="16" y="44" width="40" height="24" rx="5"/><rect class="s" x="60" y="44" width="40" height="24" rx="5"/><rect class="s" x="104" y="44" width="40" height="24" rx="5"/>
     <rect class="t" x="22" y="49" width="8" height="8" rx="2"/><rect class="t" x="66" y="49" width="8" height="8" rx="2"/><rect class="t" x="110" y="49" width="8" height="8" rx="2"/>
     ${line(16, 78, 128)}${line(16, 86, 100)}`,
  ),
  hub: svg(
    `<rect class="g" width="160" height="100"/>
     <rect class="a" width="160" height="46"/>
     ${line(50, 11, 60, 'w')}
     <rect class="s" x="35" y="20" width="90" height="10" rx="5"/>
     <rect class="s sh" x="16" y="38" width="40" height="28" rx="5"/><rect class="s sh" x="60" y="38" width="40" height="28" rx="5"/><rect class="s sh" x="104" y="38" width="40" height="28" rx="5"/>
     <rect class="t" x="22" y="43" width="8" height="8" rx="2"/><rect class="t" x="66" y="43" width="8" height="8" rx="2"/><rect class="t" x="110" y="43" width="8" height="8" rx="2"/>
     ${line(16, 76, 60)}${line(84, 76, 60)}${line(16, 85, 54)}${line(84, 85, 50)}`,
  ),
  docs: svg(
    `<rect class="g" width="160" height="100"/>
     <rect class="p" x="6" y="8" width="36" height="86" rx="5"/>
     ${line(11, 15, 18, 'k')}<rect class="t" x="10" y="21" width="28" height="6" rx="2"/>${line(11, 31, 22)}${line(11, 40, 16, 'k')}${line(11, 46, 24)}${line(11, 52, 20)}
     ${line(50, 14, 50, 'k')}${line(50, 24, 72)}${line(50, 31, 76)}${line(50, 38, 64)}${line(50, 50, 40, 'k')}${line(50, 58, 74)}${line(50, 65, 70)}
     ${line(134, 14, 18)}${line(134, 21, 14)}${line(134, 28, 16)}`,
  ),
  guide: svg(
    `<rect class="g" width="160" height="100"/>
     ${line(40, 10, 56, 'k')}
     <rect class="a" x="40" y="19" width="26" height="3" rx="1.5"/><rect class="a" x="68" y="19" width="26" height="3" rx="1.5"/><rect class="l" x="96" y="19" width="26" height="3" rx="1.5"/>
     <rect class="s" x="40" y="29" width="80" height="18" rx="5"/><circle class="t" cx="49" cy="38" r="4.5"/>${line(58, 34, 40, 'k')}${line(58, 41, 50)}
     <rect class="s" x="40" y="51" width="80" height="18" rx="5"/><circle class="t" cx="49" cy="60" r="4.5"/>${line(58, 56, 36, 'k')}${line(58, 63, 46)}
     <rect class="a" x="86" y="76" width="34" height="11" rx="4"/>`,
  ),
  api: svg(
    `<rect class="g" width="160" height="100"/>
     <rect class="p" x="6" y="8" width="30" height="86" rx="5"/>
     ${line(10, 15, 16, 'k')}<rect class="t" x="9" y="21" width="24" height="6" rx="2"/>${line(10, 31, 20)}${line(10, 40, 14, 'k')}${line(10, 46, 18)}
     ${line(42, 14, 40, 'k')}${line(42, 24, 50)}${line(42, 31, 54)}${line(42, 38, 46)}${line(42, 52, 34, 'k')}${line(42, 60, 52)}${line(42, 67, 48)}
     <rect class="d" x="102" y="8" width="52" height="86" rx="5"/>
     ${line(108, 18, 30, 'c')}${line(108, 25, 38, 'c')}${line(112, 32, 28, 'c')}${line(108, 52, 34, 'c')}${line(112, 59, 26, 'c')}`,
  ),
  troubleshooting: svg(
    `<rect class="g" width="160" height="100"/>
     ${line(50, 9, 60, 'k')}
     <rect class="s" x="40" y="16" width="80" height="8" rx="4"/>
     <rect class="t" x="30" y="30" width="100" height="18" rx="4"/>${line(35, 35, 44, 'k')}${line(35, 41, 64)}
     <rect class="s" x="30" y="51" width="100" height="9" rx="4"/>${line(35, 54, 40, 'k')}
     <rect class="s" x="30" y="63" width="100" height="9" rx="4"/>${line(35, 66, 50, 'k')}
     <rect class="d" x="30" y="78" width="100" height="14" rx="4"/>${line(35, 83, 30, 'c')}`,
  ),
  changelog: svg(
    `<rect class="g" width="160" height="100"/>
     ${line(16, 10, 60, 'k')}${line(16, 17, 80)}
     <rect class="s" x="16" y="26" width="128" height="44" rx="5"/>
     ${line(22, 33, 16)}<rect class="t" x="46" y="31" width="12" height="6" rx="3"/>${line(46, 41, 50, 'k')}
     ${line(22, 50, 16)}<rect class="t" x="46" y="48" width="12" height="6" rx="3"/>${line(46, 58, 60, 'k')}
     <rect class="s" x="16" y="76" width="40" height="14" rx="4"/><rect class="s" x="60" y="76" width="40" height="14" rx="4"/><rect class="s" x="104" y="76" width="40" height="14" rx="4"/>`,
  ),
};

function pickerStyles(): RawHtml {
  return raw(`<style>
.db-hcl { border: 0; margin: 0 0 4px; padding: 0; min-width: 0; --hcl-on: #6A2FD6; }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .db-hcl { --hcl-on: #C9B8FF; } }
:root[data-hw-theme='dark'] .db-hcl { --hcl-on: #C9B8FF; }
.db-hcl__legend { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
.db-hcl__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(196px, 1fr)); gap: 12px; }
.db-hcl__opt { position: relative; display: block; cursor: pointer; }
.db-hcl__opt input { position: absolute; top: 12px; left: 12px; width: 1px; height: 1px; margin: 0; opacity: 0; }
.db-hcl__card {
  display: grid;
  gap: 4px;
  height: 100%;
  box-sizing: border-box;
  padding: 10px 10px 14px;
  border-radius: 14px;
  border: 1px solid var(--hw-hairline);
  background: var(--hw-surface);
  transition: border-color 120ms ease, background 120ms ease;
}
.db-hcl__opt:hover .db-hcl__card { border-color: var(--hw-accent-line); }
.db-hcl__opt input:checked + .db-hcl__card { background: #F0EAFE; border-color: #C9B8F5; }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .db-hcl__opt input:checked + .db-hcl__card { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); } }
:root[data-hw-theme='dark'] .db-hcl__opt input:checked + .db-hcl__card { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); }
.db-hcl__opt input:focus-visible + .db-hcl__card { outline: 2px solid var(--hw-accent); outline-offset: 2px; }
.db-hcl__thumb { display: block; margin-bottom: 6px; border-radius: 9px; overflow: hidden; border: 1px solid var(--hw-hairline); line-height: 0; }
.db-hcl__thumb svg { display: block; width: 100%; height: auto; }
.db-hcl__thumb .g { fill: var(--hw-ground); }
.db-hcl__thumb .s { fill: var(--hw-surface); stroke: var(--hw-hairline); stroke-width: .6; }
.db-hcl__thumb .sh { filter: drop-shadow(0 2px 2px rgba(20, 10, 50, .12)); }
.db-hcl__thumb .p { fill: var(--hw-inner); }
.db-hcl__thumb .a { fill: var(--hct-accent, var(--hw-accent)); }
.db-hcl__thumb .t { fill: color-mix(in srgb, var(--hct-accent, var(--hw-accent)) 16%, var(--hw-surface)); }
.db-hcl__thumb .l { fill: var(--hw-hairline); }
.db-hcl__thumb .k { fill: var(--hw-muted); }
.db-hcl__thumb .w { fill: #FFFFFF; }
.db-hcl__thumb .d { fill: #16141F; }
.db-hcl__thumb .c { fill: #6E6690; }
.db-hcl__name { font-weight: 650; font-size: 14px; color: var(--hw-ink); }
.db-hcl__opt input:checked + .db-hcl__card .db-hcl__name { color: var(--hcl-on); }
.db-hcl__default { margin-inline-start: 4px; padding: 1px 7px; border-radius: 999px; background: var(--hw-control); color: var(--hw-ink2); font-size: 11.5px; font-weight: 600; }
.db-hcl__summary { font-size: 12.5px; line-height: 1.45; color: var(--hw-muted); }
.db-hcl__note { margin: 12px 0 0; font-size: 13px; color: var(--hw-muted); }
@media (max-width: 640px) { .db-hcl__grid { grid-template-columns: 1fr 1fr; gap: 8px; } }
@media (prefers-reduced-motion: reduce) { .db-hcl__card { transition: none; } }
</style>`);
}
