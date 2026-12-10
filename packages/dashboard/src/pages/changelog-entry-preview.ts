/**
 * The changelog entry editor's Preview: the entry as customers will see it, before it is
 * published. Two pictures in one window: the public changelog page (in a browser frame, with the
 * help center's accent) and the widget's Updates tab (the card in the feed beside the opened
 * entry, with the widget's accent).
 *
 * The page draws the frame once, here; the `changelog-entry` script (client/changelog-entry.ts)
 * fills it from the form when the window opens and as the entry changes, and asks the dashboard
 * to render the body (`POST /changelog/_preview`) with the same Markdown renderer the help center
 * and the widget use, so what shows is what readers get.
 */

import type { Settings } from '@helpwell/core/settings';
import { html, icon, markdownBlockStyles, type RawHtml, raw, renderMarkdown } from '@helpwell/ui';
import { type DateOptions, formatDate } from '../components.js';
import { json } from '../respond.js';

/** What the pictures need from the settings. */
export interface ChangelogPreviewLook {
  productName: string;
  /** The help center's accent, for the public page. */
  siteAccent: string;
  /** The widget's accent, for the Updates tab. */
  widgetAccent: string;
  /** `date`: the date leads and the version follows it, as both readers draw it. */
  groupBy: 'version' | 'date';
  /** The date readers will see: the published date, or today for a draft. */
  dateLabel: string;
}

/** The look from the settings, with the date readers will see on this entry. */
export function changelogPreviewLook(
  settings: Settings,
  publishedAt: Date | string | null,
  dates: DateOptions,
): ChangelogPreviewLook {
  return {
    productName: settings.product.name,
    siteAccent: settings.helpCenter.theme.accent,
    widgetAccent: settings.widget.appearance.accent,
    groupBy: settings.changelog.groupBy,
    dateLabel: formatDate(publishedAt ?? new Date(), dates),
  };
}

/** The most a preview request may carry: far beyond any entry. */
const MAX_PREVIEW = 256 * 1024;

/**
 * POST `/changelog/_preview`: `{ markdown }` rendered as readers get it (`{ html }`). Nothing is
 * saved. The Cloud editor reads the same answer for where its images show.
 */
export async function changelogBodyPreview(request: Request): Promise<Response> {
  if (!(request.headers.get('content-type') ?? '').includes('application/json'))
    return json({ error: 'Send the Markdown as JSON.' }, 415);
  if (Number(request.headers.get('content-length') ?? 0) > MAX_PREVIEW)
    return json({ error: 'Too large to preview.' }, 413);
  const text = await request.text();
  if (text.length > MAX_PREVIEW) return json({ error: 'Too large to preview.' }, 413);
  let body: { markdown?: unknown };
  try {
    body = JSON.parse(text) as typeof body;
  } catch {
    return json({ error: 'Not JSON.' }, 400);
  }
  if (typeof body.markdown !== 'string') return json({ error: 'markdown is required.' }, 400);
  return json({ html: renderMarkdown(body.markdown).html });
}

const HEX = /^#[0-9a-f]{3,8}$/i;
const colour = (value: string, fallback: string) => (HEX.test(value) ? value : fallback);

const DEVICE = '<i></i><i></i><i></i>';

/** The Preview window, closed. Opened by the Preview button. */
export function changelogPreviewDialog(look: ChangelogPreviewLook): RawHtml {
  const style = `--clv-site:${colour(look.siteAccent, '#7A3BEB')};--clv-widget:${colour(look.widgetAccent, '#7A3BEB')}`;
  return html`<dialog class="clv" id="cl-preview" aria-labelledby="cl-preview-title" data-group="${look.groupBy}" data-date="${look.dateLabel}" style="${style}">
  <div class="clv__head">
    <h2 id="cl-preview-title">Preview</h2>
    <div class="clv__switch" role="tablist" aria-label="Where it shows">
      <button type="button" role="tab" id="clv-tab-page" aria-controls="clv-page" aria-selected="true" data-clv-tab="page">Changelog page</button>
      <button type="button" role="tab" id="clv-tab-widget" aria-controls="clv-widget" aria-selected="false" tabindex="-1" data-clv-tab="widget">Widget</button>
    </div>
    <button type="button" class="clv__close" data-clv-close aria-label="Close preview">${raw(icon('close', 18))}</button>
  </div>
  <div class="clv__stage">
    <section class="clv-pane" id="clv-page" role="tabpanel" aria-labelledby="clv-tab-page">
      <div class="clv-browser">
        <div class="clv-browser__bar">${raw(DEVICE)}<span data-clv-url>/changelog</span></div>
        <div class="clv-site">
          <nav class="clv-site__crumbs"><span>Changelog</span><span aria-hidden="true">/</span><span data-clv="title"></span></nav>
          <div class="clv-top" data-clv="top"></div>
          <h1 class="clv-site__title" data-clv="title"></h1>
          <div class="clv-body db-preview" data-clv="body"></div>
        </div>
      </div>
    </section>
    <section class="clv-pane" id="clv-widget" role="tabpanel" aria-labelledby="clv-tab-widget" hidden>
      <div class="clv-widgets">
        <figure class="clv-figure">
          <div class="clv-panel">
            <div class="clv-panel__head"><b>${look.productName}</b><span>What’s new</span></div>
            <div class="clv-panel__tabs"><span>Home</span><span>Messages</span><span class="on">Updates</span></div>
            <div class="clv-panel__body">
              <div class="clv-card">
                <div class="clv-top" data-clv="top-plain"><span class="clv-unread"></span></div>
                <p class="clv-card__title" data-clv="title"></p>
                <p class="clv-card__summary" data-clv="summary"></p>
                <div class="clv-card__tags" data-clv="tags"></div>
              </div>
              <div class="clv-ghost"><i></i><i></i><i></i></div>
              <div class="clv-ghost"><i></i><i></i></div>
            </div>
          </div>
          <figcaption>In the Updates tab</figcaption>
        </figure>
        <figure class="clv-figure">
          <div class="clv-panel">
            <div class="clv-panel__head clv-panel__head--back"><span>${raw(icon('back', 16))}</span><b>Updates</b></div>
            <div class="clv-panel__body clv-panel__body--article">
              <div class="clv-top" data-clv="top-plain"></div>
              <h1 class="clv-panel__title" data-clv="title"></h1>
              <div class="clv-body clv-body--widget db-preview" data-clv="body"></div>
            </div>
          </div>
          <figcaption>Opened</figcaption>
        </figure>
      </div>
    </section>
  </div>
</dialog>
${changelogPreviewStyles()}`;
}

function changelogPreviewStyles(): RawHtml {
  return raw(`<style>
.db-preview { font-size: 15px; line-height: 1.7; color: var(--hw-ink2); overflow-wrap: anywhere; }
.db-preview > :first-child { margin-top: 0; }
.db-preview h1, .db-preview h2, .db-preview h3, .db-preview h4 { color: var(--hw-ink); margin: 22px 0 8px; }
.db-preview h2 { font-size: 19px; } .db-preview h3 { font-size: 16.5px; } .db-preview h4 { font-size: 15px; }
.db-preview p, .db-preview ul, .db-preview ol, .db-preview pre, .db-preview blockquote { margin: 0 0 14px; }
.db-preview img, .db-preview video { display: block; max-width: 100%; height: auto; border-radius: 12px; margin-inline: auto; }
.db-preview pre { background: var(--hw-inner); padding: 12px 14px; border-radius: 12px; overflow-x: auto; }
.db-preview code { font-size: .9em; background: var(--hw-control); padding: 1px 5px; border-radius: 6px; }
.db-preview pre code { background: none; padding: 0; }
.db-preview table { border-collapse: collapse; width: 100%; font-size: 14px; }
.db-preview th, .db-preview td { padding: 8px 10px; text-align: start; border-bottom: 1px solid var(--hw-hairline); }
.db-preview .hc-anchor { display: none; }
${markdownBlockStyles('.db-preview')}

.clv { width: min(1080px, calc(100vw - 32px)); max-height: calc(100dvh - 40px); padding: 0; border: 0; border-radius: 22px;
  background: var(--hw-ground, #E9E5F2); color: var(--hw-ink);
  box-shadow: 0 1px 0 rgba(255,255,255,.6) inset, 0 30px 80px -20px rgba(23,20,37,.45), 0 12px 24px -12px rgba(23,20,37,.3);
  overflow: hidden; display: none; flex-direction: column; }
.clv[open] { display: flex; animation: clv-in .28s cubic-bezier(.22,.8,.3,1); }
.clv::backdrop { background: rgba(23,20,37,.42); backdrop-filter: blur(3px); animation: clv-fade .28s ease-in-out; }
@keyframes clv-in { from { opacity: 0; transform: translateY(14px) scale(.985); } to { opacity: 1; transform: none; } }
@keyframes clv-fade { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .clv[open], .clv::backdrop { animation: none; } }
.clv__head { display: flex; align-items: center; gap: 14px; padding: 14px 16px 14px 22px; }
.clv__head h2 { margin: 0; font-size: 17px; letter-spacing: -.01em; }
.clv__switch { display: inline-flex; padding: 3px; border-radius: 12px; background: rgba(23,20,37,.07); box-shadow: inset 0 1px 2px rgba(23,20,37,.08); margin-inline: auto; }
.clv__switch button { border: 0; background: none; font: inherit; font-size: 13.5px; font-weight: 600; color: var(--hw-muted); padding: 7px 14px; border-radius: 9px; cursor: pointer; transition: background .2s ease-in-out, color .2s ease-in-out, box-shadow .2s ease-in-out; }
.clv__switch button[aria-selected='true'] { background: var(--hw-surface, #fff); color: #6A2FD6; box-shadow: 0 1px 2px rgba(23,20,37,.12), 0 4px 10px -6px rgba(23,20,37,.25); }
.clv__switch button:focus-visible, .clv__close:focus-visible { outline: 2px solid var(--hw-accent); outline-offset: 2px; }
.clv__close { border: 0; background: none; color: var(--hw-muted); width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; cursor: pointer; transition: background .2s ease-in-out; }
.clv__close:hover { background: rgba(23,20,37,.07); color: var(--hw-ink); }
.clv__stage { overflow: auto; padding: 4px 22px 24px; min-height: 0;
  background-image: radial-gradient(rgba(23,20,37,.07) 1px, transparent 1.2px); background-size: 16px 16px; }
.clv-pane[hidden] { display: none; }
.clv-pane { animation: clv-pane .24s ease-in-out; }
@keyframes clv-pane { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

.clv-top { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 13px; color: var(--hw-muted); }
.clv-top:empty { display: none; }
.clv-tag { font-weight: 700; font-size: 12px; padding: 3px 9px; border-radius: 999px; color: var(--clv-accent); background: color-mix(in srgb, var(--clv-accent) 13%, transparent); }
.clv-chip { font-size: 12px; padding: 2px 9px; border-radius: 999px; background: rgba(23,20,37,.06); color: var(--hw-ink2); }

.clv-browser { --clv-accent: var(--clv-site); max-width: 860px; margin: 0 auto; border-radius: 16px; overflow: hidden; background: #fff;
  box-shadow: 0 0 0 1px rgba(23,20,37,.06), 0 24px 48px -24px rgba(23,20,37,.35), 0 6px 14px -8px rgba(23,20,37,.18); }
.clv-browser__bar { display: flex; align-items: center; gap: 6px; padding: 10px 14px; background: linear-gradient(#F7F5FB, #EFECF6); }
.clv-browser__bar i { width: 10px; height: 10px; border-radius: 50%; background: rgba(23,20,37,.16); }
.clv-browser__bar span { margin-inline-start: 10px; flex: 1; min-width: 0; font-size: 12.5px; color: var(--hw-muted); background: #fff; border-radius: 8px; padding: 4px 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; box-shadow: inset 0 1px 2px rgba(23,20,37,.08); }
.clv-site { padding: 26px clamp(18px, 6vw, 64px) 40px; color: #2B2640; --hw-ink: #171425; --hw-ink2: #3B3550; }
.clv-site__crumbs { display: flex; gap: 8px; font-size: 13px; color: #6B6580; margin-bottom: 14px; min-width: 0; }
.clv-site__crumbs span:first-child { color: var(--clv-site); font-weight: 600; }
.clv-site__crumbs span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.clv-site__title { font-size: clamp(24px, 3.4vw, 32px); line-height: 1.2; letter-spacing: -.02em; margin: 12px 0 18px; color: #171425; overflow-wrap: anywhere; }
.clv-site .clv-body a { color: var(--clv-site); }
.clv-empty { color: #8A84A0; font-style: italic; }

.clv-widgets { --clv-accent: var(--clv-widget); display: flex; justify-content: center; align-items: flex-start; gap: 28px; flex-wrap: wrap; }
.clv-figure { margin: 0; display: grid; gap: 10px; justify-items: center; }
.clv-figure figcaption { font-size: 12.5px; font-weight: 600; color: var(--hw-muted); }
.clv-panel { width: 360px; max-width: calc(100vw - 72px); height: 560px; border-radius: 20px; overflow: hidden; background: #FBFAFD; display: flex; flex-direction: column;
  box-shadow: 0 0 0 1px rgba(23,20,37,.06), 0 28px 50px -26px rgba(23,20,37,.45), 0 8px 16px -10px rgba(23,20,37,.2); }
.clv-panel__head { padding: 18px 18px 14px; color: #fff; display: grid; gap: 2px;
  background: radial-gradient(120% 140% at 0% 0%, color-mix(in srgb, var(--clv-widget) 70%, #fff) 0%, var(--clv-widget) 55%, color-mix(in srgb, var(--clv-widget) 75%, #000) 100%); }
.clv-panel__head b { font-size: 15.5px; } .clv-panel__head span { font-size: 13px; opacity: .85; }
.clv-panel__head--back { display: flex; align-items: center; gap: 10px; padding: 14px 16px; }
.clv-panel__head--back span { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 9px; background: rgba(255,255,255,.18); }
.clv-panel__tabs { display: flex; gap: 4px; padding: 8px 10px 0; background: #fff; border-bottom: 1px solid rgba(23,20,37,.07); font-size: 13px; color: #6B6580; }
.clv-panel__tabs span { padding: 8px 10px 9px; }
.clv-panel__tabs span.on { color: var(--clv-widget); font-weight: 700; box-shadow: inset 0 -2px 0 var(--clv-widget); }
.clv-panel__body { flex: 1; min-height: 0; overflow: auto; padding: 14px; display: grid; gap: 10px; align-content: start; }
.clv-panel__body--article { padding: 16px 18px 22px; display: block; background: #fff; }
.clv-card { background: #fff; border-radius: 14px; padding: 13px 14px; box-shadow: 0 1px 2px rgba(23,20,37,.08), 0 8px 18px -12px rgba(23,20,37,.25); }
.clv-card .clv-top { font-size: 12px; }
.clv-unread { width: 8px; height: 8px; border-radius: 50%; background: var(--clv-widget); }
.clv-card__title { margin: 8px 0 0; font-weight: 700; font-size: 14.5px; color: #171425; overflow-wrap: anywhere; }
.clv-card__summary { margin: 4px 0 0; font-size: 13.5px; color: #4E4864; line-height: 1.45; overflow-wrap: anywhere; }
.clv-card__summary:empty, .clv-card__tags:empty { display: none; }
.clv-card__tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.clv-ghost { background: #fff; border-radius: 14px; padding: 14px; display: grid; gap: 8px; opacity: .55; box-shadow: 0 1px 2px rgba(23,20,37,.06); }
.clv-ghost i { height: 8px; border-radius: 6px; background: rgba(23,20,37,.08); width: 70%; }
.clv-ghost i:first-child { width: 35%; } .clv-ghost i:last-child { width: 85%; }
.clv-panel__title { font-size: 19px; line-height: 1.25; margin: 10px 0 12px; color: #171425; overflow-wrap: anywhere; }
.clv-body--widget { font-size: 14px; line-height: 1.6; --hw-ink: #171425; --hw-ink2: #3B3550; }
.clv-body--widget h2 { font-size: 16px; } .clv-body--widget h3 { font-size: 15px; }
.clv-panel .clv-body a { color: var(--clv-widget); }

@media (max-width: 640px) {
  .clv { width: 100vw; max-width: 100vw; height: 100dvh; max-height: 100dvh; border-radius: 0; margin: 0; }
  .clv[open] { animation-name: clv-up; }
  @keyframes clv-up { from { transform: translateY(24px); opacity: 0; } to { transform: none; opacity: 1; } }
  .clv__head { flex-wrap: wrap; padding: 12px 12px 10px 16px; gap: 10px; }
  .clv__switch { order: 3; margin: 0; width: 100%; }
  .clv__switch button { flex: 1; }
  .clv__close { margin-inline-start: auto; }
  .clv__stage { padding: 4px 12px 20px; }
  .clv-site { padding: 20px 18px 30px; }
  .clv-panel { width: 100%; max-width: 100%; height: auto; min-height: 420px; }
  .clv-figure { width: 100%; }
  .clv-widgets { gap: 22px; }
}
</style>`);
}
