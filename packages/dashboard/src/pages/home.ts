/**
 * "Get set up": the first-run page.
 *
 * Eight steps, each with its status worked out from the install
 * (checklist.ts), what to do in a sentence, and the same instructions as a
 * prompt for ChatGPT, Claude or a coding agent, because many people will hand
 * setup to one. Every prompt is filled in with what this install knows (the
 * API's path, the product's name, the docs folder) and carries no secret.
 *
 * The page is the dashboard's front door until every required step is done.
 * After that it can be put away, and the rail stops showing it.
 */

import {
  docsPromptSpec,
  firstAnswerPromptSpec,
  identitySigningPromptSpec,
  loaderUrls,
  mcpSetupPromptSpec,
  modelKeyPromptSpec,
  searchIndexPromptSpec,
  WIDGET_FRAMEWORKS,
  type WidgetFramework,
  webhookReceiverPromptSpec,
  widgetInstallPromptSpec,
} from '@helpwell/core';
import type { Db } from '@helpwell/core/db';
import { checklistState, updateChecklistState } from '@helpwell/core/repos';
import type { Settings } from '@helpwell/core/settings';
import { html, icon, join, type RawHtml, raw } from '@helpwell/ui';
import {
  type ChecklistStep,
  checklistComplete,
  checklistSteps,
  gatherFacts,
  OPTIONAL_STEPS,
  type SetupFacts,
  type StepKey,
} from '../checklist.js';
import { cloudHomeCard } from '../cloud-offers.js';
import { button, formatDate, notice, pill, relativeTime, segment } from '../components.js';
import { managedContent } from '../content-mode.js';
import type { DashboardContext } from '../layout.js';
import { hasModelKey, secretStatus } from '../model.js';
import { htmlPage, redirect } from '../respond.js';
import type { DashboardConfig } from '../server.js';
import { setupPromptPanel } from '../setup-prompt.js';

export function isWidgetFramework(value: string | null): value is WidgetFramework {
  return WIDGET_FRAMEWORKS.some((framework) => framework.key === value);
}

export interface HomeView {
  steps: ChecklistStep[];
  facts: SetupFacts;
  /** The origin the dashboard was reached on, for absolute URLs in the prompts. */
  origin: string | null;
  framework: WidgetFramework;
  /** A step to open whatever its state, e.g. the widget step after picking a framework. */
  reopen?: StepKey;
  /** How a tips-and-updates sign-up just went, from the redirect after it. */
  updates?: string | null;
}

export function homePage(context: DashboardContext, settings: Settings, view: HomeView): RawHtml {
  const required = view.steps.filter((step) => !step.optional);
  const done = required.filter((step) => step.status === 'done').length;
  const complete = checklistComplete(view.steps);
  const base = `${context.basePath}/home`;
  // The step open on arrival: the one a framework link came back to, else the next to do.
  const openKey =
    view.reopen ??
    view.steps.find((step) => !step.optional && step.status !== 'done')?.key ??
    view.steps.find((step) => step.status !== 'done')?.key;

  return html`
${
  view.facts.dismissedAt
    ? notice(
        'info',
        html`Put away ${formatDate(view.facts.dismissedAt, context)}, so the rail no longer shows it.`,
        html`<form method="post" action="${base}"><input type="hidden" name="action" value="restore">${button('Bring it back')}</form>`,
      )
    : complete
      ? notice(
          'good',
          'Everything HelpWell needs is done. The optional steps are there whenever you want them.',
          html`<form method="post" action="${base}"><input type="hidden" name="action" value="dismiss">${button('Put the checklist away', { glyph: 'check' })}</form>`,
        )
      : null
}

${setupHero(context, view.steps, done, required.length)}

<ol class="db-setup">
  ${join(view.steps.map((step, index) => stepBlock(context, settings, view, step, index + 1, step.key === openKey)))}
</ol>
${cloudHomeCard(context, view.updates)}`;
}

/**
 * The page's lead: a ring that fills as the required steps get done, and the next one by name.
 * Drawn as an SVG so it needs no script.
 */
function setupHero(
  context: DashboardContext,
  steps: ChecklistStep[],
  done: number,
  total: number,
): RawHtml {
  const next = steps.find((step) => !step.optional && step.status !== 'done');
  const left = total - done;
  const r = 24;
  const length = 2 * Math.PI * r;
  const filled = total ? (done / total) * length : 0;
  const line = next
    ? `Next: ${next.title.charAt(0).toLowerCase()}${next.title.slice(1)}. ${left === 1 ? '1 step left' : `${left} steps left`}.`
    : 'Every required step is done. The optional ones are there whenever you want them.';
  return html`<section class="db-setup__hero">
  <svg class="db-setup__ring" viewBox="0 0 60 60" role="img" aria-label="${String(done)} of ${String(total)} required steps done">
    <circle cx="30" cy="30" r="${String(r)}" class="db-setup__track"/>
    <circle cx="30" cy="30" r="${String(r)}" class="db-setup__fill" stroke-dasharray="${filled.toFixed(2)} ${length.toFixed(2)}"/>
    <text x="30" y="30" class="db-setup__ringnum"><tspan>${String(done)}</tspan><tspan class="db-setup__ringof" dx="1">/${String(total)}</tspan></text>
  </svg>
  <div>
    <h2 class="db-setup__title">Set up ${context.productName || 'HelpWell'}</h2>
    <p class="db-setup__next">${line}</p>
    <p class="db-setup__hint">Each step checks itself once it is done. Every one also has instructions to hand to an AI assistant, with no keys or passwords in them.</p>
  </div>
</section>`;
}

/**
 * One step, folded to a line once it is done. The step to do next is open, so the page always
 * shows exactly one thing to do; any other opens with a click.
 */
function stepBlock(
  context: DashboardContext,
  settings: Settings,
  view: HomeView,
  step: ChecklistStep,
  number: number,
  open: boolean,
): RawHtml {
  const state =
    step.status === 'done'
      ? html`<span class="db-step__state">Done</span>`
      : step.status === 'partial'
        ? pill('warn', 'Nearly')
        : step.optional
          ? pill('neutral', 'Optional')
          : null;
  return html`<li class="db-step" data-step="${step.key}" data-status="${step.status}">
  <details class="db-step__fold"${open ? raw(' open') : null}>
    <summary class="db-step__head">
      <span class="db-step__number db-nums" aria-hidden="true">${step.status === 'done' ? raw(icon('check', 14)) : String(number)}</span>
      <span class="db-step__text">
        <h2 class="db-step__title">${step.title}</h2>
        <span class="db-step__detail">${step.detail}</span>
      </span>
      ${state}
      <span class="db-step__chevron" aria-hidden="true">${raw(icon('chevron', 16))}</span>
    </summary>
    <div class="db-step__inner">
      ${stepBody(context, settings, view, step)}
      ${OPTIONAL_STEPS.includes(step.key) ? markForm(context, step) : null}
    </div>
  </details>
</li>`;
}

function markForm(context: DashboardContext, step: ChecklistStep): RawHtml | null {
  if (step.status === 'done' && !step.manual) return null;
  return html`<form method="post" action="${context.basePath}/home" class="db-step__mark">
  <input type="hidden" name="action" value="${step.manual ? 'undo' : 'mark'}">
  <input type="hidden" name="step" value="${step.key}">
  ${button(step.manual ? 'Not done after all' : step.key === 'mcp' ? 'Mark done' : 'Skip, or mark done', {})}
</form>`;
}

function stepBody(
  context: DashboardContext,
  settings: Settings,
  view: HomeView,
  step: ChecklistStep,
): RawHtml {
  const options = {
    apiPath: context.apiPath,
    origin: view.origin,
    productName: settings.product.name,
    // What the site's CSP has to allow depends on what is switched on.
    // Videos always play in the widget now, so the policy always allows the players.
    inlineVideo: true,
    botCheck: settings.agent.abuse.botCheck === 'turnstile',
  };
  const docsDir = view.facts.docsDir;

  switch (step.key) {
    case 'model-key':
      return html`<div class="db-step__body">
  <p>Create a key at <a href="https://openrouter.ai/keys" rel="noopener" target="_blank">openrouter.ai/keys</a>, set it as an environment variable where the app runs, and restart. Set a credit limit on the key while you are there.</p>
  <pre class="db-code">OPENROUTER_API_KEY=sk-or-...</pre>
  ${setupPromptPanel('model-key', modelKeyPromptSpec(options))}
</div>`;

    case 'content':
      if (managedContent(context)) {
        return html`<div class="db-step__body">
  <p>Write articles in the ${link(context, '/knowledge/new', 'knowledge base')}, one collection per topic. Each is saved there, and goes live in the help center and the agent once it is indexed.</p>
</div>`;
      }
      return html`<div class="db-step__body">
  <p>Articles are Markdown files in <code>${docsDir}/</code>, one folder per collection. Write one in the ${link(context, '/knowledge/new', 'knowledge base')}, draft a set from your code with <code>npx helpwell docs generate</code>, or bring them over with <code>npx helpwell import</code>.</p>
  ${setupPromptPanel('docs', docsPromptSpec({ ...options, docsDir }))}
</div>`;

    case 'index':
      if (managedContent(context)) {
        return html`<div class="db-step__body">
  <p>There is nothing to run: saving an article indexes it for search and for the agent.</p>
</div>`;
      }
      return html`<div class="db-step__body">
  <p>Run <code>npx helpwell sync</code> from the repo root, and again whenever the docs change, ideally from your deploy.</p>
  ${setupPromptPanel('search-index', searchIndexPromptSpec({ ...options, docsDir }))}
</div>`;

    case 'widget': {
      const urls = loaderUrls(options);
      const base = `${context.basePath}/home`;
      return html`<div class="db-step__body">
  <p>One script tag on every page of your site. It waits for the page to load before it fetches anything.</p>
  <pre class="db-code">&lt;script src="${urls.path}" defer&gt;&lt;/script&gt;</pre>
  ${urls.absolute && urls.absolute !== urls.path ? html`<p class="db-field__hint">From a site on another domain: <code>${urls.absolute}</code></p>` : null}
  <p class="db-field__label" style="margin-top:14px">Your site is built with</p>
  ${segment(
    WIDGET_FRAMEWORKS.map((framework) => ({
      label: framework.label,
      href: `${base}?framework=${framework.key}#step-widget`,
      current: framework.key === view.framework,
    })),
  )}
  <div id="step-widget">${setupPromptPanel(`widget-${view.framework}`, widgetInstallPromptSpec(view.framework, options))}</div>
  ${
    view.facts.widget
      ? html`<p class="db-field__hint">First seen ${relativeTime(view.facts.widget.firstSeenAt, context)}${
          view.facts.widget.firstPage ? html` on <code>${view.facts.widget.firstPage}</code>` : null
        }.</p>`
      : null
  }
</div>`;
    }

    case 'identity':
      return html`<div class="db-step__body">
  <p>Your server signs a short-lived token for the signed-in person with <code>HELPWELL_IDENTITY_SECRET</code>, and the widget passes it on, so the agent knows who it is talking to and nobody can pretend to be someone else.</p>
  ${setupPromptPanel('identity', identitySigningPromptSpec(options))}
</div>`;

    case 'answer':
      return html`<div class="db-step__body">
  <p>Open your site, ask the widget something your docs cover, then read the answer and its citations in ${link(context, '/conversations', 'Conversations')}.</p>
  ${setupPromptPanel('first-answer', firstAnswerPromptSpec(options))}
</div>`;

    case 'webhooks':
      return html`<div class="db-step__body">
  <p>${
    managedContent(context)
      ? html`Add one on the ${link(context, '/webhooks', 'Webhooks')} page, which makes its signing secret, sends a test delivery and shows each attempt.`
      : html`Add a webhook to <code>helpwell.config.json</code> and run <code>npx helpwell sync</code>. ${link(context, '/webhooks', 'Webhooks')} sends a test delivery and shows each attempt.`
  }</p>
  ${setupPromptPanel(
    'webhooks',
    webhookReceiverPromptSpec({
      productName: settings.product.name,
      managed: managedContent(context),
    }),
  )}
</div>`;

    case 'mcp':
      return html`<div class="db-step__body">
  <p>The MCP server lets Claude Code, Claude Desktop or Cursor search your docs, read gaps, write articles and run evals.</p>
  <pre class="db-code">claude mcp add helpwell --scope project -- npx -y @helpwell/mcp</pre>
  ${setupPromptPanel('mcp', mcpSetupPromptSpec())}
</div>`;
  }
}

function link(context: DashboardContext, path: string, label: string): RawHtml {
  return html`<a class="db-link" href="${context.basePath}${path}">${label}</a>`;
}

/* ---------------------------------------------------------------- routes */

/** Whether the checklist has been put away. */
export async function setupDismissed(db: Db): Promise<boolean> {
  return (await checklistState(db)).dismissedAt !== null;
}

/** Where the dashboard's root goes: the checklist until it is put away. */
export function rootLocation(basePath: string, dismissed: boolean): string {
  return `${basePath}/${dismissed ? 'conversations' : 'home'}`;
}

async function facts(config: DashboardConfig, settings: Settings): Promise<SetupFacts> {
  return gatherFacts(config.db, settings, {
    modelKey: hasModelKey(config),
    identitySecret: secretStatus(config).identity,
    docsDir: config.docsDir,
    content: config.content,
    contentMode: config.contentMode,
  });
}

export async function homeScreen(
  config: DashboardConfig,
  context: DashboardContext,
  url: URL,
  settings: Settings,
): Promise<Response> {
  const known = await facts(config, settings);
  const requested = url.searchParams.get('framework');
  const asked = url.searchParams.get('step');
  const steps = checklistSteps(known);
  // Picking a framework, or arriving from the widget settings, comes back to the widget step.
  const reopen = requested ? 'widget' : steps.find((step) => step.key === asked)?.key;
  return htmlPage(
    context,
    'home',
    {
      title: 'Get set up',
      subtitle: 'What HelpWell still needs, checked against your install.',
    },
    homePage(context, settings, {
      steps,
      facts: known,
      origin: url.origin === 'null' ? null : url.origin,
      framework: isWidgetFramework(requested) ? requested : 'html',
      ...(reopen ? { reopen } : {}),
      updates: url.searchParams.get('updates'),
    }),
  );
}

/** Put the checklist away or bring it back, or mark an optional step. */
export async function homePost(
  config: DashboardConfig,
  context: DashboardContext,
  request: Request,
  settings: Settings,
): Promise<Response> {
  const form = await request.formData();
  const action = String(form.get('action') ?? '');
  const step = String(form.get('step') ?? '') as StepKey;
  const back = `${context.basePath}/home`;

  if (action === 'dismiss') {
    // Only a finished checklist goes away: an unfinished one is the point.
    if (!checklistComplete(checklistSteps(await facts(config, settings)))) return redirect(back);
    await updateChecklistState(config.db, { dismissed: true });
    return redirect(`${context.basePath}/conversations`);
  }
  if (action === 'restore') {
    await updateChecklistState(config.db, { dismissed: false });
    return redirect(back);
  }
  if ((action === 'mark' || action === 'undo') && OPTIONAL_STEPS.includes(step)) {
    await updateChecklistState(config.db, { done: { key: step, value: action === 'mark' } });
  }
  return redirect(back);
}
