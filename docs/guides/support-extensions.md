# Support extensions

Plugging human support into HelpWell. See also the protocol in [support-extension.md](../support-extension.md).

[Back to the README](../../README.md)

## Support extensions

HelpWell answers visitors with its AI. It has no inbox, no human replies and
no email of its own. A **support extension** is how human support plugs in:
something that takes over a conversation when a visitor asks for a person,
mirrors every conversation so a team can see it, and shows the team's replies
in the widget.

- **In process**: an object implementing `SupportExtension` from
  `@helpwell/core/api`, passed as `createHelpWellHandler({ support })`.
- **Remote**: any service that implements the HTTP protocol in
  [docs/support-extension.md](../support-extension.md). Set
  `HELPWELL_SUPPORT_URL`, `HELPWELL_SUPPORT_PRODUCT` and
  `HELPWELL_SUPPORT_TOKEN` on the server, or run `npx helpwell link --url …
  --product …` (the token is never written to the config).

Either way HelpWell calls it through a fail-open layer: short timeouts, a
circuit breaker and a retry queue, so an extension that is down never breaks
the AI chat. A remote one that answers `429` is left alone for its
`Retry-After` (at most five minutes) and treated as down meanwhile. While one
is connected, the support email is not shown. Without
one, none of this exists and nothing in the UI mentions it.

<details>
<summary>Set this up with an AI assistant: connecting a remote support extension</summary>

`npx helpwell prompt link` and `helpwell link --prompt` print this with the URL
and product id you linked. It holds no token.

<!-- generated:prompt:link (do not edit: `pnpm readme` rewrites it from the code) -->
````md
You are helping me set up the remote support extension for my app's HelpWell server. Work through the steps in order. Do what you can yourself if you have access to the tools involved; otherwise tell me exactly what to click or type. Pause and tell me whenever a step needs something only I can do, like signing in or pasting a secret.

## Goal

HelpWell hands conversations to the connected support service when a visitor asks for a person, mirrors every conversation to it, and shows its replies in the widget. If the service is ever unreachable, the AI keeps answering as before.

## What you need to know

- HelpWell is mounted at /api/helpwell with createHelpWellHandler from @helpwell/core.
- When no `support` option is passed to createHelpWellHandler, it connects using the three environment variables HELPWELL_SUPPORT_URL, HELPWELL_SUPPORT_PRODUCT and HELPWELL_SUPPORT_TOKEN. All three must be set.
- The token is a secret. I set HELPWELL_SUPPORT_TOKEN myself, on the server only.
- The connection fails open: short timeouts, and a circuit breaker that skips the service for a minute after three failures, so it can never break the widget.

## Steps

1. Find where the server's environment variables are set (a .env file, the hosting provider's settings, or the deployment config).
2. Set HELPWELL_SUPPORT_URL and HELPWELL_SUPPORT_PRODUCT to the values below.
3. Tell me where to paste the token as HELPWELL_SUPPORT_TOKEN. Do not ask me for it.
4. Check that createHelpWellHandler is not already passed a `support` option. If it is, stop and ask me.
5. Restart or redeploy the server.
6. Run the connection check below on the server, where the token is set.

## Exact values

### Server environment variables

| Variable | Value |
| --- | --- |
| HELPWELL_SUPPORT_URL | https://YOUR-SERVICE.example.com/api |
| HELPWELL_SUPPORT_PRODUCT | YOUR-PRODUCT-ID |
| HELPWELL_SUPPORT_TOKEN | — |

The same values as JSON:

```json
[
  {
    "Variable": "HELPWELL_SUPPORT_URL",
    "Value": "https://YOUR-SERVICE.example.com/api"
  },
  {
    "Variable": "HELPWELL_SUPPORT_PRODUCT",
    "Value": "YOUR-PRODUCT-ID"
  },
  {
    "Variable": "HELPWELL_SUPPORT_TOKEN",
    "Value": null
  }
]
```

## Use exactly as written

Connection check. It prints 200; 401 means the token is wrong or was replaced, 404 that the URL or product id is wrong:

```bash
curl -s -o /dev/null -w "%{http_code}\n" -X POST "https://YOUR-SERVICE.example.com/api/bridge/YOUR-PRODUCT-ID/playbook" -H "Authorization: Bearer $HELPWELL_SUPPORT_TOKEN" -H "content-type: application/json" -d '{}'
```

Or, from the repo, with the token set in that shell:

```bash
npx helpwell link --status
```

## Rules

- Never ask me to paste a password, API key, token or other secret into this chat. Never print, log, screenshot, commit or save secrets in files. With my authorization and secure tool access, transfer a key directly from its provider into the intended masked setting or secret manager; otherwise tell me exactly where to paste it myself.
- Only add or change what these instructions list. Do not delete or edit anything else. If something already there conflicts with these instructions, stop and ask me.
- Use the values exactly as given. Do not shorten, reformat or "correct" them.
- If a step fails, tell me the exact error message instead of guessing a workaround.
- Keep HELPWELL_SUPPORT_TOKEN in the server environment only: never in browser code, the repository, helpwell.config.json or a log.
- Do not change or remove any other option passed to createHelpWellHandler.

## Check your work

1. The connection check prints 200.
2. GET /api/helpwell/config returns a "support" object with "human": true.
3. In the widget, ask a question and choose "Talk to a person": the conversation reaches the support service.

## When you are done

Tell me what you changed, what you could not do, and anything I still need to do myself.
````
<!-- /generated:prompt:link -->

</details>
