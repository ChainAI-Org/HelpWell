# Webhooks

Every event HelpWell sends, and how to verify it.

[Back to the README](../../README.md)

## Webhooks

Anything that happens in HelpWell can be posted to a URL you own.

```jsonc
"webhooks": [
  {
    "url": "https://hooks.acme.com/helpwell",
    "secret": "…",
    "events": ["conversation.unresolved", "gap.created"]
  }
]
```

<!-- generated:webhook-events (do not edit: `pnpm readme` rewrites it from the code) -->
| Event | When |
|---|---|
| `conversation.created` | A visitor started a new conversation. |
| `conversation.unresolved` | The agent could not answer from the docs. |
| `message.created` | A message was added to a conversation, by the visitor or the agent. |
| `feedback.created` | Someone rated an answer, a conversation or an article (`kind` says which). |
| `gap.created` | A question the docs do not answer was logged for the first time. |
| `roadmap.idea` | Someone suggested a roadmap idea. |
| `survey.response` | Someone answered a survey question. A multi-question survey sends one per answer, with the same `sessionId`. |
| `changelog.published` | A changelog entry was published. |
| `article.published` | An article went live in the help center after a sync. |
| `form.submitted` | Someone submitted a form and it was accepted. `trusted` says whether it passed every anti-abuse check. |
| `giveaway.entered` | Someone entered a giveaway for the first time. |
<!-- /generated:webhook-events -->

An empty `events` list subscribes to all of them. Every delivery is a JSON
`POST` of `{ "event", "at", "data" }` with `x-helpwell-event`,
`x-helpwell-delivery`, `x-helpwell-attempt` and, when a secret is set,
`x-helpwell-signature` — `sha256=` and an HMAC of the exact body, the way
GitHub and Stripe sign theirs. Check it before trusting anything:

```ts
import { verifySignature } from '@helpwell/core';

const body = await request.text();
const signature = request.headers.get('x-helpwell-signature');
if (!(await verifySignature(secret, body, signature))) {
  return new Response('bad signature', { status: 401 });
}
```

Deliveries time out after five seconds and are logged with their response
status, so a webhook that is failing is visible in the dashboard rather than
silent. A failing webhook never fails the request that raised it.

A failed delivery is retried with the same body and delivery id, up to five
attempts in all, after 1, 4, 16 and 64 minutes. HelpWell runs inside your app
and has no worker, so a retry happens whenever it next sends a webhook, when
someone presses Retry on the dashboard (`POST /admin/webhooks/retry`), or when
`helpwell webhooks retry` runs; put that on a cron every few minutes if your
install is quiet. `helpwell webhooks test` and the Send test delivery button
on the dashboard's Webhooks page send a `webhook.test` event to check an
endpoint.

In a repo, webhooks live in `helpwell.config.json`, as above, and the
Webhooks page lists them. An install with no config file of its own
(`contentMode: 'managed'`) adds, pauses and removes them on that page instead:
HelpWell makes each one's signing secret and shows it once, when it is made
(or when you ask for a new one), and the address is checked by the same guard
as every send.

Whoever can edit settings can point a webhook anywhere, so every send (first
try, retry or test) goes through a guard that checks the address as it
connects: https only, no loopback, private or link-local address among those
the name resolves to, and no redirect followed. A refused delivery is logged
with the reason and not retried. Pointing a webhook at `http://localhost`
while you develop needs the guard off: set `HELPWELL_WEBHOOK_GUARD=off`, or
pass `webhookFetch: false` to `createHelpWellHandler` and `createDashboard`.
A host with its own egress rules passes its own fetch as `webhookFetch`
instead, and every send goes through that.

<details>
<summary>Set this up with an AI assistant: a webhook receiver</summary>

The same prompt is on the dashboard's Webhooks page, and
`npx helpwell prompt webhooks` prints it. It holds no secrets.

<!-- generated:prompt:webhooks (do not edit: `pnpm readme` rewrites it from the code) -->
````md
You are helping me set up a webhook receiver for HelpWell in my app. Work through the steps in order. Do what you can yourself if you have access to the tools involved; otherwise tell me exactly what to click or type. Pause and tell me whenever a step needs something only I can do, like signing in or pasting a secret.

## Goal

An HTTPS endpoint in my app that accepts HelpWell webhook deliveries, rejects any whose signature does not verify, handles each event type, and answers 2xx within five seconds.

## What you need to know

- HelpWell sends one JSON POST per event: { "event": "<name>", "at": "<ISO time>", "data": { ... } }.
- Headers: x-helpwell-event (the event name), x-helpwell-delivery (a unique id; the same id is reused when a delivery is retried), x-helpwell-attempt (1 to 5), and x-helpwell-signature when a secret is set.
- x-helpwell-signature is "sha256=" followed by the hex HMAC-SHA256 of the exact raw request body, keyed with the webhook secret. Verify it over the raw bytes, before parsing JSON, with a constant-time comparison.
- A response that is not 2xx within five seconds counts as a failure. HelpWell retries up to five attempts in all, after 1, 4, 16 and 64 minutes.
- HelpWell only sends to a public https address: when it sends, it refuses http, localhost and private network addresses, and it never follows a redirect. To try the endpoint on my own machine, use a public https tunnel to it, or run HelpWell locally with HELPWELL_WEBHOOK_GUARD=off (for development only, never in production).
- In a Node or TypeScript app, `verifySignature(secret, rawBody, header)` from @helpwell/core does the check.

## Steps

1. Add a POST route for the webhook. Read the body as raw text; do not let a body parser consume it first.
2. Read the secret from the environment variable HELPWELL_WEBHOOK_SECRET. Tell me to paste the secret into my environment (for example .env.local, or my host's environment settings) myself; do not ask me for it.
3. Verify x-helpwell-signature against the raw body. Answer 401 and stop if it is missing or wrong.
4. Parse the JSON and switch on the event name. Handle the events in the table below that matter to me, and answer 200 to every other event, including webhook.test.
5. Make handling idempotent: store the x-helpwell-delivery id and ignore a delivery you have already processed.
6. Answer 200 as soon as the event is stored. Do slow work (emails, API calls) after responding or in a background job.
7. Add the endpoint URL to the "webhooks" list in helpwell/helpwell.config.json with the events it wants (an empty list means all of them), then run `npx helpwell sync`. Tell me to paste the same secret into that entry's "secret" field myself.
8. Send a test: the "Send test delivery" button on the Webhooks page of the HelpWell dashboard, or `npx helpwell webhooks test`.

## Exact values

### Events HelpWell sends

| event | when | example data |
| --- | --- | --- |
| conversation.created | A visitor started a new conversation. | {"conversationId":"cnv_m3k9f2a1x8qw4t","contactId":"con_m3k9e7b2p1zz0c","pageUrl":"/billing"} |
| conversation.unresolved | The agent could not answer from the docs. | {"conversationId":"cnv_m3k9f2a1x8qw4t","messageId":"msg_m3k9f2a2c1d2e3","question":"Can I get a refund for last month?","contactId":"con_m3k9e7b2p1zz0c"} |
| message.created | A message was added to a conversation, by the visitor or the agent. | {"id":"msg_m3k9f2a2c1d2e3","conversationId":"cnv_m3k9f2a1x8qw4t","role":"agent","body":"Open Billing, then Invoices, and choose Export.","unresolved":false,"contactId":"con_m3k9e7b2p1zz0c"} |
| feedback.created | Someone rated an answer, a conversation or an article (`kind` says which). | {"kind":"message","messageId":"msg_m3k9f2a2c1d2e3","conversationId":"cnv_m3k9f2a1x8qw4t","value":"helpful","comment":null,"contactId":"con_m3k9e7b2p1zz0c"} |
| gap.created | A question the docs do not answer was logged for the first time. | {"id":"gap_m3k9f3aa01bb02","question":"Do you support SAML single sign-on?","conversationId":"cnv_m3k9f2a1x8qw4t"} |
| roadmap.idea | Someone suggested a roadmap idea. | {"id":"rmp_m3k9f4cc03dd04","title":"Bulk export","body":null,"contactId":"con_m3k9e7b2p1zz0c"} |
| survey.response | Someone answered a survey question. A multi-question survey sends one per answer, with the same `sessionId`. | {"id":"srv_m3k9f5ee05ff06","surveyId":"nps-q3","sessionId":"m3k9f5a1x7qk2v9d0e","questionId":"q1","kind":"nps","score":9,"choice":null,"choices":null,"comment":"Fast answers.","contactId":"con_m3k9e7b2p1zz0c"} |
| changelog.published | A changelog entry was published. | {"id":"chg_m3k9f6gg07hh08","version":"v2.14.0","title":"Dark mode everywhere","summary":"The dashboard and the widget follow your system theme.","tags":["new"],"publishedAt":"2026-09-22T10:00:00.000Z"} |
| article.published | An article went live in the help center after a sync. | {"slug":"billing/exporting-invoices","title":"Exporting invoices","collection":"billing","description":"Download a PDF of any invoice."} |
| form.submitted | Someone submitted a form and it was accepted. `trusted` says whether it passed every anti-abuse check. | {"id":"fsb_m3k9f7ii09jj10","formId":"newsletter","formName":"Newsletter","formType":"newsletter","formVersion":3,"variant":"a","placement":"inline","submittedAt":"2026-09-22T10:05:00.000Z","contactId":"con_m3k9e7b2p1zz0c","email":"ada@example.com","name":"Ada","fields":{"email":"ada@example.com","first_name":"Ada","consent":true},"attributes":{"first_name":"Ada"},"consent":{"state":"granted","text":"Email me the monthly update."},"trusted":true,"verdict":{"turnstile":"off","honeypot":false,"fillMs":8420,"tooFast":false,"rateLimited":false,"disposable":false,"blockedDomain":false,"blockedIp":false,"mx":"ok","duplicate":false,"trusted":true,"reasons":[]},"page":{"url":"https://acme.example/blog/launch","path":"/blog/launch"},"referrer":"https://news.example/","utm":{"source":"newsletter","campaign":"launch"},"giveaway":null} |
| giveaway.entered | Someone entered a giveaway for the first time. | {"entryId":"gve_m3k9f8kk11ll12","formId":"giveaway","submissionId":"fsb_m3k9f7ii09jj10","contactId":"con_m3k9e7b2p1zz0c","email":"ada@example.com","entries":1,"referralCode":"k7qmw2xa","referredBy":"gve_m3k9f8aa01bb02","trusted":true} |
| webhook.test | Only when someone sends a test delivery. | {"message":"This is a test delivery from HelpWell."} |

The same values as JSON:

```json
[
  {
    "event": "conversation.created",
    "when": "A visitor started a new conversation.",
    "example data": "{\"conversationId\":\"cnv_m3k9f2a1x8qw4t\",\"contactId\":\"con_m3k9e7b2p1zz0c\",\"pageUrl\":\"/billing\"}"
  },
  {
    "event": "conversation.unresolved",
    "when": "The agent could not answer from the docs.",
    "example data": "{\"conversationId\":\"cnv_m3k9f2a1x8qw4t\",\"messageId\":\"msg_m3k9f2a2c1d2e3\",\"question\":\"Can I get a refund for last month?\",\"contactId\":\"con_m3k9e7b2p1zz0c\"}"
  },
  {
    "event": "message.created",
    "when": "A message was added to a conversation, by the visitor or the agent.",
    "example data": "{\"id\":\"msg_m3k9f2a2c1d2e3\",\"conversationId\":\"cnv_m3k9f2a1x8qw4t\",\"role\":\"agent\",\"body\":\"Open Billing, then Invoices, and choose Export.\",\"unresolved\":false,\"contactId\":\"con_m3k9e7b2p1zz0c\"}"
  },
  {
    "event": "feedback.created",
    "when": "Someone rated an answer, a conversation or an article (`kind` says which).",
    "example data": "{\"kind\":\"message\",\"messageId\":\"msg_m3k9f2a2c1d2e3\",\"conversationId\":\"cnv_m3k9f2a1x8qw4t\",\"value\":\"helpful\",\"comment\":null,\"contactId\":\"con_m3k9e7b2p1zz0c\"}"
  },
  {
    "event": "gap.created",
    "when": "A question the docs do not answer was logged for the first time.",
    "example data": "{\"id\":\"gap_m3k9f3aa01bb02\",\"question\":\"Do you support SAML single sign-on?\",\"conversationId\":\"cnv_m3k9f2a1x8qw4t\"}"
  },
  {
    "event": "roadmap.idea",
    "when": "Someone suggested a roadmap idea.",
    "example data": "{\"id\":\"rmp_m3k9f4cc03dd04\",\"title\":\"Bulk export\",\"body\":null,\"contactId\":\"con_m3k9e7b2p1zz0c\"}"
  },
  {
    "event": "survey.response",
    "when": "Someone answered a survey question. A multi-question survey sends one per answer, with the same `sessionId`.",
    "example data": "{\"id\":\"srv_m3k9f5ee05ff06\",\"surveyId\":\"nps-q3\",\"sessionId\":\"m3k9f5a1x7qk2v9d0e\",\"questionId\":\"q1\",\"kind\":\"nps\",\"score\":9,\"choice\":null,\"choices\":null,\"comment\":\"Fast answers.\",\"contactId\":\"con_m3k9e7b2p1zz0c\"}"
  },
  {
    "event": "changelog.published",
    "when": "A changelog entry was published.",
    "example data": "{\"id\":\"chg_m3k9f6gg07hh08\",\"version\":\"v2.14.0\",\"title\":\"Dark mode everywhere\",\"summary\":\"The dashboard and the widget follow your system theme.\",\"tags\":[\"new\"],\"publishedAt\":\"2026-09-22T10:00:00.000Z\"}"
  },
  {
    "event": "article.published",
    "when": "An article went live in the help center after a sync.",
    "example data": "{\"slug\":\"billing/exporting-invoices\",\"title\":\"Exporting invoices\",\"collection\":\"billing\",\"description\":\"Download a PDF of any invoice.\"}"
  },
  {
    "event": "form.submitted",
    "when": "Someone submitted a form and it was accepted. `trusted` says whether it passed every anti-abuse check.",
    "example data": "{\"id\":\"fsb_m3k9f7ii09jj10\",\"formId\":\"newsletter\",\"formName\":\"Newsletter\",\"formType\":\"newsletter\",\"formVersion\":3,\"variant\":\"a\",\"placement\":\"inline\",\"submittedAt\":\"2026-09-22T10:05:00.000Z\",\"contactId\":\"con_m3k9e7b2p1zz0c\",\"email\":\"ada@example.com\",\"name\":\"Ada\",\"fields\":{\"email\":\"ada@example.com\",\"first_name\":\"Ada\",\"consent\":true},\"attributes\":{\"first_name\":\"Ada\"},\"consent\":{\"state\":\"granted\",\"text\":\"Email me the monthly update.\"},\"trusted\":true,\"verdict\":{\"turnstile\":\"off\",\"honeypot\":false,\"fillMs\":8420,\"tooFast\":false,\"rateLimited\":false,\"disposable\":false,\"blockedDomain\":false,\"blockedIp\":false,\"mx\":\"ok\",\"duplicate\":false,\"trusted\":true,\"reasons\":[]},\"page\":{\"url\":\"https://acme.example/blog/launch\",\"path\":\"/blog/launch\"},\"referrer\":\"https://news.example/\",\"utm\":{\"source\":\"newsletter\",\"campaign\":\"launch\"},\"giveaway\":null}"
  },
  {
    "event": "giveaway.entered",
    "when": "Someone entered a giveaway for the first time.",
    "example data": "{\"entryId\":\"gve_m3k9f8kk11ll12\",\"formId\":\"giveaway\",\"submissionId\":\"fsb_m3k9f7ii09jj10\",\"contactId\":\"con_m3k9e7b2p1zz0c\",\"email\":\"ada@example.com\",\"entries\":1,\"referralCode\":\"k7qmw2xa\",\"referredBy\":\"gve_m3k9f8aa01bb02\",\"trusted\":true}"
  },
  {
    "event": "webhook.test",
    "when": "Only when someone sends a test delivery.",
    "example data": "{\"message\":\"This is a test delivery from HelpWell.\"}"
  }
]
```

## Use exactly as written

The signature check, in TypeScript (Next.js route handler shown):

```ts
import { verifySignature } from '@helpwell/core';

export async function POST(request: Request) {
  const body = await request.text();
  const ok = await verifySignature(
    process.env.HELPWELL_WEBHOOK_SECRET ?? '',
    body,
    request.headers.get('x-helpwell-signature'),
  );
  if (!ok) return new Response('bad signature', { status: 401 });

  const { event, data } = JSON.parse(body) as { event: string; data: Record<string, unknown> };
  const delivery = request.headers.get('x-helpwell-delivery');
  // if (await alreadyHandled(delivery)) return new Response('ok');
  switch (event) {
    case 'conversation.unresolved':
      // data.question is what the docs could not answer
      break;
    default:
      break;
  }
  return new Response('ok');
}
```

## Rules

- Never ask me to paste a password, API key, token or other secret into this chat. Never print, log, screenshot, commit or save secrets in files. With my authorization and secure tool access, transfer a key directly from its provider into the intended masked setting or secret manager; otherwise tell me exactly where to paste it myself.
- Only add or change what these instructions list. Do not delete or edit anything else. If something already there conflicts with these instructions, stop and ask me.
- Use the values exactly as given. Do not shorten, reformat or "correct" them.
- If a step fails, tell me the exact error message instead of guessing a workaround.
- Never log the webhook secret or the signature header.
- Do not disable the signature check, even temporarily for testing.

## Check your work

1. A test delivery shows "Delivered" under Recent deliveries on the dashboard's Webhooks page.
2. A request with a wrong x-helpwell-signature gets 401.
3. Sending the same delivery twice is handled once.

## When you are done

Tell me the endpoint path, the events it handles, where the secret is read from, and the result of the test delivery.
````
<!-- /generated:prompt:webhooks -->

</details>
