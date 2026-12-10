/**
 * Settings → Widget, in stages.
 *
 * Every widget setting, in the order people set a widget up: Style (color,
 * theme, font, shape, header), Launcher (its corner, whether visitors can
 * move it, its image and distances), Home screen (greeting, blocks, tabs,
 * status), Chat (what to ask before a chat, the email card) and Where it shows
 * (pages, people and devices, and different things on different pages).
 *
 * One stage shows at a time, with a step row to jump between them and Back
 * and Next at the foot; the stage is kept in the address (`#stage=launcher`)
 * so a reload or a shared link opens the same one. Without JavaScript every
 * stage shows, one after another. Choices that are easier seen than read
 * (theme, bubble shape, header pattern, corner) are picture tiles, which are
 * radio buttons underneath and save the moment they change like every other
 * control. The code is client/widget-settings.ts, served as a file.
 */

import {
  type HomeBlock,
  type HomePageVersion,
  orderedTabs,
  type Settings,
  type WidgetTabKey,
} from '@helpwell/core/settings';
import {
  HEADER_PATTERNS,
  headerPatternFill,
  html,
  icon,
  join,
  type RawHtml,
  raw,
  safeCssColor,
} from '@helpwell/ui';
import { clientScript } from '../client/index.js';
import {
  advancedCard,
  card,
  field,
  jsonSelect,
  select,
  settingsGroup,
  subCard,
  textInput,
  toggle,
} from '../components.js';
import { type DashboardContext, pageLink } from '../layout.js';

export type Stage = { id: string; title: string; summary: string; glyph: string };

export const WIDGET_STAGES: Stage[] = [
  { id: 'style', title: 'Style', summary: 'Color, font, header', glyph: 'appearance' },
  { id: 'launcher', title: 'Launcher', summary: 'Corner, moving, image', glyph: 'sparkle' },
  { id: 'home', title: 'Home screen', summary: 'Greeting, blocks, tabs', glyph: 'knowledge' },
  { id: 'chat', title: 'Chat', summary: 'Details, email card', glyph: 'message' },
  { id: 'where', title: 'Where it shows', summary: 'Pages, people, devices', glyph: 'eye' },
];

/**
 * What the API itself says about the widget's outside dependencies (the
 * status page). The page renders its own best guess first, so without
 * JavaScript nothing is missing.
 */
function widgetChecks(context: DashboardContext): RawHtml {
  return html`<span hidden data-widget-checks="${context.apiPath}/admin/widget/checks"></span>
${clientScript(context, 'widget-checks')}`;
}

/** Published articles and collections, for picking which articles a Home block shows. */
export interface WidgetCatalog {
  articles: { slug: string; title: string; collection: string }[];
  collections: { id: string; title: string }[];
  /** Contact fields of your own (Fields and events), offered beside name, email and company. */
  fields?: { key: string; label: string }[];
  /** Whether Updates and Roadmap have anything to show yet; the widget hides each tab until then. */
  published?: { changelog: boolean; roadmap: boolean };
  /**
   * The host's bounce checks for addresses people leave, when it has them: whether new addresses
   * are checked, how many checks the balance still covers, and where they are set up.
   */
  emailChecks?: { on: boolean; remaining: number; href: string } | null;
}

const EMPTY_CATALOG: WidgetCatalog = { articles: [], collections: [] };

/** What "Insert a field" offers first: who the visitor is, then their company. */
const GREETING_FIELDS = [
  { key: 'first_name', label: 'First name' },
  { key: 'last_name', label: 'Last name' },
  { key: 'name', label: 'Full name' },
  { key: 'email', label: 'Email' },
  { key: 'company', label: 'Company' },
];

/** "Insert a field": the visitor's fields, each put in at the cursor with words for when it is unknown. */
function greetingFieldPicker(context: DashboardContext, catalog: WidgetCatalog): RawHtml {
  const own = (catalog.fields ?? []).filter((f) => !GREETING_FIELDS.some((g) => g.key === f.key));
  const chip = (f: { key: string; label: string }) =>
    html`<button type="button" class="wg-field-chip" data-field-key="${f.key}" aria-pressed="false">${f.label}<code>${f.key}</code></button>`;
  return html`<div class="wg-fields" data-greeting-fields>
  <button type="button" class="db-btn wg-fields__toggle" data-fields-toggle aria-expanded="false">${raw(icon('plus', 14))}<span>Insert a field</span></button>
  <div class="wg-fields__menu" data-fields-menu hidden>
    <p class="db-field__hint">Pick a field, then what to say when you do not know it. It goes where your cursor is.</p>
    <div class="wg-fields__list">${GREETING_FIELDS.map(chip)}${own.map(chip)}</div>
    <div class="wg-fields__fallback" data-fields-fallback hidden>
      <label class="db-field"><span class="db-field__label">When it is not known</span><input class="db-input" data-field-fallback maxlength="40" placeholder="Leave empty to say nothing"></label>
      <button type="button" class="db-btn db-btn--primary" data-field-insert>Insert</button>
    </div>
  </div>
</div>${clientScript(context, 'greeting-fields')}`;
}

/**
 * A settings tab in stages: a numbered path to jump along, one stage shown, and Back and Next
 * at its foot. The steps before the open one are ticked off (client/settings.ts keeps that in
 * step). `kind` keeps each tab's open stage apart (widget, help-center) and only the widget
 * tells the app around it which stage is open, for its preview. With `finish`, the last stage
 * goes on to that page like every stage before it goes on to the next one.
 */
export function stagesMarkup(
  kind: string,
  label: string,
  list: Stage[],
  contents: Record<string, RawHtml>,
  accent = '#7A3BEB',
  finish?: { label: string; href: string },
): RawHtml {
  return html`<div class="wg-stages" data-wg-stages="${kind}" style="--wg-accent:${accent}">
  <nav class="wg-steps" aria-label="${label}" role="tablist">${join(
    list.map(
      (
        stage,
        index,
      ) => html`<button type="button" class="wg-step" role="tab" id="wg-step-${stage.id}" aria-controls="wg-${stage.id}" aria-selected="${index === 0 ? 'true' : 'false'}" data-stage-tab="${stage.id}">
      <span class="wg-step__num" aria-hidden="true">${String(index + 1)}</span>
      <span class="wg-step__text"><span class="wg-step__title">${stage.title}</span><span class="wg-step__sum">${stage.summary}</span></span>
    </button>`,
    ),
  )}</nav>
  ${join(
    list.map((stage, index) => {
      const back = list[index - 1];
      const next = list[index + 1];
      return html`<div class="wg-stage" data-stage="${stage.id}" role="tabpanel" aria-labelledby="wg-step-${stage.id}">
    ${contents[stage.id] ?? null}
    <div class="wg-stage__foot">
      ${back ? html`<button type="button" class="db-btn" data-stage-go="${back.id}">${raw(icon('back', 15))}<span>${back.title}</span></button>` : html`<span></span>`}
      ${next ? html`<button type="button" class="db-btn db-btn--primary" data-stage-go="${next.id}"><span>Next: ${next.title}</span>${raw(icon('chevron', 15))}</button>` : finish ? html`<a class="db-btn db-btn--primary" href="${finish.href}" data-stage-finish><span>Next: ${finish.label}</span>${raw(icon('chevron', 15))}</a>` : html`<span class="db-muted wg-stage__done">${raw(icon('check', 15))} That is everything. Changes save as you make them.</span>`}
    </div>
  </div>`;
    }),
  )}
</div>`;
}

export function widgetTab(
  context: DashboardContext,
  settings: Settings,
  catalog: WidgetCatalog = EMPTY_CATALOG,
): RawHtml {
  const widget = settings.widget;
  const accent = safeCssColor(widget.appearance.accent, '#7A3BEB');
  const stages: Record<string, RawHtml> = {
    style: styleStage(settings),
    launcher: launcherStage(settings),
    home: homeStage(context, settings, catalog),
    chat: chatStage(settings, catalog),
    where: whereStage(settings),
  };

  // A host that embeds the page has its own Install step after these and leads on to it itself.
  const finish = context.embedded
    ? undefined
    : { label: 'Install', href: `${context.basePath}/home?step=widget#step-widget` };
  return html`${stagesMarkup('widget', 'Widget setup', WIDGET_STAGES, stages, accent, finish)}
${widgetChecks(context)}
${clientScript(context, 'widget-stages')}`;
}

/* ---------------------------------------------------------------- style */

const ACCENT_PRESETS = [
  '#7A3BEB',
  '#2563EB',
  '#0EA5E9',
  '#0F9D76',
  '#E2582B',
  '#DB2777',
  '#D99A06',
  '#1F1B2D',
];

const FONTS = ['Plus Jakarta Sans', 'Inter', 'Geist', 'DM Sans', 'Manrope'];

/** The offered fonts, plus the saved one when a config file named another. */
function fontChoices(current: string): { value: string; label: string }[] {
  const names = FONTS.includes(current) || !current ? FONTS : [current, ...FONTS];
  return names.map((name) => ({ value: name, label: name }));
}

function styleStage(settings: Settings): RawHtml {
  const look = settings.widget.appearance;
  return settingsGroup(
    'wg-style',
    'Style',
    'How the panel looks. The preview follows every change.',
    subCard(
      'Color and theme',
      null,
      colorField(look.accent),
      tilePicker({
        legend: 'Theme',
        name: 'theme',
        patch: 'widget.appearance.theme',
        current: look.theme,
        options: [
          { value: 'system', label: 'Match their device', art: themeArt('system') },
          { value: 'light', label: 'Light', art: themeArt('light') },
          { value: 'dark', label: 'Dark', art: themeArt('dark') },
        ],
      }),
      html`<p class="db-field__hint wg-tiles__hint">Match their device follows each visitor’s light or dark system setting.</p>`,
    ),
    subCard(
      'Header',
      'The band at the top of the panel, in your accent color.',
      tilePicker({
        legend: 'Header pattern',
        name: 'pattern',
        patch: 'widget.appearance.pattern',
        current: look.pattern,
        className: 'wg-tiles--patterns',
        options: HEADER_PATTERNS.map((pattern) => ({
          value: pattern.value,
          label: pattern.label,
          art: patternArt(pattern.value, look.patternImageUrl),
        })),
      }),
      html`<div data-show-when="pattern=image">${field(
        'Pattern image URL',
        textInput('patternImageUrl', look.patternImageUrl ?? '', {
          patch: 'widget.appearance.patternImageUrl',
          placeholder: 'https://example.com/header.png',
        }),
        'An https image, drawn across the header.',
      )}</div>`,
    ),
    subCard(
      'Type and shape',
      null,
      html`<div class="db-grid db-grid--2">
        ${field(
          'Font',
          select('font', look.font, fontChoices(look.font), { patch: 'widget.appearance.font' }),
        )}
        ${rangeField('Corner radius', 'radius', look.radius, 0, 32, 'widget.appearance.radius')}
      </div>`,
      tilePicker({
        legend: 'Message bubbles',
        name: 'bubbleStyle',
        patch: 'widget.appearance.bubbleStyle',
        current: look.bubbleStyle,
        options: [
          { value: 'rounded', label: 'Rounded', art: bubbleArt(18) },
          { value: 'soft', label: 'Soft', art: bubbleArt(10) },
          { value: 'square', label: 'Square', art: bubbleArt(3) },
        ],
      }),
    ),
  );
}

/** A swatch that opens the color picker, the hex beside it, and a row of quick picks. */
function colorField(value: string): RawHtml {
  const hex = safeCssColor(value, '#7A3BEB');
  return html`<div class="db-field wg-color" data-color-field>
  <span class="db-field__label" id="wg-accent-label">Accent</span>
  <div class="wg-color__row">
    <label class="wg-color__swatch" style="background:${hex}">
      <input type="color" value="${hex.length === 7 ? hex : '#7A3BEB'}" aria-labelledby="wg-accent-label" data-color-picker>
    </label>
    <input class="db-input wg-color__hex" name="accent" value="${value}" spellcheck="false" autocomplete="off" maxlength="7" aria-labelledby="wg-accent-label" data-patch="widget.appearance.accent" data-color-hex>
    <span class="wg-color__presets" role="group" aria-label="Quick picks">${join(
      ACCENT_PRESETS.map(
        (preset) =>
          html`<button type="button" class="wg-color__preset" style="background:${preset}" data-color-preset="${preset}" aria-label="Use ${preset}" aria-pressed="${preset.toLowerCase() === hex.toLowerCase() ? 'true' : 'false'}"></button>`,
      ),
    )}</span>
  </div>
  <span class="db-field__hint">Buttons, the launcher and the header. Text on it stays readable.</span>
</div>`;
}

interface TileOption {
  value: string;
  label: string;
  art: RawHtml;
}

/** Radio buttons drawn as picture tiles; arrows move between them and a choice saves at once. */
function tilePicker(options: {
  legend: string;
  name: string;
  patch: string;
  current: string;
  options: TileOption[];
  className?: string;
}): RawHtml {
  return html`<fieldset class="wg-tiles ${options.className ?? ''}">
  <legend class="db-field__label">${options.legend}</legend>
  <div class="wg-tiles__grid">${join(
    options.options.map(
      (option) => html`<label class="wg-tile">
      <input type="radio" name="${options.name}" value="${option.value}" data-patch="${options.patch}"${
        option.value === options.current ? raw(' checked') : null
      }>
      <span class="wg-tile__card"><span class="wg-tile__art" aria-hidden="true">${option.art}</span><span class="wg-tile__label">${option.label}</span></span>
    </label>`,
    ),
  )}</div>
</fieldset>`;
}

function rangeField(
  label: string,
  name: string,
  value: number,
  min: number,
  max: number,
  patch: string,
): RawHtml {
  return html`<label class="db-field wg-range">
  <span class="db-field__label">${label} <output class="wg-range__out" data-range-out>${String(value)} px</output></span>
  <input type="range" name="${name}" min="${String(min)}" max="${String(max)}" step="1" value="${String(value)}" data-patch="${patch}" data-range>
</label>`;
}

function themeArt(theme: 'system' | 'light' | 'dark'): RawHtml {
  return html`<span class="wg-art wg-art--theme wg-art--${theme}"><span class="wg-art__bar"></span><span class="wg-art__line"></span><span class="wg-art__line wg-art__line--short"></span></span>`;
}

function patternArt(pattern: string, imageUrl: string | null): RawHtml {
  const fill = headerPatternFill(pattern);
  const style =
    pattern === 'image'
      ? imageUrl
        ? `background-image:url(${JSON.stringify(imageUrl)});background-size:cover;background-position:center`
        : ''
      : fill
        ? `background-image:${fill.image};background-size:${fill.size}`
        : '';
  return html`<span class="wg-art wg-art--pattern${pattern === 'image' && !imageUrl ? ' wg-art--image' : ''}"><span class="wg-art__wash" style="${style}">${
    pattern === 'image' && !imageUrl ? raw(icon('upload', 16)) : null
  }</span><span class="wg-art__hi"></span></span>`;
}

function bubbleArt(radius: number): RawHtml {
  return html`<span class="wg-art wg-art--bubbles"><span class="wg-art__bubble" style="border-radius:${String(radius)}px ${String(radius)}px ${String(radius)}px 4px"></span><span class="wg-art__bubble wg-art__bubble--me" style="border-radius:${String(radius)}px ${String(radius)}px 4px ${String(radius)}px"></span></span>`;
}

/* ------------------------------------------------------------- launcher */

function launcherStage(settings: Settings): RawHtml {
  const widget = settings.widget;
  const corner = widget.position === 'bottom-left' ? 'bottom-left' : 'bottom-right';
  return settingsGroup(
    'wg-launcher',
    'Launcher',
    'The button visitors click to open the widget.',
    subCard(
      'Where it sits',
      null,
      tilePicker({
        legend: 'Starting corner',
        name: 'position',
        patch: 'widget.position',
        current: corner,
        options: [
          { value: 'bottom-left', label: 'Bottom left', art: cornerArt('left') },
          { value: 'bottom-right', label: 'Bottom right', art: cornerArt('right') },
        ],
      }),
      toggle(
        'Visitors can move it',
        'They drag it anywhere on the page, out of the way of what they are doing, and it stays where they left it next time. Keyboard users move it with Alt and the arrow keys.',
        widget.position === 'draggable' || widget.movable,
        'widget.movable',
      ),
    ),
    advancedCard(
      'Advanced',
      'Launcher image, distance from the edges, stacking order',
      field(
        'Launcher image URL',
        textInput('launcherIconUrl', widget.appearance.launcherIconUrl ?? '', {
          patch: 'widget.appearance.launcherIconUrl',
          placeholder: 'https://example.com/launcher.png',
        }),
        'An https image to use instead of the HelpWell mark. Leave empty for the mark.',
      ),
      html`<div class="db-grid db-grid--3">
    ${field(
      'From the side',
      textInput('offsetX', String(widget.offset.x), { type: 'number', patch: 'widget.offset.x' }),
      'Pixels.',
    )}
    ${field(
      'From the bottom',
      textInput('offsetY', String(widget.offset.y), { type: 'number', patch: 'widget.offset.y' }),
      'Pixels. Raise it to clear a cookie bar.',
    )}
    ${field(
      'Stacking order',
      textInput('zIndex', String(widget.zIndex), { type: 'number', patch: 'widget.zIndex' }),
      'The CSS z-index.',
    )}
  </div>`,
    ),
  );
}

function cornerArt(side: 'left' | 'right'): RawHtml {
  return html`<span class="wg-art wg-art--corner wg-art--${side}"><span class="wg-art__line"></span><span class="wg-art__line wg-art__line--short"></span><span class="wg-art__dot"></span></span>`;
}

/* ---------------------------------------------------------- home screen */

/**
 * The greeting the widget uses when none is saved, written out so it can be
 * edited: "Hello Ada" for a visitor whose first name is known, "Hello from
 * Acme" for everyone else (the widget's components/shell.ts says the same).
 */
export function greetingTemplate(product: string): string {
  // At most 80 characters in all, the title's limit.
  const from = `from ${product.trim() || 'us'}`.replace(/["{}]/g, '').slice(0, 36).trim();
  return `Hello {{ contact.first_name | default: "${from}" }}`;
}

/** The subtitle until one is written: the visitor's company when it is known (widget/src/greeting.ts). */
const DEFAULT_SUBTITLE = 'How can we help{{ contact.company | prepend: " " }}?';

/**
 * A tab's words, and while it has nothing to show (the widget hides it until then), where to add
 * some: switched on, it still stays out of the widget, and that should not look broken.
 */
function tabHint(
  context: DashboardContext,
  words: string,
  page: 'changelog' | 'roadmap',
  hasItems: boolean | undefined,
): RawHtml {
  if (hasItems !== false) return html`${words}`;
  const link = pageLink(context, page);
  return html`${words} Enabled once you have <a class="db-link" href="${link.href}"${link.top ? raw(' target="_top"') : null}>items configured</a>.`;
}

function homeStage(context: DashboardContext, settings: Settings, catalog: WidgetCatalog): RawHtml {
  const widget = settings.widget;
  return settingsGroup(
    'wg-home',
    'Home screen',
    'What visitors see first when they open the widget.',
    subCard(
      'Greeting',
      null,
      html`<div class="db-grid db-grid--2">
      ${field(
        'Title',
        textInput(
          'greetingTitle',
          widget.greeting.title || greetingTemplate(settings.product.name),
          {
            patch: 'widget.greeting.title',
            maxLength: 80,
            live: true,
          },
        ),
      )}
      ${field(
        'Subtitle',
        textInput('greetingSubtitle', widget.greeting.subtitle || DEFAULT_SUBTITLE, {
          patch: 'widget.greeting.subtitle',
          maxLength: 160,
          live: true,
        }),
      )}
    </div>`,
      html`<p class="db-field__hint">{{ contact.first_name | default: "…" }} is the visitor's first name when you know it, otherwise the words in quotes. "prepend" adds its words only when the field is known.</p>`,
      greetingFieldPicker(context, catalog),
    ),
    subCard(
      'Blocks',
      'What sits under the greeting, top to bottom. Give a page its own set, like an offer on checkout or a demo on a product page.',
      homeVersionsEditor(
        context,
        widget.home.blocks,
        widget.home.pages ?? [],
        catalog,
        statusSetup(context, settings),
      ),
    ),
    subCard(
      'Tabs',
      'Which tabs the widget shows, and in what order. Drag a tab to move it.',
      tabsEditor(context, settings, catalog),
    ),
  );
}

/**
 * The Tabs card: one row per tab, in the widget's order, each with its switch
 * and a handle. Dragging a row (or a handle's arrow keys) moves it, the other
 * rows glide out of its way, and the new order saves through the hidden
 * `widget.tabOrder` input like any other control (client/settings.ts).
 */
function tabsEditor(
  context: DashboardContext,
  settings: Settings,
  catalog: WidgetCatalog,
): RawHtml {
  const widget = settings.widget;
  const rows: Record<WidgetTabKey, { title: string; hint: string | RawHtml }> = {
    home: { title: 'Home', hint: 'Search, the open conversation, your blocks.' },
    messages: { title: 'Messages', hint: 'Every conversation this visitor has had.' },
    help: { title: 'Help', hint: 'Your help center, inside the widget.' },
    updates: {
      title: 'Updates',
      hint: tabHint(context, 'Your changelog.', 'changelog', catalog.published?.changelog),
    },
    roadmap: {
      title: 'Roadmap',
      hint: tabHint(
        context,
        'Your public roadmap, with voting.',
        'roadmap',
        catalog.published?.roadmap,
      ),
    },
  };
  const order = orderedTabs(widget.tabOrder);
  return html`<div class="wg-tabs" data-tab-order>
  <input type="hidden" value="${JSON.stringify(order)}" data-patch="widget.tabOrder" data-patch-type="json" data-tab-order-store>
  <ol class="wg-tabs__list" data-tab-order-list>
    ${join(
      order.map(
        (key) => html`<li class="wg-tab-row" data-tab-key="${key}">
      <button type="button" class="wg-tab-row__handle" data-tab-handle aria-label="Move ${rows[key].title}" aria-describedby="wg-tab-order-help">${raw(icon('drag', 16))}</button>
      ${toggle(rows[key].title, rows[key].hint, widget.tabs[key], `widget.tabs.${key}`)}
    </li>`,
      ),
    )}
  </ol>
  <p id="wg-tab-order-help" class="db-sr-only">Drag to reorder, or press the up and down arrow keys.</p>
  <p class="db-sr-only" aria-live="polite" data-tab-order-status></p>
</div>
${clientScript(context, 'tab-order')}`;
}

/**
 * Settings → Status page: the page the widget's Status page block reads, or a
 * status set by hand. One status for the whole product, so it lives here and
 * not on a page version; the block only places it on Home.
 */
export function statusTab(context: DashboardContext, settings: Settings): RawHtml {
  const widget = settings.widget;
  return html`<div class="wg-status-tab">${card(
    'Status page',
    'The Status page block on Home shows it, on every page.',
    html`${field(
      'Status page URL',
      textInput('statusUrl', widget.statusUrl, {
        patch: 'widget.statusUrl',
        placeholder: 'https://status.example.com',
      }),
    )}
  <div class="wg-status-providers"><span>Live status and color from</span>${join(
    STATUS_PROVIDERS.map(
      (provider) =>
        html`<span class="wg-status-provider" data-status-provider-chip="${provider.id}"><span class="wg-status-provider__mark" data-block-mark="status:${provider.id}"></span>${provider.name}</span>`,
    ),
  )}<span>Any other page shows as a link.</span></div>
  <p class="wg-status-live" data-check="status" hidden></p>
  <fieldset class="wg-where wg-status-mode">
    <label class="wg-choice"><input type="radio" name="statusMode" value="auto" data-patch="widget.status.mode"${widget.status.mode === 'manual' ? null : raw(' checked')}><span><strong>Use my status page</strong></span></label>
    <label class="wg-choice"><input type="radio" name="statusMode" value="manual" data-patch="widget.status.mode"${widget.status.mode === 'manual' ? raw(' checked') : null}><span><strong>Set it by hand</strong></span></label>
    <div class="db-grid db-grid--2" data-show-when="statusMode=manual">
    ${field(
      'Status',
      select(
        'statusLevel',
        widget.status.level,
        [
          { value: 'operational', label: 'All systems working' },
          { value: 'degraded', label: 'Degraded performance' },
          { value: 'partial_outage', label: 'Partial outage' },
          { value: 'major_outage', label: 'Major outage' },
          { value: 'maintenance', label: 'Maintenance' },
        ],
        { patch: 'widget.status.level' },
      ),
    )}
    ${field(
      'Message',
      textInput('statusMessage', widget.status.message, {
        patch: 'widget.status.message',
        maxLength: 280,
        placeholder: 'Exports are slow; we are on it.',
      }),
    )}
    </div>
  </fieldset>`,
  )}</div>
${widgetChecks(context)}`;
}

/** The status page services whose live status the widget reads (core's status-page.ts). */
const STATUS_PROVIDERS = [
  { id: 'statuspage', name: 'Atlassian Statuspage' },
  { id: 'instatus', name: 'Instatus' },
  { id: 'betterstack', name: 'Better Stack' },
];

/* ----------------------------------------------------------------- chat */

function chatStage(settings: Settings, catalog: WidgetCatalog): RawHtml {
  const widget = settings.widget;
  return settingsGroup(
    'wg-chat',
    'Chat',
    'What happens when a visitor starts a conversation.',
    subCard(
      'Before a chat starts',
      'A catch-all for visitors your app could not identify. Call identify() and nobody ever sees this.',
      html`<div class="db-grid db-grid--3">
    ${field(
      'Ask for details',
      select(
        'when',
        widget.preChat.when,
        [
          { value: 'never', label: 'Never' },
          { value: 'unknown_only', label: 'When we do not know who they are' },
        ],
        { patch: 'widget.preChat.when' },
      ),
    )}
    ${field(
      'When to ask',
      select(
        'timing',
        widget.preChat.timing,
        [
          { value: 'before', label: 'Before the first message' },
          { value: 'after', label: 'After the first answer' },
        ],
        { patch: 'widget.preChat.timing' },
      ),
    )}
    ${field(
      'What to ask for',
      jsonSelect(
        'fields',
        widget.preChat.fields,
        [
          { value: ['email', 'name'], label: 'Name and email' },
          { value: ['email', 'first_name', 'last_name'], label: 'First name, last name and email' },
          { value: ['email'], label: 'Email only' },
          { value: ['name'], label: 'Name only' },
        ],
        'widget.preChat.fields',
      ),
    )}
  </div>`,
      toggle(
        'Email is required',
        'Refuse to start without one.',
        widget.preChat.requireEmail,
        'widget.preChat.requireEmail',
      ),
      field(
        'Consent line',
        textInput('consentLine', widget.preChat.consentLine, {
          patch: 'widget.preChat.consentLine',
        }),
      ),
    ),
    emailCardSettings(settings, catalog),
  );
}

/**
 * The card a visitor leaves their address in, shown while "Email is required" is on: what it
 * looks like with the boxes "What to ask for" picks and the consent line, whether it takes only
 * work addresses, and the host's bounce checks when it has them. Videos need no setting: they are
 * always cards that play where they sit.
 */
function emailCardSettings(settings: Settings, catalog: WidgetCatalog): RawHtml {
  const preChat = settings.widget.preChat;
  const accent = safeCssColor(settings.widget.appearance.accent, '#7A3BEB');
  const checks = catalog.emailChecks;
  return html`<section class="db-card wg-ecard" data-show-when-on="widget.preChat.requireEmail"${preChat.requireEmail ? null : raw(' hidden')}>
  <h3 class="db-card__title">Email card</h3>
  <p class="db-card__hint">What a visitor sees when the conversation needs their address.</p>
  <div class="wg-ecard__stage" style="--wg-accent:${accent}">
    ${emailCardPreview(preChat)}
  </div>
  <div class="wg-ecard__options">
    ${toggle(
      'Require work email',
      'Turns away free mailboxes like Gmail and Outlook, and throwaway addresses.',
      preChat.requireWorkEmail,
      'widget.preChat.requireWorkEmail',
    )}
    ${checks ? bounceChecks(checks) : null}
  </div>
</section>`;
}

/** The card drawn the way the widget draws it, kept in step by client/settings.ts as fields change. */
function emailCardPreview(preChat: Settings['widget']['preChat']): RawHtml {
  const split = preChat.fields.includes('first_name') || preChat.fields.includes('last_name');
  const named = split || preChat.fields.includes('name');
  return html`<div class="wg-ecard__card" data-ecard-preview data-names="${split ? 'split' : named ? 'one' : 'none'}" aria-hidden="true">
    <p class="wg-ecard__title">Get the answer by email if you leave?</p>
    <div class="wg-ecard__row" data-ecard-names="split"><span class="wg-ecard__box">First name</span><span class="wg-ecard__box">Last name</span></div>
    <div class="wg-ecard__row" data-ecard-names="one"><span class="wg-ecard__box">Your name</span></div>
    <div class="wg-ecard__row"><span class="wg-ecard__box wg-ecard__box--email" data-ecard-email>${preChat.requireWorkEmail ? 'you@company.com' : 'you@example.com'}</span><span class="wg-ecard__save">Save</span></div>
    <p class="wg-ecard__consent" data-ecard-consent${preChat.consentLine.trim() ? null : raw(' hidden')}>${preChat.consentLine}</p>
  </div>`;
}

/** The host's bounce checks: on with what is left, or a way to set them up. */
function bounceChecks(checks: NonNullable<WidgetCatalog['emailChecks']>): RawHtml {
  const state = checks.on
    ? checks.remaining > 0
      ? `On: new addresses are checked as they arrive. ${checks.remaining.toLocaleString('en-US')} checks left.`
      : 'On, with nothing left in the balance. Add funds to keep checking new addresses.'
    : 'Check each address can receive mail before anyone replies to it. Undeliverable ones are kept off your sends.';
  return html`<div class="wg-bounce" data-on="${checks.on ? 'true' : 'false'}">
  <span class="wg-bounce__icon" aria-hidden="true">${raw(icon(checks.on ? 'check' : 'shield', 16))}</span>
  <span class="wg-bounce__text"><strong>Check for bounces</strong><span>${state}</span></span>
  <a class="db-btn${checks.on ? '' : ' db-btn--primary'}" href="${checks.href}" target="_top">${checks.on ? 'Manage' : 'Set up'}</a>
</div>`;
}

/* ------------------------------------------------------- where it shows */

function whereStage(settings: Settings): RawHtml {
  const rules = settings.widget.displayRules;
  const chosen = rules.include.filter((pattern) => pattern.trim() !== '**');
  const everywhere = chosen.length === 0;
  return settingsGroup(
    'wg-where',
    'Where it shows',
    'Which pages, people and devices get the widget.',
    subCard(
      'Pages',
      null,
      html`<fieldset class="wg-where" data-where>
    <legend class="db-field__label">Show the widget</legend>
    <label class="wg-choice"><input type="radio" name="whereMode" value="all"${everywhere ? raw(' checked') : null}><span><strong>Everywhere the script is installed</strong></span></label>
    <label class="wg-choice"><input type="radio" name="whereMode" value="some"${everywhere ? null : raw(' checked')}><span><strong>Only on certain pages</strong></span></label>
    <div class="wg-where__some" data-show-when="whereMode=some">${urlRules({
      patch: 'widget.displayRules.include',
      patterns: chosen,
      add: 'Add a page',
      label: 'Pages that show it',
    })}</div>
  </fieldset>`,
      html`<div class="wg-where__except">${urlRules({
        patch: 'widget.displayRules.exclude',
        patterns: rules.exclude,
        add: 'Hide it on a page',
        label: 'Never on these pages',
      })}</div>`,
    ),
    subCard(
      'People and devices',
      null,
      html`<div class="db-grid db-grid--2">
    ${field(
      'Who sees it',
      select(
        'audience',
        rules.audience,
        [
          { value: 'all', label: 'Everyone' },
          { value: 'identified', label: 'Signed-in people only' },
          { value: 'anonymous', label: 'Anonymous visitors only' },
        ],
        { patch: 'widget.displayRules.audience' },
      ),
    )}
    ${field(
      'On which devices',
      jsonSelect(
        'devices',
        rules.devices,
        [
          { value: ['desktop', 'mobile'], label: 'Desktop and mobile' },
          { value: ['desktop'], label: 'Desktop only' },
          { value: ['mobile'], label: 'Mobile only' },
        ],
        'widget.displayRules.devices',
      ),
    )}
  </div>`,
    ),
  );
}

/* ------------------------------------------------------------ page rules */

type UrlMode = 'is' | 'starts' | 'contains' | 'ends' | 'pattern';

const URL_MODES: { value: UrlMode; label: string }[] = [
  { value: 'contains', label: 'Contains' },
  { value: 'is', label: 'Is exactly' },
  { value: 'starts', label: 'Starts with' },
  { value: 'ends', label: 'Ends with' },
  { value: 'pattern', label: 'Matches pattern' },
];

/**
 * A saved glob read back as the words the editor shows: `/docs**` is "starts
 * with /docs", `**checkout**` "contains checkout". Anything with a `*` in the
 * middle stays a pattern, shown as written.
 */
export function describeUrlPattern(pattern: string): { mode: UrlMode; value: string } {
  const text = pattern.trim();
  // A new row starts as "Contains", the match most people mean.
  if (!text) return { mode: 'contains', value: '' };
  const lead = text.startsWith('**');
  const trail = text.endsWith('**') && text.length > 2;
  const core = text.replace(/^\*\*/, '').replace(/\*\*$/, '');
  if (!core || core.includes('*')) return { mode: 'pattern', value: text };
  if (lead && trail) return { mode: 'contains', value: core };
  if (trail) return { mode: 'starts', value: core };
  if (lead) return { mode: 'ends', value: core };
  return { mode: 'is', value: text };
}

function urlRow(pattern: string): RawHtml {
  const { mode, value } = describeUrlPattern(pattern);
  return html`<li class="wg-url">
  <select class="db-select wg-url__mode" aria-label="How the page address matches" data-url-mode>${join(
    URL_MODES.map(
      (option) =>
        html`<option value="${option.value}"${option.value === mode ? raw(' selected') : null}>${option.label}</option>`,
    ),
  )}</select>
  <input class="db-input wg-url__value" value="${value}" placeholder="/pricing" spellcheck="false" autocomplete="off" aria-label="Page address" data-url-value>
  <button type="button" class="db-iconbtn" data-url-remove aria-label="Remove this page">${raw(icon('close', 14))}</button>
</li>`;
}

/**
 * A list of page rules in words: "Starts with /docs", "Is exactly /pricing".
 * A pasted full URL keeps only its path. The rules are saved as the display
 * rules' globs, into a hidden input that saves (`patch`) or that a page
 * version reads (`version`).
 */
function urlRules(options: {
  patch?: string;
  version?: boolean;
  patterns: string[];
  add: string;
  label: string;
}): RawHtml {
  const target = options.patch
    ? html`data-patch="${options.patch}" data-patch-type="json"`
    : html`data-version-field="match"`;
  return html`<div class="wg-urls" data-urls>
  <span class="db-field__label">${options.label}</span>
  <input type="hidden" value="${JSON.stringify(options.patterns)}" ${target} data-url-store>
  <ul class="wg-urls__list">${join(options.patterns.map(urlRow))}</ul>
  <button type="button" class="db-linkbtn wg-urls__add" data-url-add>${raw(icon('plus', 14))}<span>${options.add}</span></button>
  <template data-url-template>${urlRow('')}</template>
</div>`;
}

/* ------------------------------------------------------ home block editor */

interface BlockKind {
  label: string;
  hint: string;
  glyph: string;
}

const BLOCK_KINDS: Record<string, BlockKind> = {
  search: { label: 'Search', hint: 'A search box for the help center.', glyph: 'search' },
  conversation: {
    label: 'Your conversation',
    hint: 'The open conversation, while there is one.',
    glyph: 'conversations',
  },
  newConversation: {
    label: 'Start a conversation',
    hint: 'The button that opens a new chat.',
    glyph: 'message',
  },
  articles: {
    label: 'Articles',
    hint: 'The newest articles, the help center’s own order, or ones you pick.',
    glyph: 'article',
  },
  updates: {
    label: 'Latest changelog',
    hint: 'Your newest changelog entries.',
    glyph: 'changelog',
  },
  status: {
    label: 'Status page',
    hint: 'Whether your app is up, live from your status page. Every page shows the same status.',
    glyph: 'zap',
  },
  links: { label: 'Links', hint: 'A list of links of your own.', glyph: 'external' },
  card: {
    label: 'Card',
    hint: 'An offer or announcement: title, text, image, button.',
    glyph: 'sparkle',
  },
  video: {
    label: 'Video',
    hint: 'A YouTube, Vimeo, Wistia or Loom link, or a video file.',
    glyph: 'play',
  },
  event: {
    label: 'Webinar',
    hint: 'A webinar or live event, with its sign-up link.',
    glyph: 'clock',
  },
  blog: {
    label: 'Blog posts',
    hint: "The newest posts from your blog's RSS feed, each opening the post.",
    glyph: 'rss',
  },
  form: { label: 'Form', hint: 'A form, drawn by whatever registered it.', glyph: 'puzzle' },
  embed: {
    label: 'Embed',
    hint: 'Any https page in a frame: a booking calendar, a survey, a page you built.',
    glyph: 'connections',
  },
  custom: {
    label: 'Custom block',
    hint: 'Drawn by your own code. Name it, then register the same name on your site.',
    glyph: 'wrench',
  },
};

function kindOf(block: HomeBlock): BlockKind {
  return BLOCK_KINDS[block.type] ?? { label: block.type, hint: '', glyph: 'puzzle' };
}

/** What "Add a block" offers, most useful first: a new block of each kind, with its defaults. */
const ADDABLE: { key: string; label: string; glyph: string; block: HomeBlock }[] = [
  {
    key: 'latest',
    label: 'Latest articles',
    glyph: 'article',
    block: {
      type: 'articles',
      title: 'Latest articles',
      collection: '',
      slugs: [],
      limit: 3,
      sort: 'latest',
    },
  },
  {
    key: 'popular',
    label: 'Popular articles',
    glyph: 'article',
    block: {
      type: 'articles',
      title: 'Popular articles',
      collection: '',
      slugs: [],
      limit: 5,
      sort: 'order',
    },
  },
  {
    key: 'video',
    label: 'Demo video',
    glyph: 'play',
    block: { type: 'video', title: 'Watch the demo', url: '', caption: '' },
  },
  {
    key: 'event',
    label: 'Webinar invite',
    glyph: 'clock',
    block: {
      type: 'event',
      title: '',
      startsAt: '',
      body: '',
      image: '',
      cta: { label: 'Save my seat', url: '' },
    },
  },
  {
    key: 'card',
    label: 'Offer or card',
    glyph: 'sparkle',
    block: { type: 'card', title: '', body: '', image: '', cta: { label: '', url: '' } },
  },
  {
    key: 'links',
    label: 'Links',
    glyph: 'external',
    block: { type: 'links', title: '', items: [] },
  },
  {
    key: 'picked',
    label: 'Chosen articles',
    glyph: 'article',
    block: {
      type: 'articles',
      title: 'Start here',
      collection: '',
      slugs: [],
      limit: 5,
      sort: 'order',
    },
  },
  {
    key: 'blog',
    label: 'Blog posts',
    glyph: 'rss',
    block: { type: 'blog', title: 'From the blog', url: '', count: 3 },
  },
  {
    key: 'updates',
    label: 'Latest changelog',
    glyph: 'changelog',
    block: { type: 'updates', title: "What's new", count: 3 },
  },
  { key: 'search', label: 'Search', glyph: 'search', block: { type: 'search' } },
  {
    key: 'newConversation',
    label: 'Ask a question',
    glyph: 'message',
    block: { type: 'newConversation' },
  },
  {
    key: 'conversation',
    label: 'Your conversation',
    glyph: 'conversations',
    block: { type: 'conversation' },
  },
  { key: 'status', label: 'Status page', glyph: 'zap', block: { type: 'status' } },
  { key: 'form', label: 'Form', glyph: 'puzzle', block: { type: 'form', formId: '' } },
  {
    key: 'embed',
    label: 'Embed a page',
    glyph: 'connections',
    block: { type: 'embed', title: '', url: '', height: 240 },
  },
  {
    key: 'custom',
    label: 'Custom code block',
    glyph: 'wrench',
    block: { type: 'custom', name: '', data: '' },
  },
];

/**
 * The Home screen's blocks: the default set, and page versions, each with its
 * own pages and its own blocks. The default saves `widget.home.blocks`; the
 * versions save together as `widget.home.pages`. The rows are plain markup;
 * a small script (client/settings.ts) keeps the hidden inputs' JSON in step
 * and fires a change on them, which the island saves like any other control.
 */
function homeVersionsEditor(
  context: DashboardContext,
  blocks: HomeBlock[],
  versions: HomePageVersion[],
  catalog: WidgetCatalog,
  status: StatusSetup,
): RawHtml {
  const tab = (id: string, label: string, selected: boolean) =>
    html`<button type="button" class="wg-vtab" role="tab" aria-selected="${selected ? 'true' : 'false'}" data-version-tab="${id}"><span data-version-label>${label}</span></button>`;
  return html`<div class="wg-versions" data-versions>
  <input type="hidden" value="${JSON.stringify(versions)}" data-patch="widget.home.pages" data-patch-type="json" data-versions-store>
  <div class="wg-vtabs" role="tablist" aria-label="Which pages">
    ${tab('default', 'Every page', true)}
    ${join(versions.map((version) => tab(version.id, versionName(version), false)))}
    <div class="wg-vmore" data-version-more hidden>
      <button type="button" class="wg-vtab wg-vtab--more" data-version-more-toggle aria-haspopup="true" aria-expanded="false"><span data-version-more-count>More</span>${raw(icon('chevron', 13))}</button>
      <div class="wg-vmenu" data-version-menu hidden>
        <input class="db-input" type="search" placeholder="Search page versions" aria-label="Search page versions" autocomplete="off" data-version-search>
        <div class="wg-vmenu__list" data-version-menu-list></div>
        <p class="wg-vmenu__empty" data-version-menu-empty hidden>No page version matches.</p>
      </div>
    </div>
    <button type="button" class="wg-vtab wg-vtab--add" data-version-add>${raw(icon('plus', 14))}<span>Page version</span></button>
  </div>
  <section class="wg-version" data-version="default">
    <p class="db-field__hint wg-version__lead">Shown on every page without a version of its own.</p>
    ${blocksEditor(blocks, catalog, status, 'db-home-blocks')}
  </section>
  ${join(versions.map((version) => versionPanel(version, catalog, status)))}
  <template data-version-template>${versionPanel({ id: '', name: '', match: [], blocks: [] }, catalog, status)}</template>
  ${join(
    ADDABLE.map(
      (item) =>
        html`<template data-block-template="${item.key}">${blockRow(item.block, catalog, status, true)}</template>`,
    ),
  )}
</div>
${clientScript(context, 'home-blocks')}`;
}

function versionName(version: HomePageVersion): string {
  return version.name.trim() || 'Untitled page';
}

function versionPanel(
  version: HomePageVersion,
  catalog: WidgetCatalog,
  status: StatusSetup,
): RawHtml {
  return html`<section class="wg-version" data-version="${version.id}" hidden>
  <div class="db-grid db-grid--2 wg-version__head">
    <label class="db-field"><span class="db-field__label">Name</span><input class="db-input" value="${version.name}" placeholder="Checkout" maxlength="60" data-version-field="name"></label>
    <div class="wg-version__actions"><button type="button" class="db-btn" data-version-remove>${raw(icon('trash', 14))}<span>Delete this version</span></button></div>
  </div>
  ${urlRules({ version: true, patterns: version.match, add: 'Add a page', label: 'Shows on' })}
  ${blocksEditor(version.blocks, catalog, status)}
</section>`;
}

/**
 * Blocks that make sense once per Home screen. Once one is there, its chip leaves the Add row
 * (client/settings.ts keeps that in step as blocks come and go). Offers, videos, webinars, links,
 * embeds, chosen articles, forms and custom blocks can repeat.
 */
const ONCE = new Set([
  'latest',
  'popular',
  'updates',
  'search',
  'newConversation',
  'conversation',
  'status',
]);

/** Which Add chip a block came from, for the ones that appear once. */
export function addKeyOf(block: HomeBlock): string | null {
  if (block.type === 'articles') {
    if (block.slugs.length) return 'picked';
    return block.sort === 'latest' ? 'latest' : 'popular';
  }
  return ONCE.has(block.type) ? block.type : null;
}

function addChip(
  item: (typeof ADDABLE)[number],
  present: Set<string>,
  status: StatusSetup,
): RawHtml {
  const once = ONCE.has(item.key);
  const setup = item.key === 'status' && !status.ready;
  return html`<button type="button" class="db-blocks__chip"${setup ? raw(' data-needs-setup') : null} data-block-add="${item.key}"${once ? raw(' data-block-once') : null}${once && present.has(item.key) ? raw(' hidden') : null}><span class="db-blocks__chipicon" data-block-mark="${item.block.type}">${raw(icon(item.glyph, 14))}</span><span>${item.label}</span>${setup ? html`<span class="db-blocks__needs">Needs setup</span>` : null}</button>`;
}

/** Whether the product has a status for the Status page block to show, and where to connect one. */
interface StatusSetup {
  ready: boolean;
  href: string;
  top: boolean;
}

function statusSetup(context: DashboardContext, settings: Settings): StatusSetup {
  const own = context.pageLinks?.status;
  return {
    ready: settings.widget.status.mode === 'manual' || Boolean(settings.widget.statusUrl.trim()),
    href: own ?? `${context.basePath}/settings?tab=status`,
    top: Boolean(own),
  };
}

/** One ordered block list, with the Add chips. `id` names the hidden input of the default set. */
function blocksEditor(
  blocks: HomeBlock[],
  catalog: WidgetCatalog,
  status: StatusSetup,
  id?: string,
): RawHtml {
  const present = new Set(blocks.map(addKeyOf).filter((key): key is string => Boolean(key)));
  return html`<div class="db-blocks"${id ? html` data-blocks="${id}"` : raw(' data-blocks-local')}>
  ${id ? html`<input type="hidden" id="${id}" value="${JSON.stringify(blocks)}" data-patch="widget.home.blocks" data-patch-type="json">` : null}
  <ol class="db-blocks__list">${join(blocks.map((block) => blockRow(block, catalog, status)))}</ol>
  <p class="db-muted db-blocks__empty"${blocks.length === 0 ? null : raw(' hidden')}>No blocks: Home shows only its header.</p>
  <div class="db-blocks__add" role="group" aria-label="Add a block">
    <span class="db-blocks__addlabel">Add</span>
    ${join(ADDABLE.map((item) => addChip(item, present, status)))}
  </div>
</div>`;
}

function pagesSummary(block: HomeBlock): string | null {
  const include = block.pages?.include ?? [];
  const exclude = block.pages?.exclude ?? [];
  if (include.length)
    return `Only on ${include.slice(0, 2).join(', ')}${include.length > 2 ? '…' : ''}`;
  if (exclude.length)
    return `Not on ${exclude.slice(0, 2).join(', ')}${exclude.length > 2 ? '…' : ''}`;
  return null;
}

function blockRow(
  block: HomeBlock,
  catalog: WidgetCatalog,
  status: StatusSetup,
  open = false,
): RawHtml {
  const meta = kindOf(block);
  const pages = pagesSummary(block);
  const setup = block.type === 'status' && !status.ready;
  return html`<li class="db-blocks__row"${open ? raw(' data-open') : null} data-block="${JSON.stringify(block)}">
  <div class="db-blocks__head">
    <span class="db-blocks__icon" aria-hidden="true" data-block-mark="${block.type}">${raw(icon(meta.glyph, 15))}</span>
    <button type="button" class="db-blocks__name" data-block-toggle aria-expanded="${open ? 'true' : 'false'}">${blockTitle(block, meta)}</button>
    <span class="db-blocks__pages" data-block-pages${pages ? null : raw(' hidden')}>${pages ?? ''}</span>
    ${setup ? html`<span class="db-blocks__needs">Needs setup</span>` : null}
    <span class="db-blocks__moves">
      <button type="button" class="db-iconbtn" data-block-move="up" aria-label="Move ${meta.label} up">${raw(icon('arrowUp', 14))}</button>
      <button type="button" class="db-iconbtn db-iconbtn--down" data-block-move="down" aria-label="Move ${meta.label} down">${raw(icon('arrowUp', 14))}</button>
      <button type="button" class="db-iconbtn" data-block-move="remove" aria-label="Remove ${meta.label}">${raw(icon('close', 14))}</button>
    </span>
  </div>
  <div class="db-blocks__body">
    <p class="db-blocks__hint">${meta.hint}</p>
    ${setup ? statusCta(status) : blockFields(block, catalog)}
  </div>
</li>`;
}

/**
 * The Status page block before the product has a status: it stays out of the widget (the preview
 * shows it as an outline saying so) until a status page is connected or one is set by hand.
 */
function statusCta(status: StatusSetup): RawHtml {
  return html`<div class="wg-connect">
  <span class="wg-connect__icon" aria-hidden="true">${raw(icon('zap', 18))}</span>
  <span class="wg-connect__text"><strong>Connect your status page to show this block</strong><span>Until then it stays off your widget. The preview shows where it will sit.</span></span>
  <span class="wg-connect__providers">${join(
    STATUS_PROVIDERS.map(
      (provider) =>
        html`<span class="wg-status-provider"><span class="wg-status-provider__mark" data-block-mark="status:${provider.id}"></span>${provider.name}</span>`,
    ),
  )}<span class="wg-connect__or">or any status page, or set it by hand</span></span>
  <a class="db-btn db-btn--primary wg-connect__go" href="${status.href}"${status.top ? raw(' target="_top"') : null}>Connect a status page</a>
</div>`;
}

/** The row's name: the kind, and the block's own title when it has one. */
function blockTitle(block: HomeBlock, meta: BlockKind): RawHtml {
  const own = 'title' in block && typeof block.title === 'string' ? block.title.trim() : '';
  return own && own !== meta.label
    ? html`<span>${meta.label}</span><span class="db-blocks__own">${own}</span>`
    : html`<span>${meta.label}</span>`;
}

function blockField(
  label: string,
  key: string,
  value: string,
  kind = 'text',
  placeholder = '',
): RawHtml {
  const type = kind === 'number' ? 'number' : kind === 'datetime' ? 'datetime-local' : 'text';
  return html`<label class="db-field"><span class="db-field__label">${label}</span><input class="db-input" type="${type}" data-field="${key}" data-kind="${kind}" value="${kind === 'datetime' ? '' : value}"${
    kind === 'datetime' ? html` data-iso="${value}"` : null
  } placeholder="${placeholder}"></label>`;
}

function blockSelect(
  label: string,
  key: string,
  value: string,
  choices: { value: string; label: string }[],
): RawHtml {
  return html`<label class="db-field"><span class="db-field__label">${label}</span><select class="db-select" data-field="${key}" data-kind="text">${join(
    choices.map(
      (choice) =>
        html`<option value="${choice.value}"${choice.value === value ? raw(' selected') : null}>${choice.label}</option>`,
    ),
  )}</select></label>`;
}

function blockText(label: string, key: string, value: string, placeholder = ''): RawHtml {
  return html`<label class="db-field"><span class="db-field__label">${label}</span><textarea class="db-textarea" rows="3" data-field="${key}" data-kind="text" placeholder="${placeholder}">${value}</textarea></label>`;
}

function blockFields(block: HomeBlock, catalog: WidgetCatalog): RawHtml | null {
  switch (block.type) {
    case 'articles':
      return articleFields(block, catalog);
    case 'updates':
      return html`<div class="db-grid db-grid--2">
        ${blockField('Title', 'title', block.title)}
        ${blockField('How many', 'count', String(block.count), 'number')}
      </div>`;
    case 'links':
      return html`${blockField('Title', 'title', block.title)}
      <label class="db-field"><span class="db-field__label">Links, one per line: label | URL | icon</span><textarea class="db-textarea" rows="3" data-field="items" data-kind="links">${block.items
        .map((item) => [item.label, item.url, item.icon].filter(Boolean).join(' | '))
        .join('\n')}</textarea></label>`;
    case 'card':
      return html`<div class="db-grid db-grid--2">
        ${blockField('Title', 'title', block.title, 'text', 'Get 20% off your first year')}
        ${blockField('Image URL', 'image', block.image)}
        ${blockField('Button label', 'cta.label', block.cta.label, 'text', 'Claim it')}
        ${blockField('Button URL', 'cta.url', block.cta.url)}
      </div>
      ${blockText('Text (Markdown)', 'body', block.body)}`;
    case 'video':
      return html`<div class="db-grid db-grid--2">
        ${blockField('Title', 'title', block.title)}
        ${blockField('Video link', 'url', block.url, 'text', 'YouTube, Vimeo, Wistia or Loom link')}
      </div>
      ${blockField('Caption', 'caption', block.caption, 'text', 'Two minutes, start to finish.')}`;
    case 'blog':
      return html`<div class="db-grid db-grid--2">
        ${blockField('Title', 'title', block.title)}
        ${blockField('How many', 'count', String(block.count), 'number')}
      </div>
      ${blockField('Feed URL', 'url', block.url, 'text', 'https://yourblog.com/feed')}
      <p class="db-muted" style="margin:6px 0 0;font-size:12.5px">Your blog's RSS or Atom feed. WordPress blogs have one at /feed.</p>`;
    case 'event':
      return html`<div class="db-grid db-grid--2">
        ${blockField('Title', 'title', block.title, 'text', 'Live demo: what is new this month')}
        ${blockField('Starts', 'startsAt', block.startsAt, 'datetime')}
        ${blockField('Sign-up link', 'cta.url', block.cta.url, 'text', 'https://…')}
        ${blockField('Button label', 'cta.label', block.cta.label)}
        ${blockField('Image URL', 'image', block.image)}
      </div>
      ${blockText('Description', 'body', block.body, 'Thirty minutes, with time for questions.')}
      <p class="db-field__hint">Visitors see the time in their own time zone. It leaves Home two hours after it starts.</p>`;
    case 'form':
      return blockField('Form id', 'formId', block.formId);
    case 'embed':
      return html`<div class="db-grid db-grid--2">
        ${blockField('Title', 'title', block.title, 'text', 'Book a call')}
        ${blockField('Height in pixels', 'height', String(block.height), 'number')}
      </div>
      ${blockField('Page URL', 'url', block.url, 'text', 'https://cal.com/acme/demo')}`;
    case 'custom':
      return html`<div class="db-grid db-grid--2">
        ${blockField('Name', 'name', block.name, 'text', 'pricing-promo')}
        ${blockField('Data for your code', 'data', block.data, 'text', 'Optional')}
      </div>
      <pre class="db-code"><code>helpwell('registerHomeBlock', '${block.name || 'pricing-promo'}', (block) =&gt; {
  const el = document.createElement('div');
  el.textContent = block.data;
  return el;
});</code></pre>`;
    default:
      return null;
  }
}

/**
 * Which articles: the newest, the help center's own order (from one
 * collection or all), or ones picked from a list with a filter box. Picking
 * saves their slugs, in the order ticked.
 */
function articleFields(
  block: Extract<HomeBlock, { type: 'articles' }>,
  catalog: WidgetCatalog,
): RawHtml {
  const mode = block.slugs.length ? 'pick' : block.sort === 'latest' ? 'latest' : 'order';
  const picked = new Set(block.slugs);
  const known = new Set(catalog.articles.map((article) => article.slug));
  // A picked article that is no longer published still shows, so it can be unticked.
  const rows = [
    ...block.slugs
      .filter((slug) => !known.has(slug))
      .map((slug) => ({ slug, title: slug, collection: '' })),
    ...catalog.articles,
  ];
  const collectionTitle = new Map(catalog.collections.map((c) => [c.id, c.title]));
  return html`<div class="db-grid db-grid--2">
    ${blockField('Title', 'title', block.title)}
    ${blockSelect('Which articles', '_mode', mode, [
      { value: 'latest', label: 'The newest' },
      { value: 'order', label: 'Help center order' },
      { value: 'pick', label: 'Ones I pick' },
    ])}
  </div>
  <div class="db-grid db-grid--2" data-article-mode="list">
    ${blockSelect('From', 'collection', block.collection, [
      { value: '', label: 'Every collection' },
      ...catalog.collections.map((c) => ({ value: c.id, label: c.title })),
    ])}
    ${blockField('How many', 'limit', String(block.limit), 'number')}
  </div>
  <p class="db-muted" style="margin:6px 0 0;font-size:12.5px">Each article shows its collection's icon and color. Change them with Edit beside each collection on the Knowledge base page.</p>
  <div class="wg-pick" data-article-mode="pick">
    ${
      rows.length
        ? html`<input class="db-input wg-pick__filter" type="search" placeholder="Filter articles" aria-label="Filter articles" data-pick-filter>
    <div class="wg-pick__list" data-field="slugs" data-kind="checks" role="group" aria-label="Articles to show">${join(
      rows.map(
        (article) =>
          html`<label class="wg-pick__row" data-pick-text="${`${article.title} ${article.slug}`.toLowerCase()}"><input type="checkbox" value="${article.slug}"${picked.has(article.slug) ? raw(' checked') : null}><span>${article.title}</span><small>${collectionTitle.get(article.collection) ?? article.collection}</small></label>`,
      ),
    )}</div>`
        : html`<p class="db-muted">No published articles yet.</p>`
    }
  </div>`;
}
