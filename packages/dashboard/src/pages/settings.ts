/**
 * Settings.
 *
 * Everything is saved the moment it changes, because a settings screen with a
 * Save button people forget to press is worse than one without. Each control
 * carries a `data-patch` path and the island in the shell PATCHes it.
 *
 * There is no guardrails screen. The agent's rules live in the instructions,
 * which is the system prompt, with sensible defaults already written in, and
 * they are edited on the Playbook page — having two places to say "do not
 * make things up" means one of them is wrong. Nor is there a confidence
 * threshold or an escalation rule: the confidence score is internal, and
 * shown read-only in the conversation review.
 *
 * Every setting in the schema is either a control here (or on Connections or
 * Engage) or listed in `CONFIG_ONLY` with its reason, and shown as "Set in
 * helpwell.config / environment" on the tab it belongs to. The settings
 * coverage test holds that line. Secrets are never edited here: a secret shows
 * whether it is set and the environment variable it comes from.
 */

import {
  WEBHOOK_EVENTS as CORE_WEBHOOK_EVENTS,
  githubTokenPromptSpec,
  turnstilePromptSpec,
} from '@helpwell/core';
import type { Settings } from '@helpwell/core/settings';
import { widgetMark } from '@helpwell/tokens';
import {
  html,
  icon,
  join,
  mountPath,
  type RawHtml,
  raw,
  safeCssColor,
  safeHref,
} from '@helpwell/ui';
import { clientScript } from '../client/index.js';
import {
  advancedCard,
  button,
  card,
  field,
  formatDateTime,
  notice,
  pill,
  relativeTime,
  secretRow,
  segment,
  select,
  textArea,
  textInput,
  toggle,
} from '../components.js';
import { configOnlyCard } from '../config-only.js';
import { byMode, managedContent } from '../content-mode.js';
import { type DashboardContext, locked, pageAllowed } from '../layout.js';
import { modelField, modelPickerAssets } from '../model-picker.js';
import { setupPromptPanel } from '../setup-prompt.js';
import { changelogPreview, roadmapPreview } from './changelog-preview.js';
import { layoutPicker } from './help-center-layouts.js';
import { themePicker } from './help-center-themes.js';
import { localeChoices, timeZoneChoices } from './locale-choices.js';
import type { WebhookDeliveryRow } from './webhooks.js';
import {
  type Stage,
  stagesMarkup,
  statusTab,
  type WidgetCatalog,
  widgetTab,
} from './widget-settings.js';

const HELP_CENTER_STAGES: Stage[] = [
  { id: 'look', title: 'Look', summary: 'Color, style, layout', glyph: 'appearance' },
  { id: 'shows', title: 'What it shows', summary: 'Search, agent, ratings', glyph: 'eye' },
  { id: 'colors', title: 'Colors', summary: 'Background, hero, dark mode', glyph: 'sparkle' },
];

export type { WebhookDeliveryRow } from './webhooks.js';

export type SettingsTab =
  | 'general'
  | 'agent'
  | 'widget'
  | 'status'
  | 'knowledge'
  | 'changelog'
  | 'data';

export const SETTINGS_TABS: { key: SettingsTab; label: string }[] = [
  { key: 'general', label: 'General' },
  { key: 'agent', label: 'AI agent' },
  { key: 'widget', label: 'Widget' },
  { key: 'status', label: 'Status page' },
  { key: 'knowledge', label: 'Help center' },
  { key: 'changelog', label: 'Changelog' },
  { key: 'data', label: 'Data' },
];

/** What a webhook can subscribe to: core's own list, so the two cannot drift. */
export const WEBHOOK_EVENTS = CORE_WEBHOOK_EVENTS;

export const TURNSTILE_SECRET_ENV = 'HELPWELL_TURNSTILE_SECRET';

/** Which secrets are set. Only ever yes or no: the dashboard never sees a value. */
export interface SecretStatus {
  openRouter: boolean;
  identity: boolean;
  turnstile: boolean;
  adminToken: boolean;
  databaseUrl: boolean;
}

export function settingsPage(
  context: DashboardContext,
  settings: Settings,
  tab: SettingsTab,
  secrets: SecretStatus,
  catalog?: WidgetCatalog,
): RawHtml {
  const base = `${context.basePath}/settings`;

  return html`
<div class="db-toolbar">
  ${segment(
    SETTINGS_TABS.map((option) => ({
      label: option.label,
      href: `${base}?tab=${option.key}`,
      current: tab === option.key,
    })),
  )}
</div>

${tabBody(context, settings, tab, secrets, catalog)}
${configOnlyCard(tab, context)}`;
}

function tabBody(
  context: DashboardContext,
  settings: Settings,
  tab: SettingsTab,
  secrets: SecretStatus,
  catalog?: WidgetCatalog,
): RawHtml {
  switch (tab) {
    case 'general':
      return generalTab(settings);
    case 'agent':
      return agentTab(context, settings, secrets);
    case 'widget':
      return widgetTab(context, settings, catalog);
    case 'status':
      return statusTab(context, settings);
    case 'knowledge':
      return knowledgeTab(context, settings);
    case 'changelog':
      return changelogTab(context, settings);
    case 'data':
      return dataTab(settings);
  }
}

/* -------------------------------------------------------------- general */

function generalTab(settings: Settings): RawHtml {
  return card(
    'Your product',
    'How the widget, page titles and agent name your product.',
    field(
      'Product name',
      textInput('name', settings.product.name, { patch: 'product.name' }),
      'Shown to customers.',
    ),
    field(
      'App URL',
      textInput('appUrl', settings.product.appUrl, {
        patch: 'product.appUrl',
        placeholder: 'https://app.example.com',
      }),
      'Where "Back to the app" links go.',
    ),
    field(
      'Support email',
      textInput('supportEmail', settings.product.supportEmail, {
        patch: 'product.supportEmail',
        type: 'email',
      }),
      'Shown under an answer the agent could not give and on its Home tab, and as "Contact support" in the help center. A mailto link: HelpWell sends no email at all. Empty: none.',
    ),
    html`<div class="db-grid db-grid--2">
      ${field(
        'Time zone',
        select('timezone', settings.product.timezone, timeZoneChoices(settings.product.timezone), {
          patch: 'product.timezone',
        }),
        'For dates in the dashboard and help center.',
      )}
      ${field(
        'Language and region',
        select('locale', settings.product.locale, localeChoices(settings.product.locale), {
          patch: 'product.locale',
        }),
        'Page language and date format.',
      )}
    </div>`,
  );
}

/* ---------------------------------------------------------------- agent */

/**
 * What each tool does, from what `agent/tools.ts` actually does with it.
 * Before this the copy promised things no tool did ("propose the doc that
 * should exist"), so it is written from the code, not from the idea.
 */
export const TOOL_COPY: Record<keyof Settings['agent']['tools'], { title: string; hint: string }> =
  {
    searchDocs: {
      title: 'Search the docs again',
      hint: 'Lets the agent run its own follow-up searches of your published articles, optionally inside one collection, while it writes an answer. Every answer already starts from a search of the question, so switching this off only stops the extra searches.',
    },
    readChangelog: {
      title: 'Read the changelog',
      hint: 'Reads your latest published changelog entries (version, title, summary and date, up to 20) to answer "what changed" or "has this shipped". Drafts are never read.',
    },
    lookUpUser: {
      title: 'Look up the person',
      hint: "Reads the signed-in person's record: name, email, the attributes your app sent with identify(), and when they were first seen. Read-only, and empty for anonymous visitors.",
    },
    collectEmail: {
      title: 'Ask for an email address',
      hint: 'Shows an anonymous visitor an email field in the chat. Never offered to signed-in people. The address is saved on their contact; HelpWell sends nothing to it.',
    },
    markUnresolved: {
      title: 'Flag what the docs do not cover',
      hint: 'Lets the agent flag a question it could not answer from your docs: the conversation is marked unresolved, the question goes on the Gaps list, and a conversation.unresolved webhook is sent. Switched off, HelpWell still does this when an answer is not backed by the docs.',
    },
    suggestArticle: {
      title: 'Attach an article',
      hint: 'Attaches one of your published articles to the answer as a card, by its exact slug. It cannot invent one: an unknown slug is refused.',
    },
  };

/**
 * How the agent's avatar will look: the image when one is set, otherwise the
 * HelpWell mark on its own, never inside a circle.
 */
function agentAvatarPreview(url: string | null): RawHtml {
  const src = url?.trim() ? safeHref(url) : '';
  return html`<span class="db-avatarfield__preview" aria-hidden="true">${
    src && src !== '#'
      ? html`<img src="${raw(src)}" alt="" width="44" height="44">`
      : raw(widgetMark('var(--hw-accent)').replace('role="img" aria-label="Open support"', ''))
  }</span>`;
}

/** A settings card folded to one line that says what is set, its hint the first thing inside. */
function foldCard(
  title: string,
  hint: string,
  summary: string,
  ...body: (RawHtml | null)[]
): RawHtml {
  return advancedCard(title, summary, html`<p class="db-card__hint">${hint}</p>`, ...body);
}

/** "2 domains", "1 domain" or "no domains". */
function count(n: number, one: string, many: string): string {
  return n === 0 ? `no ${many}` : `${n} ${n === 1 ? one : many}`;
}

function agentTab(context: DashboardContext, settings: Settings, secrets: SecretStatus): RawHtml {
  const agent = settings.agent;
  const botActive =
    agent.abuse.botCheck === 'turnstile' &&
    agent.abuse.turnstileSiteKey.trim().length > 0 &&
    secrets.turnstile;

  return html`
${card(
  'Who is answering',
  'The name and tone go into the instructions wherever they say {{agent}} and {{tone}}. The name and avatar are shown beside every answer in the widget, and on the help center.',
  html`<div class="db-grid db-grid--2">
    ${field('Name', textInput('agentName', agent.name, { patch: 'agent.name', placeholder: 'Fern' }))}
    ${field('Tone', textInput('tone', agent.tone, { patch: 'agent.tone' }), 'One line, e.g. "Warm, brief, no exclamation marks".')}
  </div>
  <div class="db-avatarfield">
    ${agentAvatarPreview(agent.avatarUrl)}
    ${field(
      'Avatar image URL',
      textInput('avatarUrl', agent.avatarUrl ?? '', {
        patch: 'agent.avatarUrl',
        placeholder: 'https://example.com/avatar.png',
      }),
      'A square https image. Leave empty for the HelpWell mark.',
    )}
  </div>`,
  toggle(
    'Say it is an AI when asked',
    'Adds a line to the prompt: if someone asks, the agent says it is an AI assistant and never pretends to be a person.',
    agent.introduceAsAi,
    'agent.introduceAsAi',
  ),
)}

${card(
  'Context and house rules',
  byMode(
    context,
    'The system prompt and your house rules, as Markdown files in your repo. They live in Agent training, beside the questions it could not answer and its tests.',
    'The system prompt and your house rules. They live in Agent training, beside the questions it could not answer and its tests.',
  ),
  button('Open Context', { href: `${context.basePath}/playbook`, glyph: 'article' }),
)}

${card(
  'Models',
  "Your own OpenRouter key pays for these, and the list is OpenRouter's own, newest first. The fallback is used when the first one is unavailable. The embedding model lives on Connections.",
  html`<div class="db-grid db-grid--2">
    ${modelField(context, 'Answering', 'chat', agent.models.chat, {
      patch: 'agent.models.chat',
      kind: 'chat',
      keySet: secrets.openRouter,
    })}
    ${modelField(context, 'Fallback', 'fallback', agent.models.fallback, {
      patch: 'agent.models.fallback',
      kind: 'chat',
      keySet: secrets.openRouter,
    })}
    ${modelField(context, 'Writing docs and grading evals', 'docs', agent.models.docs, {
      patch: 'agent.models.docs',
      kind: 'chat',
      keySet: secrets.openRouter,
    })}
  </div>`,
  modelPickerAssets(context),
)}

${foldCard(
  'What the agent can do',
  "Six tools the agent can call while it writes an answer. All six only read or write HelpWell's own records, never your app. A tool switched off is hidden from the model, and refused if it calls it anyway.",
  `${Object.values(agent.tools).filter(Boolean).length} of ${Object.keys(TOOL_COPY).length} tools on`,
  join(
    (Object.keys(TOOL_COPY) as (keyof typeof TOOL_COPY)[]).map((key) =>
      toggle(TOOL_COPY[key].title, TOOL_COPY[key].hint, agent.tools[key], `agent.tools.${key}`),
    ),
  ),
)}

${foldCard(
  'Spend caps',
  'A hard stop, not a warning. Past the daily cap the agent answers from search alone rather than running up a bill.',
  `${agent.spend.dailyCapUsd ? `$${agent.spend.dailyCapUsd} a day` : 'No daily cap'} · ${agent.spend.messagesPerConversation} messages a conversation · ${agent.spend.messagesPerVisitorPerHour} a visitor per hour`,
  html`<div class="db-grid db-grid--2">
    ${field(
      'Daily cap',
      textInput('dailyCapUsd', String(agent.spend.dailyCapUsd), {
        type: 'number',
        min: 0,
        step: 'any',
        patch: 'agent.spend.dailyCapUsd',
      }),
      'In US dollars. 0 means no cap.',
    )}
    ${field(
      'Warn at',
      textInput('warnAtPct', String(agent.spend.warnAtPct), {
        type: 'number',
        min: 1,
        max: 100,
        patch: 'agent.spend.warnAtPct',
      }),
      'Percent of the cap. Reports shows the warning.',
    )}
    ${field(
      'Messages per conversation',
      textInput('messagesPerConversation', String(agent.spend.messagesPerConversation), {
        type: 'number',
        min: 1,
        patch: 'agent.spend.messagesPerConversation',
      }),
    )}
    ${field(
      'Messages per visitor per hour',
      textInput('messagesPerVisitorPerHour', String(agent.spend.messagesPerVisitorPerHour), {
        type: 'number',
        min: 1,
        patch: 'agent.spend.messagesPerVisitorPerHour',
      }),
    )}
  </div>`,
)}

${foldCard(
  'Abuse',
  'The widget is on a public page, so it needs a door policy. The honeypot and the origin check are always on.',
  [
    agent.abuse.signedInOnly ? 'Signed-in visitors only' : 'Anyone can chat',
    agent.abuse.blockDisposableEmail ? 'disposable email blocked' : null,
    agent.abuse.blockedDomains.length || agent.abuse.blockedIps.length
      ? `${count(agent.abuse.blockedDomains.length, 'domain', 'domains')} and ${count(agent.abuse.blockedIps.length, 'address', 'addresses')} blocked`
      : null,
  ]
    .filter(Boolean)
    .join(' · '),
  toggle(
    'Signed-in visitors only',
    'Anonymous visitors can read the help center but not chat.',
    agent.abuse.signedInOnly,
    'agent.abuse.signedInOnly',
  ),
  toggle(
    'Block disposable email',
    'Refuse throwaway addresses when collecting one.',
    agent.abuse.blockDisposableEmail,
    'agent.abuse.blockDisposableEmail',
  ),
  toggle(
    'Refuse repeated messages',
    'The same message a third time in a row is refused with a request to rephrase it, before it reaches the model.',
    agent.abuse.throttleRepeats,
    'agent.abuse.throttleRepeats',
  ),
  field(
    'Blocked email domains',
    textInput('blockedDomains', agent.abuse.blockedDomains.join(', '), {
      patch: 'agent.abuse.blockedDomains',
      patchType: 'list',
      placeholder: 'spam.example, throwaway.test',
    }),
    'Comma separated.',
  ),
  field(
    'Blocked IP addresses',
    textArea('blockedIps', agent.abuse.blockedIps.join('\n'), {
      rows: 3,
      patch: 'agent.abuse.blockedIps',
      patchType: 'list',
      placeholder: '203.0.113.7\n198.51.100.0/24',
    }),
    'One per line, or comma separated. Exact addresses, dotted prefixes or IPv4 ranges such as 198.51.100.0/24; IPv6 exact only.',
  ),
  field(
    'Longest message',
    textInput('maxMessageLength', String(agent.spend.maxMessageLength), {
      type: 'number',
      min: 1,
      patch: 'agent.spend.maxMessageLength',
    }),
    'Characters. Anything longer is refused before it reaches the model.',
  ),
)}

${foldCard(
  'Bot check',
  "Cloudflare Turnstile, run by the widget before a conversation's first message. It needs a site key here and a secret key in the server's environment.",
  agent.abuse.botCheck === 'off' ? 'Off' : 'Cloudflare Turnstile is on',
  html`<div class="db-grid db-grid--2">
    ${field(
      'Check visitors',
      select(
        'botCheck',
        agent.abuse.botCheck,
        [
          { value: 'off', label: 'Off' },
          { value: 'turnstile', label: 'Cloudflare Turnstile' },
        ],
        { patch: 'agent.abuse.botCheck' },
      ),
    )}
    ${field(
      'Turnstile site key',
      textInput('turnstileSiteKey', agent.abuse.turnstileSiteKey, {
        patch: 'agent.abuse.turnstileSiteKey',
        placeholder: '0x4AAAAAAA…',
      }),
      'The public one. The widget shows it to every visitor.',
    )}
  </div>`,
  secretRow(
    'Turnstile secret key',
    TURNSTILE_SECRET_ENV,
    secrets.turnstile,
    'Set it in the environment where the API runs, or pass it in code. Never here.',
  ),
  html`<p class="db-field__hint" style="margin-top:10px" data-check="botcheck">${
    agent.abuse.botCheck === 'off'
      ? 'Off: no challenge is shown.'
      : botActive
        ? 'On: new conversations need a passed challenge.'
        : 'Asked for, but not running until both the site key and the secret are set.'
  }</p>`,
  setupPromptPanel(
    'turnstile',
    turnstilePromptSpec({ productName: settings.product.name, apiPath: context.apiPath }),
  ),
)}
${widgetChecks(context)}`;
}

/**
 * What the API itself says about the widget's outside dependencies
 * (`GET /admin/widget/checks`): whether the Turnstile secret is set, and
 * where from, including one passed in code, which the dashboard cannot see;
 * and whether the status page answers. The page renders its own best guess
 * from the environment first, so without JavaScript nothing is missing. The
 * code is client/settings.ts, served as a file.
 */
function widgetChecks(context: DashboardContext): RawHtml {
  return html`<span hidden data-widget-checks="${context.apiPath}/admin/widget/checks"></span>
${clientScript(context, 'widget-checks')}`;
}

/* ------------------------------------------------------------ knowledge */

/**
 * The help center's look: theme, layout, what it shows and colors. Changes here are a draft until
 * "Publish changes", shown meanwhile in a preview of the real help center (the help center's own
 * `?preview=` links). A host that embeds the page draws the preview beside it instead, from the
 * `helpwell:help-center-draft` messages the page posts (client/help-center-draft.ts).
 */
function knowledgeTab(context: DashboardContext, settings: Settings): RawHtml {
  const help = settings.helpCenter;
  // Look, what it shows, then the finer colors: one stage at a time, like the widget's setup.
  const look = stagesMarkup(
    'help-center',
    'Help center setup',
    HELP_CENTER_STAGES,
    {
      look: html`${card(
        'Look',
        'Pick a color, how much of it to use, then a style. Your logo always applies.',
        html`${themePicker(help.design, {
          accent: help.theme.accent,
          tone: help.theme.tone,
          brandColors: context.brandColors ?? [],
          fontsPath: `${context.basePath}/_fonts`,
          arrangement: layoutPicker(help.layout),
        })}${clientScript(context, 'theme-picker')}`,
      )}`,
      shows: html`${card(
        'What it shows',
        null,
        html`<div class="db-switches">
  ${toggle('Search', 'A search box on every page.', help.search, 'helpCenter.search')}
  ${toggle('Ask the agent', 'The widget on the help center.', help.askAgent, 'helpCenter.askAgent')}
  ${toggle('Article ratings', 'Helpful or not, under each article.', help.ratings, 'helpCenter.ratings')}
  ${toggle('Reading time', 'An estimate above each article.', help.readingTime, 'helpCenter.readingTime')}
  ${toggle('Sitemap', 'So search engines find your docs.', help.sitemap, 'helpCenter.sitemap')}
  ${toggle('llms.txt', 'So AI assistants cite your docs.', help.llmsTxt, 'helpCenter.llmsTxt')}
  ${toggle('Under cards on collections', 'Article count and last update on a tinted strip.', help.theme.underCards, 'helpCenter.theme.underCards')}
  ${toggle('Powered by HelpWell', 'The credit line in the footer.', help.poweredBy, 'helpCenter.poweredBy', locked(context, 'helpCenter.poweredBy'))}
</div>`,
      )}`,
      colors: card(
        'Colors and dark mode',
        'Background, hero, dark mode and collection tints.',
        html`<div class="db-grid db-grid--2">
    ${field(
      'Background',
      textInput('hcBg', help.theme.background, {
        type: 'color',
        patch: 'helpCenter.theme.background',
      }),
      'Light mode only. Dark mode keeps its charcoal.',
    )}
    ${field(
      'Hero',
      select(
        'hero',
        help.theme.hero,
        [
          { value: 'glow', label: 'Glow and search' },
          { value: 'flat', label: 'Flat' },
          { value: 'brand', label: 'Brand block' },
        ],
        { patch: 'helpCenter.theme.hero' },
      ),
    )}
    ${field(
      'Dark mode',
      select(
        'defaultTheme',
        help.theme.defaultTheme,
        [
          { value: 'system', label: "Follow the reader's system" },
          { value: 'light', label: 'Start light' },
          { value: 'dark', label: 'Start dark' },
        ],
        { patch: 'helpCenter.theme.defaultTheme' },
      ),
      'Readers can always switch.',
    )}
    ${field(
      'Tints',
      textInput('tints', help.theme.tints.join(', '), {
        patch: 'helpCenter.theme.tints',
        patchType: 'list',
        placeholder: 'lavender, peach, butter, mint',
      }),
      'Collection card tints, in order.',
    )}
  </div>`,
      ),
    },
    safeCssColor(help.theme.accent ?? '', '#7A3BEB'),
  );

  return html`
${
  context.embedded
    ? html`<div data-draft="help-center">${look}</div>`
    : html`<div class="db-hc-studio" data-draft="help-center">
  <div class="db-hc-studio__settings">${look}</div>
  <aside class="db-card db-hc-preview" aria-label="Preview">
    <div class="db-hc-preview__head">
      <strong>Preview</strong>
      <span class="db-muted" data-draft-status role="status">Your live help center</span>
      <button type="button" class="db-btn" data-draft-discard hidden>Discard</button>
      <button type="button" class="db-btn db-btn--primary" data-draft-publish hidden>Publish changes</button>
    </div>
    <iframe class="db-hc-preview__frame" title="Help center preview" src="${mountPath(help.subpath || '/help')}" data-draft-frame></iframe>
  </aside>
</div>`
}
${clientScript(context, 'help-center-draft', { api: context.apiPath })}
${clientScript(context, 'widget-stages')}

${advancedCard(
  'Fonts and logos',
  'Headline and body fonts, logos, favicon',
  html`<div class="db-grid db-grid--2">
    ${field('Headline font', textInput('headlineFont', help.theme.headlineFont, { patch: 'helpCenter.theme.headlineFont' }), 'Plus Jakarta Sans and Bricolage Grotesque are built in.')}
    ${field('Body font', textInput('bodyFont', help.theme.bodyFont, { patch: 'helpCenter.theme.bodyFont' }), 'Any other font must be installed for the reader.')}
    ${field('Logo URL', textInput('logoUrl', help.theme.logoUrl ?? '', { patch: 'helpCenter.theme.logoUrl' }), 'Empty: your product name.')}
    ${field('Dark mode logo URL', textInput('logoDarkUrl', help.theme.logoDarkUrl ?? '', { patch: 'helpCenter.theme.logoDarkUrl' }), 'Empty: the logo above.')}
    ${field(
      'Favicon URL',
      textInput('faviconUrl', help.theme.faviconUrl ?? '', {
        patch: 'helpCenter.theme.faviconUrl',
        placeholder: 'https://example.com/favicon.png',
      }),
    )}
  </div>
  <div class="db-logo-tip" data-logo-tip hidden>
    <span class="db-logo-tip__swatch" aria-hidden="true"><i></i><i></i></span>
    <span class="db-logo-tip__copy"><strong>Your logo is white</strong><small data-logo-tip-text>On the light help center it would fade away.</small></span>
    <button type="button" class="db-btn db-btn--primary" data-logo-fix>Use it for dark mode</button>
  </div>
  ${clientScript(context, 'logo-check')}`,
)}

${advancedCard(
  'Where it lives',
  'Path on your app and public address',
  html`<div class="db-grid db-grid--2">
    ${field(
      'Path',
      textInput('subpath', help.subpath, { patch: 'helpCenter.subpath', placeholder: '/help' }),
      'Used when you do not pass a basePath.',
    )}
    ${field(
      'Public address',
      textInput('domain', help.domain, {
        patch: 'helpCenter.domain',
        placeholder: 'help.example.com',
      }),
      'For canonical links, the sitemap, the feed and llms.txt. Empty: the address each request uses.',
    )}
  </div>`,
)}`;
}

/* ------------------------------------------------------------ changelog */

/**
 * Where entries come from. With a repo, `helpwell changelog` drafts them
 * from what shipped, and Source and Repository say from where. With managed
 * content there is no command line to run it from, so entries are written
 * on the Changelog page and those two settings, which only steer the
 * command, are not offered.
 */
function changelogSource(context: DashboardContext, settings: Settings): RawHtml[] {
  const changelog = settings.changelog;
  if (managedContent(context)) {
    return [
      html`<p style="margin:0 0 12px">Write an entry on the Changelog page, then publish it when it is ready.</p>
      <div style="margin:0 0 16px">${button('Open the changelog', { href: `${context.basePath}/changelog`, glyph: 'article' })}</div>`,
    ];
  }
  return [
    field(
      'Source',
      select(
        'source',
        changelog.source ?? '',
        [
          // Saved as an empty value, which the schema reads as unset.
          { value: '', label: 'Detect it' },
          { value: 'github_releases', label: 'GitHub releases' },
          { value: 'tags', label: 'Git tags' },
          { value: 'commits', label: 'Commits since the last entry' },
          { value: 'manual', label: 'I write them myself' },
        ],
        { patch: 'changelog.source' },
      ),
      'Detect it: GitHub releases when Repository is set or the repo’s origin remote is on GitHub, and Git tags otherwise or until the first release is published, worked out each time helpwell changelog runs. GitHub releases: the notes on your latest release, read from the GitHub API. Git tags: the commits since the previous tag. Commits since the last entry: the commits since the newest published entry, or since the previous tag before anything is published. I write them myself: helpwell changelog drafts nothing.',
    ),
    field(
      'Repository',
      textInput('repo', changelog.repo, { patch: 'changelog.repo', placeholder: 'acme/app' }),
      'owner/name on GitHub, for GitHub releases. Left empty, the repo’s origin remote is used. helpwell changelog sends GITHUB_TOKEN from its environment when it is set; without one GitHub allows 60 requests an hour and cannot read a private repository.',
    ),
    // Detection may land on GitHub releases, so the token setup is offered then too.
    changelog.source === 'github_releases' || changelog.source === undefined
      ? setupPromptPanel(
          'github-token',
          githubTokenPromptSpec({
            productName: settings.product.name,
            repo: changelog.repo || undefined,
          }),
        )
      : html``,
  ];
}

function changelogTab(context: DashboardContext, settings: Settings): RawHtml {
  const changelog = settings.changelog;

  return html`
${card(
  'Where entries come from',
  byMode(
    context,
    'helpwell changelog drafts an entry from what you shipped, then you edit and publish it here.',
    'Entries are written and published here, in the dashboard.',
  ),
  ...changelogSource(context, settings),
  field(
    'Categories',
    textInput('categories', changelog.categories.join(', '), {
      patch: 'changelog.categories',
      patchType: 'list',
    }),
    'Comma separated. Used as tags on an entry.',
  ),
  field(
    'Group by',
    select(
      'groupBy',
      changelog.groupBy,
      [
        { value: 'version', label: 'Version' },
        { value: 'date', label: 'Month' },
      ],
      { patch: 'changelog.groupBy' },
    ),
    'On the public page, the widget’s Updates tab and the embedded feed: each entry led by its version, or entries under a heading for each month.',
  ),
)}

${card(
  'Where it appears',
  null,
  changelogPreview(changelog),
  toggle(
    'Public page',
    'A /changelog page with an RSS feed.',
    changelog.publicPage,
    'changelog.publicPage',
  ),
  toggle(
    'Widget tab',
    'An Updates tab with an unread dot.',
    changelog.widgetTab,
    'changelog.widgetTab',
  ),
  field(
    'How people find out',
    select(
      'notification',
      changelog.notification,
      [
        { value: 'badge', label: 'A dot on the launcher' },
        { value: 'drawer', label: 'A drawer' },
        { value: 'modal', label: 'A modal' },
        { value: 'popup', label: 'A popup' },
        { value: 'embed', label: 'Embedded in your app' },
        { value: 'none', label: 'Nothing' },
      ],
      { patch: 'changelog.notification' },
    ),
    byMode(
      context,
      'The open source build never emails. Notifications are in-app only.',
      'Shown in the widget and your app, never by email.',
    ),
  ),
  field(
    'Entries per page',
    textInput('pageSize', String(changelog.pageSize), {
      type: 'number',
      min: 1,
      max: 50,
      patch: 'changelog.pageSize',
    }),
    'The feed loads more as people scroll, so this stays small.',
  ),
)}

${card(
  'Roadmap',
  null,
  roadmapPreview(changelog),
  toggle(
    'Public roadmap',
    'Four lanes, with voting.',
    changelog.roadmap.enabled,
    'changelog.roadmap.enabled',
  ),
  field(
    'Who can suggest an idea',
    select(
      'whoCanSubmit',
      changelog.roadmap.whoCanSubmit,
      [
        { value: 'identified', label: 'Signed-in people only' },
        { value: 'anyone', label: 'Anyone' },
      ],
      { patch: 'changelog.roadmap.whoCanSubmit' },
    ),
  ),
)}
${clientScript(context, 'changelog-preview')}`;
}

/* ------------------------------------------------------------------ data */

function dataTab(settings: Settings): RawHtml {
  return html`
${notice(
  'info',
  'HelpWell stores everything in your own database. Nothing is sent anywhere except to the model provider you configured.',
)}

${card(
  'Keeping things',
  null,
  field(
    'Delete conversations after',
    textInput('retentionMonths', String(settings.data.retentionMonths), {
      type: 'number',
      min: 0,
      patch: 'data.retentionMonths',
    }),
    'Months. 0 keeps them forever. Contacts are never deleted automatically.',
  ),
)}

${card(
  'Housekeeping',
  'Applies the retention rule and clears expired counters.',
  html`<form method="post" action="?tab=data">
    <input type="hidden" name="action" value="maintenance">
    ${button('Run housekeeping now', { glyph: 'refresh' })}
  </form>`,
)}`;
}

/* ----------------------------------------------------------- connections */

export function connectionsPage(
  context: DashboardContext,
  settings: Settings,
  status: {
    openRouterConfigured: boolean;
    repo: { name: string; articles: number; lastSync: Date | null } | null;
    deliveries?: WebhookDeliveryRow[];
    secrets?: SecretStatus;
  },
): RawHtml {
  const secrets: SecretStatus = status.secrets ?? {
    openRouter: status.openRouterConfigured,
    identity: false,
    turnstile: false,
    adminToken: false,
    databaseUrl: false,
  };
  return html`
${card(
  'OpenRouter',
  'The only thing HelpWell needs to answer a question. Your key, your account, your bill — set it as OPENROUTER_API_KEY where the app runs.',
  html`<div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">
    ${
      status.openRouterConfigured
        ? pill('good', html`${raw(icon('check', 12))} Connected`)
        : pill('warn', html`${raw(icon('alert', 12))} Not set`)
    }
    <span class="db-muted">${
      status.openRouterConfigured
        ? `Answering with ${settings.agent.models.chat}`
        : 'Without a key the agent answers from search alone.'
    }</span>
  </div>
  <pre class="db-code">OPENROUTER_API_KEY=sk-or-...</pre>`,
)}

${card(
  'Embeddings',
  'Optional. With an embedding model, search also matches on meaning rather than only on words. Without it, full-text search still works.',
  modelField(context, 'Embedding model', 'embeddings', settings.agent.models.embeddings, {
    patch: 'agent.models.embeddings',
    kind: 'embeddings',
    keySet: secrets.openRouter,
    hint: 'Leave empty to switch semantic search off.',
    placeholder: 'openai/text-embedding-3-small',
  }),
  modelPickerAssets(context),
)}

${card(
  'Keys and secrets',
  'Read from the environment where HelpWell runs, or passed in code. The dashboard only ever says whether each one is set.',
  secretRow('Model key', 'OPENROUTER_API_KEY', secrets.openRouter, 'Needed for written answers.'),
  secretRow(
    'Identity signing secret',
    'HELPWELL_IDENTITY_SECRET',
    secrets.identity,
    'Needed to recognise signed-in people.',
  ),
  secretRow(
    'Turnstile secret key',
    TURNSTILE_SECRET_ENV,
    secrets.turnstile,
    'Only for the bot check.',
  ),
  secretRow(
    'Admin token',
    'HELPWELL_ADMIN_TOKEN',
    secrets.adminToken,
    'For scripts and CI that call the admin API, and a way into this dashboard when passed as adminToken.',
  ),
  secretRow(
    'Database URL',
    'HELPWELL_DATABASE_URL',
    secrets.databaseUrl,
    'Unset means the embedded database.',
  ),
)}

${card(
  byMode(context, 'Your repo', 'Articles'),
  byMode(
    context,
    'Articles are Markdown files you already own. HelpWell reads them; it never writes to your repo without you running a command.',
    'Articles are saved in the knowledge base, and indexed for search and the agent as they are saved.',
  ),
  status.repo
    ? html`<dl class="db-kv">
        ${managedContent(context) ? null : html`<dt>Docs folder</dt><dd>${status.repo.name}</dd>`}
        <dt>Articles indexed</dt><dd>${String(status.repo.articles)}</dd>
        <dt>Last indexed</dt><dd>${
          status.repo.lastSync ? formatDateTime(status.repo.lastSync, context) : 'never'
        }</dd>
      </dl>`
    : managedContent(context)
      ? html`<p class="db-muted">Nothing indexed yet. Write an article in the knowledge base.</p>`
      : html`<p class="db-muted">Nothing indexed yet. Run <code>helpwell sync</code>.</p>`,
)}

${webhooksCard(context, settings, status.deliveries ?? [])}

${card(
  'Install the widget',
  'One script tag, anywhere before the closing body tag. The Get set up page has the version for your framework, and a prompt for your AI assistant.',
  html`<pre class="db-code">&lt;script src="${context.apiPath}/assets/loader.js" defer&gt;&lt;/script&gt;</pre>
  <p style="margin:10px 0 0">${button('Get set up', { href: `${context.basePath}/home`, glyph: 'rocket' })}</p>`,
)}

${configOnlyCard('connections', context)}`;
}

/**
 * Webhooks, in brief: how many there are and how the last delivery went.
 * They have a page of their own (pages/webhooks.ts), where they are listed,
 * tested and, for managed content, added.
 */
function webhooksCard(
  context: DashboardContext,
  settings: Settings,
  deliveries: WebhookDeliveryRow[],
): RawHtml {
  const active = settings.webhooks.filter((hook) => hook.active && hook.url).length;
  const last = deliveries[0];
  return card(
    'Webhooks',
    'Send HelpWell events to your own systems. Each delivery is signed so you can check it came from here.',
    html`<dl class="db-kv">
      <dt>Webhooks</dt><dd>${
        settings.webhooks.length === 0
          ? 'none yet'
          : `${settings.webhooks.length} (${active} active)`
      }</dd>
      <dt>Last delivery</dt><dd>${
        last
          ? html`<code>${last.event}</code>, ${last.status}, ${relativeTime(last.createdAt, context)}`
          : 'none yet'
      }</dd>
    </dl>
    ${
      pageAllowed(context, 'webhooks')
        ? html`<p style="margin:12px 0 0">${button('Webhooks', { href: `${context.basePath}/webhooks`, glyph: 'zap' })}</p>`
        : null
    }`,
  );
}
