# The CLI and keeping docs current

The helpwell command: setup prompts, drafting and updating articles from your code, changelog drafts, screenshots, imports and CI.

[Back to the README](../../README.md)

## The CLI

```
helpwell init           Install HelpWell into this repo
helpwell doctor         Check the install and say what is wrong
helpwell migrate        Create or update the database schema
helpwell sync           Index the docs in your repo
helpwell dev            Talk to your agent in the terminal
helpwell ask            Ask one question and print the answer
helpwell docs generate  Draft help articles from your repo
helpwell docs update    Rewrite articles the latest changes made wrong
helpwell changelog      Draft a changelog entry from what you shipped
helpwell capture        Retake the screenshots your docs use
helpwell eval           Replay real questions and score the answers
helpwell export         Write everything HelpWell holds to a JSON file
helpwell prune          Apply your retention rule and tidy up
helpwell settings pull  Copy the dashboard's settings into helpwell.config.json
helpwell settings push  Copy helpwell.config.json into the dashboard
helpwell import         Bring docs or contacts over from another tool
helpwell webhooks       See deliveries; `retry` and `test` them
helpwell prompt         Print any setup step as a prompt for an AI assistant
helpwell link           Connect a remote support extension; `unlink` forgets it
```

The MCP server is its own binary, `npx -y @helpwell/mcp` (`helpwell-mcp`):
`npx helpwell prompt mcp` sets it up in Claude Code, Claude Desktop or Cursor.
On [HelpWell Cloud](../../README.md#helpwell-cloud) there is nothing to install: the hosted
MCP server adds the inbox, contacts, journeys and email, as
[its README explains](../../packages/mcp/README.md#using-helpwell-cloud).

Add `--json` to any command that prints a result and it prints one JSON
document on stdout instead — `{ "ok": true, "command": "sync", "result": … }`,
or `{ "ok": false, "error": { "code", "message" } }` with a non-zero exit —
while the progress a person would see goes to stderr. That is the form a
coding agent or a script should read.

Add `--verbose` to any command to see its working: every file `docs generate`
read (and what did not fit its budget), which articles `docs update` checked
or skipped and the words behind each decision, every model call with its
tokens, cost and time, every git command, the database it opened, and the
stack trace if something fails. It goes to stderr, so piped output stays
clean.

## Setup prompts

Every setup step that happens outside HelpWell has a prompt you can hand to
ChatGPT, Claude or a coding agent: the goal, what it needs to know, numbered
steps, the exact values, the rules (never ask for a secret), and how to check
the work. The dashboard shows each one beside its step, and `helpwell prompt`
prints them, filled in with your project: the product name, `apiPath`, the
docs folder and `appUrl` from `helpwell.config.json`, the framework
`package.json` points at, and the repo's GitHub remote.

```bash
npx helpwell prompt                        # list the topics
npx helpwell prompt install                # the whole install, for your framework
npx helpwell prompt widget --framework vue
npx helpwell prompt forms-embed --form newsletter --platform wordpress
npx helpwell prompt webhooks --copy        # to the clipboard
npx helpwell prompt identity --json        # the spec, for a script
```

The topics are `install`, `model-key`, `widget`, `identity`, `docs`,
`search-index`, `first-answer`, `evals`, `webhooks`, `mcp`, `import`,
`turnstile`, `csp`, `capture`, `capture-login`, `write-article`,
`forms-embed`, `engage-code`, `changelog-token` and `link`. The prompt goes to
stdout and the heading to stderr, so `npx helpwell prompt install > prompt.md`
saves just the prompt.

## Keeping the docs honest

Three of those are the reason HelpWell exists.

```bash
# Draft articles from what is actually in your repo. Everything lands as a
# draft; a person publishes.
helpwell docs generate --count 5

# After a release, rewrite the articles the change made wrong.
helpwell docs update --since v3.1.0

# Draft the changelog entry for what shipped: the latest GitHub release
# by default, or the commits since the last tag (see below).
helpwell changelog --release v3.2.0

# Retake every screenshot the docs reference, against your running app.
helpwell capture
```

None of them commit anything. They write files and stop, so the change arrives
as a pull request you read like any other.

`docs generate` reads your repo the way a new engineer would: the README, the
package manifest, route and handler files, anything that looks like a plan or
limits table, an OpenAPI file, the English copy in your locale files, the
changelog and the CLI's own `--help` — about 60k characters, with a cap per
source so no one file crowds out the rest, and nothing that looks like a
secret. It says what it read (`read 41 files, 58k chars`), writes drafts, and
adds a `_meta.json` for any new collection. `docs update` diffs the range,
keeps only the articles whose words overlap with what changed, and rewrites
those in place with their frontmatter and status untouched. Both are shown
the shots listed in your capture config and may reference those; an image
the model was not given is taken out before anything is written.

The rules both commands follow are in `@helpwell/core/docs`, for a server
that reads a repository through an API instead of a checkout: which files
to read and in what order (`assembleRepoContext` over a list of paths and a
reader), which changed files are worth reading (`isWatched`, with optional
globs), which articles a diff touches (`splitDiff`, `scoreArticles`,
`diffFor`), the prompts (`generatePrompt`, `articleCheckPrompt`) and reading
the answers (`parseDrafts`, `parseVerdict`). The same input drafts the same
articles either way.

## Keep the docs current on every push

Automatic updates are off until you turn them on. Once they are, every push
to `main` that changes code rewrites the articles it made wrong and opens a
pull request with them. Nothing merges without a person. It runs on your own
OpenRouter key, in your own GitHub Actions.

1. Run `npx helpwell init --ci` and commit the two workflow files it writes,
   `.github/workflows/helpwell-docs.yml` and `helpwell-evals.yml`.
2. Add your key: on GitHub, open your repository, then **Settings → Secrets and
   variables → Actions → New repository secret**. Name it `OPENROUTER_API_KEY`,
   paste your key from https://openrouter.ai/keys, and click **Add secret**.
3. Let the workflow open pull requests: **Settings → Actions → General →
   Workflow permissions**, tick **Allow GitHub Actions to create and approve
   pull requests**, and click **Save**. In an organization, an owner may have
   to allow it first under the organization's own **Settings → Actions →
   General**.
4. Check it: open the **Actions** tab, choose **HelpWell docs**, and click
   **Run workflow**. A green run that says "Every article still reads
   correctly" or opens a `helpwell/docs-…` pull request means it works.

Build the first set of articles yourself with `helpwell docs generate`; the
workflow keeps them current after that. It does not retake screenshots,
because it has no running app to photograph: run `helpwell capture` against
your app after a release that changes the screens (`helpwell doctor` checks
the setup). If you would rather not use Actions, run
`helpwell docs update --since <last release>` by hand after each release.

## Where changelog drafts come from

`helpwell changelog` reads what shipped from the place Settings, Changelog,
Source says (`changelog.source`):

| Source | What it drafts from |
| --- | --- |
| Not set (Detect it) | Worked out on each run: `github_releases` when `changelog.repo` is set or the `origin` remote is on github.com, otherwise `tags`. While that GitHub repository has no published release yet, it drafts from `tags` instead and says so in one line. `helpwell init` asks GitHub once and writes `github_releases` only when there is a release, and `tags` otherwise (no release, no network, a rate limit), so the config shows the choice and you can change it. |
| `github_releases` | The notes on the latest GitHub release of `changelog.repo` (`owner/name`; empty means the repo's `origin` remote), or the one `--release` names. Set explicitly, a repository with no release is an error rather than a quiet switch to tags. |
| `tags` | The commits from the previous tag (or the first commit) to `HEAD`. |
| `commits` | The commits since the last published entry, to `HEAD`: from the commit that entry's range ran to (every entry drafted from git records it), or, for an entry written by hand or drafted from a release, from its publish date. Before anything is published, from the previous tag. |
| `manual` | Nothing. The command says entries are written by hand, and needs no key to say it. |

`--since` and `--to` set the range for `tags` and `commits` by hand.
`--source` overrides the setting for one run. GitHub releases are read with
`GITHUB_TOKEN` from the environment when it is set. Without one, GitHub allows
60 requests an hour from an IP address, which a shared CI runner can use up,
and cannot see a private repository; the command says so when it runs
without one. The token needs read access to the repository's contents and
nothing else, and in GitHub Actions the workflow's own `secrets.GITHUB_TOKEN`
does the job. `helpwell changelog --prompt` prints the setup below, filled in
with your repository.

<details>
<summary>Set this up with an AI assistant: a GitHub token for changelog drafts</summary>

The same prompt is on the dashboard, under Settings, Changelog, while the
source is GitHub releases or Detect it, and `npx helpwell prompt
changelog-token` prints it with your repository. It holds no token.

<!-- generated:prompt:changelog-token (do not edit: `pnpm readme` rewrites it from the code) -->
````md
You are helping me set up a GitHub token so HelpWell can read my product's releases. Work through the steps in order. Do what you can yourself if you have access to the tools involved; otherwise tell me exactly what to click or type. Pause and tell me whenever a step needs something only I can do, like signing in or pasting a secret.

## Goal

`helpwell changelog` reads the notes on <owner>/<repo>'s GitHub releases with GITHUB_TOKEN set, wherever it runs: in GitHub Actions, and on my machine if I run it there.

## What you need to know

- HelpWell's `helpwell changelog` drafts a customer-facing changelog entry from the notes on a GitHub release when `changelog.source` is `github_releases` in helpwell/helpwell.config.json, or is not set and the repo's origin remote is on GitHub. It calls GET https://api.github.com/repos/<owner>/<repo>/releases/latest (or /releases/tags/<tag> with --release) and never writes to GitHub.
- Without a token GitHub allows 60 requests an hour from one IP address, which shared CI runners use up, and a private repository cannot be read at all. With GITHUB_TOKEN set, HelpWell sends it and the limit is 5,000 an hour.
- Read access to the repository contents is all it needs.
- In GitHub Actions, the workflow's built-in token already works for the same repository: the job needs `permissions: contents: read` and the step needs GITHUB_TOKEN set from `secrets.GITHUB_TOKEN`. No personal token is needed there.
- I have not said which repository: ask me for its owner/name.

## Steps

1. Ask me where `helpwell changelog` runs: in GitHub Actions, on my machine, or both. Only set up those.
2. GitHub Actions, same repository: in the workflow job that runs `helpwell changelog`, add `permissions: contents: read` and set GITHUB_TOKEN on the step from `secrets.GITHUB_TOKEN`, as in the block below. Keep everything already in the workflow.
3. My machine, or CI outside GitHub: walk me through creating a fine-grained personal access token at https://github.com/settings/personal-access-tokens/new with the settings in the table: only <owner>/<repo>, Contents read-only, nothing else, and the shortest expiry my team allows.
4. Tell me where to paste the token myself: as GITHUB_TOKEN in the repo's .env file (check .env is in .gitignore first), or in my CI provider's secret settings.
5. If `changelog.repo` in helpwell/helpwell.config.json is empty, set it to <owner>/<repo>. Leave `changelog.source` as `github_releases`, or unset; if it says tags or commits, ask me before changing it.

## Exact values

### The fine-grained token

| setting | value |
| --- | --- |
| Token type | Fine-grained personal access token |
| Resource owner | <owner> |
| Repository access | Only select repositories: <owner>/<repo> |
| Repository permissions: Contents | Read-only |
| Repository permissions: Metadata | Read-only (GitHub adds it) |
| Every other permission | No access |
| Environment variable | GITHUB_TOKEN |

The same values as JSON:

```json
[
  {
    "setting": "Token type",
    "value": "Fine-grained personal access token"
  },
  {
    "setting": "Resource owner",
    "value": "<owner>"
  },
  {
    "setting": "Repository access",
    "value": "Only select repositories: <owner>/<repo>"
  },
  {
    "setting": "Repository permissions: Contents",
    "value": "Read-only"
  },
  {
    "setting": "Repository permissions: Metadata",
    "value": "Read-only (GitHub adds it)"
  },
  {
    "setting": "Every other permission",
    "value": "No access"
  },
  {
    "setting": "Environment variable",
    "value": "GITHUB_TOKEN"
  }
]
```

## Use exactly as written

GitHub Actions: the job that drafts the entry

```yaml
jobs:
  changelog:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v4
      - run: npx helpwell changelog
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          OPENROUTER_API_KEY: ${{ secrets.OPENROUTER_API_KEY }}
```

## Rules

- Never ask me to paste a password, API key, token or other secret into this chat. Never print, log, screenshot, commit or save secrets in files. With my authorization and secure tool access, transfer a key directly from its provider into the intended masked setting or secret manager; otherwise tell me exactly where to paste it myself.
- Only add or change what these instructions list. Do not delete or edit anything else. If something already there conflicts with these instructions, stop and ask me.
- Use the values exactly as given. Do not shorten, reformat or "correct" them.
- If a step fails, tell me the exact error message instead of guessing a workaround.
- Give the token read-only access to contents of this one repository. Never grant write, admin, workflow or organisation permissions.
- Never put the token in helpwell.config.json, a workflow file or any committed file. It lives in .env (git-ignored) or the CI secret store as GITHUB_TOKEN.

## Check your work

1. Run: curl -sS -o /dev/null -w "%{http_code}\n" -H "Authorization: Bearer $GITHUB_TOKEN" https://api.github.com/repos/<owner>/<repo>/releases/latest (200 means it can read the latest release; 404 means there is no published release yet, or the token cannot see the repository).
2. Run: npx helpwell changelog --dry-run. It prints a draft made from the latest release and saves nothing.

## When you are done

Tell me where GITHUB_TOKEN is set, which repository it can read, when it expires, and what the dry run printed.
````
<!-- /generated:prompt:changelog-token -->

</details>

### Drafting from releases in your own code

The release reader and the drafting are in `@helpwell/core/changelog`, so a
server can draft entries on its own schedule, or when GitHub says a release
was published, without the CLI. Entries go through the normal changelog repo
as drafts, and a release that already has an entry is skipped:

```ts
import { draftChangelogFromReleases } from '@helpwell/core/changelog';

const { results } = await draftChangelogFromReleases(db, {
  model,                      // a ModelPort: the install's own
  repo: 'acme/app',           // defaults to changelog.repo
  token: process.env.GITHUB_TOKEN,
  limit: 3,                   // the newest three releases; or `tag: 'v1.5.0'` for one
});
// results[i].status: created | exists | no_notes | internal | unusable
```

`fetchRelease`, `listReleases` and `hasPublishedRelease` read GitHub on their
own, and every function takes its own `fetch`, so nothing is read from the
environment.

## Screenshots

`helpwell capture` drives Chromium (Playwright, an optional peer dependency)
through the shots listed under `screenshots.shots` in
`helpwell/helpwell.config.json`, in light and, with `"dark": true`, dark.

```jsonc
"screenshots": {
  "dir": "docs/_screenshots",
  "blur": [".account-email"],
  "login": {
    "url": "/login",
    "fill": [
      { "selector": "input[name=email]", "env": "HELPWELL_CAPTURE_EMAIL" },
      { "selector": "input[name=password]", "env": "HELPWELL_CAPTURE_PASSWORD" }
    ],
    "submit": "button[type=submit]",
    "success": "[data-testid=account-menu]"
  },
  "shots": [
    {
      "name": "billing",
      "path": "/settings/billing",
      "clip": "main",
      "dark": true,
      "annotate": [
        { "type": "spotlight", "target": "#plan-card" },
        { "type": "step", "target": "#upgrade" },
        { "type": "arrow", "target": "#upgrade", "direction": "left", "text": "Upgrade here" },
        { "type": "blur", "target": ".card-number" }
      ]
    }
  ]
}
```

`annotate` draws on the page just before the shot: `rect`, `ellipse`,
`arrow`, `step` (a numbered marker), `label`, `spotlight` (dims everything
else) and `blur`. Each is anchored to a CSS selector, not pixels, so it
follows the element when the layout moves, and takes optional `text`,
`color`, `step`, `direction`, `offset` and `padding`. A target that matches
nothing is skipped with a warning, never drawn somewhere else.

`login` signs in once and reuses the session for every shot. The config only
ever names environment variables; a `value` written into it is refused.
`storageState` (a Playwright storage-state file you keep out of git) and
`cookies` (`{ "name": "session", "env": "APP_SESSION" }`) are the
alternatives.

Capture runs wherever the app runs: your machine, CI or a container. The
server that answers HelpWell requests never needs a browser, and Docker is not
required. `npm i -D playwright && npx playwright install chromium` sets it up;
on Linux, in CI or in a Docker image, use `npx playwright install --with-deps
chromium` for the system libraries too. `helpwell doctor` checks it once shots
are configured, and capture says exactly what is missing.

A retake never replaces a good picture with a wrong one: a page that answers
an error, or sends the browser to another host or a sign-in page, keeps the
last picture, and capture names the articles that still show it so you can
fix the sign-in or replace the image by hand. The article editor titles an
annotated copy of a screenshot `"Annotated copy of _screenshots/<name>.png"`;
when capture changes that screenshot, it names the articles to annotate again.

### Set this up with an AI assistant

Paste this into ChatGPT, Claude or your coding agent to set up capture. It
names the environment variables you fill in yourself and holds no secret; the
`docs/README.md` that `helpwell init` writes has the same prompt, and one for
signing in, and `npx helpwell prompt capture` and `npx helpwell prompt
capture-login` print them with your project's paths.

<!-- generated:prompt:capture (do not edit: `pnpm readme` rewrites it from the code) -->
````md
You are helping me set up screenshot capture for our HelpWell help articles. Work through the steps in order. Do what you can yourself if you have access to the tools involved; otherwise tell me exactly what to click or type. Pause and tell me whenever a step needs something only I can do, like signing in or pasting a secret.

## Goal

`npx helpwell capture` takes the screenshots the help articles reference, from the running app, and writes them to docs/_screenshots/, where the help center and the widget load them from.

## What you need to know

- HelpWell is installed. Its config is helpwell/helpwell.config.json and the articles are Markdown files in docs/.
- Capture runs wherever the app runs: this machine, CI or a container. The server that answers HelpWell requests never needs a browser, and Docker is not required.
- The app runs at http://localhost:3000: that is the config's appUrl. Change it there if the app runs somewhere else.
- Each screenshot is one entry under screenshots.shots: a name (the file name without .png) and a path on the app. waitFor and click take CSS selectors, clip crops to one element, and dark: true also writes <name>-dark.png.
- annotate draws on the screenshot before it is taken: rect, ellipse, arrow, step (a numbered marker), label, spotlight and blur, each anchored to a CSS selector in target. A target that matches nothing is skipped with a warning, never drawn somewhere else.

## Steps

1. Install Playwright as a dev dependency and download Chromium: `npm i -D playwright`, then `npx playwright install chromium`. On Linux, in CI or in a Docker image, use `npx playwright install --with-deps chromium` so the system libraries are installed too. Run `npx helpwell doctor`: its Screenshots line should pass.
2. If the screenshots should be retaken in CI (for example on each release), add a job that installs Chromium as above, starts the app, waits for it to answer, then runs `npx helpwell capture` and commits the changed images. Ask me first.
3. Read the articles and pick the two or three screens they describe most. For each, find a stable CSS selector for the part worth showing: ids, data-testid attributes and aria labels, not generated class names.
4. Add those shots under screenshots.shots in helpwell/helpwell.config.json, following the example below. Keep every shot that is already listed.
5. Where an article describes one of those screens, reference the image by a path relative to the article, e.g. `![The billing page](../_screenshots/billing.png)` from docs/<collection>/<article>.md.
6. If a screen needs a signed-in user, stop and tell me: signing in is set up separately, with environment variables I fill in myself.
7. Start the app, then run `npx helpwell capture`.

## Use exactly as written

An example screenshots block for helpwell/helpwell.config.json:

```json
{
  "screenshots": {
    "dir": "docs/_screenshots",
    "shots": [
      {
        "name": "billing",
        "path": "/settings/billing",
        "waitFor": "[data-testid=\"plan-card\"]",
        "clip": "main",
        "dark": true,
        "annotate": [
          {
            "type": "rect",
            "target": "[data-testid=\"plan-card\"]"
          },
          {
            "type": "step",
            "target": "#upgrade",
            "step": 1
          },
          {
            "type": "arrow",
            "target": "#upgrade",
            "direction": "left",
            "text": "Upgrade here"
          },
          {
            "type": "blur",
            "target": ".account-email"
          }
        ]
      }
    ]
  }
}
```

## Rules

- Never ask me to paste a password, API key, token or other secret into this chat. Never print, log, screenshot, commit or save secrets in files. With my authorization and secure tool access, transfer a key directly from its provider into the intended masked setting or secret manager; otherwise tell me exactly where to paste it myself.
- Only add or change what these instructions list. Do not delete or edit anything else. If something already there conflicts with these instructions, stop and ask me.
- Use the values exactly as given. Do not shorten, reformat or "correct" them.
- If a step fails, tell me the exact error message instead of guessing a workaround.
- Never put a password, session cookie or token in helpwell.config.json or in any article.
- Only reference screenshots that are listed under screenshots.shots. Never invent an image path.

## Check your work

1. Run `npx helpwell capture`. It should print "Wrote N screenshots" and no "could not be taken" lines.
2. Open the new images in docs/_screenshots/ and check each shows the intended screen, not a sign-in page or an error.
3. If it printed an annotation warning, a target matched nothing: fix that selector and run it again.
4. Run `npx helpwell sync`, open an article that uses a screenshot in the help center, and check the image loads.

## When you are done

Tell me what you changed, what you could not do, and anything I still need to do myself.
````
<!-- /generated:prompt:capture -->

And for pages behind your sign-in:

<!-- generated:prompt:capture-login (do not edit: `pnpm readme` rewrites it from the code) -->
````md
You are helping me set up signed-in screenshot capture for our HelpWell help articles. Work through the steps in order. Do what you can yourself if you have access to the tools involved; otherwise tell me exactly what to click or type. Pause and tell me whenever a step needs something only I can do, like signing in or pasting a secret.

## Goal

`npx helpwell capture` signs in to the app as a test account before it takes screenshots. The credentials come from environment variables and are never written into the repo.

## What you need to know

- The app runs at http://localhost:3000.
- The sign-in steps live under screenshots.login in helpwell/helpwell.config.json: url (the sign-in page), fill (each field's CSS selector and the name of the environment variable holding its value), submit (the button to press), and success (a selector that only exists once signed in) or successUrl (part of the URL the app lands on).
- HelpWell signs in once per run and reuses that session for every shot, light and dark.
- Instead of signing in, screenshots.storageState can name a Playwright storage-state file, and screenshots.cookies can set cookies whose values come from environment variables.

## Steps

1. Use a dedicated test account with demo data, never a real customer's account.
2. Open the sign-in page and find CSS selectors for the email field, the password field and the submit button, plus one element that only appears after signing in.
3. Add the login block below under screenshots in helpwell/helpwell.config.json, with the selectors you found.
4. Add `HELPWELL_CAPTURE_EMAIL=` and `HELPWELL_CAPTURE_PASSWORD=`, with no values, to .env.example. Then tell me to put the real values in my own .env file, or in the CI secrets if capture runs in CI.
5. Check that .env is in .gitignore.

## Use exactly as written

The login block, under screenshots in helpwell/helpwell.config.json:

```json
{
  "login": {
    "url": "/login",
    "fill": [
      {
        "selector": "input[name=\"email\"]",
        "env": "HELPWELL_CAPTURE_EMAIL"
      },
      {
        "selector": "input[name=\"password\"]",
        "env": "HELPWELL_CAPTURE_PASSWORD"
      }
    ],
    "submit": "button[type=\"submit\"]",
    "success": "[data-testid=\"account-menu\"]"
  }
}
```

## Rules

- Never ask me to paste a password, API key, token or other secret into this chat. Never print, log, screenshot, commit or save secrets in files. With my authorization and secure tool access, transfer a key directly from its provider into the intended masked setting or secret manager; otherwise tell me exactly where to paste it myself.
- Only add or change what these instructions list. Do not delete or edit anything else. If something already there conflicts with these instructions, stop and ask me.
- Use the values exactly as given. Do not shorten, reformat or "correct" them.
- If a step fails, tell me the exact error message instead of guessing a workaround.
- Never write an email address, password, cookie value or token into helpwell.config.json, .env.example, an article, or this chat. Only the names of the environment variables go in the config.
- Never commit a storage-state file: it holds a live session.

## Check your work

1. Once I have filled in my .env, run `npx helpwell capture`. It should print "Signed in" and no sign-in error.
2. Open one of the new screenshots and check it shows the signed-in app, not the sign-in page.
3. Run `git status` and check no file containing credentials is about to be committed.

## When you are done

Tell me what you changed, what you could not do, and anything I still need to do myself.
````
<!-- /generated:prompt:capture-login -->

## Moving from another help desk

`helpwell import` brings articles over as Markdown files in your docs folder,
with a `_meta.json` for each new collection, images downloaded next to them,
and `helpwell/redirects.json` mapping every old URL to its new page. Nothing
is indexed until you run `helpwell sync`, so the import arrives as a change
you review. Run it twice and the second run skips what is already there.

```bash
helpwell import ./export                      # a folder: Markdown, HTML, GitBook or Notion
helpwell import zendesk --subdomain acme      # public help centers need no key
helpwell import intercom                      # INTERCOM_TOKEN in your environment
helpwell import helpscout                     # HELPSCOUT_DOCS_API_KEY
helpwell import freshdesk --subdomain acme    # FRESHDESK_API_KEY
helpwell import document360                   # DOCUMENT360_API_TOKEN
helpwell import crisp --website-id <id>       # CRISP_IDENTIFIER and CRISP_KEY
helpwell import crawl https://help.acme.com   # any public site, as drafts
helpwell import contacts contacts.csv --dry-run
```

Keys are read from your environment and never stored. A crawl writes drafts,
because a page scraped from someone else's theme wants a person, or a coding
agent, to tidy it before it is published.

**Old links keep working.** The help center serves `helpwell/redirects.json`:
a request that would be a 404 there, whose path matches an old URL in the
file, gets a 301 to the article it became, under whatever path the help center
is mounted at now and with its query string kept. Point the old help center's
domain at yours and `https://help.acme.com/hc/en-us/articles/11-Refunds` lands
on `/help/billing/refunds`. The file is read again whenever it changes, so a
new import is live without a restart; an existing page always wins over a
redirect.

```jsonc
// helpwell/redirects.json, as `helpwell import` writes it
{ "redirects": [
  { "from": "https://acme.zendesk.com/hc/en-us/articles/11-Refunds", "to": "/help/billing/refunds" }
] }
```

Only the path of `from` is matched. `to` must be a path in the help center:
an absolute URL, a `//host`, a backslash, a query, or anything that resolves
outside the help center is ignored, so the file cannot send anyone to another
site. `createHelpCenter({ redirects })` takes another file, the rules
themselves, or `false` for none; with a `content` source, nothing is read from
disk unless you name a file: the map is `_redirects.json` in the content
source instead, which the dashboard's Redirects screen edits. On a serverless
host, include the file in the deployed files, like the docs folder.

**Importing with no terminal.** An install whose content is managed for it
(`contentMode: 'managed'` and a writable content source) imports from the
dashboard: Knowledge base, Import. It runs the same importers as the CLI,
writes the articles and their `_meta.json` files through the content source,
the images through the asset store, and the old URLs into `_redirects.json`,
then indexes the knowledge base, showing its progress and a summary at the
end. It takes:

- an uploaded export, up to 100 MB: a ZIP of a folder of Markdown files (a
  docs repo, Mintlify, Docusaurus), a folder of HTML pages (most help desks'
  export), a GitBook repository with its `SUMMARY.md`, or a Notion export
  (Markdown or HTML, the ZIP inside a ZIP included), worked out from what is
  in it; or a single Markdown or HTML file;
- a public address: a Zendesk help center at its `zendesk.com` address, read
  through Zendesk's public API with its sections and draft states, or any
  other public help site, crawled page by page into drafts.

Intercom, Help Scout, Freshdesk, Document360 and Crisp need a key, so they
stay with the CLI, where the key lives in your environment. An archive is
read in memory with limits on its entries (20,000), each file (50 MB) and the
total (500 MB), and entries that climb out of it are dropped. Everything the
import reads from the web goes through a guarded fetch: https only, no
private or loopback address (checked as it connects), redirects checked the
same way, and a size limit. A host with its own egress rules passes
`importFetch` to `createDashboard`.

The import runs inside the form's request, with its progress streamed to the
page. A host that runs long work on workers passes `importJobs` instead:
`start` gets the checked form (the upload's bytes or the address, and the
draft and replace choices) and answers a job id, and `watch` yields that
job's progress and then its summary, which the page shows as before. The
worker can run the same import with `runImportJob` from
`@helpwell/dashboard`:

```ts
createDashboard({
  db, content,
  importJobs: {
    start: async (request) => ({ id: await queue.add('import', request) }),
    watch: (id) => queue.events(id), // { type: 'progress', text } … then { type: 'done', summary }
  },
});
// In the worker:
const summary = await runImportJob(config, request, { apiPath, onProgress });
```

Contacts come from a CSV or JSON file with `id` (your app's user id), `email`,
`name`, `signed_up` and `tags` columns; any other column becomes an attribute.
Imported people are labelled Import with consent not given, whatever the old
tool said, and a later sign-in finds them by the same user id. `--dry-run`
runs the whole import and rolls it back, so its counts are the real ones.

<details>
<summary>Set this up with an AI assistant: preparing a contacts export</summary>

`helpwell import --prompt` and `npx helpwell prompt import` print this too. It
holds no secrets.

<!-- generated:prompt:import (do not edit: `pnpm readme` rewrites it from the code) -->
````md
You are helping me set up moving my contacts from my current support tool into HelpWell. Work through the steps in order. Do what you can yourself if you have access to the tools involved; otherwise tell me exactly what to click or type. Pause and tell me whenever a step needs something only I can do, like signing in or pasting a secret.

## Goal

A contacts.csv (or contacts.json) file in the shape HelpWell expects, imported with `npx helpwell import contacts`, with the counts checked.

## What you need to know

- The contacts come from my current support tool. Most tools export people as CSV from their contacts, users or customers screen.
- Every imported contact is labelled with the source "import" and consent "unknown". An import never records consent, whatever the old tool said.
- People are matched on id (my app's own user id, the same one my app signs into HelpWell identify tokens), then on email. Running the same import twice updates rather than duplicates.
- Any column that is not one of the named ones becomes an attribute with that name, and its type is inferred (number, date, true/false, list, link or text).

## Steps

1. Tell me where my current support tool exports contacts, then wait for me to download the export. Do not ask me to share API keys or passwords for my current support tool.
2. Map the export's columns onto the columns below. Rename columns; do not invent values. Leave a cell empty when the export has nothing for it.
3. Drop columns that hold passwords, payment card details, government ids or anything else sensitive.
4. Write the result to contacts.csv in the repo root (UTF-8, comma separated, one header row). Tags go in one cell, separated by semicolons.
5. Run `npx helpwell import contacts contacts.csv --dry-run` and show me the counts and any skipped rows.
6. When I confirm, run `npx helpwell import contacts contacts.csv`.
7. Delete contacts.csv afterwards, or make sure it is in .gitignore: it holds personal data.

## Exact values

### Columns HelpWell reads

| column | required | meaning | example |
| --- | --- | --- | --- |
| id | id or email | Your app's user id | usr_8412 |
| email | id or email | Email address | ada@example.com |
| name | no | Full name | Ada Lovelace |
| signed_up | no | When they signed up, ISO 8601 | 2025-03-04 |
| tags | no | Semicolon-separated tags | beta;agency |
| (anything else) | no | Becomes an attribute | plan = pro |

The same values as JSON:

```json
[
  {
    "column": "id",
    "required": "id or email",
    "meaning": "Your app's user id",
    "example": "usr_8412"
  },
  {
    "column": "email",
    "required": "id or email",
    "meaning": "Email address",
    "example": "ada@example.com"
  },
  {
    "column": "name",
    "required": "no",
    "meaning": "Full name",
    "example": "Ada Lovelace"
  },
  {
    "column": "signed_up",
    "required": "no",
    "meaning": "When they signed up, ISO 8601",
    "example": "2025-03-04"
  },
  {
    "column": "tags",
    "required": "no",
    "meaning": "Semicolon-separated tags",
    "example": "beta;agency"
  },
  {
    "column": "(anything else)",
    "required": "no",
    "meaning": "Becomes an attribute",
    "example": "plan = pro"
  }
]
```

## Use exactly as written

The same people as contacts.json, if JSON is easier:

```json
[
  {
    "id": "usr_8412",
    "email": "ada@example.com",
    "name": "Ada Lovelace",
    "signedUpAt": "2025-03-04",
    "tags": [
      "beta",
      "agency"
    ],
    "attributes": {
      "plan": "pro",
      "seats": 4
    }
  }
]
```

## Rules

- Never ask me to paste a password, API key, token or other secret into this chat. Never print, log, screenshot, commit or save secrets in files. With my authorization and secure tool access, transfer a key directly from its provider into the intended masked setting or secret manager; otherwise tell me exactly where to paste it myself.
- Only add or change what these instructions list. Do not delete or edit anything else. If something already there conflicts with these instructions, stop and ask me.
- Use the values exactly as given. Do not shorten, reformat or "correct" them.
- If a step fails, tell me the exact error message instead of guessing a workaround.
- Never commit the export or contacts.csv to the repository.

## Check your work

1. The dry run reports created and updated counts that add up to the rows in the file, minus the skipped ones.
2. After the import, the Contacts screen in the HelpWell dashboard shows the people with the source "Import".

## When you are done

Tell me what you changed, what you could not do, and anything I still need to do myself.
````
<!-- /generated:prompt:import -->

</details>

## In CI

```yaml
- run: npx helpwell sync
- run: npx helpwell eval --ref ${{ github.sha }} --threshold 80
```

`sync` is safe on every deploy: articles are matched by content hash, so an
unchanged file costs nothing and does not burn an embedding.

`helpwell init --ci` writes `.github/workflows/helpwell-evals.yml`, which runs
exactly that on every pull request that touches the docs or `helpwell/`. It is
off by default, and needs an `OPENROUTER_API_KEY` repository secret to do more
than measure retrieval.

It also writes `.github/workflows/helpwell-docs.yml`: on every push to `main`
that changes code, `helpwell docs update --since` the commit before the push
rewrites the articles the change made wrong, and the workflow opens a pull
request with them on a `helpwell/docs-<commit>` branch. Nothing merges without
a person. [Keep the docs current on every push](#keep-the-docs-current-on-every-push)
has the steps to turn it on.

---
