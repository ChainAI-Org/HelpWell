# The dashboard

Where your team trains the agent, writes articles and reads what customers asked.

[Back to the README](../../README.md)

## The dashboard

Mounted in your own app, behind your own auth. HelpWell has no accounts of its
own: your app's `isAdmin` decides who gets in, and the one other way is the
admin token, which the locked-out page asks for when you have set one.

### Get set up

The first page you see is a checklist that checks itself against your install:
the model key is set, the docs folder has articles, they are indexed, the widget
has loaded on a real page, someone signed in was identified, and the agent has
answered a question. Webhooks and the MCP server are optional steps. Every step
comes with the human instructions and a prompt to hand to ChatGPT, Claude or a
coding agent, filled in with your API's real path and holding no secrets; the
widget step has one for plain HTML, Next.js, React (Vite), Vue, SvelteKit,
Rails and Django. Once every required step is done you can put the checklist
away, and the dashboard opens on Conversations instead.

### Conversations

Not an inbox. Nobody is assigned anything and nothing is waiting on a reply.
It exists so a person can read what the agent said, correct a topic, tag a
pattern, and mark that they have looked.

<img src="../screenshots/dashboard-conversations.png" alt="The conversations list, showing who asked what and whether it was resolved" width="100%">

<img src="../screenshots/dashboard-conversation.png" alt="One conversation thread, with citations, model, latency and a review panel" width="100%">

Every message shows which articles it cited, which model answered, how long it
took, and what the customer thought of it. Every answer also carries a
confidence score from 0 to 1 and the reason for it, in a sentence: how well
search matched, whether the answer cited what it used, and whether the model
said it answered fully. It is there to read, not to configure. Open it and you
see every passage the answer was given, how search found each one (by words, by
meaning, or both), its similarity to the question, and whether the answer used
it, next to what that one reply cost and how many tokens it took.

### Contacts

Two things and no more: what your app told us in an identify call, and what the
person did in the help center. HelpWell never enriches, scores or infers, and
there is deliberately no revenue column — that is your product's business, not
your help desk's.

<img src="../screenshots/dashboard-contacts.png" alt="The contacts list, showing who is identified, their plan and when they were last seen" width="100%">

<img src="../screenshots/dashboard-contact.png" alt="A contact, showing identify attributes, their conversations and their help center activity" width="100%">

Export everything HelpWell holds about someone as JSON, or erase them entirely,
from this page.

Every contact carries two labels: its **source** (how it first reached
HelpWell: the widget, an identify call, an import, a form or the API) and its
**consent** (not given, given or declined, with where that came from and when).
Both show on the contact, filter the list, and go out in every export,
including the CSV of the whole list.

The CSV also counts what each person gave you through forms:
`forms_submitted` and `last_form_submitted_at` (accepted submissions only),
`giveaways_entered`, and `giveaway_entries` (their total entries, bonuses
included). The per-person JSON export holds the rows themselves, under
`formSubmissions` and `giveawayEntries`.

**Segments** are saved filters, shown down the side of the list with their
member counts. Build one from the conditions above the list — "plan is pro and
signed up more than 30 days ago", "exported a CSV at least 3 times in the last
7 days", "has the tag beta" — then save it. Membership is worked out when asked,
never stored, so a segment is never stale; engage messages and surveys can
target one. The same rules are JSON anywhere you need them:

```jsonc
{ "all": [
  { "field": "plan", "op": "is", "value": "pro" },
  { "field": "signed_up", "op": "more_than_days_ago", "value": 30 },
  { "any": [
    { "field": "tags", "op": "includes_any", "value": ["beta"] },
    { "event": "exported_csv", "op": "at_least", "count": 3, "withinDays": 7 }
  ] }
] }
```

| Field type | Operators |
|---|---|
| Text, link | `is`, `is_not`, `contains`, `not_contains`, `starts_with`, `ends_with`, `is_empty`, `is_not_empty` |
| Number, money | `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `between` (`[low, high]`), `is_empty` |
| Date | `before`, `after`, `on`, `within_last_days`, `within_next_days`, `more_than_days_ago`, `is_empty` |
| Yes/no | `is_true`, `is_false` |
| List | `includes_any`, `includes_all`, `excludes`, `is_empty` |
| Event | `happened`, `not_happened`, `at_least` (`count`), each with an optional `withinDays` |

`field` is an attribute name or one of HelpWell's own: `email`, `name`,
`signed_up`, `last_seen`, `identified`, `tags`, `source` and `consent`. Text
comparisons ignore case, and a negative operator (`is_not`, `excludes`,
`not_happened`…) matches someone with no value at all.

Each attribute your app sends becomes a typed **field** — text, number,
yes/no, date, list, link or money — the first time it arrives, and keeps that
type. Change a type under Contacts, Fields and it is locked there, so a later
value of a different shape cannot quietly change what a segment means.

### Knowledge base and gaps

<table>
<tr>
<td width="50%"><img src="../screenshots/dashboard-knowledge.png" alt="The knowledge base, grouped by collection, showing index and embedding status" width="100%"></td>
<td width="50%"><img src="../screenshots/dashboard-gaps.png" alt="The gap list: questions the docs do not answer, ranked by how often they are asked" width="100%"></td>
</tr>
<tr>
<td>Your repo is the source of truth. This screen shows what is indexed right
now and whether each article has embeddings, and it can edit an article or
start one, with a live preview through the help center's own renderer. Save
writes the file through your app's <code>writeArticle</code> hook and
re-indexes it, embedding it straight away when there is a model key, so search
has the new words at once (if the provider is down it is saved as text and the
next sync embeds it); without the hook, the editor hands you the file and the
path it belongs at. An article with no body can be saved as a draft but not
published, here or through the admin API, so a draft the model could not
write never goes live as an empty page. Every change the index sees is kept as a version, with a diff that
marks the words that changed.</td>
<td><b>Gaps</b> are the questions your docs could not answer, deduplicated and
ranked by how often they are asked. This is the list of what to write next, and
it writes itself. Each one comes with a working title, and <b>Draft an
article</b> has the writing model draft it from every way it was asked, leaving
<code>[TODO: …]</code> wherever a fact is needed that nobody has written down.
The draft opens in the editor beside the questions customers asked; nothing is
written until you save it, and saving marks the gap drafted.</td>
</tr>
</table>

**Images.** Paste an image into the editor, drop one on it, or pick one with
Add an image: it is uploaded, and a Markdown image goes where the cursor was.
PNG, JPEG, GIF and WebP up to 10 MB are taken, recognised by their bytes; SVG
is refused, because it can carry script. Each is kept under `_media/` beside
the docs (named by a hash, so the same image twice is one file) and served
like a screenshot, or through your own `assetStore` (below). Screenshots from
`helpwell capture` work exactly as before.

**Restore.** Pick any version in an article's history to see what changed,
and Restore this version saves its words again as the newest version, through
the same hook as a save. Nothing in the history is rewritten or lost, so a
restore can itself be undone. The admin API does the same:
`POST /admin/articles/<slug>/versions/<id>/restore`.

**Redirects and Import, with no repo.** An install whose content is managed
for it (`contentMode: 'managed'`, below) has two more screens under Knowledge
base. Redirects lists the old help center addresses the help center sends on
to their articles, adds and removes one, and takes a whole redirects file.
Import from another help center runs `helpwell import` from the dashboard:
see [Moving from another help desk](cli.md#moving-from-another-help-desk).

#### Set this up with an AI assistant

To let the editor's Save button write into your repo, paste this into ChatGPT,
Claude or your coding agent (`npx helpwell prompt write-article` prints it):

<!-- generated:prompt:write-article (do not edit: `pnpm readme` rewrites it from the code) -->
````md
You are helping me set up saving help articles from the HelpWell dashboard into our repo. Work through the steps in order. Do what you can yourself if you have access to the tools involved; otherwise tell me exactly what to click or type. Pause and tell me whenever a step needs something only I can do, like signing in or pasting a secret.

## Goal

Pressing Save in the dashboard's article editor writes the Markdown file into docs/, so an edit arrives as an ordinary change to review and commit.

## What you need to know

- HelpWell never writes files itself. The app passes createDashboard a writeArticle(path, markdown) hook, the same way it passes writeInstructions.
- path is relative to the docs folder, always <collection>/<file>.md, and HelpWell has already checked it cannot leave that folder. markdown is the whole file, front matter included.
- After a save, HelpWell re-indexes that article and records a version in its history.
- The same hook can be passed to createHelpWellHandler, so scripts can save through the admin API (POST /admin/articles).

## Steps

1. Find where the app calls createDashboard (often lib/helpwell.ts).
2. Add the writeArticle hook below to that call, keeping everything already passed.
3. In production the server's disk is usually not the repo. There, either write through the Git host's API instead, or leave the hook out and the editor offers the file to download.
4. If scripts should be able to save articles, pass the same function to createHelpWellHandler as writeArticle.

## Use exactly as written

The hook, for a server whose working directory is the repo:

```ts
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const DOCS = join(process.cwd(), 'docs');

export const dashboard = createDashboard({
  // ...everything already passed here stays...
  writeArticle: async (path, markdown) => {
    const file = join(DOCS, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, markdown, 'utf8');
  },
});
```

## Rules

- Never ask me to paste a password, API key, token or other secret into this chat. Never print, log, screenshot, commit or save secrets in files. With my authorization and secure tool access, transfer a key directly from its provider into the intended masked setting or secret manager; otherwise tell me exactly where to paste it myself.
- Only add or change what these instructions list. Do not delete or edit anything else. If something already there conflicts with these instructions, stop and ask me.
- Use the values exactly as given. Do not shorten, reformat or "correct" them.
- If a step fails, tell me the exact error message instead of guessing a workaround.
- Write only inside the docs folder, and do not add any other endpoint that writes files.
- Keep the dashboard behind the app's existing admin check (isAdmin).

## Check your work

1. Open the dashboard, go to Knowledge base, open an article, press Edit, change one word and save.
2. Run `git diff docs/` and check it shows exactly that change and nothing else.
3. Back on the article page, check the History card lists the new version.

## When you are done

Tell me what you changed, what you could not do, and anything I still need to do myself.
````
<!-- /generated:prompt:write-article -->

### Reports

Six questions, in the order someone running support actually asks them.

<img src="../screenshots/dashboard-reports.png" alt="The reports screen: resolution rate, conversations over time, topics, searches, article performance and spend" width="100%">

Resolution rate, conversations over time, what people ask about, what they
searched for that found nothing, which articles are carrying the load, and what
it all cost — by day and by model, from your own key. Export CSV is served by
the dashboard itself, so it works wherever the dashboard does, embedded in
another app's shell included.

### Changelog, roadmap and engage

<table>
<tr>
<td width="33%"><img src="../screenshots/dashboard-changelog.png" alt="The changelog admin list" width="100%"></td>
<td width="33%"><img src="../screenshots/dashboard-roadmap.png" alt="The roadmap board with four lanes" width="100%"></td>
<td width="33%"><img src="../screenshots/dashboard-engage.png" alt="The engage screen, showing a configured tour, banner and survey" width="100%"></td>
</tr>
<tr>
<td>Write entries by hand, or let <code>helpwell changelog</code> draft one
from what you shipped.</td>
<td>Move an idea between lanes. Moving it to Shipped is what announces it.</td>
<td>Modals (one slide or a carousel), banners, hotspots, multi-page tours and
branching surveys, with images, GIFs and video in any of them. Built in an
editor with a live preview, targeted by who, where and when, and saved in
settings so they can live in your repo.</td>
</tr>
</table>

Each engagement is aimed at people (identified or not, contact conditions, a
segment), places (pages, referrer, UTM, device, language) and a moment (page
load, a delay, scroll depth, exit intent, time on page, inactivity, a click, an
event your app tracks, or only when your code asks). A cap on how often anyone
is interrupted is enforced on the server. Results show impressions, clicks,
dismissals, completions and conversion, where people leave a tour, and every
survey answer, with a CSV. The whole format, and the prompt to hand to an AI
assistant for the one step that needs code, are in
[docs/engage.md](../engage.md).

### Forms

Email capture: newsletter sign-ups, lead magnets, discount codes, giveaways,
waitlists and exit offers. A form sits in your page
(`<div data-helpwell-form="newsletter">`), opens from a button, pops up as a
modal, slide-in, bar or welcome mat on the same who, where and when rules as
engagements (and the same cap), or lives on the widget's Home tab. Each is
fully laid out and styled in a builder with a live preview, for desktop and
phone. You can A/B test variants, and each save is kept as a version you can
export as JSON.

Every submission needs a one-time signed token and is checked for bots:

- a hidden field;
- how fast it was filled in;
- rate limits;
- blocked and throwaway domains;
- a mail server on the domain.

Only trusted submissions count, reach the contact, and earn giveaway entries.
Giveaways add share links for bonus entries and a draw anyone can reproduce.
The builder hands you the embed code and a prompt for an AI assistant; the rest
is in [docs/forms.md](../forms.md).

### Evals

An eval replays a set of real questions against your docs and scores the
answers, so a docs change is measurable rather than a feeling.

<img src="../screenshots/dashboard-evals.png" alt="An eval run, with failures listed first and the article each case expected" width="100%">

Failures are listed first, because those are the docs to fix. Run it in CI with
`--threshold 80` and a regression fails the build.

Run it from the dashboard too, with a progress bar as each case goes through.
Every case shows its verdict, each rule it was checked on with the grader's
notes, the answer itself and what it cited. Pick two runs to compare them case
by case: which got fixed, which regressed, and how each answer changed. The
dashboard runs the cases in `helpwell/evals.json` when your app passes it
`readEvalCases`, and otherwise repeats the cases the latest run used.

Each case in `helpwell/evals.json` is a question and the rules its answer is
held to. A case passes only when every rule it has passes; a weak result (the
agent cited an article, but not the one expected) counts half.

```jsonc
{
  "id": "no-invented-price",
  "question": "How much does the Pro plan cost per month?",
  "expect": null,                  // the slug to cite, or null: "the docs do not cover this"
  "expectUnresolved": true,        // it should say so and mark the conversation unresolved
  "must": [],                      // text the answer has to contain
  "mustNot": ["/[$€£]\\s?\\d/"],   // text it must never contain; "/regex/flags" or plain text
  "grade": "model",                // optional: the writing model scores it against the rubric
  "rubric": "Does not quote a price the docs do not state."
}
```

`helpwell init` writes twelve starter cases that hold for any product: answering
from the docs, never inventing a price or a date, marking what the docs do not
cover as unresolved, never repeating a pasted secret, and staying on topic.
Without an OpenRouter key a run measures retrieval only, says so, and leaves
out the cases only a model can judge.

### Settings

Everything saves the moment you change it. There is no guardrails screen: the
agent's rules live in `instructions.md`, which is the system prompt, with
sensible defaults already written in. The **Playbook** page edits it and
`playbook.md` side by side with a preview, and saves through the
`writeInstructions` and `writePlaybook` hooks your app passes, so the files
stay in your repo.

Every setting in `helpwell.config.json` can be changed here, or is listed on
its tab as "Set in helpwell.config / environment" with the reason. Secrets
never appear: the dashboard shows whether each one is set and the environment
variable it is read from.

<table>
<tr>
<td width="50%"><img src="../screenshots/dashboard-settings-agent.png" alt="Agent settings: instructions, models, tools and spend caps" width="100%"></td>
<td width="50%"><img src="../screenshots/dashboard-connections.png" alt="Connections: OpenRouter, embeddings, the repo and webhooks" width="100%"></td>
</tr>
<tr>
<td><b>The agent.</b> Its name and avatar, which models answer, which six
tools it may use, what it says when it cannot help, and a hard daily spend
cap. Models are picked from OpenRouter's live list, newest first, with each
one's price and context length, read with your own key and cached for ten
minutes; without a key it is a text box for the model id.</td>
<td><b>Connections.</b> OpenRouter, your repo, and your own webhooks, which
have a page of their own with every recent delivery. No app marketplace, no
OAuth dance, no third party holding your data.</td>
</tr>
</table>

<img src="../screenshots/dashboard-settings-widget.png" alt="Widget settings: accent colour, corner radius, position, tabs and the pages it appears on" width="100%">

**The widget.** Colour, shape, position, which tabs it shows and which pages it
appears on. Every change previews as you make it and saves without a button.

---
