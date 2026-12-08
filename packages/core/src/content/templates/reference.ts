import type { ArticleTemplate } from './index.js';

export const referenceTemplates: ArticleTemplate[] = [
  {
    id: 'glossary',
    name: 'Glossary',
    family: 'Glossary',
    category: 'Reference',
    summary:
      "The product's own words defined in one place, alphabetically, each with a link to where it is explained in full.",
    bestFor: ['products with their own vocabulary', 'new customers', 'AI agent grounding'],
    title: '{{brand.name}} glossary',
    description: 'The words we use in {{brand.name}}, and what each one means.',
    collection: 'Reference',
    body: `The words used across {{brand.name}} and this help center, in alphabetical order. If a word you see in the app is missing here, tell us and we will add it.

> [!TIP]
> Each term has its own link. Point to one from any article with the term's name after a #, such as #workspace.

## Often confused

| These two | The difference |
|---|---|
| Archive and delete | Archived projects are hidden and can come back; deleted ones cannot |
| Owner and Admin | Both manage settings; only the Owner manages billing and can delete the workspace |
| Member and seat | A member is a person; a seat is what your plan pays for one |

## A to D

### Activity
The list of everything that happened in a project, newest first. Open it from the clock icon on any project.

### Admin
A role that can change settings, integrations and other people's roles. See [Team roles and permissions](#).

### Archive
To hide a project without deleting it. Archived projects can be restored at any time.

### Dashboard
A page of charts built from saved reports, shared with your team.

## E to P

### Integration
A connection to another tool, set up in **Settings → Integrations**.

### Member
A role that can do the work but not change settings.

### Project
A container for related work, with its own people, files and activity.

## R to Z

### Saved report
A report with its filters stored, so it can be opened again, scheduled or added to a dashboard.

### Seat
One person who can sign in to your workspace. Your plan includes a number of seats.

### Workspace
Your company's home in {{brand.name}}: its people, projects, settings and billing.

[TODO: add your own terms. Keep each definition to one or two sentences, and link to the article that explains it.]
`,
  },
  {
    id: 'faq-page',
    name: 'FAQ page',
    family: 'FAQ page',
    category: 'Reference',
    summary:
      'A page of the questions people ask before and just after signing up, each answered in two or three sentences.',
    bestFor: ['new products', 'pre-sales questions', 'AI agent answers'],
    title: 'Frequently asked questions',
    description:
      'Quick answers about {{brand.name}}: what it does, who it is for and how it works.',
    collection: 'Reference',
    body: `Quick answers to the questions we hear most. Each one links to the full article when there is more to say.

:::details What is {{brand.name}}?
[TODO: one or two sentences, in the words a customer would use to describe it to a colleague.]
:::

:::details Who is it for?
[TODO: the teams and company sizes it suits best, and who it is not for.]
:::

:::details How long does it take to set up?
Most teams are up and running in under an hour. The [getting started guide](#) walks you through it.
:::

:::details Can I try it before I pay?
[TODO: trial or free plan details.]
:::

:::details Does it work with the tools we already use?
It connects with [TODO: the most used integrations], and the API lets you connect anything else. See [Integrations](#).
:::

:::details Is my data safe?
Data is encrypted in transit and at rest, and access is limited and logged. See [How {{brand.name}} handles your data](#).
:::

:::details Can I cancel at any time?
Yes, from **Settings → Billing**, with no call needed. See [Cancel or change your plan](#).
:::

:::details How do I get help?
Ask in the chat on any page of this help center, or write to [TODO: support email].
:::

> [!TIP]
> Your question is not here? Ask it in the chat. The questions people ask most are added to this page.
`,
  },
  {
    id: 'faq-page-by-topic',
    name: 'FAQ page, grouped by topic',
    family: 'FAQ page',
    category: 'Reference',
    summary:
      'A longer FAQ in sections with short answers inline, for products where questions span setup, use, billing and security.',
    bestFor: ['mature products', 'large help centers', 'replacing a support macro list'],
    title: 'Questions and answers',
    description: 'Short answers, grouped by topic, with links to the full articles.',
    collection: 'Reference',
    body: `Short answers to common questions, grouped by topic. Use your browser's find (Ctrl+F or Cmd+F) to jump to a word.

## Setting up

**Can more than one person set up the workspace?**
Yes. Invite another Admin first, and you can work on the settings together.

**Can I import from a spreadsheet?**
Yes, from **Settings → Import**. Download the sample file to see the columns we expect.

## Everyday use

**Can I undo a change?**
Most changes can be undone with **Ctrl+Z** or **Cmd+Z** straight after. Every project's **Activity** also shows earlier versions to restore.

**Is there a mobile app?**
Yes, for iPhone and Android. It does everything the web app does except change settings.

## Billing

**Do you charge per person?**
[TODO: how pricing works, in one sentence.]

**Where do I find invoices?**
In **Settings → Billing → Invoices**.

## Security

:::details Do you support two-step sign-in?
Yes, for everyone, and admins can require it. See [Account and security settings](#).
:::

:::details Where is my data stored?
[TODO: region.] See [How {{brand.name}} handles your data](#).
:::

> [!TIP]
> Did not find it? Ask in the chat on this page. If the answer is not written down yet, we add it here.
`,
  },
  {
    id: 'keyboard-shortcuts',
    name: 'Keyboard shortcuts',
    family: 'Keyboard shortcuts',
    category: 'Reference',
    summary: 'Every shortcut in tables grouped by task, with macOS and Windows keys side by side.',
    bestFor: ['productivity apps', 'power users', 'desktop apps'],
    title: 'Keyboard shortcuts',
    description: 'Every shortcut in {{brand.name}}, for macOS and Windows.',
    collection: 'Reference',
    body: `Press **?** anywhere in {{brand.name}} to see these shortcuts on screen. On macOS use **Cmd**; on Windows and Linux use **Ctrl**.

## Everywhere

| Do this | macOS | Windows and Linux |
|---|---|---|
| Search or jump to anything | Cmd+K | Ctrl+K |
| Create something new | C | C |
| Show all shortcuts | ? | ? |
| Go back | Cmd+[ | Alt+Left |
| Close a panel | Esc | Esc |

## Lists

| Do this | macOS | Windows and Linux |
|---|---|---|
| Move down / up | J / K | J / K |
| Open the selected item | Enter | Enter |
| Select | X | X |
| Select everything | Cmd+A | Ctrl+A |

## Writing

| Do this | macOS | Windows and Linux |
|---|---|---|
| Bold | Cmd+B | Ctrl+B |
| Italic | Cmd+I | Ctrl+I |
| Add a link | Cmd+K (with text selected) | Ctrl+K (with text selected) |
| Send or save | Cmd+Enter | Ctrl+Enter |

> [!TIP]
> Single-letter shortcuts are off while you are typing in a field, so they never get in the way. Press **Esc** to leave the field first.

[TODO: add the shortcuts specific to your product, and remove any above it does not have.]
`,
  },
];
