import type { ArticleTemplate } from './index.js';

export const integrationTemplates: ArticleTemplate[] = [
  {
    id: 'integration-setup',
    name: 'Integration setup guide',
    family: 'Integration setup guide',
    category: 'Integrations',
    summary:
      'Connecting another tool with one click and an approval screen: what syncs, setup steps, settings and how to disconnect.',
    bestFor: ['SaaS integrations', 'OAuth apps', 'marketplace listings'],
    title: 'Connect Slack to {{brand.name}}',
    description: 'Get updates in Slack channels and act on them without leaving Slack.',
    collection: 'Integrations',
    body: `Connect Slack and {{brand.name}} posts updates to the channels you choose. Your team can reply and act on them from Slack.

## What it does

| In Slack you can | Notes |
|---|---|
| Get a message when something changes | You pick which changes, per channel |
| Reply from the thread | Replies are saved in {{brand.name}} |
| Use \`/{{brand.name}}\` commands | Search and create without switching apps |

## Before you start

- You need the Admin role in {{brand.name}}.
- In Slack, you need permission to install apps. On many workspaces only Slack admins have it; if you do not, Slack asks an admin to approve.

## Connect it

:::steps
### Open Integrations
In {{brand.name}}, go to **Settings → Integrations** and find **Slack**.

### Choose Connect
Slack opens in a new tab and shows what {{brand.name}} is asking to do.

### Pick your workspace and allow
Check the workspace in the top right is the right one, then choose **Allow**.

### Choose channels
Back in {{brand.name}}, pick a channel for each kind of update. Private channels need {{brand.name}} invited first: type \`/invite @{{brand.name}}\` in the channel.
:::

> [!TIP]
> Start with one channel for everything, then split it once you see which updates people act on.

## Settings

| Setting | What it does |
|---|---|
| **Channel per update type** | Send different updates to different channels |
| **Quiet hours** | Hold messages overnight and send a summary in the morning |
| **Mention the owner** | @mention whoever owns the item, when they are in Slack |

## Disconnect

Go to **Settings → Integrations → Slack** and choose **Disconnect**. Messages already in Slack stay there. To remove the app from Slack as well, open Slack's **Manage apps** page and remove it there.

:::details Which Slack permissions does it ask for, and why?
[TODO: list each permission and why it is needed: security reviewers ask for this.]
:::
`,
  },
  {
    id: 'integration-setup-api-key',
    name: 'Integration setup guide, API key',
    family: 'Integration setup guide',
    category: 'Integrations',
    summary:
      'Connecting a tool by pasting a key from it: where to find the key, the access it needs, testing and troubleshooting.',
    bestFor: ['developer integrations', 'email and payment providers', 'data warehouses'],
    title: 'Connect your payment provider',
    description: 'Paste a restricted key so {{brand.name}} can read customers and subscriptions.',
    collection: 'Integrations',
    body: `Connecting your payment provider lets {{brand.name}} show each customer's plan and payment status next to everything else you know about them. {{brand.name}} only reads: it never charges, refunds or changes anything.

## What you need

- The Admin role in {{brand.name}}.
- Access to your payment provider's developer settings, to create a key.

## Create a restricted key

Always use a restricted key with read access only, rather than your secret key.

:::steps
### Open your provider's API keys page
In the payment provider's dashboard, go to **Developers → API keys** and choose **Create restricted key**.

### Give it read access only
Set **Customers**, **Subscriptions** and **Invoices** to **Read**. Leave everything else at **None**.

### Name and create it
Call it "{{brand.name}} (read only)", so anyone looking later knows what it is for. Copy the key.
:::

## Paste it into {{brand.name}}

:::steps
### Open the integration
Go to **Settings → Integrations → Payments** and choose **Connect**.

### Paste the key
Paste it into **Restricted key** and choose **Test and save**. {{brand.name}} reads one customer to check the key works, and tells you if a permission is missing.
:::

> [!NOTE]
> Keys are encrypted when saved, and never shown again in {{brand.name}}. To change one, paste a new key over it.

## If the test fails

| Message | What to do |
|---|---|
| "This key cannot read subscriptions" | Edit the key in your provider and set **Subscriptions** to **Read** |
| "This is a test-mode key" | Create the key with test mode switched off |
| "The key was not recognised" | Copy it again: it is easy to miss the last characters |

## Disconnect

Choose **Disconnect** under **Settings → Integrations → Payments**, then delete the key in your provider so it cannot be used again.

[TODO: say how often data syncs, and how far back the first sync goes.]
`,
  },
  {
    id: 'migration-guide',
    name: 'Migration guide from another tool',
    family: 'Migration guide from another tool',
    category: 'Integrations',
    summary:
      'Moving from a competitor: what transfers and what does not, export and import steps, a cutover plan and checks afterwards.',
    bestFor: ['switching customers', 'sales teams', 'importers'],
    title: 'Move to {{brand.name}} from [TODO: the other tool]',
    description:
      'What comes across, how to import it, and how to switch over without losing anything.',
    collection: 'Getting started',
    body: `Most teams move to {{brand.name}} from [TODO: the other tool] in an afternoon. This guide shows what transfers, how to import it, and how to switch without a gap.

## What comes across

| From [TODO: the other tool] | In {{brand.name}} | Comes across |
|---|---|---|
| Users | Team members | Yes, invited again by email |
| Projects | Projects | Yes, with their history |
| Comments | Comments | Yes, with authors and dates |
| Attachments | Files | Yes, up to [TODO: size] each |
| Automations | Rules | No, set them up again (see below) |
| Custom fields | Fields | Yes, matched by name |

## Plan the move

:::steps
### Pick a quiet day
Choose a day with little activity. The import itself is usually done within an hour.

### Tell your team
Let everyone know the date, and that anything changed in the old tool after the export will not come across.

### Do a trial import
Import into a test workspace first. Check a handful of projects you know well, then delete the test workspace.
:::

## Export from [TODO: the other tool]

1. In [TODO: the other tool], open **[TODO: Settings → Export]**.
2. Choose **Export everything** as CSV or JSON.
3. Wait for the email with the download link, and download the file.

## Import into {{brand.name}}

:::steps
### Open Import
Go to **Settings → Import** and choose **[TODO: the other tool]**.

### Upload the export
Drop in the file. {{brand.name}} shows what it found before anything is imported.

### Match the fields
Check each of the old tool's fields is matched to the right field here. Unmatched fields are kept as notes.

### Import
Choose **Import**. You get an email when it finishes, with a summary of anything it skipped and why.
:::

> [!IMPORTANT]
> The import never sends emails to your customers or teammates. Invitations go out only when you choose **Invite** afterwards.

## Check it worked

- The number of projects matches the old tool.
- Open the five projects you use most and check their latest comments.
- Spot-check one attachment per project type.

## Rebuild automations

Automations do not transfer, because the two tools trigger them differently. Most take a few minutes each in **Settings → Rules**. Start with the ones your team would notice first if they stopped.

:::details Can you do the migration for us?
[TODO: whether you offer assisted migration, on which plans, and how to ask.]
:::
`,
  },
];
