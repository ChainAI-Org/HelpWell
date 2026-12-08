/**
 * The stylesheet for the help center layouts (pages/layouts.ts), added after
 * the theme's own only when one of them is chosen, so a classic help center's
 * pages stay byte for byte what they were.
 *
 * Everything is drawn from the theme's tokens: the accent from Settings, the
 * light and dark grounds, the hairlines and the tints, so a layout follows
 * the brand and the reader's scheme like the classic pages do. The two dark
 * surfaces (the developer intro and code column, and "Still stuck?") are dark
 * in both schemes on purpose, as code and a call to action are on most docs.
 */

import { duration, easing, travel } from '@helpwell/tokens';
import { MONO_STACK } from '@helpwell/ui';
import type { DrawnLayout } from './layout-ids.js';

const INK_DARK = 'var(--hc-ink-block)';
const INK_DARK_TEXT = '#E9E4FA';
const BRAND_BLOCK = 'var(--hc-brand-block)';

/*
 * The dark scheme lightens the accent so it reads on charcoal, which would
 * leave white text on a pale brand block; there the block mixes in more
 * night, and the dark surfaces take a little of the accent so they still
 * stand apart from the ground.
 */
const DARK_BLOCKS = `
  --hc-brand-block: linear-gradient(135deg, color-mix(in srgb, var(--hw-accent) 58%, #140a33), color-mix(in srgb, var(--hw-accent) 36%, #140a33));
  --hc-ink-block: color-mix(in srgb, var(--hw-accent) 14%, #16141F);`;

export function layoutStyles(layout: DrawnLayout): string {
  return `${shared()}${PER_LAYOUT[layout]()}`;
}

/* -------------------------------------------------------------- shared */

function shared(): string {
  return `
/* ------------------------------------------------------------ layouts */

:root {
  --hc-brand-block: linear-gradient(135deg, var(--hw-accent), color-mix(in srgb, var(--hw-accent) 62%, #140a33));
  --hc-ink-block: #16141F;
}
:root[data-hw-theme='dark'] {${DARK_BLOCKS}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-hw-theme='light']) {${DARK_BLOCKS}
  }
}

.hc-lede { margin: 0 0 22px; color: var(--hw-ink2); font-size: 17px; line-height: 1.55; }
.hc-header__label {
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--hw-accent-soft);
  color: var(--hw-deep-violet);
  font-size: 12.5px;
  font-weight: 700;
}
.hc-header-search {
  flex: 1;
  max-width: 340px;
  margin-inline-start: 12px;
  padding: 7px 12px;
  border-radius: 10px;
  box-shadow: none;
}
.hc-header-search input { font-size: 14px; }
.hc-header-search svg { width: 16px; height: 16px; }
@media (max-width: 640px) {
  .hc-header-search { order: 4; flex-basis: 100%; max-width: none; margin: 0; }
}

/* "On this page" and "Recent updates" beside an article. */
.hc-otp p, .hc-recent > p {
  margin: 0 0 10px;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--hw-ink);
}
.hc-otp ol, .hc-recent ol { list-style: none; margin: 0; padding: 0; font-size: 13.5px; }
.hc-otp li { margin-bottom: 7px; }
.hc-otp li[data-depth='3'] { padding-inline-start: 12px; }
.hc-otp a, .hc-recent a { color: var(--hw-ink2); text-decoration: none; }
.hc-otp a:hover, .hc-recent a:hover { color: var(--hw-accent); }
.hc-toc-wrap, .hc-side { display: none; }
@media (min-width: 1000px) {
  .hc-toc-wrap, .hc-side { display: block; }
}
.hc-side > * + * { margin-top: 28px; }
.hc-recent li { margin-bottom: 12px; }
.hc-recent li a { display: block; font-weight: 600; line-height: 1.35; }
.hc-recent time { display: block; margin-top: 2px; font-size: 12.5px; color: var(--hw-muted); }
.hc-recent__all { display: inline-block; font-size: 13.5px; font-weight: 650; text-decoration: none; }

/* Previous and next at the end of an article. */
.hc-pager { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 36px; }
.hc-pager a {
  display: grid;
  gap: 2px;
  padding: 14px 16px;
  border-radius: 14px;
  background: var(--hw-surface);
  border: 1px solid var(--hw-card-edge);
  color: var(--hw-ink);
  font-weight: 650;
  text-decoration: none;
  transition: border-color ${duration.menuClose}ms ${easing.out};
}
.hc-pager a:hover { border-color: var(--hw-accent-line); }
.hc-pager small { color: var(--hw-muted); font-weight: 600; font-size: 12.5px; }
.hc-pager__next { text-align: end; grid-column: 2; }
@media (max-width: 640px) {
  .hc-pager { grid-template-columns: 1fr; }
  .hc-pager__next { grid-column: auto; }
  .hc-pager > span:empty { display: none; }
}

/* The dark "Still stuck?" box under a guide or a fix. */
.hc-stuck {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px 24px;
  margin: 36px 0 8px;
  padding: 22px 24px;
  border-radius: var(--hc-radius);
  background: ${INK_DARK};
  color: ${INK_DARK_TEXT};
}
.hc-stuck strong { display: block; color: #FFFFFF; font-size: 17px; }
.hc-stuck span { font-size: 14.5px; }
.hc-stuck__actions { display: flex; flex-wrap: wrap; gap: 10px; }
.hc-stuck .hc-ask { border-color: rgba(255,255,255,.28); background: rgba(255,255,255,.08); color: #FFFFFF; }
.hc-stuck .hc-ask:hover { background: rgba(255,255,255,.16); }
.hc-stuck .hc-ask span { font-size: 14px; }
.hc-stuck__mail {
  display: inline-flex;
  align-items: center;
  padding: 8px 16px;
  border-radius: 999px;
  background: #FFFFFF;
  color: ${INK_DARK};
  font-weight: 650;
  font-size: 14px;
  text-decoration: none;
}
.hc-stuck__mail:hover { background: ${INK_DARK_TEXT}; }

/* A brand band across the top of a collection or an article. */
.hc-band { background: ${BRAND_BLOCK}; color: #FFFFFF; }
.hc-band__inner { max-width: 1080px; margin: 0 auto; padding: 4px 20px 34px; }
.hc-band h1 {
  margin: 8px 0 8px;
  font-family: var(--hc-headline-font);
  font-size: clamp(26px, 4vw, 36px);
  letter-spacing: -.022em;
  line-height: 1.18;
}
.hc-band p { margin: 0; max-width: 620px; color: rgba(255,255,255,.86); font-size: 16.5px; }
.hc-band .hc-breadcrumb, .hc-band .hc-breadcrumb a { color: rgba(255,255,255,.78); }
.hc-band .hc-breadcrumb a:hover { color: #FFFFFF; }
.hc-band :focus-visible { outline-color: #FFFFFF; }
.hc-band + .hc-shell { padding-top: 26px; }

@media (prefers-reduced-motion: reduce) {
  .hc-hub-card:hover, .hc-tiles a:hover, .hc-cl-card:hover { transform: none; }
}
`;
}

/* ------------------------------------------------------------- per layout */

const PER_LAYOUT: Record<DrawnLayout, () => string> = {
  hub: () => `
.hc-hub-hero {
  background:
    repeating-linear-gradient(135deg, rgba(255,255,255,.06) 0 2px, transparent 2px 16px),
    ${BRAND_BLOCK};
  color: #FFFFFF;
}
.hc-hub-hero__inner { max-width: 1080px; margin: 0 auto; padding: 64px 20px 112px; text-align: center; }
.hc-hub-hero h1 {
  margin: 0 0 10px;
  font-family: var(--hc-headline-font);
  font-size: clamp(30px, 5.5vw, 46px);
  letter-spacing: -.028em;
  line-height: 1.1;
}
.hc-hub-hero p { margin: 0 auto 26px; max-width: 560px; color: rgba(255,255,255,.88); font-size: 17.5px; }
.hc-hub-hero .hc-search { max-width: 600px; padding: 16px 18px; border-color: transparent; box-shadow: 0 16px 36px -14px rgba(10,6,30,.5); }
.hc-hub-hero .hc-search input { font-size: 16px; color: var(--hw-ink); }
.hc-hub-hero .hc-ask { margin-top: 16px; border-color: rgba(255,255,255,.35); background: rgba(255,255,255,.12); color: #FFFFFF; }
.hc-hub-hero .hc-avatar--mark path { fill: #FFFFFF; }
.hc-hub-hero .hc-avatar--mark path:nth-child(2) { fill: var(--hw-accent); }
.hc-hub-hero :focus-visible { outline-color: #FFFFFF; }

.hc-hub-grid {
  position: relative;
  margin-top: -64px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}
.hc-hub-card {
  display: grid;
  align-content: start;
  gap: 6px;
  padding: 22px;
  border-radius: var(--hc-radius);
  background: var(--hw-surface);
  border: 1px solid var(--hw-card-edge);
  box-shadow: var(--hw-shadow-card);
  color: var(--hw-ink);
  text-decoration: none;
  transition: transform ${duration.menuOpen}ms ${easing.out}, border-color ${duration.menuOpen}ms ${easing.out};
}
.hc-hub-card:hover { transform: translateY(-${travel.cardLift}px); border-color: var(--hw-accent-line); }
.hc-hub-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  margin-bottom: 8px;
  border-radius: 12px;
  background: var(--hw-under-lavender);
  color: var(--hw-under-lavender-ink);
}
[data-tint='peach'] > .hc-hub-card__icon { background: var(--hw-under-peach); color: var(--hw-under-peach-ink); }
[data-tint='butter'] > .hc-hub-card__icon { background: var(--hw-under-butter); color: var(--hw-under-butter-ink); }
[data-tint='mint'] > .hc-hub-card__icon { background: var(--hw-under-mint); color: var(--hw-under-mint-ink); }
.hc-hub-card__title { font-family: var(--hc-headline-font); font-size: 17.5px; font-weight: 700; letter-spacing: -.01em; }
.hc-hub-card__desc { color: var(--hw-ink2); font-size: 14.5px; }
.hc-hub-card__count { margin-top: 6px; color: var(--hw-muted); font-size: 13px; }

.hc-hub-popular { padding: 44px 0 8px; }
.hc-hub-popular h2 { margin: 0 0 14px; font-size: 21px; letter-spacing: -.015em; font-family: var(--hc-headline-font); }
.hc-hub-popular ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 0 32px;
}
.hc-hub-popular li { border-bottom: 1px solid var(--hw-hairline); }
.hc-hub-popular a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 2px;
  color: var(--hw-ink);
  font-weight: 620;
  text-decoration: none;
}
.hc-hub-popular a:hover { color: var(--hw-accent); }
.hc-hub-popular svg { flex: none; color: var(--hw-muted); }

.hc-tiles {
  list-style: none;
  margin: 28px 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 14px;
}
.hc-tiles a {
  display: grid;
  gap: 4px;
  height: 100%;
  box-sizing: border-box;
  padding: 18px 20px;
  border-radius: 16px;
  background: var(--hw-surface);
  border: 1px solid var(--hw-card-edge);
  color: var(--hw-ink);
  text-decoration: none;
  transition: transform ${duration.menuOpen}ms ${easing.out}, border-color ${duration.menuOpen}ms ${easing.out};
}
.hc-tiles a:hover { transform: translateY(-${travel.cardLift}px); border-color: var(--hw-accent-line); }
.hc-tiles strong { font-size: 16px; }
.hc-tiles span { color: var(--hw-ink2); font-size: 14px; }
@media (max-width: 640px) {
  .hc-hub-hero__inner { padding: 44px 16px 96px; }
  .hc-hub-grid, .hc-hub-popular ul, .hc-tiles { grid-template-columns: 1fr; }
}
`,

  docs: () => docsStyles(),
  api: () => `${docsStyles()}${apiStyles()}`,

  guide: () => `
.hc-guide { max-width: 720px; margin: 0 auto; padding: 0 20px 72px; }
.hc-guide__head { padding: 48px 0 18px; }
.hc-guide__head h1, .hc-guide__title {
  margin: 6px 0 10px;
  font-family: var(--hc-headline-font);
  font-size: clamp(28px, 5vw, 38px);
  letter-spacing: -.025em;
  line-height: 1.15;
}
.hc-guide__head p { margin: 0 0 22px; color: var(--hw-ink2); font-size: 17px; }
.hc-guide__head .hc-search { margin: 0; max-width: none; }
.hc-guide__step { margin: 18px 0 8px; color: var(--hw-ink2); font-size: 14px; font-weight: 650; }

.hc-track { display: flex; gap: 4px; margin: 0 0 26px; }
.hc-track span { flex: 1; height: 6px; border-radius: 999px; background: var(--hw-control); }
.hc-track span.on { background: var(--hw-accent); }

.hc-chapters { list-style: none; margin: 18px 0 0; padding: 0; display: grid; gap: 14px; }
.hc-chapter {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 16px;
  padding: 22px;
  border-radius: var(--hc-radius);
  background: var(--hw-surface);
  border: 1px solid var(--hw-card-edge);
}
.hc-chapter__num, .hc-steps-list__num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 999px;
  background: var(--hw-accent-soft);
  color: var(--hw-deep-violet);
  font-weight: 750;
  font-size: 16px;
}
.hc-chapter h2 { margin: 6px 0 10px; font-family: var(--hc-headline-font); font-size: 19px; letter-spacing: -.012em; }
.hc-chapter h2 a { color: var(--hw-ink); text-decoration: none; }
.hc-chapter h2 a:hover { color: var(--hw-accent); }
.hc-chapter__steps { margin: 0; padding-inline-start: 20px; color: var(--hw-muted); }
.hc-chapter__steps li { margin-bottom: 6px; }
.hc-chapter__steps a { color: var(--hw-ink2); font-weight: 600; text-decoration: none; }
.hc-chapter__steps a:hover { color: var(--hw-accent); }
.hc-chapter__min { margin-inline-start: 8px; font-size: 12.5px; color: var(--hw-muted); }

.hc-steps-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.hc-steps-list li { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 14px; align-items: center; }
.hc-steps-list a {
  display: grid;
  gap: 2px;
  padding: 14px 18px;
  border-radius: 16px;
  background: var(--hw-surface);
  border: 1px solid var(--hw-card-edge);
  color: var(--hw-ink);
  text-decoration: none;
}
.hc-steps-list a:hover { border-color: var(--hw-accent-line); }
.hc-steps-list a span { color: var(--hw-ink2); font-size: 14px; }

.hc-guide-pager { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; margin-top: 36px; }
.hc-guide-pager__back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--hw-ink2);
  font-weight: 620;
  font-size: 14.5px;
  text-decoration: none;
}
.hc-guide-pager__back:hover { color: var(--hw-accent); }
.hc-guide-pager__next {
  display: grid;
  gap: 1px;
  margin-inline-start: auto;
  padding: 13px 22px;
  border-radius: 14px;
  background: var(--hw-accent);
  color: #FFFFFF;
  font-weight: 700;
  text-decoration: none;
  text-align: end;
}
.hc-guide-pager__next small { color: rgba(255,255,255,.82); font-weight: 600; font-size: 12.5px; }
.hc-guide-pager__next:hover { background: color-mix(in srgb, var(--hw-accent) 86%, #000); }
.hc-guide-pager__done {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-inline-start: auto;
  color: var(--hw-deep-violet);
  font-weight: 650;
}
@media (max-width: 640px) {
  .hc-guide { padding: 0 16px 56px; }
  .hc-chapter { grid-template-columns: 1fr; gap: 6px; padding: 18px; }
  .hc-guide-pager__next { width: 100%; box-sizing: border-box; }
}
`,

  troubleshooting: () => `
.hc-trouble { max-width: 760px; margin: 0 auto; padding: 0 20px 72px; }
.hc-trouble__head { padding: 48px 0 10px; text-align: center; }
.hc-trouble__head h1 {
  margin: 0 0 10px;
  font-family: var(--hc-headline-font);
  font-size: clamp(28px, 5vw, 40px);
  letter-spacing: -.025em;
  line-height: 1.15;
}
.hc-trouble__head p { margin: 0 0 22px; color: var(--hw-ink2); font-size: 17px; }
.hc-trouble__title { margin: 36px 0 12px; font-family: var(--hc-headline-font); font-size: 20px; letter-spacing: -.012em; }
.hc-trouble .hc-guide__title { margin: 6px 0 10px; font-family: var(--hc-headline-font); font-size: clamp(26px, 4.5vw, 34px); letter-spacing: -.022em; }

.hc-problems { display: grid; gap: 10px; }
.hc-problem {
  border-radius: 16px;
  background: var(--hw-surface);
  border: 1px solid var(--hw-card-edge);
  transition: background ${duration.menuClose}ms ${easing.out}, border-color ${duration.menuClose}ms ${easing.out};
}
.hc-problem[open] { background: var(--hw-accent-soft); border-color: var(--hw-accent-line); }
.hc-problem summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px;
  cursor: pointer;
  list-style: none;
  font-weight: 650;
  color: var(--hw-ink);
  border-radius: 16px;
}
.hc-problem summary::-webkit-details-marker { display: none; }
.hc-problem summary svg { flex: none; color: var(--hw-muted); transition: transform ${duration.menuClose}ms ${easing.out}; }
.hc-problem[open] summary svg { transform: rotate(90deg); color: var(--hw-deep-violet); }
.hc-problem__body { padding: 0 18px 16px; color: var(--hw-ink2); font-size: 15px; }
.hc-problem__body p { margin: 0 0 10px; }
.hc-problem__body a { font-weight: 650; color: var(--hw-deep-violet); }

.hc-topics { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
.hc-topics a {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--hw-surface);
  border: 1px solid var(--hw-card-edge);
  color: var(--hw-ink);
  font-weight: 620;
  text-decoration: none;
}
.hc-topics a:hover { border-color: var(--hw-accent-line); }
.hc-topics svg { flex: none; color: var(--hw-accent); }
.hc-topics__n { margin-inline-start: auto; color: var(--hw-muted); font-size: 13px; font-weight: 600; }
@media (max-width: 640px) {
  .hc-trouble { padding: 0 16px 56px; }
  .hc-trouble__head { text-align: start; }
  .hc-topics { grid-template-columns: 1fr; }
}
@media (prefers-reduced-motion: reduce) {
  .hc-problem summary svg { transition: none; }
}
`,

  changelog: () => `
.hc-cl-head { padding: 48px 0 8px; }
.hc-cl-head h1 {
  margin: 0 0 10px;
  font-family: var(--hc-headline-font);
  font-size: clamp(28px, 5vw, 40px);
  letter-spacing: -.025em;
  line-height: 1.15;
}
.hc-cl-head p { margin: 0 0 22px; max-width: 560px; color: var(--hw-ink2); font-size: 17px; }
.hc-cl-head .hc-search { margin: 0; }
.hc-cl-latest { margin-top: 36px; padding: 24px 26px 8px; border-radius: var(--hc-radius); background: var(--hw-surface); border: 1px solid var(--hw-card-edge); }
.hc-cl-latest__head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 4px; }
.hc-cl-latest__head h2, .hc-cl-title { margin: 0; font-family: var(--hc-headline-font); font-size: 20px; letter-spacing: -.012em; }
.hc-cl-latest__head a { font-size: 14px; font-weight: 650; text-decoration: none; }
.hc-timeline { list-style: none; margin: 0; padding: 0; }
.hc-timeline__item { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 20px; padding: 18px 0; }
.hc-timeline__item + .hc-timeline__item { border-top: 1px solid var(--hw-hairline); }
.hc-timeline time { padding-top: 3px; color: var(--hw-muted); font-size: 13.5px; font-weight: 600; }
.hc-timeline__tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
.hc-timeline h3 { margin: 0 0 4px; font-family: var(--hc-headline-font); font-size: 17.5px; letter-spacing: -.01em; }
.hc-timeline h3 a { color: var(--hw-ink); text-decoration: none; }
.hc-timeline h3 a:hover { color: var(--hw-accent); }
.hc-timeline p { margin: 0; color: var(--hw-ink2); font-size: 15px; }
.hc-cl-title { margin: 40px 0 14px; }
.hc-cl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px; }
.hc-cl-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: 16px;
  background: var(--hw-surface);
  border: 1px solid var(--hw-card-edge);
  color: var(--hw-ink);
  text-decoration: none;
  transition: transform ${duration.menuOpen}ms ${easing.out}, border-color ${duration.menuOpen}ms ${easing.out};
}
.hc-cl-card:hover { transform: translateY(-${travel.cardLift}px); border-color: var(--hw-accent-line); }
.hc-cl-card .hc-hub-card__icon { margin: 0; width: 36px; height: 36px; flex: none; border-radius: 10px; background: var(--hw-under-lavender); color: var(--hw-under-lavender-ink); }
.hc-cl-card[data-tint='peach'] .hc-hub-card__icon { background: var(--hw-under-peach); color: var(--hw-under-peach-ink); }
.hc-cl-card[data-tint='butter'] .hc-hub-card__icon { background: var(--hw-under-butter); color: var(--hw-under-butter-ink); }
.hc-cl-card[data-tint='mint'] .hc-hub-card__icon { background: var(--hw-under-mint); color: var(--hw-under-mint-ink); }
.hc-cl-card strong { display: block; font-size: 15.5px; }
.hc-cl-card small { display: block; color: var(--hw-muted); font-size: 13px; }
.hc-docs-title { margin: 6px 0 6px; font-family: var(--hc-headline-font); font-size: clamp(26px, 4vw, 32px); letter-spacing: -.02em; }
@media (max-width: 640px) {
  .hc-cl-latest { padding: 18px 18px 4px; }
  .hc-timeline__item { grid-template-columns: 1fr; gap: 4px; }
}
`,
};

function docsStyles(): string {
  return `
.hc-l-docs .hc-header__inner, .hc-l-api .hc-header__inner { max-width: 1320px; }
.hc-docs {
  max-width: 1320px;
  margin: 0 auto;
  padding: 0 20px 64px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0 40px;
}
@media (min-width: 1000px) {
  .hc-docs { grid-template-columns: 236px minmax(0, 1fr); align-items: start; }
}
.hc-docs__main { min-width: 0; }
.hc-docs__tree { display: none; }
@media (min-width: 1000px) {
  .hc-docs__fold { display: none; }
  .hc-docs__tree {
    display: block;
    position: sticky;
    top: 72px;
    max-height: calc(100vh - 92px);
    overflow-y: auto;
    margin-top: 20px;
    padding: 18px 12px;
    border-radius: 18px;
    background: var(--hw-inner);
  }
}
.hc-docs__fold {
  margin: 16px 0 0;
  border-radius: 14px;
  background: var(--hw-inner);
}
.hc-docs__fold summary {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  cursor: pointer;
  font-weight: 650;
  color: var(--hw-ink);
  border-radius: 14px;
}
.hc-docs__fold .hc-sidenav { padding: 0 8px 12px; }
.hc-sidenav__group + .hc-sidenav__group { margin-top: 18px; }
.hc-sidenav__title {
  display: block;
  padding: 4px 10px;
  border-radius: 8px;
  color: var(--hw-ink);
  font-size: 13.5px;
  font-weight: 750;
  text-decoration: none;
}
.hc-sidenav ul { list-style: none; margin: 4px 0 0; padding: 0; }
.hc-sidenav li a {
  display: block;
  padding: 6px 10px;
  border-radius: 8px;
  color: var(--hw-ink2);
  font-size: 14px;
  line-height: 1.35;
  text-decoration: none;
}
.hc-sidenav a:hover { background: var(--hw-control); color: var(--hw-ink); }
/* The page you are on: lavender, with the title in deep violet. */
.hc-sidenav a[aria-current='page'] { background: var(--hw-accent-soft); color: var(--hw-deep-violet); font-weight: 650; }

.hc-docs-intro { padding: 34px 0 10px; }
.hc-docs-intro h1 {
  margin: 0 0 8px;
  font-family: var(--hc-headline-font);
  font-size: clamp(28px, 4.5vw, 38px);
  letter-spacing: -.025em;
  line-height: 1.15;
}
.hc-docs-intro p { margin: 0 0 16px; max-width: 620px; color: var(--hw-ink2); font-size: 17px; }
.hc-docs-sections {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 30px 36px;
  margin-top: 24px;
}
.hc-docs-section h2 { margin: 0 0 6px; font-family: var(--hc-headline-font); font-size: 18px; letter-spacing: -.012em; }
.hc-docs-section h2 a { color: var(--hw-ink); text-decoration: none; }
.hc-docs-section h2 a:hover { color: var(--hw-accent); }
.hc-docs-section p { margin: 0 0 10px; color: var(--hw-muted); font-size: 14px; }
.hc-docs-section ul { list-style: none; margin: 0; padding: 0; }
.hc-docs-section li { padding: 5px 0; border-bottom: 1px solid var(--hw-hairline); }
.hc-docs-section li a { color: var(--hw-ink2); font-size: 14.5px; text-decoration: none; }
.hc-docs-section li a:hover { color: var(--hw-accent); }
.hc-docs-more { display: inline-block; margin-top: 10px; font-size: 13.5px; font-weight: 650; text-decoration: none; }
.hc-docs-title { margin: 6px 0 6px; font-family: var(--hc-headline-font); font-size: clamp(26px, 4vw, 32px); letter-spacing: -.02em; }

.hc-docs-article { display: grid; grid-template-columns: minmax(0, 1fr); gap: 40px; }
@media (min-width: 1240px) {
  .hc-docs-article { grid-template-columns: minmax(0, 1fr) 200px; align-items: start; }
}
.hc-docs-article .hc-toc-wrap { display: none; }
@media (min-width: 1240px) {
  .hc-docs-article .hc-toc-wrap { display: block; position: sticky; top: 84px; padding-top: 30px; }
}
.hc-docs-article .hc-article { max-width: 760px; }
.hc-docs .hc-article h1 { margin-bottom: 8px; }
`;
}

function apiStyles(): string {
  return `
.hc-l-api .hc-header__label { background: ${INK_DARK}; color: ${INK_DARK_TEXT}; font-family: ${MONO_STACK}; font-weight: 600; }
.hc-l-api .hc-docs-intro {
  margin-top: 20px;
  padding: 30px 30px 24px;
  border-radius: var(--hc-radius);
  background: ${INK_DARK};
  color: ${INK_DARK_TEXT};
}
.hc-l-api .hc-docs-intro h1 { color: #FFFFFF; }
.hc-l-api .hc-docs-intro p { color: ${INK_DARK_TEXT}; opacity: .86; }
.hc-l-api .hc-docs-intro .hc-ask { border-color: rgba(255,255,255,.28); background: rgba(255,255,255,.08); color: #FFFFFF; }
.hc-l-api .hc-docs-intro :focus-visible { outline-color: #FFFFFF; }

.hc-api-article { padding-bottom: 40px; }
.hc-api-row { display: grid; grid-template-columns: minmax(0, 1fr); }
.hc-api-prose { min-width: 0; padding-bottom: 8px; }
.hc-api-code:empty { display: none; }
.hc-api-code { min-width: 0; }
.hc-sample { margin: 0 0 16px; border-radius: 14px; background: ${INK_DARK}; color: ${INK_DARK_TEXT}; overflow: hidden; }
.hc-sample figcaption {
  padding: 9px 16px;
  background: rgba(255,255,255,.06);
  color: #B9B0DE;
  font-family: ${MONO_STACK};
  font-size: 12.5px;
}
.hc-sample pre { margin: 0; padding: 14px 16px; overflow-x: auto; font-size: 13.5px; line-height: 1.6; }
.hc-sample code { font-family: ${MONO_STACK}; color: ${INK_DARK_TEXT}; background: none; }
@media (min-width: 1080px) {
  .hc-api-row { grid-template-columns: minmax(0, 1fr) minmax(0, .82fr); }
  .hc-api-prose { padding: 0 32px 8px 0; }
  .hc-api-code, .hc-api-code:empty { display: block; padding: 24px 22px 8px; background: ${INK_DARK}; }
  .hc-api-row--head .hc-api-code { border-start-start-radius: var(--hc-radius); border-start-end-radius: var(--hc-radius); margin-top: 20px; }
  .hc-api-row:last-child .hc-api-code { border-end-start-radius: var(--hc-radius); border-end-end-radius: var(--hc-radius); }
  .hc-api-code .hc-sample { background: rgba(255,255,255,.04); }
}
`;
}
