/**
 * How one engagement is doing: its counts for a range, where people leave a
 * tour, and what a survey's answers add up to, with every response in a
 * table and a CSV of the lot.
 */

import type {
  Engagement,
  EngagementPeople,
  EngagementPeopleState,
  EngagementResults,
  QuestionResult,
  SurveyEngagement,
  SurveySession,
} from '@helpwell/core/repos';
import { html, icon, join, type RawHtml, raw } from '@helpwell/ui';
import {
  avatar,
  button,
  card,
  empty,
  formatDateTime,
  percent,
  rankedBars,
  relativeTime,
  segment,
  stat,
} from '../components.js';
import type { DashboardContext } from '../layout.js';

export const RANGES = ['7d', '30d', '90d'] as const;
export type Range = (typeof RANGES)[number];

export function rangeFrom(value: string | null): Range {
  return RANGES.find((r) => r === value) ?? '30d';
}

export function sinceFor(range: Range, now = new Date()): Date {
  const days = range === '7d' ? 7 : range === '90d' ? 90 : 30;
  return new Date(now.getTime() - days * 86_400_000);
}

const RANGE_LABELS: Record<Range, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
};

/** The people panel, when a count was pressed (`?who=`). */
export interface PeopleView {
  who: EngagementPeopleState;
  q: string;
  /** How many rows are asked for: "Show more" adds 50. */
  n: number;
  data: EngagementPeople;
}

/** Which count `?who=` names, or null for none (the panel is closed). */
export function whoFrom(value: string | null): EngagementPeopleState | null {
  return (['seen', 'clicked', 'dismissed', 'completed'] as const).find((w) => w === value) ?? null;
}

const WHO_WORDS: Record<EngagementPeopleState, { chip: string; heading: string }> = {
  seen: { chip: 'Impressions', heading: 'Saw it' },
  clicked: { chip: 'Clicks', heading: 'Clicked' },
  dismissed: { chip: 'Dismissals', heading: 'Dismissed' },
  completed: { chip: 'Completions', heading: 'Finished' },
};

export function resultsPage(
  context: DashboardContext,
  engagement: Engagement,
  results: EngagementResults,
  sessions: readonly SurveySession[],
  range: Range,
  people: PeopleView | null = null,
): RawHtml {
  const base = `${context.basePath}/engage/${encodeURIComponent(engagement.id)}`;
  const s = results.stats;
  const here = `${base}/results?range=${range}`;
  const counts: Record<EngagementPeopleState, number> = {
    seen: s.seen,
    clicked: s.clicked,
    dismissed: s.dismissed,
    completed: s.completed,
  };
  /** A count above zero is a link that opens the people behind it. */
  const count = (who: EngagementPeopleState) => {
    const value = counts[who];
    const inner = html`<p class="db-stat__label">${WHO_WORDS[who].chip}</p>
  <p class="db-stat__value db-nums">${String(value)}</p>`;
    if (!value) return html`<div class="db-stat">${inner}</div>`;
    const on = people?.who === who;
    return html`<a class="db-stat en-stat-open${on ? ' is-on' : ''}" href="${here}&who=${who}"${on ? raw(' aria-current="true"') : null}>${inner}<span class="en-stat-who">See who${raw(icon('chevron', 13))}</span></a>`;
  };
  const goal = engagement.kind === 'tour' || engagement.kind === 'survey' ? 'finished' : 'clicked';

  // `.ek-editor` keeps the editor's page shell (the icon rail, the white top bar) on its Results tab.
  return html`<div class="ek-editor ek-results">
<div class="db-toolbar">
  ${segment(
    RANGES.map((r) => ({
      label: RANGE_LABELS[r],
      href: `${base}/results?range=${r}`,
      current: r === range,
    })),
  )}
</div>
<div class="db-grid db-grid--4" style="margin-bottom:14px">
  ${count('seen')}
  ${count('clicked')}
  ${count('dismissed')}
  ${count('completed')}
</div>
${card(
  'Conversion',
  `The share of impressions that ${goal}${engagement.kind === 'hotspot' ? ' (opening the beacon counts)' : ''}.`,
  html`<p class="en-big db-nums">${percent(s.conversionRate, 1)}</p>
  <p class="db-muted">${s.conversions} of ${s.seen}, from ${s.people} ${s.people === 1 ? 'person' : 'people'}.</p>`,
)}
${results.funnel ? funnelCard(engagement, results.funnel) : null}
${results.survey ? surveyCards(context, engagement as SurveyEngagement, results, sessions, range) : null}
</div>${people ? peoplePanel(context, people, counts, here) : null}`;
}

function funnelCard(
  engagement: Engagement,
  funnel: NonNullable<EngagementResults['funnel']>,
): RawHtml {
  if (funnel.every((step) => step.people === 0)) {
    return card(
      'Drop-off by step',
      null,
      html`<p class="db-muted">Nobody has started this tour in this range.</p>`,
    );
  }
  return card(
    'Drop-off by step',
    'How many people saw each step, and how many the step before lost.',
    rankedBars(
      funnel.map((step) => ({
        label: `Step ${step.step}`,
        value: step.people,
        suffix: `${step.people}${step.dropOff === null ? '' : ` (−${percent(step.dropOff)})`}`,
      })),
    ),
    engagement.kind === 'tour'
      ? html`<p class="db-field__hint">A step skipped because its element was missing counts as not seen.</p>`
      : null,
  );
}

function surveyCards(
  context: DashboardContext,
  survey: SurveyEngagement,
  results: EngagementResults,
  sessions: readonly SurveySession[],
  range: Range,
): RawHtml {
  const data = results.survey!;
  const csv = `${context.basePath}/engage/${encodeURIComponent(survey.id)}/responses.csv?range=${range}`;
  return html`${join(data.questions.map((q) => questionCard(q)))}
${card(
  `Responses (${data.sessions})`,
  'One row per person going through the survey, newest first. The most recent 50 are shown; the CSV has all of them in the range.',
  html`<div class="db-toolbar">${button('Export CSV', { href: csv, glyph: 'download' })}</div>`,
  sessions.length === 0
    ? empty('engage', 'No responses yet', 'Answers appear here as soon as they are given.')
    : html`<div class="db-tablewrap"><table class="db-table">
      <thead><tr><th>When</th><th>Who</th>${join(
        survey.survey.questions.map((q) => html`<th title="${q.prompt}">${q.id}</th>`),
      )}</tr></thead>
      <tbody>${join(
        sessions.slice(0, 50).map(
          (row) => html`<tr>
          <td class="db-nums">${formatDateTime(row.at, { locale: context.locale, timeZone: context.timeZone })}</td>
          <td>${
            row.contactId
              ? html`<a class="db-link" href="${context.basePath}/contacts/${encodeURIComponent(row.contactId)}">${row.name ?? row.email ?? 'Visitor'}</a>`
              : 'Anonymous'
          }</td>
          ${join(survey.survey.questions.map((q) => html`<td>${answerText(row, q.id)}</td>`))}
        </tr>`,
        ),
      )}</tbody>
    </table></div>`,
)}`;
}

function answerText(row: SurveySession, questionId: string): string {
  const a = row.answers[questionId];
  if (!a) return '—';
  const picked = a.score !== null ? String(a.score) : a.choices ? a.choices.join(', ') : a.choice;
  if (picked === null) return a.comment ?? '—';
  return a.comment ? `${picked}: ${a.comment}` : picked;
}

function questionCard(q: QuestionResult): RawHtml {
  const title = q.prompt || q.questionId;
  const answers = `${q.answers} ${q.answers === 1 ? 'answer' : 'answers'}`;
  if (q.answers === 0) {
    return card(title, answers, html`<p class="db-muted">No answers in this range.</p>`);
  }
  switch (q.kind) {
    case 'nps': {
      const nps = q.nps!;
      return card(
        title,
        `${answers}. NPS is the share of promoters (9 and 10) minus the share of detractors (0 to 6).`,
        html`<div class="db-grid db-grid--4">
          ${stat('NPS', nps.score === null ? '—' : String(nps.score))}
          ${stat('Promoters', String(nps.promoters))}
          ${stat('Passives', String(nps.passives))}
          ${stat('Detractors', String(nps.detractors))}
        </div>`,
        distribution(q),
        comments(q),
      );
    }
    case 'csat':
    case 'stars':
      return card(
        title,
        answers,
        html`<p class="en-big db-nums">${q.average === null ? '—' : q.average.toFixed(1)} <span class="db-muted">out of 5</span></p>`,
        distribution(q),
        comments(q),
      );
    case 'single':
    case 'multi':
      return card(
        title,
        q.kind === 'multi' ? `${answers}. Each person could pick several.` : answers,
        rankedBars(q.choices.map((c) => ({ label: c.choice, value: c.count }))),
        comments(q),
      );
    case 'text':
      return card(title, answers, comments(q));
  }
}

function distribution(q: QuestionResult): RawHtml {
  return html`<div style="margin-top:12px">${rankedBars(
    q.distribution.map((d) => ({ label: String(d.value), value: d.count })),
  )}</div>`;
}

function comments(q: QuestionResult): RawHtml | null {
  if (q.comments.length === 0) return null;
  return html`<ul class="en-comments">${join(
    q.comments.map(
      (c) =>
        html`<li>${c.score === null ? null : html`<span class="db-pill db-pill--neutral">${c.score}</span> `}${c.text}</li>`,
    ),
  )}</ul>`;
}

/**
 * Who is behind a count: a panel that slides in from the right, the most
 * recent first, each name opening the contact. Browser sessions without a
 * contact are only counted. Closing is a link back to the results.
 */
export function peoplePanel(
  context: DashboardContext,
  people: PeopleView,
  counts: Record<EngagementPeopleState, number>,
  here: string,
): RawHtml {
  const { data, who, q } = people;
  const opened = `${here}&who=${who}`;
  const total = `${data.total} ${data.total === 1 ? 'person' : 'people'}`;
  const chips = (Object.keys(WHO_WORDS) as EngagementPeopleState[]).filter(
    (w) => counts[w] > 0 || w === who,
  );
  const dates = { locale: context.locale, timeZone: context.timeZone };
  const rows = data.people.map((p) => {
    const name = p.name ?? p.email ?? 'Visitor';
    return html`<li><a class="en-ppl__row" href="${context.basePath}/contacts/${encodeURIComponent(p.contactId)}">
      ${avatar(p.name, p.email, p.contactId)}
      <span class="en-ppl__who"><strong>${name}</strong>${p.name ? html`<small>${p.email ?? 'No email yet'}</small>` : null}</span>
      <span class="en-ppl__when"><time datetime="${p.at.toISOString()}" title="${formatDateTime(p.at, dates)}">${relativeTime(p.at, dates)}</time>${p.times > 1 ? html`<span class="en-ppl__times">${String(p.times)} times</span>` : null}</span>
    </a></li>`;
  });
  const anonymous = data.anonymous
    ? html`<p class="en-ppl__anon"><span aria-hidden="true">${raw(icon('users', 14))}</span>${String(data.anonymous)} ${data.anonymous === 1 ? 'visit' : 'visits'} without a contact, so there is no one to name</p>`
    : null;
  const list = data.people.length
    ? html`<ul class="en-ppl__rows">${join(rows)}</ul>${
        data.more
          ? html`<a class="en-ppl__more" href="${opened}&n=${people.n + 50}${q ? `&q=${encodeURIComponent(q)}` : ''}">Show more</a>`
          : null
      }`
    : html`<p class="en-ppl__none">${q ? `Nobody here matches “${q}”.` : data.anonymous ? 'Only visits without a contact so far.' : 'Nobody in this range yet.'}</p>`;
  // It slides in when it opens, not again for a search or "Show more".
  const enter = !q && people.n <= 50;
  return html`<aside class="en-ppl${enter ? ' is-entering' : ''}" aria-labelledby="en-ppl-title">
  <div class="en-ppl__head">
    <div><h2 id="en-ppl-title">${WHO_WORDS[who].heading} · ${total}</h2><p>Most recent first.</p></div>
    <a class="en-ppl__close" href="${here}" aria-label="Close">${raw(icon('close', 16))}</a>
  </div>
  ${
    chips.length > 1
      ? html`<nav class="en-ppl__chips" aria-label="Which list">${join(
          chips.map(
            (w) =>
              html`<a href="${here}&who=${w}"${w === who ? raw(' class="is-on" aria-current="true"') : null}>${WHO_WORDS[w].chip}<span>${String(counts[w])}</span></a>`,
          ),
        )}</nav>`
      : null
  }
  <form class="en-ppl__search" method="get" role="search">
    <input type="hidden" name="range" value="${here.split('range=')[1] ?? '30d'}">
    <input type="hidden" name="who" value="${who}">
    ${raw(icon('search', 15))}
    <input type="search" name="q" value="${q}" placeholder="Search by name or email" aria-label="Search people">
  </form>
  <div class="en-ppl__list">${list}${anonymous}</div>
</aside>`;
}
