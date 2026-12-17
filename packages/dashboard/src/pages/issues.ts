/**
 * Issues: the list and board (`/issues`), an issue's side panel
 * (`/issues?issue=<id>`), New issue (`/issues/new`) and the settings
 * (`/issues/settings`). The store is @helpwell/core's repos/issues.ts; the
 * posts are issues-routes.ts.
 *
 * The list groups what went wrong and what the team means to do: errors the
 * widget captured, bugs and requests from conversations, and tasks added by
 * hand. Selecting one opens its panel: status, assignee, due date and
 * estimate, GitHub, the roadmap, merging, the description with `#` links,
 * sub-issues, the error itself and the conversations it came from.
 */

import type {
  GithubPerson,
  IssueDetail,
  IssuePerson,
  IssueStatus,
  IssueSummary,
  RoadmapSummary,
} from '@helpwell/core/repos';
import {
  ISSUE_KIND_LABELS,
  ISSUE_REF,
  type IssueKind,
  personTagPattern,
} from '@helpwell/core/repos';
import type { Settings } from '@helpwell/core/settings';
import { html, icon, join, type RawHtml, raw, renderMarkdown, safeHref } from '@helpwell/ui';
import { clientScript } from '../client/index.js';
import {
  button,
  card,
  empty,
  field,
  formatDate,
  notice,
  relativeTime,
  select,
  settingsGroup,
  subCard,
  textInput,
  toggle,
} from '../components.js';
import { ESTIMATE_UNITS, parseEstimate } from '../estimate.js';
import { can, type DashboardContext } from '../layout.js';

export interface IssueFilters {
  view: 'list' | 'board';
  status: string;
  kind: string;
  assignee: string;
  q: string;
  sort: 'people' | 'recent' | 'newest' | 'manual';
  /** Only issues seen on this page path. */
  path: string;
}

const KIND_GLYPH: Record<IssueKind, string> = { bug: 'bug', feature: 'star', task: 'task' };

/** The query string for these filters, with changes. */
export function issuesHref(
  context: Pick<DashboardContext, 'basePath'>,
  filters: Partial<IssueFilters> & {
    issue?: string | null;
    notice?: string | null;
    arrive?: string | null;
  },
): string {
  const params = new URLSearchParams();
  if (filters.view && filters.view !== 'list') params.set('view', filters.view);
  if (filters.status && filters.status !== 'open') params.set('status', filters.status);
  if (filters.kind) params.set('kind', filters.kind);
  if (filters.assignee) params.set('assignee', filters.assignee);
  if (filters.q) params.set('q', filters.q);
  if (filters.sort && filters.sort !== 'people') params.set('sort', filters.sort);
  if (filters.path) params.set('page', filters.path);
  if (filters.issue) params.set('issue', filters.issue);
  if (filters.arrive) params.set('arrive', filters.arrive);
  if (filters.notice) params.set('notice', filters.notice);
  const query = params.toString();
  return `${context.basePath}/issues${query ? `?${query}` : ''}`;
}

/** The estimate as a number and a unit; saved as text like "3 days". */
function estimateInputs(estimate: string | null | undefined, placeholder: string): RawHtml {
  const { amount, unit } = parseEstimate(estimate);
  return html`<input class="db-input is-estimate__amount" name="estimateAmount" type="number" min="0" step="any" inputmode="decimal" value="${amount}" placeholder="${placeholder}" aria-label="Estimate"><select class="db-input is-estimate__unit" name="estimateUnit" aria-label="Estimate unit">${join(ESTIMATE_UNITS.map((u) => html`<option value="${u.id}"${u.id === unit ? raw(' selected') : null}>${u.many[0]!.toUpperCase() + u.many.slice(1)}</option>`))}</select>`;
}

function statusChip(status: IssueStatus): RawHtml {
  return html`<span class="is-status is-status--${status.color}">${status.name}</span>`;
}

function kindChip(kind: IssueKind): RawHtml {
  return html`<span class="is-kind is-kind--${kind}">${raw(icon(KIND_GLYPH[kind], 13))}${ISSUE_KIND_LABELS[kind]}</span>`;
}

function kindIcon(kind: IssueKind): RawHtml {
  return html`<span class="is-kindicon is-kindicon--${kind}" title="${ISSUE_KIND_LABELS[kind]}">${raw(icon(KIND_GLYPH[kind], 15))}</span>`;
}

function who(person: IssuePerson | null): RawHtml {
  if (!person) return html`<span class="db-muted">Unassigned</span>`;
  const initials =
    person.name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? '')
      .join('')
      .toUpperCase() || '?';
  return html`<span class="is-who"><span class="is-who__dot" aria-hidden="true">${initials}</span><span>${person.name}</span></span>`;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* --------------------------------------------------------------------- list */

export interface IssuesPageData {
  issues: IssueSummary[];
  /** Each issue's sub-issues, in their order, shown under it in the list. */
  children?: Record<string, IssueSummary[]>;
  statuses: IssueStatus[];
  people: IssuePerson[];
  /** The pages issues were seen on, busiest first, for the Page filter. */
  pages?: { path: string; count: number }[];
  filters: IssueFilters;
  selected: IssueDetail | null;
  roadmaps: RoadmapSummary[];
  githubReady: boolean;
  noticeText: string | null;
  errorText?: string | null;
  /** A new issue, just made: it lands in its row or column with a short glide. */
  arrive?: string | null;
}

const SORT_LABELS: Record<IssueFilters['sort'], string> = {
  people: 'People affected',
  recent: 'Last seen',
  newest: 'Newest',
  manual: 'Your order',
};

/** The filters that differ from the default view, each with the link that drops it. */
function activeFilters(
  context: Pick<DashboardContext, 'basePath'>,
  data: Pick<IssuesPageData, 'filters' | 'statuses' | 'people'>,
): { label: string; href: string }[] {
  const { filters } = data;
  const out: { label: string; href: string }[] = [];
  const without = (change: Partial<IssueFilters>) => issuesHref(context, { ...filters, ...change });
  if (filters.status !== 'open') {
    const named =
      filters.status === 'closed'
        ? 'Closed'
        : filters.status === 'all'
          ? 'Every status'
          : (data.statuses.find((s) => s.id === filters.status)?.name ?? filters.status);
    out.push({ label: `Status: ${named}`, href: without({ status: 'open' }) });
  }
  if (filters.kind)
    out.push({
      label: `Type: ${ISSUE_KIND_LABELS[filters.kind as IssueKind] ?? filters.kind}`,
      href: without({ kind: '' }),
    });
  if (filters.assignee)
    out.push({
      label: `Assignee: ${filters.assignee === 'none' ? 'Unassigned' : (data.people.find((p) => p.id === filters.assignee)?.name ?? 'Someone')}`,
      href: without({ assignee: '' }),
    });
  if (filters.path) out.push({ label: `Page: ${filters.path}`, href: without({ path: '' }) });
  if (filters.sort !== 'people')
    out.push({ label: `Sort: ${SORT_LABELS[filters.sort]}`, href: without({ sort: 'people' }) });
  return out;
}

/**
 * The tools in the page's title row, one line on phones too: icon-only List and Board, Filter and
 * Search, then the gear for Issues settings and New issue at the far right. Search opens a field
 * below the row (open while a search is on); closing it clears the search.
 */
export function issuesTools(
  context: DashboardContext,
  data: Pick<IssuesPageData, 'filters' | 'statuses' | 'people' | 'pages'>,
): RawHtml {
  const { filters } = data;
  const base = `${context.basePath}/issues`;
  const edit = can(context, 'content');
  const active = activeFilters(context, data).length;
  const pages = data.pages ?? [];
  const viewSwitch = html`<div class="is-views db-segment" role="group" aria-label="View">
  <a href="${raw(safeHref(issuesHref(context, { ...filters, view: 'list' })))}" title="List"${filters.view === 'list' ? raw(' aria-current="page"') : null}>${raw(icon('list', 15))}<span class="db-sr">List</span></a>
  <a href="${raw(safeHref(issuesHref(context, { ...filters, view: 'board' })))}" title="Board"${filters.view === 'board' ? raw(' aria-current="page"') : null}>${raw(icon('board', 15))}<span class="db-sr">Board</span></a>
</div>`;
  const search = html`<form class="is-search" method="get" action="${base}" role="search">
  ${filters.view === 'board' ? html`<input type="hidden" name="view" value="board">` : null}
  ${filters.status !== 'open' ? html`<input type="hidden" name="status" value="${filters.status}">` : null}
  ${filters.kind ? html`<input type="hidden" name="kind" value="${filters.kind}">` : null}
  ${filters.assignee ? html`<input type="hidden" name="assignee" value="${filters.assignee}">` : null}
  ${filters.path ? html`<input type="hidden" name="page" value="${filters.path}">` : null}
  ${filters.sort !== 'people' ? html`<input type="hidden" name="sort" value="${filters.sort}">` : null}
  <label>${raw(icon('search', 14))}<span class="db-sr">Search issues</span><input class="db-input" type="search" name="q" value="${filters.q}" placeholder="Search issues, pages or messages"></label>
</form>`;
  const filterMenu = html`<details class="is-more is-filter">
  <summary class="db-btn is-tool${active ? ' is-filter--on' : ''}" aria-label="Filter issues" title="Filter">${raw(icon('filter', 16))}${active ? html`<span class="is-filter__n">${String(active)}</span>` : null}</summary>
  <form class="is-pop is-menu is-filtermenu" method="get" action="${base}" data-autosubmit>
    ${filters.view === 'board' ? html`<input type="hidden" name="view" value="board">` : null}
    ${filters.q ? html`<input type="hidden" name="q" value="${filters.q}">` : null}
    <label><span>Status</span>${select('status', filters.status, [
      { value: 'open', label: 'Open' },
      { value: 'closed', label: 'Closed' },
      { value: 'all', label: 'Every status' },
      ...data.statuses.map((s) => ({ value: s.id, label: s.name })),
    ])}</label>
    <label><span>Type</span>${select('kind', filters.kind, [
      { value: '', label: 'Every type' },
      { value: 'bug', label: 'Bugs' },
      { value: 'feature', label: 'Feature requests' },
      { value: 'task', label: 'Tasks' },
    ])}</label>
    <label><span>Assignee</span>${select('assignee', filters.assignee, [
      { value: '', label: 'Anyone' },
      { value: 'none', label: 'Unassigned' },
      ...data.people.map((p) => ({ value: p.id, label: p.name })),
    ])}</label>
    ${
      pages.length || filters.path
        ? html`<label><span>Page</span>${select('page', filters.path, [
            { value: '', label: 'Every page' },
            ...(filters.path && !pages.some((p) => p.path === filters.path)
              ? [{ value: filters.path, label: filters.path }]
              : []),
            ...pages.map((p) => ({ value: p.path, label: `${p.path} (${p.count})` })),
          ])}</label>`
        : null
    }
    <label><span>Sort</span>${select(
      'sort',
      filters.sort,
      (Object.keys(SORT_LABELS) as IssueFilters['sort'][]).map((value) => ({
        value,
        label: SORT_LABELS[value],
      })),
    )}</label>
    <button class="db-btn" type="submit">Apply</button>
  </form>
</details>`;
  const searching = Boolean(filters.q);
  return html`<div class="is-tools">
  ${viewSwitch}
  ${filterMenu}
  <button type="button" class="db-btn is-tool${searching ? ' is-filter--on' : ''}" data-is-search aria-expanded="${searching ? 'true' : 'false'}" aria-controls="is-searchbar" aria-label="Search issues" title="Search"${searching ? raw(` data-clear="${safeHref(issuesHref(context, { ...filters, q: '' }))}"`) : null}>${raw(icon('search', 16))}</button>
  <span class="is-grow"></span>
  ${can(context, 'configure') ? html`<a class="is-gear" href="${base}/settings" aria-label="Issue settings" title="Issue settings">${raw(icon('settings', 17))}</a>` : null}
  ${edit ? html`<a class="db-btn db-btn--primary is-newbtn" href="${base}/new${filters.view === 'board' ? '?view=board' : ''}" aria-label="New issue">${raw(icon('plus', 15))}<span>New<span class="is-newword"> issue</span></span></a>` : null}
  <div class="is-searchbar${searching ? ' is-searchbar--open' : ''}" id="is-searchbar"><div${searching ? null : raw(' inert')}>${search}</div></div>
</div>`;
}

export function issuesPage(context: DashboardContext, data: IssuesPageData): RawHtml {
  const { filters } = data;
  const edit = can(context, 'content');
  const base = `${context.basePath}/issues`;
  const counted = data.issues.length;
  const chips = activeFilters(context, data);
  const filtered = Boolean(filters.q) || chips.length > 0;

  const chipRow = chips.length
    ? html`<div class="is-chips" aria-label="Filters">${join(
        chips.map(
          (chip) =>
            html`<a class="is-chip" href="${raw(safeHref(chip.href))}" aria-label="Remove ${chip.label}"><span>${chip.label}</span>${raw(icon('close', 12))}</a>`,
        ),
      )}${chips.length > 1 ? html`<a class="is-chip is-chip--clear" href="${raw(safeHref(issuesHref(context, { view: filters.view, q: filters.q })))}">Clear</a>` : null}</div>`
    : null;

  const body =
    counted === 0
      ? empty(
          'bug',
          filtered ? 'No issues match' : 'No open issues',
          filtered
            ? 'Try another filter.'
            : 'Errors the widget catches on your site land here, grouped, with how many people they reached. Add a bug, feature request or task with New issue, or from a conversation.',
          edit
            ? button('New issue', { href: `${base}/new`, tone: 'primary', glyph: 'plus' })
            : null,
        )
      : filters.view === 'board'
        ? board(context, data)
        : list(context, data);

  const panel = data.selected
    ? issuePanel(context, data.selected, {
        statuses: data.statuses,
        people: data.people,
        roadmaps: data.roadmaps,
        githubReady: data.githubReady,
        filters,
      })
    : null;

  return html`<div class="is-page${panel ? ' is-page--panel' : ''}${filters.view === 'board' ? ' is-page--board' : ''}"${data.arrive ? raw(` data-arrive="${data.arrive}"`) : null} data-people="${JSON.stringify(data.people.map(({ id, name }) => ({ id, name })))}">
  <div class="is-main">
    ${data.errorText ? notice('bad', data.errorText) : data.noticeText ? notice('good', data.noticeText) : null}
    ${chipRow}
    ${body}
  </div>
  ${panel}
</div>
${edit && counted > 0 && filters.view === 'list' ? bulkBar(context, data) : null}
${clientScript(context, 'issues', { api: context.apiPath, base })}`;
}

function list(context: DashboardContext, data: IssuesPageData): RawHtml {
  const edit = can(context, 'content');
  const options = { locale: context.locale, timeZone: context.timeZone };
  // Rows can be dragged to reorder or nest, unless a search has flattened the list.
  const drag = edit && !data.filters.q;
  return html`<div class="db-card db-card--flush is-list"${drag ? raw(` data-issue-order="${context.basePath}/issues/order"`) : null}>
<table class="db-table is-table">
  <thead><tr>
    ${edit ? html`<th class="is-check"><input type="checkbox" data-issue-all aria-label="Select every issue"></th>` : null}
    <th>Issue</th>
    <th class="is-col-page is-col-wide">Page</th>
    <th class="is-col-num">Affected</th>
    <th class="is-col-num is-col-wide">Conversations</th>
    <th class="is-col-wide">Last seen</th>
    <th>Status</th>
    <th>Assignee</th>
  </tr></thead>
  <tbody>
  ${join(
    data.issues.flatMap((issue) => [
      row(issue, null),
      ...(data.children?.[issue.id] ?? []).map((sub) => row(sub, issue)),
    ]),
  )}
  </tbody>
</table>
</div>`;

  function row(issue: IssueSummary, parent: IssueSummary | null): RawHtml {
    const href = issuesHref(context, { ...data.filters, issue: issue.id });
    const selected = data.selected?.id === issue.id;
    // A sub-issue's row is folded under its issue until that issue is opened out.
    const open = parent ? data.selected?.id === issue.id || data.selected?.id === parent.id : false;
    return html`<tr class="is-row${selected ? ' is-row--on' : ''}${parent ? ' is-row--sub' : ''}" data-href="${raw(safeHref(href))}" data-issue-row="${issue.id}"${parent ? raw(` data-parent="${parent.id}"`) : null}${parent && !open ? raw(' hidden') : null}${drag ? raw(' draggable="true"') : null}>
    ${edit ? html`<td class="is-check"><input type="checkbox" form="is-bulk" name="ids" value="${issue.id}" aria-label="Select ${issue.key}"></td>` : null}
    <td class="is-issue">
      ${kindIcon(issue.kind)}
      <div class="is-issue__text">
        <a href="${raw(safeHref(href))}" class="is-issue__title">${issue.title}</a>
        <div class="is-issue__meta">
          <span class="is-key">${issue.key}</span>
          ${
            issue.subIssueCount && !parent
              ? data.children?.[issue.id]
                ? html`<button type="button" class="is-subcount" data-issue-expand="${issue.id}" aria-expanded="${data.selected && (data.selected.id === issue.id || data.selected.parentId === issue.id) ? 'true' : 'false'}">${raw(icon('chevron', 12))}${plural(issue.subIssueCount, 'sub-issue')}</button>`
                : html`<span class="is-subcount">${raw(icon('layers', 12))}${plural(issue.subIssueCount, 'sub-issue')}</span>`
              : null
          }
          ${issue.regressedAt ? html`<span class="is-back">Came back</span>` : null}
          <span class="is-sub${issue.origin === 'captured' ? ' is-sub--code' : ''}">${issue.sub}</span>
        </div>
      </div>
    </td>
    <td class="is-col-page is-col-wide"><span class="is-path" title="${issue.path ?? ''}">${issue.path ?? ''}</span></td>
    <td class="is-col-num">${
      issue.occurrences
        ? html`<strong class="db-nums">${String(issue.people)}</strong><span class="is-small">${issue.people === 1 ? 'person' : 'people'}, ${plural(issue.occurrences, 'time')}</span>`
        : html`<span class="db-muted">None</span>`
    }</td>
    <td class="is-col-num is-col-wide">${issue.conversations ? html`<strong class="db-nums">${String(issue.conversations)}</strong>` : html`<span class="db-muted">None</span>`}</td>
    <td class="is-col-wide is-nowrap"><span>${relativeTime(issue.lastSeen, options)}</span><span class="is-small">since ${formatDate(issue.firstSeen, options)}</span></td>
    <td>${statusChip(issue.status)}</td>
    <td class="is-nowrap">${who(issue.assignee)}</td>
  </tr>`;
  }
}

/** The badge a column's role shows: Completed (checked-off issues land there) or Working. */
function roleBadge(status: IssueStatus): RawHtml | null {
  if (status.completion) return html`<span class="is-role is-role--done">Completed</span>`;
  if (status.started) return html`<span class="is-role is-role--working">Working</span>`;
  return null;
}

/**
 * A board card's sub-issues: folded under it behind a count, each one a row that can be
 * carried out onto the board to become an issue of its own.
 */
function cardSubs(
  context: DashboardContext,
  issue: IssueSummary,
  subs: IssueSummary[],
  filters: IssueFilters,
): RawHtml | null {
  if (!subs.length) return null;
  return html`<button type="button" class="is-card__subtoggle" data-card-subs="${issue.id}" aria-expanded="false">${raw(icon('layers', 12))}${plural(subs.length, 'sub-issue')}${raw(icon('chevron', 12))}</button>
    <div class="is-card__subs" data-card-subs-list="${issue.id}" hidden>${join(
      subs.map(
        (sub) =>
          html`<a class="is-card__sub${sub.status.closed ? ' is-card__sub--done' : ''}" href="${raw(safeHref(issuesHref(context, { ...filters, issue: sub.id })))}" draggable="true" data-sub-row="${sub.id}" data-parent="${issue.id}" data-from="${sub.statusId}" title="Drag out to make it its own issue"><i class="is-dot is-dot--${sub.status.color}"></i><span class="is-key">${sub.key}</span><span class="is-card__subt">${sub.title}</span></a>`,
      ),
    )}</div>`;
}

/**
 * The New issue tile at the foot of a column (every column but the Completed one). It opens a
 * name field in place; Enter adds the issue to that column.
 */
function quickAdd(context: DashboardContext, status: IssueStatus): RawHtml {
  return html`<button type="button" class="is-col__new" data-col-new aria-label="New issue in ${status.name}">${raw(icon('plus', 15))}<span>New issue</span></button>
    <form class="is-col__quick" method="post" action="${context.basePath}/issues/new" data-col-quick hidden>
      <input type="hidden" name="kind" value="task"><input type="hidden" name="statusId" value="${status.id}"><input type="hidden" name="view" value="board">
      <textarea name="title" rows="2" maxlength="200" required placeholder="Name the issue" aria-label="New issue in ${status.name}"></textarea>
      <div class="is-col__quickfoot">${button('Add issue', { tone: 'primary' })}<button type="button" class="is-col__quickx" data-quick-close aria-label="Close">${raw(icon('close', 14))}</button></div>
    </form>`;
}

function columnHead(
  status: IssueStatus,
  count: number,
  shown: IssueStatus[],
  all: IssueStatus[],
): RawHtml {
  const at = shown.findIndex((s) => s.id === status.id);
  const item = (act: string, glyph: RawHtml, label: string, off = false) =>
    off
      ? null
      : html`<button type="button" class="is-menu__item is-colmenu__item" role="menuitem" data-col-act="${act}">${glyph}<span class="is-menu__text"><strong>${label}</strong></span></button>`;
  // A role shows in a column's menu only while no column holds it; the holder can let it go.
  const completed = status.completion
    ? item('completion', raw(icon('check', 16)), 'Unmark as Completed')
    : all.some((s) => s.completion)
      ? null
      : item('completion', raw(icon('check', 16)), 'Mark as Completed');
  const working = status.started
    ? item('started', raw(icon('code', 16)), 'Unmark as Working')
    : all.some((s) => s.started) || status.completion
      ? null
      : item('started', raw(icon('code', 16)), 'Mark as Working');
  return html`<header class="is-col__head is-col__head--edit" draggable="true" data-col-drag="${status.id}">
    <button type="button" class="is-col__dot" data-col-open aria-label="Color of ${status.name}"><i class="is-dot is-dot--${status.color}"></i></button>
    <strong class="is-col__name" data-col-name tabindex="0" role="button" aria-label="Rename ${status.name}" title="${status.name}">${status.name}</strong>
    ${roleBadge(status)}
    <span class="is-col__count">${String(count)}</span>
    <details class="is-more is-colmenu">
      <summary class="is-col__more" aria-label="Options for ${status.name}">${raw(icon('more', 15))}</summary>
      <div class="is-pop is-menu" role="menu">
        <div class="is-colmenu__label">Color</div>
        <div class="is-colors">${join(COLORS.map((c) => html`<button type="button" data-col-color="${c}" aria-label="${c[0]!.toUpperCase() + c.slice(1)}"${c === status.color ? raw(' class="is-on" aria-pressed="true"') : null}><i class="is-dot is-dot--${c}"></i></button>`))}</div>
        ${item('rename', raw(icon('article', 16)), 'Rename')}
        ${item('left', raw(icon('back', 16)), 'Move left', at <= 0)}
        ${item('right', html`<span class="is-flip">${raw(icon('back', 16))}</span>`, 'Move right', at < 0 || at === shown.length - 1)}
        ${completed}
        ${working}
        ${item('delete', raw(icon('trash', 16)), 'Delete column')}
      </div>
    </details>
  </header>`;
}

function board(context: DashboardContext, data: IssuesPageData): RawHtml {
  const edit = can(context, 'content');
  const columns = can(context, 'configure');
  const shown =
    data.filters.status === 'open'
      ? data.statuses.filter((s) => !s.closed || s.completion)
      : data.filters.status === 'closed'
        ? data.statuses.filter((s) => s.closed)
        : data.filters.status === 'all'
          ? data.statuses
          : data.statuses.filter((s) => s.id === data.filters.status);
  const back = issuesHref(context, data.filters);
  const done = data.statuses.find((s) => s.completion && s.closed) ?? null;
  return html`<div class="is-board" style="--is-cols:${String(Math.max(shown.length, 1))}"${
    columns
      ? html` data-columns="${JSON.stringify(data.statuses.map(({ id, name, color, closed, roadmapStage, githubStatus, completion, started }) => ({ id, name, color, closed, roadmapStage, githubStatus, completion, started })))}" data-counts="${JSON.stringify(Object.fromEntries(data.statuses.map((st) => [st.id, data.issues.filter((i) => i.statusId === st.id).length])))}"`
      : null
  }>
  ${join(
    shown.map((status) => {
      // A closed column shows what was closed last at the top, unless the team keeps its own
      // order (where a just-closed issue goes first anyway).
      const mine = data.filters.sort === 'manual';
      const cards = data.issues
        .filter((i) => i.statusId === status.id)
        .sort((a, b) =>
          status.closed && !mine ? (b.closedAt?.getTime() ?? 0) - (a.closedAt?.getTime() ?? 0) : 0,
        );
      return html`<section class="is-col${status.closed ? ' is-col--closed' : ''}" data-color="${status.color}" data-status="${status.id}"${edit ? raw(' data-drop') : null} aria-label="${status.name}">
    ${columns ? columnHead(status, cards.length, shown, data.statuses) : html`<header class="is-col__head">${statusChip(status)}${roleBadge(status)}<span class="is-col__count">${String(cards.length)}</span></header>`}
    <div class="is-col__cards">
    ${
      cards.length
        ? join(
            cards.map(
              (
                issue,
              ) => html`<div class="is-cardwrap${issue.status.closed ? ' is-cardwrap--done' : ''}" data-card="${issue.id}" data-from="${issue.statusId}" data-subs="${String(issue.subIssueCount)}">
      <a class="is-card" href="${raw(safeHref(issuesHref(context, { ...data.filters, issue: issue.id })))}" data-issue="${issue.id}"${edit ? raw(' draggable="true"') : null}>
      <span class="is-card__top">${kindIcon(issue.kind)}<span class="is-key">${issue.key}</span>${issue.subIssueCount ? html`<span class="is-subcount">${raw(icon('layers', 12))}${String(issue.subIssueCount)}</span>` : null}</span>
      <span class="is-card__title">${issue.title}</span>
      <span class="is-card__foot">${who(issue.assignee)}${issue.dueOn ? html`<span class="is-small">Due ${formatDate(`${issue.dueOn}T12:00:00Z`, { locale: context.locale, timeZone: 'UTC' })}</span>` : null}${issue.people ? html`<span class="is-small">${plural(issue.people, 'person', 'people')}</span>` : null}</span>
      </a>
      ${
        edit && done
          ? html`<form method="post" action="${context.basePath}/issues/${encodeURIComponent(issue.id)}" class="is-done-form"><input type="hidden" name="action" value="complete"><input type="hidden" name="back" value="${back}"><button type="submit" class="is-done" aria-pressed="${issue.status.closed ? 'true' : 'false'}" aria-label="${issue.status.closed ? `Reopen ${issue.key}` : `Complete ${issue.key}`}" title="${issue.status.closed ? 'Reopen' : `Complete: move to ${done.name}`}">${raw(icon('check', 12))}</button></form>`
          : null
      }
      ${edit ? cardSubs(context, issue, data.children?.[issue.id] ?? [], data.filters) : null}
    </div>`,
            ),
          )
        : html`<p class="is-col__empty">Nothing here.</p>`
    }
    ${edit && status.id !== done?.id ? quickAdd(context, status) : null}
    </div>
  </section>`;
    }),
  )}
  ${columns && data.statuses.length < 20 ? html`<button type="button" class="is-col-add" data-col-add>${raw(icon('plus', 14))}<span>Add column</span></button>` : null}
</div>
${columns ? html`<form id="is-cols" method="post" action="${context.basePath}/issues/settings/statuses" hidden><input type="hidden" name="back" value="${back}"></form>` : null}
<form id="is-move" method="post" action="${context.basePath}/issues/move" hidden><input type="hidden" name="id"><input type="hidden" name="statusId"><input type="hidden" name="back" value="${back}"></form>`;
}

function bulkBar(context: DashboardContext, data: IssuesPageData): RawHtml {
  return html`<form id="is-bulk" class="is-bulk" method="post" action="${context.basePath}/issues/bulk" hidden>
  <span class="is-bulk__count"><strong data-bulk-count>0</strong> selected</span>
  <details class="is-bulk__combine">
    <summary class="db-btn db-btn--primary">${raw(icon('layers', 15))}<span>Combine into sub-issues</span></summary>
    <div class="is-pop">
      <p class="is-pop__hint">One new issue, with the picked ones kept whole under it.</p>
      ${field('Title of the new issue', textInput('title', '', { placeholder: 'What they have in common', maxLength: 200 }))}
      ${field(
        'Type',
        select('kind', '', [
          { value: '', label: 'Same as the picked ones' },
          { value: 'bug', label: 'Bug' },
          { value: 'feature', label: 'Feature request' },
          { value: 'task', label: 'Task' },
        ]),
      )}
      ${button('Combine', { tone: 'primary', name: 'action', value: 'combine' })}
    </div>
  </details>
  <label class="is-bulk__pick"><span class="db-sr">Set status</span>${select('statusId', '', [
    { value: '', label: 'Set status…' },
    ...data.statuses.map((s) => ({ value: s.id, label: s.name })),
  ])}</label>
  <label class="is-bulk__pick"><span class="db-sr">Assign</span>${select('assigneeId', '', [
    { value: '', label: 'Assign…' },
    { value: 'none', label: 'Nobody' },
    ...data.people.map((p) => ({ value: p.id, label: p.name })),
  ])}</label>
  ${button('Apply', { name: 'action', value: 'apply' })}
  ${button('Merge into the first', { name: 'action', value: 'merge' })}
  ${button('Ignore issues', { name: 'action', value: 'ignore', glyph: 'close' })}
  <button class="db-btn db-btn--danger" type="submit" name="action" value="delete" data-confirm-button="Delete the ticked issues and their comments? Their sub-issues stay as their own issues. This cannot be undone.">${raw(icon('trash', 15))}<span>Delete</span></button>
  <input type="hidden" name="back" value="${issuesHref(context, data.filters)}">
</form>`;
}

/* -------------------------------------------------------------------- panel */

interface PanelOptions {
  statuses: IssueStatus[];
  people: IssuePerson[];
  roadmaps: RoadmapSummary[];
  githubReady: boolean;
  filters: IssueFilters;
}

/** A description in Markdown: `#ACME-12` links that issue and `@Name` tags one of `people`. */
export function descriptionHtml(
  context: Pick<DashboardContext, 'basePath'>,
  issue: Pick<IssueDetail, 'description' | 'refs'>,
  people: Pick<IssuePerson, 'id' | 'name'>[] = [],
): string {
  const tags = personTagPattern(people.map((p) => p.name));
  const idOf = new Map(people.map((p) => [p.name.trim(), p.id]));
  const byKey = new Map(issue.refs.map((ref) => [ref.key, ref]));
  let linked = issue.description.replace(ISSUE_REF, (whole, key: string) => {
    const ref = byKey.get(key);
    return ref
      ? `[#${key}](${context.basePath}/issues?issue=${encodeURIComponent(ref.id)})`
      : whole;
  });
  // A tagged person shows as their name in a blue tag.
  if (tags)
    linked = linked.replace(
      tags,
      (_, before: string, name: string) =>
        `${before}[@${name}](#person-${encodeURIComponent(idOf.get(name) ?? '')})`,
    );
  return renderMarkdown(linked).html;
}

/**
 * What "Copy for coding agent" copies: where to read the issue (the MCP server's
 * read_issue), what to do with sub-issues, and how to mark progress.
 */
export function codingInstruction(
  issue: Pick<IssueDetail, 'id' | 'key' | 'title' | 'subIssues' | 'github'>,
  statuses: IssueStatus[] = [],
): string {
  const subs = issue.subIssues.length
    ? ` It has ${plural(issue.subIssues.length, 'sub-issue')}: read each with read_issue, fix them one by one, and move each one's status with update_issue as you go.`
    : '';
  const github = issue.github
    ? ` Write "Fixes ${issue.github.repository}#${issue.github.number}" in the pull request so the issue closes when it merges.`
    : ` Say in the pull request that it fixes ${issue.key}.`;
  // Once the pull request is open, the issue moves on to the first open column after Working
  // (Testing on a new board).
  const working = statuses.find((s) => s.started && !s.closed);
  const next = working
    ? statuses.find((s) => !s.closed && s.position > working.position)
    : statuses.find((s) => s.id === 'waiting_release' && !s.closed);
  const after = next ? ` Then move ${issue.key} to "${next.name}" with update_issue.` : '';
  return `Use HelpWell's MCP server (npx -y @helpwell/mcp) to read issue ${issue.key}, "${issue.title}", with read_issue: its description, the error and stack, where it happened and the team's comments.${subs} Find the cause in this repository, fix it and open a pull request.${github}${after} Leave a comment on ${issue.key} with comment_issue saying what you changed.`;
}

export function issuePanel(
  context: DashboardContext,
  issue: IssueDetail,
  options: PanelOptions,
): RawHtml {
  const edit = can(context, 'content');
  const action = `${context.basePath}/issues/${encodeURIComponent(issue.id)}`;
  const back = issuesHref(context, { ...options.filters, issue: issue.id });
  const close = issuesHref(context, options.filters);
  const dates = { locale: context.locale, timeZone: context.timeZone };
  const hidden = html`<input type="hidden" name="back" value="${back}">`;
  const internal = options.roadmaps.filter((r) => r.visibility === 'internal');

  const controls = edit
    ? html`<div class="is-controls">
  <form method="post" action="${action}" data-autosubmit class="is-control">${hidden}<input type="hidden" name="action" value="update">
    <label data-issue-status><span>Status</span>${select(
      'statusId',
      issue.statusId,
      options.statuses.map((s) => ({ value: s.id, label: s.name })),
    )}</label><button class="db-btn" type="submit">Save</button></form>
  <form method="post" action="${action}" data-autosubmit class="is-control">${hidden}<input type="hidden" name="action" value="update">
    <label><span>Assignee</span>${select('assigneeId', issue.assignee?.id ?? '', [
      { value: '', label: 'Nobody' },
      ...options.people.map((p) => ({
        value: p.id,
        label: p.githubLogin ? `${p.name} (@${p.githubLogin})` : p.name,
      })),
    ])}</label><button class="db-btn" type="submit">Save</button></form>
  <form method="post" action="${action}" class="is-control" data-change-submit>${hidden}<input type="hidden" name="action" value="update">
    <label><span>Due</span><input class="db-input" type="date" name="dueOn" value="${issue.dueOn ?? ''}"></label><button class="db-btn" type="submit">Save</button></form>
  <form method="post" action="${action}" class="is-control" data-change-submit>${hidden}<input type="hidden" name="action" value="update">
    <label class="is-estimate"><span>Estimate</span>${estimateInputs(issue.estimate, '0')}</label><button class="db-btn" type="submit">Save</button></form>
</div>`
    : html`<p class="is-facts">${statusChip(issue.status)} ${who(issue.assignee)}</p>`;

  const prefix = issue.key.split('-')[0];
  // A new sub-issue, or one that exists found by name or ID (only issues that can be one).
  const attachForm = html`<form method="post" action="${action}" class="is-attach">${hidden}<input type="hidden" name="action" value="sub">
      <label class="is-attach__find">${raw(icon('search', 14))}<span class="db-sr">Find an issue by name or ID</span><input class="db-input" name="title" placeholder="Find an issue by name or ID" maxlength="200" required autocomplete="off" data-issue-mentions data-issue-find data-free data-except="${issue.id}"></label>
      ${button('Add', { tone: 'primary' })}
    </form>`;
  const newSub = `${context.basePath}/issues/new?parent=${encodeURIComponent(issue.id)}`;

  const agent = codingInstruction(issue, options.statuses);
  const moreItem = (glyph: string, label: string, hint: string, control: RawHtml) =>
    html`<div class="is-menu__item">${raw(icon(glyph, 16))}<span class="is-menu__text"><strong>${label}</strong><small>${hint}</small></span>${control}</div>`;
  const firstOpen = options.statuses.find((s) => !s.closed);
  // Ignore closes it without a fix; the Ignored column is added the first time it is needed.
  const ignoreForm = (asButton: boolean) =>
    html`<form method="post" action="${action}" class="${asButton ? 'is-ignore' : 'is-menu__row'}">${hidden}<input type="hidden" name="action" value="ignore">${
      asButton
        ? html`<button type="submit" class="db-btn">${raw(icon('close', 15))}<span>Ignore issue</span></button>`
        : html`<button type="submit" class="is-menu__item" role="menuitem">${raw(icon('close', 16))}<span class="is-menu__text"><strong>Ignore issue</strong><small>Closes it without a fix. Repeats join it quietly.</small></span></button>`
    }</form>`;
  // A captured error shows Ignore issue in the panel; anything else keeps it under More.
  const ignoreOut = edit && !issue.status.closed && issue.origin === 'captured';
  const more = edit
    ? html`<details class="is-more">
  <summary class="db-btn is-more__btn" aria-label="More actions">${raw(icon('more', 16))}</summary>
  <div class="is-pop is-menu" role="menu">
    ${
      issue.github
        ? null
        : options.githubReady
          ? html`<form method="post" action="${action}" class="is-menu__row">${hidden}<input type="hidden" name="action" value="github"><button type="submit" class="is-menu__item" role="menuitem">${raw(icon('github', 16))}<span class="is-menu__text"><strong>Create GitHub issue</strong><small>With the error and steps, kept in sync.</small></span></button></form>`
          : html`<a class="is-menu__item" role="menuitem" href="${context.basePath}/issues/settings#github">${raw(icon('github', 16))}<span class="is-menu__text"><strong>Connect GitHub</strong><small>Send issues to a repository and keep them in sync.</small></span></a>`
    }
    ${
      issue.roadmap
        ? html`<a class="is-menu__item" role="menuitem" href="${context.basePath}/roadmap?roadmap=${encodeURIComponent(issue.roadmap.id)}">${raw(icon('roadmap', 16))}<span class="is-menu__text"><strong>On ${issue.roadmap.name}</strong><small>Its card moves with the status.</small></span></a>`
        : internal.length
          ? moreItem(
              'roadmap',
              'Add to roadmap',
              'A card on an internal roadmap.',
              html`<form method="post" action="${action}" class="is-inline">${hidden}<input type="hidden" name="action" value="roadmap"><label><span class="db-sr">Roadmap</span>${select(
                'roadmapId',
                internal[0]!.id,
                internal.map((r) => ({ value: r.id, label: r.name })),
              )}</label>${button('Add')}</form>`,
            )
          : null
    }
    ${moreItem(
      'layers',
      'Merge duplicates',
      'Fold repeat reports of the same problem into this one.',
      html`<form method="post" action="${action}" class="is-inline">${hidden}<input type="hidden" name="action" value="merge"><input class="db-input is-grow" name="keys" placeholder="#${prefix}-4, #${prefix}-7" aria-label="Issue IDs to merge" data-issue-mentions data-except="${issue.id}">${button('Merge')}</form>`,
    )}
    ${
      issue.status.closed
        ? firstOpen
          ? html`<form method="post" action="${action}" class="is-menu__row">${hidden}<input type="hidden" name="action" value="update"><input type="hidden" name="statusId" value="${firstOpen.id}"><button type="submit" class="is-menu__item" role="menuitem">${raw(icon('refresh', 16))}<span class="is-menu__text"><strong>Reopen</strong><small>Back to ${firstOpen.name}.</small></span></button></form>`
          : null
        : ignoreOut
          ? null
          : ignoreForm(false)
    }
    <span class="is-menu__sep" role="separator"></span>
    ${html`<div class="is-menu__item is-menu__item--delete">${raw(icon('trash', 16))}<span class="is-menu__text"><strong>Delete issue</strong><small>Removes it and its comments for good. Its roadmap card and GitHub issue stay.</small></span><form method="post" action="${action}" class="is-inline is-delete" data-confirm="Delete ${issue.key}? This cannot be undone.">${hidden}<input type="hidden" name="action" value="delete">${
      issue.subIssues.length
        ? html`<label class="is-delete__subs"><input type="checkbox" name="subIssues" value="delete"><span>Also delete its ${issue.subIssues.length === 1 ? 'sub-issue' : `${String(issue.subIssues.length)} sub-issues`}</span></label>`
        : null
    }${button('Delete', { tone: 'danger', glyph: 'trash' })}</form></div>`}
  </div>
</details>`
    : null;

  const actions = html`<div class="is-actions">
  <button type="button" class="db-btn db-btn--primary" data-copy="is-agent-${issue.id}" data-agent-instruction data-copied-label="Copied"${edit ? raw(` data-issue-start="${action}"`) : null}>${raw(icon('code', 15))}<span>Copy for coding agent</span></button>
  <pre id="is-agent-${issue.id}" hidden>${agent}</pre>
  ${
    edit && !issue.parent
      ? html`<details class="is-addsub">
    <summary class="db-btn">${raw(icon('plus', 15))}<span>Add sub-issue</span></summary>
    <div class="is-pop is-menu">
      <a class="is-menu__item" href="${newSub}">${raw(icon('plus', 16))}<span class="is-menu__text"><strong>New sub-issue</strong><small>Write a new bug, request or task under this one.</small></span></a>
      ${moreItem('search', 'Add an existing issue', 'Find one by name or ID and put it under this one.', attachForm)}
    </div>
  </details>`
      : null
  }
  ${issue.github ? html`<a class="db-btn" href="${raw(safeHref(issue.github.url))}" target="_blank" rel="noopener">${raw(icon('github', 15))}<span>#${String(issue.github.number)}</span></a>` : null}
  ${ignoreOut ? ignoreForm(true) : null}
  ${more}
</div>`;

  const title = edit
    ? html`<details class="is-edit is-edit--title">
  <summary><h2 class="is-panel__title">${issue.title}</h2><span class="db-sr">Edit the name</span></summary>
  <form method="post" action="${action}" class="is-edit__form" data-edit-inline>${hidden}<input type="hidden" name="action" value="update">
    <input class="db-input is-edit__title" name="title" value="${issue.title}" maxlength="200" required aria-label="Name">
    <button class="db-sr" type="submit">Save</button>
  </form>
</details>`
    : html`<h2 class="is-panel__title">${issue.title}</h2>`;

  const shown = issue.description
    ? html`<div class="is-desc hw-md">${raw(descriptionHtml(context, issue, options.people))}</div>`
    : null;
  // Click the text itself to edit it; links in it still open.
  const description = html`<section class="is-section">
  <div class="is-section__head"><h3>Description</h3>${edit ? html`<span class="is-save-state" data-save-state aria-live="polite"></span>` : null}</div>
  ${
    edit
      ? html`<details class="is-edit is-edit--desc">
    <summary>${shown ?? html`<span class="is-desc__add">Add a description</span>`}<span class="db-sr">Edit the description</span></summary>
    <form method="post" action="${action}" class="is-edit__form" data-edit-desc>${hidden}<input type="hidden" name="action" value="update">
      <textarea class="db-textarea" name="description" rows="7" data-issue-mentions data-except="${issue.id}" placeholder="What happens, what should happen. Type # to link another issue, @ to tag someone.">${issue.description}</textarea>
      <div class="is-edit__actions">${button('Done')}</div>
    </form></details>`
      : (shown ?? html`<p class="db-muted">No description yet.</p>`)
  }
</section>`;

  const done = issue.subIssues.filter((sub) => sub.status.closed).length;
  const subs = issue.parent
    ? null
    : html`<section class="is-section" id="is-subs">
  <div class="is-section__head"><h3>Sub-issues${issue.subIssues.length ? ` · ${done} of ${issue.subIssues.length} done` : ''}</h3></div>
  ${
    issue.subIssues.length
      ? html`<div class="is-progress" role="progressbar" aria-label="Sub-issues done" aria-valuemin="0" aria-valuemax="${String(issue.subIssues.length)}" aria-valuenow="${String(done)}"><i style="width:${String(Math.round((done / issue.subIssues.length) * 100))}%"></i></div>
  <ul class="is-subs">${join(
    issue.subIssues.map(
      (sub) =>
        html`<li><a href="${raw(safeHref(issuesHref(context, { ...options.filters, issue: sub.id })))}">${kindIcon(sub.kind)}<span class="is-key">${sub.key}</span><span class="is-subs__title">${sub.title}</span>${statusChip(sub.status)}</a>${
          edit
            ? html`<form method="post" action="${context.basePath}/issues/${encodeURIComponent(sub.id)}">${hidden}<input type="hidden" name="action" value="update"><input type="hidden" name="parentId" value=""><button class="is-x" type="submit" aria-label="Take ${sub.key} out">${raw(icon('close', 13))}</button></form>`
            : null
        }</li>`,
    ),
  )}</ul>`
      : edit
        ? null
        : html`<p class="db-muted">None yet.</p>`
  }
  ${
    edit
      ? html`<div class="is-subadd">
    <a class="is-subadd__btn" href="${newSub}">${raw(icon('plus', 14))}<span>New sub-issue</span></a>
    <details class="is-subadd__find"><summary class="is-subadd__btn">${raw(icon('search', 14))}<span>Add an existing issue</span></summary>${attachForm}</details>
  </div>`
      : null
  }
</section>`;

  const error =
    issue.origin === 'captured' && issue.message
      ? html`<section class="is-section">
  <div class="is-section__head"><h3>The error</h3><span class="is-small">${plural(issue.occurrences, 'time')} · ${plural(issue.people, 'person', 'people')}</span></div>
  <pre class="is-code">${issue.message}</pre>
  ${typeof issue.detail.stack === 'string' && issue.detail.stack ? html`<details class="is-stack"><summary>Stack</summary><pre class="is-code">${issue.detail.stack}</pre></details>` : null}
  ${
    issue.occurrences_.length
      ? html`<ul class="is-events">${join(
          issue.occurrences_
            .slice(0, 8)
            .map(
              (event) =>
                html`<li><span>${relativeTime(event.at, dates)}</span><span class="is-path">${event.path ?? ''}</span><span class="db-muted">${event.browser ?? ''}</span>${
                  event.contactId
                    ? html`<a href="${context.basePath}/contacts/${encodeURIComponent(event.contactId)}">${event.contactName ?? 'Contact'}</a>`
                    : html`<span class="db-muted">Visitor</span>`
                }</li>`,
            ),
        )}</ul>`
      : null
  }
</section>`
      : null;

  const conversations = issue.conversationList.length
    ? html`<section class="is-section">
  <div class="is-section__head"><h3>Conversations</h3><span class="is-small">${String(issue.conversationList.length)}</span></div>
  <ul class="is-convos">${join(
    issue.conversationList.map(
      (c) =>
        html`<li><a href="${context.basePath}/conversations/${encodeURIComponent(c.id)}"><strong>${c.contactName ?? 'Visitor'}</strong><span>${c.snippet || 'No message'}</span></a><span class="is-small">${relativeTime(c.at, dates)}</span></li>`,
    ),
  )}</ul>
</section>`
    : null;

  const facts = html`<p class="is-facts">${
    issue.origin === 'captured'
      ? `Caught by the widget ${relativeTime(issue.firstSeen, dates)}, last seen ${relativeTime(issue.lastSeen, dates)}.`
      : issue.origin === 'reported'
        ? `Reported from a conversation ${relativeTime(issue.createdAt, dates)}.`
        : issue.origin === 'github'
          ? `Came in from GitHub ${relativeTime(issue.createdAt, dates)}.`
          : `Added by the team ${relativeTime(issue.createdAt, dates)}.`
  }${issue.regressedAt ? ` It came back after a fix ${relativeTime(issue.regressedAt, dates)}.` : ''}${issue.tier === 'bug' && issue.tierReason ? ` ${issue.tierReason}` : ''}</p>`;

  const activity = activitySection(context, issue, {
    edit,
    action,
    hidden,
    people: options.people,
  });

  return html`<aside class="is-panel" aria-label="${issue.key}">
  <div class="is-grip" data-issue-grip role="separator" aria-orientation="vertical" aria-label="Resize the panel" tabindex="0"></div>
  <div class="is-panel__top">
    ${
      issue.parent
        ? html`<a class="is-back-link" href="${raw(safeHref(issuesHref(context, { ...options.filters, issue: issue.parent.id })))}">${raw(icon('back', 14))}<span>${issue.parent.key}</span></a>`
        : null
    }
    <span class="is-key is-key--chip">${issue.key}</span>${statusChip(issue.status)}${edit ? null : kindChip(issue.kind)}
    ${
      edit
        ? html`<form method="post" action="${action}" data-autosubmit class="is-kindform">${hidden}<input type="hidden" name="action" value="update"><label><span class="db-sr">Type</span>${select(
            'kind',
            issue.kind,
            [
              { value: 'bug', label: 'Bug' },
              { value: 'feature', label: 'Feature request' },
              { value: 'task', label: 'Task' },
            ],
          )}</label><button class="db-btn" type="submit">Save</button></form>`
        : null
    }
    <a class="is-close" href="${raw(safeHref(close))}" aria-label="Close">${raw(icon('close', 16))}</a>
  </div>
  ${
    issue.parent
      ? html`<div class="is-partof"><span class="is-partof__text">Part of <a href="${raw(safeHref(issuesHref(context, { ...options.filters, issue: issue.parent.id })))}"><b>${issue.parent.key}</b> ${issue.parent.title}</a></span>${
          edit
            ? html`<form method="post" action="${action}" class="is-partof__out">${hidden}<input type="hidden" name="action" value="update"><input type="hidden" name="parentId" value=""><button type="submit" class="is-partof__btn" title="Take it out of ${issue.parent.key}, as an issue of its own">Make parent issue</button></form>`
            : null
        }</div>`
      : null
  }
  ${title}
  ${facts}
  ${controls}
  ${actions}
  ${description}
  ${subs}
  ${error}
  ${conversations}
  ${activity}
</aside>`;
}

/** Who did something, for History: a person's name, the coding agent, GitHub, or the team. */
function actorName(actor: string | null): string {
  if (!actor) return 'The team';
  if (actor === 'agent') return 'Coding agent';
  if (actor === 'github') return 'GitHub';
  if (actor === 'helpwell') return 'HelpWell';
  return actor;
}

/** A comment's Markdown, with `#ACME-12` linking that issue, as in descriptions. */
function commentHtml(
  context: Pick<DashboardContext, 'basePath'>,
  body: string,
  refs: IssueDetail['refs'],
  people: Pick<IssuePerson, 'id' | 'name'>[],
): string {
  return descriptionHtml(context, { description: body, refs }, people);
}

/**
 * The comment box and History: what the team wrote and what happened to the issue, newest
 * first, in one timeline. A comment can be edited or removed from its own menu.
 */
function activitySection(
  context: DashboardContext,
  issue: IssueDetail,
  options: { edit: boolean; action: string; hidden: RawHtml; people: IssuePerson[] },
): RawHtml {
  const dates = { locale: context.locale, timeZone: context.timeZone };
  type Entry =
    | { at: Date; comment: IssueDetail['comments'][number] }
    | { at: Date; change: IssueDetail['history'][number] };
  const entries: Entry[] = [
    ...issue.comments.map((comment) => ({ at: comment.createdAt, comment })),
    ...issue.history.map((change) => ({ at: change.at, change })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());
  const box = options.edit
    ? html`<form method="post" action="${options.action}" class="is-comment-box">${options.hidden}<input type="hidden" name="action" value="comment">
    <textarea class="db-textarea" name="body" rows="3" required maxlength="10000" data-issue-mentions data-except="${issue.id}" placeholder="Write a comment. Type # to link an issue, @ to tag someone."></textarea>
    <div class="is-comment-box__foot">
      ${
        options.people.length
          ? html`<label class="is-comment-as"><span>As</span>${select('author', '', [
              { value: '', label: 'The team' },
              ...options.people.map((p) => ({ value: p.name, label: p.name })),
            ])}</label>`
          : html`<span></span>`
      }
      ${button('Comment', { tone: 'primary' })}
    </div>
  </form>`
    : null;
  const item = (entry: Entry): RawHtml => {
    if ('comment' in entry) {
      const c = entry.comment;
      const name = c.author ?? 'The team';
      return html`<li class="is-hist is-hist--comment" id="comment-${c.id}">
      <span class="is-hist__avatar" aria-hidden="true">${initialsOf(name)}</span>
      <div class="is-hist__body">
        <div class="is-hist__head"><strong>${name}</strong><span class="is-small">${relativeTime(c.createdAt, dates)}${c.editedAt ? ' · edited' : ''}</span>${
          options.edit
            ? html`<details class="is-more is-hist__menu"><summary class="is-x" aria-label="Comment options">${raw(icon('more', 14))}</summary>
          <div class="is-pop is-menu" role="menu">
            <div class="is-menu__item">${raw(icon('article', 16))}<span class="is-menu__text"><strong>Edit</strong></span><form method="post" action="${options.action}" class="is-edit__form">${options.hidden}<input type="hidden" name="action" value="comment-edit"><input type="hidden" name="commentId" value="${c.id}"><textarea class="db-textarea" name="body" rows="3" required maxlength="10000" data-issue-mentions>${c.body}</textarea>${button('Save', { tone: 'primary' })}</form></div>
            <form method="post" action="${options.action}" class="is-menu__row">${options.hidden}<input type="hidden" name="action" value="comment-remove"><input type="hidden" name="commentId" value="${c.id}"><button type="submit" class="is-menu__item" role="menuitem">${raw(icon('trash', 16))}<span class="is-menu__text"><strong>Remove</strong></span></button></form>
          </div></details>`
            : null
        }</div>
        <div class="is-hist__text hw-md is-desc">${raw(commentHtml(context, c.body, issue.refs, options.people))}</div>
      </div>
    </li>`;
    }
    const h = entry.change;
    return html`<li class="is-hist is-hist--change"><span class="is-hist__dot" aria-hidden="true"></span><div class="is-hist__body"><span><strong>${actorName(h.actor)}</strong> ${h.text}</span><span class="is-small">${relativeTime(h.at, dates)}</span></div></li>`;
  };
  return html`<section class="is-section is-activity" id="is-activity">
  <div class="is-section__head"><h3>Comments</h3>${issue.comments.length ? html`<span class="is-small">${String(issue.comments.length)}</span>` : null}</div>
  ${box}
  <div class="is-section__head is-section__head--hist"><h3>History</h3></div>
  ${
    entries.length
      ? html`<ol class="is-history">${join(entries.map(item))}</ol>`
      : html`<p class="db-muted">Nothing yet.</p>`
  }
</section>`;
}

function initialsOf(name: string): string {
  return (
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? '')
      .join('')
      .toUpperCase() || '?'
  );
}

/* ---------------------------------------------------------------- New issue */

export interface NewIssueValues {
  title: string;
  kind: IssueKind;
  description: string;
  statusId: string;
  assigneeId: string;
  dueOn: string;
  estimate: string;
  parentId: string;
  roadmapId: string;
  conversationId: string;
}

export function newIssuePage(
  context: DashboardContext,
  values: NewIssueValues,
  options: {
    statuses: IssueStatus[];
    people: IssuePerson[];
    roadmaps: RoadmapSummary[];
    parent: { id: string; key: string; title: string } | null;
    conversation: { id: string; who: string } | null;
    error?: string | null;
    /** Where the new issue lands afterwards: the list or the board. */
    view?: 'list' | 'board';
  },
): RawHtml {
  const internal = options.roadmaps.filter((r) => r.visibility === 'internal');
  const kinds: { value: IssueKind; label: string; hint: string }[] = [
    { value: 'bug', label: 'Bug', hint: 'Something is broken.' },
    { value: 'feature', label: 'Feature request', hint: 'Something people want.' },
    { value: 'task', label: 'Task', hint: 'Work the team means to do.' },
  ];
  return html`<form class="is-new db-card" method="post" action="${context.basePath}/issues/new">
  ${options.error ? notice('bad', options.error) : null}
  ${options.view === 'board' ? html`<input type="hidden" name="view" value="board">` : null}
  ${options.conversation ? html`<input type="hidden" name="conversationId" value="${options.conversation.id}"><p class="is-new__from">${raw(icon('conversations', 15))}<span>From the conversation with ${options.conversation.who}</span></p>` : null}
  ${options.parent ? html`<input type="hidden" name="parentId" value="${options.parent.id}"><p class="is-new__from">${raw(icon('layers', 15))}<span>A sub-issue of ${options.parent.key} · ${options.parent.title}</span></p>` : null}
  <fieldset class="is-kinds">
    <legend class="db-field__label">Type</legend>
    ${join(
      kinds.map(
        (kind) =>
          html`<label class="is-kindpick"><input type="radio" name="kind" value="${kind.value}"${values.kind === kind.value ? raw(' checked') : null}><span class="is-kindpick__box">${kindIcon(kind.value)}<strong>${kind.label}</strong><span class="db-muted">${kind.hint}</span></span></label>`,
      ),
    )}
  </fieldset>
  ${field('Title', html`<input class="db-input" name="title" value="${values.title}" maxlength="200" required autofocus placeholder="What is wrong, or what to do">`)}
  ${field(
    html`Description <span class="db-field__opt">(optional)</span>`,
    html`<textarea class="db-textarea" name="description" rows="8" data-issue-mentions placeholder="Steps, what should happen, links. Type # to link another issue, @ to tag someone.">${values.description}</textarea>`,
    'Markdown works. #ID links another issue.',
  )}
  <div class="is-new__row">
    ${field(
      'Status',
      select(
        'statusId',
        values.statusId,
        options.statuses.map((s) => ({ value: s.id, label: s.name })),
      ),
    )}
    ${field('Assignee', select('assigneeId', values.assigneeId, [{ value: '', label: 'Nobody' }, ...options.people.map((p) => ({ value: p.id, label: p.name }))]))}
    ${field('Due', html`<input class="db-input" type="date" name="dueOn" value="${values.dueOn}">`)}
    ${field('Estimate', html`<span class="is-estimate">${estimateInputs(values.estimate, '2')}</span>`)}
  </div>
  ${
    internal.length && !options.parent
      ? field(
          'Roadmap',
          select('roadmapId', values.roadmapId, [
            { value: '', label: 'Not on a roadmap' },
            ...internal.map((r) => ({ value: r.id, label: r.name })),
          ]),
          'Only internal roadmaps: issues never go on the one customers see.',
        )
      : null
  }
  <div class="is-new__foot">
    ${button('Cancel', { href: `${context.basePath}/issues${options.view === 'board' ? '?view=board' : ''}` })}
    ${button('Create issue', { tone: 'primary', glyph: 'plus' })}
  </div>
</form>
${clientScript(context, 'issues', { api: context.apiPath, base: `${context.basePath}/issues` })}`;
}

/* ----------------------------------------------------------------- settings */

export interface IssueSettingsData {
  settings: Settings;
  statuses: IssueStatus[];
  people: IssuePerson[];
  githubPeople: GithubPerson[] | null;
  githubError: string | null;
  tokenSet: boolean;
  webhookSecretSet: boolean;
  webhookUrl: string;
  repository: string | null;
  noticeText: string | null;
  error: string | null;
}

/** Twelve column colors, shown in two rows of six. */
const COLORS = [
  'red',
  'orange',
  'yellow',
  'green',
  'teal',
  'cyan',
  'blue',
  'indigo',
  'purple',
  'pink',
  'gray',
  'slate',
];
const STAGES = [
  { value: '', label: 'No roadmap stage' },
  { value: 'under_review', label: 'Under review' },
  { value: 'planned', label: 'Planned' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'shipped', label: 'Shipped' },
];

export function issueSettingsPage(context: DashboardContext, data: IssueSettingsData): RawHtml {
  const issues = data.settings.issues;
  const base = `${context.basePath}/issues/settings`;
  const project = issues.project;

  const capture = settingsGroup(
    'capture',
    'Catching errors',
    'The widget already runs on your site, so it can see what breaks there.',
    card(
      null,
      null,
      toggle(
        'Capture errors from the widget',
        'JavaScript errors and unhandled promise rejections on pages with the widget become issues. The same error is one issue, counted by how often and by how many people. Only the message, the stack and the page path are kept.',
        issues.captureErrors,
        'issues.captureErrors',
      ),
      toggle(
        'Reopen a fixed issue that comes back',
        'An error seen again after its issue was closed as fixed goes back to the first open status. Ignored issues stay ignored.',
        issues.reopenOnReturn,
        'issues.reopenOnReturn',
      ),
    ),
  );

  const ids = settingsGroup(
    'ids',
    'Issue IDs',
    null,
    card(
      null,
      null,
      field(
        'ID prefix',
        textInput('prefix', issues.keyPrefix, { patch: 'issues.keyPrefix', maxLength: 10 }),
        `Issues are numbered ${issues.keyPrefix}-1, ${issues.keyPrefix}-2 and so on. Type # in a description to link one.`,
      ),
    ),
  );

  const statusRows = data.statuses.map(
    (status, i) => html`<li class="is-strow">
    <input type="hidden" name="id" value="${status.id}">
    <label class="is-strow__name"><span class="db-sr">Name</span><input class="db-input" name="name" value="${status.name}" maxlength="40" required></label>
    <label><span class="db-sr">Colour</span>${select(
      'color',
      status.color,
      COLORS.map((c) => ({ value: c, label: c[0]!.toUpperCase() + c.slice(1) })),
    )}</label>
    <label class="is-strow__closed"><input type="checkbox" name="closed" value="${String(i)}"${status.closed ? raw(' checked') : null}><span>Closed</span></label>
    <label><span class="db-sr">Roadmap stage</span>${select('roadmapStage', status.roadmapStage ?? '', STAGES)}</label>
    <label><span class="db-sr">GitHub project status</span>${
      project?.options.length
        ? select('githubStatus', status.githubStatus ?? '', [
            { value: '', label: 'No GitHub status' },
            ...project.options.map((o) => ({ value: o.name, label: o.name })),
          ])
        : html`<input class="db-input" name="githubStatus" value="${status.githubStatus ?? ''}" placeholder="GitHub status" maxlength="80">`
    }</label>
    <span class="is-strow__move">
      <button class="is-x" type="submit" name="move" value="up:${String(i)}" aria-label="Move ${status.name} up"${i === 0 ? raw(' disabled') : null}>${raw(icon('chevron', 13))}</button>
      <button class="is-x" type="submit" name="remove" value="${String(i)}" aria-label="Remove ${status.name}">${raw(icon('trash', 13))}</button>
    </span>
  </li>`,
  );
  const statuses = settingsGroup(
    'statuses',
    'Statuses',
    'Each status is a column on the board: open or closed, it can move a card on an internal roadmap to a stage, and matches a status on your GitHub project.',
    card(
      null,
      null,
      html`<form method="post" action="${base}/statuses" class="is-statuses">
  <ol class="is-strows">${join(statusRows)}</ol>
  <div class="is-strow is-strow--new">
    <label class="is-strow__name"><span class="db-sr">New status</span><input class="db-input" name="newName" placeholder="Add a status" maxlength="40"></label>
  </div>
  <div class="is-roles">
    ${field(
      'Completed column',
      select('completion', String(data.statuses.findIndex((s) => s.completion)), [
        { value: '-1', label: 'None' },
        ...data.statuses.map((s, i) => ({ value: String(i), label: s.name })),
      ]),
      'Checking off a card and a fix put the issue here. It always counts as closed.',
    )}
    ${field(
      'Working column',
      select('started', String(data.statuses.findIndex((s) => s.started)), [
        { value: '-1', label: 'None' },
        ...data.statuses.map((s, i) => ({ value: String(i), label: s.name })),
      ]),
      'Copy for coding agent moves an open issue here, so the board shows someone is on it.',
    )}
  </div>
  <div class="is-new__foot">${button('Save statuses', { tone: 'primary' })}</div>
</form>`,
    ),
  );

  const loginChoices = data.githubPeople?.length
    ? [
        { value: '', label: 'No GitHub username' },
        ...data.githubPeople.map((p) => ({ value: p.login, label: `@${p.login}` })),
      ]
    : null;
  const loginControl = (value: string) =>
    loginChoices
      ? select(
          'githubLogin',
          value,
          loginChoices.some((c) => c.value === value)
            ? loginChoices
            : [...loginChoices, { value, label: `@${value}` }],
        )
      : html`<input class="db-input" name="githubLogin" value="${value}" placeholder="GitHub username" maxlength="39">`;
  const people = settingsGroup(
    'people',
    'People',
    'Who issues are assigned to. Each person’s GitHub username is who their issues are assigned to on GitHub, and an assignee set on GitHub comes back as them.',
    card(
      null,
      data.githubPeople?.length
        ? `The usernames come from the people who can be assigned issues in ${data.repository}.`
        : data.githubError
          ? data.githubError
          : data.repository && data.tokenSet
            ? null
            : 'Connect GitHub below to pick usernames from your repository instead of typing them.',
      data.people.length
        ? html`<ul class="is-people">${join(
            data.people.map(
              (
                person,
              ) => html`<li><form method="post" action="${base}/people/${encodeURIComponent(person.id)}" class="is-person">
      <label><span class="db-sr">Name</span><input class="db-input" name="name" value="${person.name}" maxlength="80" required></label>
      <label><span class="db-sr">GitHub username</span>${loginControl(person.githubLogin ?? '')}</label>
      ${button('Save', { name: 'action', value: 'save' })}
      <button class="is-x" type="submit" name="action" value="remove" aria-label="Remove ${person.name}">${raw(icon('trash', 13))}</button>
    </form></li>`,
            ),
          )}</ul>`
        : null,
      html`<form method="post" action="${base}/people" class="is-person is-person--new">
  <label><span class="db-sr">Name</span><input class="db-input" name="name" placeholder="Name" maxlength="80"></label>
  <label><span class="db-sr">GitHub username</span>${loginControl('')}</label>
  ${button('Add person', { glyph: 'plus' })}
</form>`,
    ),
  );

  const repoHint = data.repository
    ? `Issues go to ${data.repository}.`
    : 'Set the repository issues go to: owner/name.';
  const github = settingsGroup(
    'github',
    'GitHub',
    'Send issues to GitHub, put them on a GitHub project, and keep status and assignee in step both ways.',
    subCard(
      'Repository and token',
      null,
      field(
        'Repository',
        textInput('repository', issues.repository, {
          patch: 'issues.repository',
          placeholder: data.settings.changelog.repo || 'owner/name',
        }),
        data.settings.changelog.repo && !issues.repository
          ? `Empty: the changelog’s repository, ${data.settings.changelog.repo}.`
          : repoHint,
      ),
      html`<div class="is-envrow"><span class="db-field__label">GITHUB_TOKEN</span>${
        data.tokenSet
          ? html`<span class="is-status is-status--green">Set</span>`
          : html`<span class="is-status is-status--gray">Not set</span>`
      }<span class="db-field__hint">A fine-grained token with Issues read and write on the repository, and Projects read and write on the organization for a project. It lives in your environment, never in settings.</span></div>`,
      select(
        'githubMode',
        issues.githubMode,
        [
          { value: 'manual', label: 'Send an issue to GitHub when someone chooses' },
          { value: 'auto', label: 'Send every new issue to GitHub as it arrives' },
        ],
        { patch: 'issues.githubMode' },
      ),
    ),
    subCard(
      'Project',
      project
        ? `New GitHub issues go on ${project.title}, and its Status column follows each issue’s status.`
        : 'Paste a GitHub project’s address to put new GitHub issues on it.',
      html`<form method="post" action="${base}/project" class="is-inline" data-setting="issues.project">
  <label class="is-grow"><span class="db-sr">Project address</span><input class="db-input" name="project" value="${project?.url ?? ''}" placeholder="https://github.com/orgs/acme/projects/3"></label>
  ${button(project ? 'Update' : 'Connect project', { glyph: 'github' })}
  ${project ? button('Disconnect', { name: 'action', value: 'disconnect' }) : null}
</form>`,
      toggle(
        'Add new GitHub issues to the project',
        project
          ? `Statuses on ${project.title}: ${project.options.map((o) => o.name).join(', ') || 'none found'}.`
          : 'Once a project is connected, each new GitHub issue goes on it.',
        issues.addToProject,
        'issues.addToProject',
      ),
    ),
    subCard(
      'Sync back from GitHub',
      'Closing, reopening or assigning a GitHub issue, or moving its card on the project, changes the issue here.',
      html`<ol class="is-steps">
  <li>In the repository on GitHub, open Settings, then Webhooks, then Add webhook.</li>
  <li>Payload URL: <code>${data.webhookUrl}</code>. Content type: application/json.</li>
  <li>Secret: the value of <code>GITHUB_WEBHOOK_SECRET</code> where HelpWell runs ${
    data.webhookSecretSet
      ? html`<span class="is-status is-status--green">Set</span>`
      : html`<span class="is-status is-status--gray">Not set</span>`
  }.</li>
  <li>Pick “Let me select individual events”, tick Issues, and click Add webhook. For a project, add the same webhook to the organization with Projects v2 items ticked.</li>
</ol>`,
    ),
  );

  return html`${data.noticeText ? notice('good', data.noticeText) : null}
${data.error ? notice('bad', data.error) : null}
<div class="wg-groups">
${capture}
${ids}
${statuses}
${people}
${github}
</div>`;
}

/* ------------------------------------------------------------ conversations */

/** The Issues box on a conversation's page: the issues it is on, Create issue and Add to an issue. */
export function conversationIssuesBox(
  context: DashboardContext,
  conversationId: string,
  issues: IssueSummary[],
): RawHtml {
  const edit = can(context, 'content');
  return html`<section class="db-card is-convbox" aria-label="Issues">
  <h2 class="db-card__title">Issues</h2>
  ${
    issues.length
      ? html`<ul class="is-subs">${join(
          issues.map(
            (issue) =>
              html`<li><a href="${context.basePath}/issues?issue=${encodeURIComponent(issue.id)}">${kindIcon(issue.kind)}<span class="is-key">${issue.key}</span><span class="is-subs__title">${issue.title}</span>${statusChip(issue.status)}</a></li>`,
          ),
        )}</ul>`
      : html`<p class="db-card__hint">Not on an issue. Turn it into one when it is a bug or a request worth tracking.</p>`
  }
  ${
    edit
      ? html`<div class="is-convbox__actions">
    ${button('Create issue', { href: `${context.basePath}/issues/new?conversation=${encodeURIComponent(conversationId)}`, glyph: 'plus' })}
    <form method="post" action="${context.basePath}/issues/attach" class="is-inline">
      <input type="hidden" name="conversationId" value="${conversationId}">
      <label class="is-grow"><span class="db-sr">Issue ID</span><input class="db-input" name="key" placeholder="Add to an issue: #ID" data-issue-mentions required></label>
      ${button('Add')}
    </form>
  </div>${clientScript(context, 'issues', { api: context.apiPath, base: `${context.basePath}/issues` })}`
      : null
  }
</section>`;
}
