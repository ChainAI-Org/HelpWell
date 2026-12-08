/**
 * Small live pictures of where the changelog and roadmap show, beside the settings that move
 * them: the public page, the widget's Updates tab, how people find out about a new entry, and
 * the roadmap's lanes. Each picture follows the settings as they change (`changelog-preview`
 * script): the script copies each setting onto the holder's `data-*` attributes and the styles
 * do the rest, so nothing is drawn twice.
 */

import type { Settings } from '@helpwell/core/settings';
import { html, type RawHtml, raw } from '@helpwell/ui';

/** The roadmap's fixed lanes, in order. */
export const ROADMAP_LANES = ['Under review', 'Planned', 'In progress', 'Shipped'] as const;

type Changelog = Settings['changelog'];

/** What the pictures start from: the saved settings. */
function state(changelog: Changelog): string {
  return [
    `data-public="${changelog.publicPage ? 'on' : 'off'}"`,
    `data-widget="${changelog.widgetTab ? 'on' : 'off'}"`,
    `data-notify="${changelog.notification}"`,
    `data-group="${changelog.groupBy}"`,
    `data-roadmap="${changelog.roadmap.enabled ? 'on' : 'off'}"`,
    `data-submit="${changelog.roadmap.whoCanSubmit}"`,
  ].join(' ');
}

/** One entry in a picture: its version or month, a category and a few lines. */
const entry = (version: string, month: string, tag: string) =>
  html`<div class="clp-entry"><span class="clp-when"><b class="clp-v">${version}</b><b class="clp-m">${month}</b></span><span class="clp-tag">${tag}</span><i class="clp-line w80"></i><i class="clp-line w60"></i></div>`;

const off = html`<span class="clp-off">Off</span>`;

/** The public page, the widget tab and how people find out, side by side. */
export function changelogPreview(changelog: Changelog): RawHtml {
  return html`<div class="clp" data-cl-preview ${raw(state(changelog))} aria-hidden="true">
  <figure class="clp-scene clp-public">
    <div class="clp-browser">
      <div class="clp-bar"><i></i><i></i><i></i><span>/changelog</span><b class="clp-rss">RSS</b></div>
      <div class="clp-page"><strong>What’s new</strong>${entry('v2.4', 'December', 'New')}${entry('v2.3', 'November', 'Fixed')}</div>
    </div>
    ${off}
    <figcaption><b>Public page</b><span>Its own address, with an RSS feed.</span></figcaption>
  </figure>
  <figure class="clp-scene clp-widget">
    <div class="clp-panel">
      <div class="clp-tabs"><span>Home</span><span>Messages</span><span class="on">Updates<i class="clp-dot"></i></span></div>
      ${entry('v2.4', 'December', 'New')}${entry('v2.3', 'November', 'Improved')}
    </div>
    ${off}
    <figcaption><b>Widget tab</b><span>An Updates tab inside the chat widget.</span></figcaption>
  </figure>
  <figure class="clp-scene clp-notify">
    <div class="clp-app">
      <i class="clp-line w40"></i><i class="clp-line w70"></i><i class="clp-line w55"></i>
      <div class="clp-embed">${entry('v2.4', 'December', 'New')}</div>
      <div class="clp-shade"></div>
      <div class="clp-drawer">${entry('v2.4', 'December', 'New')}${entry('v2.3', 'November', 'Fixed')}</div>
      <div class="clp-modal"><strong>What’s new</strong>${entry('v2.4', 'December', 'New')}</div>
      <div class="clp-popup">${entry('v2.4', 'December', 'New')}</div>
      <span class="clp-launcher"><i class="clp-dot"></i></span>
    </div>
    <figcaption><b>How people find out</b>
      <span data-for="badge">A dot on the launcher until they open Updates.</span>
      <span data-for="drawer">A drawer slides in from the side with the latest entries.</span>
      <span data-for="modal">A window opens over the page with the newest entry.</span>
      <span data-for="popup">A small card pops up beside the launcher.</span>
      <span data-for="embed">The feed sits inside a page of your app.</span>
      <span data-for="none">Nothing appears; people find updates themselves.</span>
    </figcaption>
  </figure>
</div>`;
}

/** The roadmap's four lanes, with votes and who may suggest an idea. */
export function roadmapPreview(changelog: Changelog): RawHtml {
  const cards = [2, 2, 1, 2];
  return html`<div class="clp clp-roadmap" data-cl-preview ${raw(state(changelog))} aria-hidden="true">
  <div class="clp-lanes">${ROADMAP_LANES.map(
    (lane, i) =>
      html`<div class="clp-lane"><b>${lane}</b>${Array.from(
        { length: cards[i]! },
        (_, n) =>
          html`<div class="clp-card"><i class="clp-line ${n ? 'w60' : 'w80'}"></i><span class="clp-vote">▲ ${String(24 - i * 5 - n * 3)}</span></div>`,
      )}</div>`,
  )}</div>
  <div class="clp-suggest"><span data-for="anyone">Suggest an idea</span><span data-for="identified">Sign in to suggest an idea</span></div>
  ${off}
  <p class="clp-note">Four lanes: ${ROADMAP_LANES.join(', ')}. People vote on what they want next.</p>
</div>`;
}
