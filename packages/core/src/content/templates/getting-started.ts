import type { ArticleTemplate } from './index.js';

export const gettingStartedTemplates: ArticleTemplate[] = [
  {
    id: 'getting-started-guide',
    name: 'Getting started guide',
    family: 'Getting started guide',
    category: 'Getting started',
    summary:
      'The first article a new customer reads: what the product does, the one setup path that works, and where to go next.',
    bestFor: ['SaaS', 'B2B apps', 'new products'],
    title: 'Get started with {{brand.name}}',
    description: 'Set up your workspace, finish your first project and invite your team.',
    collection: 'Getting started',
    body: `{{brand.name}} helps your team [TODO: the one outcome customers buy it for]. This guide takes you from a new account to your first finished project in about 15 minutes.

> [!NOTE] Before you start
> You need the Owner or Admin role. If someone else created your account, ask them to invite you as an Admin first.

## What you will set up

| Step | What it gives you | Time |
|---|---|---|
| Create your workspace | A home for your team and its settings | 2 min |
| Import your data | Your existing work, so you are not starting from nothing | 5 min |
| Finish your first project | A real result to judge {{brand.name}} by | 5 min |
| Invite your team | Everyone working in one place | 3 min |

## Set up your account

:::steps
### Create your workspace
Sign in and choose **Create workspace**. Use your company name: teammates see it when they join, and you can change it later in **Settings → General**.

### Import your data
Open **Settings → Import** and pick where your data lives now. Most teams start with a spreadsheet: download the sample file, paste your rows in, and upload it. Large imports run in the background, so you can keep going.

### Finish your first project
Go to **Projects** and choose **New project**. Pick a real piece of work rather than a test one, so you can judge the result honestly.

> [!TIP]
> Not sure where to start? Pick something small that is due this week. You will see every part of {{brand.name}} in under an hour.

### Invite your team
Open **Settings → Team** and choose **Invite**. Enter one email address per line and pick a role for each person. Invitations expire after [TODO: number] days.
:::

## Check that it worked

You are set up when:

- your imported data shows under **Projects**,
- your first project has at least one finished task, and
- at least one teammate has accepted their invitation.

If something is missing, see [Troubleshooting](#) or ask us from **Help** in the app.

## Next steps

- [Set up notifications](#) so the right people hear about changes
- [Connect your other tools](#) from **Settings → Integrations**
- [Learn the keyboard shortcuts](#) that save the most time
`,
  },
  {
    id: 'getting-started-five-minutes',
    name: 'Getting started guide, five minutes',
    family: 'Getting started guide',
    category: 'Getting started',
    summary:
      'A short, three-step start for products people can use the moment they sign up, with everything optional moved to the end.',
    bestFor: ['self-serve products', 'free trials', 'mobile apps'],
    title: 'Start using {{brand.name}} in five minutes',
    description: 'Three steps to your first result, and what to set up later.',
    collection: 'Getting started',
    body: `Three steps and about five minutes: that is all it takes to have your first project running in {{brand.name}}. Everything else can wait until you need it.

:::steps
### Sign in
Open {{brand.name}} and sign in with your work email or Google account. There is nothing to install.

### Create your first project
Choose **New project** in the top right, give it a name you will recognise, and choose **Create**.

### Add your first three tasks
Type each task and press **Enter**. Drag one onto a teammate's name to hand it over, or onto a date to schedule it.
:::

> [!TIP]
> On your phone? Everything above works in the mobile app too, and your work syncs between them as you go.

## Set up later

These make {{brand.name}} more useful once you are using it every day:

- **Invite your team** from **Settings → Team**, so work is shared rather than forwarded.
- **Turn on notifications** in **Settings → Notifications**, so you hear about changes without checking.
- **Connect your other tools** from **Settings → Integrations**. [TODO: the two most used integrations] are where most teams start.

## Need a hand?

Ask in the chat on this page, or write to [TODO: support email]. We answer within [TODO: response time] on working days.
`,
  },
  {
    id: 'getting-started-by-role',
    name: 'Getting started guide, by role',
    family: 'Getting started guide',
    category: 'Getting started',
    summary:
      'One getting started article with a tab for each kind of user, so admins, everyday users and developers each see only their own first steps.',
    bestFor: ['team products', 'products with admins and members', 'platforms'],
    title: 'Get started with {{brand.name}}: pick your role',
    description: 'First steps for admins, team members and developers.',
    collection: 'Getting started',
    body: `People use {{brand.name}} in different ways. Choose the tab that matches what you will do, and follow only those steps.

:::tabs
== I set it up for my team
You are the admin: you create the workspace, connect your tools and decide who can do what.

:::steps
### Create the workspace
Sign up and choose **Create workspace**.

### Connect your tools
Open **Settings → Integrations** and connect the tool your team already lives in, such as Slack or Google Workspace.

### Decide who can do what
Open **Settings → Team → Roles**. Most teams give everyone the Member role and keep Admin for two or three people. See [Team roles and permissions](#).

### Invite people
Choose **Invite** and add your team. They get an email with a link that expires in [TODO: number] days.
:::

== I was invited
Someone on your team has already set up {{brand.name}}. You only need to join and learn the one screen you will use most.

:::steps
### Accept the invitation
Open the email from {{brand.name}} and choose **Join**. Use the address the invitation was sent to.

### Set up your profile
Add your name and photo in **Settings → Profile**, so teammates know who did what.

### Find your work
Open **My work** in the left sidebar. Everything assigned to you is there, with the most urgent first.
:::

== I am a developer
You will connect {{brand.name}} to your own code through the API.

:::steps
### Create an API key
Open **Settings → API keys** and choose **Create key**. Copy it straight away: it is shown once.

### Make your first request
Follow the [Quickstart for developers](#). It takes about five minutes.

### Listen for events
Set up a webhook so your app hears about changes as they happen. See the [Webhooks guide](#).
:::
:::

> [!NOTE]
> Not sure which role you have? Open **Settings → Profile**. Your role is under your name.

## Everyone: what to read next

- [Keyboard shortcuts](#)
- [Account and security settings](#)
`,
  },
  {
    id: 'onboarding-checklist',
    name: 'Onboarding checklist',
    family: 'Onboarding checklist',
    category: 'Getting started',
    summary:
      'A week-one rollout plan for the person bringing a team onto the product, with an owner and a finish line for each item.',
    bestFor: ['B2B SaaS', 'team rollouts', 'customer success teams'],
    title: 'Your {{brand.name}} onboarding checklist',
    description: 'Everything to do in your first week, in order, with who usually does it.',
    collection: 'Getting started',
    body: `Rolling {{brand.name}} out to a team goes best in a set order: settings first, a small pilot, then everyone. Work through this list over your first week. Each item says who usually does it and how you know it is done.

## Day 1: set up

| Do this | Usually done by | Done when |
|---|---|---|
| Create the workspace and add your logo | Admin | Your logo shows in the top left |
| Turn on two-step sign-in for admins | Admin | Every admin has it on in **Settings → Security** |
| Connect the tool your team uses most | Admin | Its data shows in {{brand.name}} |
| Decide on roles | Admin | You have a list of who gets Admin |

## Days 2 and 3: pilot with a few people

| Do this | Usually done by | Done when |
|---|---|---|
| Invite 3 to 5 pilot users | Admin | They have accepted |
| Each pilot user finishes one real piece of work | Pilot users | It shows in **Activity** |
| Collect what confused them | Admin | You have a short list of questions |

> [!TIP]
> Turn the pilot's questions into a short internal page before inviting everyone. The same questions come back from every team.

## Days 4 and 5: everyone

| Do this | Usually done by | Done when |
|---|---|---|
| Invite the rest of the team | Admin | Everyone has accepted |
| Share where to get help | Admin | The team knows to use **Help** in the app |
| Retire the tool {{brand.name}} replaces | Admin | Nobody has opened it for a week |

## After the first week

:::details How do we know the rollout worked?
Look at **Reports → Usage** after two weeks. A healthy rollout has most invited people active every week, and fewer questions each week than the one before.
:::

:::details What if people keep using the old tool?
Usually something they relied on is missing or hard to find. Ask for the one task they still do there, and search this help center for it before deciding it is a gap.
:::

:::details Can we get help with a larger rollout?
[TODO: whether you offer onboarding help, on which plans, and how to ask for it.]
:::
`,
  },
];
