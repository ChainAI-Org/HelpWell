# How it works

The request flow, storage and the nine packages.

[Back to the README](../../README.md)

## How it works

```
your repo                     your database                your page
─────────                     ─────────────                ─────────
docs/**/*.md   ──sync──▶      helpwell.article_index   ◀──  help center
helpwell/                     helpwell.conversations        widget
  instructions.md             helpwell.gaps                 dashboard
  helpwell.config.json        …every table in one schema
```

**Every answer is grounded.** A question runs through search first. The
passages that come back are numbered, wrapped in tags with an explicit
instruction to treat them as data, and the model is told to answer only from
them. A passage is not a search snippet: it is the part of the article the
question is about, whole sections of its Markdown with lists and code intact,
cut only between blocks or sentences, and all of them together stay inside a
fixed budget (`PASSAGE_TOKEN_BUDGET`, 3,000 tokens). It cites the passages it used by number, and those are the citations the
customer sees: finding an article is not the same as using it. It also ends
every reply with a line the customer never sees, saying whether the docs
answered the question fully, partly or not at all.

**It knows when it does not know.** Every answer gets a confidence score from
how strongly search matched, whether the answer cited what it used, and what
the model said about its own answer. A conversation is left unresolved, and
the question recorded as a gap, when the score is low, when the model says the
docs do not cover it, or when it flags the conversation itself — rather than
inventing something. The threshold is built in, not a setting.

**Search works without embeddings.** Postgres full-text with weighted fields
does the first pass. It matches every word of the question when it can, and
falls back to any of the words, ranked by how many each article has, when a
wordy question matches nothing that way. If you have configured an embedding
model, a semantic pass runs alongside it and the two are merged with
reciprocal rank fusion. The semantic pass has a similarity floor, so an
article that merely shares a language with the question is not a match. No
pgvector extension required — cosine is computed in JavaScript over a few
hundred vectors, which is faster than the round trip to ask.

**It degrades rather than failing.** If the model is unavailable, the agent
answers from search and says that is what happened. If the daily spend cap is
reached, the same. A broken support widget never breaks the page it is on: if
the config request fails, the widget simply does not mount.

**It is built to face the public internet.** Identity comes from a token your
server signed, so a browser can never claim to be someone else, and an email
address is never enough to read another person's history. Conversations,
ratings and feedback can only be touched by the browser that owns them. Admin
routes refuse cross-site requests and non-JSON bodies, rate limits are keyed
on the visitor rather than on a header anyone can set, and one address can
mint only so many anonymous visitors an hour.

**Everything is in your database.** One schema, `helpwell`, and hand-written
numbered SQL migrations you can read before they run. No ORM journal, no
codegen, no magic.

## The packages

| Package | What it is |
|---|---|
| `@helpwell/core` | Schema, migrations, settings, search, the agent, and the HTTP API |
| `@helpwell/widget` | The Shadow DOM widget and its loader, under 1 KB gzipped |
| `@helpwell/helpcenter` | The public documentation site |
| `@helpwell/dashboard` | The admin UI |
| `@helpwell/ui` | Server-rendered HTML primitives the two share |
| `@helpwell/tokens` | Design tokens and the brand marks |
| `@helpwell/sdk` | A typed client, for scripts and your own server |
| `@helpwell/mcp` | An MCP server, so your coding agent can read the gaps and issues, write articles, draft the changelog and run evals |
| `helpwell` | The CLI |

Nothing pulls in a UI framework. The widget is plain DOM; the help center and
dashboard render HTML strings on the server with small islands of vanilla
JavaScript. HelpWell can never argue with your app about a React version.

---

## What is not here

HelpWell open source is the whole product for a team that wants an agent, a
help center and a changelog in their own stack. Some things are deliberately
absent:

- **No human inbox, and no handoff of its own.** Conversations is a review
  log. When the agent cannot help it says so, records the gap, and the
  missing article is yours to write. Nobody is paged and nothing pretends a
  person is waiting. Set a support email in Settings and the widget offers it
  under that answer and on Home, and the help center as "Contact support":
  people write from their own mail client, and you answer from yours. Human
  support is a [support extension](support-extensions.md) you add.
- **No email.** HelpWell sends none at all: no transport, no queue, no
  templates. It collects an address when someone offers one. Notifications
  are in-app.
- **No confidence thresholds or escalation rules to tune.** Every answer has a
  confidence score you can read in the conversation; the threshold is built
  in.
- **No accounts.** Your app decides who is an admin.
- **No telemetry.** HelpWell never phones home. Nothing leaves your server
  except the calls you set up: the model provider, your webhooks, your status
  page, Cloudflare when the bot check is on, a support extension when you
  connect one, a DNS lookup of a form address's domain, and GitHub when
  `helpwell changelog` reads your releases.


## Development

```bash
pnpm install
pnpm build          # every package
pnpm test           # every package's tests
pnpm typecheck
pnpm lint
pnpm readme         # rewrite the generated parts of the guides and the docs
pnpm screenshots    # regenerate every image in the guides
```

The webhook table and the setup prompts in the guides and in `docs/` are
generated from the code, between `<!-- generated:… -->` markers. Edit the
code, then run `pnpm build && pnpm readme`; a test fails while any of them is
out of date.

Tests run against real Postgres via PGlite, not mocks, so migrations,
generated columns and full-text search are exercised exactly as they will be in
production. No test reaches the network.


## An open-source alternative to

HelpWell covers the AI-support side of these tools: an autonomous agent that
answers from a knowledge base it keeps current itself, a help center, a chat widget, in-app messages, tours, surveys, a
roadmap and a changelog.

- **Help desks and live chat:** Intercom, Zendesk, Help Scout, Freshdesk,
  Freshchat, Crisp, Front, Tidio, Drift, LiveChat, tawk.to, Olark, Zoho Desk,
  HubSpot Service Hub, Kustomer, Gorgias, Re:amaze and Kayako.
- **AI support agents:** Intercom Fin, Ada, Decagon and Sierra.
- **Help centers and docs:** Document360, HelpDocs, GitBook and Mintlify.
- **Roadmaps and changelogs:** Canny, Featurebase and Beamer.
- **Product tours and surveys:** Appcues, Userpilot, Pendo, Chameleon and
  Delighted.
- **Open-source help desks:** Chatwoot and Zammad.

The open-source build has no human inbox and sends no email. A person answering
in the same conversation plugs in through a
[support extension](support-extensions.md).

