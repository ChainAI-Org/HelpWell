/**
 * The help center theme picker (`helpCenter.design`): every theme as a card
 * with a small drawing of its home page, grouped and searchable.
 *
 * Each drawing is set in the theme's own faces and neutrals, with the help
 * center's accent, so the card shows what the reader will see rather than a
 * stock picture. The faces are the ones the dashboard already serves from
 * its `_fonts/` route; a browser only fetches them when the tab is open.
 *
 * Choosing a theme saves the theme and its layout together (one PATCH of
 * `helpCenter`), and the layout picker follows (client/settings.ts). "No
 * theme", the default, keeps the help center exactly as it was.
 */

import {
  HELP_CENTER_THEMES,
  type HelpCenterThemeSpec,
  THEME_GROUPS,
  type ThemePalette,
} from '@helpwell/core/settings';
import {
  escapeHtml,
  fontFaceCss,
  html,
  join,
  type RawHtml,
  raw,
  safeCssColor,
  THEME_FONT_FAMILIES,
} from '@helpwell/ui';

export interface ThemePickerOptions {
  /** The help center's accent, for the drawings. */
  accent?: string;
  /** How much of the accent the theme carries (`helpCenter.theme.tone`). */
  tone?: 'neutral' | 'tinted' | 'bold';
  /** The host's brand colours, offered first. */
  brandColors?: readonly string[];
  /** Drawn under the themes: the page arrangement (the layout picker). */
  arrangement?: RawHtml;
  /** Where the dashboard serves its fonts, e.g. "/admin/helpwell/_fonts". Absent: system faces. */
  fontsPath?: string | null;
}

export function themePicker(current: string | null, options: ThemePickerOptions = {}): RawHtml {
  const accent = safeCssColor(options.accent ?? '', '#7A3BEB');
  const groups = THEME_GROUPS.map((group) => ({
    group,
    themes: HELP_CENTER_THEMES.filter((theme) => theme.group === group),
  })).filter((entry) => entry.themes.length > 0);

  const tone = options.tone ?? 'neutral';
  return html`<div class="db-hct-look" data-hct-look data-tone="${tone}" style="--hct-accent:${raw(accent)}">
${colorRow(accent, options.brandColors ?? [])}
${toneRow(tone)}
<fieldset class="db-hct" data-setting="helpCenter.design">
  <legend class="db-hct__legend">Theme</legend>
  <h3 class="db-hct__step">Style</h3>
  <div class="db-hct__bar">
    <label class="db-hct__search">
      <span class="db-hct__legend">Search themes</span>
      <input type="search" data-hct-search placeholder="Search ${String(HELP_CENTER_THEMES.length)} themes, e.g. serif, dark, docs" autocomplete="off">
    </label>
    <span class="db-hct__count" data-hct-count aria-live="polite"></span>
  </div>
  <div class="db-hct__rail">
    <button type="button" class="db-hct__nudge db-hct__nudge--back" data-hct-nudge="-1" aria-label="Earlier themes" hidden>${NUDGE_BACK}</button>
    <div class="db-hct__track" data-hct-track>
      <section class="db-hct__group db-hct__group--none" data-hct-group>
        <div class="db-hct__grid">${noneOption(current === null)}</div>
      </section>
      ${join(
        groups.map(
          ({ group, themes }) => html`<section class="db-hct__group" data-hct-group>
    <h3 class="db-hct__heading">${group}</h3>
    <div class="db-hct__grid">${join(themes.map((theme) => option(theme, theme.id === current)))}</div>
  </section>`,
        ),
      )}
    </div>
    <button type="button" class="db-hct__nudge db-hct__nudge--on" data-hct-nudge="1" aria-label="More themes" hidden>${NUDGE_ON}</button>
  </div>
  <p class="db-hct__about" data-hct-about aria-live="polite">${aboutLine(current)}</p>
  <p class="db-hct__empty" data-hct-empty hidden>No theme matches that. Try a word like serif, dark or docs.</p>
</fieldset>
${
  options.arrangement
    ? html`<section class="db-hct__arrange"><h3 class="db-hct__step">Page arrangement</h3><p class="db-hct__lede">Where things sit on the home, collection and article pages. Each style picks one; change it here.</p>${options.arrangement}</section>`
    : null
}
</div>
${pickerStyles(options.fontsPath ?? null)}`;
}

const NONE_SUMMARY =
  'The layout as it is, with the fonts, background and hero you choose under Colors and Fonts and logos.';

/** What the chosen theme is, in a sentence under the row (the cards show a drawing and a name). */
function aboutLine(current: string | null): RawHtml {
  const theme = HELP_CENTER_THEMES.find((t) => t.id === current);
  return html`<strong>${theme ? theme.name : 'No theme'}</strong> ${theme ? theme.summary : NONE_SUMMARY}`;
}

const nudge = (path: string) =>
  raw(
    `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`,
  );
const NUDGE_BACK = nudge('M10 3 5 8l5 5');
const NUDGE_ON = nudge('m6 3 5 5-5 5');

/** Ready-made accents beside the brand's own: each reads well on light and dark grounds. */
export const ACCENT_PRESETS: readonly { name: string; color: string }[] = [
  { name: 'Violet', color: '#7A3BEB' },
  { name: 'Indigo', color: '#4F46E5' },
  { name: 'Ocean', color: '#1F6FEB' },
  { name: 'Teal', color: '#0E8A86' },
  { name: 'Forest', color: '#2E7D4F' },
  { name: 'Amber', color: '#C27A0E' },
  { name: 'Ember', color: '#E0572A' },
  { name: 'Rose', color: '#D63F7A' },
  { name: 'Graphite', color: '#3A3F4B' },
];

const HEX = /^#[0-9a-f]{6}$/i;

/** Too light to carry white text or show on a light ground (a tint, a background). */
function tooLight(hex: string): boolean {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.82;
}

function swatch(color: string, name: string, current: string): RawHtml {
  return html`<label class="db-hct-swatch" title="${name}" style="--sw:${raw(color)}">
    <input type="radio" name="hcAccentSwatch" value="${color}" data-patch="helpCenter.theme.accent"${
      color.toLowerCase() === current.toLowerCase() ? raw(' checked') : null
    }>
    <span class="db-hct-swatch__dot" aria-hidden="true"></span><span class="db-hct__legend">${name}</span>
  </label>`;
}

function colorRow(accent: string, brandColors: readonly string[]): RawHtml {
  const brand = [...new Set(brandColors.filter((c) => HEX.test(c)).map((c) => c.toUpperCase()))]
    .filter((c) => !tooLight(c))
    .slice(0, 4);
  const presets = ACCENT_PRESETS.filter((p) => !brand.includes(p.color.toUpperCase()));
  return html`<fieldset class="db-hct-colors" data-setting="helpCenter.theme.accent">
  <legend class="db-hct__step">Color</legend>
  <div class="db-hct-colors__row">
    ${
      brand.length
        ? html`<span class="db-hct-colors__group db-hct-colors__group--brand"><span class="db-hct-colors__label">Your brand</span>${join(brand.map((c, i) => swatch(c, i === 0 ? 'Brand color' : `Brand color ${i + 1}`, accent)))}</span>`
        : null
    }
    <span class="db-hct-colors__group">${join(presets.map((p) => swatch(p.color, p.name, accent)))}</span>
    <label class="db-hct-swatch db-hct-swatch--custom" title="Any color">
      <input type="color" name="hcAccent" value="${HEX.test(accent) ? accent : '#7A3BEB'}" data-patch="helpCenter.theme.accent">
      <span class="db-hct__legend">Any color</span>
    </label>
  </div>
</fieldset>`;
}

const TONES = [
  {
    value: 'neutral',
    name: 'Neutral',
    note: 'The style’s own paper, your color on links and buttons',
  },
  { value: 'tinted', name: 'Tinted', note: 'Grounds and cards washed with your color' },
  { value: 'bold', name: 'Bold', note: 'Tinted, with the header and page opening in your color' },
] as const;

function toneRow(tone: string): RawHtml {
  return html`<fieldset class="db-hct-tone" data-setting="helpCenter.theme.tone">
  <legend class="db-hct__step">How much color</legend>
  <div class="db-hct-tone__row">${join(
    TONES.map(
      (t) => html`<label class="db-hct-tone__opt">
      <input type="radio" name="hcTone" value="${t.value}" data-patch="helpCenter.theme.tone"${t.value === tone ? raw(' checked') : null}>
      <span class="db-hct-tone__card"><span class="db-hct-tone__chip db-hct-tone__chip--${t.value}" aria-hidden="true"><i></i><i></i></span><strong>${t.name}</strong><small>${t.note}</small></span>
    </label>`,
    ),
  )}</div>
</fieldset>`;
}

function noneOption(checked: boolean): RawHtml {
  return html`<label class="db-hct__opt db-hct__opt--none" data-hct-text="no theme default plain original">
      <input type="radio" name="helpCenterDesign" value="${JSON.stringify({ design: null })}" data-patch="helpCenter" data-patch-type="json"${
        checked ? raw(' checked') : null
      }>
      <span class="db-hct__card">
        <span class="db-hct__plain" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="db-hct__name">No theme <span class="db-hct__default">Default</span></span>
        <span class="db-hct__summary">${NONE_SUMMARY}</span>
      </span>
    </label>`;
}

function option(theme: HelpCenterThemeSpec, checked: boolean): RawHtml {
  const text = [theme.name, theme.summary, theme.group, theme.layout, ...theme.keywords]
    .join(' ')
    .toLowerCase();
  return html`<label class="db-hct__opt" data-hct-text="${text}">
      <input type="radio" name="helpCenterDesign" value="${JSON.stringify({ design: theme.id, layout: theme.layout })}" data-patch="helpCenter" data-patch-type="json" data-layout="${theme.layout}"${
        checked ? raw(' checked') : null
      }>
      <span class="db-hct__card">
        ${thumb(theme)}
        <span class="db-hct__name">${theme.name}</span>
        <span class="db-hct__summary">${theme.summary}</span>
      </span>
    </label>`;
}

/* ------------------------------------------------------------ drawings */

const vars = (prefix: string, p: ThemePalette) =>
  `--${prefix}g:${p.ground};--${prefix}s:${p.surface};--${prefix}i:${p.inner};--${prefix}k:${p.ink};--${prefix}k2:${p.ink2};--${prefix}m:${p.muted};--${prefix}l:${p.line};`;

/** A miniature home page in the theme's own type, neutrals, hero and cards. */
function thumb(theme: HelpCenterThemeSpec): RawHtml {
  const t = theme.type;
  const style = [
    vars('tl', theme.light),
    vars('td', theme.dark),
    `--th:${JSON.stringify(t.headline)};`,
    `--tb:${JSON.stringify(t.body)};`,
    `--tw:${t.weight};`,
    `--tt:${t.tracking}em;`,
    `--ts:${t.stretch ?? 100}%;`,
    `--ti:${t.italic ? 'italic' : 'normal'};`,
    `--tr:${Math.min(theme.radius, 14) / 2}px;`,
    `--tbw:${theme.border > 0 ? Math.min(theme.border, 2) : 0}px;`,
  ].join('');
  const sidebar = theme.layout === 'docs' || theme.layout === 'api';
  const title =
    theme.layout === 'changelog'
      ? 'What is new'
      : theme.layout === 'troubleshooting'
        ? 'What is wrong?'
        : theme.layout === 'guide'
          ? 'Get started'
          : sidebar
            ? 'Documentation'
            : 'How can we help?';
  const cards = theme.cards === 'index' || theme.cards === 'table' ? 4 : 3;
  return html`<span class="db-hct__thumb" aria-hidden="true" data-scheme="${theme.scheme}" data-hero="${theme.hero}" data-cards="${theme.cards}" data-texture="${theme.texture}" data-header="${theme.header}" data-shadow="${theme.shadow}" data-layout="${theme.layout}" style="${raw(escapeHtml(style))}">
          <span class="tt-head"><b>Acme</b><i></i><i></i><i></i></span>
          <span class="tt-body">${sidebar ? raw('<span class="tt-side"><i></i><i></i><i></i><i></i><i></i></span>') : null}<span class="tt-main">
            <span class="tt-hero"><span class="tt-h1">${title}</span><span class="tt-search"></span></span>
            <span class="tt-cards">${raw(
              Array.from(
                { length: cards },
                (_, i) =>
                  `<span class="tt-card"><span class="tt-icon"></span><span class="tt-t">${
                    ['Getting started', 'Billing', 'Account', 'Developers'][i]
                  }</span><i></i></span>`,
              ).join(''),
            )}</span>
          </span>${theme.layout === 'api' ? raw('<span class="tt-code"><i></i><i></i><i></i><i></i></span>') : null}</span>
        </span>`;
}

const grainUrl = (alpha: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${alpha} 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
  )}")`;

function pickerStyles(fontsPath: string | null): RawHtml {
  return raw(`<style>
${fontsPath != null ? fontFaceCss(fontsPath, { families: [...THEME_FONT_FAMILIES, 'Bricolage Grotesque'] }) : ''}
.db-hct { border: 0; margin: 0; padding: 0; min-width: 0; --hct-on: #6A2FD6; }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .db-hct { --hct-on: #C9B8FF; } }
:root[data-hw-theme='dark'] .db-hct { --hct-on: #C9B8FF; }
.db-hct__legend { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.db-hct__bar { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.db-hct__search { flex: 1; min-width: 0; max-width: 420px; }
.db-hct__search input { width: 100%; box-sizing: border-box; padding: 9px 12px; border-radius: 10px; border: 1px solid var(--hw-hairline); background: var(--hw-surface); color: var(--hw-ink); font: inherit; font-size: 14px; }
.db-hct__search input:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: 1px; }
.db-hct__count { font-size: 12.5px; color: var(--hw-muted); }
/* Every theme in one row that scrolls sideways: the page stays short, and a search narrows it. */
.db-hct__rail { position: relative; margin-inline: -4px; }
.db-hct__track { position: relative; display: flex; align-items: stretch; gap: 20px; overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x proximity; scroll-padding-inline: 4px; padding: 4px 4px 12px; scrollbar-width: thin; -webkit-overflow-scrolling: touch; }
.db-hct__track[data-more-after] { -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 36px), transparent); mask-image: linear-gradient(to right, #000 calc(100% - 36px), transparent); }
.db-hct__track[data-more-before] { -webkit-mask-image: linear-gradient(to right, transparent, #000 36px); mask-image: linear-gradient(to right, transparent, #000 36px); }
.db-hct__track[data-more-before][data-more-after] { -webkit-mask-image: linear-gradient(to right, transparent, #000 36px, #000 calc(100% - 36px), transparent); mask-image: linear-gradient(to right, transparent, #000 36px, #000 calc(100% - 36px), transparent); }
.db-hct__group { flex: none; display: flex; flex-direction: column; margin: 0; }
.db-hct__group[hidden] { display: none; }
/* "No theme" has no heading: this lines its card up with the groups' cards. */
.db-hct__group--none { padding-top: 29px; }
.db-hct__heading { position: sticky; inset-inline-start: 0; align-self: flex-start; margin: 0 0 10px; font-size: 13px; line-height: 19px; font-weight: 650; color: var(--hw-ink); }
.db-hct__grid { flex: 1; display: flex; align-items: stretch; gap: 10px; }
.db-hct__opt { position: relative; display: block; flex: 0 0 150px; width: 150px; cursor: pointer; scroll-snap-align: start; --hct-zoom: .72; }
/* The drawings are set for a wider card: scaled as a whole, their type and rules keep their proportions. */
.db-hct__opt .db-hct__thumb { zoom: var(--hct-zoom); margin-bottom: calc(8px / var(--hct-zoom)); }
.db-hct__nudge { position: absolute; top: calc(50% + 6px); z-index: 2; display: grid; place-items: center; width: 34px; height: 34px; padding: 0; border-radius: 50%; border: 1px solid var(--hw-hairline); background: var(--hw-surface); color: var(--hw-ink); box-shadow: 0 1px 2px rgba(23,20,36,.08), 0 10px 22px -10px rgba(23,20,36,.4); cursor: pointer; transform: translateY(-50%); transition: border-color 160ms cubic-bezier(.65,0,.35,1), transform 220ms cubic-bezier(.65,0,.35,1); }
.db-hct__nudge[hidden] { display: none; }
.db-hct__nudge:hover { border-color: var(--hw-accent-line); transform: translateY(-50%) scale(1.06); }
.db-hct__nudge:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: 2px; }
.db-hct__nudge--back { inset-inline-start: -8px; }
.db-hct__nudge--on { inset-inline-end: -8px; }
.db-hct__opt[hidden] { display: none; }
.db-hct__opt input { position: absolute; top: 12px; left: 12px; width: 1px; height: 1px; margin: 0; opacity: 0; }
.db-hct__card {
  display: grid;
  align-content: start;
  gap: 4px;
  height: 100%;
  box-sizing: border-box;
  padding: 10px 10px 14px;
  border-radius: 14px;
  border: 1px solid var(--hw-hairline);
  background: var(--hw-surface);
  transition: border-color 160ms cubic-bezier(.65,0,.35,1), background-color 160ms cubic-bezier(.65,0,.35,1), transform 220ms cubic-bezier(.65,0,.35,1);
}
.db-hct__opt:hover .db-hct__card { border-color: var(--hw-accent-line); transform: translateY(-1px); }
.db-hct__opt input:checked + .db-hct__card { background: #F0EAFE; border-color: #C9B8F5; }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .db-hct__opt input:checked + .db-hct__card { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); } }
:root[data-hw-theme='dark'] .db-hct__opt input:checked + .db-hct__card { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); }
.db-hct__opt input:focus-visible + .db-hct__card { outline: 2px solid var(--hw-accent); outline-offset: 2px; }
.db-hct__name { font-weight: 650; font-size: 13px; line-height: 1.3; color: var(--hw-ink); }
.db-hct__opt input:checked + .db-hct__card .db-hct__name { color: var(--hct-on); }
.db-hct__default { margin-inline-start: 2px; padding: 1px 6px; border-radius: 999px; background: var(--hw-control); color: var(--hw-ink2); font-size: 10.5px; font-weight: 600; }
/* A card is a drawing and a name. Its sentence is still read out, and shown under the row once chosen. */
.db-hct__summary { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.db-hct__about { margin: 10px 0 0; min-height: 38px; font-size: 12.5px; line-height: 1.5; color: var(--hw-muted); }
.db-hct__about strong { margin-inline-end: 4px; font-weight: 650; color: var(--hw-ink); }
/* "No theme": the same box as a drawing, left plain. */
.db-hct__plain { display: flex; flex-direction: column; justify-content: center; gap: 7%; aspect-ratio: 16 / 10; margin-bottom: 8px; padding: 0 16%; box-sizing: border-box; border-radius: 9px; border: 1px dashed var(--hw-hairline); background: var(--hw-control); }
.db-hct__plain i { display: block; height: 7%; border-radius: 99px; background: color-mix(in srgb, var(--hw-muted) 34%, transparent); }
.db-hct__plain i:nth-child(1) { width: 58%; }
.db-hct__plain i:nth-child(3) { width: 76%; }
.db-hct__empty, .db-hct__note { margin: 14px 0 0; font-size: 13px; color: var(--hw-muted); }

/* The drawing: a home page at about a fifth of its size. */
.db-hct__thumb {
  --g: var(--tlg); --s: var(--tls); --i: var(--tli); --k: var(--tlk); --k2: var(--tlk2); --m: var(--tlm); --l: var(--tll);
  --a: var(--hct-accent);
  --soft: color-mix(in srgb, var(--a) 13%, var(--s));
  --block: color-mix(in srgb, var(--a) 92%, #0B0A10);
  position: relative;
  display: flex;
  flex-direction: column;
  aspect-ratio: 16 / 10;
  margin-bottom: 8px;
  overflow: hidden;
  border-radius: 9px;
  border: 1px solid var(--hw-hairline);
  background-color: var(--g);
  color: var(--k);
  font-family: var(--tb), system-ui, sans-serif;
  font-size: 7px;
  line-height: 1.2;
  text-align: start;
}
.db-hct__thumb[data-scheme='dark'] { --g: var(--tdg); --s: var(--tds); --i: var(--tdi); --k: var(--tdk); --k2: var(--tdk2); --m: var(--tdm); --l: var(--tdl); --a: color-mix(in srgb, var(--hct-accent) 74%, #FFFFFF); --soft: color-mix(in srgb, var(--hct-accent) 22%, var(--s)); --block: color-mix(in srgb, var(--hct-accent) 70%, #0B0A10); }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .db-hct__thumb { --g: var(--tdg); --s: var(--tds); --i: var(--tdi); --k: var(--tdk); --k2: var(--tdk2); --m: var(--tdm); --l: var(--tdl); --soft: color-mix(in srgb, var(--hct-accent) 22%, var(--s)); --block: color-mix(in srgb, var(--hct-accent) 70%, #0B0A10); } }
:root[data-hw-theme='dark'] .db-hct__thumb { --g: var(--tdg); --s: var(--tds); --i: var(--tdi); --k: var(--tdk); --k2: var(--tdk2); --m: var(--tdm); --l: var(--tdl); --soft: color-mix(in srgb, var(--hct-accent) 22%, var(--s)); --block: color-mix(in srgb, var(--hct-accent) 70%, #0B0A10); }
.db-hct__thumb i { display: block; height: 2px; border-radius: 1px; background: var(--l); }
.db-hct__thumb[data-texture='grain'], .db-hct__thumb[data-texture='paper'] { background-image: ${grainUrl(0.1)}; }
.db-hct__thumb[data-texture='ruled'] { background-image: repeating-linear-gradient(to bottom, transparent 0 9px, var(--l) 9px 10px); }
.db-hct__thumb[data-texture='grid'] { background-image: linear-gradient(to right, color-mix(in srgb, var(--l) 70%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--l) 70%, transparent) 1px, transparent 1px); background-size: 12px 12px; }
.db-hct__thumb[data-texture='dots'] { background-image: radial-gradient(color-mix(in srgb, var(--k) 16%, transparent) .6px, transparent .9px); background-size: 6px 6px; }
.db-hct__thumb[data-texture='scan'] { background-image: repeating-linear-gradient(to bottom, color-mix(in srgb, var(--k) 5%, transparent) 0 1px, transparent 1px 3px); }

.tt-head { display: flex; align-items: center; gap: 5px; padding: 5px 8px; border-bottom: 1px solid var(--l); }
.tt-head b { margin-inline-end: auto; font-family: var(--th), sans-serif; font-weight: 750; font-stretch: var(--ts); font-size: 7.5px; }
.tt-head i { width: 12px; }
[data-header='bar'] .tt-head { background: var(--s); }
[data-header='clear'] .tt-head { border-bottom-color: transparent; }
[data-header='ink'] .tt-head { background: var(--k); color: var(--g); border-bottom: 0; }
[data-header='ink'] .tt-head i { background: color-mix(in srgb, var(--g) 40%, transparent); }
[data-header='float'] .tt-head { margin: 5px 6px 0; border: 1px solid var(--l); border-radius: 6px; background: var(--s); }
[data-header='masthead'] .tt-head { justify-content: center; border-bottom: 3px double var(--k); }
[data-header='masthead'] .tt-head b { margin: 0; font-size: 9px; }
[data-header='masthead'] .tt-head i { display: none; }

.tt-body { flex: 1; display: flex; gap: 6px; min-height: 0; padding: 7px 8px 0; }
.tt-side { display: grid; align-content: start; gap: 4px; width: 22%; padding: 5px; border-radius: var(--tr); background: var(--i); }
.tt-side i:nth-child(2) { background: var(--a); width: 70%; }
.tt-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.tt-code { display: grid; align-content: start; gap: 4px; width: 26%; margin: -7px -8px 0 0; padding: 9px 6px; background: color-mix(in srgb, var(--a) 7%, #141318); }
.tt-code i { background: color-mix(in srgb, var(--a) 40%, #6E6690); }
.tt-code i:nth-child(odd) { width: 70%; }

.tt-hero { display: grid; gap: 4px; justify-items: start; }
.tt-h1 { font-family: var(--th), sans-serif; font-weight: var(--tw); font-stretch: var(--ts); font-style: var(--ti); letter-spacing: var(--tt); font-size: 14px; line-height: 1; white-space: nowrap; }
.tt-search { display: block; width: 58%; height: 8px; border-radius: min(var(--tr), 4px); background: var(--s); border: 1px solid var(--l); }
[data-hero='centered'] .tt-hero, [data-hero='masthead'] .tt-hero { justify-items: center; text-align: center; }
[data-hero='masthead'] .tt-hero { padding-bottom: 4px; border-bottom: 1px solid var(--k); }
[data-hero='block'] .tt-hero, [data-hero='poster'] .tt-hero { margin: -7px -8px 0; padding: 8px; background: var(--block); color: #FFFFFF; }
[data-layout='docs'] .tt-hero, [data-layout='api'] .tt-hero { margin: 0; border-radius: var(--tr); }
[data-hero='poster'] .tt-h1 { font-size: 17px; white-space: normal; max-width: 70%; }
[data-hero='prompt'] .tt-hero { padding: 6px; border-radius: var(--tr); border: 1px solid var(--l); background: var(--s); }
[data-hero='prompt'] .tt-h1::before { content: '> '; color: var(--a); }
[data-hero='tint'] .tt-hero { padding: 6px; border-radius: var(--tr); background: var(--soft); }
[data-hero='split'] .tt-hero { grid-template-columns: 1fr 1fr; align-items: end; }
[data-hero='split'] .tt-search { width: 100%; }

.tt-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
.tt-card { display: grid; gap: 3px; align-content: start; min-height: 30px; padding: 5px; border-radius: var(--tr); background: var(--s); border: var(--tbw) solid var(--l); overflow: hidden; }
[data-shadow='soft'] .tt-card { box-shadow: 0 3px 6px -3px rgba(20, 16, 10, .25); }
[data-shadow='deep'] .tt-card { box-shadow: 0 6px 10px -5px rgba(20, 16, 10, .35); }
.tt-icon { width: 7px; height: 7px; border-radius: 2px; background: var(--soft); }
.tt-t { font-family: var(--th), sans-serif; font-weight: min(calc(var(--tw) + 100), 800); font-stretch: var(--ts); font-size: 6.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tt-card i { width: 80%; }
[data-cards='outline'] .tt-card { background: transparent; border: 1px solid var(--l); }
[data-cards='rule'] .tt-card { padding: 4px 0 0; border: 0; border-top: 1px solid var(--k); border-radius: 0; background: transparent; box-shadow: none; }
[data-cards='rule'] .tt-icon, [data-cards='index'] .tt-icon, [data-cards='table'] .tt-icon { display: none; }
[data-cards='index'] .tt-cards, [data-cards='table'] .tt-cards { grid-template-columns: 1fr; gap: 0; }
[data-cards='index'] .tt-card, [data-cards='table'] .tt-card { grid-template-columns: 1fr 1fr; min-height: 0; padding: 3px 0; border: 0; border-top: 1px solid var(--l); border-radius: 0; background: transparent; box-shadow: none; }
[data-cards='table'] .tt-cards { padding: 0 4px; border: 1px solid var(--l); border-radius: var(--tr); background: var(--s); }
[data-cards='table'] .tt-card:first-child { border-top: 0; }
[data-cards='index'] .tt-card i, [data-cards='table'] .tt-card i { align-self: center; }
[data-cards='hard'] .tt-card { border: 1.5px solid var(--k); box-shadow: 2px 2px 0 var(--k); }
[data-cards='tile'] .tt-card { background: var(--soft); border: 0; }
[data-cards='soft'] .tt-card { border: 0; }
[data-cards='note'] .tt-card { border: 1px solid var(--l); background-image: repeating-linear-gradient(to bottom, transparent 0 6px, var(--l) 6px 7px); }
[data-cards='art'] .tt-card { padding: 0; border: 0; background: transparent; box-shadow: none; }
[data-cards='art'] .tt-icon { width: 100%; height: 22px; border-radius: var(--tr); }
[data-cards='art'] .tt-card:nth-child(1) .tt-icon { background: linear-gradient(160deg, transparent 0 46%, color-mix(in srgb, var(--a) 55%, var(--s)) 46% 64%, transparent 64%), color-mix(in srgb, var(--a) 18%, var(--s)); }
[data-cards='art'] .tt-card:nth-child(2) .tt-icon { background: linear-gradient(var(--block), var(--block)) 70% 62% / 34% 46% no-repeat, color-mix(in srgb, var(--a) 14%, var(--s)); }
[data-cards='art'] .tt-card:nth-child(3) .tt-icon { background: repeating-linear-gradient(90deg, color-mix(in srgb, var(--a) 46%, var(--s)) 0 1px, transparent 1px 5px), color-mix(in srgb, var(--a) 14%, var(--s)); }
[data-layout='docs'] .tt-cards, [data-layout='api'] .tt-cards { grid-template-columns: 1fr 1fr; }
[data-layout='docs'] .tt-card:nth-child(3), [data-layout='api'] .tt-card:nth-child(3) { display: none; }
[data-layout='changelog'] .tt-cards { grid-template-columns: 1fr; gap: 3px; }
[data-layout='changelog'] .tt-card { grid-template-columns: 20% 1fr; min-height: 0; }
[data-layout='changelog'] .tt-card:nth-child(3) { display: none; }
[data-layout='guide'] .tt-cards, [data-layout='troubleshooting'] .tt-cards { grid-template-columns: 1fr; gap: 3px; width: 78%; }
[data-layout='guide'] .tt-card, [data-layout='troubleshooting'] .tt-card { grid-template-columns: 9px 1fr; align-items: center; min-height: 0; }
[data-layout='guide'] .tt-card i, [data-layout='troubleshooting'] .tt-card i, [data-layout='changelog'] .tt-card i { grid-column: 2; }
[data-layout='troubleshooting'] .tt-card:first-child { background: var(--soft); }

/* How much color: the drawings follow the choice. */
[data-tone='tinted'] .db-hct__thumb, [data-tone='bold'] .db-hct__thumb {
  --g: color-mix(in srgb, var(--hct-accent) 10%, var(--tlg)); --s: color-mix(in srgb, var(--hct-accent) 3%, var(--tls)); --i: color-mix(in srgb, var(--hct-accent) 10%, var(--tli)); --l: color-mix(in srgb, var(--hct-accent) 20%, var(--tll));
}
[data-tone='tinted'] .db-hct__thumb[data-scheme='dark'], [data-tone='bold'] .db-hct__thumb[data-scheme='dark'] {
  --g: color-mix(in srgb, var(--hct-accent) 13%, var(--tdg)); --s: color-mix(in srgb, var(--hct-accent) 7%, var(--tds)); --i: color-mix(in srgb, var(--hct-accent) 14%, var(--tdi)); --l: color-mix(in srgb, var(--hct-accent) 24%, var(--tdl));
}
[data-tone='bold'] .tt-head { background: var(--block); color: #FFFFFF; border-bottom: 0; margin: 0; border-radius: 0; }
[data-tone='bold'] .tt-head i { background: rgba(255, 255, 255, .5); }
[data-tone='bold'] .tt-main { background-image: linear-gradient(180deg, color-mix(in srgb, var(--hct-accent) 16%, transparent), transparent 46%); border-radius: var(--tr); }

/* The steps of the look: color, how much of it, style, page arrangement. */
.db-hct-look { display: grid; gap: 22px; --hct-on: #6A2FD6; }
.db-hct__step { margin: 0 0 10px; padding: 0; font-size: 14px; font-weight: 650; color: var(--hw-ink); }
.db-hct__lede { margin: -4px 0 12px; font-size: 12.5px; color: var(--hw-muted); }
.db-hct-colors, .db-hct-tone { border: 0; margin: 0; padding: 0; min-width: 0; }
.db-hct-colors__row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; }
.db-hct-colors__group { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.db-hct-colors__group--brand { padding: 5px 10px 5px 12px; border-radius: 999px; background: linear-gradient(180deg, var(--hw-surface), color-mix(in srgb, var(--hw-ink) 4%, var(--hw-surface))); box-shadow: inset 0 0 0 1px var(--hw-hairline), 0 6px 14px -12px rgba(20, 16, 40, .5); }
.db-hct-colors__label { font-size: 12px; font-weight: 650; color: var(--hw-ink2); }
.db-hct-swatch { position: relative; display: inline-grid; place-items: center; width: 30px; height: 30px; cursor: pointer; }
.db-hct-swatch input[type='radio'] { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
.db-hct-swatch__dot { width: 26px; height: 26px; border-radius: 999px; background: radial-gradient(circle at 32% 28%, color-mix(in srgb, var(--sw) 70%, #FFFFFF) 0, var(--sw) 55%, color-mix(in srgb, var(--sw) 80%, #000000) 100%); box-shadow: inset 0 -2px 3px rgba(0, 0, 0, .18), 0 3px 8px -4px var(--sw); transition: transform 180ms cubic-bezier(.65,0,.35,1), box-shadow 180ms cubic-bezier(.65,0,.35,1); }
.db-hct-swatch:hover .db-hct-swatch__dot { transform: translateY(-1px) scale(1.06); }
.db-hct-swatch input:checked + .db-hct-swatch__dot { box-shadow: 0 0 0 2px var(--hw-surface), 0 0 0 4px var(--sw), 0 6px 12px -6px var(--sw); }
.db-hct-swatch input:focus-visible + .db-hct-swatch__dot { outline: 2px solid var(--hw-accent); outline-offset: 4px; }
.db-hct-swatch--custom input { width: 30px; height: 30px; padding: 0; border: 0; border-radius: 999px; background: conic-gradient(#E0572A, #C27A0E, #2E7D4F, #0E8A86, #1F6FEB, #7A3BEB, #D63F7A, #E0572A); cursor: pointer; box-shadow: 0 3px 8px -4px rgba(20, 16, 40, .5); }
.db-hct-swatch--custom input::-webkit-color-swatch-wrapper { padding: 6px; }
.db-hct-swatch--custom input::-webkit-color-swatch { border: 2px solid #FFFFFF; border-radius: 999px; }
.db-hct-swatch--custom input::-moz-color-swatch { border: 2px solid #FFFFFF; border-radius: 999px; }
.db-hct-tone__row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.db-hct-tone__opt { position: relative; display: block; cursor: pointer; }
.db-hct-tone__opt input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.db-hct-tone__card { display: grid; grid-template-columns: auto 1fr; column-gap: 10px; row-gap: 2px; align-items: center; height: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 12px; border: 1px solid var(--hw-hairline); background: linear-gradient(180deg, var(--hw-surface), color-mix(in srgb, var(--hw-ink) 3%, var(--hw-surface))); box-shadow: 0 1px 0 color-mix(in srgb, var(--hw-ink) 8%, transparent), 0 8px 16px -14px rgba(20, 16, 40, .45); transition: transform 180ms cubic-bezier(.65,0,.35,1), border-color 180ms cubic-bezier(.65,0,.35,1); }
.db-hct-tone__card strong { font-size: 13.5px; color: var(--hw-ink); }
.db-hct-tone__card small { grid-column: 2; font-size: 12px; line-height: 1.35; color: var(--hw-muted); }
.db-hct-tone__chip { grid-row: span 2; display: grid; grid-template-rows: 7px 1fr; width: 34px; height: 28px; overflow: hidden; border-radius: 7px; border: 1px solid var(--hw-hairline); background: #FBFAF7; }
.db-hct-tone__chip i { display: block; }
.db-hct-tone__chip i:first-child { border-bottom: 1px solid var(--hw-hairline); }
.db-hct-tone__chip i:last-child { margin: 5px; border-radius: 3px; background: var(--hct-accent); height: 4px; width: 60%; }
.db-hct-tone__chip--tinted, .db-hct-tone__chip--bold { background: color-mix(in srgb, var(--hct-accent) 12%, #FBFAF7); }
.db-hct-tone__chip--bold i:first-child { background: var(--hct-accent); border: 0; }
.db-hct-tone__opt:hover .db-hct-tone__card { transform: translateY(-1px); border-color: var(--hw-accent-line); }
.db-hct-tone__opt input:checked + .db-hct-tone__card { background: #F0EAFE; border-color: #C9B8F5; }
.db-hct-tone__opt input:checked + .db-hct-tone__card strong { color: var(--hct-on); }
.db-hct-tone__opt input:focus-visible + .db-hct-tone__card { outline: 2px solid var(--hw-accent); outline-offset: 2px; }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) .db-hct-tone__opt input:checked + .db-hct-tone__card { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); } :root:not([data-hw-theme='light']) .db-hct-look { --hct-on: #C9B8FF; } }
:root[data-hw-theme='dark'] .db-hct-tone__opt input:checked + .db-hct-tone__card { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); }
:root[data-hw-theme='dark'] .db-hct-look { --hct-on: #C9B8FF; }
.db-hct__arrange { padding-top: 18px; border-top: 1px solid var(--hw-hairline); }
@media (max-width: 640px) { .db-hct-tone__row { grid-template-columns: 1fr; } }

@media (max-width: 640px) { .db-hct__opt { flex-basis: 136px; width: 136px; --hct-zoom: .64; } .db-hct__bar { flex-wrap: wrap; } }
/* A finger swipes the row; the buttons are for a mouse. */
@media (hover: none) { .db-hct__nudge { display: none; } }
@media (prefers-reduced-motion: reduce) { .db-hct__card, .db-hct__nudge { transition: none; } .db-hct__opt:hover .db-hct__card { transform: none; } .db-hct__nudge:hover { transform: translateY(-50%); } }
</style>`);
}
