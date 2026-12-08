import type { ArticleTemplate } from './index.js';

export const updateTemplates: ArticleTemplate[] = [
  {
    id: 'release-notes',
    name: 'Release notes and changelog entry',
    family: 'Release notes and changelog entry',
    category: 'Product updates',
    summary:
      "Release notes for a version or a month: the headline change first, then new, improved and fixed, each in the reader's terms.",
    bestFor: ['monthly releases', 'versioned apps', 'SaaS changelogs'],
    title: 'What is new in {{brand.name}}: [TODO: month and year]',
    description: 'Scheduled reports, faster search, and 14 fixes.',
    collection: 'Product updates',
    body: `This month's headline: **scheduled reports**. Pick a saved report, choose when it goes out and who gets it, and {{brand.name}} emails it for you. Below that, faster search and a round of fixes.

## New

### Scheduled reports
Send any saved report by email every day, week or month. Open a report and choose **Schedule**. [How to schedule a report](#)

### Comments on files
Leave a comment on a specific page of a PDF or a spot on an image. Everyone who can see the file sees the comment.

## Improved

- **Search is about three times faster** in large workspaces, and now matches words inside attachments.
- **Bulk edit** works on up to 500 items at once, up from 100.
- **The mobile app** remembers which tab you were on when you come back to it.

## Fixed

- Due dates set near midnight no longer show on the wrong day in some time zones.
- Exports keep line breaks inside comments.
- The **Invite** button no longer stays greyed out after an invitation is cancelled.

> [!NOTE]
> Changes reach every workspace over a few days. If you do not see something yet, it is on its way: there is nothing to switch on.

:::details Do any of these change the API?
No. The API changes this month are listed in the [developer changelog](#).
:::

[TODO: Link each item to the article that explains it, and keep the headline change to two sentences.]
`,
  },
  {
    id: 'changelog-entry',
    name: 'Release notes and changelog entry, single change',
    family: 'Release notes and changelog entry',
    category: 'Product updates',
    summary:
      'One change on its own: what changed, who it affects, what to do (if anything) and when it happens.',
    bestFor: ['breaking changes', 'API deprecations', 'pricing or policy changes'],
    title: 'Change: API keys now expire after a year',
    description: 'From [TODO: date], new API keys expire 12 months after they are created.',
    collection: 'Product updates',
    body: `From **[TODO: date]**, new API keys expire 12 months after they are created. Keys you already have are not affected until you replace them.

| | |
|---|---|
| **Who it affects** | Admins who create API keys |
| **What you need to do** | Nothing today. Rotate keys before they expire. |
| **When** | Keys created from [TODO: date] |

## Why we are making this change

Old keys are the most common way access leaks: a key made for a test three years ago, still working, in a script nobody remembers. Expiry means a forgotten key stops working on its own.

## What happens as a key gets close to expiring

1. 30 days before, the admin who created it gets an email, and the key shows **Expires soon** in **Settings → API keys**.
2. 7 days before, a second email.
3. On the day, the key stops working, and requests with it get \`401 unauthorized\`.

> [!TIP]
> Rotating a key takes a minute: create a new one, swap it in, then revoke the old one. See [Authentication and API keys](#).

:::details Can I make a key that never expires?
[TODO: yes, on which plans and how, or no.]
:::
`,
  },
];
