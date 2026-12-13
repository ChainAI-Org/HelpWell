/**
 * HelpWell Cloud, shown inside the open source dashboard.
 *
 * What Cloud adds (human live chat, email tickets, journeys, enrichment, session replays) is not
 * in this package and never runs here. The dashboard only says it exists: a small "HelpWell Cloud"
 * group in the rail whose rows open a preview of the feature, a card on Get set up, a card in
 * Settings, and one note on a conversation the AI left unresolved. Every link to Cloud carries
 * UTM tags (`cloudLink` in @helpwell/core), so a trial can be traced to the install it came from.
 *
 * It stays out of the way: one click hides the rail group and the notes for good (Settings brings
 * them back), the Get set up card can be put away on its own, and nothing pops up or repeats. A
 * host that embeds the dashboard in its own app (as HelpWell Cloud does) turns all of it off with
 * `cloudOffers: false`, and an embedded dashboard has it off unless the host asks.
 */

import { type CloudLinkPlace, cloudLink } from '@helpwell/core';
import { html, icon, join, type RawHtml, raw } from '@helpwell/ui';
import { button } from './components.js';
import type { DashboardContext } from './layout.js';

/** What the person chose about the previews, for this request. Absent: no previews at all. */
export interface CloudOffers {
  /** The rail group and the notes on pages. False once hidden. */
  shown: boolean;
  /** The card on Get set up. */
  card: boolean;
  /** They asked for tips and updates by email. */
  subscribed: boolean;
}

export type CloudFeatureKey =
  | 'live-chat'
  | 'email'
  | 'newsletters'
  | 'journeys'
  | 'enrichment'
  | 'replays';

export interface CloudFeature {
  key: CloudFeatureKey;
  /** The rail row. */
  label: string;
  icon: string;
  title: string;
  lead: string;
  points: string[];
  /** A screenshot from the public repo's README, or a drawn scene when there is none. */
  image?: { file: string; alt: string };
  scene?: 'email' | 'enrichment';
}

/** Screenshots of the current Cloud app, kept with the open source README. */
const IMAGE_BASE = 'https://raw.githubusercontent.com/ChainAI-Org/HelpWell/main/docs/readme/';

export const CLOUD_FEATURES: readonly CloudFeature[] = [
  {
    key: 'live-chat',
    label: 'Live chat',
    icon: 'message',
    title: 'Step in when the AI can’t',
    lead: 'When a customer asks for a person, your team picks up the same conversation in a shared inbox, with everything the AI already said above it.',
    points: [
      'A Talk to a person button in your widget hands the chat to your team',
      'Assign, snooze, internal notes with @mentions, saved replies and AI drafts',
      'Customers who left the page get your reply by email',
      'Their Stripe plan and company details beside every chat',
    ],
    image: {
      file: 'cloud-escalation.webp',
      alt: 'HelpWell Cloud inbox: a teammate picks up a conversation the AI started, with the customer’s Stripe plan and company details beside it',
    },
  },
  {
    key: 'email',
    label: 'Email tickets',
    icon: 'inbox',
    title: 'Your support email, in the same inbox as chat',
    lead: 'Forward your support address to HelpWell and every email becomes a conversation that your AI agent and your team answer together.',
    points: [
      'Keep your existing support address: forward it and you’re done',
      'Replies go out from your own domain through your Resend account',
      'Chats and emails from one customer sit on one profile',
      'Attachments, notes and assignment work just like chat',
    ],
    scene: 'email',
  },
  {
    key: 'newsletters',
    label: 'Newsletters',
    icon: 'mail',
    title: 'Newsletters that write themselves from what you shipped',
    lead: 'Turn your changelog into a newsletter in a few clicks, then send it now or at the time each reader usually opens their email.',
    points: [
      'Drafted with AI from your changelog and help articles, in your brand',
      'A/B subject lines and email surveys, with opens and clicks per send',
      'Best-time sending, scheduling and frequency caps',
      'Sent through your own Resend account, so you keep your reputation',
    ],
    image: {
      file: 'cloud-newsletters.webp',
      alt: 'HelpWell Cloud newsletters: drafts and sent issues with their opens and clicks',
    },
  },
  {
    key: 'journeys',
    label: 'Journeys',
    icon: 'flow',
    title: 'Email that follows what customers do',
    lead: 'Journeys start on a signup, a tag or a Stripe event and keep going on their own, so every new customer gets the right email at the right step.',
    points: [
      'A visual journey builder with waits, conditions and A/B splits',
      'Goals that take people out once they’ve done the thing',
      'Live counts on every step, and the people at each one',
      'Sent through your own Resend account, so you keep your reputation',
    ],
    image: {
      file: 'cloud-marketing.webp',
      alt: 'HelpWell Cloud journey builder and newsletter editor',
    },
  },
  {
    key: 'enrichment',
    label: 'Enrichment',
    icon: 'users',
    title: 'Know who’s asking before you answer',
    lead: 'Signups who confirm their email are looked up once, so you see their role, company and how well they fit your ideal customer.',
    points: [
      'Job title, seniority, company size and industry on every confirmed signup',
      'An ideal-customer score you can segment, route and automate on',
      'Only after double opt-in, and only once per address',
    ],
    scene: 'enrichment',
  },
  {
    key: 'replays',
    label: 'Sessions',
    icon: 'play',
    title: 'See what happened before they asked',
    lead: 'Watch a customer’s visit right from their conversation. Errors they hit are captured and grouped into issues your coding agent can fix.',
    points: [
      'Recordings of your signed-in customers’ visits',
      'Console errors and failed requests marked on the timeline',
      'One click from a chat to the visit that came before it',
    ],
    image: {
      file: 'cloud-sessions.webp',
      alt: 'HelpWell Cloud session replay: a visit played back with the error it hit marked on the timeline',
    },
  },
];

export function cloudFeature(key: string | undefined): CloudFeature | undefined {
  return CLOUD_FEATURES.find((feature) => feature.key === key);
}

/** Whether this request shows the rail group and the notes. */
export function cloudShown(context: Pick<DashboardContext, 'cloud'>): boolean {
  return Boolean(context.cloud?.shown);
}

const link = (href: string, label: RawHtml | string, cls: string) =>
  html`<a class="${cls}" href="${raw(href.replace(/&/g, '&amp;'))}" target="_blank" rel="noopener">${label}</a>`;

/** "Start Cloud trial", primary, opening Cloud's sign-up in a new tab. */
function trialButton(place: CloudLinkPlace, content: string): RawHtml {
  return link(
    cloudLink('trial', place, content),
    html`<span>Start Cloud trial</span>${raw(icon('chevron', 14))}`,
    'db-btn db-btn--primary db-cloud__go',
  );
}

function plansButton(place: CloudLinkPlace, content: string): RawHtml {
  return link(cloudLink('pricing', place, content), html`<span>See plans</span>`, 'db-btn');
}

/* ------------------------------------------------------------------- rail */

/** The rail's "HelpWell Cloud" group: each feature with a lock, and a small Upgrade link. */
/**
 * Where Cloud's own menu puts the pages this install doesn't have, so the rail reads like Cloud's:
 * Newsletters and Journeys after Engage in Outreach, Sessions first in Your product. Each shows
 * locked and opens its preview. Live chat, email tickets and enrichment live inside Cloud's Inbox
 * and Contacts, so they have no row of their own; the notes and cards link to their previews.
 */
export const CLOUD_RAIL: readonly { after?: string; before?: string; keys: CloudFeatureKey[] }[] = [
  { after: 'engage', keys: ['newsletters', 'journeys'] },
  { before: 'issues', keys: ['replays'] },
];

/** One locked rail row for a Cloud page. */
export function cloudNavItem(
  context: DashboardContext,
  key: CloudFeatureKey,
  current: string | null,
): RawHtml | null {
  const feature = cloudFeature(key);
  if (!feature || !cloudShown(context)) return null;
  return html`
      <a class="db-nav db-nav--cloud" href="${context.basePath}/cloud/${feature.key}" title="In HelpWell Cloud" ${
        current === feature.key ? raw('aria-current="page"') : null
      }>
        ${raw(icon(feature.icon, 18))}
        <span class="db-nav__label">${feature.label}</span>
        <span class="db-nav__lock" aria-label="In HelpWell Cloud">${raw(icon('lock', 13))}</span>
      </a>`;
}

/** The Upgrade row at the foot of the rail, above Get set up. */
export function cloudUpgradeItem(context: DashboardContext): RawHtml | null {
  if (!cloudShown(context)) return null;
  return html`<a class="db-nav db-nav--upgrade" href="${raw(cloudLink('trial', 'dashboard-rail', 'rail-upgrade').replace(/&/g, '&amp;'))}" target="_blank" rel="noopener">
        ${raw(icon('sparkle', 18))}
        <span class="db-nav__label">Upgrade to Cloud</span>
      </a>`;
}

/* ---------------------------------------------------------------- preview */

/** A feature's preview page: what it does, a look at it, and the way to try it. */
export function cloudPreviewPage(context: DashboardContext, feature: CloudFeature): RawHtml {
  const others = CLOUD_FEATURES.filter((other) => other.key !== feature.key);
  return html`<div class="db-cloud">
  <section class="db-cloud__hero">
    <div class="db-cloud__copy">
      <span class="db-cloud__chip">${raw(icon('lock', 12))} In HelpWell Cloud</span>
      <h2 class="db-cloud__title">${feature.title}</h2>
      <p class="db-cloud__lead">${feature.lead}</p>
      <ul class="db-cloud__points">
        ${join(feature.points.map((point) => html`<li>${raw(icon('check', 15))}<span>${point}</span></li>`))}
      </ul>
      <div class="db-cloud__actions">
        ${trialButton('dashboard-preview', feature.key)}
        ${plansButton('dashboard-preview', feature.key)}
      </div>
      <p class="db-cloud__fine">Plans from $49 a month, with a 7-day trial. Your AI keeps running on your own OpenRouter key. Already self-hosting? <code>npx helpwell link</code> connects this install to Cloud.</p>
    </div>
    <figure class="db-cloud__shot">
      ${
        feature.image
          ? html`<img src="${IMAGE_BASE}${feature.image.file}" alt="${feature.image.alt}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`
          : feature.scene === 'email'
            ? emailScene()
            : enrichmentScene()
      }
    </figure>
  </section>

  <nav class="db-cloud__more" aria-label="More in HelpWell Cloud">
    ${join(
      others.map(
        (other) => html`<a class="db-cloud__tile" href="${context.basePath}/cloud/${other.key}">
      ${raw(icon(other.icon, 18))}
      <span><strong>${other.label}</strong><span>${other.title}</span></span>
    </a>`,
      ),
    )}
  </nav>

  <form class="db-cloud__hide" method="post" action="${context.basePath}/cloud">
    <input type="hidden" name="action" value="hide">
    <button type="submit" class="db-linkbtn">Hide HelpWell Cloud from the menu</button>
    <span class="db-muted">You can show it again in Settings.</span>
  </form>
</div>`;
}

/** A drawn inbox row for an email ticket, for the feature with no screenshot. */
function emailScene(): RawHtml {
  return html`<div class="db-scene" role="img" aria-label="An email from a customer in the HelpWell Cloud inbox, with the AI agent’s suggested reply">
  <div class="db-scene__bar"><i></i><i></i><i></i><span>app.helpwell.ai/inbox</span></div>
  <div class="db-scene__body">
    <div class="db-scene__mail">
      <div class="db-scene__from"><b class="db-scene__av" style="--hue:205">JS</b><span><strong>Julia Santos</strong><small>to support@acme.com</small></span><em>${raw(icon('inbox', 12))} Email</em></div>
      <p>Hi team, we’re comparing plans for next year. Is there a discount for paying annually, and can we add seats mid-year?</p>
    </div>
    <div class="db-scene__reply">
      <div class="db-scene__from"><b class="db-scene__av db-scene__av--ai">${raw(icon('sparkle', 13))}</b><span><strong>AI agent</strong><small>draft from your pricing docs</small></span></div>
      <p>Annual billing saves two months, and you can add seats any time: they’re prorated to your renewal date.</p>
      <div class="db-scene__send"><span>Reply</span><span>Note</span><b>Send</b></div>
    </div>
  </div>
</div>`;
}

/** A drawn enrichment card, for the feature with no screenshot. */
function enrichmentScene(): RawHtml {
  const rows: [string, string][] = [
    ['Job title', 'Head of Growth'],
    ['Seniority', 'Director'],
    ['Company', 'Parcelwise · 51–200'],
    ['Industry', 'Software'],
  ];
  return html`<div class="db-scene" role="img" aria-label="A confirmed signup’s profile in HelpWell Cloud with job title, company and an ideal-customer score">
  <div class="db-scene__bar"><i></i><i></i><i></i><span>app.helpwell.ai/contacts</span></div>
  <div class="db-scene__body">
    <div class="db-scene__person">
      <b class="db-scene__av" style="--hue:265">DR</b>
      <span><strong>Daniel Reyes</strong><small>daniel@parcelwise.example · confirmed signup</small></span>
      <em class="db-scene__score">ICP · Strong 92</em>
    </div>
    <dl class="db-scene__facts">${join(rows.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`))}</dl>
    <div class="db-scene__meter"><span style="width:92%"></span></div>
  </div>
</div>`;
}

/* ------------------------------------------------------------------ cards */

/**
 * The card on Get set up: what Cloud adds in a line each, and the opt-in for tips and updates.
 * The email field sends nothing until the person presses the button.
 */
export function cloudHomeCard(
  context: DashboardContext,
  /** How a sign-up just went: ok, invalid, rate_limited or unavailable. */
  updates?: string | null,
): RawHtml | null {
  const cloud = context.cloud;
  if (!cloud?.shown || !cloud.card) return null;
  const action = `${context.basePath}/cloud`;
  return html`<section class="db-cloudcard" aria-labelledby="db-cloudcard-title">
  <form method="post" action="${action}" class="db-cloudcard__close">
    <input type="hidden" name="action" value="card-hide">
    <button type="submit" aria-label="Put this card away" title="Put this card away">${raw(icon('close', 14))}</button>
  </form>
  <div class="db-cloudcard__main">
    <h2 id="db-cloudcard-title">When your team wants to join in</h2>
    <p>HelpWell Cloud runs this same AI agent and adds the human side of support.</p>
    <ul class="db-cloudcard__list">
      ${join(
        CLOUD_FEATURES.map(
          (feature) =>
            html`<li><a href="${context.basePath}/cloud/${feature.key}">${raw(icon(feature.icon, 16))}<span>${feature.label}</span></a></li>`,
        ),
      )}
    </ul>
    <div class="db-cloud__actions">${trialButton('dashboard-home', 'home-card')}${plansButton('dashboard-home', 'home-card')}</div>
  </div>
  <div class="db-cloudcard__side">
    ${
      cloud.subscribed
        ? html`<p class="db-cloudcard__done">${raw(icon('check', 15))} You’re on the list for tips and updates.</p>`
        : html`<form method="post" action="${action}" class="db-cloudcard__form">
      <input type="hidden" name="action" value="subscribe">
      <label class="db-field__label" for="db-cloud-email">Tips and updates by email</label>
      <p class="db-cloudcard__hint">New releases and how teams get the most from HelpWell. Optional, and you can unsubscribe from any email.</p>
      ${
        updates && updates !== 'ok'
          ? html`<p class="db-cloudcard__error" role="status">${
              updates === 'invalid'
                ? 'That address doesn’t look right. Check it and try again.'
                : 'We couldn’t reach HelpWell just now. Try again in a little while.'
            }</p>`
          : null
      }
      <div class="db-cloudcard__row">
        <input class="db-input" id="db-cloud-email" type="email" name="email" autocomplete="email" placeholder="you@company.com" required maxlength="254">
        ${button('Sign me up')}
      </div>
    </form>`
    }
  </div>
</section>`;
}

/** The Settings card: Cloud in a sentence, the trial, and showing or hiding the previews. */
export function cloudSettingsCard(context: DashboardContext): RawHtml | null {
  const cloud = context.cloud;
  if (!cloud) return null;
  return html`<section class="db-card db-cloudset">
  <div>
    <h2 class="db-card__title">HelpWell Cloud</h2>
    <p class="db-card__hint">Human live chat, email tickets, journeys and newsletters, enrichment and session replays, on top of the AI agent you run here.</p>
    <div class="db-cloud__actions">${trialButton('dashboard-settings', 'settings')}${plansButton('dashboard-settings', 'settings')}</div>
  </div>
  <form method="post" action="${context.basePath}/cloud" class="db-cloudset__toggle">
    <input type="hidden" name="action" value="${cloud.shown ? 'hide' : 'show'}">
    <input type="hidden" name="back" value="settings">
    ${button(cloud.shown ? 'Hide Cloud from the menu' : 'Show Cloud in the menu')}
  </form>
</section>`;
}

/** A conversation the AI left unresolved: the one moment live chat matters most. */
export function cloudConversationNote(
  context: DashboardContext,
  unresolved: boolean,
): RawHtml | null {
  if (!unresolved || !cloudShown(context)) return null;
  return html`<aside class="db-cloudnote">
  ${raw(icon('message', 16))}
  <div>
    <strong>Want to answer this one yourself?</strong>
    <p>With live chat in HelpWell Cloud, the customer taps Talk to a person and your team replies in the same chat.</p>
    <a href="${context.basePath}/cloud/live-chat">See live chat</a>
  </div>
</aside>`;
}
