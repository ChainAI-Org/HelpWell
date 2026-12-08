# The widget and help center

What your customers see: the chat widget on your pages and the help center at /help.

[Back to the README](../../README.md)

## The widget

A support surface that mounts into a Shadow DOM, so nothing on your page can
restyle it and nothing it does can leak out. Five tabs, all optional.

| | |
|:--|:--|
| <img src="../screenshots/widget-home.png" alt="The widget's home tab, with search and a link into the open conversation" width="100%"> | **Home**<br><br>Search first, because most questions have already been answered. Then whatever conversation is still open, then a way to start a new one, then what changed recently. |
| <img src="../screenshots/widget-chat.png" alt="A chat thread with an answer and the article it cites" width="100%"> | **Chat**<br><br>Every answer cites the articles it came from, and every citation opens in place. Thumbs up or down on any answer, and the agent says plainly when it does not know. |
| <img src="../screenshots/widget-help.png" alt="The widget's help tab, browsing collections" width="100%"> | **Help**<br><br>The whole help center, without leaving the page. Search as you type, browse by collection, read an article in the panel. |
| <img src="../screenshots/widget-article.png" alt="An article open inside the widget, with its collection and reading time" width="100%"> | **An article, in place**<br><br>Read the whole thing without losing the page you were on. Related articles at the bottom, and a way back to the assistant if it did not cover your case. |
| <img src="../screenshots/widget-updates.png" alt="The widget's updates tab, showing the changelog with an unread marker" width="100%"> | **Updates**<br><br>Your changelog, with an unread dot on the launcher. Pages in as you scroll, so three years of releases is not a megabyte of HTML. |
| <img src="../screenshots/widget-roadmap.png" alt="The widget's roadmap tab, with four lanes and vote buttons" width="100%"> | **Roadmap**<br><br>Four lanes, one vote per person, and a way to suggest something. Votes land instantly and reconcile with the server. |

<img src="../screenshots/widget-mobile.png" alt="The widget on a phone, taking the whole screen" width="380" align="right">

**On a phone** the panel is the screen rather than a card floating on it, with
the composer above the keyboard and the tab bar clear of the home indicator.

Everything is themeable from the dashboard: accent colour, font, corner radius,
bubble shape, header pattern, and which corner it sits in. Dark mode follows
the reader unless you force it.

The launcher is the HelpWell mark, in your accent colour, or your own image if
you would rather.

Also in the widget:

- **Home is made of blocks** (`widget.home.blocks`): search, the open
  conversation, a new-conversation button, a list of articles, recent updates,
  a status row, a list of links, a card with an image and a button, and a
  [form](../forms.md).
- **Your own greeting** (`widget.greeting`): the title and subtitle at the top
  of Home. Left empty, they say "Hi there" and "How can we help with your
  product?".
- **Preview states** (`helpwell.widget.preview`): the widget with a message over
  the launcher, an unread badge, an answer with its source, the email card, a
  banner or a pop-up, from made-up local data, so a settings screen can show
  them. Nothing is sent or stored.
- **A status row** read from your Atlassian Statuspage, Instatus or Better
  Stack page, or a message you set by hand.
- **An email ask, only for people your app has not identified**: a pre-chat
  form (`widget.preChat`), or an inline card after an answer the docs did not
  cover. With a support email in Settings, the widget offers it under an
  unanswered question and on Home.
- **Where it shows**: include and exclude page patterns, signed-in or
  anonymous visitors, and devices, checked again on every route change.
- **A bot check** with Cloudflare Turnstile on your own keys, when you turn it
  on (`agent.abuse.botCheck`).
- **Human support, when a [support extension](support-extensions.md#support-extensions) is
  connected**: "Talk to a person", replies from the team, typing, read
  receipts and attachments. Without one, none of that appears.

From your own code, `helpwell('open')`, `close`, `toggle`, `identify`,
`track`, `reset` and `destroy` are the whole API, plus
`helpwell.engage.show(id)` and `helpwell.engage.hide()` for
[engagements](../engage.md), and `helpwell.forms.show(id)` and
`helpwell.forms.on('submit', callback)` for [forms](../forms.md).

<br clear="all">

## The help center

Server-rendered, so a page is already in the response body rather than
assembled after three round trips. Indexable, linkable, and readable with
JavaScript switched off.

<img src="../screenshots/helpcenter-home.png" alt="The public help center home page, with search and collection cards" width="100%">

Each card is a folder in `docs/`. Drop a `_meta.json` beside the Markdown to
give it a name, a sentence, an icon and a colour, and to say where it sits in
the order. A folder without one still appears, titled from its own name.

A folder is a collection when it has a `_meta.json` or at least one article,
so a `_meta.json` alone sets one up before anything is written for it, and a
folder that only holds images (`docs/images`, say) is not one. If you upgraded
from a version that counted every folder, the next `helpwell sync` takes those
image folders out of the index and says so. Only the index changes: sync never
deletes, moves or edits a file.

```jsonc
// docs/getting-started/_meta.json
{ "title": "Getting started", "description": "Your first expense, and your first week.",
  "icon": "rocket", "tint": "lavender", "order": 1 }
```

<table>
<tr>
<td width="50%"><img src="../screenshots/helpcenter-article.png" alt="A help center article with a table of contents and a helpful/not helpful vote" width="100%"></td>
<td width="50%"><img src="../screenshots/helpcenter-search.png" alt="Help center search results with the matched terms highlighted" width="100%"></td>
</tr>
<tr>
<td><b>Articles</b> get a table of contents from their headings, anchors on
every section, related reading, and a helpful/not-helpful vote. An
"Edit this page" link points straight at the file in your repo.</td>
<td><b>Search</b> is a real page with its own URL, so a result can be shared and
indexed. Postgres full-text search, with the matched terms marked.</td>
</tr>
<tr>
<td><img src="../screenshots/helpcenter-changelog.png" alt="The public changelog page" width="100%"></td>
<td><img src="../screenshots/helpcenter-roadmap.png" alt="The public roadmap page with four lanes" width="100%"></td>
</tr>
<tr>
<td><b>Changelog</b> with an RSS feed, paged by link rather than infinite
scroll so every page is a URL.</td>
<td><b>Roadmap</b>, the same board the widget shows, for people who would
rather send someone a link.</td>
</tr>
</table>

It also serves `sitemap.xml` and `llms.txt`, so both search engines and AI
assistants are pointed at your real documentation rather than guessing. Set a
**public address** in Settings (Help center, `helpCenter.domain`, such as
`help.acme.com`) and every canonical link, the sitemap, the feed and llms.txt
name that address, whatever host a request arrived on; `publicUrl` on
`createHelpCenter` does the same in code and wins over the setting.

**The theme** is in the same place: the accent and page ground, the hero (a
glow of your accent, flat, or a solid brand block), collection cards on a
tinted under card that carries the article count and when the collection last
changed (or plain cards), which tints the cards may use, the scheme readers
start in (they can always switch, and their choice is remembered), your logo
and favicon. When the widget is on the help center, the home page and every
article offer "Ask" with the agent's own name and avatar. The type is Plus
Jakarta Sans with Bricolage Grotesque headings, served by the help center
itself from `<basePath>/_fonts/`: no request goes to Google Fonts or any other
third party.

### Writing articles

Articles are plain Markdown, plus a handful of blocks the help center, the
widget and the dashboard preview all render, and that `docs generate` and
`docs update` know how to write:

````md
> [!TIP]
> Callouts use GitHub's alert syntax: NOTE, TIP, IMPORTANT, WARNING or CAUTION.

:::steps
### Open Billing
Each heading is a numbered step, with everything under it.

![The billing page](../_screenshots/billing.png)
### Export
Click **Export**.
:::

:::tabs
== macOS
Press Cmd+K.
== Windows
Press Ctrl+K.
:::

:::details How are refunds worked out?
A collapsible section.
:::

![A two-minute tour](https://www.youtube.com/watch?v=VIDEO_ID)
````

A video is an image line pointing at YouTube (played from
youtube-nocookie.com), Vimeo, Loom, Wistia or an `.mp4`/`.webm` file. The help
center embeds it, and its Content-Security-Policy allows exactly those
players as frames (`contentSecurityPolicy` on `createHelpCenter` replaces the
policy, or `false` sends none). The widget shows YouTube, Vimeo, Loom and Wistia as a
link that opens the player, since it lives on your app's pages; files still
play inline. Tabs in the widget are collapsible sections.

Screenshots are referenced by their path from the article, as above.
`helpwell sync` rewrites that path to where the API serves the file,
`/api/helpwell/screenshots/billing.png`, so the same image loads in the help
center and the widget; an image beside an article (`./step-1.png`) is served
from `/api/helpwell/media/`. The help center also serves both itself, at
`/help/_screenshots/` and `/help/_media/`, so it works on its own domain. Set
`"apiPath"` in `helpwell.config.json` if your API is mounted elsewhere. The
`docs/README.md` that `helpwell init` writes has the full reference.
