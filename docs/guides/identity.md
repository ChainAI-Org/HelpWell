# Telling HelpWell who someone is

Signed identity for people who are logged in to your app.

[Back to the README](../../README.md)

## Telling HelpWell who someone is

Sign a token on your server and hand it to the widget. The browser can never
claim to be someone else.

```ts
import { signIdentity } from '@helpwell/core';

const token = await signIdentity(
  { id: user.id, email: user.email, name: user.name, plan: user.plan },
  process.env.HELPWELL_IDENTITY_SECRET,
);
```

```js
helpwell('identify', token);
```

Anything extra you pass is an attribute: shown on the contact, offered to the
agent, and filterable in segments. Attributes **merge**: a later token sets
the keys it carries, a key set to `null` is removed, and a key it leaves out is
kept, so a page that signs a lighter token cannot erase what another page
said. `createdAt` (ISO 8601) is when they signed up to your app, and
`consent: 'granted' | 'denied'` is recorded with the time and "identify" as
its source. If you never call `identify`, the widget asks for an email before
the first message — configurable, and off by default.

<details>
<summary>Set this up with an AI assistant: signing identify tokens</summary>

With the exact algorithm and code for Node, Python, Ruby and PHP. The secret is
read from `HELPWELL_IDENTITY_SECRET`, never written into the prompt. The same
prompt is on the dashboard's Get set up page, and `npx helpwell prompt identity`
prints it.

<!-- generated:prompt:identity (do not edit: `pnpm readme` rewrites it from the code) -->
````md
You are helping me set up signed identify tokens, so HelpWell knows who is signed in to my product. Work through the steps in order. Do what you can yourself if you have access to the tools involved; otherwise tell me exactly what to click or type. Pause and tell me whenever a step needs something only I can do, like signing in or pasting a secret.

## Goal

My server signs a short-lived token for the signed-in person and hands it to the widget, and HelpWell verifies it, so conversations are tied to real accounts and nobody can pretend to be someone else.

## What you need to know

- The token is a JWT (RFC 7519) signed with HMAC-SHA256, "alg": "HS256", keyed with the UTF-8 bytes of the shared secret.
- The secret is in the environment variable HELPWELL_IDENTITY_SECRET, set to the same value on my app's server (which signs) and on the server that runs the HelpWell API at /api/helpwell (which verifies). If they are the same app, it is one variable.
- Required claim: "sub", my own user id as a string. Recommended: "iat" (now) and "exp" (at most 7 days later; HelpWell rejects expired tokens).
- Optional claims with a meaning: "email", "name", "avatarUrl", "createdAt" (when they signed up, ISO 8601), "consent" ("granted" or "denied"), "locale", "timezone". Any other claim becomes an attribute on the contact, e.g. "plan": "pro".
- Attributes merge: a claim that is present sets the value, a claim set to null removes it, and a claim left out is kept.
- The token reaches the widget either as data-token="…" on the loader script tag or through helpwell("identify", token) in the browser. On sign-out, call helpwell("reset").

## Steps

1. Tell me to generate a random secret myself (for example `openssl rand -hex 32` in a terminal) and paste it as HELPWELL_IDENTITY_SECRET into my env file and my host's environment settings. Do not ask me for it and do not generate it for me in this chat.
2. Find where my app knows who is signed in on the server (a session helper, current_user, request.user).
3. Add a function that signs the token for that person with the code below for my language. Sign on the server only.
4. Pass the token to the widget: render it into the loader tag as data-token, or expose it from an endpoint my front end calls after sign-in and hand it to helpwell("identify", token).
5. Call helpwell("reset") when someone signs out, so the next person on a shared computer starts fresh.

## Exact values

### Token

| field | value |
| --- | --- |
| header | {"alg":"HS256","typ":"JWT"} |
| sub | your user id, as a string (required) |
| iat / exp | issued now, expires within 7 days |
| email, name | optional, shown on the contact |
| anything else | optional, becomes an attribute |
| secret | the environment variable HELPWELL_IDENTITY_SECRET |

The same values as JSON:

```json
[
  {
    "field": "header",
    "value": "{\"alg\":\"HS256\",\"typ\":\"JWT\"}"
  },
  {
    "field": "sub",
    "value": "your user id, as a string (required)"
  },
  {
    "field": "iat / exp",
    "value": "issued now, expires within 7 days"
  },
  {
    "field": "email, name",
    "value": "optional, shown on the contact"
  },
  {
    "field": "anything else",
    "value": "optional, becomes an attribute"
  },
  {
    "field": "secret",
    "value": "the environment variable HELPWELL_IDENTITY_SECRET"
  }
]
```

## Use exactly as written

Node or TypeScript, with @helpwell/core:

```ts
import { signIdentity } from '@helpwell/core';

export function helpwellToken(user: { id: string | number; email?: string; name?: string }) {
  return signIdentity(
    { id: String(user.id), email: user.email, name: user.name },
    process.env.HELPWELL_IDENTITY_SECRET ?? '',
    { expiresIn: '7d' },
  );
}
```

Python, with PyJWT (pip install pyjwt):

```python
import os, time
import jwt

def helpwell_token(user):
    now = int(time.time())
    claims = {"sub": str(user.id), "email": user.email, "name": user.get_full_name(), "iat": now, "exp": now + 7 * 24 * 3600}
    return jwt.encode(claims, os.environ["HELPWELL_IDENTITY_SECRET"], algorithm="HS256")
```

Ruby, with the jwt gem (gem "jwt"):

```ruby
require "jwt"

def helpwell_token(user)
  now = Time.now.to_i
  claims = { sub: user.id.to_s, email: user.email, name: user.name, iat: now, exp: now + 7 * 24 * 3600 }
  JWT.encode(claims, ENV.fetch("HELPWELL_IDENTITY_SECRET"), "HS256")
end
```

PHP, with firebase/php-jwt (composer require firebase/php-jwt):

```php
use Firebase\JWT\JWT;

function helpwell_token($user): string {
    $now = time();
    $claims = ['sub' => (string) $user->id, 'email' => $user->email, 'name' => $user->name, 'iat' => $now, 'exp' => $now + 7 * 24 * 3600];
    return JWT::encode($claims, getenv('HELPWELL_IDENTITY_SECRET'), 'HS256');
}
```

## Rules

- Never ask me to paste a password, API key, token or other secret into this chat. Never print, log, screenshot, commit or save secrets in files. With my authorization and secure tool access, transfer a key directly from its provider into the intended masked setting or secret manager; otherwise tell me exactly where to paste it myself.
- Only add or change what these instructions list. Do not delete or edit anything else. If something already there conflicts with these instructions, stop and ask me.
- Use the values exactly as given. Do not shorten, reformat or "correct" them.
- If a step fails, tell me the exact error message instead of guessing a workaround.
- Never send HELPWELL_IDENTITY_SECRET to the browser, log it, commit it, or put it in this chat.
- Sign tokens only for the person the server has already authenticated. Never sign a user id the browser sent.
- Do not use any algorithm other than HS256; HelpWell rejects everything else.

## Check your work

1. Sign in to the app and open the widget. The HelpWell dashboard's Contacts page lists you as signed in, with your email.
2. A request to /api/helpwell/identify with a token signed by a different secret answers 401.
3. "Identify signed-in people" on the dashboard's Get set up page turns green.

## When you are done

Tell me where the token is signed, how it reaches the widget, where the secret is read from, and the result of the checks.
````
<!-- /generated:prompt:identity -->

</details>

Your server can describe people too, by your own user id, before they ever
open the widget. An id HelpWell has not seen becomes a contact:

```ts
import { HelpWellClient } from '@helpwell/sdk';

const helpwell = new HelpWellClient({ baseUrl, adminToken: process.env.HELPWELL_ADMIN_TOKEN });
await helpwell.contacts.update('usr_8412', { attributes: { seats: 4 }, tags: { add: ['beta'] } });
await helpwell.contacts.track('usr_8412', 'exported_csv', { rows: 120 });
```

That is `PATCH /admin/contacts/usr_8412` and `POST /admin/events` underneath.
Tracked events, from here or from `helpwell('track', …)` in the browser, are
listed and counted under `GET /admin/events`, and segments can use them.

People are matched on the `id` in the token and nothing else. An email address
is shown, searched and offered to the agent, but it never merges two contacts,
so a visitor who types someone else's address gets a fresh contact rather than
that person's history. When a user signs out, call `helpwell('reset')`: it
ends the session and drops the visitor cookie, so the next person on that
browser starts clean.
