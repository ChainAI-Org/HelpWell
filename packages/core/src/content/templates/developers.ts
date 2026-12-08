import type { ArticleTemplate } from './index.js';

export const developerTemplates: ArticleTemplate[] = [
  {
    id: 'quickstart-developers',
    name: 'Quickstart for developers',
    family: 'Quickstart for developers',
    category: 'Developers',
    summary:
      'From no key to a first successful API call in five minutes, with the same request in curl, JavaScript and Python.',
    bestFor: ['APIs', 'developer tools', 'platforms'],
    title: 'Quickstart: your first {{brand.name}} API call',
    description: 'Create a key, make a request and read the response in five minutes.',
    collection: 'Developers',
    body: `This quickstart takes you from nothing to a working request against the {{brand.name}} API. You will create a key, list your projects, and create one.

| | |
|---|---|
| **Base URL** | [TODO: https://api.example.com/v1] |
| **Format** | JSON in, JSON out |
| **Auth** | A bearer token in the \`Authorization\` header |

:::steps
### Create an API key
In {{brand.name}}, open **Settings → API keys** and choose **Create key**. Give it a name that says where it will run, such as "Local development", and copy it. It is shown once.

> [!WARNING]
> Treat the key like a password. Keep it in an environment variable, never in code you commit.

### Save it as an environment variable
\`\`\`bash
export API_KEY="paste-your-key-here"
\`\`\`

### List your projects
:::tabs
== curl
\`\`\`bash
curl https://api.example.com/v1/projects \\
  -H "Authorization: Bearer $API_KEY"
\`\`\`
== JavaScript
\`\`\`js
const response = await fetch('https://api.example.com/v1/projects', {
  headers: { Authorization: \`Bearer \${process.env.API_KEY}\` },
});
const { data } = await response.json();
console.log(data);
\`\`\`
== Python
\`\`\`python
import os, requests

response = requests.get(
    "https://api.example.com/v1/projects",
    headers={"Authorization": f"Bearer {os.environ['API_KEY']}"},
)
print(response.json()["data"])
\`\`\`
:::

### Create a project
\`\`\`bash
curl https://api.example.com/v1/projects \\
  -H "Authorization: Bearer $API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"name": "Website relaunch"}'
\`\`\`
:::

## What a response looks like

\`\`\`json
{
  "data": {
    "id": "prj_8f2k1x",
    "name": "Website relaunch",
    "created_at": "2026-10-25T09:30:00Z"
  }
}
\`\`\`

Every object has an \`id\` with a prefix that says what it is (\`prj_\` for projects), and every time is UTC in ISO 8601.

## Next steps

- [Authentication and API keys](#): scopes, rotation and test keys
- [Webhooks guide](#): hear about changes instead of polling
- [Error code reference](#): what each error means and what to do
`,
  },
  {
    id: 'quickstart-developers-curl',
    name: 'Quickstart for developers, curl only',
    family: 'Quickstart for developers',
    category: 'Developers',
    summary:
      'A language-neutral quickstart in plain HTTP, for APIs used from many stacks or tried first from a terminal.',
    bestFor: ['REST APIs', 'internal tools', 'no SDK yet'],
    title: 'Try the {{brand.name}} API from your terminal',
    description: 'Three curl commands: list, create and delete.',
    collection: 'Developers',
    body: `You only need a terminal and an API key to try the {{brand.name}} API. Each command below is complete: copy it, run it, and compare what you get with the response shown.

> [!NOTE] Before you start
> Create a key in **Settings → API keys** and run \`export API_KEY="your-key"\` in the terminal you will use.

## 1. List what you have

\`\`\`bash
curl -s https://api.example.com/v1/projects \\
  -H "Authorization: Bearer $API_KEY"
\`\`\`

You get \`{"data": [...], "has_more": false}\`. An empty list is fine on a new account.

## 2. Create something

\`\`\`bash
curl -s https://api.example.com/v1/projects \\
  -H "Authorization: Bearer $API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"name": "API test"}'
\`\`\`

The response is the new project. Copy its \`id\` for the next step.

## 3. Delete it again

\`\`\`bash
curl -s -X DELETE https://api.example.com/v1/projects/prj_8f2k1x \\
  -H "Authorization: Bearer $API_KEY"
\`\`\`

A \`204\` with no body means it is gone.

## If a command fails

| You see | It means | Do this |
|---|---|---|
| \`401\` | The key is missing or wrong | Check \`echo $API_KEY\` prints your key |
| \`403\` | The key cannot do this | Give the key the scope it needs in **Settings → API keys** |
| \`429\` | Too many requests | Wait the seconds in the \`Retry-After\` header |

See the [Error code reference](#) for the full list.
`,
  },
  {
    id: 'api-reference',
    name: 'API reference page',
    family: 'API reference page',
    category: 'Developers',
    summary:
      'A reference page for one API resource: its object, every endpoint, parameters in tables and real example responses.',
    bestFor: ['REST APIs', 'public APIs', 'partner APIs'],
    title: 'Projects API',
    description:
      'The project object and the endpoints that list, create, update and delete projects.',
    collection: 'API reference',
    body: `Projects hold your team's work. Use these endpoints to list, create, update and delete them.

| Method | Endpoint | What it does |
|---|---|---|
| \`GET\` | \`/v1/projects\` | List projects |
| \`POST\` | \`/v1/projects\` | Create a project |
| \`GET\` | \`/v1/projects/{id}\` | Get one project |
| \`PATCH\` | \`/v1/projects/{id}\` | Update a project |
| \`DELETE\` | \`/v1/projects/{id}\` | Delete a project |

## The project object

| Field | Type | Description |
|---|---|---|
| \`id\` | string | Starts with \`prj_\`. Never changes. |
| \`name\` | string | Up to 120 characters. |
| \`status\` | string | \`active\` or \`archived\`. |
| \`owner_id\` | string | The user who owns it. |
| \`created_at\` | string | ISO 8601, UTC. |

\`\`\`json
{
  "id": "prj_8f2k1x",
  "name": "Website relaunch",
  "status": "active",
  "owner_id": "usr_31ab9c",
  "created_at": "2026-10-25T09:30:00Z"
}
\`\`\`

## List projects

\`GET /v1/projects\`

| Parameter | In | Type | Description |
|---|---|---|---|
| \`status\` | query | string | Only \`active\` or \`archived\` projects. |
| \`limit\` | query | integer | 1 to 100. Default 20. |
| \`cursor\` | query | string | The \`next_cursor\` from the previous page. |

\`\`\`bash
curl "https://api.example.com/v1/projects?limit=2" \\
  -H "Authorization: Bearer $API_KEY"
\`\`\`

\`\`\`json
{
  "data": [{ "id": "prj_8f2k1x", "name": "Website relaunch", "status": "active" }],
  "next_cursor": "c_2"
}
\`\`\`

## Create a project

\`POST /v1/projects\`

| Field | Required | Type | Description |
|---|---|---|---|
| \`name\` | Yes | string | Up to 120 characters. |
| \`owner_id\` | No | string | Defaults to the key's user. |

Returns \`201\` with the new project.

## Update a project

\`PATCH /v1/projects/{id}\`. Send only the fields you are changing. Returns the updated project.

## Delete a project

\`DELETE /v1/projects/{id}\`. Returns \`204\`. [TODO: say whether deleted projects can be restored, and for how long.]

## Errors

| Status | Code | When |
|---|---|---|
| 400 | \`invalid_request\` | A field is missing or the wrong type |
| 404 | \`not_found\` | No project has that id |
| 409 | \`conflict\` | The project was changed since you read it |

> [!TIP]
> Every error has a \`message\` written for people and a \`code\` written for code. Branch on the code; show the message.
`,
  },
  {
    id: 'api-reference-endpoint',
    name: 'API reference page, single endpoint',
    family: 'API reference page',
    category: 'Developers',
    summary:
      'One endpoint on its own page, for endpoints with enough options, side effects or edge cases to need room.',
    bestFor: ['complex endpoints', 'batch operations', 'search APIs'],
    title: 'Search records',
    description: 'POST /v1/search: filter, sort and page through records.',
    collection: 'API reference',
    body: `\`POST /v1/search\` finds records by any combination of filters, sorted the way you ask, a page at a time.

\`\`\`bash
curl https://api.example.com/v1/search \\
  -H "Authorization: Bearer $API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "filters": [{ "field": "status", "op": "eq", "value": "open" }],
    "sort": [{ "field": "updated_at", "direction": "desc" }],
    "limit": 25
  }'
\`\`\`

## Request body

| Field | Required | Type | Description |
|---|---|---|---|
| \`filters\` | No | array | Every filter must match. Empty matches everything. |
| \`sort\` | No | array | Applied in order. Default newest first. |
| \`limit\` | No | integer | 1 to 100. Default 25. |
| \`cursor\` | No | string | From \`next_cursor\` in the last response. |

### Filter operators

| \`op\` | Meaning | Example value |
|---|---|---|
| \`eq\` | Equals | \`"open"\` |
| \`in\` | Any of | \`["open", "pending"]\` |
| \`gt\`, \`lt\` | After, before (dates) or more, less (numbers) | \`"2026-10-01"\` |
| \`contains\` | Text contains, any case | \`"refund"\` |

## Response

\`\`\`json
{
  "data": [{ "id": "rec_19x", "status": "open", "updated_at": "2026-10-24T17:02:11Z" }],
  "next_cursor": "c_25",
  "total_estimate": 1240
}
\`\`\`

\`total_estimate\` is exact up to [TODO: number] and rounded above it.

## Limits

- Up to 20 filters per request.
- [TODO: requests per minute] search requests per minute per key.
- Results reflect changes within a few seconds, not instantly.

:::details Why does the same search return different totals?
Records changed between the two requests. Use the cursor to page through one consistent view of the results.
:::
`,
  },
  {
    id: 'authentication-api-keys',
    name: 'Authentication and API keys',
    family: 'Authentication and API keys',
    category: 'Developers',
    summary:
      'How to create, scope, store, rotate and revoke API keys, and how requests are authenticated.',
    bestFor: ['APIs', 'integrations', 'security reviews'],
    title: 'Authentication and API keys',
    description: 'Create keys, give them only the access they need, and rotate them safely.',
    collection: 'Developers',
    body: `Every request to the {{brand.name}} API carries an API key. A key belongs to your workspace, has the scopes you give it, and works until you revoke it.

## Send the key with every request

\`\`\`bash
curl https://api.example.com/v1/projects \\
  -H "Authorization: Bearer $API_KEY"
\`\`\`

Requests without a key, or with a revoked one, get \`401 unauthorized\`.

## Create a key

:::steps
### Open API keys
Go to **Settings → API keys**. You need the Admin role.

### Choose Create key
Name it after where it will run, such as "Billing sync (production)". You will thank yourself when it is time to rotate it.

### Pick its scopes
Give it only what it needs. A key that only reads cannot be used to change or delete anything if it leaks.

### Copy it
The key is shown once. Store it in your secret manager or hosting provider's environment variables.
:::

## Scopes

| Scope | Lets the key |
|---|---|
| \`read\` | Read every resource |
| \`write\` | Create and update, but not delete |
| \`delete\` | Delete resources |
| \`admin\` | Manage users, keys and settings |

## Test and live keys

[TODO: say whether you have separate test keys or a sandbox, and how they differ from live keys.]

## Rotate a key without downtime

1. Create a new key with the same scopes.
2. Deploy it alongside the old one, and switch your code to the new key.
3. Check **Last used** on the old key stops changing.
4. Revoke the old key.

> [!CAUTION]
> Revoking a key takes effect immediately. Anything still using it starts failing on its next request.

## If a key leaks

Revoke it straight away in **Settings → API keys**, then create a replacement. The audit log under **Settings → Audit log** shows every request the key made, so you can check what it was used for.
`,
  },
  {
    id: 'webhooks-guide',
    name: 'Webhooks guide',
    family: 'Webhooks guide',
    category: 'Developers',
    summary:
      'How to receive events: adding an endpoint, the payload, verifying signatures, retries and testing locally.',
    bestFor: ['APIs', 'integrations', 'event-driven apps'],
    title: 'Webhooks: get notified when things change',
    description: 'Receive events at your own URL, verify them, and handle retries.',
    collection: 'Developers',
    body: `A webhook sends an HTTP POST to your server the moment something happens in {{brand.name}}, so you do not have to poll the API.

## Add an endpoint

:::steps
### Open Webhooks
Go to **Settings → Webhooks** and choose **Add endpoint**.

### Enter your URL
It must be HTTPS and reachable from the internet, such as \`https://example.com/webhooks/incoming\`.

### Pick the events
Choose only the events you handle. You can add more later.

### Copy the signing secret
You need it to check that requests really come from {{brand.name}}.
:::

## Events

| Event | Sent when |
|---|---|
| \`project.created\` | A project is created |
| \`project.updated\` | Any field on a project changes |
| \`project.deleted\` | A project is deleted |
| [TODO: event] | [TODO: when] |

## The payload

\`\`\`json
{
  "id": "evt_7c1q0d",
  "type": "project.updated",
  "created_at": "2026-10-25T09:31:02Z",
  "data": { "id": "prj_8f2k1x", "name": "Website relaunch v2" }
}
\`\`\`

## Verify the signature

Each request has a \`Signature\` header: an HMAC-SHA256 of the raw body, made with your signing secret. Compute it yourself and compare before trusting the payload.

\`\`\`js
import { createHmac, timingSafeEqual } from 'node:crypto';

function isGenuine(rawBody, header, secret) {
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  return header.length === expected.length &&
    timingSafeEqual(Buffer.from(header), Buffer.from(expected));
}
\`\`\`

> [!IMPORTANT]
> Use the raw request body, before any JSON parsing. Parsing and re-serialising changes the bytes, and the signature will not match.

## Respond fast, retry safely

- Return any \`2xx\` within 10 seconds. Do slow work after you respond.
- Failed deliveries are retried with backoff for [TODO: how long].
- The same event can arrive twice. Store each event \`id\` and skip ones you have seen.

## Test it locally

Expose your local server with a tunnel such as ngrok or Cloudflare Tunnel, add the tunnel URL as an endpoint, and choose **Send test event**. Recent deliveries, with their status codes and bodies, are listed under each endpoint.
`,
  },
  {
    id: 'sdk-installation',
    name: 'SDK installation guide',
    family: 'SDK installation guide',
    category: 'Developers',
    summary:
      'Installing and configuring an SDK in each supported language, with versions, configuration options and upgrade notes.',
    bestFor: ['APIs with SDKs', 'mobile SDKs', 'client libraries'],
    title: 'Install the {{brand.name}} SDK',
    description: 'Install, configure and make your first call in JavaScript, Python or Go.',
    collection: 'Developers',
    body: `The official SDKs wrap the {{brand.name}} API with types, retries and pagination built in. Pick your language.

| Language | Package | Minimum version |
|---|---|---|
| JavaScript / TypeScript | [TODO: npm package name] | Node 20 |
| Python | [TODO: PyPI package name] | Python 3.10 |
| Go | [TODO: module path] | Go 1.22 |

## Install and make a first call

:::tabs
== JavaScript
\`\`\`bash
npm install your-sdk
\`\`\`

\`\`\`ts
import { Client } from 'your-sdk';

const client = new Client({ apiKey: process.env.API_KEY });
const projects = await client.projects.list({ limit: 10 });
\`\`\`
== Python
\`\`\`bash
pip install your-sdk
\`\`\`

\`\`\`python
from your_sdk import Client

client = Client(api_key=os.environ["API_KEY"])
projects = client.projects.list(limit=10)
\`\`\`
== Go
\`\`\`bash
go get example.com/your-sdk
\`\`\`

\`\`\`go
client := sdk.NewClient(os.Getenv("API_KEY"))
projects, err := client.Projects.List(ctx, &sdk.ListParams{Limit: 10})
\`\`\`
:::

## Configuration

| Option | Default | What it does |
|---|---|---|
| \`apiKey\` | none | Required. Your API key. |
| \`baseUrl\` | \`https://api.example.com/v1\` | Point at another region or a mock server. |
| \`timeout\` | 30 seconds | Per request. |
| \`maxRetries\` | 2 | Retries on network errors, \`429\` and \`5xx\`. |

> [!TIP]
> The SDK reads \`API_KEY\` from the environment when you do not pass one, so the same code runs locally and in production.

## Upgrading

The SDKs follow semantic versioning. A major version can change method names, and its release notes list each change with the code to replace it. Minor and patch versions never break your code.

:::details Can I use the SDK in a browser?
No. It needs your secret API key, which must never reach a browser. Call your own server, and let it call {{brand.name}}.
:::
`,
  },
  {
    id: 'error-code-reference',
    name: 'Error code reference',
    family: 'Error code reference',
    category: 'Developers',
    summary:
      'Every error code in one table, with what causes it and exactly what to do, plus the error format and retry rules.',
    bestFor: ['APIs', 'apps with numbered errors', 'support teams'],
    title: 'Error codes',
    description: 'What each error means and what to do about it.',
    collection: 'Developers',
    body: `Every error from {{brand.name}} has the same shape: an HTTP status, a stable \`code\` your code can branch on, and a \`message\` for people.

\`\`\`json
{
  "error": {
    "code": "rate_limited",
    "message": "Too many requests. Try again in 12 seconds.",
    "request_id": "req_5Jd02"
  }
}
\`\`\`

Include the \`request_id\` when you contact support: it lets us find the exact request.

## Client errors

| Status | Code | What it means | What to do |
|---|---|---|---|
| 400 | \`invalid_request\` | A field is missing, or has the wrong type | Read \`message\`: it names the field |
| 401 | \`unauthorized\` | No API key, or a revoked one | Check the \`Authorization\` header |
| 403 | \`forbidden\` | The key lacks the scope for this | Add the scope, or use another key |
| 404 | \`not_found\` | Nothing has that id, or the key cannot see it | Check the id and the workspace |
| 409 | \`conflict\` | Someone changed it since you read it | Read it again, then retry your change |
| 422 | \`limit_reached\` | Your plan's limit for this is used up | Upgrade, or remove something first |
| 429 | \`rate_limited\` | Too many requests | Wait the \`Retry-After\` seconds |

## Server errors

| Status | Code | What it means | What to do |
|---|---|---|---|
| 500 | \`internal_error\` | Something failed on our side | Retry with backoff; tell us if it persists |
| 503 | \`unavailable\` | Down for a moment, or under maintenance | Retry with backoff; check the [status page](#) |

## Which errors to retry

> [!TIP]
> Retry \`429\`, \`500\` and \`503\`, waiting longer each time: 1, 2, 4, then 8 seconds. Never retry a \`4xx\` other than \`429\` unchanged: it will fail the same way again.

[TODO: list any product-specific error codes here, in the same four columns.]
`,
  },
  {
    id: 'self-hosting-guide',
    name: 'Self-hosting guide',
    family: 'Self-hosting guide',
    category: 'Developers',
    summary:
      'Running the product on your own infrastructure: requirements, install with Docker, configuration, upgrades and backups.',
    bestFor: ['open source products', 'on-premise editions', 'regulated industries'],
    title: 'Self-host {{brand.name}}',
    description: 'Run {{brand.name}} on your own servers with Docker, and keep it up to date.',
    collection: 'Self-hosting',
    body: `You can run {{brand.name}} on your own infrastructure. This guide covers a single-server install with Docker, which suits teams of up to a few hundred people.

## Requirements

| | Minimum | Recommended |
|---|---|---|
| CPU | 2 cores | 4 cores |
| Memory | 4 GB | 8 GB |
| Disk | 20 GB SSD | 100 GB SSD |
| Database | PostgreSQL 15 | PostgreSQL 16, managed |
| Software | Docker 24 and Docker Compose | Same |

## Install

:::steps
### Get the files
\`\`\`bash
git clone [TODO: repository URL] && cd [TODO: folder]
cp .env.example .env
\`\`\`

### Set the required configuration
Edit \`.env\`. At a minimum set \`DATABASE_URL\`, \`PUBLIC_URL\` and \`SECRET_KEY\`. Generate the secret with \`openssl rand -hex 32\`.

### Start it
\`\`\`bash
docker compose up -d
\`\`\`

### Create the first admin
\`\`\`bash
docker compose exec app [TODO: the create-admin command]
\`\`\`
Then open your \`PUBLIC_URL\` and sign in.
:::

## Configuration

| Variable | Required | Description |
|---|---|---|
| \`DATABASE_URL\` | Yes | PostgreSQL connection string |
| \`PUBLIC_URL\` | Yes | The address people open, with https:// |
| \`SECRET_KEY\` | Yes | Signs sessions. Changing it signs everyone out. |
| \`SMTP_URL\` | No | For password resets and invitations |
| \`STORAGE_PATH\` | No | Where uploads are kept. Default \`/data\`. |

> [!WARNING]
> Put {{brand.name}} behind HTTPS before anyone signs in. A reverse proxy such as Caddy or nginx with a Let's Encrypt certificate is the simplest way.

## Upgrade

\`\`\`bash
git pull
docker compose pull
docker compose up -d
\`\`\`

Database changes run on start. Read the [release notes](#) before a major version: they list anything you need to do by hand.

## Back up

Back up two things: the database (\`pg_dump\` on a schedule, kept off the server) and \`STORAGE_PATH\`. Test a restore on a spare machine at least once, before you need it.

:::details Can I run it on Kubernetes?
[TODO: yes or no, and a link to the chart or manifests if yes.]
:::
`,
  },
];
