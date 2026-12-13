/**
 * The dashboard shell: the left rail, the page header, and the page itself.
 *
 * The rail is the only navigation. Every screen in the product is reachable
 * from it in one click, and the selected row is a lavender fill with violet
 * text rather than a grey block (design/GUIDE.md).
 *
 * A host that wraps the dashboard in its own navigation renders it embedded:
 * the same header and page with no rail and no shell around them.
 */

import { wordmark } from '@helpwell/tokens';
import {
  escapeHtml,
  html,
  icon,
  join,
  link,
  type RawHtml,
  raw,
  TOUCH_INPUT_STYLES,
} from '@helpwell/ui';
import { clientScript } from './client/index.js';
import { CLOUD_RAIL, type CloudOffers, cloudNavItem, cloudUpgradeItem } from './cloud-offers.js';
import type { ContentMode } from './content-mode.js';
import { dashboardStyles } from './styles.js';

export interface DashboardContext {
  /** Where the dashboard is mounted, e.g. "/admin/helpwell". No trailing slash. */
  basePath: string;
  /** Where the API is mounted, for the small islands that call it. */
  apiPath: string;
  productName: string;
  accent: string;
  /** Counts for the rail badges. Absent keys show no badge. */
  badges: Partial<Record<NavKey, number>>;
  /** BCP 47 tag from settings, for `lang` and date formatting. Defaults to "en". */
  locale?: string;
  /** IANA zone from settings, for date formatting. */
  timeZone?: string;
  /** Rail entries not to draw, e.g. "Get set up" once the checklist is put away. */
  hiddenNav?: NavKey[];
  /**
   * The only pages this dashboard serves, when the host limits them. The
   * rail and the palette offer nothing else. Unset: every page.
   */
  pages?: readonly NavKey[];
  /**
   * Draw pages without the rail and the outer shell, for a host that wraps
   * them in its own navigation. The header, the page and the island script
   * are unchanged; the palette is off, since the host owns navigation.
   */
  embedded?: boolean;
  /**
   * Leave out the page's own title and subtitle because the host already shows
   * the title above the dashboard. The action buttons stay. Standalone: false.
   */
  hideTitle?: boolean;
  /** Where content lives, for what pages say about saving: see content-mode.ts. Default `repo`. */
  contentMode?: ContentMode;
  /**
   * Where "Sign out" posts, for someone who came in with the admin token's
   * cookie (admin-token.ts). Unset for everyone else: the host's own sign-in
   * has its own way out.
   */
  signOutAction?: string;
  /**
   * What this person may do here, when the host limits it per request (`DashboardConfig.access`).
   * `content` is writing articles, answering gaps and changelog entries; `configure` is the
   * bulk and site-level tools (redirects, import, roadmap). Unset: both.
   */
  access?: DashboardAccess;
  /** The host's brand colours, offered first among the help center's colours. */
  brandColors?: readonly string[];
  /**
   * Where the host shows a page itself, outside this dashboard, e.g. its own changelog screen.
   * Links to these open in the host's whole window. Unset: the dashboard's own page.
   */
  pageLinks?: Partial<Record<NavKey | 'status', string>>;
  /**
   * The HelpWell Cloud previews (cloud-offers.ts) and what the person chose about them. Absent:
   * none at all, as for a host that embeds the dashboard in its own app.
   */
  cloud?: CloudOffers;
}

/** A link to one of the dashboard's pages, or to the host's own screen for it. */
export function pageLink(
  context: Pick<DashboardContext, 'basePath' | 'pageLinks'>,
  key: NavKey,
): {
  href: string;
  top: boolean;
} {
  const own = context.pageLinks?.[key];
  return own ? { href: own, top: true } : { href: `${context.basePath}/${key}`, top: false };
}

/** What one request may do in the dashboard. */
export interface DashboardAccess {
  content: boolean;
  configure: boolean;
  /**
   * Settings this request may not change, by path (`helpCenter.poweredBy`),
   * each with the few words shown beside its control, e.g. a plan's name.
   */
  locked?: Partial<Record<string, string>>;
}

/** Why `path` is locked for this request, or null. */
export function locked(context: Pick<DashboardContext, 'access'>, path: string): string | null {
  return context.access?.locked?.[path] ?? null;
}

/** Whether the person may `what`; true for a host that does not limit it. */
export function can(
  context: Pick<DashboardContext, 'access'>,
  what: 'content' | 'configure',
): boolean {
  return context.access ? context.access[what] : true;
}

/** Whether the dashboard serves `key` at all. */
export function pageAllowed(context: Pick<DashboardContext, 'pages'>, key: NavKey): boolean {
  return !context.pages || context.pages.includes(key);
}

export type NavKey =
  | 'home'
  | 'playbook'
  | 'conversations'
  | 'contacts'
  | 'knowledge'
  | 'gaps'
  | 'changelog'
  | 'roadmap'
  | 'issues'
  | 'engage'
  | 'forms'
  | 'reports'
  | 'evals'
  | 'settings'
  | 'connections'
  | 'webhooks'
  /** A HelpWell Cloud feature's preview (cloud-offers.ts); not a page of this package's own. */
  | 'cloud';

interface NavItem {
  key: NavKey;
  label: string;
  href: string;
  icon: string;
}

/**
 * The rail, in the order the main app uses: the everyday pages first, then the AI agent, outreach
 * and what you publish about your product, with Get set up and Settings at the foot. Pages that
 * belong to another one (Playbook and Evals in Agent training, Connections and Webhooks in
 * Settings) are not listed: the rail lights up their parent while they are open.
 */
const GROUPS: { title: string; items: NavItem[]; foot?: boolean }[] = [
  {
    title: '',
    items: [
      {
        key: 'conversations',
        label: 'Conversations',
        href: '/conversations',
        icon: 'conversations',
      },
      { key: 'contacts', label: 'Contacts', href: '/contacts', icon: 'contacts' },
      { key: 'reports', label: 'Reports', href: '/reports', icon: 'reports' },
    ],
  },
  {
    title: 'AI agent',
    items: [
      { key: 'knowledge', label: 'Knowledge base', href: '/knowledge', icon: 'knowledge' },
      { key: 'gaps', label: 'Agent training', href: '/gaps', icon: 'sparkle' },
    ],
  },
  {
    title: 'Outreach',
    items: [
      { key: 'engage', label: 'Engage', href: '/engage', icon: 'engage' },
      { key: 'forms', label: 'Forms', href: '/forms', icon: 'inbox' },
    ],
  },
  {
    title: 'Your product',
    items: [
      { key: 'issues', label: 'Issues', href: '/issues', icon: 'bug' },
      { key: 'changelog', label: 'Changelog', href: '/changelog', icon: 'changelog' },
      { key: 'roadmap', label: 'Roadmap', href: '/roadmap', icon: 'roadmap' },
    ],
  },
  {
    title: '',
    foot: true,
    items: [
      { key: 'home', label: 'Get set up', href: '/home', icon: 'rocket' },
      { key: 'settings', label: 'Settings', href: '/settings', icon: 'settings' },
    ],
  },
];

/** The rail entry that stands for a page it does not list. */
const NAV_PARENT: Partial<Record<NavKey, NavKey>> = {
  playbook: 'gaps',
  evals: 'gaps',
  connections: 'settings',
  webhooks: 'settings',
};

/** Pages the rail does not list, still offered by the command palette under these names. */
const UNLISTED: NavItem[] = [
  { key: 'playbook', label: 'Playbook', href: '/playbook', icon: 'agent' },
  { key: 'evals', label: 'Evals', href: '/evals', icon: 'evals' },
  { key: 'connections', label: 'Connections', href: '/connections', icon: 'connections' },
  { key: 'webhooks', label: 'Webhooks', href: '/webhooks', icon: 'zap' },
];

/**
 * Pages that share one rail entry, drawn as tabs under the page header: Agent training is the
 * questions the docs miss, the agent's context (the playbook) and testing it (evals); Settings
 * holds the help desk's own settings, its connections and its webhooks.
 */
const SECTION_TABS: Partial<
  Record<NavKey, { title: string; tabs: { key: NavKey; label: string; href: string }[] }>
> = {
  gaps: {
    title: 'Agent training',
    tabs: [
      { key: 'gaps', label: 'Questions', href: '/gaps' },
      { key: 'playbook', label: 'Context', href: '/playbook' },
      { key: 'evals', label: 'Test', href: '/evals' },
    ],
  },
  settings: {
    title: 'Settings',
    tabs: [
      { key: 'settings', label: 'Your help desk', href: '/settings' },
      { key: 'connections', label: 'Connections', href: '/connections' },
      { key: 'webhooks', label: 'Webhooks', href: '/webhooks' },
    ],
  },
};

/** The rail entry lit for a page: itself, or the page it belongs to. */
export function navParent(key: NavKey): NavKey {
  return NAV_PARENT[key] ?? key;
}

export interface PageHeader {
  title: string;
  subtitle?: string;
  /** Rendered on the right of the header: buttons, a segmented control. */
  actions?: RawHtml | null;
  /**
   * Drawn in place of the title and subtitle, e.g. an editor's breadcrumb
   * and status (editor-kit's `editorTopbar`). It must carry the page's h1;
   * `title` still names the browser tab.
   */
  lead?: RawHtml | null;
  /** Which of the section's tabs is open, by its href, when two tabs share a page (Issues). */
  tab?: string;
}

/**
 * A dashboard page in the shell. Its scripts are files the dashboard's own
 * handler serves under `<basePath>/_assets/`, so a page drawn here needs that
 * handler mounted at `basePath` for them to run.
 */
export function renderDashboard(
  context: DashboardContext,
  nav: NavKey,
  header: PageHeader,
  body: RawHtml,
): string {
  return `<!doctype html>
<html lang="${langTag(context.locale)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(header.title)} · ${escapeHtml(context.productName)}</title>
<style>${dashboardStyles(context.accent, `${context.basePath}/_fonts`)}${TOUCH_INPUT_STYLES}</style>
</head>
${
  // Embedded: no rail and no shell, because the host's own navigation wraps it.
  context.embedded
    ? `<body class="db-embedded" data-page="${nav}">`
    : `<body>
<a class="db-skip" href="#main">Skip to content</a>
<div class="db-shell">
${rail(context, nav, header.tab).value}`
}
  <main id="main" class="db-main">
    ${topHeader(context, sectionHeader(context, nav, header))}
    ${sectionTabs(context, nav, header.tab)}
    <div class="db-page">
${body.value}
    </div>
  </main>
${context.embedded ? '' : '</div>'}
${islandScript(context)}
</body>
</html>`;
}

/** A page inside a section is titled by the section (Agent training), keeping its own subtitle. */
function sectionHeader(context: DashboardContext, nav: NavKey, header: PageHeader): PageHeader {
  const section = context.embedded ? undefined : SECTION_TABS[navParent(nav)];
  return section && !header.lead ? { ...header, title: section.title } : header;
}

/** The section's tabs, the open page marked. A host that embeds the pages draws its own. */
function sectionTabs(context: DashboardContext, nav: NavKey, open?: string): string {
  const section = context.embedded ? undefined : SECTION_TABS[navParent(nav)];
  if (!section) return '';
  const tabs = section.tabs.filter((tab) => pageAllowed(context, tab.key));
  if (tabs.length < 2) return '';
  const current = (tab: { key: NavKey; href: string }) =>
    open ? tab.href === open : tab === tabs.find((t) => t.key === nav);
  return `<nav class="db-pagetabs" aria-label="${escapeHtml(section.title)}">${tabs
    .map(
      (tab) =>
        `<a href="${escapeHtml(link(context.basePath, tab.href))}"${current(tab) ? ' aria-current="page"' : ''}>${escapeHtml(tab.label)}</a>`,
    )
    .join('')}</nav>`;
}

/** The page header: title, subtitle and actions. Without the title when the host draws it. */
function topHeader(context: Pick<DashboardContext, 'hideTitle'>, header: PageHeader): string {
  const actions = header.actions
    ? `<div class="db-top__actions">${header.actions.value}</div>`
    : '';
  if (context.hideTitle && !header.lead) {
    return actions ? `<header class="db-top db-top--bare">${actions}</header>` : '';
  }
  const lead = header.lead
    ? header.lead.value
    : `<h1>${escapeHtml(header.title)}</h1>
        ${header.subtitle ? `<p class="db-top__sub">${escapeHtml(header.subtitle)}</p>` : ''}`;
  return `<header class="db-top">
      <div>
        ${lead}
      </div>
      ${actions}
    </header>`;
}

/**
 * A page with no rail and no island: what someone who is not an admin sees.
 * The rail lists every screen and the script knows where the API is, and
 * neither is for them.
 */
export function renderBare(title: string, body: RawHtml, basePath?: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(title)} · HelpWell</title>
<style>${dashboardStyles(undefined, basePath === undefined ? null : `${basePath}/_fonts`)}${TOUCH_INPUT_STYLES}</style>
</head>
<body>
<main id="main" class="db-page">
${body.value}
</main>
</body>
</html>`;
}

/** A language tag that is safe in an attribute and plausible as BCP 47; "en" otherwise. */
function langTag(locale: string | undefined): string {
  const tag = (locale ?? '').trim();
  return /^[a-zA-Z]{2,8}(?:-[a-zA-Z0-9]{1,8})*$/.test(tag) ? tag : 'en';
}

function rail(context: DashboardContext, page: NavKey, tab?: string): RawHtml {
  const hidden = new Set(context.hiddenNav ?? []);
  const current = navParent(page);
  const groups = GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => pageAllowed(context, item.key) && (!hidden.has(item.key) || item.key === current),
    ),
  })).filter((group) => group.items.length > 0);
  const item = (entry: NavItem) => {
    const count = context.badges[entry.key];
    return html`
      <a class="db-nav" href="${link(context.basePath, entry.href)}" ${
        entry.key === current ? raw('aria-current="page"') : null
      }>
        ${raw(icon(entry.icon, 18))}
        <span class="db-nav__label">${entry.label}</span>
        ${count ? html`<span class="db-nav__count">${count}</span>` : null}
      </a>`;
  };
  // Cloud's pages that this install doesn't have, locked, in the spots Cloud's own menu gives them.
  const cloudCurrent = page === 'cloud' ? (tab ?? null) : null;
  const locked = (key: NavKey, side: 'before' | 'after') =>
    join(
      CLOUD_RAIL.filter((spot) => spot[side] === key).flatMap((spot) =>
        spot.keys.map((feature) => cloudNavItem(context, feature, cloudCurrent)),
      ),
    );
  const body = groups.filter((group) => !group.foot);
  const foot = groups.filter((group) => group.foot);
  return html`  <nav class="db-rail" aria-label="Dashboard">
    <div class="db-lockup">${raw(wordmark('currentColor', 'db-lockup'))}</div>
    ${join(
      body.map(
        (group) =>
          html`${group.title ? html`<div class="db-navgroup">${group.title}</div>` : null}${join(
            group.items.map(
              (entry) =>
                html`${locked(entry.key, 'before')}${item(entry)}${locked(entry.key, 'after')}`,
            ),
          )}`,
      ),
    )}
    <div hidden>${join(
      UNLISTED.filter((entry) => pageAllowed(context, entry.key)).map(
        (entry) =>
          html`<a class="db-nav" href="${link(context.basePath, entry.href)}" tabindex="-1"><span class="db-nav__label">${entry.label}</span></a>`,
      ),
    )}</div>
    <div class="db-rail__foot">
      ${cloudUpgradeItem(context)}
      ${join(foot.map((group) => join(group.items.map(item))))}
      ${
        // A post, not a link, so another site cannot sign anyone out.
        context.signOutAction
          ? html`<form class="db-signout" method="post" action="${context.signOutAction}">
        <button class="db-nav" type="submit">${raw(icon('back', 18))}<span class="db-nav__label">Sign out</span></button>
      </form>`
          : null
      }
    </div>
  </nav>`;
}

/**
 * The shell's client-side code, on every page: client/shell.ts, served as a
 * file (client/index.ts), with the API path and whether to offer the palette
 * on its tag. The palette's styles come with it.
 */
function islandScript(context: DashboardContext): string {
  return `${
    clientScript(context, 'shell', {
      api: context.apiPath,
      // Embedded, the host's navigation is the navigation: no palette over it.
      palette: context.embedded ? 'false' : 'true',
    }).value
  }
<style>
.db-palette {
  position: fixed; inset: 0; z-index: 50;
  background: rgba(23,20,37,.4);
  display: grid; place-items: start center;
  padding-top: 14vh;
  animation: db-fadein 160ms ease-out both;
}
@keyframes db-fadein { from { opacity: 0 } to { opacity: 1 } }
.db-palette__box {
  width: min(520px, calc(100vw - 32px));
  background: var(--hw-surface);
  border-radius: 16px;
  box-shadow: var(--hw-shadow-float);
  overflow: hidden;
  animation: db-palettein 220ms cubic-bezier(.34,1.45,.64,1) both;
}
@keyframes db-palettein { from { opacity: 0; transform: translateY(-8px) scale(.97) } to { opacity: 1; transform: none } }
.db-palette__input { width: 100%; padding: 16px 18px; border: 0; outline: none; background: none; font-size: 15px; border-bottom: 1px solid var(--hw-hairline); }
.db-palette__list { list-style: none; margin: 0; padding: 6px; max-height: 320px; overflow-y: auto; }
.db-palette__list a { display: block; padding: 9px 12px; border-radius: 10px; font-weight: 600; font-size: 13.5px; }
.db-palette__list a:hover, .db-palette__list a[aria-current='true'] { background: var(--hw-accent-soft); color: var(--hw-deep-violet); }
</style>`;
}
