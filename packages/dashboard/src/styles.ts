/**
 * The dashboard stylesheet.
 *
 * Same approach as the help centre: one string, inlined, built from the design
 * tokens. A dashboard that takes a round trip to become styled feels broken,
 * and the whole sheet is smaller than one webfont.
 *
 * The one webfont, Plus Jakarta Sans, is self-hosted: the faces point at the
 * dashboard's own `_fonts/` route, and `font-display: swap` means text shows
 * in the system font until it arrives rather than waiting for it.
 */

import { cssVariables, duration, easing, scale, travel } from '@helpwell/tokens';
import { baseStyles, fontFaceCss, MONO_STACK, safeCssColor } from '@helpwell/ui';
import { CLOUD_STYLES } from './cloud-styles.js';
import { ISSUE_STYLES } from './issue-styles.js';

/** The chevron on a select, drawn by us so its distance from the edge is ours to set. */
const SELECT_CHEVRON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238A85A0' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`;
/** A tick, drawn as a mask so it takes the accent. */
const TICK = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E")`;

const DEFAULT_ACCENT = '#7A3BEB';

/** A fine noise laid over each card, so a card reads as a surface with some depth rather than a flat white box. */
const CARD_GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .4 0 0 0 0 .4 0 0 0 0 .45 0 0 0 .05 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

/**
 * @param fontsPath where the self-hosted fonts are served, e.g.
 *   "/admin/helpwell/_fonts". Absent: the system font stack only.
 */
export function dashboardStyles(accent = DEFAULT_ACCENT, fontsPath?: string | null): string {
  return `
${fontsPath != null ? fontFaceCss(fontsPath, { families: ['Plus Jakarta Sans'] }) : ''}
${cssVariables(':root')}

:root {
  --hw-accent: ${safeCssColor(accent, DEFAULT_ACCENT)};
  --db-rail: 232px;
  --db-font: "Plus Jakarta Sans", system-ui, "Segoe UI", sans-serif;
  color-scheme: light dark;
}
${baseStyles('db')}

body {
  margin: 0;
  background: var(--hw-ground);
  color: var(--hw-ink);
  font-family: var(--db-font);
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

a { color: inherit; text-decoration: none; }

/* ----------------------------------------------------------------- shell */

.db-shell { display: grid; grid-template-columns: var(--db-rail) minmax(0, 1fr); min-height: 100vh; }
@media (max-width: 860px) { .db-shell { grid-template-columns: 1fr; } }

.db-rail {
  border-inline-end: 1px solid var(--hw-hairline);
  background: var(--hw-surface);
  padding: 18px 12px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
}
@media (max-width: 860px) {
  .db-rail, .db-rail__foot {
    position: static;
    height: auto;
    flex-direction: row;
    flex-wrap: wrap;
    border-inline-end: 0;
    border-bottom: 1px solid var(--hw-hairline);
  }
  .db-rail__foot { margin: 0; padding: 0; border: 0; }
  .db-navgroup { display: none; }
}

/* The lockup is the charcoal wordmark alone; never a mark beside text. */
.db-lockup { display: flex; align-items: center; padding: 4px 10px 18px; color: var(--hw-ink); }
.db-lockup svg { height: 20px; width: auto; overflow: visible; }

.db-navgroup {
  padding: 16px 12px 6px;
  font-size: 12.5px;
  font-weight: 560;
  color: var(--hw-muted);
}
.db-nav {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 12px;
  margin: 1px 0;
  border-radius: 11px;
  font-weight: 520;
  font-size: 14.5px;
  color: var(--hw-ink2);
  transition: background ${duration.menuClose}ms ${easing.out}, color ${duration.menuClose}ms ${easing.out};
}
.db-nav:hover { background: var(--hw-control); color: var(--hw-ink); }
/* Selected row: lavender fill with violet text. Not a grey block. */
.db-nav[aria-current='page'] { background: #F0EAFE; color: #6A2FD6; }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .db-nav[aria-current='page'] { background: color-mix(in srgb, var(--hw-accent) 22%, transparent); color: var(--hw-ink); } }
:root[data-hw-theme='dark'] .db-nav[aria-current='page'] { background: color-mix(in srgb, var(--hw-accent) 22%, transparent); color: var(--hw-ink); }
.db-nav svg { width: 18px; height: 18px; flex: none; opacity: .85; }
.db-nav[aria-current='page'] svg { opacity: 1; }
/* Get set up and Settings, then Sign out for someone who came in with the admin token. */
.db-rail__foot { margin-top: auto; padding-top: 12px; border-top: 1px solid var(--hw-hairline); display: flex; flex-direction: column; gap: 2px; }
.db-signout { margin: 0; }
.db-signout .db-nav { width: 100%; border: 0; background: none; font-family: inherit; cursor: pointer; }
.db-nav__count {
  margin-inline-start: auto;
  min-width: 22px;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--hw-accent);
  font-size: 11.5px;
  font-weight: 700;
  text-align: center;
  color: #fff;
}

.db-main { min-width: 0; display: flex; flex-direction: column; }

.db-top {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 26px;
  border-bottom: 1px solid var(--hw-hairline);
  background: var(--hw-ground);
  position: sticky;
  top: 0;
  z-index: 3;
}
.db-top--bare { padding-block: 14px 0; border-bottom: 0; position: static; }
.db-top h1 { margin: 0; font-size: 19px; letter-spacing: -.015em; }
.db-top__sub { margin: 2px 0 0; color: var(--hw-muted); font-size: 13px; }
.db-top__actions { margin-inline-start: auto; display: flex; gap: 8px; align-items: center; }

/* backwards, not both: a transform kept after the rise would trap the fixed issue panel inside the page. */
.db-page { padding: 22px 26px 60px; animation: db-rise ${duration.page}ms ${easing.out} backwards; }

/* ---------------------------------------------------------------- pieces */

.db-card {
  background: ${CARD_GRAIN}, linear-gradient(180deg, var(--hw-surface) 55%, color-mix(in oklab, var(--hw-surface) 97%, #5b5670));
  border: 1px solid var(--hw-card-edge);
  border-radius: 18px;
  padding: 20px;
  box-shadow: inset 0 1px 0 #ffffffc0, 0 1px 2px #1a17240d, 0 16px 34px -24px #1a172438;
}
:root[data-hw-theme='dark'] .db-card { background: ${CARD_GRAIN}, linear-gradient(180deg, var(--hw-surface) 55%, color-mix(in oklab, var(--hw-surface) 94%, #000)); box-shadow: inset 0 1px 0 #ffffff12, 0 1px 2px #0000004d, 0 18px 36px -22px #00000099; }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .db-card { background: ${CARD_GRAIN}, linear-gradient(180deg, var(--hw-surface) 55%, color-mix(in oklab, var(--hw-surface) 94%, #000)); box-shadow: inset 0 1px 0 #ffffff12, 0 1px 2px #0000004d, 0 18px 36px -22px #00000099; } }
.db-card + .db-card { margin-top: 14px; }
/*
 * A folded card is a button until it opens: closed, the whole card is its
 * summary, raised and tinted with a chevron so it reads as something to press
 * rather than a plain panel. Open, it is an ordinary card again.
 */
details.db-card > summary { cursor: pointer; list-style: none; }
details.db-card > summary::-webkit-details-marker { display: none; }
details.db-card:not([open]) {
  padding: 0;
  background: ${CARD_GRAIN}, linear-gradient(165deg, color-mix(in oklab, var(--hw-accent-soft) 70%, var(--hw-surface)) 0%, var(--hw-surface) 50%, color-mix(in oklab, var(--hw-surface) 96%, #5b5670) 100%);
  border-color: color-mix(in oklab, var(--hw-card-edge) 80%, var(--hw-accent) 12%);
  box-shadow: inset 0 1px 0 #ffffffd0, 0 1px 0 color-mix(in oklab, var(--hw-accent) 18%, #d9d4e4), 0 3px 0 -1px color-mix(in oklab, var(--hw-accent) 10%, #e6e2ee), 0 14px 26px -20px #1a172466;
  transition: transform ${duration.menuClose}ms ${easing.out}, box-shadow ${duration.menuClose}ms ${easing.out}, border-color ${duration.menuClose}ms;
}
details.db-card:not([open]):not(.wg-advanced) > summary { margin: 0; padding: 20px; border-radius: inherit; }
details.db-card:not([open]):hover { transform: translateY(-2px); border-color: color-mix(in oklab, var(--hw-accent) 28%, var(--hw-card-edge)); box-shadow: inset 0 1px 0 #ffffffd0, 0 1px 0 color-mix(in oklab, var(--hw-accent) 22%, #d9d4e4), 0 4px 0 -1px color-mix(in oklab, var(--hw-accent) 14%, #e6e2ee), 0 22px 32px -20px color-mix(in oklab, var(--hw-accent) 45%, #1a1724); }
details.db-card:not([open]):active { transform: translateY(0); }
details.db-card:not([open]) > summary:hover { background: transparent; }
details.db-card:not(.wg-fold):not(.wg-advanced) > summary { display: flex; align-items: center; justify-content: flex-start; gap: 10px; }
details.db-card:not(.wg-fold):not(.wg-advanced) > summary::after {
  content: '';
  flex: none;
  margin-inline-start: auto;
  width: 7px;
  height: 7px;
  border-right: 2px solid color-mix(in oklab, var(--hw-accent) 55%, var(--hw-muted));
  border-bottom: 2px solid color-mix(in oklab, var(--hw-accent) 55%, var(--hw-muted));
  transform: rotate(-45deg);
  transition: transform ${duration.menuClose}ms ${easing.out};
}
details.db-card:not(.wg-fold):not(.wg-advanced):not([open]):hover > summary::after { transform: translateX(2px) rotate(-45deg); }
details.db-card[open]:not(.wg-fold):not(.wg-advanced) > summary::after { transform: rotate(45deg); }
details.db-card:not([open]) > summary:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: 2px; }
:root[data-hw-theme='dark'] details.db-card:not([open]) { background: ${CARD_GRAIN}, linear-gradient(165deg, color-mix(in oklab, var(--hw-accent) 14%, var(--hw-surface)) 0%, var(--hw-surface) 50%, color-mix(in oklab, var(--hw-surface) 92%, #000)); border-color: color-mix(in oklab, var(--hw-accent) 18%, var(--hw-card-edge)); box-shadow: inset 0 1px 0 #ffffff12, 0 2px 0 -1px #00000066, 0 14px 26px -20px #000; }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) details.db-card:not([open]) { background: ${CARD_GRAIN}, linear-gradient(165deg, color-mix(in oklab, var(--hw-accent) 14%, var(--hw-surface)) 0%, var(--hw-surface) 50%, color-mix(in oklab, var(--hw-surface) 92%, #000)); border-color: color-mix(in oklab, var(--hw-accent) 18%, var(--hw-card-edge)); box-shadow: inset 0 1px 0 #ffffff12, 0 2px 0 -1px #00000066, 0 14px 26px -20px #000; } }
.db-card__title { margin: 0 0 4px; font-size: 15px; letter-spacing: -.01em; }
.db-card__hint { margin: 0 0 16px; color: var(--hw-muted); font-size: 13px; }

/* One element under the card, never a stack of them. */
.db-under {
  margin: -10px 14px 0;
  padding: 12px 16px 11px;
  border-radius: 0 0 16px 16px;
  font-size: 12.5px;
  font-weight: 600;
}
.db-under--lavender { background: var(--hw-under-lavender); color: var(--hw-under-lavender-ink); }
.db-under--peach { background: var(--hw-under-peach); color: var(--hw-under-peach-ink); }
.db-under--butter { background: var(--hw-under-butter); color: var(--hw-under-butter-ink); }
.db-under--mint { background: var(--hw-under-mint); color: var(--hw-under-mint-ink); }

.db-grid { display: grid; gap: 14px; }
.db-grid--2 { grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); }
.db-grid--3 { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
.db-grid--4 { grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }

.db-split { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; }
@media (min-width: 1100px) { .db-split { grid-template-columns: 340px minmax(0, 1fr); } }

/* ---------------------------------------------------------------- stats */

.db-stat { background: var(--hw-surface); border: 1px solid var(--hw-card-edge); border-radius: 16px; padding: 16px 18px; }
.db-stat__label { margin: 0; font-size: 12px; font-weight: 650; color: var(--hw-muted); }
.db-stat__value { margin: 6px 0 0; font-size: 26px; font-weight: 700; letter-spacing: -.02em; }

/* ---------------------------------------------------------------- table */

.db-tablewrap { overflow-x: auto; background: var(--hw-surface); border: 1px solid var(--hw-card-edge); border-radius: 18px; }
table.db-table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
.db-table th {
  text-align: start;
  padding: 11px 16px;
  background: var(--hw-inner);
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: .05em;
  text-transform: uppercase;
  color: var(--hw-muted);
  white-space: nowrap;
}
.db-table td { padding: 13px 16px; border-top: 1px solid var(--hw-hairline); vertical-align: middle; }
.db-table tbody tr { transition: background ${duration.menuClose}ms ${easing.out}; }
.db-table tbody tr:hover { background: var(--hw-inner); }
.db-table a { color: var(--hw-ink); font-weight: 600; }
.db-table a:hover { color: var(--hw-accent); }

.db-truncate { max-width: 380px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* --------------------------------------------------------------- pills */

.db-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  white-space: nowrap;
}
.db-pill--good { background: var(--hw-good-bg); color: var(--hw-good); }
.db-pill--warn { background: var(--hw-warn-bg); color: var(--hw-warn); }
.db-pill--bad { background: var(--hw-bad-bg); color: var(--hw-bad); }
.db-pill--info { background: var(--hw-info-bg); color: var(--hw-info); }
.db-pill--neutral { background: var(--hw-neutral-bg); color: var(--hw-neutral); }
.db-pill--accent { background: var(--hw-accent-soft); color: var(--hw-deep-violet); }
a.db-pill:hover { text-decoration: underline; }

.db-avatar {
  display: inline-grid;
  place-items: center;
  width: 28px; height: 28px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  flex: none;
}
.db-person { display: flex; align-items: center; gap: 9px; }
.db-person__name { font-weight: 620; }
.db-person__sub { font-size: 12px; color: var(--hw-muted); }

/* -------------------------------------------------------------- buttons */

.db-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 8px 14px;
  border-radius: 10px;
  font-weight: 620;
  font-size: 13.5px;
  border: 1px solid var(--hw-hairline);
  background: var(--hw-surface);
  color: var(--hw-ink2);
  transition: background ${duration.menuClose}ms ${easing.out},
              border-color ${duration.menuClose}ms ${easing.out},
              transform ${duration.menuClose}ms ${easing.out};
}
.db-btn:hover { background: var(--hw-control); color: var(--hw-ink); }
.db-btn:active { transform: scale(${scale.pressed}); }
.db-btn svg { width: 15px; height: 15px; flex: none; display: block; stroke-width: 2.2; }
.db-btn span { line-height: 1.2; }
.db-btn--primary { background: var(--hw-accent); border-color: var(--hw-accent); color: #fff; }
.db-btn--primary:hover { background: var(--hw-accent-hover); color: #fff; }
.db-btn--danger { color: var(--hw-bad); }
.db-btn--danger:hover { background: var(--hw-bad-bg); color: var(--hw-bad); }

/* --------------------------------------------------------------- inputs */

.db-field { display: block; margin-bottom: 16px; }
.db-logo-tip { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-top: 4px; padding: 14px 16px; border-radius: 14px; background: radial-gradient(color-mix(in srgb, var(--hw-accent) 8%, transparent) 1px, transparent 1.3px) 0 0/10px 10px, linear-gradient(120deg, color-mix(in srgb, var(--hw-accent) 9%, var(--hw-surface, #fff)), var(--hw-surface, #fff) 75%); box-shadow: 0 10px 24px -20px #3b1d7a66; animation: db-logo-tip-in .4s cubic-bezier(.22,1,.36,1); }
.db-logo-tip[hidden] { display: none; }
@keyframes db-logo-tip-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
.db-logo-tip__swatch { display: flex; flex: none; width: 44px; height: 30px; border-radius: 9px; overflow: hidden; box-shadow: inset 0 0 0 1px #17142514; }
.db-logo-tip__swatch i { flex: 1; display: grid; place-items: center; }
.db-logo-tip__swatch i:first-child { background: #fff; }
.db-logo-tip__swatch i:last-child { background: #231F33; }
.db-logo-tip__swatch i::before { content: ""; width: 10px; height: 10px; border-radius: 3px; background: #fff; }
.db-logo-tip__swatch i:first-child::before { background: #f4f2f8; }
.db-logo-tip__copy { display: grid; gap: 2px; flex: 1 1 240px; min-width: 0; }
.db-logo-tip__copy strong { font-size: 13px; }
.db-logo-tip__copy small { font-size: 12px; color: var(--hw-muted, #6f6a82); }
@media (max-width: 700px) { .db-logo-tip__swatch { display: none; } .db-logo-tip .db-btn { flex: 1 1 100%; min-height: 44px; } }
@media (prefers-reduced-motion: reduce) { .db-logo-tip { animation: none; } }
.db-field__label { display: block; font-size: 12.5px; font-weight: 650; margin-bottom: 5px; }
.db-field__opt { font-weight: 500; color: var(--hw-muted); }
.db-field__hint { margin: 4px 0 0; font-size: 12px; color: var(--hw-muted); }
.db-input, .db-select, .db-textarea {
  width: 100%;
  padding: 9px 12px;
  border-radius: 10px;
  background: var(--hw-control);
  border: 1px solid transparent;
  outline: none;
  transition: border-color ${duration.fieldError}ms ${easing.out}, background ${duration.menuClose}ms ${easing.out};
}
/* Our own chevron, as far from the right edge as the text is from the left. */
.db-select {
  appearance: none;
  -webkit-appearance: none;
  padding-right: 36px;
  background-image: ${SELECT_CHEVRON};
  background-repeat: no-repeat;
  background-position: right 12px center;
  background-size: 12px;
  cursor: pointer;
}
/*
 * The open list drawn by us too, where the browser lets a page style it (customizable select):
 * the same surface, corners and lavender selection as the rest of the dashboard, opening with a
 * short ease. Elsewhere the browser's own list still opens, under the same closed box.
 */
@supports (appearance: base-select) {
  .db-select, .db-select::picker(select) { appearance: base-select; }
  .db-select { display: block; }
  .db-select::picker-icon { display: none; }
  .db-select::picker(select) {
    margin-block: 6px;
    padding: 5px;
    min-width: anchor-size(width);
    max-height: min(340px, 60vh);
    border: 1px solid var(--hw-card-edge);
    border-radius: 13px;
    background: var(--hw-surface);
    color: var(--hw-ink);
    box-shadow: 0 18px 40px -18px rgba(38, 24, 80, .45), 0 2px 6px -2px rgba(38, 24, 80, .12);
    opacity: 0;
    transform: translateY(-4px) scale(.98);
    transform-origin: top center;
    transition: opacity ${duration.menuClose}ms ${easing.out}, transform ${duration.menuClose}ms ${easing.out}, display ${duration.menuClose}ms allow-discrete, overlay ${duration.menuClose}ms allow-discrete;
  }
  .db-select:open::picker(select) { opacity: 1; transform: none; }
  @starting-style { .db-select:open::picker(select) { opacity: 0; transform: translateY(-4px) scale(.98); } }
  .db-select option { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 9px; font-size: 13.5px; cursor: pointer; }
  .db-select option::checkmark { order: 1; margin-inline-start: auto; color: #6A2FD6; }
  .db-select option:hover, .db-select option:focus-visible { background: var(--hw-control); outline: none; }
  .db-select option:checked { background: #F0EAFE; color: #6A2FD6; font-weight: 650; }
  @media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .db-select option:checked { background: var(--hw-accent-soft); color: var(--hw-ink); } :root:not([data-hw-theme='light']) .db-select option::checkmark { color: var(--hw-ink); } }
  :root[data-hw-theme='dark'] .db-select option:checked { background: var(--hw-accent-soft); color: var(--hw-ink); }
  :root[data-hw-theme='dark'] .db-select option::checkmark { color: var(--hw-ink); }
}
.db-input:focus, .db-select:focus, .db-textarea:focus {
  border-color: var(--hw-accent-line);
  background-color: var(--hw-surface);
}
.db-textarea { resize: vertical; min-height: 92px; font-family: inherit; }
.db-textarea--code { font-family: ${MONO_STACK}; font-size: 13px; min-height: 220px; }
.db-field[data-invalid='true'] .db-input,
.db-field[data-invalid='true'] .db-select,
.db-field[data-invalid='true'] .db-textarea { border-color: var(--hw-bad); background-color: var(--hw-bad-bg); }
.db-error {
  display: block;
  margin-top: 5px;
  font-size: 12.5px;
  font-weight: 620;
  color: var(--hw-bad);
  animation: db-fielderror ${duration.fieldError}ms ${easing.out} both;
}
@keyframes db-fielderror {
  from { opacity: 0; transform: translateY(${travel.fieldError}px); }
  to { opacity: 1; transform: none; }
}

.db-switch { display: flex; align-items: flex-start; gap: 11px; padding: 11px 0; }
.db-switch + .db-switch { border-top: 1px solid var(--hw-hairline); }
.db-switches { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 28px; }
.db-switches .db-switch { border-top: 1px solid var(--hw-hairline); }
.db-switches .db-switch:nth-child(-n + 2) { border-top: 0; }
@media (max-width: 640px) { .db-switches { grid-template-columns: minmax(0, 1fr); } .db-switches .db-switch:nth-child(2) { border-top: 1px solid var(--hw-hairline); } }
.db-switch__text { flex: 1; }
.db-switch__title { font-weight: 620; font-size: 13.5px; }
.wg-fields { display: grid; gap: 10px; justify-items: start; margin-top: 4px; }
.wg-fields__toggle { gap: 6px; }
.wg-fields__menu { width: 100%; display: grid; gap: 10px; padding: 14px; border-radius: 14px; background: linear-gradient(180deg, color-mix(in oklab, var(--hw-accent, #7A3BEB) 6%, transparent), transparent 70%), var(--hw-surface, #fff); box-shadow: inset 0 0 0 1px var(--hw-hairline), 0 10px 24px -18px #1a172466; animation: wg-fields-in .18s ease-out; }
.wg-fields__menu[hidden], .wg-fields__fallback[hidden] { display: none; }
.wg-fields__list { display: flex; flex-wrap: wrap; gap: 6px; }
.wg-field-chip { display: inline-flex; align-items: baseline; gap: 6px; padding: 6px 10px; border: 0; border-radius: 999px; background: var(--hw-surface-2, #f4f2f8); color: inherit; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; box-shadow: inset 0 0 0 1px var(--hw-hairline); transition: background-color .15s ease-in-out, transform .15s ease-in-out; }
.wg-field-chip code { font-size: 11px; font-weight: 500; opacity: .6; }
.wg-field-chip:hover { transform: translateY(-1px); }
.wg-field-chip[aria-pressed="true"] { background: #F0EAFE; color: #6A2FD6; box-shadow: inset 0 0 0 1px #d9c9fb; }
.wg-fields__fallback { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; }
.wg-fields__fallback .db-field { flex: 1 1 220px; margin: 0; }
@keyframes wg-fields-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
.db-hc-studio { display: grid; grid-template-columns: minmax(0, 1fr) minmax(360px, 46%); gap: 20px; align-items: start; }
.db-hc-studio__settings { min-width: 0; }
.db-hc-preview { position: sticky; top: 16px; padding: 12px; display: grid; gap: 10px; }
.db-hc-preview__head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.db-hc-preview__head [data-draft-status] { flex: 1; min-width: 0; font-size: 13px; }
.db-hc-preview__frame { width: 100%; height: min(78vh, 760px); border: 1px solid var(--hw-hairline); border-radius: 10px; background: #fff; }
@media (max-width: 980px) { .db-hc-studio { grid-template-columns: 1fr; } .db-hc-preview { position: static; order: -1; } }
.db-switch__lock { margin-left: 8px; padding: 2px 8px; border-radius: 999px; background: #F0EAFE; color: #6A2FD6; font-size: 11px; font-weight: 650; vertical-align: 1px; }
.db-switch[data-locked] { cursor: default; }
.db-switch[data-locked] input { opacity: .55; }
.db-switch__hint { font-size: 12.5px; color: var(--hw-muted); margin-top: 2px; }
.db-switch input { appearance: none; width: 38px; height: 22px; border-radius: 999px; background: var(--hw-control); position: relative; cursor: pointer; flex: none; margin-top: 2px; transition: background ${duration.menuClose}ms ${easing.out}; }
.db-switch input::after {
  content: '';
  position: absolute;
  top: 3px; left: 3px;
  width: 16px; height: 16px;
  border-radius: 999px;
  background: var(--hw-surface);
  box-shadow: 0 1px 3px rgba(23,20,37,.25);
  transition: transform ${duration.menuClose}ms ${easing.spring};
}
.db-switch input:checked { background: var(--hw-accent); }
.db-switch input:checked::after { transform: translateX(16px); }

.db-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 14px; }
.db-search {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px;
  border-radius: 10px;
  background: var(--hw-surface);
  border: 1px solid var(--hw-hairline);
  min-width: 300px;
}
.db-search input { flex: 1; border: 0; background: none; outline: none; }
.db-search svg { width: 15px; height: 15px; color: var(--hw-muted); }

.db-top:has(+ .db-pagetabs) { border-bottom: 0; padding-bottom: 6px; }
.db-pagetabs { display: flex; gap: 26px; padding: 6px 26px 0; border-bottom: 1px solid var(--hw-hairline); background: var(--hw-ground); overflow-x: auto; scrollbar-width: none; }
.db-pagetabs a { position: relative; padding: 4px 0 12px; font-size: 14.5px; font-weight: 540; color: var(--hw-muted); white-space: nowrap; transition: color ${duration.menuClose}ms ${easing.out}; }
.db-pagetabs a:hover { color: var(--hw-ink); }
.db-pagetabs a[aria-current='page'] { color: var(--hw-ink); }
.db-pagetabs a[aria-current='page']::after { content: ''; position: absolute; inset: auto 0 -1px; height: 2px; border-radius: 2px; background: var(--hw-accent); }
.db-segment { display: inline-flex; padding: 3px; border-radius: 10px; background: var(--hw-control); gap: 2px; }
/* A long row of tabs scrolls inside itself on a phone instead of widening the page. */
.db-segment { max-width: 100%; overflow-x: auto; scrollbar-width: none; }
.db-segment::-webkit-scrollbar { display: none; }
.db-segment a { flex: none; }
.db-segment a {
  padding: 5px 11px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 620;
  color: var(--hw-ink2);
  transition: background ${duration.menuClose}ms ${easing.out};
}
.db-segment a[aria-current='page'] { background: var(--hw-surface); color: var(--hw-ink); box-shadow: 0 1px 2px rgba(23,20,37,.08); }

/* --------------------------------------------------------------- thread */

.db-thread { display: flex; flex-direction: column; gap: 12px; }
.db-msg { max-width: 78%; }
.db-msg--customer { align-self: flex-start; }
.db-msg--agent { align-self: flex-end; }
.db-msg__bubble {
  padding: 11px 14px;
  border-radius: 16px;
  font-size: 13.5px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
/* A rendered answer is HTML: its blocks space it, not the newlines between them. */
.db-msg__bubble--rich { white-space: normal; }
.db-msg__bubble--rich > :first-child { margin-top: 0; }
.db-msg__bubble--rich > :last-child { margin-bottom: 0; }
.db-msg__bubble--rich p, .db-msg__bubble--rich ul, .db-msg__bubble--rich ol, .db-msg__bubble--rich pre { margin: 0 0 8px; }
.db-msg__bubble--rich ul, .db-msg__bubble--rich ol { padding-inline-start: 20px; }
.db-msg__bubble--rich pre { white-space: pre; overflow-x: auto; }
.db-msg--customer .db-msg__bubble { background: var(--hw-inner); border-bottom-left-radius: 4px; }
.db-msg--agent .db-msg__bubble { background: var(--hw-accent-soft); color: var(--hw-ink); border-bottom-right-radius: 4px; }
.db-msg__meta { margin-top: 5px; font-size: 11.5px; color: var(--hw-muted); display: flex; gap: 8px; flex-wrap: wrap; }
.db-msg--agent .db-msg__meta { justify-content: flex-end; }
.db-msg__event { align-self: center; font-size: 12px; color: var(--hw-muted); }

.db-cite {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--hw-surface);
  border: 1px solid var(--hw-accent-line);
  color: var(--hw-deep-violet);
  font-size: 11.5px;
  font-weight: 650;
}
.db-tool {
  font-family: ${MONO_STACK};
  font-size: 11.5px;
  color: var(--hw-muted);
  background: var(--hw-inner);
  padding: 5px 9px;
  border-radius: 8px;
  margin-top: 6px;
  overflow-x: auto;
}

/* --------------------------------------------------------------- charts */

.db-chart { display: flex; align-items: flex-end; gap: 3px; height: 150px; padding-top: 10px; }
.db-chart__bar {
  flex: 1;
  min-width: 3px;
  background: var(--hw-accent-line);
  border-radius: 4px 4px 0 0;
  position: relative;
  transition: background ${duration.menuClose}ms ${easing.out};
  animation: db-grow ${duration.page}ms ${easing.out} both;
  transform-origin: bottom;
}
.db-chart__bar > i {
  position: absolute;
  inset: auto 0 0 0;
  background: var(--hw-accent);
  border-radius: 4px 4px 0 0;
  display: block;
}
.db-chart__bar:hover { background: var(--hw-accent); }
@keyframes db-grow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
.db-chart__axis { display: flex; justify-content: space-between; margin-top: 7px; font-size: 11px; color: var(--hw-muted); }

.db-bars { display: grid; gap: 9px; }
.db-bars__row { display: grid; grid-template-columns: 150px 1fr 46px; gap: 10px; align-items: center; font-size: 13px; }
/* Spans by default are inline, where height and overflow do nothing. */
.db-bars__track { display: block; height: 8px; border-radius: 999px; background: var(--hw-control); overflow: hidden; }
.db-bars__fill { display: block; height: 100%; border-radius: 999px; background: var(--hw-accent); animation: db-fill ${duration.page}ms ${easing.out} both; transform-origin: left; }
@keyframes db-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.db-bars__value { text-align: end; color: var(--hw-muted); font-variant-numeric: tabular-nums; }

/* -------------------------------------------------------------- notices */

.db-notice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px 16px;
  border-radius: 14px;
  font-size: 13.5px;
  margin-bottom: 16px;
  animation: db-notice ${duration.message}ms ${easing.spring} both;
}
@keyframes db-notice {
  from { opacity: 0; transform: translateY(-${travel.message}px); }
  to { opacity: 1; transform: none; }
}
.db-notice svg { width: 17px; height: 17px; flex: none; margin-top: 1px; }
.db-notice--bad { background: var(--hw-bad-bg); color: var(--hw-bad); }
.db-notice--warn { background: var(--hw-warn-bg); color: var(--hw-warn); }
.db-notice--info { background: var(--hw-info-bg); color: var(--hw-info); }
.db-notice--good { background: var(--hw-good-bg); color: var(--hw-good); }

/* ---------------------------------------------------------------- misc */

.db-kv { display: grid; grid-template-columns: auto 1fr; gap: 7px 14px; font-size: 13px; }
.db-kv dt { color: var(--hw-muted); }
.db-wh-events { margin-top: 12px; }
.db-wh-events > summary { cursor: pointer; font-weight: 600; font-size: 13px; }
.db-wh-events[open] > summary { margin-bottom: 10px; }
.db-wh-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin-top: 14px; }
.db-wh-pick { border: 0; padding: 0; margin: 0 0 14px; }
.db-wh-pick legend { display: flex; align-items: baseline; gap: 8px; }
.db-wh-pick legend .db-field__hint { margin: 0; font-weight: 500; }
.db-wh-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 8px; margin-top: 8px; }
.db-wh-event { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border: 1px solid var(--hw-hairline); border-radius: 12px; cursor: pointer; transition: background ${duration.menuClose}ms ${easing.out}, border-color ${duration.menuClose}ms ${easing.out}; }
.db-wh-event:hover { background: var(--hw-control); }
.db-wh-event input { margin-top: 2px; flex: none; }
.db-wh-event span { display: grid; gap: 3px; min-width: 0; }
.db-wh-event code { font-size: 12px; font-weight: 600; background: none; padding: 0; }
.db-wh-event small { font-size: 12px; color: var(--hw-muted); line-height: 1.4; }
.db-wh-event:has(input:checked) { background: #F0EAFE; border-color: #d9c8fb; }
.db-wh-event:has(input:checked) code { color: #6A2FD6; }
:root[data-hw-theme='dark'] .db-wh-event:has(input:checked) { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); }
:root[data-hw-theme='dark'] .db-wh-event:has(input:checked) code { color: var(--hw-ink); }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .db-wh-event:has(input:checked) { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); } :root:not([data-hw-theme='light']) .db-wh-event:has(input:checked) code { color: var(--hw-ink); } }
.db-kv dd { margin: 0; font-weight: 600; overflow-wrap: anywhere; }

.db-tagrow { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.db-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--hw-control);
  font-size: 11.5px;
  font-weight: 620;
}
.db-tag button { color: var(--hw-muted); display: inline-grid; place-items: center; }
.db-tag button:hover { color: var(--hw-bad); }

.db-code {
  font-family: ${MONO_STACK};
  font-size: 12.5px;
  background: var(--hw-inner);
  border: 1px solid var(--hw-hairline);
  border-radius: 12px;
  padding: 13px 15px;
  overflow-x: auto;
  white-space: pre;
}

.db-prompt { margin-top: 14px; }
.db-prompt>details { margin-top: 10px; }
.db-agent-instruction { white-space: normal; max-width: 100%; }
.db-flash { display: inline-grid; place-items: center; }
.db-flash>.db-flash-label, .db-flash>.db-flash-done { grid-area: 1/1; display: inline-flex; align-items: center; justify-content: center; gap: 5px; transition: opacity .4s cubic-bezier(.4,0,.2,1), transform .4s cubic-bezier(.4,0,.2,1); }
.db-flash>.db-flash-done { opacity: 0; transform: translateY(6px); white-space: nowrap; }
.db-flash--done>.db-flash-label { opacity: 0; transform: translateY(-6px); }
.db-flash--done>.db-flash-done { opacity: 1; transform: none; transition-delay: .12s; }
@media (prefers-reduced-motion: reduce) { .db-flash>.db-flash-label, .db-flash>.db-flash-done { transition: none; transform: none; } }
.db-sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; padding: 0; }
.db-agent-copied { animation: db-agent-copy .24s ease-out; }
@keyframes db-agent-copy { from { transform: scale(.97); opacity: .7; } to { transform: scale(1); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .db-agent-copied { animation: none; } }
.db-prompt summary { cursor: pointer; font-weight: 600; color: var(--hw-accent); }
.db-prompt__hint { color: var(--hw-muted); margin: 8px 0; }
.db-prompt__text { white-space: pre-wrap; max-height: 320px; overflow-y: auto; margin-bottom: 10px; }
/* The copy button the setup prompt panel draws. */
.db-prompt .db-button {
  display: inline-flex; align-items: center; gap: 7px; padding: 8px 14px; border-radius: 10px;
  font-weight: 620; font-size: 13.5px; border: 1px solid var(--hw-hairline);
  background: var(--hw-surface); color: var(--hw-ink2); cursor: pointer;
}
.db-prompt .db-button:hover { background: var(--hw-control); color: var(--hw-ink); }

.db-muted { color: var(--hw-muted); }
.db-right { text-align: end; }
.db-nums { font-variant-numeric: tabular-nums; }
.db-link { color: var(--hw-accent); font-weight: 620; }
.db-link:hover { text-decoration: underline; }
.db-rowactions { display: inline-flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
.db-rowactions form { margin: 0; }
/* A row's "..." menu. The list sits over the rows below it; a table that has one lets it out of
   the frame (.db-tablewrap--menus), with the header's corners rounded by hand instead. */
.db-more { position: relative; display: inline-block; }
.db-more__toggle { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; color: var(--hw-muted); cursor: pointer; list-style: none; transition: background ${duration.menuClose}ms ${easing.out}, color ${duration.menuClose}ms ${easing.out}; }
.db-more__toggle::-webkit-details-marker { display: none; }
.db-more__toggle:hover, .db-more[open] > .db-more__toggle { background: var(--hw-control); color: var(--hw-ink); }
.db-more__toggle:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: 2px; }
.db-more__list { position: absolute; z-index: 20; top: calc(100% + 6px); inset-inline-end: 0; display: flex; flex-direction: column; gap: 2px; width: max-content; min-width: 176px; padding: 6px; border: 1px solid var(--hw-card-edge); border-radius: 14px; background: var(--hw-surface); box-shadow: 0 1px 2px #1a17240d, 0 18px 40px -18px #1a172452; animation: db-more-in ${duration.menuClose}ms ${easing.out}; }
@keyframes db-more-in { from { opacity: 0; transform: translateY(-4px); } }
@media (prefers-reduced-motion: reduce) { .db-more__list { animation: none; } }
.db-more__list form { margin: 0; display: contents; }
.db-more__item { display: flex; align-items: center; gap: 9px; width: 100%; padding: 8px 10px; border: 0; border-radius: 9px; background: none; font: inherit; font-size: 13.5px; font-weight: 560; color: var(--hw-ink); text-align: start; white-space: nowrap; cursor: pointer; }
.db-table a.db-more__item { font-weight: 560; }
.db-more__item svg { flex: none; color: var(--hw-muted); }
.db-more__item:hover, .db-more__item:focus-visible { background: var(--hw-inner); color: var(--hw-ink); outline: none; }
.db-more__item--danger, .db-more__item--danger svg { color: var(--hw-bad); }
.db-more__item--danger:hover, .db-more__item--danger:focus-visible { background: var(--hw-bad-bg); color: var(--hw-bad); }
.db-tablewrap--menus { overflow: visible; }
.db-tablewrap--menus th:first-child { border-start-start-radius: 17px; }
.db-tablewrap--menus th:last-child { border-start-end-radius: 17px; }
.db-tablewrap--menus tbody tr:last-child td:first-child { border-end-start-radius: 17px; }
.db-tablewrap--menus tbody tr:last-child td:last-child { border-end-end-radius: 17px; }
button[disabled], .db-btn[disabled] { opacity: .6; cursor: progress; }

/* ------------------------------------------------- config-only and secrets */

.db-configonly__list { display: grid; gap: 0; }
.db-configonly { display: grid; grid-template-columns: minmax(180px, auto) auto 1fr; gap: 4px 14px; align-items: baseline; padding: 10px 0; font-size: 13px; }
.db-configonly + .db-configonly { border-top: 1px solid var(--hw-hairline); }
.db-configonly__where { font-size: 11.5px; font-weight: 700; color: var(--hw-muted); white-space: nowrap; }
.db-configonly__why { color: var(--hw-ink2); }
@media (max-width: 760px) { .db-configonly { grid-template-columns: 1fr; } }

.db-secret { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 10px 0; font-size: 13px; }
.db-secret + .db-secret { border-top: 1px solid var(--hw-hairline); }
.db-secret__label { font-weight: 620; min-width: 170px; }
.db-secret__hint { color: var(--hw-muted); font-size: 12.5px; flex-basis: 100%; }
[data-check][data-tone='warn'] { color: var(--hw-warn); font-weight: 620; }

/* ------------------------------------------------------ confidence, review */

.db-meter { display: inline-flex; align-items: center; gap: 7px; vertical-align: middle; }
.db-meter__track { display: block; width: 64px; height: 6px; border-radius: 999px; background: var(--hw-control); overflow: hidden; }
.db-meter__fill { display: block; height: 100%; border-radius: 999px; background: var(--hw-accent); }
.db-meter--good .db-meter__fill { background: var(--hw-good); }
.db-meter--warn .db-meter__fill { background: var(--hw-warn); }
.db-meter--bad .db-meter__fill { background: var(--hw-bad); }
.db-meter__value { font-size: 12px; font-weight: 700; color: var(--hw-ink2); }

.db-review { margin-top: 8px; font-size: 12.5px; background: var(--hw-surface); border: 1px solid var(--hw-hairline); border-radius: 12px; padding: 8px 12px; }
.db-review summary { cursor: pointer; display: flex; flex-wrap: wrap; align-items: center; gap: 10px; list-style: none; }
.db-review summary::-webkit-details-marker { display: none; }
.db-review__label { font-weight: 700; color: var(--hw-ink2); }
.db-review__certainty { color: var(--hw-muted); }
.db-review__reason { margin: 10px 0 0; color: var(--hw-ink2); line-height: 1.5; }
.db-review__sources { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12.5px; }
.db-review__sources caption { text-align: start; font-weight: 700; color: var(--hw-muted); padding-bottom: 4px; }
.db-review__sources th { text-align: start; font-size: 11px; color: var(--hw-muted); font-weight: 700; padding: 4px 6px; }
.db-review__sources td { padding: 5px 6px; border-top: 1px solid var(--hw-hairline); }
/* A cited passage: lavender fill, violet title. Never a rail down the side. */
.db-review__sources tr[data-cited='true'] td { background: #F0EAFE; }
.db-review__sources tr[data-cited='true'] td:nth-child(2) { color: #6A2FD6; font-weight: 650; }

a.db-cite:hover { background: var(--hw-accent-soft); }
.db-cite__how { font-weight: 600; color: var(--hw-muted); margin-inline-start: 2px; }
.db-cite__how::before { content: '· '; }
.db-cite--expected { background: #F0EAFE; color: #6A2FD6; }

/* ------------------------------------------------------- home block editor */

.db-blocks__list { list-style: none; margin: 0 0 12px; padding: 0; display: grid; gap: 8px; }
.db-blocks__row { border: 1px solid var(--hw-hairline); border-radius: 14px; background: var(--hw-surface); transition: border-color ${duration.menuClose}ms ${easing.out}, box-shadow ${duration.menuClose}ms ${easing.out}; }
.db-blocks__row[data-open] { border-color: var(--hw-accent-line); box-shadow: 0 10px 24px -20px rgba(58, 30, 120, .5); }
.db-blocks__head { display: flex; align-items: center; gap: 10px; padding: 8px 10px 8px 12px; }
.db-blocks__icon { flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px; background: var(--hw-accent-soft); color: var(--hw-accent); }
.db-blocks__icon svg { width: 15px; height: 15px; }
.db-blocks__name { flex: 1 1 auto; min-width: 0; display: flex; align-items: baseline; gap: 8px; padding: 4px 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 680; font-size: 13.5px; text-align: start; cursor: pointer; }
.db-blocks__name > span:first-child { white-space: nowrap; }
.db-blocks__own { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; color: var(--hw-muted); }
.db-blocks__name:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: 2px; border-radius: 6px; }
.db-blocks__pages { flex: none; max-width: 40%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 3px 9px; border-radius: 999px; background: #F0EAFE; color: #6A2FD6; font-size: 11.5px; font-weight: 650; }
.db-blocks__pages[hidden] { display: none; }
.db-blocks__moves { flex: none; display: inline-flex; gap: 4px; }
.db-blocks__body { padding: 0 14px 14px; border-top: 1px solid var(--hw-hairline); }
.db-blocks[data-ready] .db-blocks__row:not([data-open]) .db-blocks__body, .wg-versions[data-ready] .db-blocks__row:not([data-open]) .db-blocks__body { display: none; }
.wg-stages [hidden], .wg-status-tab [hidden] { display: none !important; }
.db-blocks__hint { margin: 10px 0 0; color: var(--hw-muted); font-size: 12.5px; }
.db-blocks__body .db-field { margin: 10px 0 0; }
.db-blocks__add { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.db-blocks__addlabel { font-size: 12.5px; font-weight: 650; color: var(--hw-muted); margin-inline-end: 2px; }
.db-blocks__chip { display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px; border-radius: 999px; border: 1px dashed var(--hw-accent-line); background: var(--hw-surface); color: var(--hw-ink); font: inherit; font-size: 12.5px; font-weight: 620; cursor: pointer; transition: background ${duration.menuClose}ms ${easing.out}, transform ${duration.menuClose}ms ${easing.out}; }
.db-blocks__chip svg { width: 14px; height: 14px; color: var(--hw-accent); }
.db-blocks__chip:hover { background: var(--hw-accent-soft); border-style: solid; transform: translateY(-1px); }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .db-blocks__pages { background: var(--hw-accent-soft); color: var(--hw-ink); } }
:root[data-hw-theme='dark'] .db-blocks__pages { background: var(--hw-accent-soft); color: var(--hw-ink); }

/* ------------------------------------------------------- the widget stages */

.wg-steps { display: flex; align-items: center; gap: 0; padding: 6px; margin-bottom: 22px; border-radius: 18px; background: var(--hw-surface); border: 1px solid var(--hw-card-edge); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55), 0 8px 20px -14px rgba(34, 24, 51, 0.32); container-type: inline-size; overflow-x: auto; scrollbar-width: none; }
.wg-steps::-webkit-scrollbar { display: none; }
.wg-stages:not([data-ready]) .wg-steps, .wg-stages:not([data-ready]) .wg-stage__foot { display: none; }
.wg-stages[data-ready] .wg-stage:not([data-current]) { display: none; }
.wg-stages[data-ready] .wg-stage[data-current] { animation: db-rise ${duration.page}ms ${easing.out} both; }
.wg-stages:not([data-ready]) .wg-stage + .wg-stage { margin-top: 30px; }
.wg-step { position: relative; flex: 1 1 auto; display: flex; align-items: center; gap: 9px; min-width: 0; padding: 8px 10px; border: 0; border-radius: 13px; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; transition: background ${duration.menuClose}ms ${easing.out}; }
.wg-step:hover { background: var(--hw-control); }
.wg-step:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: 1px; }
.wg-step__num { flex: none; display: grid; place-items: center; width: 26px; height: 26px; border-radius: 999px; background: var(--hw-control); color: var(--hw-muted); font-size: 12px; font-weight: 750; transition: background ${duration.menuClose}ms ${easing.out}, color ${duration.menuClose}ms ${easing.out}; }
.wg-step__text { display: grid; min-width: 0; }
.wg-step__title { font-weight: 680; font-size: 13.5px; white-space: nowrap; }
.wg-step__sum { font-size: 11.5px; color: var(--hw-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.wg-step[aria-selected='true'] { cursor: default; }
.wg-step[aria-selected='true']:hover { background: none; }
.wg-step[aria-selected='true'] .wg-step__title { color: #6A2FD6; }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .wg-step[aria-selected='true'] .wg-step__title { color: #c4a6fa; } :root:not([data-hw-theme='light']) .wg-steps { box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 8px 20px -14px rgba(0, 0, 0, 0.6); } }
:root[data-hw-theme='dark'] .wg-step[aria-selected='true'] .wg-step__title { color: #c4a6fa; }
:root[data-hw-theme='dark'] .wg-steps { box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 8px 20px -14px rgba(0, 0, 0, 0.6); }
@container (max-width: 820px) { .wg-step__sum { display: none; } }
/* The path: a line between the steps, filled in behind the ones already done. */
.wg-step:not(:last-child)::after { content: ''; flex: 1 1 auto; min-width: 12px; height: 2px; margin-inline-start: 2px; border-radius: 2px; background: var(--hw-card-edge); transition: background ${duration.page}ms ${easing.out}; }
.wg-step[data-done]:not(:last-child)::after { background: color-mix(in srgb, var(--hw-accent) 40%, transparent); }
.wg-step[data-done] .wg-step__num { font-size: 0; background: color-mix(in srgb, var(--hw-accent) 12%, var(--hw-surface)); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--hw-accent) 28%, transparent); }
.wg-step[data-done] .wg-step__num::before { content: ''; width: 13px; height: 13px; background: var(--hw-accent); -webkit-mask: ${TICK} center / contain no-repeat; mask: ${TICK} center / contain no-repeat; }
.wg-step[aria-selected='true'] .wg-step__num { background: var(--hw-accent); color: #fff; box-shadow: 0 0 0 4px color-mix(in srgb, var(--hw-accent) 14%, transparent), 0 6px 14px -8px var(--hw-accent); }
@container (max-width: 660px) { .wg-step { gap: 0; padding: 7px 4px; } .wg-step[aria-selected='true'] { flex: none; gap: 8px; padding-inline-end: 10px; } .wg-step:not([aria-selected='true']) .wg-step__text { display: none; } .wg-step:not(:last-child)::after { min-width: 6px; margin-inline: 4px 0; } }
@media (prefers-reduced-motion: reduce) { .wg-step:not(:last-child)::after { transition: none; } }
.wg-stage__foot { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-top: 18px; }
.wg-stage__done { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; }
.wg-stage__done svg { color: var(--hw-good, #0F9D76); }
.db-linkbtn { border: 0; background: none; padding: 0; font: inherit; color: var(--hw-accent); font-weight: 620; cursor: pointer; }
.db-linkbtn:hover { text-decoration: underline; }

/* Picture tiles: radio buttons underneath, so arrows move and a choice saves at once. */
.wg-tiles { border: 0; margin: 0 0 16px; padding: 0; min-width: 0; }
.wg-tiles > legend { padding: 0; }
.wg-tiles + .wg-tiles { margin-top: 4px; }
.wg-tiles__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 10px; }
.wg-tile { position: relative; display: block; cursor: pointer; }
.wg-tile input { position: absolute; top: 10px; left: 10px; width: 1px; height: 1px; margin: 0; opacity: 0; }
.wg-tile__card { display: grid; gap: 8px; padding: 8px 8px 9px; border-radius: 14px; border: 1px solid var(--hw-hairline); background: var(--hw-surface); transition: border-color ${duration.menuClose}ms ${easing.out}, background ${duration.menuClose}ms ${easing.out}, transform ${duration.menuClose}ms ${easing.out}, box-shadow ${duration.menuClose}ms ${easing.out}; }
.wg-tile:hover .wg-tile__card { border-color: var(--hw-accent-line); transform: translateY(-1px); box-shadow: 0 10px 22px -18px rgba(58, 30, 120, .55); }
.wg-tile input:checked + .wg-tile__card { background: #F0EAFE; border-color: #C9B8F5; }
.wg-tile input:checked + .wg-tile__card .wg-tile__label { color: #6A2FD6; }
.wg-tile input:focus-visible + .wg-tile__card { outline: 2px solid var(--hw-accent); outline-offset: 2px; }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .wg-tile input:checked + .wg-tile__card { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); } :root:not([data-hw-theme='light']) .wg-tile input:checked + .wg-tile__card .wg-tile__label { color: var(--hw-ink); } }
:root[data-hw-theme='dark'] .wg-tile input:checked + .wg-tile__card { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); }
:root[data-hw-theme='dark'] .wg-tile input:checked + .wg-tile__card .wg-tile__label { color: var(--hw-ink); }
.wg-tile__art { display: block; }
.wg-tile__label { font-size: 12.5px; font-weight: 650; text-align: center; }

.wg-art { position: relative; display: block; height: 58px; border-radius: 10px; overflow: hidden; background: var(--hw-ground); }
.wg-art--theme { display: grid; align-content: start; gap: 5px; padding: 0 0 8px; }
.wg-art--theme .wg-art__bar { height: 18px; background: var(--wg-accent); margin-bottom: 4px; }
.wg-art__line { display: block; height: 5px; margin: 0 10px; border-radius: 3px; background: rgba(120, 110, 150, .35); }
.wg-art__line--short { width: 45%; }
.wg-art--light { background: #fff; box-shadow: inset 0 0 0 1px #ECE9F3; }
.wg-art--dark { background: #1C1924; }
.wg-art--dark .wg-art__line { background: rgba(255, 255, 255, .22); }
.wg-art--system { background: linear-gradient(115deg, #fff 0 50%, #1C1924 50% 100%); box-shadow: inset 0 0 0 1px #ECE9F3; }
.wg-art--pattern { background: var(--wg-accent); }
.wg-art__wash { position: absolute; inset: 0; display: grid; place-items: center; color: #fff; opacity: .5; }
.wg-art__hi { position: absolute; left: 10px; bottom: 10px; width: 46%; height: 7px; border-radius: 4px; background: rgba(255, 255, 255, .85); box-shadow: 0 10px 0 -1px rgba(255, 255, 255, .45); bottom: 18px; }
.wg-tiles--patterns .wg-tiles__grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }
@media (max-width: 640px) { .wg-tiles--patterns .wg-tiles__grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.wg-tiles__hint { margin: -6px 0 0; }
.wg-art--bubbles { display: grid; align-content: center; gap: 6px; padding: 0 10px; background: var(--hw-inner, var(--hw-ground)); }
.wg-art__bubble { display: block; width: 62%; height: 14px; background: rgba(120, 110, 150, .3); }
.wg-art__bubble--me { justify-self: end; width: 48%; background: var(--wg-accent); }
.wg-art--corner { padding-top: 10px; display: grid; align-content: start; gap: 5px; background: var(--hw-inner, var(--hw-ground)); box-shadow: inset 0 0 0 1px var(--hw-hairline); }
.wg-art__dot { position: absolute; bottom: 8px; width: 16px; height: 16px; border-radius: 6px; background: var(--wg-accent); box-shadow: 0 6px 12px -6px var(--wg-accent); }
.wg-art--right .wg-art__dot { right: 8px; }
.wg-art--left .wg-art__dot { left: 8px; }

/* The accent: a swatch that opens the picker, its hex, and quick picks. */
.wg-color__row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.wg-color__swatch { position: relative; flex: none; width: 42px; height: 42px; border-radius: 12px; cursor: pointer; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .08), 0 8px 18px -12px var(--wg-accent); transition: transform ${duration.menuClose}ms ${easing.out}; }
.wg-color__swatch:hover { transform: scale(1.04); }
.wg-color__swatch input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; border: 0; padding: 0; }
.wg-color__swatch:has(input:focus-visible) { outline: 2px solid var(--hw-accent); outline-offset: 2px; }
.wg-color__hex { width: 112px; font-family: ${MONO_STACK}; font-size: 13px; text-transform: uppercase; }
.wg-color__presets { display: inline-flex; flex-wrap: wrap; gap: 6px; }
.wg-color__preset { width: 24px; height: 24px; border-radius: 999px; border: 0; padding: 0; cursor: pointer; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .1); transition: transform ${duration.menuClose}ms ${easing.out}, box-shadow ${duration.menuClose}ms ${easing.out}; }
.wg-color__preset:hover { transform: scale(1.12); }
.wg-color__preset[aria-pressed='true'] { box-shadow: 0 0 0 2px var(--hw-surface), 0 0 0 4px currentColor; color: var(--hw-ink); }

.wg-range__out { float: right; font-weight: 600; color: var(--hw-muted); font-variant-numeric: tabular-nums; }
.wg-range input { width: 100%; margin: 10px 0 4px; accent-color: var(--hw-accent); }

.wg-ideas { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.wg-ideas li { display: flex; gap: 12px; align-items: flex-start; font-size: 13.5px; color: var(--hw-ink2); }
.wg-ideas strong { color: var(--hw-ink); }
.wg-ideas__icon { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 10px; background: var(--hw-accent-soft); color: var(--hw-accent); }
.wg-ideas__icon svg { width: 16px; height: 16px; }
.wg-tabs .db-switch { padding: 9px 0; flex: 1; min-width: 0; align-items: center; }
.wg-tabs .db-switch input { margin-top: 0; }
.wg-tabs__list { list-style: none; margin: 0; padding: 0; position: relative; }
.wg-tab-row { display: flex; align-items: center; gap: 6px; position: relative; border-radius: 12px; background: var(--hw-surface); transition: transform ${duration.composerSettle}ms ${easing.out}, box-shadow ${duration.composerSettle}ms ${easing.out}; }
.wg-tab-row + .wg-tab-row { border-top: 1px solid var(--hw-line); }
.wg-tab-row__handle { flex: none; display: grid; place-items: center; width: 28px; height: 36px; margin-left: -6px; border: 0; border-radius: 8px; background: none; color: var(--hw-muted); cursor: grab; touch-action: none; transition: color ${duration.menuClose}ms ${easing.out}, background ${duration.menuClose}ms ${easing.out}; }
.wg-tab-row__handle:hover { color: var(--hw-ink); background: var(--hw-control); }
.wg-tab-row__handle:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: 1px; }
.wg-tabs--sorting { cursor: grabbing; user-select: none; }
.wg-tabs--sorting .wg-tab-row__handle { cursor: grabbing; }
.wg-tab-row.is-dragging { z-index: 2; transition: box-shadow ${duration.composerSettle}ms ${easing.out}; box-shadow: 0 1px 2px rgba(20,16,40,.06), 0 12px 28px -8px rgba(60,30,140,.28); border-top-color: transparent; }
.wg-tab-row.is-dragging + .wg-tab-row { border-top-color: transparent; }
.wg-tab-row.is-lifted { box-shadow: 0 0 0 2px var(--hw-accent-soft), 0 10px 24px -10px rgba(60,30,140,.25); }
@media (prefers-reduced-motion: reduce) { .wg-tab-row, .wg-tab-row.is-dragging { transition: none; } }
.wg-advanced { padding: 0; }
.wg-advanced > summary { display: flex; align-items: center; gap: 10px; padding: 16px 20px; cursor: pointer; list-style: none; border-radius: inherit; transition: background ${duration.menuClose}ms ${easing.out}; }
.wg-advanced > summary::-webkit-details-marker { display: none; }
.wg-advanced > summary:hover { background: var(--hw-control); }
.wg-advanced > summary:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: -2px; }
.wg-advanced__title { font-weight: 700; font-size: 14px; }
.wg-advanced__sum { flex: 1; min-width: 0; font-size: 12.5px; color: var(--hw-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.wg-advanced > summary svg { flex: none; color: var(--hw-muted); transition: transform ${duration.menuClose}ms ${easing.out}; }
.wg-advanced[open] > summary svg { transform: rotate(90deg); }
.wg-advanced__body { padding: 4px 20px 20px; display: grid; gap: 14px; }
.wg-advanced[open] .wg-advanced__body { animation: db-rise ${duration.page}ms ${easing.out} both; }
.wg-where { border: 0; margin: 0; padding: 0; display: grid; gap: 8px; min-width: 0; }
.wg-where > legend { padding: 0; margin-bottom: 8px; }
.wg-choice { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 13px; border: 1px solid var(--hw-hairline); background: var(--hw-surface); cursor: pointer; font-size: 13.5px; transition: border-color ${duration.menuClose}ms ${easing.out}, background ${duration.menuClose}ms ${easing.out}; }
.wg-choice:hover { border-color: var(--hw-accent-line); }
.wg-choice input { accent-color: var(--hw-accent); margin: 0; }
.wg-choice:has(input:checked) { background: #F0EAFE; border-color: #C9B8F5; }
.wg-choice:has(input:checked) strong { color: #6A2FD6; }
:root[data-hw-theme='dark'] .wg-choice:has(input:checked) { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); }
:root[data-hw-theme='dark'] .wg-choice:has(input:checked) strong { color: var(--hw-ink); }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .wg-choice:has(input:checked) { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); } :root:not([data-hw-theme='light']) .wg-choice:has(input:checked) strong { color: var(--hw-ink); } }
.wg-where__some { padding: 6px 0 0 4px; }
.wg-where__except { margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--hw-hairline); }
.wg-urls { display: grid; gap: 8px; justify-items: start; }
.wg-urls__list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; width: 100%; }
.wg-urls__list:empty { display: none; }
.wg-url { display: grid; grid-template-columns: minmax(130px, 170px) minmax(0, 1fr) auto; gap: 8px; align-items: center; animation: db-rise ${duration.page}ms ${easing.out} both; }
.wg-url__value { font-family: ${MONO_STACK}; font-size: 13px; }
.wg-urls__add { display: inline-flex; align-items: center; gap: 6px; font-weight: 650; }
.wg-urls__add svg { width: 14px; height: 14px; }
.db-blocks__chip[hidden] { display: none; }
.db-blocks__needs { padding: 1px 7px; border-radius: 999px; background: var(--hw-control); color: var(--hw-muted); font-size: 11px; font-weight: 650; }
.db-blocks__head .db-blocks__needs { flex: none; }
.wg-connect { display: grid; grid-template-columns: auto 1fr; gap: 10px 12px; align-items: start; padding: 14px; border-radius: 14px; background: radial-gradient(120% 140% at 100% 0%, color-mix(in srgb, var(--wg-accent, var(--hw-accent)) 12%, transparent), transparent 60%), var(--hw-control); }
.wg-connect__icon { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 11px; color: #fff; background: linear-gradient(150deg, color-mix(in srgb, var(--wg-accent, var(--hw-accent)) 80%, #fff), var(--wg-accent, var(--hw-accent))); box-shadow: 0 8px 16px -8px color-mix(in srgb, var(--wg-accent, var(--hw-accent)) 70%, transparent); }
.wg-connect__text { display: grid; gap: 2px; font-size: 12.5px; color: var(--hw-muted); }
.wg-connect__text strong { color: var(--hw-ink); font-size: 13.5px; }
.wg-connect__providers { grid-column: 2; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.wg-connect__or { font-size: 12px; color: var(--hw-muted); }
.wg-connect__go { grid-column: 2; justify-self: start; }
.wg-ecard__stage { display: grid; place-items: center; padding: 22px 16px; margin: 4px 0 14px; border-radius: 16px; background: radial-gradient(100% 120% at 0% 0%, color-mix(in srgb, var(--wg-accent) 10%, transparent), transparent 60%), var(--hw-control); }
.wg-ecard__card { width: min(320px, 100%); padding: 14px; border-radius: 18px; background: radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, var(--wg-accent) 10%, transparent), transparent 62%), var(--hw-surface); border: 1px solid color-mix(in srgb, var(--wg-accent) 34%, var(--hw-hairline)); box-shadow: 0 0 0 4px color-mix(in srgb, var(--wg-accent) 9%, transparent), 0 14px 30px -18px color-mix(in srgb, var(--wg-accent) 60%, transparent); }
.wg-ecard__title { margin: 0 0 10px; font-size: 13.5px; font-weight: 700; color: var(--hw-ink); }
.wg-ecard__row { display: flex; gap: 6px; margin-bottom: 8px; }
.wg-ecard__card[data-names='split'] [data-ecard-names='one'], .wg-ecard__card[data-names='one'] [data-ecard-names='split'], .wg-ecard__card[data-names='none'] [data-ecard-names] { display: none; }
.wg-ecard__box { flex: 1; min-width: 0; height: 36px; padding: 0 10px; display: flex; align-items: center; border-radius: 10px; background: var(--hw-control); color: var(--hw-muted); font-size: 12.5px; }
.wg-ecard__save { display: inline-flex; align-items: center; height: 36px; padding: 0 12px; border-radius: 10px; background: var(--wg-accent); color: #fff; font-size: 12.5px; font-weight: 700; }
.wg-ecard__consent { margin: 9px 2px 0; font-size: 11.5px; line-height: 1.45; color: var(--hw-muted); }
.wg-ecard__consent[hidden] { display: none; }
.wg-ecard[hidden] { display: none; }
.wg-ecard__options { display: grid; gap: 12px; }
.wg-bounce { display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: center; padding: 12px 14px; border-radius: 14px; background: var(--hw-control); }
.wg-bounce__icon { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 10px; background: var(--hw-surface); color: var(--wg-accent, var(--hw-accent)); }
.wg-bounce[data-on='true'] .wg-bounce__icon { background: var(--wg-accent, var(--hw-accent)); color: #fff; }
.wg-bounce__text { display: grid; gap: 2px; font-size: 12.5px; color: var(--hw-muted); }
.wg-bounce__text strong { color: var(--hw-ink); font-size: 13.5px; }
.wg-vtabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
.wg-vtab { display: inline-flex; align-items: center; gap: 6px; padding: 7px 13px; border-radius: 999px; border: 1px solid var(--hw-hairline); background: var(--hw-surface); color: var(--hw-ink); font: inherit; font-size: 13px; font-weight: 650; cursor: pointer; transition: background ${duration.menuClose}ms ${easing.out}, border-color ${duration.menuClose}ms ${easing.out}; }
.wg-vtab:hover { border-color: var(--hw-accent-line); }
.wg-vtab:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: 2px; }
.wg-vtab[aria-selected='true'] { background: #F0EAFE; border-color: #C9B8F5; color: #6A2FD6; }
.wg-vtab[hidden], .wg-vmore[hidden] { display: none; }
.wg-vmore { position: relative; display: inline-flex; }
.wg-vtab--more svg { transform: rotate(90deg); color: var(--hw-muted); }
.wg-vmenu { position: absolute; z-index: 20; top: calc(100% + 6px); right: 0; width: min(280px, 80vw); padding: 8px; border-radius: 14px; border: 1px solid var(--hw-card-edge); background: var(--hw-surface); box-shadow: 0 1px 2px #1a172414, 0 18px 40px -16px #1a172459; animation: db-rise ${duration.menuClose}ms ${easing.out} both; }
.wg-vmenu[hidden] { display: none; }
.wg-vmenu .db-input { height: 34px; font-size: 13px; }
.wg-vmenu__list { display: grid; gap: 2px; max-height: 260px; overflow-y: auto; margin-top: 6px; }
.wg-vmenu__item { text-align: left; padding: 8px 10px; border: 0; border-radius: 9px; background: none; color: var(--hw-ink); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wg-vmenu__item:hover, .wg-vmenu__item:focus-visible { background: var(--hw-control); outline: none; }
.wg-vmenu__item[aria-current='true'] { background: #F0EAFE; color: #6A2FD6; }
.wg-vmenu__empty { margin: 8px 4px 2px; font-size: 12.5px; color: var(--hw-muted); }
.wg-status-providers { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 10px 0 0; font-size: 12.5px; color: var(--hw-muted); }
.wg-status-provider { display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px; border-radius: 999px; background: var(--hw-control); color: var(--hw-ink); font-weight: 600; font-size: 12px; }
.wg-status-provider[data-on] { background: #F0EAFE; color: #6A2FD6; }
.wg-status-provider .wg-status-provider__mark { display: none; width: 13px; height: 13px; flex: none; background: center / contain no-repeat; }
.db-blocks__chipicon, [data-block-mark] { display: inline-flex; align-items: center; justify-content: center; background: center / contain no-repeat; }
.wg-status-tab .db-card { margin: 0; }
.wg-status-live { display: flex; align-items: center; gap: 8px; margin: 12px 0 0; font-size: 13px; font-weight: 600; }
.wg-status-live[hidden] { display: none; }
.wg-status-live::before { content: ''; width: 9px; height: 9px; border-radius: 999px; background: var(--hw-muted); flex: none; }
.wg-status-live[data-level='operational']::before { background: #1f9d6b; box-shadow: 0 0 0 4px color-mix(in oklab, #1f9d6b 18%, transparent); }
.wg-status-live[data-level='degraded']::before, .wg-status-live[data-level='maintenance']::before { background: #d49a1c; box-shadow: 0 0 0 4px color-mix(in oklab, #d49a1c 18%, transparent); }
.wg-status-live[data-level='partial_outage']::before { background: #e0702a; box-shadow: 0 0 0 4px color-mix(in oklab, #e0702a 18%, transparent); }
.wg-status-live[data-level='major_outage']::before { background: #c8382c; box-shadow: 0 0 0 4px color-mix(in oklab, #c8382c 18%, transparent); }
.wg-status-mode { margin-top: 14px; }
.wg-status-mode > .db-grid { margin-top: 4px; }
:root[data-hw-theme='dark'] .wg-vtab[aria-selected='true'] { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); color: var(--hw-ink); }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .wg-vtab[aria-selected='true'] { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); color: var(--hw-ink); } }
.wg-vtab--add { border-style: dashed; border-color: var(--hw-accent-line); color: var(--hw-accent); }
.wg-vtab--add svg { width: 14px; height: 14px; }
.wg-versions:not([data-ready]) .wg-vtabs { display: none; }
.wg-version { display: grid; gap: 14px; }
.wg-version:not([hidden]) { animation: db-rise ${duration.page}ms ${easing.out} both; }
.wg-version__lead { margin: 0; }
.wg-version__head { align-items: end; }
.wg-version__actions { display: flex; justify-content: flex-end; padding-bottom: 2px; }
.wg-pick { display: grid; gap: 8px; }
.wg-pick__list { display: grid; max-height: 260px; overflow: auto; border: 1px solid var(--hw-hairline); border-radius: 12px; background: var(--hw-surface); }
.wg-pick__row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 9px 12px; font-size: 13px; cursor: pointer; border-bottom: 1px solid var(--hw-hairline); }
.wg-pick__row:last-child { border-bottom: 0; }
.wg-pick__row:hover { background: var(--hw-control); }
.wg-pick__row input { accent-color: var(--hw-accent); margin: 0; }
.wg-pick__row:has(input:checked) { background: #F0EAFE; }
.wg-pick__row:has(input:checked) span { color: #6A2FD6; font-weight: 650; }
:root[data-hw-theme='dark'] .wg-pick__row:has(input:checked) { background: var(--hw-accent-soft); }
:root[data-hw-theme='dark'] .wg-pick__row:has(input:checked) span { color: var(--hw-ink); }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .wg-pick__row:has(input:checked) { background: var(--hw-accent-soft); } :root:not([data-hw-theme='light']) .wg-pick__row:has(input:checked) span { color: var(--hw-ink); } }
.wg-pick__row small { color: var(--hw-muted); font-size: 11.5px; white-space: nowrap; }
@media (max-width: 560px) { .wg-url { grid-template-columns: minmax(0, 1fr) auto; } .wg-url__mode { grid-column: 1 / -1; } }

/* ------------------------------------------- a long tab, in a few headed parts */

.wg-group { margin-top: 30px; }
.wg-group:first-child { margin-top: 0; }
.wg-group__title { margin: 0 0 2px; font-size: 18px; letter-spacing: -.015em; }
.wg-group__hint { margin: 0 0 14px; color: var(--hw-muted); font-size: 13px; }
.wg-group > .db-card + .db-card { margin-top: 14px; }
.wg-group + .wg-fold { margin-top: 30px; }
.wg-fold > summary { cursor: pointer; display: flex; gap: 10px; align-items: baseline; list-style: none; border-radius: 10px; }
.wg-fold > summary::-webkit-details-marker { display: none; }
.wg-fold > summary .db-card__title { margin: 0; flex: none; white-space: nowrap; }
.wg-fold > summary .db-muted { flex: 1; min-width: 0; font-size: 13px; }
.wg-fold > summary::after {
  content: '';
  flex: none;
  align-self: center;
  margin-inline-start: auto;
  width: 7px;
  height: 7px;
  border-right: 2px solid var(--hw-muted);
  border-bottom: 2px solid var(--hw-muted);
  transform: rotate(45deg);
}
.wg-fold[open] > summary::after { transform: rotate(-135deg); }
.wg-fold > summary:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: 4px; }
.wg-fold__body { margin-top: 16px; }

/* The agent's avatar beside its URL field: the mark bare, a photo round. */
.db-avatarfield { display: flex; align-items: center; gap: 14px; margin-top: 2px; }
.db-avatarfield .db-field { flex: 1; min-width: 0; margin-bottom: 0; }
.db-avatarfield__preview { flex: none; width: 44px; height: 44px; display: inline-flex; }
.db-avatarfield__preview svg { width: 100%; height: 100%; }
.db-avatarfield__preview img { width: 44px; height: 44px; border-radius: 999px; object-fit: cover; }
.db-blocks__empty { margin: 0 0 12px; }
.db-blocks__empty[hidden] { display: none; }
.db-iconbtn { display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 8px; border: 1px solid var(--hw-hairline); background: var(--hw-surface); color: var(--hw-ink2); cursor: pointer; }
.db-iconbtn:hover { background: var(--hw-control); }
.db-iconbtn svg { width: 14px; height: 14px; }
.db-iconbtn--down svg { transform: rotate(180deg); }

/* ------------------------------------------------------------------- evals */

.db-evalprogress { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 12px; font-size: 13px; }
.db-evalprogress[hidden] { display: none; }
.db-evalprogress progress { width: 100%; max-width: 420px; height: 8px; accent-color: var(--hw-accent); }
.db-evalprogress__text { color: var(--hw-ink2); }
.db-evalcase { padding: 14px 0; border-top: 1px solid var(--hw-hairline); }
.db-evalcase__head { display: flex; gap: 9px; align-items: center; margin-bottom: 8px; }
.db-evalcase__head strong { font-size: 13.5px; }
.db-evalcase__ms { margin-inline-start: auto; font-size: 12px; }
.db-evalcase__reason { margin: 0 0 8px; font-size: 13px; color: var(--hw-ink2); }
.db-evalcase__answer { margin-top: 8px; padding: 10px 12px; border-radius: 12px; background: var(--hw-inner); }
.db-evalcase__answer .db-preview { font-size: 13.5px; }
.db-evalcase__answer .db-preview > :last-child { margin-bottom: 0; }
.db-evalchecks { list-style: none; margin: 0 0 6px; padding: 0; display: grid; gap: 5px; font-size: 13px; }
.db-evalcheck { display: flex; flex-wrap: wrap; gap: 8px; align-items: baseline; }
.db-evalcheck__kind { font-weight: 620; }
.db-evalcheck__detail { color: var(--hw-muted); }

/* -------------------------------------------------------------- get set up */

.db-setup__hero { display: flex; align-items: center; gap: 22px; max-width: 820px; margin-bottom: 16px; padding: 22px 26px; border-radius: 20px; border: 1px solid color-mix(in srgb, var(--hw-accent) 16%, var(--hw-card-edge)); background: ${CARD_GRAIN}, radial-gradient(120% 140% at 100% 0%, color-mix(in srgb, var(--hw-accent) 14%, transparent), transparent 60%), linear-gradient(180deg, color-mix(in srgb, var(--hw-accent) 6%, var(--hw-surface)), var(--hw-surface)); box-shadow: 0 14px 30px -24px color-mix(in srgb, var(--hw-accent) 60%, transparent); }
.db-setup__ring { flex: none; width: 64px; height: 64px; transform: rotate(-90deg); filter: drop-shadow(0 6px 10px color-mix(in srgb, var(--hw-accent) 22%, transparent)); }
.db-setup__track { fill: var(--hw-surface); stroke: color-mix(in srgb, var(--hw-accent) 14%, var(--hw-control)); stroke-width: 5; }
.db-setup__fill { fill: none; stroke: var(--hw-accent); stroke-width: 5; stroke-linecap: round; transition: stroke-dasharray ${duration.page}ms ${easing.out}; }
.db-setup__ringnum { transform: rotate(90deg); transform-origin: 30px 30px; text-anchor: middle; dominant-baseline: central; font-size: 15px; font-weight: 750; fill: var(--hw-ink); }
.db-setup__ringof { font-size: 9.5px; font-weight: 600; fill: var(--hw-muted); }
.db-setup__title { margin: 0; font-size: 18px; letter-spacing: -.015em; }
.db-setup__next { margin: 3px 0 0; color: var(--hw-ink2); font-size: 13.5px; }
.db-setup__hint { margin: 6px 0 0; color: var(--hw-muted); font-size: 12.5px; }
.db-setup { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; max-width: 820px; }
.db-step { background: var(--hw-surface); border: 1px solid var(--hw-card-edge); border-radius: 18px; scroll-margin-top: 90px; overflow: hidden; transition: box-shadow ${duration.menuClose}ms ${easing.out}, border-color ${duration.menuClose}ms ${easing.out}; }
.db-step:has(> .db-step__fold[open]) { border-color: color-mix(in srgb, var(--hw-accent) 22%, var(--hw-card-edge)); box-shadow: 0 16px 34px -26px color-mix(in srgb, var(--hw-accent) 55%, transparent); }
.db-step__head { display: flex; align-items: center; gap: 13px; padding: 15px 18px; cursor: pointer; list-style: none; }
.db-step__head::-webkit-details-marker { display: none; }
.db-step__fold[open] > .db-step__head { background: ${CARD_GRAIN}, linear-gradient(180deg, color-mix(in srgb, var(--hw-accent) 7%, var(--hw-surface)), var(--hw-surface)); }
.db-step__head:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: -2px; border-radius: 18px; }
.db-step__number { flex: none; display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 9px; background: var(--hw-control); font-weight: 700; font-size: 13px; color: var(--hw-ink2); transition: background ${duration.menuClose}ms ${easing.out}, color ${duration.menuClose}ms ${easing.out}; }
.db-step__fold[open] .db-step__number { background: var(--hw-accent); color: #fff; box-shadow: 0 6px 14px -8px var(--hw-accent); }
.db-step[data-status='done'] .db-step__number { background: color-mix(in srgb, var(--hw-accent) 12%, var(--hw-surface)); color: var(--hw-accent); box-shadow: none; }
.db-step__number svg { width: 14px; height: 14px; }
.db-step__text { flex: 1; min-width: 0; display: grid; }
.db-step__title { margin: 0; font-size: 15px; letter-spacing: -.01em; }
.db-step__fold[open] .db-step__title { color: #6A2FD6; }
.db-step[data-status='done'] .db-step__title { color: var(--hw-ink2); font-weight: 600; }
.db-step__detail { color: var(--hw-muted); font-size: 12.5px; }
.db-step[data-status='done'] .db-step__detail { display: none; }
.db-step__state { color: var(--hw-muted); font-size: 12.5px; }
.db-step__chevron { flex: none; display: grid; color: var(--hw-muted); transition: transform ${duration.menuClose}ms ${easing.out}; }
.db-step__chevron svg { transform: rotate(90deg); }
.db-step__fold[open] .db-step__chevron { transform: rotate(180deg); }
.db-step__inner { padding: 4px 18px 18px 59px; animation: db-rise ${duration.page}ms ${easing.out} both; }
.db-step__body { font-size: 13.5px; }
.db-step__body > p { margin: 0 0 10px; }
.db-step__body .db-segment { flex-wrap: wrap; margin-bottom: 4px; }
.db-step__mark { margin: 12px 0 0; }
@media (max-width: 640px) { .db-setup__hero { padding: 18px; gap: 16px; } .db-step__inner { padding-inline-start: 18px; } .db-step__detail { display: none; } }
@media (prefers-reduced-motion: reduce) { .db-step__inner { animation: none; } .db-setup__fill { transition: none; } }

.db-steps { margin: 0; padding-inline-start: 18px; font-size: 13px; display: grid; gap: 6px; color: var(--hw-ink2); }
.db-gap__question { margin: 0; font-weight: 650; font-size: 14px; }
.db-gap__variants { margin: 4px 0 0; padding-inline-start: 18px; font-size: 13px; color: var(--hw-ink2); display: grid; gap: 3px; }

@media (prefers-reduced-motion: reduce) {
  .db-page, .db-notice { animation-name: db-fade; }
}

/* Knowledge base: a collection's heading, its icon in its tint, and the fold that edits them. */
:is(.db-coll__icon, .db-coll__swatch)[data-tint] { --tile: var(--hw-accent); }
:is(.db-coll__icon, .db-coll__swatch)[data-tint='peach'] { --tile: #E8743B; }
:is(.db-coll__icon, .db-coll__swatch)[data-tint='butter'] { --tile: #C99A06; }
:is(.db-coll__icon, .db-coll__swatch)[data-tint='mint'] { --tile: #16A37A; }
.db-coll { display: flex; align-items: center; gap: 10px; margin: 0 0 10px; font-size: 14px; font-weight: 700; color: var(--hw-ink); }
.db-coll__h { display: contents; font: inherit; margin: 0; }
.db-coll__icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 9px;
  color: #fff;
  background: linear-gradient(150deg, color-mix(in srgb, var(--tile) 82%, #fff), var(--tile) 55%, color-mix(in srgb, var(--tile) 70%, #000));
  box-shadow: 0 6px 14px -8px color-mix(in srgb, var(--tile) 70%, transparent), inset 0 1px 0 rgba(255, 255, 255, .35);
}
.db-coll__count { font-size: 12px; font-weight: 600; color: var(--hw-muted); }
.db-coll__edit > summary { list-style: none; cursor: pointer; }
.db-coll__edit > summary::-webkit-details-marker { display: none; }
.db-coll__btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-inline-start: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: var(--hw-muted);
  opacity: .7;
  transition: opacity 160ms ease-out, background 160ms ease-out, color 160ms ease-out;
}
.db-coll__edit > summary:hover .db-coll__btn, .db-coll__edit[open] .db-coll__btn { opacity: 1; color: var(--hw-ink); background: var(--hw-inner, rgba(127, 127, 127, .12)); }
.db-coll__form {
  display: grid;
  gap: 14px;
  max-width: 560px;
  margin: 0 0 14px;
  padding: 16px;
  border-radius: 14px;
  background: var(--hw-surface);
  box-shadow: 0 14px 30px -22px rgba(0, 0, 0, .45), inset 0 0 0 1px color-mix(in srgb, var(--hw-ink) 9%, transparent);
  animation: db-fadein 180ms ease-out both;
}
.db-coll__form { --tile: var(--hw-accent); }
.db-coll__form:has(input[name='tint'][value='peach']:checked) { --tile: #E8743B; }
.db-coll__form:has(input[name='tint'][value='butter']:checked) { --tile: #C99A06; }
.db-coll__form:has(input[name='tint'][value='mint']:checked) { --tile: #16A37A; }
.db-coll__form fieldset { margin: 0; padding: 0; border: 0; min-width: 0; }
.db-coll__icons { display: grid; grid-template-columns: repeat(auto-fill, minmax(38px, 1fr)); gap: 6px; }
.db-coll__icons legend, .db-coll__tints legend { grid-column: 1 / -1; padding: 0; }
.db-coll__pick input, .db-coll__tint input { position: absolute; opacity: 0; pointer-events: none; }
.db-coll__pick span {
  display: grid;
  place-items: center;
  height: 38px;
  border-radius: 10px;
  color: var(--hw-ink2, var(--hw-muted));
  cursor: pointer;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--hw-ink) 9%, transparent);
  transition: background 140ms ease-out, color 140ms ease-out, transform 160ms ease-out;
}
.db-coll__pick span:hover { transform: translateY(-1px); color: var(--hw-ink); }
.db-coll__pick input:checked + span { color: #fff; background: var(--tile); box-shadow: 0 6px 14px -8px var(--tile); }
.db-coll__pick input:focus-visible + span, .db-coll__tint input:focus-visible + .db-coll__swatch { outline: 2px solid var(--hw-accent); outline-offset: 2px; }
.db-coll__tints { display: flex; flex-wrap: wrap; gap: 8px 14px; }
.db-coll__tint { display: inline-flex; align-items: center; gap: 7px; font-size: 13px; cursor: pointer; }
.db-coll__swatch { width: 20px; height: 20px; border-radius: 999px; background: var(--tile); box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .12); }
.db-coll__tint input:checked + .db-coll__swatch { box-shadow: 0 0 0 2px var(--hw-surface), 0 0 0 4px var(--tile); }
.db-coll__actions { display: flex; justify-content: flex-end; }

/* Knowledge base: one bar (search, status, what the status means, the menu that starts an article), then the
   articles under collections that fold. */
.db-kb__bar { gap: 10px 12px; margin-bottom: 16px; }
.db-kb__bar .db-search { min-width: 0; flex: 1 1 240px; max-width: 380px; }
.db-kb__filter a { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
.db-kb__n { font-size: 11.5px; font-weight: 700; color: var(--hw-muted); font-variant-numeric: tabular-nums; }
.db-kb__filter a[aria-current='page'] .db-kb__n { color: var(--hw-accent); }
.db-kb__say { flex: 1 1 220px; margin: 0; font-size: 12.5px; color: var(--hw-muted); text-align: end; }
.db-kb__start { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.db-kb__new { margin-inline-start: auto; }
.db-kb__new > summary { list-style: none; cursor: pointer; }
.db-kb__new > summary::-webkit-details-marker { display: none; }
.db-kb__new > summary svg:last-child { width: 13px; height: 13px; transform: rotate(90deg); transition: transform ${duration.menuClose}ms ${easing.out}; }
.db-kb__new[open] > summary svg:last-child { transform: rotate(-90deg); }
.db-kb { display: grid; grid-template-columns: minmax(0, 1fr); border: 1px solid var(--hw-card-edge); border-radius: 18px; background: var(--hw-surface); box-shadow: 0 1px 0 color-mix(in oklab, var(--hw-ink) 4%, transparent), 0 18px 34px -30px color-mix(in oklab, var(--hw-ink) 55%, transparent); }
.db-kb__group + .db-kb__group { border-top: 1px solid var(--hw-hairline); }
.db-kb__head { display: flex; align-items: center; gap: 12px; padding: 13px 18px; cursor: pointer; list-style: none; background: linear-gradient(180deg, color-mix(in oklab, var(--hw-inner) 70%, transparent), transparent); transition: background ${duration.menuClose}ms ${easing.out}; }
.db-kb__head::-webkit-details-marker { display: none; }
.db-kb__group:first-child > .db-kb__head { border-radius: 17px 17px 0 0; }
.db-kb__group:last-child:not([open]) > .db-kb__head { border-radius: 0 0 17px 17px; }
.db-kb__group:only-child:not([open]) > .db-kb__head { border-radius: 17px; }
.db-kb__head:hover { background: var(--hw-inner); }
.db-kb__head:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: -2px; }
.db-kb__title { margin: 0; min-width: 0; font-size: 14.5px; font-weight: 700; color: var(--hw-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.db-kb__count { flex: none; font-size: 12.5px; color: var(--hw-muted); white-space: nowrap; }
/* Room for the collection's Edit, which sits over the heading beside the arrow. */
.db-kb__group:has(> .db-kb__edit) > .db-kb__head .db-kb__count { margin-inline-end: 84px; }
.db-kb__chev { margin-inline-start: auto; display: grid; place-items: center; color: var(--hw-muted); transition: transform 200ms ${easing.out}; }
.db-kb__group[open] > .db-kb__head .db-kb__chev { transform: rotate(90deg); }
.db-kb__rows { list-style: none; margin: 0; padding: 0; }
.db-kb__row { display: flex; align-items: center; gap: 14px; padding: 4px 12px 4px 60px; border-top: 1px solid var(--hw-hairline); transition: background ${duration.menuClose}ms ${easing.out}; }
.db-kb__row:hover, .db-kb__row:focus-within { background: var(--hw-inner); }
.db-kb__link { flex: 1 1 auto; min-width: 0; display: grid; gap: 2px; padding: 9px 0; color: inherit; }
.db-kb__top { display: flex; align-items: center; gap: 10px; min-width: 0; }
.db-kb__name { font-size: 14px; font-weight: 650; color: var(--hw-ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; transition: color ${duration.menuClose}ms ${easing.out}; }
.db-kb__link:hover .db-kb__name { color: var(--hw-accent); }
.db-kb__link:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: 2px; border-radius: 8px; }
.db-kb__desc { font-size: 13px; color: var(--hw-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.db-kb__cited { flex: none; padding: 2px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 650; background: var(--hw-accent-soft); color: var(--hw-deep-violet); white-space: nowrap; }
.db-kb__when { flex: none; font-size: 12.5px; color: var(--hw-muted); white-space: nowrap; }
.db-kb__group { position: relative; }
.db-kb__edit { position: absolute; top: 13px; inset-inline-end: 52px; }
.db-kb__edit > summary { display: block; border-radius: 999px; }
.db-kb__edit > summary:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: 2px; }
.db-kb__edit .db-coll__btn { margin: 0; padding: 5px 10px; }
.db-kb__edit .db-coll__form { position: absolute; z-index: 20; top: calc(100% + 8px); inset-inline-end: 0; width: min(520px, calc(100vw - 56px)); margin: 0; box-shadow: 0 1px 2px #1a17240d, 0 22px 44px -18px #1a172466, inset 0 0 0 1px color-mix(in srgb, var(--hw-ink) 9%, transparent); }
.db-drafts { position: relative; margin: 0 0 16px; padding: 18px 20px; border-radius: 18px; border: 1px solid color-mix(in oklab, var(--hw-accent) 22%, var(--hw-card-edge)); background: ${CARD_GRAIN}, radial-gradient(120% 140% at 0% 0%, color-mix(in oklab, var(--hw-accent-soft) 92%, var(--hw-surface)) 0%, var(--hw-surface) 62%); box-shadow: 0 1px 0 color-mix(in oklab, #fff 70%, transparent) inset, 0 22px 40px -32px color-mix(in oklab, var(--hw-accent) 60%, transparent); display: grid; gap: 14px; }
.db-drafts__lead { display: flex; gap: 14px; align-items: center; }
.db-drafts__count { flex: none; display: grid; place-items: center; min-width: 46px; height: 46px; padding: 0 10px; border-radius: 14px; font: 700 20px/1 var(--hw-font-display, inherit); color: #fff; background: linear-gradient(160deg, color-mix(in oklab, var(--hw-accent) 82%, #fff), var(--hw-accent)); box-shadow: 0 8px 18px -10px var(--hw-accent), 0 1px 0 color-mix(in oklab, #fff 40%, transparent) inset; }
.db-drafts__title { margin: 0; font-size: 15.5px; font-weight: 680; }
.db-drafts__say { margin: 3px 0 0; font-size: 13px; color: var(--hw-ink2); }
.db-drafts__colls { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.db-drafts__colls li { display: inline-flex; gap: 7px; align-items: center; padding: 4px 6px 4px 11px; border-radius: 999px; font-size: 12.5px; background: color-mix(in oklab, var(--hw-surface) 80%, transparent); border: 1px solid var(--hw-card-edge); }
.db-drafts__colls b { min-width: 20px; padding: 1px 6px; border-radius: 999px; text-align: center; font-size: 11.5px; color: var(--hw-deep-violet); background: var(--hw-accent-soft); }
.db-drafts__actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.db-drafts__actions [aria-disabled='true'] { pointer-events: none; opacity: .55; }
.db-drafts__progress { flex: 1 1 100%; display: grid; gap: 7px; margin-top: 4px; font-size: 13px; color: var(--hw-ink2); }
.db-drafts__progress[hidden] { display: none; }
.db-drafts__progress progress, .db-review__meter { appearance: none; -webkit-appearance: none; width: 100%; height: 8px; border: 0; border-radius: 999px; overflow: hidden; background: color-mix(in oklab, var(--hw-accent) 12%, var(--hw-inner)); }
.db-drafts__progress progress::-webkit-progress-bar, .db-review__meter::-webkit-progress-bar { background: transparent; }
.db-drafts__progress progress::-webkit-progress-value, .db-review__meter::-webkit-progress-value { border-radius: 999px; background: linear-gradient(90deg, color-mix(in oklab, var(--hw-accent) 70%, #fff), var(--hw-accent)); transition: width .45s cubic-bezier(.4, 0, .2, 1); }
.db-drafts__progress progress::-moz-progress-bar, .db-review__meter::-moz-progress-bar { border-radius: 999px; background: var(--hw-accent); }
.db-drafts.is-done .db-drafts__progress, .db-drafts__actions.is-done .db-drafts__progress { color: var(--hw-good, inherit); }
@media (prefers-reduced-motion: reduce) { .db-drafts__progress progress::-webkit-progress-value, .db-review__meter::-webkit-progress-value { transition: none; } }
.db-review { display: grid; gap: 16px; }
.db-review__bar { position: sticky; top: 0; z-index: 2; display: grid; grid-template-columns: auto minmax(120px, 1fr) auto; gap: 16px; align-items: center; padding: 12px 16px; border-radius: 16px; border: 1px solid var(--hw-card-edge); background: color-mix(in oklab, var(--hw-surface) 92%, transparent); backdrop-filter: blur(8px); box-shadow: 0 14px 30px -26px color-mix(in oklab, var(--hw-ink) 60%, transparent); }
.db-review__where { display: grid; gap: 2px; }
.db-review__step { font-weight: 680; font-size: 14px; }
.db-review__coll { font-size: 12.5px; color: var(--hw-muted); }
.db-review__actions { display: flex; gap: 8px; }
.db-review__page { padding: 28px 32px; border-radius: 18px; border: 1px solid var(--hw-card-edge); background: var(--hw-surface); max-width: 760px; }
.db-review__page > h1 { margin-top: 0; }
@media (max-width: 720px) { .db-review__bar { grid-template-columns: 1fr; } .db-review__actions { flex-wrap: wrap; } .db-review__page { padding: 20px; } }
.db-kb__none, .db-kb__foot { margin: 14px 2px 0; font-size: 13px; color: var(--hw-muted); }
.db-kb__none { padding: 26px 18px; border: 1px dashed var(--hw-card-edge); border-radius: 16px; text-align: center; }
.db-kb__foot a { color: var(--hw-accent); font-weight: 600; }
@media (max-width: 720px) {
  .db-kb__say { flex-basis: 100%; text-align: start; order: 5; }
  .db-kb__row { padding-inline-start: 18px; flex-wrap: wrap; gap: 0 12px; }
  .db-kb__link { flex-basis: 100%; padding-bottom: 2px; }
  .db-kb__when { padding-bottom: 9px; margin-inline-end: auto; }
  .db-kb__head { gap: 10px; padding-inline: 14px; }
  .db-kb__edit { inset-inline-end: 44px; }
  .db-kb__edit .db-coll__btn { padding: 5px 7px; }
  .db-kb__edit .db-coll__btn > span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .db-kb__group:has(> .db-kb__edit) > .db-kb__head .db-kb__count { margin-inline-end: 38px; }
  .db-kb__title { white-space: normal; }
}
@media (prefers-reduced-motion: reduce) {
  .db-coll__form { animation: none; }
  .db-coll__pick span { transition: none; }
  .db-kb__chev, .db-kb__new > summary svg:last-child { transition: none; }
}

/* ------------------------------------------------- changelog previews */

.clp { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin: 4px 0 18px; }
.clp-scene { position: relative; margin: 0; display: grid; gap: 8px; align-content: start; }
.clp-browser, .clp-panel, .clp-app {
  position: relative; height: 128px; border-radius: 12px; overflow: hidden;
  background: linear-gradient(180deg, var(--hw-inner), color-mix(in oklab, var(--hw-inner) 92%, var(--hw-accent)));
  box-shadow: inset 0 0 0 1px var(--hw-hairline), 0 1px 2px #1a17240f, 0 10px 22px -18px #1a172466;
  transition: opacity ${duration.menuOpen}ms ${easing.out}, filter ${duration.menuOpen}ms ${easing.out};
}
.clp-bar { display: flex; align-items: center; gap: 4px; padding: 6px 8px; border-bottom: 1px solid var(--hw-hairline); background: var(--hw-surface); font-size: 9.5px; color: var(--hw-muted); }
.clp-bar > i { width: 6px; height: 6px; border-radius: 50%; background: var(--hw-hairline); }
.clp-bar > span { margin-inline-start: 6px; flex: 1; font-family: ${MONO_STACK}; }
.clp-rss { font-size: 8px; padding: 1px 4px; border-radius: 4px; background: #f4a640; color: #fff; }
.clp-page { padding: 8px 10px; display: grid; gap: 6px; }
.clp-page > strong, .clp-modal > strong { font-size: 11px; color: var(--hw-ink); }
.clp-entry { display: grid; grid-template-columns: auto 1fr; gap: 3px 6px; align-items: center; }
.clp-entry .clp-line { grid-column: 1 / -1; }
.clp-when b { font-size: 9px; color: var(--hw-ink); }
.clp-m { display: none; }
[data-group='date'] .clp-v { display: none; }
[data-group='date'] .clp-m { display: inline; }
.clp-tag { justify-self: start; font-size: 8px; font-weight: 700; padding: 1px 5px; border-radius: 999px; background: var(--hw-accent-soft); color: var(--hw-accent); }
.clp-line { display: block; height: 4px; border-radius: 3px; background: color-mix(in oklab, var(--hw-muted) 28%, transparent); }
.clp-line.w80 { width: 80%; } .clp-line.w70 { width: 70%; } .clp-line.w60 { width: 60%; } .clp-line.w55 { width: 55%; } .clp-line.w40 { width: 40%; }
.clp-panel { padding: 8px 10px; display: grid; gap: 7px; align-content: start; }
.clp-tabs { display: flex; gap: 8px; font-size: 9px; color: var(--hw-muted); border-bottom: 1px solid var(--hw-hairline); padding-bottom: 5px; }
.clp-tabs .on { color: var(--hw-accent); font-weight: 700; position: relative; }
.clp-dot { position: absolute; top: -2px; inset-inline-end: -6px; width: 6px; height: 6px; border-radius: 50%; background: #e5484d; box-shadow: 0 0 0 2px var(--hw-surface); }
.clp-app { padding: 10px 12px; display: grid; gap: 6px; align-content: start; }
.clp-launcher { position: absolute; inset-inline-end: 10px; bottom: 10px; width: 22px; height: 22px; border-radius: 50%; background: var(--hw-accent); box-shadow: 0 4px 10px -3px color-mix(in oklab, var(--hw-accent) 70%, transparent); }
.clp-launcher .clp-dot { top: -1px; inset-inline-end: -1px; display: none; }
.clp-embed, .clp-drawer, .clp-modal, .clp-popup, .clp-shade { display: none; }
.clp-embed, .clp-drawer, .clp-modal, .clp-popup { background: var(--hw-surface); border-radius: 8px; padding: 7px 8px; box-shadow: 0 0 0 1px var(--hw-hairline), 0 8px 18px -10px #1a172466; gap: 6px; }
.clp-embed { margin-top: 2px; }
.clp-drawer { position: absolute; top: 0; bottom: 0; inset-inline-end: 0; width: 46%; border-radius: 0; align-content: start; animation: clp-slide ${duration.menuOpen}ms ${easing.out}; }
.clp-shade { position: absolute; inset: 0; background: #1a172433; }
.clp-modal { position: absolute; top: 22px; inset-inline: 22%; animation: clp-pop ${duration.menuOpen}ms ${easing.out}; }
.clp-popup { position: absolute; inset-inline-end: 38px; bottom: 12px; width: 44%; animation: clp-pop ${duration.menuOpen}ms ${easing.out}; }
[data-notify='badge'] .clp-launcher .clp-dot { display: block; }
[data-notify='embed'] .clp-embed { display: grid; }
[data-notify='drawer'] .clp-drawer, [data-notify='drawer'] .clp-shade { display: grid; }
[data-notify='modal'] .clp-modal, [data-notify='modal'] .clp-shade { display: grid; }
[data-notify='popup'] .clp-popup { display: grid; }
[data-notify='drawer'] .clp-shade { display: block; }
[data-notify='modal'] .clp-shade { display: block; }
.clp-notify figcaption [data-for] { display: none; }
.clp[data-notify='badge'] .clp-notify [data-for='badge'], .clp[data-notify='drawer'] .clp-notify [data-for='drawer'], .clp[data-notify='modal'] .clp-notify [data-for='modal'],
.clp[data-notify='popup'] .clp-notify [data-for='popup'], .clp[data-notify='embed'] .clp-notify [data-for='embed'], .clp[data-notify='none'] .clp-notify [data-for='none'] { display: block; }
[data-widget='off'] .clp-notify .clp-launcher { opacity: .35; }
.clp-scene figcaption { display: grid; gap: 1px; font-size: 12px; color: var(--hw-muted); line-height: 1.4; }
.clp-scene figcaption b { color: var(--hw-ink); font-size: 12.5px; }
.clp-off { display: none; position: absolute; top: 10px; inset-inline-start: 10px; font-size: 10px; font-weight: 700; letter-spacing: .02em; padding: 2px 8px; border-radius: 999px; background: var(--hw-surface); color: var(--hw-muted); box-shadow: 0 0 0 1px var(--hw-hairline); }
[data-public='off'] .clp-public .clp-browser, [data-widget='off'] .clp-widget .clp-panel { opacity: .45; filter: grayscale(1); }
[data-public='off'] .clp-public .clp-off, [data-widget='off'] .clp-widget .clp-off { display: block; }
.clp-roadmap { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; position: relative; }
.clp-lanes { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; padding: 10px; border-radius: 12px; background: linear-gradient(180deg, var(--hw-inner), color-mix(in oklab, var(--hw-inner) 92%, var(--hw-accent))); box-shadow: inset 0 0 0 1px var(--hw-hairline), 0 10px 22px -18px #1a172466; transition: opacity ${duration.menuOpen}ms ${easing.out}, filter ${duration.menuOpen}ms ${easing.out}; }
.clp-lane { display: grid; gap: 6px; align-content: start; min-width: 0; }
.clp-lane > b { font-size: 10px; color: var(--hw-ink2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.clp-card { display: grid; gap: 5px; padding: 6px 7px; border-radius: 7px; background: var(--hw-surface); box-shadow: 0 0 0 1px var(--hw-hairline), 0 2px 6px -4px #1a172433; }
.clp-vote { justify-self: start; font-size: 8.5px; font-weight: 700; color: var(--hw-accent); padding: 1px 5px; border-radius: 5px; background: var(--hw-accent-soft); }
.clp-suggest { justify-self: start; font-size: 11px; font-weight: 650; padding: 4px 10px; border-radius: 999px; background: var(--hw-accent); color: #fff; }
.clp-suggest [data-for] { display: none; }
[data-submit='anyone'] .clp-suggest [data-for='anyone'], [data-submit='identified'] .clp-suggest [data-for='identified'] { display: inline; }
[data-submit='identified'] .clp-suggest { background: var(--hw-surface); color: var(--hw-ink); box-shadow: 0 0 0 1px var(--hw-hairline); }
.clp-note { margin: 0; font-size: 12px; color: var(--hw-muted); }
[data-roadmap='off'] .clp-lanes, [data-roadmap='off'] .clp-suggest { opacity: .45; filter: grayscale(1); }
[data-roadmap='off'] > .clp-off { display: block; top: 8px; inset-inline-start: 8px; }
@keyframes clp-slide { from { transform: translateX(16px); opacity: 0; } to { transform: none; opacity: 1; } }
@keyframes clp-pop { from { transform: translateY(4px) scale(.97); opacity: 0; } to { transform: none; opacity: 1; } }
@media (max-width: 720px) {
  .clp { grid-template-columns: minmax(0, 1fr); }
  .clp-roadmap { grid-template-columns: minmax(0, 1fr); }
  .clp-lanes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (prefers-reduced-motion: reduce) {
  .clp-drawer, .clp-modal, .clp-popup { animation: none; }
  .clp-browser, .clp-panel, .clp-app, .clp-lanes { transition: none; }
}

/* Roadmaps (pages/publishing.ts): one tab per roadmap with its badge, then the picked one. */
.db-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.db-vis { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 6px; font-size: 11.5px; font-weight: 700; line-height: 1.4; white-space: nowrap; }
.db-vis svg { flex: none; }
.db-vis--public { background: var(--hw-good-bg); color: var(--hw-good); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--hw-good) 22%, transparent); }
.db-vis--internal { background: var(--hw-neutral-bg); color: var(--hw-neutral); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--hw-neutral) 20%, transparent); }
.db-roadmaps { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 14px; min-width: 0; }
.db-roadmaps__tab { display: inline-flex; max-width: 100%; min-width: 0; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 11px; background: var(--hw-surface); border: 1px solid var(--hw-card-edge); color: var(--hw-ink); font-weight: 620; font-size: 13.5px; text-decoration: none; white-space: nowrap; box-shadow: 0 1px 0 #1714250a; transition: border-color .18s ease-in-out, background-color .18s ease-in-out, transform .18s ease-in-out; }
.db-roadmaps__tab:hover { border-color: color-mix(in oklab, var(--hw-accent) 35%, var(--hw-card-edge)); transform: translateY(-1px); }
.db-roadmaps__tab[aria-current='page'] { background: var(--hw-accent-soft); border-color: color-mix(in oklab, var(--hw-accent) 40%, var(--hw-card-edge)); color: var(--hw-deep-violet); }
.db-roadmaps .db-btn { flex: none; }
.db-roadmap { padding: 0; overflow: hidden; }
.db-roadmap__head { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; padding: 16px 18px; border-bottom: 1px solid var(--hw-hairline); }
.db-roadmap__name { flex: 1 1 260px; min-width: 0; }
.db-roadmap__name h2 { margin: 0; font-size: 17px; font-weight: 700; }
.db-roadmap__name p { margin: 3px 0 0; color: var(--hw-neutral); font-size: 13px; }
.db-roadmap__actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.db-vis-switch { display: inline-flex; padding: 3px; border-radius: 11px; background: var(--hw-control); box-shadow: inset 0 1px 2px #17142514; gap: 2px; }
.db-vis-switch button { display: inline-flex; align-items: center; gap: 6px; border: 0; background: transparent; color: var(--hw-neutral); font: inherit; font-size: 13px; font-weight: 620; padding: 7px 12px; border-radius: 9px; cursor: pointer; transition: background-color .18s ease-in-out, color .18s ease-in-out, box-shadow .18s ease-in-out; }
.db-vis-switch button:hover:not(:disabled) { color: var(--hw-ink); background: color-mix(in oklab, var(--hw-surface) 60%, transparent); }
.db-vis-switch button[aria-pressed='true'] { background: var(--hw-surface); color: var(--hw-ink); box-shadow: 0 1px 3px #17142526, 0 0 0 1px #1714250d; cursor: default; }
.db-vis-switch button:disabled:not([aria-pressed='true']) { cursor: not-allowed; opacity: .7; }
.db-lanes { align-items: start; padding: 16px 18px; }
.db-roadmap .db-empty { padding: 44px 24px; }
.db-lane__head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.db-lane__count, .db-lane__empty { color: var(--hw-neutral); font-size: 12.5px; }
.db-rcard { padding: 13px; margin-bottom: 10px; }
.db-rcard__top { display: flex; gap: 10px; align-items: flex-start; }
.db-rcard__title { font-weight: 640; font-size: 13.5px; }
.db-rcard__body { color: var(--hw-neutral); font-size: 12.5px; margin-top: 3px; }
.db-rcard__controls { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; margin-top: 10px; }
.db-rcard__controls .db-btn { justify-self: start; }
.db-rcard__controls .db-select { min-height: 36px; padding-block: 6px; font-size: 13px; }
.db-track { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.db-track__link { text-decoration: none; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; transition: filter .18s ease-in-out; }
.db-track__link:hover { filter: brightness(.96); text-decoration: underline; }
.db-track__who { margin-left: auto; flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-size: 9.5px; font-weight: 750; letter-spacing: .02em; background: var(--hw-accent-soft); color: var(--hw-deep-violet); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--hw-accent) 25%, transparent); }
.db-track__who--none { background: var(--hw-neutral-bg); color: var(--hw-neutral); box-shadow: none; }
.db-track__pick { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--hw-neutral); cursor: pointer; }
.db-track__pick input { accent-color: var(--hw-accent); width: 15px; height: 15px; margin: 0; }
.db-track__go { margin-left: auto; white-space: nowrap; font: inherit; font-size: 12.5px; font-weight: 600; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--hw-card-edge); background: var(--hw-surface); color: var(--hw-ink); cursor: pointer; transition: border-color .18s ease-in-out, background-color .18s ease-in-out; }
.db-track__go:hover { border-color: color-mix(in oklab, var(--hw-accent) 50%, var(--hw-card-edge)); background: var(--hw-accent-soft); }
.db-trackbar { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); z-index: 40; display: flex; align-items: center; gap: 4px; padding: 6px 6px 6px 16px; border-radius: 14px; background: #1d1630; color: #fff; box-shadow: 0 18px 40px -12px rgba(20, 10, 45, .45), 0 2px 6px rgba(20, 10, 45, .2); animation: db-trackbar .22s cubic-bezier(.2, .8, .2, 1) both; max-width: calc(100vw - 24px); }
.db-trackbar[hidden] { display: none; }
.db-trackbar strong { font-size: 13.5px; margin-right: 8px; white-space: nowrap; }
.db-trackbar button { display: inline-flex; align-items: center; gap: 6px; font: inherit; font-size: 13.5px; font-weight: 600; color: #fff; background: transparent; border: 0; border-radius: 10px; padding: 8px 10px; cursor: pointer; white-space: nowrap; transition: background-color .18s ease-in-out; }
.db-trackbar button:hover { background: rgba(255, 255, 255, .12); }
@keyframes db-trackbar { from { opacity: 0; transform: translate(-50%, 10px); } to { opacity: 1; transform: translate(-50%, 0); } }
.db-track-flash { margin: 12px 0 0; padding: 10px 14px; border-radius: 12px; background: var(--hw-good-bg); color: var(--hw-good); font-size: 13.5px; font-weight: 600; }
.db-track-flash--bad { background: var(--hw-bad-bg); color: var(--hw-bad); }
.db-choices { border: 0; margin: 0 0 16px; padding: 0; display: grid; gap: 8px; }
.db-choices legend { margin-bottom: 8px; padding: 0; }
.db-choice { display: flex; gap: 10px; align-items: flex-start; padding: 12px; border: 1px solid var(--hw-card-edge); border-radius: 12px; cursor: pointer; transition: border-color .18s ease-in-out, background-color .18s ease-in-out, box-shadow .18s ease-in-out; }
.db-choice input { margin-top: 3px; accent-color: var(--hw-accent); }
.db-choice:has(input:checked) { border-color: color-mix(in oklab, var(--hw-accent) 55%, var(--hw-card-edge)); background: color-mix(in oklab, var(--hw-accent-soft) 70%, var(--hw-surface)); box-shadow: 0 0 0 3px color-mix(in oklab, var(--hw-accent) 14%, transparent); }
.db-choice__title { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-weight: 650; font-size: 13.5px; }
.db-choice__hint { display: block; margin-top: 2px; color: var(--hw-neutral); font-size: 12.5px; }
@media (max-width: 640px) {
  .db-roadmaps__tab { flex: 1 1 auto; justify-content: space-between; }
  .db-roadmaps__tab > span:first-child { overflow: hidden; text-overflow: ellipsis; }
  .db-roadmaps .db-btn { flex: 1 1 100%; justify-content: center; }
  .db-roadmap__actions { width: 100%; }
  .db-vis-switch { flex: 1 1 100%; }
  .db-vis-switch button { flex: 1; justify-content: center; }
  .db-lanes { grid-template-columns: minmax(0, 1fr); }
}
@media (prefers-reduced-motion: reduce) { .db-roadmaps__tab, .db-vis-switch button, .db-choice, .db-track__go, .db-trackbar button { transition: none; } .db-trackbar { animation: none; } .db-roadmaps__tab:hover { transform: none; } }
${ISSUE_STYLES}
${CLOUD_STYLES}
`;
}
