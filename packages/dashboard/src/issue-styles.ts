/**
 * The Issues screens' styles (pages/issues.ts), in the main app's look: status
 * chips in eight soft colours, a monospace issue ID, a sticky side panel that
 * slides in, a board of tinted columns, and a floating bulk bar.
 */

const DARK = ":root:not([data-hw-theme='light'])";

export const ISSUE_STYLES = `
.is-page { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; align-items: start; }
.is-page--panel { grid-template-columns: minmax(0, 1fr) var(--is-panel-w, 440px); }
.is-page--easing { transition: grid-template-columns .2s ease-in-out; }
.is-resizing, .is-resizing * { cursor: col-resize !important; user-select: none; }
.is-main { display: grid; gap: 16px; min-width: 0; }
.is-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.is-toolbar .db-search { flex: 1 1 260px; max-width: 360px; margin: 0; }
.is-toolbar__gap { flex: 1 1 0; }
.is-filters { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.is-filters .db-select { width: auto; min-width: 0; padding-top: 8px; padding-bottom: 8px; font-size: 13px; }
.is-views a { display: inline-flex; align-items: center; gap: 6px; }

.is-status { display: inline-flex; align-items: center; gap: 5px; width: max-content; font-size: 11.5px; font-weight: 600; padding: 3px 9px; border-radius: 7px; background: var(--hw-inner); color: var(--hw-muted); white-space: nowrap; }
.is-status--red { background: #fde7e4; color: #b23a2c; }
.is-status--purple { background: #f0eafe; color: #6a2fd6; }
.is-status--blue { background: #e7efff; color: #2756c5; }
.is-status--orange { background: #fbefc7; color: #9a6206; }
.is-status--green { background: #e3f6ec; color: #187c58; }
.is-status--gray { background: var(--hw-inner); color: var(--hw-muted); }
.is-status--pink { background: #fde7f3; color: #b0306f; }
.is-status--teal { background: #dff5f3; color: #127167; }
.is-status--yellow { background: #fbf3c4; color: #8a6d00; }
.is-status--indigo { background: #e8e9ff; color: #3e3fb8; }
.is-status--cyan { background: #ddf4fb; color: #0b6f8a; }
.is-status--slate { background: #e7ebf0; color: #3f4b5b; }
.is-kind { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 600; padding: 3px 9px; border-radius: 7px; }
.is-kind--bug, .is-kindicon--bug { background: #fbefc7; color: #9a6206; }
.is-kind--feature, .is-kindicon--feature { background: #f0eafe; color: #6a2fd6; }
.is-kind--task, .is-kindicon--task { background: #e3f4ee; color: #1d7a5a; }
.is-kindicon { width: 26px; height: 26px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; flex: none; }
.is-key { display: inline-block; font: 600 10.5px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .2px; color: #6a2fd6; white-space: nowrap; }
.is-key--chip { padding: 3px 9px; border-radius: 7px; font-size: 11.5px; background: #f0eafe; }
.is-subcount { display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px; border-radius: 999px; background: #f0eafe; color: #6a2fd6; font: 600 10.5px/1.6 ui-monospace, SFMono-Regular, Menlo, monospace; }
.is-back { padding: 1px 7px; border-radius: 999px; background: #fde7e4; color: #b23a2c; font-size: 10.5px; font-weight: 650; }
.is-small { display: block; font-size: 11.5px; color: var(--hw-muted); }
.is-path { font: 500 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--hw-muted); overflow-wrap: anywhere; }
.is-col-page .is-path { display: block; max-width: 170px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.is-nowrap { white-space: nowrap; }
.is-page--panel .is-col-wide { display: none; }
.is-page--panel .is-nowrap { white-space: normal; }
.is-who { display: inline-flex; align-items: center; gap: 7px; font-weight: 550; font-size: 13px; }
.is-who__dot { width: 22px; height: 22px; border-radius: 50%; display: inline-grid; place-items: center; background: linear-gradient(140deg, color-mix(in oklab, var(--hw-accent) 70%, #fff), var(--hw-accent)); color: #fff; font-size: 9.5px; font-weight: 700; letter-spacing: .3px; box-shadow: inset 0 -1px 0 #0002; }

.is-list { overflow-x: auto; }
.db-card--flush { padding: 0; }
.is-table th { white-space: nowrap; }
.is-check { width: 36px; }
.is-check input { width: 16px; height: 16px; accent-color: var(--hw-accent); }
.is-row { cursor: pointer; }
.is-row--on { background: color-mix(in oklab, var(--hw-accent-soft) 70%, transparent); }
.is-issue { display: flex; gap: 12px; align-items: flex-start; min-width: 280px; }
.is-issue__text { display: grid; gap: 3px; min-width: 0; }
.is-issue__title { font-weight: 620; line-height: 1.35; }
.is-issue__meta { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.is-sub { font-size: 12px; line-height: 1.4; color: var(--hw-muted); }
.is-sub--code { font: 500 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; }
.is-col-num strong { font-size: 15px; }
.is-col-num .is-small { white-space: nowrap; }
.is-col-page { max-width: 180px; }

.is-board { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(248px, 1fr); gap: 14px; overflow-x: auto; padding: 2px 2px 14px; align-items: stretch; min-height: calc(100vh - var(--board-top, 260px) - 20px); scroll-snap-type: x proximity; }
.is-col { --c: #8b87a0; display: grid; gap: 10px; align-content: start; min-height: 180px; padding: 12px; border-radius: 16px; background: linear-gradient(180deg, color-mix(in srgb, var(--c) 8%, var(--hw-ground)), color-mix(in srgb, var(--c) 2%, var(--hw-ground)) 46%, var(--hw-ground)); border: 0; scroll-snap-align: start; transition: background .18s ease-in-out, box-shadow .18s ease-in-out, opacity .2s ease-in-out, transform .2s ease-in-out; }
.is-col:hover { box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--c) 26%, transparent); }
.is-col[data-color=red] { --c: #e5484d; } .is-col[data-color=purple] { --c: #7a3beb; } .is-col[data-color=blue] { --c: #2563eb; } .is-col[data-color=orange] { --c: #d97706; } .is-col[data-color=green] { --c: #16a34a; } .is-col[data-color=pink] { --c: #d6409f; } .is-col[data-color=teal] { --c: #12a594; }
.is-col[data-color=yellow] { --c: #c9a200; } .is-col[data-color=indigo] { --c: #4f46e5; } .is-col[data-color=cyan] { --c: #0891b2; } .is-col[data-color=slate] { --c: #64748b; }
/* The drop highlight is an inset tint that eases in over the column's gradient (a gradient cannot animate). */
.is-col { box-shadow: inset 0 0 0 999px transparent, 0 0 0 0 transparent; }
.is-col:hover { box-shadow: inset 0 0 0 999px transparent, 0 0 0 1.5px color-mix(in srgb, var(--c) 26%, transparent); }
.is-col--over, .is-col--over:hover { box-shadow: inset 0 0 0 999px color-mix(in srgb, var(--c) 7%, transparent), 0 0 0 2px color-mix(in srgb, var(--c) 42%, transparent); }
.is-col__head { display: flex; align-items: center; gap: 8px; padding: 2px 4px; min-width: 0; }
.is-col__head > .is-status { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.is-col__head > .is-col__count, .is-col__head > .is-role { flex: none; }
.is-col__count { color: var(--hw-muted); font-weight: 600; font-size: 12.5px; }
.is-col__cards { display: grid; gap: 10px; }
.is-col__empty { margin: 0; padding: 18px 6px; text-align: center; font-size: 12.5px; color: var(--hw-muted); }
.is-card { display: grid; gap: 8px; padding: 12px 13px; border-radius: 13px; background: var(--hw-surface); border: 1px solid var(--hw-card-edge); box-shadow: 0 1px 2px #2c1d4a0d, 0 10px 22px -18px #2a1a4d55; color: var(--hw-ink); transition: transform .18s ease-in-out, box-shadow .18s ease-in-out; }
.is-card:hover { transform: translateY(-1px); box-shadow: 0 2px 4px #2c1d4a12, 0 16px 30px -18px #2a1a4d66; }
/* A carried card leaves a soft slot in its column's own shade; the others glide aside around it. */
.is-cardwrap--carried .is-card { background: color-mix(in srgb, var(--c) 13%, transparent); border-color: transparent; box-shadow: inset 0 1px 4px color-mix(in srgb, var(--c) 24%, transparent); transform: none; }
.is-cardwrap--carried .is-card > *, .is-cardwrap--carried .is-done-form { visibility: hidden; }
.is-board--carrying .is-card * { pointer-events: none; }
.is-board--carrying .is-card:hover { transform: none; }
.is-card__top { display: flex; align-items: center; gap: 8px; }
.is-card__top .is-kindicon { width: 22px; height: 22px; border-radius: 7px; }
.is-card__title { font-weight: 600; font-size: 13.5px; line-height: 1.35; }
.is-card__foot { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.is-card__foot .is-small { display: inline; }

.is-bulk { position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); z-index: 40; display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 10px 12px 10px 16px; border-radius: 16px; background: var(--hw-surface); border: 1px solid var(--hw-card-edge); box-shadow: 0 2px 4px #2c1d4a14, 0 28px 50px -24px #2a1a4d80; animation: is-rise .28s cubic-bezier(.22,.61,.36,1) both; max-width: calc(100vw - 32px); }
.is-bulk[hidden] { display: none; }
@keyframes is-rise { from { opacity: 0; transform: translate(-50%, 10px); } to { opacity: 1; transform: translate(-50%, 0); } }
.is-bulk__count { font-size: 13px; color: var(--hw-muted); }
.is-bulk__count strong { color: var(--hw-ink); }
.is-bulk .db-select { width: auto; padding-top: 7px; padding-bottom: 7px; font-size: 13px; }
.is-bulk__combine, .is-merge { position: relative; }
.is-bulk__combine > summary, .is-merge > summary { list-style: none; cursor: pointer; }
.is-bulk__combine > summary::-webkit-details-marker, .is-merge > summary::-webkit-details-marker { display: none; }
.is-pop { position: absolute; z-index: 45; display: grid; gap: 10px; width: min(340px, calc(100vw - 40px)); padding: 14px; border-radius: 14px; background: var(--hw-surface); border: 1px solid var(--hw-card-edge); box-shadow: 0 2px 4px #2c1d4a14, 0 24px 44px -22px #2a1a4d80; }
.is-bulk .is-pop { bottom: calc(100% + 10px); left: 0; }
.is-merge .is-pop { top: calc(100% + 8px); left: 0; }
.is-pop__hint { margin: 0; font-size: 12.5px; color: var(--hw-muted); }

.is-panel { grid-template-columns: minmax(0, 1fr); min-width: 0; position: sticky; top: 12px; max-height: calc(100vh - 24px); overflow: auto; display: grid; gap: 14px; align-content: start; padding: 18px; border-radius: 18px; background: var(--hw-surface); border: 1px solid var(--hw-card-edge); box-shadow: 0 1px 2px #2c1d4a0d, 0 30px 60px -36px #2a1a4d66; animation: is-slide .38s cubic-bezier(.22,.61,.36,1) backwards; }
@keyframes is-slide { from { opacity: 0; transform: translateX(18px); } to { opacity: 1; transform: none; } }
.is-panel__top { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.is-kindform { display: contents; }
.is-kindform label { margin-left: auto; }
.is-kindform .db-select { width: auto; padding: 4px 28px 4px 9px; font-size: 12px; }
.is-close { width: 30px; height: 30px; display: inline-grid; place-items: center; border-radius: 9px; color: var(--hw-muted); transition: background .18s ease-in-out, color .18s ease-in-out; }
.is-close:hover { background: var(--hw-inner); color: var(--hw-ink); }
.is-partof { display: flex; align-items: center; gap: 10px; min-width: 0; margin: -2px -8px 0; padding: 4px 8px; border-radius: 8px; font-size: 13px; }
.is-partof:hover, .is-partof:focus-within { background: color-mix(in srgb, var(--hw-accent, #6a2fd6) 7%, transparent); }
.is-partof__text { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--hw-muted); }
.is-partof__text a { color: var(--hw-accent, #6a2fd6); text-decoration: none; }
.is-partof__text b { font: 600 12px ui-monospace, SFMono-Regular, Menlo, monospace; }
.is-partof__out { flex: none; margin: 0; opacity: 0; transition: opacity .15s ease-out; }
.is-partof:hover .is-partof__out, .is-partof:focus-within .is-partof__out { opacity: 1; }
@media (hover: none) { .is-partof__out { opacity: 1; } }
.is-partof__btn { font-family: inherit; font-size: 12px; font-weight: 600; line-height: 1; color: var(--hw-accent, #6a2fd6); background: var(--hw-surface, #fff); border: 1px solid color-mix(in srgb, var(--hw-accent, #6a2fd6) 30%, transparent); border-radius: 7px; padding: 6px 9px; cursor: pointer; }
.is-partof__btn:hover { background: color-mix(in srgb, var(--hw-accent, #6a2fd6) 10%, var(--hw-surface, #fff)); }
.is-back-link { display: inline-flex; align-items: center; gap: 4px; font: 600 11.5px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--hw-muted); padding: 3px 8px 3px 4px; border-radius: 7px; background: var(--hw-inner); }
.is-panel__title { margin: 0; font-size: 19px; line-height: 1.3; letter-spacing: -.01em; }
.is-facts { margin: -6px 0 0; font-size: 12.5px; color: var(--hw-muted); }
.is-edit > summary { list-style: none; cursor: pointer; }
.is-edit > summary::-webkit-details-marker { display: none; }
.is-edit--title > summary { border-radius: 9px; padding: 2px 4px; margin: -2px -4px; transition: background .18s ease-in-out; }
.is-edit--title > summary:hover { background: var(--hw-inner); }
.is-edit--title[open] > summary { display: none; }
.is-edit__form { display: grid; gap: 8px; margin-top: 8px; }
.is-edit--title .is-edit__form { margin-top: 0; grid-template-columns: minmax(0, 1fr); }
.is-edit__title { font-size: 19px; font-weight: 650; letter-spacing: -.01em; }
.is-edit--desc > summary { display: block; border-radius: 10px; padding: 6px 8px; margin: -6px -8px; cursor: text; transition: background .18s ease-in-out; }
.is-edit--desc > summary:hover { background: var(--hw-inner); }
.is-edit--desc[open] > summary { display: none; }
.is-edit--desc .is-edit__form { margin-top: 0; }
.is-desc__add { color: var(--hw-muted); font-size: 14px; }
.is-edit__actions { display: flex; gap: 8px; }
.is-controls { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0; border: 1px solid var(--hw-card-edge); border-radius: 13px; overflow: hidden; background: color-mix(in oklab, var(--hw-inner) 45%, var(--hw-surface)); }
.is-controls > .is-control:nth-child(odd) { border-right: 1px solid var(--hw-card-edge); }
.is-controls > .is-control:nth-child(-n+2) { border-bottom: 1px solid var(--hw-card-edge); }
.is-control { margin: 0; min-width: 0; }
.is-control label { display: flex; align-items: center; gap: 8px; padding: 2px 0 2px 12px; font-size: 12.5px; color: var(--hw-muted); transition: background .18s ease-in-out; }
.is-control label:hover, .is-control label:focus-within { background: var(--hw-surface); }
.is-control .db-select, .is-control .db-input { border: 0; background: transparent; box-shadow: none; padding-left: 0; font-weight: 600; color: var(--hw-ink); min-width: 0; }
.is-estimate { display: flex; align-items: center; gap: 6px; min-width: 0; }
.is-estimate__amount { width: 5.5em; flex: none; }
.is-estimate__unit { width: auto; flex: 1; min-width: 0; }
.is-control .is-estimate { gap: 8px; }
.is-control .is-estimate__amount { flex: 0 0 46px; width: 46px; height: 24px; padding: 0 6px; border-radius: 7px; background: color-mix(in oklab, var(--hw-accent-soft) 70%, var(--hw-surface)); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--hw-ink) 18%, transparent); text-align: center; line-height: 24px; -moz-appearance: textfield; transition: background .18s ease-in-out, box-shadow .18s ease-in-out; }
.is-control .is-estimate__amount:hover { background: var(--hw-accent-soft); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--hw-accent) 40%, transparent); }
.is-control .is-estimate__amount:focus { background: var(--hw-surface); box-shadow: inset 0 0 0 1.5px var(--hw-accent); outline: none; }
.is-control .is-estimate__amount:placeholder-shown + .is-estimate__unit { color: var(--hw-muted); font-weight: 500; }
.is-control .is-estimate__amount::-webkit-inner-spin-button, .is-control .is-estimate__amount::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
.is-control .is-estimate__unit { cursor: pointer; appearance: none; -webkit-appearance: none; padding-right: 0; }
.is-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.is-actions form { margin: 0; }
.is-inline { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.is-inline .db-select { width: auto; }
.is-grow { flex: 1 1 200px; }
.is-section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; min-width: 0; }
.is-section__head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.is-section__head h3 { margin: 0; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--hw-muted); font-weight: 700; }
.is-link { font-size: 12.5px; font-weight: 650; color: var(--hw-accent); padding: 3px 9px; border-radius: 7px; background: var(--hw-accent-soft); }
.is-desc { font-size: 14px; line-height: 1.6; }
.is-desc p { margin: 0 0 calc(1.6em * .65); }
/* The description saves itself; beside its heading, whether what is shown is saved. */
.is-save-state { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 600; color: var(--hw-muted); transition: color .2s ease-in-out; }
.is-save-state--saved { color: #187c58; }
.is-save-state--dirty { color: #a15c07; }
.is-save-state--failed { color: #c2362b; }
.is-desc a[href*="/issues?issue="] { font: 600 12px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; padding: 1px 6px; border-radius: 6px; background: #f0eafe; color: #6a2fd6; text-decoration: none; }
.is-subs, .is-convos, .is-events { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.is-subs { grid-template-columns: minmax(0, 1fr); }
.is-subs li { display: flex; align-items: center; gap: 6px; min-width: 0; }
.is-subs a { flex: 1; display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 11px; border: 1px solid var(--hw-card-edge); color: var(--hw-ink); min-width: 0; transition: border-color .18s ease-in-out, background .18s ease-in-out; }
.is-subs a:hover { border-color: var(--hw-accent-line); background: color-mix(in oklab, var(--hw-accent-soft) 40%, transparent); }
.is-subs .is-kindicon { width: 22px; height: 22px; border-radius: 7px; }
.is-subs__title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 560; font-size: 13px; }
.is-x { width: 28px; height: 28px; display: inline-grid; place-items: center; border-radius: 8px; border: 0; background: none; color: var(--hw-muted); cursor: pointer; transition: background .18s ease-in-out, color .18s ease-in-out; }
.is-x:hover:not(:disabled) { background: var(--hw-inner); color: var(--hw-ink); }
.is-x:disabled { opacity: .35; cursor: default; }
.is-x svg { transform: none; }
.is-strow__move .is-x:first-child svg { transform: rotate(180deg); }
.is-code { margin: 0; padding: 10px 12px; border-radius: 10px; background: var(--hw-inner); font: 500 12px/1.55 ui-monospace, SFMono-Regular, Menlo, monospace; white-space: pre-wrap; word-break: break-word; max-height: 280px; overflow: auto; }
.is-stack summary { cursor: pointer; font-size: 12.5px; font-weight: 600; color: var(--hw-muted); margin-bottom: 6px; }
.is-events li { display: grid; grid-template-columns: 90px minmax(0, 1fr) auto auto; gap: 10px; align-items: center; font-size: 12.5px; }
.is-convos li { display: flex; align-items: center; gap: 10px; }
.is-convos a { flex: 1; display: grid; gap: 2px; padding: 8px 10px; border-radius: 11px; border: 1px solid var(--hw-card-edge); color: var(--hw-ink); min-width: 0; }
.is-convos a span { color: var(--hw-muted); font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.is-actions .db-btn--primary svg { flex: none; }
.is-addsub, .is-more { position: relative; }
.is-addsub > summary, .is-more > summary, .is-subadd__find > summary { list-style: none; cursor: pointer; }
.is-addsub > summary::-webkit-details-marker, .is-more > summary::-webkit-details-marker, .is-subadd__find > summary::-webkit-details-marker { display: none; }
.is-more__btn { padding-left: 10px; padding-right: 10px; }
.is-menu { top: calc(100% + 8px); padding: 6px; gap: 2px; width: min(330px, calc(100vw - 40px)); animation: is-pop .2s cubic-bezier(.22,.61,.36,1) both; }
.is-more .is-menu { right: 0; }
.is-addsub .is-menu { left: 0; }
/* In the panel, which scrolls, a menu is placed on the page (client/issues.ts). */
.is-menu--placed { position: fixed; z-index: 60; }
@keyframes is-pop { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
.is-menu__row { margin: 0; }
.is-menu__sep { display: block; height: 1px; margin: 4px 8px; background: var(--hw-line); }
.is-menu__item--delete > svg, .is-menu__item--delete strong { color: var(--hw-bad); }
.is-delete { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.is-delete__subs { display: inline-flex; align-items: center; gap: 7px; font-size: 12.5px; color: var(--hw-ink); }
.is-menu__item { display: grid; grid-template-columns: 18px minmax(0, 1fr); gap: 4px 10px; align-items: start; width: 100%; padding: 9px 10px; border: 0; border-radius: 10px; background: none; color: var(--hw-ink); text-align: left; font: inherit; cursor: pointer; text-decoration: none; transition: background .16s ease-in-out; }
.is-menu__item:hover { background: color-mix(in oklab, var(--hw-accent-soft) 60%, transparent); }
.is-menu__item > svg { margin-top: 2px; color: var(--hw-muted); }
.is-menu__text { display: grid; gap: 1px; min-width: 0; }
.is-menu__text strong { font-size: 13px; font-weight: 620; }
.is-menu__text small { font-size: 12px; color: var(--hw-muted); }
.is-menu__item > form { grid-column: 2; margin-top: 6px; }
div.is-menu__item { cursor: default; }
div.is-menu__item:hover { background: none; }
.is-attach { display: flex; gap: 6px; align-items: center; margin: 0; }
.is-attach__find { position: relative; flex: 1; display: flex; align-items: center; }
.is-attach__find svg { position: absolute; left: 10px; color: var(--hw-muted); pointer-events: none; }
.is-attach__find .db-input { padding-left: 32px; }
.is-progress { height: 5px; border-radius: 99px; background: var(--hw-inner); overflow: hidden; }
.is-progress i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, color-mix(in oklab, var(--hw-accent) 65%, #fff), var(--hw-accent)); transition: width .4s ease-in-out; }
.is-subadd { display: flex; flex-wrap: wrap; gap: 6px; }
.is-subadd__btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; border-radius: 9px; font-size: 12.5px; font-weight: 600; color: var(--hw-muted); transition: background .16s ease-in-out, color .16s ease-in-out; }
.is-subadd__btn:hover { background: var(--hw-inner); color: var(--hw-ink); }
.is-subadd__find { flex-basis: 100%; }
.is-subadd__find:not([open]) { flex-basis: auto; }
.is-subadd__find[open] > summary { color: var(--hw-ink); }
.is-subadd__find .is-attach { margin-top: 6px; }

.is-row--sub > .is-issue { padding-left: 34px; position: relative; }
.is-row--sub > .is-issue::before { content: ''; position: absolute; left: 22px; top: 0; bottom: 50%; width: 9px; border-left: 1.5px solid var(--hw-card-edge); border-bottom: 1.5px solid var(--hw-card-edge); border-bottom-left-radius: 7px; }
.is-row--sub { background: color-mix(in oklab, var(--hw-inner) 35%, transparent); }
button.is-subcount { border: 0; cursor: pointer; font-family: inherit; }
button.is-subcount svg { transition: transform .2s ease-in-out; }
button.is-subcount[aria-expanded="true"] svg { transform: rotate(90deg); }
.is-row[draggable="true"] { cursor: grab; }
.is-table.is-dragging .is-row { cursor: grabbing; }
.is-row.is-row--dragging { background: color-mix(in oklab, var(--hw-accent-soft) 80%, transparent); }
.is-row.is-row--dragging > td { visibility: hidden; }
.is-row.drop-into > td { background: color-mix(in oklab, var(--hw-accent-soft) 85%, transparent); }

.is-new { display: grid; gap: 16px; max-width: 760px; }
.is-new__from { display: flex; align-items: center; gap: 8px; margin: 0; padding: 9px 12px; border-radius: 11px; background: var(--hw-accent-soft); color: var(--hw-deep-violet); font-size: 13px; font-weight: 600; }
.is-new__row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.is-new__foot { display: flex; justify-content: flex-end; gap: 8px; }
.is-kinds { border: 0; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.is-kinds legend { padding: 0; margin-bottom: 8px; }
.is-kindpick input { position: absolute; opacity: 0; pointer-events: none; }
.is-kindpick__box { display: grid; gap: 4px; padding: 12px; border-radius: 13px; border: 1px solid var(--hw-card-edge); cursor: pointer; transition: border-color .18s ease-in-out, background .18s ease-in-out, box-shadow .18s ease-in-out; }
.is-kindpick__box strong { font-size: 13.5px; }
.is-kindpick__box .db-muted { font-size: 12px; }
.is-kindpick input:checked + .is-kindpick__box { border-color: color-mix(in oklab, var(--hw-accent) 55%, var(--hw-card-edge)); background: color-mix(in oklab, var(--hw-accent-soft) 70%, var(--hw-surface)); box-shadow: 0 0 0 3px color-mix(in oklab, var(--hw-accent) 14%, transparent); }
.is-kindpick input:focus-visible + .is-kindpick__box { outline: 2px solid var(--hw-accent); outline-offset: 2px; }

.is-strows { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.is-strow { display: grid; grid-template-columns: minmax(140px, 1.4fr) minmax(90px, .8fr) auto minmax(130px, 1fr) minmax(130px, 1fr) auto; gap: 8px; align-items: center; }
.is-strow--new { grid-template-columns: minmax(0, 1fr); margin-top: 8px; }
.is-strow__closed { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; }
.is-strow__closed input { accent-color: var(--hw-accent); }
.is-strow__move { display: inline-flex; }
.is-people { list-style: none; margin: 0 0 10px; padding: 0; display: grid; gap: 8px; }
.is-person { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto auto; gap: 8px; align-items: center; }
.is-person--new { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto; }
.is-envrow { display: grid; gap: 4px; margin: 4px 0 14px; }
.is-envrow .is-status { margin: 2px 0; }
.is-steps { margin: 0; padding-left: 20px; display: grid; gap: 6px; font-size: 13.5px; line-height: 1.5; }
.is-steps code { font-size: 12px; padding: 1px 6px; border-radius: 6px; background: var(--hw-inner); }
.is-convbox__actions { display: grid; gap: 8px; margin-top: 10px; }

.hw-mentions { position: absolute; z-index: 80; list-style: none; margin: 0; padding: 5px; max-width: 420px; border-radius: 12px; background: var(--hw-surface); border: 1px solid var(--hw-card-edge); box-shadow: 0 2px 4px #2c1d4a14, 0 20px 40px -20px #2a1a4d80; animation: is-pop .16s ease-out both; }
@keyframes is-pop { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
.hw-mentions li { display: flex; align-items: center; gap: 8px; padding: 7px 9px; border-radius: 8px; font-size: 13px; cursor: pointer; }
.hw-mentions li span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hw-mentions li[aria-selected='true'], .hw-mentions li:hover { background: var(--hw-accent-soft); }

@media (prefers-color-scheme: dark) {
  ${DARK} .is-status--red, ${DARK} .is-back { background: #3d1f22; color: #ff9a8f; }
  ${DARK} .is-status--purple, ${DARK} .is-kind--feature, ${DARK} .is-kindicon--feature, ${DARK} .is-key--chip, ${DARK} .is-subcount, ${DARK} .is-desc a[href*="/issues?issue="] { background: #2f2550; color: #c9b3ff; }
  ${DARK} .is-status--blue { background: #1d2a48; color: #9db8ff; }
  ${DARK} .is-status--orange, ${DARK} .is-kind--bug, ${DARK} .is-kindicon--bug { background: #3a2d12; color: #f3c77a; }
  ${DARK} .is-status--green, ${DARK} .is-kind--task, ${DARK} .is-kindicon--task { background: #16352b; color: #7fd8b5; }
  ${DARK} .is-status--pink { background: #3d1f30; color: #ff9ccc; }
  ${DARK} .is-status--teal { background: #123532; color: #7fdcd2; }
  ${DARK} .is-key { color: #c9b3ff; }
  ${DARK} .is-col--closed .is-cardwrap:not(.is-cardwrap--carried) .is-card { background: color-mix(in srgb, var(--hw-surface) 70%, transparent); }
  ${DARK} .is-col--closed .is-card__title { color: #8f899f; text-decoration-color: #6f6982; }
  ${DARK} .is-col--closed .is-done[aria-pressed="true"] { background: #5d576e; border-color: #5d576e; }
  ${DARK} .is-desc a[href^="#person-"] { background: #1b2c48; color: #7cb4ff; }
  ${DARK} .hw-hl__back mark.hw-hl__ref { background: #2f2550; box-shadow: 0 0 0 2px #2f2550; color: #c9b3ff; }
  ${DARK} .hw-hl__back mark.hw-hl__tag { background: #1b2c48; box-shadow: 0 0 0 2px #1b2c48; color: #7cb4ff; }
  ${DARK} .is-status--yellow { background: #393113; color: #f0d36a; }
  ${DARK} .is-status--indigo { background: #23244d; color: #b0b2ff; }
  ${DARK} .is-status--cyan { background: #123440; color: #7fd3ec; }
  ${DARK} .is-status--slate { background: #262d36; color: #b5c0cd; }
  ${DARK} .is-role--done { background: #16352b; color: #7fd8b5; }
  ${DARK} .is-role--working { background: #1d2a48; color: #9db8ff; }
}
/* Where the list would be left too narrow, the panel covers it from the right. */
.is-page--cover { grid-template-columns: minmax(0, 1fr); }
.is-page--cover .is-panel { position: fixed; inset: 0 0 0 auto; width: var(--is-panel-w, 440px); max-width: 100vw; max-height: none; top: 0; border-radius: 0; z-index: 70; }
@media (max-width: 1100px) {
  .is-page--panel { grid-template-columns: minmax(0, 1fr); }
  .is-panel { position: fixed; inset: 0 0 0 auto; width: min(var(--is-panel-w, 440px), 100vw); max-height: none; top: 0; border-radius: 0; z-index: 70; }
}
@media (max-width: 760px) { .is-panel, .is-page--cover .is-panel { width: 100vw; } .is-grip { display: none; } }
@media (max-width: 760px) {
  .is-board { grid-auto-columns: minmax(78vw, 1fr); }
  .is-new__row, .is-kinds { grid-template-columns: minmax(0, 1fr); }
  .is-strow, .is-person, .is-person--new { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .is-col-page { display: none; }
  .is-toolbar .db-search { max-width: none; }
}
/* Board columns, for those who set up Issues: renamed in place, recolored, dragged to a new spot. */
.is-dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: #8b87a0; flex: none; }
.is-dot--red { background: #e5484d; } .is-dot--purple { background: #7a3beb; } .is-dot--blue { background: #2563eb; } .is-dot--orange { background: #d97706; } .is-dot--green { background: #16a34a; } .is-dot--gray { background: #8b87a0; } .is-dot--pink { background: #d6409f; } .is-dot--teal { background: #12a594; }
.is-dot--yellow { background: #c9a200; } .is-dot--indigo { background: #4f46e5; } .is-dot--cyan { background: #0891b2; } .is-dot--slate { background: #64748b; }
.is-col__head--edit { gap: 4px; padding: 0; cursor: grab; }
.is-col__head--edit:active { cursor: grabbing; }
.is-col__dot { width: 26px; height: 26px; padding: 0; border: 0; border-radius: 8px; background: transparent; display: inline-flex; align-items: center; justify-content: center; flex: none; cursor: pointer; transition: background .16s ease-in-out; }
.is-col__dot:hover { background: color-mix(in srgb, var(--c) 12%, var(--hw-surface, #fff)); }
.is-col__name { flex: 1; min-width: 0; height: 28px; padding: 0 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border: 0; border-radius: 8px; background: transparent; font: inherit; font-size: 13px; font-weight: 650; line-height: 28px; color: var(--hw-ink); cursor: grab; transition: background .16s ease-in-out, box-shadow .16s ease-in-out; }
strong.is-col__name:hover { background: color-mix(in srgb, var(--c) 9%, var(--hw-surface, #fff)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 26%, transparent); }
strong.is-col__name:focus-visible { outline: none; box-shadow: inset 0 0 0 1px var(--c); }
input.is-col__name { cursor: text; background: var(--hw-surface, #fff); box-shadow: inset 0 0 0 1px var(--c), 0 0 0 3px color-mix(in srgb, var(--c) 16%, transparent); outline: none; }
.is-col__head--edit .is-col__count { padding: 0 4px; }
.is-colmenu { position: relative; }
.is-col__more { list-style: none; width: 26px; height: 26px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; color: var(--hw-muted); cursor: pointer; opacity: .55; transition: opacity .16s ease-in-out, background .16s ease-in-out; }
.is-col__more::-webkit-details-marker { display: none; }
.is-col:hover .is-col__more, .is-col__more:focus-visible, .is-colmenu[open] .is-col__more { opacity: 1; }
.is-col__more:hover { background: color-mix(in srgb, var(--c) 12%, var(--hw-surface, #fff)); color: var(--hw-ink); }
.is-colmenu .is-menu { width: 220px; }
.is-colmenu__item { align-items: center; }
.is-colmenu__item > svg, .is-colmenu__item > .is-flip { margin-top: 0; color: var(--hw-muted); }
.is-colmenu__item.is-armed { background: #fde7e4; }
.is-colmenu__item.is-armed strong { color: #b23a2c; }
.is-colmenu__label { padding: 6px 10px 0; font-size: 11.5px; font-weight: 600; color: var(--hw-muted); }
.is-colors { display: grid; grid-template-columns: repeat(6, max-content); gap: 4px; padding: 4px 6px 6px; }
.is-colors button { padding: 6px; border: 0; border-radius: 8px; background: transparent; cursor: pointer; display: flex; transition: background .16s ease-in-out; }
.is-colors button:hover, .is-colors button.is-on { background: var(--hw-inner); }
.is-colors .is-dot { width: 13px; height: 13px; }
.is-flip { display: inline-flex; transform: scaleX(-1); }
/* A carried column leaves a soft slot in its own shade; the others glide aside around it. */
.is-col.is-col--moving, .is-col.is-col--moving:hover { background: color-mix(in srgb, var(--c) 12%, transparent); box-shadow: inset 0 1px 6px color-mix(in srgb, var(--c) 22%, transparent); }
.is-col.is-col--moving > * { visibility: hidden; }
.is-board--carrying-col .is-col * { pointer-events: none; }
/* The New issue tile: greyed out at the foot of the column, kept in view while its cards scroll. */
.is-col__new { position: sticky; bottom: 0; z-index: 2; display: flex; align-items: center; gap: 7px; width: 100%; height: 40px; padding: 0 12px; border: 1px dashed color-mix(in srgb, var(--c) 30%, var(--hw-card-edge)); border-radius: 12px; background: color-mix(in srgb, var(--c) 5%, var(--hw-ground)); color: var(--hw-muted); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; transition: color .18s ease-in-out, background .18s ease-in-out, border-color .18s ease-in-out; }
.is-col__new[hidden], .is-col__quick[hidden] { display: none; }
.is-col__new svg { flex: none; }
.is-col__new:hover, .is-col__new:focus-visible { color: var(--hw-ink); border-style: solid; border-color: color-mix(in srgb, var(--c) 40%, transparent); background: color-mix(in srgb, var(--c) 11%, var(--hw-ground)); outline: none; }
.is-col__quick { position: sticky; bottom: 0; z-index: 2; display: grid; gap: 8px; padding: 10px; border-radius: 12px; background: var(--hw-surface); box-shadow: 0 0 0 1px color-mix(in srgb, var(--c) 34%, transparent), 0 10px 22px -14px #2a1a4d59; animation: is-quick-in .2s cubic-bezier(.2,.7,.25,1); }
.is-col__quick textarea { width: 100%; min-height: 44px; resize: none; border: 0; padding: 2px; background: transparent; font: inherit; font-size: 13.5px; font-weight: 600; line-height: 1.4; color: var(--hw-ink); outline: none; }
.is-col__quickfoot { display: flex; align-items: center; gap: 6px; }
.is-col__quickx { width: 28px; height: 28px; padding: 0; border: 0; border-radius: 8px; background: transparent; color: var(--hw-muted); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.is-col__quickx:hover { background: color-mix(in srgb, var(--c) 12%, var(--hw-surface, #fff)); color: var(--hw-ink); }
@keyframes is-quick-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.is-col-add { align-self: start; display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-width: 150px; height: 46px; padding: 0 16px; border: 1px dashed color-mix(in oklab, var(--hw-accent) 30%, var(--hw-card-edge)); border-radius: 16px; background: transparent; color: var(--hw-muted); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; transition: background .18s ease-in-out, color .18s ease-in-out, border-color .18s ease-in-out; }
.is-col-add:hover { background: var(--hw-accent-soft); color: var(--hw-accent); border-color: color-mix(in oklab, var(--hw-accent) 55%, transparent); }
/* The title row's tools, one line on phones too: the title, icon-only List/Board, Filter and Search,
   then the settings gear and New issue at the far right. The tools join the header's own row, and
   the search field slides open beneath it, pushing the issues down. */
.db-top:has(.is-tools) { flex-wrap: wrap; gap: 0 8px; }
.db-top:has(.is-tools) > div:first-child { margin-inline-end: 6px; }
.db-top:has(.is-tools) .db-top__actions, .is-tools { display: contents; }
.is-grow { flex: 1 1 0; }
.is-views a { width: 34px; justify-content: center; padding-inline: 0; }
.is-tool { position: relative; width: 36px; height: 36px; padding: 0; justify-content: center; }
.is-gear, .is-newbtn { height: 36px; }
.is-tool[aria-expanded="true"] { color: var(--hw-accent); background: var(--hw-accent-soft); }
.is-filter .is-tool .is-filter__n { position: absolute; top: -6px; right: -6px; box-shadow: 0 0 0 2px var(--hw-ground); }
.is-searchbar { order: 10; flex: 0 0 100%; display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows .3s ease-in-out, opacity .24s ease-in-out; }
.is-searchbar--open { grid-template-rows: 1fr; opacity: 1; }
.is-searchbar > div { overflow: hidden; min-height: 0; }
.is-search { margin: 12px 2px 2px; max-width: 560px; transform: translateY(-6px); transition: transform .3s ease-in-out; }
.is-searchbar--open .is-search { transform: none; }
.is-search label { position: relative; display: flex; align-items: center; }
.is-search svg { position: absolute; left: 12px; color: var(--hw-muted); pointer-events: none; }
.is-search .db-input { width: 100%; padding: 9px 12px 9px 34px; font-size: 13.5px; background: var(--hw-surface); border: 1px solid var(--hw-card-edge); box-shadow: 0 1px 2px #2c1d4a0a; }
@media (prefers-reduced-motion: reduce) { .is-searchbar, .is-search { transition: none; } }
.is-filter > summary { display: inline-flex; align-items: center; gap: 6px; }
.is-filter--on { color: var(--hw-accent); }
.is-filter__n { min-width: 18px; height: 18px; padding: 0 5px; border-radius: 99px; background: var(--hw-accent); color: #fff; font-size: 11px; font-weight: 700; display: inline-grid; place-items: center; }
.is-filtermenu { right: 0; width: 280px; gap: 8px; padding: 12px; }
.is-filtermenu label { display: grid; gap: 4px; font-size: 12px; font-weight: 600; color: var(--hw-muted); }
.is-filtermenu .db-select { width: 100%; padding-top: 7px; padding-bottom: 7px; font-size: 13px; }
.is-gear { width: 36px; height: 36px; display: inline-grid; place-items: center; border-radius: 10px; color: var(--hw-muted); transition: background .18s ease-in-out, color .18s ease-in-out; }
.is-gear:hover { background: var(--hw-inner); color: var(--hw-ink); }
.is-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.is-chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 8px 4px 10px; border-radius: 99px; background: var(--hw-accent-soft); color: var(--hw-deep-violet, #6a2fd6); font-size: 12px; font-weight: 600; text-decoration: none; transition: background .16s ease-in-out; }
.is-chip:hover { background: color-mix(in oklab, var(--hw-accent) 18%, var(--hw-surface)); }
.is-chip--clear { background: transparent; color: var(--hw-muted); padding-right: 10px; }

/* Column roles: Completed (checked-off issues land there) and Working (copied for a coding agent). */
.is-role { padding: 1px 7px; border-radius: 99px; font-size: 10.5px; font-weight: 700; letter-spacing: .02em; white-space: nowrap; }
.is-role--done { background: #e3f6ec; color: #187c58; }
.is-role--working { background: #e7efff; color: #2756c5; }
.is-roles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 12px; }

/* Each column scrolls on its own, so the board fills the window and the page stays still. */
.is-page--board .is-board { height: calc(100vh - var(--board-top, 260px) - 20px); min-height: 360px; }
.is-page--board .is-col { grid-template-rows: auto minmax(0, 1fr); min-height: 0; }
.is-page--board .is-col__cards { min-height: 0; overflow-y: auto; align-content: start; padding: 2px; margin: -2px; scrollbar-width: thin; scrollbar-color: transparent transparent; }
.is-page--board .is-col:hover .is-col__cards { scrollbar-color: color-mix(in srgb, var(--c) 45%, transparent) transparent; }
.is-col__cards::-webkit-scrollbar { width: 8px; }
.is-col__cards::-webkit-scrollbar-thumb { background: transparent; border-radius: 8px; }
.is-col:hover .is-col__cards::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--c) 45%, transparent); }
.is-cardwrap { position: relative; transition: opacity .3s ease-in-out, transform .3s ease-in-out; }
.is-cardwrap--leaving { opacity: .35; transform: scale(.98); }
.is-cardwrap .is-card { padding-right: 40px; }
/* A card's sub-issues: a tray under the card, folded behind a count. */
.is-card__subtoggle { display: flex; align-items: center; gap: 5px; width: calc(100% - 16px); margin: -4px 8px 0; padding: 6px 10px 5px; border: 0; border-radius: 0 0 10px 10px; background: color-mix(in srgb, var(--c) 8%, var(--hw-surface)); color: var(--hw-muted); font: inherit; font-size: 11.5px; font-weight: 600; cursor: pointer; transition: color .16s ease-in-out, background .16s ease-in-out; }
.is-card__subtoggle:hover { color: var(--hw-ink); background: color-mix(in srgb, var(--c) 13%, var(--hw-surface)); }
.is-card__subtoggle svg:last-child { margin-left: auto; transition: transform .2s ease-in-out; }
.is-card__subtoggle[aria-expanded="true"] svg:last-child { transform: rotate(180deg); }
.is-card__subs { display: grid; gap: 4px; margin: 0 8px; padding: 6px; border-radius: 0 0 10px 10px; background: color-mix(in srgb, var(--c) 8%, var(--hw-surface)); animation: is-quick-in .2s cubic-bezier(.2,.7,.25,1); }
.is-card__subs[hidden] { display: none; }
.is-card__subtoggle[aria-expanded="true"] { border-radius: 0; }
.is-card__sub { display: flex; align-items: center; gap: 7px; min-width: 0; padding: 5px 7px; border-radius: 8px; background: var(--hw-surface); color: var(--hw-ink); font-size: 12.5px; font-weight: 550; text-decoration: none; cursor: grab; transition: background .16s ease-in-out, opacity .16s ease-in-out; }
.is-card__sub:hover { background: color-mix(in srgb, var(--c) 6%, var(--hw-surface)); }
.is-card__sub .is-dot { width: 8px; height: 8px; }
.is-card__sub .is-key { flex: none; font-size: 10.5px; }
.is-card__subt { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.is-card__sub--done .is-card__subt { color: var(--hw-muted); text-decoration: line-through; }
.is-card__sub--lifted { opacity: .35; }
/* Held over the middle of a card: it will go in as a sub-issue. */
.is-cardwrap--wait::after { content: ""; position: absolute; inset: -3px; border-radius: 15px; pointer-events: none; box-shadow: 0 0 0 2px color-mix(in srgb, var(--c) 55%, transparent); animation: is-nest-wait 1s ease-in-out both; }
@keyframes is-nest-wait { 0% { opacity: 0; transform: scale(.98); } 35% { opacity: .9; transform: scale(1.015); } 65% { opacity: .45; transform: scale(1); } 100% { opacity: 1; transform: scale(1.02); } }
.is-cardwrap--into .is-card { box-shadow: 0 0 0 2px color-mix(in srgb, var(--c) 55%, transparent), 0 14px 28px -16px color-mix(in srgb, var(--c) 70%, #2a1a4d); transform: scale(1.02); }
.is-done-form { position: absolute; top: 10px; right: 10px; margin: 0; }
.is-done { width: 22px; height: 22px; padding: 0; border-radius: 50%; border: 1.5px solid color-mix(in oklab, var(--hw-ink) 26%, transparent); background: var(--hw-surface); color: transparent; display: grid; place-items: center; cursor: pointer; transition: background .18s ease-in-out, border-color .18s ease-in-out, color .18s ease-in-out; }
.is-done:hover { border-color: #16a34a; color: #16a34a; }
.is-done[aria-pressed="true"] { background: #16a34a; border-color: #16a34a; color: #fff; }
.is-cardwrap--done .is-card__title { color: var(--hw-muted); }
/* A closed column's cards step back: grey check, a light title with a grey line through it,
   grey badges. The look belongs to the column, so a card carried out of it is itself again. */
.is-col--closed .is-cardwrap:not(.is-cardwrap--carried) .is-card { background: color-mix(in srgb, var(--hw-surface) 72%, transparent); box-shadow: 0 1px 2px #2c1d4a0a; border-color: transparent; }
.is-col--closed .is-cardwrap:not(.is-cardwrap--carried) .is-card:hover { background: var(--hw-surface); }
.is-col--closed .is-card__title { font-weight: 450; color: #8a8599; text-decoration: line-through; text-decoration-color: #a8a3b6; text-decoration-thickness: 1.5px; }
.is-col--closed .is-card__top, .is-col--closed .is-card__foot { filter: grayscale(1); opacity: .6; }
.is-col--closed .is-done[aria-pressed="true"] { background: #b3aec0; border-color: #b3aec0; }
.is-col--closed .is-done[aria-pressed="true"]:hover { background: #9c97ab; border-color: #9c97ab; color: #fff; }
/* Someone tagged with @ in a description or comment. */
.is-desc a[href^="#person-"] { padding: 1px 5px; border-radius: 6px; background: #e7f0fe; color: #1d6fe0; font-weight: 600; white-space: nowrap; text-decoration: none; pointer-events: none; }
/* While typing: a known #ID is a purple chip and an @Name a blue tag, drawn on a copy of the
   text laid exactly over the box (whose own text is see-through; its caret and selection show). */
.hw-hl { position: relative; }
.hw-hl__back { position: absolute; z-index: 2; overflow: hidden; pointer-events: none; white-space: pre-wrap; overflow-wrap: break-word; color: var(--hw-ink); }
.hw-hl__back mark { border-radius: 5px; }
.hw-hl__back mark.hw-hl__ref { background: #f0eafe; box-shadow: 0 0 0 2px #f0eafe; color: #6a2fd6; }
.hw-hl__back mark.hw-hl__tag { background: #e7f0fe; box-shadow: 0 0 0 2px #e7f0fe; color: #1d6fe0; }
.hw-hl > textarea.hw-hl__field { position: relative; z-index: 1; color: transparent; caret-color: var(--hw-ink); }
textarea.hw-hl__field::placeholder { color: var(--hw-muted); }
textarea.hw-hl__field::selection { color: transparent; background: color-mix(in oklab, var(--hw-accent) 26%, transparent); }

/* The panel's resize grip, on its left edge (the panel is sticky, or fixed where it covers). */
.is-grip { position: absolute; left: 0; top: 0; bottom: 0; width: 8px; cursor: col-resize; z-index: 2; }
.is-grip::after { content: ''; position: absolute; left: 2px; top: 50%; width: 4px; height: 44px; margin-top: -22px; border-radius: 4px; background: var(--hw-card-edge); opacity: 0; transition: opacity .18s ease-in-out, background .18s ease-in-out; }
.is-panel:hover .is-grip::after, .is-grip:focus-visible::after { opacity: 1; }
.is-grip:hover::after, .is-resizing .is-grip::after { background: var(--hw-accent); opacity: 1; }
.is-grip:focus-visible { outline: none; }
[data-issue-status].is-moved { animation: is-moved 1.1s ease-in-out; }
@keyframes is-moved { 0% { background: transparent; } 25% { background: color-mix(in oklab, #2563eb 16%, var(--hw-surface)); } 100% { background: transparent; } }
.is-ignore { margin: 0; }

/* Comments and History. */
.is-comment-box { display: grid; gap: 8px; margin: 0; }
.is-comment-box .db-textarea { min-height: 76px; }
.is-comment-box__foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.is-comment-as { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--hw-muted); }
.is-comment-as .db-select { width: auto; padding: 5px 28px 5px 9px; font-size: 12.5px; }
.is-section__head--hist { margin-top: 6px; }
.is-history { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; position: relative; }
.is-hist { display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 10px; align-items: start; padding: 6px 0; }
.is-hist__avatar { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: linear-gradient(140deg, color-mix(in oklab, var(--hw-accent) 70%, #fff), var(--hw-accent)); color: #fff; font-size: 10px; font-weight: 700; }
.is-hist__dot { width: 8px; height: 8px; margin: 6px 9px; border-radius: 50%; background: color-mix(in oklab, var(--hw-ink) 22%, transparent); }
.is-hist__body { display: grid; gap: 3px; min-width: 0; font-size: 13px; }
.is-hist--change .is-hist__body { color: var(--hw-muted); grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-items: baseline; }
.is-hist--change strong { color: var(--hw-ink); font-weight: 600; }
.is-hist--change .is-small { white-space: nowrap; }
.is-hist__head { display: flex; align-items: center; gap: 8px; }
.is-hist__head .is-small { display: inline; }
.is-hist__menu { margin-left: auto; }
.is-hist__menu > summary { width: 24px; height: 24px; }
.is-hist__text { padding: 9px 12px; border-radius: 4px 12px 12px 12px; background: color-mix(in oklab, var(--hw-inner) 70%, var(--hw-surface)); font-size: 13.5px; }
.is-hist__text p:last-child { margin-bottom: 0; }
@media (max-width: 760px) { .db-top:has(.is-tools) { gap: 0 6px; padding-inline: 16px; } .is-views a { width: 30px; } .db-top:has(.is-tools) > div:first-child { margin-inline-end: 2px; } .is-newbtn { padding-inline: 11px; gap: 5px; } .is-newword { display: none; } .is-search { max-width: none; margin-top: 10px; } .is-roles { grid-template-columns: minmax(0, 1fr); } }
@media (prefers-reduced-motion: reduce) { .is-cardwrap, .is-page--easing, [data-issue-status].is-moved { transition: none; animation: none; } }
@media (prefers-reduced-motion: reduce) { .is-panel, .is-bulk, .hw-mentions, .is-card, .is-col { animation: none; transition: none; } .is-card:hover { transform: none; } .is-col__quick { animation: none; } }
`;
