/** Styles for the HelpWell Cloud previews (cloud-offers.ts), in every dashboard page. */
export const CLOUD_STYLES = `
/* HelpWell Cloud previews: the rail group, the preview pages and the cards (cloud-offers.ts). */
.db-cloudgroup { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.db-cloudgroup__up { font-size: 12px; font-weight: 650; color: var(--hw-accent); padding: 2px 8px; border-radius: 99px; background: color-mix(in srgb, var(--hw-accent) 10%, transparent); transition: background 160ms ease-out; }
.db-cloudgroup__up:hover { background: color-mix(in srgb, var(--hw-accent) 18%, transparent); }
.db-nav--cloud { color: var(--hw-muted); }
.db-nav--cloud svg { opacity: .7; }
.db-nav__lock { margin-inline-start: auto; display: inline-flex; color: var(--hw-muted); opacity: .75; }
.db-nav__lock svg { width: 13px; height: 13px; }

.db-cloud { display: grid; gap: 22px; grid-template-columns: minmax(0, 1fr); }
.db-cloud__hero {
  display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 32px; align-items: center;
  padding: 34px; border-radius: 22px; position: relative; overflow: hidden;
  background:
    radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, var(--hw-accent) 20%, transparent), transparent 60%),
    radial-gradient(80% 80% at 0% 100%, color-mix(in srgb, #F6B87A 16%, transparent), transparent 65%),
    var(--hw-surface);
  box-shadow: 0 1px 0 rgba(255,255,255,.6) inset, 0 18px 50px -24px rgba(60,30,120,.35), 0 2px 6px rgba(23,20,37,.06);
  animation: db-cloudin 420ms cubic-bezier(.22,1,.36,1) both;
}
@keyframes db-cloudin { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
@media (prefers-reduced-motion: reduce) { .db-cloud__hero, .db-cloud__shot { animation: none; } }
.db-cloud__chip { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: var(--hw-deep-violet, #6A2FD6); background: color-mix(in srgb, var(--hw-accent) 12%, var(--hw-surface)); padding: 4px 10px; border-radius: 99px; }
.db-cloud__title { font-size: 28px; line-height: 1.15; letter-spacing: -.02em; margin: 14px 0 10px; font-weight: 700; }
.db-cloud__lead { font-size: 15px; color: var(--hw-ink2); margin: 0 0 16px; }
.db-cloud__points { list-style: none; margin: 0 0 22px; padding: 0; display: grid; gap: 9px; }
.db-cloud__points li { display: flex; gap: 10px; align-items: flex-start; font-size: 14px; }
.db-cloud__points svg { flex: none; margin-top: 2px; color: var(--hw-accent); stroke-width: 2.4; }
.db-cloud__actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.db-cloud__go svg { transition: transform 180ms ease-out; }
.db-cloud__go:hover svg { transform: translateX(2px); }
.db-cloud__fine { margin: 16px 0 0; font-size: 12.5px; color: var(--hw-muted); }
.db-cloud__fine code { font-size: 12px; background: var(--hw-control); padding: 1px 6px; border-radius: 6px; }
.db-cloud__shot { margin: 0; animation: db-cloudin 560ms 80ms cubic-bezier(.22,1,.36,1) both; }
.db-cloud__shot img { display: block; width: 100%; height: auto; border-radius: 14px; box-shadow: 0 30px 60px -30px rgba(40,20,90,.45), 0 4px 14px rgba(23,20,37,.08); transform: perspective(1400px) rotateY(-3deg); transform-origin: left center; transition: transform 420ms cubic-bezier(.22,1,.36,1); }
.db-cloud__shot:hover img { transform: none; }
.db-cloud__more { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
.db-cloud__tile { display: flex; gap: 12px; align-items: flex-start; padding: 14px 16px; border-radius: 16px; background: var(--hw-surface); box-shadow: 0 1px 2px rgba(23,20,37,.05), 0 8px 24px -18px rgba(60,30,120,.3); transition: transform 200ms cubic-bezier(.22,1,.36,1), box-shadow 200ms ease-out; }
.db-cloud__tile:hover { transform: translateY(-2px); box-shadow: 0 2px 4px rgba(23,20,37,.06), 0 14px 30px -18px rgba(60,30,120,.4); }
.db-cloud__tile svg { flex: none; margin-top: 2px; color: var(--hw-accent); }
.db-cloud__tile strong { display: block; font-size: 14px; }
.db-cloud__tile span span { display: block; font-size: 12.5px; color: var(--hw-muted); }
.db-cloud__hide { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; font-size: 13px; }
.db-linkbtn { border: 0; background: none; padding: 0; font: inherit; font-weight: 600; color: var(--hw-ink2); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.db-linkbtn:hover { color: var(--hw-ink); }
@media (max-width: 860px) { .db-nav--cloud { display: none; } }
@media (max-width: 960px) {
  .db-cloud__hero { grid-template-columns: minmax(0, 1fr); padding: 22px; }
  .db-cloud__shot img { transform: none; }
  .db-cloud__title { font-size: 23px; }
}

.db-scene { border-radius: 14px; overflow: hidden; background: var(--hw-surface); box-shadow: 0 30px 60px -30px rgba(40,20,90,.45), 0 4px 14px rgba(23,20,37,.08); font-size: 13px; }
.db-scene__bar { display: flex; align-items: center; gap: 6px; padding: 10px 14px; background: color-mix(in srgb, var(--hw-ink) 4%, var(--hw-surface)); }
.db-scene__bar i { width: 9px; height: 9px; border-radius: 50%; background: color-mix(in srgb, var(--hw-ink) 16%, transparent); }
.db-scene__bar span { margin: 0 auto; font-size: 11.5px; color: var(--hw-muted); padding: 2px 14px; border-radius: 8px; background: var(--hw-surface); }
.db-scene__body { padding: 18px; display: grid; gap: 14px; background: linear-gradient(180deg, var(--hw-surface), color-mix(in srgb, var(--hw-accent) 4%, var(--hw-surface))); }
.db-scene__mail, .db-scene__reply { padding: 14px 16px; border-radius: 14px; background: color-mix(in srgb, var(--hw-ink) 3%, var(--hw-surface)); }
.db-scene__reply { background: color-mix(in srgb, var(--hw-accent) 9%, var(--hw-surface)); margin-inline-start: 28px; }
.db-scene__mail p, .db-scene__reply p { margin: 10px 0 0; color: var(--hw-ink2); }
.db-scene__from { display: flex; align-items: center; gap: 10px; }
.db-scene__from span, .db-scene__person span { display: grid; line-height: 1.25; }
.db-scene__from small, .db-scene__person small { color: var(--hw-muted); font-size: 11.5px; }
.db-scene__from em { margin-inline-start: auto; display: inline-flex; gap: 4px; align-items: center; font-style: normal; font-size: 11.5px; color: var(--hw-muted); }
.db-scene__av { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; font-size: 11px; color: #fff; background: hsl(var(--hue, 265) 55% 48%); flex: none; }
.db-scene__av--ai { background: var(--hw-accent); }
.db-scene__send { display: flex; gap: 14px; align-items: center; margin-top: 12px; font-size: 12px; color: var(--hw-muted); }
.db-scene__send b { margin-inline-start: auto; background: var(--hw-accent); color: #fff; padding: 5px 14px; border-radius: 9px; font-weight: 600; }
.db-scene__person { display: flex; align-items: center; gap: 12px; }
.db-scene__score { margin-inline-start: auto; font-style: normal; font-size: 12px; font-weight: 650; color: #1F7A4D; background: #E3F6EC; padding: 3px 10px; border-radius: 99px; }
.db-scene__facts { display: grid; grid-template-columns: auto 1fr; gap: 8px 18px; margin: 0; padding: 14px 16px; border-radius: 14px; background: color-mix(in srgb, var(--hw-ink) 3%, var(--hw-surface)); }
.db-scene__facts dt { color: var(--hw-muted); }
.db-scene__facts dd { margin: 0; text-align: end; font-weight: 600; }
.db-scene__meter { height: 8px; border-radius: 99px; background: color-mix(in srgb, var(--hw-ink) 7%, transparent); overflow: hidden; }
.db-scene__meter span { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, color-mix(in srgb, var(--hw-accent) 60%, #F6B87A), var(--hw-accent)); }

.db-cloudcard {
  position: relative; margin-top: 22px; max-width: 820px; box-sizing: border-box; display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px;
  padding: 26px 28px; border-radius: 20px;
  background:
    radial-gradient(90% 120% at 100% 0%, color-mix(in srgb, var(--hw-accent) 16%, transparent), transparent 60%),
    var(--hw-surface);
  box-shadow: 0 1px 2px rgba(23,20,37,.05), 0 16px 40px -26px rgba(60,30,120,.4);
}
.db-cloudcard h2 { margin: 0 0 6px; font-size: 18px; letter-spacing: -.01em; }
.db-cloudcard p { margin: 0 0 14px; color: var(--hw-ink2); }
.db-cloudcard__list { list-style: none; margin: 0 0 18px; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.db-cloudcard__list a { display: inline-flex; align-items: center; gap: 7px; padding: 6px 12px; border-radius: 99px; font-size: 13px; font-weight: 560; background: color-mix(in srgb, var(--hw-ink) 4%, var(--hw-surface)); transition: background 160ms ease-out; }
.db-cloudcard__list a:hover { background: color-mix(in srgb, var(--hw-accent) 12%, var(--hw-surface)); }
.db-cloudcard__list svg { color: var(--hw-accent); }
.db-cloudcard__side { padding-top: 18px; border-top: 1px dashed color-mix(in srgb, var(--hw-ink) 12%, transparent); }
.db-cloudcard__hint { font-size: 12.5px; color: var(--hw-muted) !important; margin: 4px 0 10px !important; }
.db-cloudcard__row { display: flex; gap: 8px; }
.db-cloudcard__row .db-input { flex: 1; min-width: 0; }
.db-cloudcard__error { font-size: 13px; color: var(--hw-ink) !important; font-weight: 600; margin: 0 0 8px !important; }
.db-cloudcard__done { display: flex; gap: 8px; align-items: center; font-weight: 600; color: var(--hw-ink) !important; }
.db-cloudcard__done svg { color: var(--hw-accent); }
.db-cloudcard__close { position: absolute; top: 10px; inset-inline-end: 10px; margin: 0; }
.db-cloudcard__close button { border: 0; background: none; color: var(--hw-muted); width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center; cursor: pointer; }
.db-cloudcard__close button:hover { background: var(--hw-control); color: var(--hw-ink); }
@media (max-width: 860px) { .db-cloudcard { grid-template-columns: minmax(0, 1fr); padding: 22px 18px; } .db-cloudcard__row { flex-wrap: wrap; } .db-cloudcard__row .db-btn { flex: 1 1 100%; justify-content: center; min-height: 44px; } }

.db-cloudset { display: flex; gap: 20px; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; }
.db-cloudset .db-cloud__actions { margin-top: 12px; }
.db-cloudset__toggle { margin: 0; }

.db-cloudnote { display: flex; gap: 12px; align-items: flex-start; padding: 16px; border-radius: 16px; background: color-mix(in srgb, var(--hw-accent) 8%, var(--hw-surface)); }
.db-cloudnote > svg { flex: none; color: var(--hw-accent); margin-top: 2px; }
.db-cloudnote strong { display: block; font-size: 13.5px; }
.db-cloudnote p { margin: 4px 0 8px; font-size: 13px; color: var(--hw-ink2); }
.db-cloudnote a { font-size: 13px; font-weight: 650; color: var(--hw-accent); }
`;
