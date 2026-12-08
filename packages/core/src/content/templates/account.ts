import type { ArticleTemplate } from './index.js';

export const accountTemplates: ArticleTemplate[] = [
  {
    id: 'account-security-settings',
    name: 'Account and security settings',
    family: 'Account and security settings',
    category: 'Account and security',
    summary:
      'Profile, password, two-step sign-in, sessions and workspace-wide security controls, each with where to find it.',
    bestFor: ['any product with accounts', 'security-conscious customers', 'IT admins'],
    title: 'Account and security settings',
    description:
      'Change your password, turn on two-step sign-in and control where you are signed in.',
    collection: 'Account and security',
    body: `Your own settings are under **Settings → Profile** and **Settings → Security**. Workspace-wide controls, for admins, are at the end of this article.

## Your account

| To do this | Go to |
|---|---|
| Change your name or photo | **Settings → Profile** |
| Change your email address | **Settings → Profile → Email**. We send a link to the new address to confirm it. |
| Change your password | **Settings → Security → Password** |
| Choose your language and time zone | **Settings → Profile → Preferences** |

## Turn on two-step sign-in

Two-step sign-in asks for a code from your phone as well as your password, so a stolen password is not enough to get in.

:::steps
### Open Security
Go to **Settings → Security** and choose **Turn on two-step sign-in**.

### Scan the code
Scan the QR code with an authenticator app such as 1Password, Google Authenticator or Microsoft Authenticator.

### Enter the code
Type the six-digit code the app shows, and choose **Turn on**.

### Save your recovery codes
Download or print them and keep them somewhere safe. Each one works once, if you lose your phone.
:::

> [!IMPORTANT]
> Without your phone or a recovery code, an admin has to reset two-step sign-in for you, and support cannot do it on your behalf.

## Where you are signed in

**Settings → Security → Sessions** lists every device signed in to your account, with its location and last activity. Choose **Sign out** next to any you do not recognise, or **Sign out everywhere else**.

## For admins: workspace security

| Control | Where | What it does |
|---|---|---|
| Require two-step sign-in | **Settings → Security → Workspace** | Everyone must turn it on at their next sign-in |
| Session length | Same page | How long until people have to sign in again |
| Allowed email domains | Same page | Only people with these addresses can join |
| Audit log | **Settings → Audit log** | Who changed what, and when |

[TODO: add single sign-on, IP allow lists or other controls your product has, with the plans that include them.]
`,
  },
  {
    id: 'data-export-deletion',
    name: 'Data export and deletion',
    family: 'Data export and deletion',
    category: 'Account and security',
    summary:
      'How to export everything, delete an account or workspace, and what is kept afterwards and for how long.',
    bestFor: ['GDPR and CCPA requests', 'offboarding', 'trust pages'],
    title: 'Export or delete your data',
    description: 'Download everything in your workspace, or delete it for good.',
    collection: 'Account and security',
    body: `Your data is yours. You can download all of it at any time, and delete it whenever you choose.

## Export your data

:::steps
### Open Export
Go to **Settings → Data → Export**. Only Owners and Admins can export.

### Choose what to include
Pick **Everything**, or choose items. Exports include files, comments and history.

### Start the export
Choose **Start export**. Large workspaces take a while, so we email you a download link when it is ready. The link works for 7 days.
:::

| Format | What is in it |
|---|---|
| CSV | One file per type of record, for spreadsheets |
| JSON | Everything with its relationships, for moving to another tool |
| Files | Attachments, in folders named after their records |

## Delete your own account

Go to **Settings → Profile → Delete account**. Your work stays in the workspace, shown as from "Former member", so your team does not lose it.

## Delete the whole workspace

> [!CAUTION]
> Deleting a workspace deletes everything in it for everyone, and cannot be undone after the waiting period. Export first.

:::steps
### Open Data settings
Go to **Settings → Data → Delete workspace**. Only the Owner can do this.

### Confirm
Type the workspace name and choose **Delete workspace**. Every member gets an email.

### Change your mind within [TODO: number] days
Until then, the Owner can sign in and choose **Restore workspace**. After that, it is gone.
:::

## What we keep afterwards

| What | How long | Why |
|---|---|---|
| Backups that include your data | Up to [TODO: number] days | Backups age out on a schedule |
| Invoices and payment records | [TODO: number] years | Tax law requires it |
| Security logs | [TODO: number] days | To investigate abuse |

To ask for a copy of your personal data, or its deletion, write to [TODO: privacy email]. We reply within 30 days.
`,
  },
  {
    id: 'privacy-data-handling',
    name: 'Privacy and data handling',
    family: 'Privacy and data handling',
    category: 'Account and security',
    summary:
      'A plain-language article on what data the product collects, where it is stored, who can see it and which providers process it.',
    bestFor: ['security questionnaires', 'trust and compliance pages', 'regulated customers'],
    title: 'How {{brand.name}} handles your data',
    description: 'What we collect, where it is stored, who can see it, and the providers we use.',
    collection: 'Account and security',
    body: `This article explains in plain words what happens to the data you put into {{brand.name}}. The legal version is our [privacy policy](#); where the two differ, the policy wins.

## What we collect

| Data | Why | You can |
|---|---|---|
| Your name and email | To sign you in and send what you ask for | Change it in **Settings → Profile** |
| What you create | It is the product | Export or delete it at any time |
| How you use the app | To find what is slow or confusing | [TODO: opt out where, if you allow it] |
| Payment details | To bill you | They go straight to our payment provider; we never see full card numbers |

## Where it is stored

Your data is stored in [TODO: region and provider], encrypted at rest with AES-256 and in transit with TLS 1.2 or newer. Backups are encrypted the same way and kept for [TODO: number] days.

## Who can see it

- **Your team**, according to the roles you give them.
- **Our staff**, only when you ask for help and give permission, or to investigate abuse. Every access is logged.
- **Nobody else.** We do not sell data, and we do not use your content to train AI models.

## Providers that process data for us

| Provider | What for | Where |
|---|---|---|
| [TODO: hosting provider] | Hosting and storage | [TODO: region] |
| [TODO: email provider] | Sending email | [TODO: region] |
| [TODO: payment provider] | Billing | [TODO: region] |

We tell customers [TODO: number] days before adding a new provider.

## Your rights

You can ask for a copy of your personal data, have it corrected, or have it deleted. See [Data export and deletion](#), or write to [TODO: privacy email].

:::details Do you sign data processing agreements?
[TODO: yes or no, and how to get one.]
:::

:::details Are you certified?
[TODO: list certifications such as SOC 2 or ISO 27001, or say you are not yet.]
:::
`,
  },
  {
    id: 'team-roles-permissions',
    name: 'Team roles and permissions',
    family: 'Team roles and permissions',
    category: 'Account and security',
    summary:
      "Every role in one permissions table, how to change someone's role, and what happens when someone leaves.",
    bestFor: ['team products', 'admins', 'security reviews'],
    title: 'Team roles and permissions',
    description: 'What each role can do, and how to change who has which.',
    collection: 'Account and security',
    body: `Everyone in your workspace has one role. The role decides what they can see and change. You can change anyone's role at any time.

## What each role can do

| | Owner | Admin | Member | Viewer |
|---|---|---|---|---|
| See projects shared with them | Yes | Yes | Yes | Yes |
| Create and edit work | Yes | Yes | Yes | No |
| Invite people | Yes | Yes | [TODO: yes or no] | No |
| Change roles | Yes | Yes, except Owner | No | No |
| Manage integrations and settings | Yes | Yes | No | No |
| See and change billing | Yes | No | No | No |
| Delete the workspace | Yes | No | No | No |

> [!NOTE]
> Every workspace has exactly one Owner. To hand over ownership, the Owner opens **Settings → Team**, chooses **Make owner** next to someone, and becomes an Admin.

## Change someone's role

:::steps
### Open Team
Go to **Settings → Team**. You need to be an Owner or Admin.

### Find the person
Search by name or email.

### Pick the new role
Choose the role next to their name. The change applies straight away, even if they are signed in.
:::

## Which role should people have?

- **Admin** for the two or three people who look after settings and integrations.
- **Member** for everyone who does the work.
- **Viewer** for people who only need to follow along, such as stakeholders or clients. [TODO: say whether Viewers count as paid seats.]

## When someone leaves

Remove them from **Settings → Team → Remove**. They are signed out everywhere at once. Their work stays, and you can hand what they owned to someone else as you remove them.
`,
  },
];
