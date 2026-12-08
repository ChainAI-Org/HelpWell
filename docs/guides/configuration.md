# Configuration

Settings, environment variables, embedding on another site, security headers and running many installs in one process.

[Back to the README](../../README.md)

## Configuration

Everything lives in `helpwell/helpwell.config.json`, so settings are reviewed
in pull requests like anything else. `helpwell sync` pushes the file to the
database when the file is the newer of the two; if someone changed a setting
in the dashboard since, it says so and leaves it alone, and
`helpwell settings pull` or `push` settles it whichever way you meant. On a
fresh CI checkout every file looks new, so a team that edits settings in the
dashboard runs `helpwell sync --no-settings` there.

```jsonc
{
  "docs": "docs",
  "appUrl": "https://app.acme.com",
  "settings": {
    "product": { "name": "Acme", "appUrl": "https://app.acme.com" },
    "agent": {
      "models": {
        "chat": "anthropic/claude-sonnet-5",
        "fallback": "google/gemini-3.5-flash",
        "embeddings": "openai/text-embedding-3-small"
      },
      "tools": {
        "searchDocs": true,
        "readChangelog": true,
        "lookUpUser": true,
        "collectEmail": true,
        "markUnresolved": true,
        "suggestArticle": true
      },
      "spend": { "dailyCapUsd": 15, "warnAtPct": 80 }
    },
    "widget": {
      "appearance": { "accent": "#7A3BEB", "radius": 24 },
      "displayRules": {
        "include": ["**"],
        "exclude": ["/checkout/**", "/login"]
      }
    },
    "data": { "retentionMonths": 12 }
  }
}
```

## Environment

```bash
OPENROUTER_API_KEY=sk-or-...        # the only key HelpWell needs; search-only answers without it
HELPWELL_DATABASE_URL=postgres://   # optional; embedded Postgres under helpwell/data if unset
HELPWELL_IDENTITY_SECRET=...        # for signed identify tokens
```

| Variable | Read by | What it is |
|---|---|---|
| `OPENROUTER_API_KEY` | the API, dashboard, CLI and MCP server | Your OpenRouter key. The only key HelpWell needs. |
| `HELPWELL_DATABASE_URL` | `createDb`, the CLI and the MCP server | A Postgres URL (install `postgres` too). Unset, an embedded Postgres under `helpwell/data`. |
| `HELPWELL_IDENTITY_SECRET` | the API | The shared secret identify tokens are signed with. |
| `HELPWELL_TURNSTILE_SECRET` | the API | The Cloudflare Turnstile secret, when the bot check is on. Config only; the site key is a setting. |
| `HELPWELL_ADMIN_TOKEN` | your mount code, as `adminToken` (and the `isAdmin` that `init` prints) | The admin token, at least 32 characters: entered on the dashboard's sign-in page, or sent as a bearer token by scripts and CI. |
| `HELPWELL_SUPPORT_URL`, `HELPWELL_SUPPORT_PRODUCT`, `HELPWELL_SUPPORT_TOKEN` | the API and help center | A remote [support extension](support-extensions.md#support-extensions). All three, or none. |
| `HELPWELL_WEBHOOK_GUARD=off` | the API and dashboard | Development only: lets webhooks reach `http://` and `localhost`, which the guard refuses. Never in production. |
| `HELPWELL_PROJECT_DIR` | the MCP server | The repo root, when the MCP client starts somewhere else. |
| `GITHUB_TOKEN` | `helpwell changelog` and `init` | Optional. Reads GitHub releases with a higher rate limit, and private repos. |
| `INTERCOM_TOKEN`, `ZENDESK_API_TOKEN`, `HELPSCOUT_DOCS_API_KEY`, `FRESHDESK_API_KEY`, `DOCUMENT360_API_TOKEN`, `CRISP_IDENTIFIER`, `CRISP_KEY` | `helpwell import` | The platform you are importing from. Read, never stored. |
| `HELPWELL_DEBUG` | the CLI | Prints the stack trace when a command fails, like `--verbose`. |

Capture sign-in fields name their own variables in the config
(`HELPWELL_CAPTURE_EMAIL` and `HELPWELL_CAPTURE_PASSWORD` in the examples);
a webhook receiver you write reads its own secret, such as
`HELPWELL_WEBHOOK_SECRET`.

HelpWell reads `HELPWELL_DATABASE_URL` and nothing else. Your app's
`DATABASE_URL` is deliberately ignored, so support data can only land in a
database you pointed it at. Setting the two to the same value is the intended
production setup: one `helpwell` schema alongside your own tables.

## A widget on another site

When the widget runs on a different site from the API (the API on
`app.acme.com`, the widget on `www.acme.com`), list that site in
`corsOrigins`, or the browser refuses every call:

```ts
createHelpWellHandler({ db, corsOrigins: ['https://www.acme.com'] });
```

On `www.acme.com`, load the loader from the API's full address. It takes the
host from there, so the tag needs nothing else:

```html
<script src="https://app.acme.com/api/helpwell/assets/loader.js" defer></script>
```

Browsers such as Safari then block the API's visitor cookie across sites, so
the widget carries the visitor in an `X-HelpWell-Visitor` header instead. The
API signs it with a key it keeps in its own database, and reads it only when
no valid cookie arrives; identify still decides who someone is.

Images come from the API as absolute URLs, so a screenshot in an article, an
answer, a Home card, a changelog entry, an engagement or a form loads on
`www.acme.com` as well.
They are built from the request's own address. Behind a proxy that changes
the host, set `publicUrl` to the address browsers use:

```ts
createHelpWellHandler({ db, publicUrl: 'https://app.acme.com/api/helpwell' });
```

Nothing else changes. The details are under
[Running many installs](#running-many-installs-in-one-process).

## Security headers

Every response from the API, the help center and the dashboard carries
`X-Content-Type-Options: nosniff` and a referrer policy
(`strict-origin-when-cross-origin`; `same-origin` on the dashboard). The help
center's pages also send a Content-Security-Policy that frames only the video
players articles embed (`contentSecurityPolicy` replaces it). The dashboard
sends `frame-ancestors 'self'`, so only pages on its own origin may frame it,
and `script-src 'self'`: it has no inline scripts or `on*=` handlers, and
loads its scripts from its own `<basePath>/_assets/`. A host that frames it
under a policy of its own needs only `'self'` for scripts, never
`'unsafe-inline'`.

Each surface takes `securityHeaders`: a string replaces one header, `null`
drops it, and `false` sends none, for a host that sets them at its proxy. A
host that shows the dashboard inside its own app on another origin lists that
origin:

```ts
createDashboard({ db, isAdmin, frameAncestors: ["'self'", 'https://app.acme.com'] });
createHelpWellHandler({ db, securityHeaders: { 'referrer-policy': 'no-referrer' } });
createHelpCenter({ db, securityHeaders: false }); // your proxy sets them
```

## Running many installs in one process

A service that hosts HelpWell for many products runs one install per product,
each with its own database, side by side in one process. A single install
needs none of this; every option below is off unless you pass it.

```ts
import { createHelpWellHandler } from '@helpwell/core';
import { migrate } from '@helpwell/core/db';
import { syncContent } from '@helpwell/core/search';
import { createDashboard } from '@helpwell/dashboard';
import { createHelpCenter } from '@helpwell/helpcenter';

const base = `/i/${install.id}`;
const content = contentFor(install); // your ContentSource over wherever you keep files
const modelFactory = (purpose) => modelFor(install, purpose); // a ModelPort, or null

await migrate(db); // safe when several processes boot at once

const api = createHelpWellHandler({
  db, basePath: `${base}/api`, content, modelFactory,
  env: {},            // never fall back to your own process environment
  cookiePath: base,   // this install's visitor cookie stays under its own prefix
  corsOrigins: install.siteOrigins, // the customer's site, when the widget calls across sites
  publicUrl: `https://hosted.example${base}/api`, // images in widget content, absolute
  identitySecret: install.identitySecret,
  turnstile: { secret: install.turnstileSecret }, // the bot check's secret, per install
  webhookFetch: egressFetch,         // optional: your own guard for every webhook send
});
const help = createHelpCenter({
  db, basePath: `${base}/help`, apiPath: `${base}/api`, content,
  publicUrl: 'https://help.acme.com', // canonical, sitemap, feed and llms.txt links
});
const dashboard = createDashboard({
  db, basePath: `${base}/admin`, apiPath: `${base}/api`, content, modelFactory, env: {},
  embedded: true,                        // no rail or shell: your navigation wraps it
  pages: ['conversations', 'knowledge', 'settings'], // only these exist
  accent: '#0F766E',
  contentMode: 'managed',                // no repo behind it: no "run helpwell sync"
  webhookFetch: egressFetch,             // the same as the API's
  isAdmin,
});

// After content changes: what `helpwell sync` does, from the source.
await syncContent(db, content, {
  media: { apiPath: `${base}/api` },
  model: modelFactory('embeddings') ?? undefined,
  embeddingModel: settings.agent.models.embeddings,
});
```

- **`ContentSource`** (`@helpwell/core/content`) is `list(prefix?)`, `read`,
  `readText`, `stat`, and optionally `write`, `remove` and
  `stream(path, { start, end }?)`, over paths like `billing/invoices.md` and
  `_screenshots/export.png`. The API and the help center serve images and
  videos from it, streaming just the requested bytes when the source has
  `stream` (give it one if you keep videos: without it each response reads
  the whole file into memory), and the editor saves into it when there is no
  `writeArticle` hook. `createFileContentSource` (which streams) and
  `createMemoryContentSource` are the two that ship. The redirect map is a
  file in it too, `_redirects.json`, which the help center reads through it.
- **`AssetStore`** (`@helpwell/core/content`) is where uploaded images go:
  the editor's, the importer's and `POST /admin/assets`'s. Pass the same one
  as `assetStore` to `createHelpWellHandler` and `createDashboard`. It has one
  method, `put({ path, bytes, contentType })`, called with an image already
  checked (PNG, JPEG, GIF or WebP, 10 MB at most) and a path HelpWell chose,
  `_media/<hash>.<ext>`, to use as a key. Answer `{ url }` with the absolute
  address it is served at, and articles carry that URL; answer `{}` and the
  file is taken to be at that path in the content source, served at
  `<api>/media/_media/…` and `<help>/_media/_media/…`. Without one, uploads are
  written through a writable content source, which needs nothing more.
- **`pages`** can include `reports` and `webhooks`. Both work embedded: the
  Reports CSV comes from the dashboard, and the Webhooks page lists, tests and
  (with `contentMode: 'managed'`) adds webhooks, through `webhookFetch`.
- **`modelFactory(purpose)`** is asked for `chat`, `fallback`, `embeddings`,
  `docs` (drafting) and `grader` (evals). Returning null for a purpose behaves
  like a missing key: search-only answers, no retry, text search, no drafting.
  Model names still come from Settings.
- **`contentMode: 'managed'`** tells the dashboard there is no repo, config
  file or command line behind it: pages say an article is saved and goes live
  once indexed, instead of sending anyone to `helpwell sync`, a config file or
  the CLI. It also turns on what a repo does with files and commands instead:
  the Redirects screen, Import from another help center, and adding webhooks
  on the Webhooks page. The default, `'repo'`, is the self-hosted wording.
- **Settings are one view per database.** The API, the dashboard and the help
  center each keep a settings store, and every store on the same `db` handle
  shares one copy. Each read first checks the row's version (Postgres's
  `xmin`: one primary-key lookup), so a save through any of them, from
  another process on the same database, or by `helpwell sync` is what the
  very next request reads. Give each install its own `db`, and no copy is
  shared between two.
- **Secrets are per install.** The identity secret, the Turnstile secret
  (`turnstile.secret`), the OpenRouter key and the support token are read from
  the config you pass, then from that install's `env`, and never from your
  process environment once `env` is given. `HELPWELL_WEBHOOK_GUARD` is read
  from `env` too, so one install cannot switch the webhook guard off for
  another.
- **`webhookFetch`** carries every webhook the install sends: from the API's
  routes, the agent and the indexer, retries and test deliveries, and (passed
  to `createDashboard` too) what the dashboard sends. Without it, the built-in
  guard refuses anything but a public https address when it connects.
- **A widget on another site.** When the API is on your domain and the page
  on the customer's, browsers such as Safari block the visitor cookie. The
  widget notices the API is on another origin and carries the visitor in an
  `X-HelpWell-Visitor` header instead: the API answers each call with a
  signed token (signed with a key the install keeps in its own database),
  the widget keeps it in `localStorage` per API address and sends it back.
  The API accepts it only when no cookie arrives, checks it exactly as it
  checks the cookie, and issues it for whoever the visitor is after the call,
  so identify still decides who someone is. It hands a token only to a
  caller on another origin, never to a script on its own. List the site in
  `corsOrigins` so the browser may send and read the header; a same-site
  install keeps using the cookie alone.
- **`logger`** (`{ warn(message, detail?) }`) takes the support extension's
  warnings for one install: a half-set `HELPWELL_SUPPORT_*` environment, a
  failing or refused call, a retry given up on. It defaults to the console;
  pass each install its own so a warning says where it came from.
- **Nothing is shared between installs.** Settings, rate limits,
  conversations and content live in each install's database; caches belong to
  the handler that made them; a status page read through your own
  `fetchStatusPage` is never shown to another install.

---
