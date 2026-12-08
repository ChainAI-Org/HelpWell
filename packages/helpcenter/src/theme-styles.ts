/**
 * The stylesheet for a help center theme (`helpCenter.design`), added after
 * the base and the layout's own, only when a theme is chosen: a help center
 * without one keeps its pages exactly as they were.
 *
 * Each theme is data (HELP_CENTER_THEMES in @helpwell/core): its neutrals for
 * light and dark, its type pairing, and a choice on each axis (the hero, the
 * cards, the header and footer, code, callouts, texture and motion). This
 * file turns those choices into CSS over the classes every layout already
 * draws, then adds the few signature details that make a theme its own
 * (SIGNATURES below).
 *
 * The colour is always the brand's: the accent from Settings is the one
 * colour a theme brings, mixed into soft tints, lines and the deep tone for
 * text on them, so the same theme looks like whichever product uses it. The
 * neutrals are fixed per theme and checked for contrast in the tests.
 *
 * Nothing here draws a bar down one side of a card or a quote, blurred orbs,
 * or capitalised eyebrows: the base's small capitals labels are set as
 * ordinary headings instead.
 */

import type { HelpCenterThemeSpec, ThemePalette } from '@helpwell/core/settings';
import { MONO_STACK, safeCssColor } from '@helpwell/ui';

/** Ease in and out, for everything a theme moves. */
const EASE = 'cubic-bezier(.65,0,.35,1)';
/** Durations per motion style, in milliseconds: hover changes, then the page's entrance. */
const MOTION = {
  calm: { hover: 320, page: 520 },
  lift: { hover: 280, page: 460 },
  snap: { hover: 140, page: 260 },
  press: { hover: 110, page: 240 },
} as const;

/* Every surface a layout draws: the cards, panels and boxes a theme restyles together. */
const CARDS = [
  '.hc-card',
  '.hc-hub-card',
  '.hc-tiles a',
  '.hc-chapter',
  '.hc-steps-list a',
  '.hc-problem',
  '.hc-topics a',
  '.hc-cl-card',
  '.hc-cl-latest',
  '.hc-pager a',
  '.hc-related',
  '.hc-rate',
  '.hc-idea',
].join(', ');
const CARD_HOVERS = [
  '.hc-card:hover',
  '.hc-hub-card:hover',
  '.hc-tiles a:hover',
  '.hc-steps-list a:hover',
  '.hc-topics a:hover',
  '.hc-cl-card:hover',
  '.hc-pager a:hover',
].join(', ');

/* The page openings: the classic hero and each layout's head. */
const HEROES = [
  '.hc-hero',
  '.hc-hub-hero__inner',
  '.hc-docs-intro',
  '.hc-guide__head',
  '.hc-trouble__head',
  '.hc-cl-head',
].join(', ');
const HERO_TITLES = HEROES.split(', ')
  .map((s) => `${s} h1`)
  .join(', ');
const HERO_LEDES = HEROES.split(', ')
  .map((s) => `${s} > p`)
  .join(', ');

/* Every heading set in the headline face. */
const HEADINGS = [
  HERO_TITLES,
  '.hc-article h1',
  '.hc-band h1',
  '.hc-body h1',
  '.hc-body h2',
  '.hc-body h3',
  '.hc-body h4',
  '.hc-card h2',
  '.hc-entry h2',
  '.hc-docs-title',
  '.hc-guide__title',
  '.hc-trouble__title',
  '.hc-cl-title',
  '.hc-cl-latest__head h2',
  '.hc-hub-card__title',
  '.hc-hub-popular h2',
  '.hc-docs-section h2',
  '.hc-chapter h2',
  '.hc-timeline h3',
  '.hc-section > h2',
  '.hc-empty h2',
].join(', ');

export interface ThemeStyleOptions {
  /** The brand colour from Settings. Anything but a colour falls back to HelpWell's violet. */
  accent: string;
  /**
   * How much of the brand colour the theme carries (`helpCenter.theme.tone`): the theme's own
   * neutrals, grounds and surfaces tinted with it, or tinted with the header and hero in it too.
   */
  tone?: 'neutral' | 'tinted' | 'bold';
}

export function themeStyles(theme: HelpCenterThemeSpec, options: ThemeStyleOptions): string {
  const brand = safeCssColor(options.accent, '#7A3BEB');
  const tone = options.tone ?? 'neutral';
  return [
    tokens(theme, brand, tone),
    type(theme),
    texture(theme),
    labels(),
    header(theme),
    hero(theme),
    cards(theme),
    tints(theme),
    reading(theme),
    code(theme),
    callouts(theme),
    footer(theme),
    motion(theme),
    SIGNATURES[theme.id]?.(theme) ?? '',
    tone === 'bold' ? BOLD : '',
  ].join('\n');
}

/* ------------------------------------------------------------- tokens */

/** One scheme's custom properties: the neutrals, and the brand mixed into them. */
function scheme(p: ThemePalette, theme: HelpCenterThemeSpec, dark: boolean): string {
  const accent = dark ? 'color-mix(in srgb, var(--hc-brand) 74%, #FFFFFF)' : 'var(--hc-brand)';
  const shadow = {
    none: 'none',
    soft: dark
      ? '0 1px 2px rgba(0,0,0,.4), 0 8px 24px -12px rgba(0,0,0,.6)'
      : '0 1px 2px rgba(20,16,10,.05), 0 10px 26px -14px rgba(20,16,10,.22)',
    deep: dark
      ? '0 2px 4px rgba(0,0,0,.35), 0 24px 48px -20px rgba(0,0,0,.7)'
      : '0 2px 4px rgba(60,40,10,.05), 0 26px 50px -24px rgba(60,40,10,.32)',
    hard: `4px 4px 0 ${p.ink}`,
  }[theme.shadow];
  return `
  --hw-ground: ${p.ground};
  --hw-surface: ${p.surface};
  --hw-inner: ${p.inner};
  --hw-control: color-mix(in srgb, ${p.ink} 6%, ${p.surface});
  --hw-ink: ${p.ink};
  --hw-ink2: ${p.ink2};
  --hw-muted: ${p.muted};
  --hw-hairline: ${p.line};
  --hw-card-edge: ${theme.border > 0 ? p.line : 'transparent'};
  --hw-accent: ${accent};
  --hw-accent-hover: color-mix(in srgb, ${accent} 86%, ${dark ? '#FFFFFF' : '#000000'});
  --hw-accent-soft: color-mix(in srgb, var(--hc-brand) ${dark ? 20 : 11}%, ${p.surface});
  --hw-accent-line: color-mix(in srgb, var(--hc-brand) ${dark ? 50 : 42}%, ${p.surface});
  --hw-deep-violet: color-mix(in srgb, var(--hc-brand) ${dark ? 42 : 58}%, ${dark ? '#FFFFFF' : p.ink});
  --hw-shadow-card: ${shadow};
  --hc-link: color-mix(in srgb, var(--hc-brand) ${dark ? 58 : 80}%, ${dark ? '#FFFFFF' : p.ink});
  --hc-block: color-mix(in srgb, var(--hc-brand) ${dark ? 70 : 92}%, #0B0A10);
  --hc-brand-block: var(--hc-block);
  --hc-paper: ${p.surface};
  --hc-code-bg: ${dark ? `color-mix(in srgb, var(--hc-brand) 6%, #0B0B0D)` : `color-mix(in srgb, var(--hc-brand) 7%, #141318)`};
  --hc-code-ink: #E9E7EF;
  --hc-ink-block: ${dark ? p.inner : p.ink};`;
}

/** The theme's neutrals with the brand mixed in: a tinted ground, surfaces, wells and rules. */
function tinted(p: ThemePalette, dark: boolean): ThemePalette {
  const mix = (amount: number, base: string) =>
    `color-mix(in srgb, var(--hc-brand) ${amount}%, ${base})`;
  return {
    ...p,
    ground: mix(dark ? 12 : 9, p.ground),
    surface: mix(dark ? 7 : 3, p.surface),
    inner: mix(dark ? 14 : 10, p.inner),
    line: mix(dark ? 22 : 18, p.line),
  };
}

/** The header in the brand colour, and the page opening on a soft wash of it. */
const BOLD = `
.hc-header { background: var(--hc-block); backdrop-filter: none; border-bottom: 0; color: #FFFFFF; }
.hc-header .hc-brand, .hc-header .hc-nav a, .hc-header .hc-theme { color: #FFFFFF; }
.hc-header .hc-nav a { opacity: .86; }
.hc-header .hc-nav a:hover, .hc-header .hc-theme:hover { background: rgba(255,255,255,.14); opacity: 1; color: #FFFFFF; }
.hc-header .hc-nav a[aria-current='page'] { background: rgba(255,255,255,.18); color: #FFFFFF; opacity: 1; }
.hc-header .hc-header__label { background: rgba(255,255,255,.18); color: #FFFFFF; }
.hc-header .hc-version { color: #FFFFFF; border-color: rgba(255,255,255,.3); }
.hc-header .hc-header-search { background: rgba(255,255,255,.12); border-color: rgba(255,255,255,.24); }
.hc-header .hc-header-search input { color: #FFFFFF; }
.hc-header .hc-header-search input::placeholder, .hc-header .hc-header-search svg { color: rgba(255,255,255,.78); }
.hc-header :focus-visible { outline-color: #FFFFFF; }
.hc-hero, .hc-hub-hero, .hc-cl-head, .hc-guide__head, .hc-trouble__head {
  background-image: linear-gradient(180deg, color-mix(in srgb, var(--hc-brand) 16%, transparent), transparent 92%);
}
.hc-hero, .hc-cl-head, .hc-guide__head, .hc-trouble__head { padding-inline: 28px; border-radius: 0 0 var(--hc-radius) var(--hc-radius); }
`;

function tokens(
  theme: HelpCenterThemeSpec,
  brand: string,
  tone: 'neutral' | 'tinted' | 'bold',
): string {
  const light = tone === 'neutral' ? theme.light : tinted(theme.light, false);
  const dark = tone === 'neutral' ? theme.dark : tinted(theme.dark, true);
  return `
/* ------------------------------------------------- theme: ${theme.id} */

:root {
  --hc-brand: ${brand};
  --hc-radius: ${theme.radius}px;
  --hc-border: ${theme.border}px;
  --hc-ease: ${EASE};
  --hc-mono: ${theme.type.mono ? `${JSON.stringify(theme.type.mono)}, ` : ''}${MONO_STACK};${scheme(light, theme, false)}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-hw-theme='light']) {${scheme(dark, theme, true)}
  }
}
:root[data-hw-theme='dark'] {${scheme(dark, theme, true)}
}
a { color: var(--hc-link); }
::selection { background: color-mix(in srgb, var(--hc-brand) 28%, transparent); }
:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: 2px; }
`;
}

/* --------------------------------------------------------------- type */

function type(theme: HelpCenterThemeSpec): string {
  const t = theme.type;
  const hero = (base: number) =>
    `clamp(${Math.round(base * 0.82)}px, ${(base / 12).toFixed(2)}vw + 14px, ${Math.round(base * t.scale)}px)`;
  return `
body {
  font-size: ${t.size}px;
  font-optical-sizing: auto;
  font-kerning: normal;
  text-rendering: optimizeLegibility;
}
${HEADINGS} {
  font-family: var(--hc-headline-font);
  font-weight: ${t.weight};
  letter-spacing: ${t.tracking}em;
  ${t.stretch ? `font-stretch: ${t.stretch}%;` : ''}
  ${t.italic ? 'font-style: italic;' : ''}
  color: var(--hw-ink);
  text-wrap: balance;
}
${HERO_TITLES} {
  font-size: ${hero(40)};
  line-height: ${t.scale > 1.6 ? 1.02 : 1.1};
  letter-spacing: ${(t.tracking * 1.25).toFixed(3)}em;
}
.hc-article h1, .hc-band h1, .hc-docs-title, .hc-guide__title { font-size: ${hero(34)}; line-height: 1.12; }
${HERO_LEDES} { color: var(--hw-ink2); text-wrap: pretty; }
.hc-body { font-size: ${t.size + 0.5}px; color: var(--hw-ink2); }
.hc-body p, .hc-body li { text-wrap: pretty; }
.hc-body code, .hc-body pre, .hc-sample code, .hc-sample figcaption { font-family: var(--hc-mono); }
.hc-card__count, .hc-hub-card__count, .hc-list__meta, .hc-topics__n, .hc-timeline time { font-variant-numeric: tabular-nums; }
`;
}

/* ------------------------------------------------------------ texture */

const svgUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const grain = (alpha: number, ink: 0 | 1) =>
  svgUrl(
    `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${ink} 0 0 0 0 ${ink} 0 0 0 0 ${ink} 0 0 0 ${alpha} 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
  );
const fibre = (alpha: number, ink: 0 | 1) =>
  svgUrl(
    `<svg xmlns='http://www.w3.org/2000/svg' width='420' height='420'><filter id='f'><feTurbulence type='fractalNoise' baseFrequency='.012 .05' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${ink} 0 0 0 0 ${ink} 0 0 0 0 ${ink} 0 0 0 ${alpha} 0'/></filter><rect width='100%' height='100%' filter='url(#f)'/></svg>`,
  );

function texture(theme: HelpCenterThemeSpec): string {
  const layers = (dark: boolean): string | null => {
    const ink = dark ? 1 : 0;
    switch (theme.texture) {
      case 'none':
        return null;
      case 'grain':
        return grain(dark ? 0.05 : 0.045, ink);
      case 'paper':
        return `${grain(dark ? 0.05 : 0.05, ink)}, ${fibre(dark ? 0.03 : 0.035, ink)}`;
      case 'ruled':
        return 'repeating-linear-gradient(to bottom, transparent 0 31px, color-mix(in srgb, var(--hw-hairline) 80%, transparent) 31px 32px)';
      case 'grid':
        return [
          'linear-gradient(to right, color-mix(in srgb, var(--hw-hairline) 55%, transparent) 1px, transparent 1px)',
          'linear-gradient(to bottom, color-mix(in srgb, var(--hw-hairline) 55%, transparent) 1px, transparent 1px)',
          'linear-gradient(to right, color-mix(in srgb, var(--hw-hairline) 25%, transparent) 1px, transparent 1px)',
          'linear-gradient(to bottom, color-mix(in srgb, var(--hw-hairline) 25%, transparent) 1px, transparent 1px)',
        ].join(', ');
      case 'dots':
        return 'radial-gradient(color-mix(in srgb, var(--hw-ink) 13%, transparent) 1px, transparent 1.4px)';
      case 'scan':
        return `repeating-linear-gradient(to bottom, ${dark ? 'rgba(255,255,255,.022)' : 'rgba(0,0,0,.022)'} 0 1px, transparent 1px 3px)`;
    }
  };
  const size: Record<HelpCenterThemeSpec['texture'], string> = {
    none: 'auto',
    grain: '180px 180px',
    paper: '180px 180px, 420px 420px',
    ruled: 'auto',
    grid: '96px 96px, 96px 96px, 24px 24px, 24px 24px',
    dots: '18px 18px',
    scan: 'auto',
  };
  const light = layers(false);
  if (!light) return 'body { background-image: none; }';
  const dark = layers(true)!;
  return `
body { background-image: ${light}; background-size: ${size[theme.texture]}; background-attachment: ${theme.texture === 'ruled' ? 'local' : 'scroll'}; }
@media (prefers-color-scheme: dark) { :root:not([data-hw-theme='light']) body { background-image: ${dark}; } }
:root[data-hw-theme='dark'] body { background-image: ${dark}; }
`;
}

/* ------------------------------------------------------------- labels */

/** The base's small capitals labels, set as ordinary sentence case headings. */
function labels(): string {
  return `
.hc-section > h2, .hc-toc h2, .hc-month {
  margin-bottom: 14px;
  font-size: 19px;
  letter-spacing: -.01em;
  text-transform: none;
  color: var(--hw-ink);
}
.hc-toc h2 { font-family: var(--hc-font); font-size: 13.5px; font-weight: 700; letter-spacing: 0; }
.hc-month { font-family: var(--hc-headline-font); }
.hc-umeta, .hc-lane__name { text-transform: none; letter-spacing: 0; font-size: 12px; }
`;
}

/* ------------------------------------------------------------- header */

function header(theme: HelpCenterThemeSpec): string {
  const base = `
.hc-header { transition: background var(--hc-hover) var(--hc-ease); }
.hc-nav a, .hc-theme { border-radius: min(var(--hc-radius), 10px); }
.hc-nav a[aria-current='page'] { background: var(--hw-accent-soft); color: var(--hw-deep-violet); }
.hc-brand { font-family: var(--hc-headline-font); font-weight: ${Math.min(theme.type.weight + 100, 900)}; ${theme.type.stretch ? `font-stretch: ${theme.type.stretch}%;` : ''} }
.hc-header__label { border-radius: min(var(--hc-radius), 999px); background: var(--hw-accent-soft); color: var(--hw-deep-violet); }
.hc-version {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border: 1px solid var(--hw-hairline);
  border-radius: min(var(--hc-radius), 999px);
  color: var(--hw-ink2);
  font-family: var(--hc-mono);
  font-size: 12.5px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
}
.hc-version:hover { border-color: var(--hw-accent-line); color: var(--hw-ink); }
.hc-version small { color: var(--hw-muted); font: inherit; font-weight: 500; }
`;
  switch (theme.header) {
    case 'bar':
      return `${base}
.hc-header { background: var(--hw-surface); backdrop-filter: none; border-bottom: max(1px, var(--hc-border)) solid var(--hw-hairline); }
`;
    case 'clear':
      return `${base}
.hc-header { background: color-mix(in srgb, var(--hw-ground) 82%, transparent); backdrop-filter: blur(12px) saturate(1.2); border-bottom-color: transparent; }
`;
    case 'masthead':
      return `${base}
.hc-header { position: relative; background: transparent; backdrop-filter: none; border-bottom: 0; }
.hc-header__inner { flex-direction: column; gap: 10px; padding: 26px 20px 0; }
.hc-header__inner::after {
  content: '';
  align-self: stretch;
  height: 7px;
  border-top: 3px solid var(--hw-ink);
  border-bottom: 1px solid var(--hw-ink);
}
.hc-brand { font-size: clamp(26px, 4vw, 40px); letter-spacing: -.02em; }
.hc-brand img { height: 34px; }
.hc-nav { margin-inline-start: 0; order: 2; }
.hc-theme { position: absolute; top: 20px; inset-inline-end: 20px; }
.hc-header-search { order: 3; flex: none; width: min(420px, 100%); max-width: none; margin: 0; }
@media (max-width: 640px) {
  .hc-header__inner { padding: 18px 16px 0; align-items: center; }
  .hc-theme { top: 14px; inset-inline-end: 16px; }
  .hc-nav { order: 2; justify-content: center; }
}
`;
    case 'ink':
      return `${base}
.hc-header { background: var(--hc-ink-block); backdrop-filter: none; border-bottom: 0; color: #F4F3EF; }
.hc-header .hc-brand, .hc-header .hc-nav a, .hc-header .hc-theme { color: #F4F3EF; }
.hc-header .hc-nav a { opacity: .82; }
.hc-header .hc-nav a:hover, .hc-header .hc-theme:hover { background: rgba(255,255,255,.1); opacity: 1; color: #FFFFFF; }
.hc-header .hc-nav a[aria-current='page'] { background: rgba(255,255,255,.14); color: #FFFFFF; opacity: 1; }
.hc-header .hc-header__label { background: var(--hc-block); color: #FFFFFF; }
.hc-header .hc-version { color: #E8E6DF; border-color: rgba(255,255,255,.2); }
.hc-header .hc-version small { color: #BDBAB1; }
.hc-header .hc-header-search { background: rgba(255,255,255,.08); border-color: rgba(255,255,255,.16); }
.hc-header .hc-header-search input { color: #FFFFFF; }
.hc-header .hc-header-search input::placeholder, .hc-header .hc-header-search svg { color: #BDBAB1; }
.hc-header :focus-visible { outline-color: #FFFFFF; }
`;
    case 'float':
      return `${base}
.hc-header { top: 10px; background: transparent; backdrop-filter: none; border-bottom: 0; padding: 10px 16px 0; }
.hc-header__inner {
  max-width: 1040px;
  padding: 10px 14px 10px 20px;
  border-radius: min(calc(var(--hc-radius) + 6px), 999px);
  background: color-mix(in srgb, var(--hw-surface) 88%, transparent);
  backdrop-filter: blur(14px) saturate(1.3);
  border: 1px solid var(--hw-hairline);
  box-shadow: var(--hw-shadow-card);
}
@media (max-width: 640px) {
  .hc-header { top: 6px; padding: 6px 10px 0; }
  .hc-header__inner { padding: 10px 12px; border-radius: min(var(--hc-radius), 22px); }
}
`;
  }
}

/* --------------------------------------------------------------- hero */

function hero(theme: HelpCenterThemeSpec): string {
  // Whatever the base drew (a glow, a brand block, the hub's striped band), a theme starts clean.
  const reset = `
.hc-hero, .hc-hero--glow, .hc-hero--brand, .hc-hero--flat { background: none; color: inherit; border-radius: 0; margin-top: 0; }
.hc-hero h1, .hc-hero--brand h1 { color: var(--hw-ink); }
.hc-hero--brand p { color: var(--hw-ink2); }
.hc-hub-hero { background: none; color: var(--hw-ink); }
.hc-hub-hero__inner { padding: 64px 20px 40px; }
.hc-hub-hero h1 { color: var(--hw-ink); }
.hc-hub-hero p { color: var(--hw-ink2); }
.hc-hub-hero .hc-search { box-shadow: var(--hw-shadow-card); border-color: var(--hw-hairline); }
.hc-hub-hero .hc-ask { border-color: var(--hw-hairline); background: var(--hw-surface); color: var(--hw-ink); }
.hc-hub-hero .hc-avatar--mark path { fill: var(--hw-accent); }
.hc-hub-hero .hc-avatar--mark path:nth-child(2) { fill: var(--hw-surface); }
.hc-hub-hero :focus-visible { outline-color: var(--hw-accent); }
.hc-hub-grid { margin-top: 0; }
.hc-band { background: transparent; color: var(--hw-ink); border-bottom: 1px solid var(--hw-hairline); }
.hc-band h1 { color: var(--hw-ink); }
.hc-band p { color: var(--hw-ink2); }
.hc-band .hc-breadcrumb, .hc-band .hc-breadcrumb a { color: var(--hw-muted); }
.hc-band .hc-breadcrumb a:hover { color: var(--hw-ink); }
.hc-band :focus-visible { outline-color: var(--hw-accent); }
.hc-search { border-radius: min(var(--hc-radius), 16px); background: var(--hw-surface); border: max(1px, var(--hc-border)) solid var(--hw-hairline); box-shadow: var(--hw-shadow-card); }
.hc-search:focus-within { border-color: var(--hw-accent-line); box-shadow: var(--hw-shadow-card), 0 0 0 3px color-mix(in srgb, var(--hc-brand) 16%, transparent); }
.hc-search input { color: var(--hw-ink); font-family: inherit; }
`;
  /** A block of the brand colour, white type on it, for heroes that are one. */
  const block = (selector: string) => `
${selector} { background: var(--hc-block); color: #FFFFFF; }
${selector} h1 { color: #FFFFFF; }
${selector} p { color: rgba(255,255,255,.88); }
${selector} .hc-ask { border-color: rgba(255,255,255,.4); background: rgba(255,255,255,.12); color: #FFFFFF; }
${selector} .hc-avatar--mark path { fill: #FFFFFF; }
${selector} .hc-avatar--mark path:nth-child(2) { fill: var(--hc-block); }
${selector} :focus-visible { outline-color: #FFFFFF; }
`;
  switch (theme.hero) {
    case 'centered':
      return `${reset}
.hc-hero { padding: 72px 0 44px; }
`;
    case 'left':
      return `${reset}
${HEROES} { text-align: start; }
.hc-hero { padding: 72px 0 40px; }
${HERO_TITLES} { max-width: 16ch; }
${HERO_LEDES} { margin-inline: 0; max-width: 46ch; }
.hc-hero .hc-search, .hc-hub-hero .hc-search { margin: 0; }
.hc-hub-hero__inner { max-width: 1080px; }
`;
    case 'masthead':
      return `${reset}
.hc-hero { padding: 40px 0 34px; border-bottom: 1px solid var(--hw-ink); margin-bottom: 8px; }
.hc-hero h1, .hc-cl-head h1 { font-size: clamp(38px, 7vw, 76px); line-height: .98; }
.hc-hero > p, .hc-cl-head > p { font-style: italic; font-family: var(--hc-headline-font); font-size: 19px; }
.hc-cl-head { padding: 40px 0 26px; border-bottom: 1px solid var(--hw-ink); text-align: center; }
.hc-cl-head p { margin-inline: auto; }
.hc-cl-head .hc-search { margin: 0 auto; }
`;
    case 'block':
      return `${reset}
${block('.hc-hero, .hc-hub-hero')}
.hc-hero { margin-top: 28px; padding: 56px 32px 48px; border: var(--hc-border) solid var(--hw-ink); border-radius: var(--hc-radius); box-shadow: var(--hw-shadow-card); }
.hc-hub-hero { border-bottom: var(--hc-border) solid var(--hw-ink); }
.hc-hub-hero__inner { padding: 64px 20px 64px; text-align: start; }
.hc-hub-hero h1 { max-width: 15ch; }
.hc-hub-hero p { margin-inline: 0; }
.hc-hub-hero .hc-search, .hc-hero .hc-search { margin: 0; border: var(--hc-border) solid var(--hw-ink); box-shadow: 4px 4px 0 var(--hw-ink); }
.hc-hub-grid { margin-top: 36px; }
${block('.hc-band')}
.hc-band { border-bottom: var(--hc-border) solid var(--hw-ink); }
.hc-band .hc-breadcrumb, .hc-band .hc-breadcrumb a { color: rgba(255,255,255,.82); }
.hc-band .hc-breadcrumb a:hover { color: #FFFFFF; }
@media (max-width: 640px) { .hc-hero { padding: 40px 20px 34px; } .hc-hub-hero__inner { padding: 44px 16px 48px; } }
`;
    case 'poster':
      return `${reset}
${block('.hc-hero, .hc-hub-hero')}
.hc-hub-hero, .hc-hero {
  background-image: radial-gradient(rgba(255,255,255,.16) 1.2px, transparent 1.6px);
  background-size: 14px 14px;
  background-color: var(--hc-block);
}
.hc-hero { margin-top: 24px; padding: 64px 36px 56px; border-radius: var(--hc-radius); text-align: start; }
.hc-hub-hero__inner { max-width: 1080px; padding: 80px 20px 72px; text-align: start; }
.hc-hub-hero h1, .hc-hero h1 { max-width: 12ch; font-size: clamp(44px, 9vw, 104px); line-height: .92; letter-spacing: -.045em; }
.hc-hub-hero p, .hc-hero > p { margin-inline: 0; max-width: 40ch; font-size: 18px; }
.hc-hub-hero .hc-search, .hc-hero .hc-search { margin: 0; border-color: transparent; }
.hc-hub-grid { margin-top: 36px; }
${block('.hc-band')}
.hc-band .hc-breadcrumb, .hc-band .hc-breadcrumb a { color: rgba(255,255,255,.82); }
@media (max-width: 640px) { .hc-hero { padding: 40px 20px; } .hc-hub-hero__inner { padding: 52px 16px 48px; } }
`;
    case 'prompt':
      return `${reset}
${HEROES} { text-align: start; }
${HERO_TITLES}::before { content: '> '; color: var(--hw-accent); }
${HERO_LEDES} { margin-inline: 0; }
.hc-search { position: relative; margin: 0; max-width: 560px; border-radius: var(--hc-radius); box-shadow: none; font-family: var(--hc-mono); }
.hc-search svg { display: none; }
.hc-search::before { content: '$'; color: var(--hw-accent); font-weight: 700; font-family: var(--hc-mono); }
.hc-search input { font-family: var(--hc-mono); }
.hc-header-search::before { content: '/'; }
.hc-l-api .hc-docs-intro, .hc-docs-intro { background: var(--hw-surface); color: var(--hw-ink); border: 1px solid var(--hw-hairline); border-radius: var(--hc-radius); }
.hc-l-api .hc-docs-intro h1 { color: var(--hw-ink); }
.hc-l-api .hc-docs-intro p { color: var(--hw-ink2); opacity: 1; }
.hc-l-api .hc-docs-intro .hc-ask { border-color: var(--hw-hairline); background: var(--hw-inner); color: var(--hw-ink); }
`;
    case 'tint':
      return `${reset}
.hc-hero, .hc-hub-hero, .hc-docs-intro, .hc-guide__head, .hc-trouble__head, .hc-cl-head {
  background: linear-gradient(180deg, var(--hw-accent-soft), color-mix(in srgb, var(--hw-accent-soft) 0%, transparent));
}
.hc-hero { margin-top: 20px; padding: 60px 28px 44px; border-radius: var(--hc-radius); }
.hc-docs-intro, .hc-guide__head, .hc-trouble__head, .hc-cl-head { margin-top: 20px; padding-inline: 26px; border-radius: var(--hc-radius); }
.hc-l-api .hc-docs-intro { background: linear-gradient(180deg, var(--hw-accent-soft), transparent); color: var(--hw-ink); }
.hc-l-api .hc-docs-intro h1 { color: var(--hw-ink); }
.hc-l-api .hc-docs-intro p { color: var(--hw-ink2); opacity: 1; }
@media (max-width: 640px) { .hc-hero, .hc-docs-intro, .hc-guide__head, .hc-trouble__head, .hc-cl-head { padding-inline: 16px; } }
`;
    case 'split':
      return `${reset}
@media (min-width: 900px) {
  .hc-hero, .hc-hub-hero__inner {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    grid-template-rows: auto auto 1fr;
    column-gap: 56px;
    align-items: center;
    text-align: start;
  }
  .hc-hero > *, .hc-hub-hero__inner > * { grid-column: 1; }
  .hc-hero > .hc-search, .hc-hub-hero__inner > .hc-search {
    grid-column: 2;
    grid-row: 1 / span 2;
    margin: 0;
    max-width: none;
    padding: 18px 20px;
  }
  .hc-hero > .hc-ask, .hc-hub-hero__inner > .hc-ask { grid-column: 2; grid-row: 3; justify-self: start; align-self: start; }
  .hc-hero > p, .hc-hub-hero__inner > p { margin-inline: 0; }
  .hc-hub-hero__inner { max-width: 1080px; padding: 72px 20px 48px; }
}
.hc-l-api .hc-docs-intro { background: var(--hc-code-bg); }
`;
  }
}

/* -------------------------------------------------------------- cards */

function cards(theme: HelpCenterThemeSpec): string {
  const base = `
${CARDS} { border-radius: var(--hc-radius); }
.hc-card__icon, .hc-hub-card__icon { border-radius: min(var(--hc-radius), 12px); }
.hc-docs__tree, .hc-docs__fold { border-radius: var(--hc-radius); background: var(--hw-inner); }
.hc-sidenav a, .hc-sidenav__title { border-radius: min(var(--hc-radius), 8px); }
.hc-list a { border-radius: 0; }
`;
  switch (theme.cards) {
    case 'surface':
      return `${base}
${CARDS} { background: var(--hw-surface); border: var(--hc-border) solid var(--hw-card-edge); box-shadow: none; }
${CARD_HOVERS} { border-color: var(--hw-accent-line); box-shadow: var(--hw-shadow-card); }
`;
    case 'soft':
      return `${base}
${CARDS} { background: var(--hw-surface); border: 0; box-shadow: var(--hw-shadow-card); }
${CARD_HOVERS} { box-shadow: var(--hw-shadow-card), 0 0 0 1px var(--hw-accent-line); }
`;
    case 'outline':
      return `${base}
${CARDS} { background: transparent; border: max(1px, var(--hc-border)) solid var(--hw-hairline); box-shadow: none; }
.hc-problem[open], .hc-cl-latest, .hc-rate, .hc-related { background: var(--hw-surface); }
${CARD_HOVERS} { background: var(--hw-surface); border-color: var(--hw-accent-line); box-shadow: none; }
`;
    case 'rule':
    case 'index':
      return `${base}
${CARDS} { background: transparent; border: 0; border-top: 1px solid var(--hw-ink); border-radius: 0; box-shadow: none; padding-inline: 0; }
.hc-problem, .hc-cl-latest, .hc-rate, .hc-related, .hc-pager a, .hc-chapter { padding-inline: 2px; }
${CARD_HOVERS} { transform: none; box-shadow: none; border-color: var(--hw-ink); background: transparent; }
.hc-card:hover h2, .hc-hub-card:hover .hc-hub-card__title, .hc-tiles a:hover strong, .hc-cl-card:hover strong { color: var(--hc-link); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; }
.hc-card__icon, .hc-hub-card__icon { display: none; }
.hc-grid, .hc-hub-grid, .hc-tiles, .hc-cl-grid { gap: 8px 32px; }
.hc-problem[open] { background: transparent; border-color: var(--hw-ink); }
${
  theme.cards === 'index'
    ? `
.hc-grid, .hc-hub-grid { counter-reset: hc-index; }
.hc-card, .hc-hub-card { counter-increment: hc-index; display: grid; grid-template-columns: 3.2ch minmax(0, 1fr); column-gap: 14px; align-content: start; padding-top: 18px; }
.hc-card > *, .hc-hub-card > * { grid-column: 2; }
.hc-card::before, .hc-hub-card::before {
  content: counter(hc-index, decimal-leading-zero);
  grid-column: 1;
  grid-row: 1 / span 4;
  font-family: var(--hc-headline-font);
  font-style: italic;
  font-size: 30px;
  line-height: 1;
  color: var(--hc-link);
  font-variant-numeric: lining-nums tabular-nums;
}`
    : ''
}
`;
    case 'hard':
      return `${base}
${CARDS} { background: var(--hw-surface); border: var(--hc-border) solid var(--hw-ink); border-radius: var(--hc-radius); box-shadow: 4px 4px 0 var(--hw-ink); }
${CARD_HOVERS} { transform: translate(-2px, -2px); box-shadow: 6px 6px 0 var(--hw-ink); border-color: var(--hw-ink); }
.hc-card:active, .hc-hub-card:active, .hc-tiles a:active, .hc-cl-card:active, .hc-topics a:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--hw-ink); }
.hc-card__icon, .hc-hub-card__icon { border: 2px solid var(--hw-ink); border-radius: 0; }
.hc-docs__tree, .hc-docs__fold { border: var(--hc-border) solid var(--hw-ink); }
`;
    case 'tile':
      return `${base}
${CARDS} { background: var(--hw-surface); border: 0; box-shadow: var(--hw-shadow-card); }
.hc-hub-card, .hc-card { padding: 26px; background: var(--hc-tile, var(--hw-surface)); box-shadow: none; }
.hc-hub-card__icon, .hc-card__icon { width: 52px; height: 52px; border-radius: 18px; background: var(--hw-surface); color: var(--hc-tile-ink, var(--hw-deep-violet)); }
${CARD_HOVERS} { box-shadow: var(--hw-shadow-card); }
.hc-hub-card:active, .hc-card:active, .hc-tiles a:active { transform: scale(.98); }
`;
    case 'art':
      return `${base}
${CARDS} { background: var(--hw-surface); border: 0; box-shadow: none; }
.hc-hub-grid, .hc-grid { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 28px 22px; }
.hc-hub-card, .hc-card { padding: 0 0 20px; background: transparent; overflow: hidden; }
.hc-hub-card > *:not(.hc-hub-card__icon), .hc-card > *:not(.hc-card__icon) { padding-inline: 2px; }
.hc-hub-card__icon, .hc-card__icon {
  display: block;
  width: auto;
  height: auto;
  aspect-ratio: 4 / 3;
  margin: 0 0 16px;
  border-radius: var(--hc-radius);
  color: transparent;
  overflow: hidden;
  background-color: var(--hc-art-a, var(--hw-accent-soft));
  transition: transform var(--hc-hover) var(--hc-ease), filter var(--hc-hover) var(--hc-ease);
}
.hc-hub-card__icon svg, .hc-card__icon svg { display: none; }
.hc-hub-card__title, .hc-card h2 { font-size: 22px; }
${CARD_HOVERS} { box-shadow: none; transform: none; }
.hc-hub-card:hover .hc-hub-card__icon, .hc-card:hover .hc-card__icon { transform: scale(1.015); filter: saturate(1.1); }
${ART}
`;
    case 'table':
      return `${base}
.hc-grid { display: block; border: 1px solid var(--hw-hairline); border-radius: var(--hc-radius); background: var(--hw-surface); overflow: hidden; }
.hc-grid > .hc-card, .hc-grid > .hc-ucard > .hc-card {
  display: grid;
  grid-template-columns: 34px minmax(0, 1.1fr) minmax(0, 1.6fr) auto;
  align-items: center;
  gap: 4px 18px;
  padding: 15px 20px;
  border: 0;
  border-radius: 0;
  background: transparent;
}
.hc-grid > * + * { border-top: 1px solid var(--hw-hairline); }
.hc-grid .hc-card__icon { width: 30px; height: 30px; margin: 0; border-radius: min(var(--hc-radius), 8px); background: var(--hw-inner); color: var(--hw-ink2); }
.hc-grid .hc-card h2 { margin: 0; font-size: 15.5px; }
.hc-grid .hc-card p { font-size: 14px; color: var(--hw-muted); }
.hc-grid .hc-card__count { margin: 0; font-family: var(--hc-mono); font-size: 13px; text-align: end; }
.hc-grid .hc-card:hover { transform: none; background: var(--hw-inner); box-shadow: none; }
${CARDS.split(', ')
  .filter((s) => s !== '.hc-card')
  .join(
    ', ',
  )} { background: var(--hw-surface); border: 1px solid var(--hw-hairline); box-shadow: none; }
@media (max-width: 640px) {
  .hc-grid > .hc-card { grid-template-columns: 30px minmax(0, 1fr) auto; }
  .hc-grid .hc-card p { grid-column: 2 / -1; grid-row: 2; }
}
`;
    case 'note':
      return `${base}
${CARDS} { position: relative; background: var(--hw-surface); border: 1px solid var(--hw-hairline); box-shadow: var(--hw-shadow-card); }
.hc-chapter { margin-top: 18px; }
.hc-chapter::before {
  content: '';
  position: absolute;
  top: -14px;
  inset-inline-end: 28px;
  width: 64px;
  height: 14px;
  border-radius: 6px 6px 0 0;
  background: var(--hc-tab, var(--hw-accent-soft));
  border: 1px solid var(--hw-hairline);
  border-bottom: 0;
}
${CARD_HOVERS} { border-color: var(--hw-accent-line); }
`;
  }
}

/*
 * The gallery's pictures: each collection's tile is a composition drawn from
 * the brand colour, different for each place in the grid, so a page of them
 * reads as a set of images rather than six of the same box.
 */
const ART = [
  // Bands.
  `linear-gradient(160deg, transparent 0 46%, color-mix(in srgb, var(--hc-brand) 55%, var(--hw-surface)) 46% 64%, transparent 64%), linear-gradient(160deg, color-mix(in srgb, var(--hc-brand) 18%, var(--hw-surface)) 0 100%)`,
  // Stacked squares.
  `linear-gradient(var(--hc-block), var(--hc-block)) 70% 62% / 34% 46% no-repeat, linear-gradient(color-mix(in srgb, var(--hc-brand) 38%, var(--hw-surface)), color-mix(in srgb, var(--hc-brand) 38%, var(--hw-surface))) 38% 34% / 40% 52% no-repeat, color-mix(in srgb, var(--hc-brand) 12%, var(--hw-surface))`,
  // Pinstripes.
  `repeating-linear-gradient(90deg, color-mix(in srgb, var(--hc-brand) 46%, var(--hw-surface)) 0 2px, transparent 2px 14px), color-mix(in srgb, var(--hc-brand) 14%, var(--hw-surface))`,
  // A horizon.
  `linear-gradient(to bottom, color-mix(in srgb, var(--hc-brand) 22%, var(--hw-surface)) 0 58%, var(--hc-block) 58% 100%)`,
  // Checks.
  `repeating-conic-gradient(color-mix(in srgb, var(--hc-brand) 30%, var(--hw-surface)) 0 25%, color-mix(in srgb, var(--hc-brand) 12%, var(--hw-surface)) 0 50%) 0 0 / 44px 44px`,
  // A diagonal split.
  `linear-gradient(125deg, var(--hc-block) 0 38%, color-mix(in srgb, var(--hc-brand) 30%, var(--hw-surface)) 38% 100%)`,
]
  .map(
    (background, index) =>
      `:is(.hc-hub-card, .hc-card):nth-child(6n + ${index + 1}) :is(.hc-hub-card__icon, .hc-card__icon) { background: ${background}; }`,
  )
  .join('\n');

/* -------------------------------------------------------------- tints */

function tints(theme: HelpCenterThemeSpec): string {
  if (theme.tints === 'pastel') return '';
  const steps =
    theme.tints === 'brand'
      ? [
          ['lavender', 12, 0],
          ['peach', 20, 0],
          ['butter', 8, 0],
          ['mint', 16, 0],
        ]
      : [
          ['lavender', 0, 0],
          ['peach', 0, 0],
          ['butter', 0, 0],
          ['mint', 0, 0],
        ];
  const set = (dark: boolean) =>
    steps
      .map(([name, mix]) =>
        mix
          ? `  --hw-under-${name}: color-mix(in srgb, var(--hc-brand) ${dark ? Number(mix) + 8 : mix}%, var(--hw-surface));\n  --hw-under-${name}-ink: var(--hw-deep-violet);`
          : `  --hw-under-${name}: var(--hw-inner);\n  --hw-under-${name}-ink: var(--hw-ink2);`,
      )
      .join('\n');
  return `
:root {
${set(false)}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-hw-theme='light']) {
${set(true)}
  }
}
:root[data-hw-theme='dark'] {
${set(true)}
}
`;
}

/* ------------------------------------------------------------ reading */

function reading(theme: HelpCenterThemeSpec): string {
  return `
.hc-body img { border-radius: min(var(--hc-radius), 14px); border-color: var(--hw-hairline); }
.hc-body blockquote { border: 0; padding: 4px 0; font-family: var(--hc-headline-font); font-style: italic; font-size: 1.12em; color: var(--hw-ink); }
.hc-body table { border: 1px solid var(--hw-hairline); border-radius: min(var(--hc-radius), 10px); border-collapse: separate; border-spacing: 0; overflow: hidden; }
.hc-body th { background: var(--hw-inner); }
.hc-body tr:last-child td { border-bottom: 0; }
.hc-body a { color: var(--hc-link); text-decoration-thickness: 1px; text-underline-offset: 3px; }
.hc-body a:hover { text-decoration-thickness: 2px; }
.hc-breadcrumb a:hover { color: var(--hw-ink); }
.hc-list li + li { border-top-color: var(--hw-hairline); }
.hc-list__title { font-weight: ${theme.type.weight > 600 ? 650 : 560}; }
.hc-rate button, .hc-more, .hc-ask { border-radius: min(var(--hc-radius), 999px); }
.hc-rate button:hover, .hc-rate button[aria-pressed='true'] { border-color: var(--hw-accent); background: var(--hw-accent-soft); color: var(--hw-deep-violet); }
.hc-tag { border-radius: min(var(--hc-radius), 999px); background: var(--hw-accent-soft); color: var(--hw-deep-violet); }
.hc-chip { border-radius: min(var(--hc-radius), 999px); }
.hc-track span { border-radius: min(var(--hc-radius), 999px); }
.hc-guide-pager__next { border-radius: min(var(--hc-radius), 14px); background: var(--hc-block); }
.hc-guide-pager__next:hover { background: color-mix(in srgb, var(--hc-block) 86%, #000); }
.hc-stuck { border-radius: var(--hc-radius); background: var(--hc-ink-block); }
.hc-stuck strong { font-family: var(--hc-headline-font); }
.hc-stuck__mail { border-radius: min(var(--hc-radius), 999px); }
.hc-docs__tree { background: ${theme.cards === 'rule' || theme.cards === 'index' ? 'transparent' : 'var(--hw-inner)'}; }
`;
}

/* --------------------------------------------------------------- code */

function code(theme: HelpCenterThemeSpec): string {
  const inline = `.hc-body :not(pre) > code { border-radius: min(var(--hc-radius), 6px); background: var(--hw-control); color: var(--hw-ink); }`;
  const dark = `
.hc-body pre { background: var(--hc-code-bg); color: var(--hc-code-ink); border: 0; border-radius: min(var(--hc-radius), 14px); }
.hc-body pre code { color: inherit; }
.hc-sample, .hc-api-code, .hc-l-api .hc-api-code { background: var(--hc-code-bg); }
.hc-sample { border-radius: min(var(--hc-radius), 14px); }
`;
  switch (theme.code) {
    case 'dark':
      return `${inline}${dark}`;
    case 'paper':
      return `${inline}
.hc-body pre { background: var(--hw-inner); color: var(--hw-ink); border: 1px solid var(--hw-hairline); border-radius: min(var(--hc-radius), 12px); }
.hc-body pre code { color: inherit; }
`;
    case 'outline':
      return `${inline}
.hc-body pre { background: transparent; color: var(--hw-ink); border: max(1px, calc(var(--hc-border) - 1px)) solid var(--hw-ink); border-radius: var(--hc-radius); }
.hc-body pre code { color: inherit; }
${theme.layout === 'api' ? dark : ''}
`;
    case 'terminal':
      return `${inline}${dark}
.hc-body pre, .hc-sample { position: relative; background: #0A0B09; color: #DEDDD4; border: 1px solid #262722; border-radius: var(--hc-radius); }
.hc-body pre { padding-top: 34px; }
.hc-body pre::before {
  content: 'shell';
  position: absolute;
  top: 9px;
  inset-inline-start: 18px;
  color: #8E8D84;
  font-family: var(--hc-mono);
  font-size: 11.5px;
}
.hc-api-code, .hc-l-api .hc-api-code { background: #0A0B09; }
.hc-sample figcaption { background: #121310; color: #A7A69D; }
.hc-sample code, .hc-body pre code { color: #DEDDD4; }
`;
  }
}

/* ----------------------------------------------------------- callouts */

function callouts(theme: HelpCenterThemeSpec): string {
  const tones = ['info', 'good', 'accent', 'warn', 'bad'] as const;
  const kinds: Record<(typeof tones)[number], string> = {
    info: '.hc-callout',
    good: '.hc-callout--tip',
    accent: '.hc-callout--important',
    warn: '.hc-callout--warning',
    bad: '.hc-callout--caution',
  };
  const ink = (tone: (typeof tones)[number]) =>
    tone === 'accent' ? 'var(--hw-deep-violet)' : `var(--hw-${tone})`;
  const each = (rule: (tone: (typeof tones)[number]) => string) =>
    tones.map((tone) => `.hc-body ${kinds[tone]} { ${rule(tone)} }`).join('\n');
  switch (theme.callout) {
    case 'tint':
      return `.hc-body .hc-callout { border-radius: min(var(--hc-radius), 14px); padding: 14px 18px; }`;
    case 'outline':
      return `
.hc-body .hc-callout { background: transparent; border-radius: min(var(--hc-radius), 10px); padding: 13px 16px; }
${each((tone) => `border: 1px solid color-mix(in srgb, ${ink(tone)} 45%, transparent);`)}
`;
    case 'stamp':
      return `
.hc-body .hc-callout { background: var(--hw-surface); border: 2px solid var(--hw-ink); border-radius: var(--hc-radius); box-shadow: 3px 3px 0 var(--hw-ink); padding: 14px 16px; }
.hc-body .hc-callout__title { display: inline-flex; margin-bottom: 8px; padding: 2px 8px; border-radius: min(var(--hc-radius), 4px); }
${tones.map((tone) => `.hc-body ${kinds[tone]} .hc-callout__title { background: var(--hw-${tone === 'accent' ? 'accent-soft' : `${tone}-bg`}); }`).join('\n')}
`;
    case 'note':
      return `
.hc-body .hc-callout { position: relative; border-radius: 2px; padding: 16px 18px 14px; box-shadow: 0 1px 1px rgba(0,0,0,.05), 0 8px 18px -12px rgba(0,0,0,.3); }
.hc-body .hc-callout::before {
  content: '';
  position: absolute;
  top: -7px;
  inset-inline-start: 50%;
  width: 72px;
  height: 14px;
  margin-inline-start: -36px;
  background: color-mix(in srgb, var(--hw-surface) 70%, transparent);
  border: 1px solid var(--hw-hairline);
}
.hc-body .hc-callout__title { font-family: var(--hc-headline-font); font-style: italic; font-weight: 600; }
`;
    case 'mono':
      return `
.hc-body .hc-callout { background: transparent; border: 1px dashed var(--hw-hairline); border-radius: var(--hc-radius); font-family: var(--hc-mono); font-size: .92em; padding: 12px 16px; }
${each((tone) => `border-color: color-mix(in srgb, ${ink(tone)} 55%, transparent);`)}
.hc-body .hc-callout__title::before { content: '// '; }
.hc-body .hc-callout__title svg { display: none; }
`;
  }
}

/* ------------------------------------------------------------- footer */

function footer(theme: HelpCenterThemeSpec): string {
  switch (theme.footer) {
    case 'plain':
      return `.hc-footer { border-top-color: var(--hw-hairline); }`;
    case 'rule':
      return `.hc-footer { border-top: 1px solid var(--hw-ink); justify-content: space-between; max-width: 1080px; margin: 0 auto; padding-inline: 20px; text-align: start; color: var(--hw-ink2); }`;
    case 'ink':
      return `
.hc-footer { margin-top: 24px; padding: 34px 20px 44px; border-top: 0; background: var(--hc-ink-block); color: #D9D7D0; }
.hc-footer a:hover { color: #FFFFFF; }
.hc-footer :focus-visible { outline-color: #FFFFFF; }
`;
    case 'colophon':
      return `
.hc-footer { flex-direction: column; align-items: center; gap: 8px; margin: 24px auto 0; max-width: 1080px; border-top: 3px double var(--hw-ink); font-family: var(--hc-headline-font); font-style: italic; color: var(--hw-ink2); }
.hc-footer .hc-credit { font-style: normal; font-family: var(--hc-font); font-size: 12.5px; color: var(--hw-muted); }
`;
  }
}

/* ------------------------------------------------------------- motion */

function motion(theme: HelpCenterThemeSpec): string {
  const m = MOTION[theme.motion];
  const lift = theme.motion === 'lift' ? 'translateY(-4px)' : 'none';
  return `
:root { --hc-hover: ${m.hover}ms; }
${CARDS}, .hc-search, .hc-nav a, .hc-theme, .hc-ask, .hc-rate button, .hc-list a, .hc-sidenav a {
  transition-property: transform, box-shadow, border-color, background-color, color, padding;
  transition-duration: ${m.hover}ms;
  transition-timing-function: ${EASE};
}
${theme.cards === 'hard' ? '' : `${CARD_HOVERS} { transform: ${lift}; }`}
.hc-rise { animation: hc-theme-in ${m.page}ms ${EASE} both; }
@keyframes hc-theme-in {
  from { opacity: 0; transform: translateY(${theme.motion === 'calm' ? 6 : theme.motion === 'lift' ? 12 : 4}px); }
  to { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition-duration: 1ms !important; animation-duration: 1ms !important; animation-iteration-count: 1 !important; }
  ${CARD_HOVERS}, .hc-card:active, .hc-hub-card:active, .hc-tiles a:active { transform: none !important; }
  .hc-rise { animation: none; }
}
`;
}

/* --------------------------------------------------------- signatures */

/**
 * The details that make each theme itself, beyond the axes it shares with
 * the others. Only the chosen theme's run.
 */
const SIGNATURES: Record<string, (theme: HelpCenterThemeSpec) => string> = {
  magazine: () => `
.hc-hero h1 { font-weight: 420; font-size: clamp(44px, 7.4vw, 88px); line-height: .96; letter-spacing: -.035em; max-width: 13ch; }
.hc-hero > p { font-family: var(--hc-headline-font); font-style: italic; font-size: 21px; }
.hc-section > h2 { font-style: italic; font-weight: 400; font-size: 24px; }
.hc-grid { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); }
.hc-card h2 { font-size: 22px; font-weight: 520; }
.hc-body > p:first-of-type::first-letter {
  float: inline-start;
  margin: .06em .1em 0 0;
  font-family: var(--hc-headline-font);
  font-size: 4.3em;
  line-height: .82;
  font-weight: 500;
  color: var(--hw-ink);
}
.hc-article h1 { font-size: clamp(36px, 5.4vw, 60px); font-weight: 440; line-height: 1.02; }
.hc-article__meta { font-style: italic; }
`,
  newspaper: () => `
.hc-hero { text-align: center; }
.hc-hero h1 { text-transform: none; }
.hc-section { border-top: 3px solid var(--hw-ink); margin-top: 10px; padding-top: 16px; }
.hc-section > h2 { font-family: var(--hc-headline-font); font-stretch: 68%; font-weight: 800; font-size: 26px; letter-spacing: -.01em; }
.hc-grid { grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 0 28px; }
.hc-card { padding: 16px 0 20px; }
.hc-card h2 { font-size: 23px; line-height: 1.05; }
.hc-card p { font-family: var(--hc-font); font-size: 15.5px; }
.hc-article h1 { font-size: clamp(36px, 6vw, 64px); line-height: .98; }
.hc-body > p:first-of-type { font-size: 1.16em; color: var(--hw-ink); }
.hc-body > p:first-of-type::first-letter { float: inline-start; margin: .04em .08em 0 0; font-family: var(--hc-headline-font); font-stretch: 68%; font-weight: 800; font-size: 3.6em; line-height: .8; color: var(--hw-ink); }
`,
  'soft-paper': () => `
.hc-hero h1 { font-variation-settings: 'SOFT' 100, 'WONK' 1; font-size: clamp(36px, 5.6vw, 62px); }
${HEADINGS} { font-variation-settings: 'SOFT' 100; }
.hc-search { border-radius: 999px; padding-inline: 22px; }
.hc-card { padding: 26px; }
.hc-card__icon { border-radius: 14px; }
`,
  notebook: () => `
${HEADINGS} { font-variation-settings: 'SOFT' 60; }
.hc-guide__head h1 { font-size: clamp(36px, 6vw, 58px); }
.hc-chapter__num { width: auto; height: auto; padding: 0; background: none; color: var(--hc-link); font-family: var(--hc-headline-font); font-style: italic; font-size: 34px; font-weight: 500; }
.hc-chapter { grid-template-columns: 52px minmax(0, 1fr); }
.hc-chapter:nth-child(4n + 2)::before { background: var(--hw-under-peach); }
.hc-chapter:nth-child(4n + 3)::before { background: var(--hw-under-butter); }
.hc-chapter:nth-child(4n + 4)::before { background: var(--hw-under-mint); }
.hc-track span.on { background: var(--hc-link); }
`,
  gallery: () => `
.hc-hub-hero h1 { font-size: clamp(42px, 7vw, 92px); line-height: .98; letter-spacing: -.05em; font-weight: 250; max-width: 14ch; }
.hc-hub-popular h2, .hc-section > h2 { font-weight: 300; font-size: 30px; letter-spacing: -.03em; }
.hc-hub-card__title { font-weight: 500; letter-spacing: -.02em; }
.hc-hub-card__desc { color: var(--hw-muted); }
.hc-tiles a { padding: 22px; border-radius: var(--hc-radius); background: var(--hw-surface); }
`,
  poster: () => `
.hc-hub-card__title, .hc-card h2 { font-stretch: 112%; font-size: 19px; }
.hc-hub-popular h2, .hc-section > h2 { font-stretch: 118%; font-weight: 850; font-size: 30px; letter-spacing: -.03em; }
.hc-band h1 { font-stretch: 118%; font-size: clamp(34px, 6vw, 64px); line-height: .96; }
`,
  swiss: () => `
.hc-hero { display: grid; grid-template-columns: minmax(0, 1fr); padding-top: 80px; }
.hc-hero::before { content: ''; width: 64px; height: 64px; margin-bottom: 28px; background: var(--hc-block); }
.hc-hero h1 { font-size: clamp(44px, 7.6vw, 96px); line-height: .92; letter-spacing: -.055em; }
.hc-section > h2 { font-size: 15px; font-weight: 760; letter-spacing: -.01em; padding-bottom: 10px; border-bottom: 1px solid var(--hw-ink); }
.hc-grid { counter-reset: hc-swiss; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 0 20px; }
.hc-card { counter-increment: hc-swiss; border-top-width: 4px; padding-top: 14px; }
.hc-card::before { content: counter(hc-swiss, decimal-leading-zero); display: block; margin-bottom: 26px; font-weight: 760; font-size: 15px; font-variant-numeric: tabular-nums; }
.hc-card h2 { font-size: 21px; letter-spacing: -.03em; }
.hc-article h1 { font-size: clamp(36px, 5.6vw, 64px); line-height: .96; letter-spacing: -.05em; }
`,
  brutalist: () => `
.hc-hub-hero h1 { font-size: clamp(42px, 7.4vw, 88px); line-height: .94; text-transform: none; }
.hc-hub-card__title { font-size: 21px; }
.hc-hub-popular li { border-bottom: 3px solid var(--hw-ink); }
.hc-hub-popular a:hover { background: var(--hc-block); color: #FFFFFF; padding-inline: 10px; }
.hc-hub-popular a:hover svg { color: #FFFFFF; }
.hc-nav a[aria-current='page'] { background: var(--hc-block); color: #FFFFFF; border-radius: 0; }
.hc-header { border-bottom-color: var(--hw-ink) !important; }
.hc-search { border-color: var(--hw-ink); box-shadow: 4px 4px 0 var(--hw-ink); }
.hc-rate button, .hc-ask, .hc-more { border: 2px solid var(--hw-ink); box-shadow: 3px 3px 0 var(--hw-ink); border-radius: 0; }
.hc-rate button:active, .hc-ask:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--hw-ink); }
.hc-body pre { box-shadow: 4px 4px 0 var(--hw-ink); }
`,
  mono: () => `
${HERO_TITLES}::before, .hc-article h1::before, .hc-docs-title::before { content: '# '; color: var(--hw-muted); font-weight: 400; }
.hc-body h2::before { content: '## '; color: var(--hw-muted); font-weight: 400; }
.hc-body h3::before { content: '### '; color: var(--hw-muted); font-weight: 400; }
.hc-docs-section li a::before { content: '→ '; color: var(--hw-muted); }
.hc-sidenav a[aria-current='page'] { background: transparent; color: var(--hc-link); text-decoration: underline; text-underline-offset: 3px; }
.hc-sidenav a[aria-current='page']::before { content: '* '; }
.hc-docs__tree { padding-inline: 0; }
`,
  enterprise: () => `
.hc-docs__tree { background: var(--hw-surface); border: 1px solid var(--hw-hairline); }
.hc-docs-section { padding: 18px 20px 14px; border: 1px solid var(--hw-hairline); border-radius: var(--hc-radius); background: var(--hw-surface); }
.hc-docs-sections { gap: 16px; }
.hc-sidenav__title { font-size: 12.5px; color: var(--hw-ink2); }
.hc-sidenav a[aria-current='page'] { background: var(--hw-accent-soft); }
.hc-article__meta { padding-bottom: 14px; border-bottom: 1px solid var(--hw-hairline); }
`,
  ledger: () => `
.hc-hero h1 { font-size: clamp(34px, 5vw, 54px); letter-spacing: -.035em; }
.hc-hero .hc-search { max-width: 640px; }
.hc-list { border: 1px solid var(--hw-hairline); border-radius: var(--hc-radius); background: var(--hw-surface); }
.hc-list a { padding: 14px 18px; }
.hc-list a:hover { padding-inline-start: 18px; background: var(--hw-inner); }
.hc-list__meta { font-family: var(--hc-mono); font-size: 12.5px; }
.hc-body table td { font-variant-numeric: tabular-nums; }
`,
  terminal: () => `
.hc-body h2::before { content: '## '; color: var(--hw-muted); }
.hc-body h3::before { content: '### '; color: var(--hw-muted); }
.hc-sidenav a[aria-current='page'] { background: transparent; color: var(--hw-accent); }
.hc-sidenav a[aria-current='page']::before { content: '> '; }
.hc-body a, .hc-sidenav a:hover { text-decoration: underline dotted; text-underline-offset: 3px; }
.hc-docs-section h2::before { content: '~/'; color: var(--hw-muted); }
.hc-brand::after { content: '_'; color: var(--hw-accent); animation: hc-blink 1.1s steps(1) infinite; }
@keyframes hc-blink { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .hc-brand::after { animation: none; } }
`,
  'api-split': () => `
.hc-header__label { font-family: var(--hc-mono); }
.hc-docs-intro { padding: 32px 30px 26px; border-radius: var(--hc-radius); color: var(--hc-code-ink); }
.hc-l-api .hc-docs-intro h1 { color: #FFFFFF; }
.hc-l-api .hc-docs-intro p { color: #C9C7D2; opacity: 1; }
.hc-l-api .hc-docs-intro .hc-ask { border-color: rgba(255,255,255,.24); background: rgba(255,255,255,.07); color: #FFFFFF; }
.hc-sample figcaption { color: #BDB9CC; }
@media (min-width: 1080px) {
  .hc-api-row--head .hc-api-code { margin-top: 0; }
  .hc-api-prose { padding-inline-end: 40px; }
}
`,
  'docs-portal': () => `
.hc-docs-intro { text-align: center; padding: 56px 0 26px; }
.hc-docs-intro h1 { font-size: clamp(32px, 5vw, 50px); }
.hc-docs-intro p { margin-inline: auto; }
.hc-docs-intro .hc-search, .hc-docs-intro form { margin-inline: auto; }
.hc-docs-section { padding: 20px; border: 1px solid var(--hw-hairline); border-radius: var(--hc-radius); }
.hc-docs-section li { border-bottom: 0; }
.hc-docs__tree { background: transparent; border-inline-end: 0; }
`,
  blueprint: () => `
.hc-card, .hc-docs-section, .hc-pager a, .hc-related, .hc-rate {
  background:
    linear-gradient(var(--hw-ink), var(--hw-ink)) 0 0 / 10px 1px no-repeat,
    linear-gradient(var(--hw-ink), var(--hw-ink)) 0 0 / 1px 10px no-repeat,
    linear-gradient(var(--hw-ink), var(--hw-ink)) 100% 100% / 10px 1px no-repeat,
    linear-gradient(var(--hw-ink), var(--hw-ink)) 100% 100% / 1px 10px no-repeat,
    var(--hw-surface);
}
.hc-docs-section { padding: 18px 20px; border: 1px solid var(--hw-hairline); }
.hc-docs-intro h1::after { content: ' / ref'; color: var(--hw-muted); font-family: var(--hc-mono); font-size: .4em; font-weight: 500; letter-spacing: 0; }
.hc-sidenav__title { font-family: var(--hc-mono); font-size: 12px; font-weight: 600; color: var(--hw-muted); }
`,
  night: () => `
.hc-docs-intro h1 { font-size: clamp(32px, 4.6vw, 48px); }
.hc-docs__tree { background: color-mix(in srgb, var(--hw-surface) 80%, transparent); border: 1px solid var(--hw-hairline); }
.hc-docs-section { padding: 18px 20px; border-radius: var(--hc-radius); background: var(--hw-surface); border: 1px solid var(--hw-hairline); }
.hc-docs-section li { border-bottom-color: var(--hw-hairline); }
`,
  launch: () => `
.hc-cl-head h1 { font-size: clamp(40px, 6.6vw, 80px); line-height: .95; letter-spacing: -.05em; max-width: 14ch; }
.hc-cl-latest { padding: 30px 32px 12px; box-shadow: var(--hw-shadow-card); }
.hc-timeline__item { grid-template-columns: 170px minmax(0, 1fr); }
.hc-timeline time { font-family: var(--hc-mono); font-size: 13px; color: var(--hw-ink2); }
.hc-timeline h3 { font-size: 21px; letter-spacing: -.025em; }
.hc-entry h2 { font-size: 26px; letter-spacing: -.035em; }
@media (max-width: 640px) { .hc-timeline__item { grid-template-columns: 1fr; } .hc-cl-latest { padding: 20px 18px 6px; } }
`,
  bulletin: () => `
.hc-cl-head h1 { font-style: italic; font-weight: 400; }
.hc-cl-latest { border: 0; border-top: 3px double var(--hw-ink); border-radius: 0; padding: 18px 0 8px; background: transparent; }
.hc-timeline time { font-family: var(--hc-headline-font); font-style: italic; font-size: 15px; }
.hc-timeline h3 { font-size: 22px; font-weight: 520; }
.hc-entry { border-bottom-color: var(--hw-ink); }
.hc-entry h2 { font-size: 28px; font-weight: 500; }
`,
  playful: () => `
.hc-hub-hero__inner { padding-top: 72px; }
.hc-hub-hero h1 { font-size: clamp(38px, 6vw, 66px); line-height: 1.02; }
.hc-hub-card { --hc-tile: var(--hw-under-lavender); --hc-tile-ink: var(--hw-under-lavender-ink); }
.hc-hub-card[data-tint='peach'] { --hc-tile: var(--hw-under-peach); --hc-tile-ink: var(--hw-under-peach-ink); }
.hc-hub-card[data-tint='butter'] { --hc-tile: var(--hw-under-butter); --hc-tile-ink: var(--hw-under-butter-ink); }
.hc-hub-card[data-tint='mint'] { --hc-tile: var(--hw-under-mint); --hc-tile-ink: var(--hw-under-mint-ink); }
.hc-hub-card__title { font-size: 21px; }
.hc-hub-card__desc { color: var(--hw-ink2); }
.hc-search { border-radius: 999px; padding: 16px 22px; }
.hc-hub-popular a { border-radius: 16px; padding-inline: 12px; }
.hc-hub-popular a:hover { background: var(--hw-accent-soft); }
.hc-tiles a { border-radius: 22px; }
`,
  community: () => `
.hc-hub-hero h1 { font-size: clamp(36px, 5.6vw, 64px); line-height: 1; }
.hc-hub-hero .hc-ask { padding: 12px 20px 12px 14px; font-size: 15px; background: var(--hc-block); border-color: transparent; color: #FFFFFF; }
.hc-hub-hero .hc-ask:hover { background: color-mix(in srgb, var(--hc-block) 86%, #000); }
.hc-hub-hero .hc-ask .hc-avatar--mark path { fill: #FFFFFF; }
.hc-hub-hero .hc-ask .hc-avatar--mark path:nth-child(2) { fill: var(--hc-block); }
.hc-hub-popular ul { gap: 10px 18px; }
.hc-hub-popular li { border: 1px solid var(--hw-hairline); border-radius: var(--hc-radius); background: var(--hw-surface); }
.hc-hub-popular a { padding: 14px 16px; }
.hc-footer { flex-direction: row; }
`,
  concierge: () => `
.hc-trouble__head { padding: 72px 0 26px; }
.hc-trouble__head h1 { font-weight: 360; font-size: clamp(38px, 6vw, 66px); line-height: 1.02; letter-spacing: -.035em; }
.hc-trouble__head > p { font-family: var(--hc-headline-font); font-style: italic; font-size: 20px; }
.hc-trouble__title { font-weight: 420; font-size: 26px; }
.hc-problem summary { padding: 18px 22px; font-size: 16.5px; }
.hc-problem__body { padding: 0 22px 18px; }
.hc-stuck { background: var(--hc-block); }
`,
  academy: () => `
.hc-guide__head h1 { font-size: clamp(36px, 6vw, 60px); line-height: 1.02; }
.hc-chapter { grid-template-columns: 76px minmax(0, 1fr); padding: 26px; }
.hc-chapter__num { width: auto; height: auto; background: none; color: var(--hc-link); font-family: var(--hc-headline-font); font-size: 58px; font-weight: 700; line-height: .9; font-variant-numeric: lining-nums; }
.hc-steps-list__num { background: var(--hc-block); color: #FFFFFF; font-family: var(--hc-headline-font); }
.hc-track { gap: 6px; }
.hc-track span { height: 10px; }
@media (max-width: 640px) { .hc-chapter { grid-template-columns: 1fr; } .hc-chapter__num { font-size: 44px; } }
`,
  'field-guide': () => `
.hc-guide__head h1 { font-size: clamp(40px, 7vw, 76px); line-height: .94; }
.hc-chapters { counter-reset: hc-plate; gap: 0; }
.hc-chapter { counter-increment: hc-plate; grid-template-columns: 96px minmax(0, 1fr); padding-block: 22px; }
.hc-chapter__num { width: auto; height: auto; background: none; color: var(--hw-ink); font-family: var(--hc-headline-font); font-stretch: 74%; font-weight: 800; font-size: 54px; line-height: .85; }
.hc-chapter__num::before { content: 'No. '; font-size: 14px; font-weight: 600; color: var(--hw-muted); vertical-align: top; }
.hc-chapter h2 { font-size: 26px; }
@media (max-width: 640px) { .hc-chapter { grid-template-columns: 1fr; } }
`,
  workshop: () => `
.hc-trouble__head h1 { font-size: clamp(38px, 6.4vw, 70px); line-height: .94; }
.hc-problem { border-style: dashed; border-width: 2px; }
.hc-problem[open] { border-style: solid; border-color: var(--hw-ink); background: var(--hw-surface); }
.hc-problem summary { font-family: var(--hc-headline-font); font-stretch: 82%; font-weight: 700; font-size: 18px; }
.hc-topics a { border-width: 2px; }
.hc-topics svg { color: var(--hw-ink); }
.hc-topics__n { padding: 1px 7px; border: 1px solid var(--hw-ink); border-radius: 2px; color: var(--hw-ink); font-family: var(--hc-mono); }
.hc-stuck { background: var(--hc-block); border-radius: var(--hc-radius); }
`,
};
