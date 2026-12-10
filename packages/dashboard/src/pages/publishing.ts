/**
 * Changelog and roadmap: screens where a human publishes something rather
 * than reviewing what the agent did. Engage, the third, is pages/engage.ts.
 */

import type { RoadmapVisibility } from '@helpwell/core/db';
import type { ChangelogPage, RoadmapBoard, RoadmapSummary } from '@helpwell/core/repos';
import { html, icon, join, type RawHtml, raw } from '@helpwell/ui';
import { clientScript } from '../client/index.js';
import {
  button,
  card,
  empty,
  field,
  formatDate,
  pill,
  select,
  textArea,
  textInput,
} from '../components.js';
import { byMode, managedContent } from '../content-mode.js';
import { can, type DashboardContext } from '../layout.js';
import { type ChangelogPreviewLook, changelogPreviewDialog } from './changelog-entry-preview.js';

/* ------------------------------------------------------------ changelog */

export function changelogAdminPage(context: DashboardContext, page: ChangelogPage): RawHtml {
  const base = `${context.basePath}/changelog`;

  return html`
<div class="db-toolbar">
  ${can(context, 'configure') ? button('Write an entry', { href: `${base}/new`, tone: 'primary', glyph: 'plus' }) : null}
  ${
    // The drafting command runs in a repo, beside the install's database.
    managedContent(context)
      ? null
      : html`<span class="db-muted" style="margin-inline-start:auto">
    Or run <code>helpwell changelog</code> to draft one from what you shipped.
  </span>`
  }
</div>

${
  page.items.length === 0
    ? empty(
        'changelog',
        'No entries yet',
        byMode(
          context,
          'Write one here, or let HelpWell draft it from your releases with `helpwell changelog`.',
          'Write one here. It goes live on your changelog as soon as you publish it.',
        ),
        can(context, 'configure')
          ? button('Write an entry', { href: `${base}/new`, tone: 'primary', glyph: 'plus' })
          : null,
      )
    : html`<div class="db-tablewrap">
  <table class="db-table">
    <thead><tr><th>Entry</th><th>Version</th><th>Status</th><th>Published</th><th>Tags</th></tr></thead>
    <tbody>
      ${join(
        page.items.map(
          (entry) => html`
      <tr>
        <td>
          <a href="${base}/${encodeURIComponent(entry.id)}">${entry.title}</a>
          ${
            entry.summary
              ? html`<div class="db-muted db-truncate" style="font-size:12.5px;margin-top:2px">${entry.summary}</div>`
              : null
          }
        </td>
        <td class="db-muted">${entry.version ?? '—'}</td>
        <td>${changelogStatusPill(entry.status)}</td>
        <td class="db-muted">${entry.publishedAt ? formatDate(entry.publishedAt, context) : '—'}</td>
        <td>${join(entry.tags.map((tag) => pill('neutral', tag)))}</td>
      </tr>`,
        ),
      )}
    </tbody>
  </table>
</div>`
}

${
  page.nextCursor
    ? html`<div style="margin-top:14px;text-align:center">${button('Older entries', {
        href: `${base}?cursor=${encodeURIComponent(page.nextCursor)}`,
      })}</div>`
    : null
}`;
}

function changelogStatusPill(status: string): RawHtml {
  if (status === 'published') return pill('good', 'Published');
  if (status === 'archived') return pill('neutral', 'Archived');
  return pill('warn', 'Draft');
}

export interface ChangelogDraft {
  id: string | null;
  version: string | null;
  title: string;
  summary: string | null;
  body: string;
  tags: string[];
  status: string;
  publishedAt: Date | string | null;
}

export function changelogEditorPage(
  context: DashboardContext,
  draft: ChangelogDraft,
  errors: Record<string, string> = {},
  look?: ChangelogPreviewLook,
): RawHtml {
  const base = `${context.basePath}/changelog`;
  const action = draft.id ? `${base}/${encodeURIComponent(draft.id)}` : `${base}/new`;
  const preview: ChangelogPreviewLook = look ?? {
    productName: 'Your product',
    siteAccent: '#7A3BEB',
    widgetAccent: '#7A3BEB',
    groupBy: 'version',
    dateLabel: formatDate(draft.publishedAt ?? new Date(), context),
  };

  // Delete posts its own form, drawn outside the editor's (forms cannot nest); its button sits
  // in the Danger card and names that form.
  const danger = draft.id
    ? html`<div class="cl-danger">${card(
        'Danger',
        'Deleting removes it from the public page and the widget immediately.',
        html`<div class="cl-danger__row">
          <button class="db-btn db-btn--danger" type="submit" form="cl-delete">${raw(icon('trash', 15))}<span>Delete entry</span></button>
        </div>`,
      )}</div>`
    : null;

  return html`
<form method="post" action="${action}" id="db-changelog" data-preview="${base}/_preview" data-protect-draft ${Object.keys(errors).length ? raw('data-helpwell-dirty') : null}>
<div class="db-split cl-split">
  <aside class="cl-about">
    ${card(
      'About this entry',
      null,
      field(
        'Version',
        textInput('version', draft.version ?? '', { placeholder: '2.4.0' }),
        'Optional, but it makes a nice permalink.',
      ),
      field(
        'Status',
        select('status', draft.status, [
          { value: 'draft', label: 'Draft — only you can see it' },
          { value: 'published', label: 'Published — public' },
          { value: 'archived', label: 'Archived' },
        ]),
        null,
        errors.status,
      ),
      field(
        'Tags',
        textInput('tags', draft.tags.join(', '), { placeholder: 'New, Improved, Fixed' }),
        'Comma separated.',
      ),
      draft.publishedAt
        ? html`<p class="db-field__hint">Published ${formatDate(draft.publishedAt, context)}. Editing will not move that date.</p>`
        : null,
      html`<div class="cl-actions">
        ${button('Save', { tone: 'primary', glyph: 'check' })}
        <button class="db-btn" type="button" data-clv-open hidden>${raw(icon('eye', 15))}<span>Preview</span></button>
        ${button('Cancel', { href: base })}
      </div>`,
    )}
  </aside>

  <div class="cl-main">${card(
    null,
    null,
    field(
      'Title',
      textInput('title', draft.title, { placeholder: 'Faster invoice exports' }),
      null,
      errors.title,
    ),
    field(
      'Summary',
      textInput('summary', draft.summary ?? '', { placeholder: 'One line, shown in the feed.' }),
    ),
    field('Body', textArea('body', draft.body, { rows: 18, code: true }), 'Markdown.'),
  )}</div>

  ${danger}
</div>
</form>

${
  draft.id
    ? html`<form method="post" action="${action}" id="cl-delete" data-confirm="Delete this entry? It disappears from the public changelog straight away." hidden>
  <input type="hidden" name="action" value="delete">
</form>`
    : null
}
${changelogPreviewDialog(preview)}
${raw(`<style>
.cl-actions { margin-top: 16px; display: flex; gap: 8px; flex-wrap: wrap; }
.cl-actions [hidden] { display: none; }
.cl-danger .db-card__hint { margin-bottom: 14px; }
.cl-danger__row { display: flex; }
@media (min-width: 1100px) {
  .cl-split { grid-template-rows: auto 1fr; align-items: start; }
  .cl-about { grid-column: 1; grid-row: 1; }
  .cl-main { grid-column: 2; grid-row: 1 / span 2; }
  .cl-danger { grid-column: 1; grid-row: 2; }
}
</style>`)}
${clientScript(context, 'changelog-entry')}`;
}

/* -------------------------------------------------------------- roadmap */

const LANES: {
  key: keyof RoadmapBoard;
  label: string;
  tone: 'accent' | 'info' | 'neutral' | 'good';
}[] = [
  { key: 'under_review', label: 'Under review', tone: 'neutral' },
  { key: 'planned', label: 'Planned', tone: 'info' },
  { key: 'in_progress', label: 'In progress', tone: 'accent' },
  { key: 'shipped', label: 'Shipped', tone: 'good' },
];

/** Who sees a roadmap, said the same way everywhere it shows. */
const SEES: Record<RoadmapVisibility, { short: string; long: string }> = {
  public: {
    short: 'Customers see it straight away and can vote.',
    long: 'Customers see this roadmap in your widget and help center, vote on it and suggest ideas.',
  },
  internal: {
    short: 'Only your team sees it.',
    long: 'Only your team sees this roadmap. Nothing on it shows in the widget or help center.',
  },
};

/** The Public or Internal badge beside a roadmap's name. */
export function visibilityBadge(visibility: RoadmapVisibility): RawHtml {
  return visibility === 'public'
    ? html`<span class="db-vis db-vis--public">${raw(icon('eye', 12))}Public</span>`
    : html`<span class="db-vis db-vis--internal">${raw(icon('lock', 12))}Internal</span>`;
}

function roadmapHref(base: string, id: string): string {
  return `${base}?roadmap=${encodeURIComponent(id)}`;
}

/** A tracked card's link to the host's tracker: its state, who is on it, and where it opens. */
export interface RoadmapTrackedLink {
  label: string;
  tone?: 'good' | 'warn' | 'bad' | 'info' | 'neutral' | 'accent';
  assignee?: string | null;
  href: string;
}
export type RoadmapTrackedLinks = Record<string, RoadmapTrackedLink>;

/** The host's tracker as the roadmap screen draws it (`DashboardConfig.roadmapTracking`). */
export interface RoadmapTrackingView {
  noun: string;
  links: RoadmapTrackedLinks;
  /** How many cards the last "Track" took (-1: it failed), from the redirect back. */
  notice: string | null;
  /** The host's page for a new tracked item on this roadmap. */
  newHref?: string | null;
}

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? '')
      .join('')
      .toUpperCase() || '?'
  );
}

/** The tracked item on a card, or (for the team) a way to start tracking it. */
function trackedRow(
  item: { id: string; title: string },
  tracking: RoadmapTrackingView,
  edit: boolean,
): RawHtml | null {
  const link = tracking.links[item.id];
  if (link) {
    return html`<div class="db-track"><a class="db-track__link db-pill db-pill--${link.tone ?? 'accent'}" href="${link.href}" target="_top">${capitalize(tracking.noun)} · ${link.label}</a>${
      link.assignee
        ? html`<span class="db-track__who" title="${link.assignee}" aria-label="Assigned to ${link.assignee}">${initials(link.assignee)}</span>`
        : html`<span class="db-track__who db-track__who--none" title="Unassigned" aria-label="Unassigned">--</span>`
    }</div>`;
  }
  if (!edit) return null;
  return html`<div class="db-track"><label class="db-track__pick"><input type="checkbox" form="db-track-form" name="ids" value="${item.id}" aria-label="Select ${item.title}"><span>No ${tracking.noun} yet</span></label><button type="submit" class="db-track__go" form="db-track-form" name="ids" value="${item.id}">Track as ${tracking.noun}</button></div>`;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * The roadmap screen: every roadmap as a tab with its badge, then the picked
 * roadmap with its Public | Internal switch and its four lanes.
 */
export function roadmapAdminPage(
  context: DashboardContext,
  roadmaps: RoadmapSummary[],
  current: RoadmapSummary,
  board: RoadmapBoard,
  tracking: RoadmapTrackingView | null = null,
): RawHtml {
  const base = `${context.basePath}/roadmap`;
  const edit = can(context, 'configure');
  const total = LANES.reduce((sum, lane) => sum + board[lane.key].length, 0);
  const otherPublic = roadmaps.find((r) => r.visibility === 'public' && r.id !== current.id);
  const toPublic = otherPublic
    ? `Make ${current.name} public? Customers will see it in your widget and help center. ${otherPublic.name} becomes internal.`
    : `Make ${current.name} public? Customers will see it in your widget and help center and can vote on it.`;
  const toInternal = `Make ${current.name} internal? Customers stop seeing it in your widget and help center.`;
  const addHref = `${base}/new?roadmap=${encodeURIComponent(current.id)}`;
  const moveTo = roadmaps.length > 1;

  const tabs = html`<nav class="db-roadmaps" aria-label="Roadmaps">
  ${join(
    roadmaps.map(
      (roadmap) =>
        html`<a class="db-roadmaps__tab" href="${raw(roadmapHref(base, roadmap.id))}"${
          roadmap.id === current.id ? raw(' aria-current="page"') : null
        }><span>${roadmap.name}</span>${visibilityBadge(roadmap.visibility)}</a>`,
    ),
  )}
  ${edit ? button('New roadmap', { href: `${base}/boards/new`, glyph: 'plus' }) : null}
</nav>`;

  const visibility = html`<form method="post" action="${base}/boards/${current.id}" class="db-vis-switch" role="group" aria-label="Who sees ${current.name}">
  <input type="hidden" name="action" value="visibility">
  ${join(
    (['public', 'internal'] as const).map(
      (option) =>
        html`<button type="submit" name="visibility" value="${option}"${
          current.visibility === option
            ? raw(' aria-pressed="true" disabled')
            : html` aria-pressed="false" data-confirm-button="${option === 'public' ? toPublic : toInternal}"`
        }${edit ? null : raw(' disabled')}>${raw(icon(option === 'public' ? 'eye' : 'lock', 14))}<span>${
          option === 'public' ? 'Public' : 'Internal'
        }</span></button>`,
    ),
  )}
</form>`;

  const lanes =
    total === 0
      ? empty(
          'roadmap',
          'Nothing on this roadmap',
          current.visibility === 'public'
            ? 'Add an item here, or let customers suggest one from the widget. Suggestions land in "Under review".'
            : 'Add what your team is working on. Only your team sees it.',
          edit ? button('Add item', { href: addHref, tone: 'primary', glyph: 'plus' }) : null,
        )
      : html`<div class="db-grid db-grid--4 db-lanes">
  ${join(
    LANES.map(
      (lane) => html`
  <section>
    <div class="db-lane__head">
      ${pill(lane.tone, lane.label)}
      <span class="db-lane__count">${String(board[lane.key].length)}</span>
    </div>
    ${
      board[lane.key].length === 0
        ? html`<p class="db-lane__empty">Empty.</p>`
        : join(
            board[lane.key].map(
              (item) => html`
    <form method="post" action="${base}" class="db-card db-rcard" data-autosubmit>
      <input type="hidden" name="id" value="${item.id}">
      <input type="hidden" name="from" value="${current.id}">
      <div class="db-rcard__top">
        <div style="flex:1;min-width:0">
          <div class="db-rcard__title">${item.title}</div>
          ${item.body ? html`<div class="db-rcard__body">${item.body}</div>` : null}
        </div>
        ${
          current.visibility === 'public' || item.votesCount > 0
            ? html`<span class="db-pill db-pill--neutral" title="votes">${raw(icon('arrowUp', 11))}${String(item.votesCount)}</span>`
            : null
        }
      </div>
      ${tracking ? trackedRow(item, tracking, edit) : null}
      ${
        edit
          ? html`<div class="db-rcard__controls">
        <label class="db-rcard__field"><span class="db-sr">Lane</span>${select(
          'status',
          item.status,
          LANES.map((option) => ({ value: option.key, label: option.label })),
        )}</label>
        ${
          moveTo
            ? html`<label class="db-rcard__field"><span class="db-sr">Roadmap</span>${select(
                'roadmap',
                current.id,
                roadmaps.map((r) => ({
                  value: r.id,
                  label: `${r.id === current.id ? 'On' : 'Move to'} ${r.name} (${r.visibility === 'public' ? 'public' : 'internal'})`,
                })),
              )}</label>`
            : null
        }
        ${button('Save', { glyph: 'check' })}
      </div>`
          : html`<div class="db-rcard__body" style="margin-top:8px">${LANES.find((l) => l.key === item.status)?.label ?? item.status}</div>`
      }
    </form>`,
            ),
          )
    }
  </section>`,
    ),
  )}
</div>`;

  return html`
${tabs}
<section class="db-card db-roadmap">
  <div class="db-roadmap__head">
    <div class="db-roadmap__name">
      <h2>${current.name}</h2>
      <p>${SEES[current.visibility].long}</p>
    </div>
    <div class="db-roadmap__actions">
      ${visibility}
      ${edit && tracking?.newHref ? button(`New ${tracking.noun}`, { href: tracking.newHref, glyph: 'plus', top: true }) : null}
      ${edit && total > 0 ? button('Add item', { href: addHref, tone: 'primary', glyph: 'plus' }) : null}
      ${edit ? button('Settings', { href: `${base}/boards/${current.id}`, glyph: 'settings' }) : null}
    </div>
  </div>
  ${lanes}
</section>
${tracking && edit ? trackBar(base, current.id, tracking) : null}`;
}

/**
 * The floating bar for selected cards: send them all to the host's tracker at once. Hidden until a
 * card is ticked (client/shell.ts), so selecting never moves the board.
 */
function trackBar(base: string, roadmapId: string, tracking: RoadmapTrackingView): RawHtml {
  const done = tracking.notice === null ? null : Number(tracking.notice);
  const flash =
    done === null || Number.isNaN(done)
      ? null
      : done < 0
        ? html`<p class="db-track-flash db-track-flash--bad" role="status">That did not work. Try again.</p>`
        : html`<p class="db-track-flash" role="status">${
            done === 0
              ? `Those cards already have an ${tracking.noun}.`
              : `${done} ${done === 1 ? 'card is' : 'cards are'} now tracked as ${done === 1 ? `an ${tracking.noun}` : `${tracking.noun}s`}.`
          }</p>`;
  return html`${flash}<form method="post" action="${base}/track" id="db-track-form" class="db-trackbar" role="toolbar" aria-label="Selected cards" hidden>
  <input type="hidden" name="from" value="${roadmapId}">
  <strong data-track-count>0 selected</strong>
  <button type="submit">${raw(icon('plus', 14))}Track as ${tracking.noun}s</button>
  <button type="button" data-track-clear>${raw(icon('close', 14))}Clear</button>
</form>`;
}

export function roadmapEditorPage(
  context: DashboardContext,
  roadmaps: RoadmapSummary[],
  errors: Record<string, string> = {},
  draft: { title: string; body: string; status: string; roadmap: string } = {
    title: '',
    body: '',
    status: 'planned',
    roadmap: '',
  },
): RawHtml {
  const base = `${context.basePath}/roadmap`;
  // Add item opens from inside a roadmap: the item goes on that one, so there is nothing to pick.
  const target = roadmaps.find((r) => r.id === draft.roadmap) ?? roadmaps[0];
  return html`
<form method="post" action="${base}/new" class="db-card" data-protect-draft ${Object.keys(errors).length ? raw('data-helpwell-dirty') : null} style="max-width:640px">
  <input type="hidden" name="roadmap" value="${target?.id ?? ''}">
  <h2 class="db-card__title">Add to ${target?.name ?? 'the roadmap'} ${target ? visibilityBadge(target.visibility) : null}</h2>
  <p class="db-card__hint">${target ? SEES[target.visibility].short : ''}</p>
  ${errors.roadmap ? html`<span class="db-error" role="alert">${errors.roadmap}</span>` : null}
  ${field('Title', textInput('title', draft.title, { placeholder: 'Bulk export' }), null, errors.title)}
  ${field('Detail', textArea('body', draft.body, { rows: 4, placeholder: 'Optional. What it is and why.' }))}
  ${field(
    'Lane',
    select(
      'status',
      draft.status,
      LANES.map((lane) => ({ value: lane.key, label: lane.label })),
    ),
    null,
    errors.status,
  )}
  <div style="margin-top:14px;display:flex;gap:8px">
    ${button('Add item', { tone: 'primary', glyph: 'plus' })}
    ${button('Cancel', { href: target ? roadmapHref(base, target.id) : base })}
  </div>
</form>`;
}

/** A new roadmap: its name and who sees it, internal unless picked otherwise. */
export function newRoadmapPage(
  context: DashboardContext,
  roadmaps: RoadmapSummary[],
  errors: Record<string, string> = {},
  draft: { name: string; visibility: RoadmapVisibility } = { name: '', visibility: 'internal' },
): RawHtml {
  const base = `${context.basePath}/roadmap`;
  const current = roadmaps.find((r) => r.visibility === 'public');
  return html`
<form method="post" action="${base}/boards/new" class="db-card" style="max-width:640px">
  <h2 class="db-card__title">New roadmap</h2>
  ${field('Name', textInput('name', draft.name, { placeholder: 'Development', maxLength: 80 }), null, errors.name)}
  <fieldset class="db-choices">
    <legend class="db-field__label">Who sees it</legend>
    <label class="db-choice">
      <input type="radio" name="visibility" value="internal"${draft.visibility === 'internal' ? raw(' checked') : null}>
      <span><span class="db-choice__title">Internal ${visibilityBadge('internal')}</span>
      <span class="db-choice__hint">Only your team. Good for tracking development work.</span></span>
    </label>
    <label class="db-choice">
      <input type="radio" name="visibility" value="public"${draft.visibility === 'public' ? raw(' checked') : null}>
      <span><span class="db-choice__title">Public ${visibilityBadge('public')}</span>
      <span class="db-choice__hint">Customers see it in your widget and help center and can vote.${
        current ? ` ${current.name} becomes internal, since customers see one roadmap.` : ''
      }</span></span>
    </label>
  </fieldset>
  <div style="margin-top:14px;display:flex;gap:8px">
    ${button('Create roadmap', { tone: 'primary', glyph: 'plus' })}
    ${button('Cancel', { href: base })}
  </div>
</form>`;
}

/** A roadmap's settings: its name, and deleting it with everything on it. */
export function roadmapSettingsPage(
  context: DashboardContext,
  roadmaps: RoadmapSummary[],
  roadmap: RoadmapSummary,
  errors: Record<string, string> = {},
  name = roadmap.name,
): RawHtml {
  const base = `${context.basePath}/roadmap`;
  const action = `${base}/boards/${roadmap.id}`;
  const items = roadmap.itemCount === 1 ? '1 item' : `${roadmap.itemCount} items`;
  return html`
<form method="post" action="${action}" class="db-card" style="max-width:640px">
  <input type="hidden" name="action" value="rename">
  <h2 class="db-card__title">${roadmap.name} ${visibilityBadge(roadmap.visibility)}</h2>
  <p class="db-card__hint">${SEES[roadmap.visibility].long} Change it with the Public | Internal switch on the roadmap.</p>
  ${field('Name', textInput('name', name, { maxLength: 80 }), null, errors.name)}
  <div style="margin-top:14px;display:flex;gap:8px">
    ${button('Save', { tone: 'primary', glyph: 'check' })}
    ${button('Back to the roadmap', { href: roadmapHref(base, roadmap.id), glyph: 'back' })}
  </div>
</form>
${
  roadmaps.length > 1
    ? html`<form method="post" action="${action}" data-confirm="Delete ${roadmap.name} and its ${items}? This cannot be undone." style="margin-top:14px">
  <input type="hidden" name="action" value="delete">
  ${button(`Delete roadmap and its ${items}`, { tone: 'danger', glyph: 'trash' })}
</form>`
    : null
}`;
}
