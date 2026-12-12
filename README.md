<div align="center">

# HelpWell

**The Autonomous Help Desk.**

An open source AI agent that answers your customers, writes and updates its own
knowledge base from your code, and gets better every time you train it.

An open source alternative to Intercom, Zendesk and Help Scout, for teams going AI-first on support.

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL_3.0-blue.svg)](LICENSE)
[![npm](https://img.shields.io/npm/v/helpwell.svg)](https://www.npmjs.com/package/helpwell)

[Get started](docs/guides/getting-started.md) · [Documentation](#documentation) · [Try the demo](#try-it-in-two-minutes) · [HelpWell Cloud](#helpwell-cloud)

<img src="docs/readme/hero.webp" alt="A HelpWell help center in a browser and the HelpWell chat widget on a phone, answering a question and citing the article it used" width="100%">

</div>

## Why HelpWell

- **It answers on its own.** The agent replies in a chat widget and a help
  center from your docs and nothing else, and cites the article behind every
  answer. When the docs don't cover a question, it says so instead of guessing.
- **Its knowledge base keeps itself current.** `helpwell docs generate` drafts
  the first articles from your code. After that, every push rewrites the
  articles your change made wrong and opens a pull request. Nothing merges
  without you.
- **You train it in minutes.** Every unanswered question becomes a gap, ranked
  by how often people ask it. One click drafts the missing article.
- **It catches what breaks.** The widget turns the JavaScript errors on your
  pages into issues, one per problem, ranked by how many people hit it, and
  keeps them in step with GitHub.
- **It is hard to abuse.** Prompt injection, secret requests, floods and
  smuggled payloads are refused in code before a model sees them, and the
  sender is blocked.
- **It is yours.** Articles are Markdown files in your repo, conversations stay
  in your database, and the only outside call is the model, on your own
  OpenRouter key. No seats, no account, no telemetry.

## A look inside

<table>
<tr>
<td width="50%"><img src="docs/readme/widget.webp" alt="The HelpWell widget on a phone: the home screen with popular articles, and an AI answer citing its source"><br><b>A widget your customers will use.</b> Home screen blocks, articles, chat, updates and a roadmap, set up in guided stages.</td>
<td width="50%"><img src="docs/readme/knowledge-base.webp" alt="The HelpWell knowledge base: articles grouped by collection, with how often the agent cited each one"><br><b>A knowledge base that writes itself.</b> Markdown in your repo, drafted from your code and cited by the agent.</td>
</tr>
<tr>
<td width="50%"><img src="docs/readme/gaps.webp" alt="HelpWell Agent training: the questions the docs don't answer yet, ranked by how often they were asked, beside the agent's context and tests"><br><b>Agent training shows what to teach next.</b> Every question it could not answer, ranked by demand, beside its context and tests.</td>
<td width="50%"><img src="docs/readme/conversation.webp" alt="A HelpWell conversation with the sources and confidence behind the agent's answer"><br><b>See why it said what it said.</b> Every answer shows its confidence and the passages it used.</td>
</tr>
<tr>
<td width="50%"><img src="docs/readme/help-center.webp" alt="A HelpWell help center article, with the help center look picker in settings"><br><b>A help center that looks like yours.</b> Seven layouts and 24 themes, with dark mode.</td>
<td width="50%"><img src="docs/readme/roadmap.webp" alt="A public HelpWell roadmap with columns for in progress, planned, under review and shipped"><br><b>Roadmap and changelog built in.</b> Customers vote and suggest ideas; the changelog drafts itself from your releases.</td>
</tr>
</table>

## Try it in two minutes

```bash
git clone https://github.com/ChainAI-Org/helpwell
cd helpwell && pnpm install && pnpm build
pnpm --filter @helpwell/playground dev
```

A small demo product with HelpWell installed and realistic content. Open `/`
for the widget, `/help` for the help center and `/admin/helpwell` for the
dashboard. No API key needed.

## Add it to your app

```bash
npm install helpwell @helpwell/core @helpwell/helpcenter @helpwell/dashboard @helpwell/widget
npx helpwell init --framework next    # or remix, hono, node
```

Or give your coding agent one prompt and let it do the install. The
[getting started guide](docs/guides/getting-started.md) has both.

## Documentation

| Guide | What's in it |
|:--|:--|
| [Getting started](docs/guides/getting-started.md) | Install, mount, add the widget and index your docs, or hand it all to an AI assistant |
| [The widget and help center](docs/guides/widget-and-help-center.md) | What customers see, writing articles, export |
| [The dashboard](docs/guides/dashboard.md) | Conversations, contacts, knowledge base, gaps, reports, evals and settings |
| [The CLI](docs/guides/cli.md) | Drafting and updating articles from code, changelog drafts, screenshots, imports and CI |
| [Configuration](docs/guides/configuration.md) | Settings, environment, embedding on another site, security headers, many installs in one process |
| [Identity](docs/guides/identity.md) | Telling HelpWell who a signed-in person is |
| [Issues](docs/guides/issues.md) | Errors the widget catches, one issue per problem, sub-issues and GitHub sync |
| [Webhooks](docs/guides/webhooks.md) | Every event and how to verify it |
| [Support extensions](docs/guides/support-extensions.md) | Plugging human support in |
| [How it works](docs/guides/how-it-works.md) | The request flow and the nine packages |
| [In-app messages](docs/engage.md) and [forms](docs/forms.md) | Modals, banners, tours, surveys and forms |
| [MCP server](packages/mcp/README.md) | Let your coding agent read gaps and write articles |

## HelpWell Cloud

The open source build is the AI side of support. [HelpWell Cloud](https://helpwell.ai/?utm_source=helpwell-oss&utm_medium=readme&utm_campaign=oss-upgrade&utm_content=cloud-intro)
adds human live chat, Stripe and Slack integrations, complete email marketing
automation powered with Resend, session recordings and playback with automatic
bug discovery, and more!

### Human escalation, with Stripe beside every chat

Your team picks up where the AI stopped, in the same conversation, with the customer's Stripe plan, billing status and enriched company details right there.

<img src="docs/readme/cloud-escalation.webp" alt="HelpWell Cloud inbox: a teammate picks up a conversation the AI started, with the customer's Stripe plan and enriched company details beside it" width="100%">

### Slack

Alerts in the channels you choose, and reply to customers or leave notes without leaving Slack.

<img src="docs/readme/cloud-slack.webp" alt="HelpWell Cloud Slack settings: conversations sent to #support and #sales-leads, with teammates matched for direct messages" width="100%">

### Complete marketing automation, powered by Resend

Journeys, newsletters written with AI from your changelog, A/B subjects, surveys and best-time sending, through your own Resend account.

<img src="docs/readme/cloud-marketing.webp" alt="HelpWell Cloud journey builder and newsletter editor" width="100%">

### Session replays with automatic error capture

Watch what a customer did before they asked. Errors are captured and grouped into issues your coding agent can fix.

<img src="docs/readme/cloud-replay.webp" alt="HelpWell Cloud session replay: a visit played back with the error it hit marked on the timeline and listed beside it" width="100%">

### Reports for the whole team

Conversations, response times, AI resolution and email results across every product, plus enrichment that scores signups against your ideal customer.

<img src="docs/readme/cloud-reports.webp" alt="HelpWell Cloud reports across the whole workspace" width="100%">

Also in Cloud: hosted help centers on your own domain, docs kept current from
GitHub, team reports and a hosted MCP server for Claude, ChatGPT and Cursor.
Your AI still runs on your own OpenRouter key, so there is no per-answer charge.
[Start a Cloud trial](https://app.helpwell.ai/signup?utm_source=helpwell-oss&utm_medium=readme&utm_campaign=oss-upgrade&utm_content=cloud-section) or [see plans](https://helpwell.ai/pricing?utm_source=helpwell-oss&utm_medium=readme&utm_campaign=oss-upgrade&utm_content=cloud-section). Already self-hosting? `npx helpwell link`
connects your install to Cloud, and the dashboard's HelpWell Cloud menu previews each feature
(hide it in one click).

## Contributing and license

Bug reports and feature requests are welcome as [issues](https://github.com/ChainAI-Org/helpwell/issues).
Outside pull requests aren't accepted yet; [CONTRIBUTING.md](CONTRIBUTING.md)
explains why. Security reports go through [SECURITY.md](SECURITY.md).

Licensed under [AGPL-3.0](LICENSE). You can run it, change it and ship it inside
your own product. If you offer a modified HelpWell to others over a network,
the AGPL asks you to share those changes. HelpWell is made by Workado, LLC. The
fonts it serves, Plus Jakarta Sans and Bricolage Grotesque, are licensed under
the SIL Open Font License 1.1.
