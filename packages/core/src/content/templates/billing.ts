import type { ArticleTemplate } from './index.js';

export const billingTemplates: ArticleTemplate[] = [
  {
    id: 'billing-faq',
    name: 'Billing and plans FAQ',
    family: 'Billing and plans FAQ',
    category: 'Billing and plans',
    summary:
      'The billing questions every product gets, grouped and answered: plans, payment, invoices, trials, refunds and taxes.',
    bestFor: ['subscription products', 'self-serve SaaS', 'finance teams'],
    title: 'Billing and plans: common questions',
    description: 'Plans, payments, invoices, trials, refunds and taxes.',
    collection: 'Billing',
    body: `Answers to the billing questions we hear most. Everything here is managed in **Settings → Billing**, which Owners and Billing admins can open.

## Plans

:::details What plans are there?
[TODO: list each plan with its price and the one thing that sets it apart, or link to the pricing page.]
:::

:::details How is my bill worked out?
You pay for your plan, plus any extra seats or add-ons you have switched on. The next invoice, with every line, is shown under **Settings → Billing → Upcoming invoice**.
:::

:::details What counts as a seat?
Anyone who can sign in to your workspace, whatever their role. People who were invited but have not accepted yet do not count.
:::

## Paying

:::details Which payment methods do you take?
[TODO: e.g. Visa, Mastercard, American Express, and bank transfer for annual plans.]
:::

:::details When am I charged?
On the same day each month, or each year on annual plans, counted from the day you subscribed. Adding seats mid-month charges only for the days left.
:::

:::details What happens if a payment fails?
We email the Owner and retry over the next [TODO: number] days. Your workspace keeps working during that time. Update your card in **Settings → Billing → Payment method** and we retry straight away.
:::

## Invoices and taxes

:::details Where are my invoices?
Under **Settings → Billing → Invoices**. Each one can be downloaded as a PDF.
:::

:::details Can I add our VAT or tax number?
Yes. Add it under **Settings → Billing → Billing details**. It shows on every invoice from then on. [TODO: say whether tax is charged and how, or remove this line.]
:::

## Trials and refunds

:::details How does the trial work?
[TODO: trial length, whether a card is needed, and what happens when it ends.]
:::

:::details Can I get a refund?
[TODO: your refund policy, in plain words, with any time limit.]
:::

> [!TIP]
> Not here? Write to [TODO: billing email] with your workspace name. A person on our billing team answers.
`,
  },
  {
    id: 'billing-faq-table',
    name: 'Billing and plans FAQ, plan comparison',
    family: 'Billing and plans FAQ',
    category: 'Billing and plans',
    summary:
      'Plans side by side in a table, followed by the handful of questions people ask while choosing one.',
    bestFor: ['tiered pricing', 'upgrade decisions', 'sales-assisted plans'],
    title: 'Compare {{brand.name}} plans',
    description: 'What each plan includes, side by side, and how to choose.',
    collection: 'Billing',
    body: `Every plan includes the core of {{brand.name}}. The higher plans add room for bigger teams and the controls larger companies ask for.

| | Starter | Growth | Enterprise |
|---|---|---|---|
| **Price** | [TODO: price] | [TODO: price] | Talk to us |
| **Seats included** | 3 | 10 | Unlimited |
| **Projects** | 10 | Unlimited | Unlimited |
| **Integrations** | 3 | All | All |
| **Single sign-on** | No | No | Yes |
| **Audit log** | 30 days | 1 year | Unlimited |
| **Support** | Email | Email and chat | Named contact |

## Which plan is right for me?

- **Starter** suits small teams trying {{brand.name}} on one or two projects.
- **Growth** suits teams using it every day across the company.
- **Enterprise** suits companies that need single sign-on, security reviews or a contract.

## Questions people ask while choosing

:::details Can I switch plans later?
Yes, at any time, from **Settings → Billing → Change plan**. Upgrades start straight away; downgrades start at the next billing date. See [Cancel or change your plan](#).
:::

:::details Is there a discount for paying yearly?
[TODO: the annual discount, or that there is none.]
:::

:::details Do you offer discounts for nonprofits or education?
[TODO: yes or no, and how to apply.]
:::
`,
  },
  {
    id: 'cancel-change-plan',
    name: 'Cancel or change your plan',
    family: 'Cancel or change your plan',
    category: 'Billing and plans',
    summary:
      'Upgrading, downgrading and cancelling, with exactly what happens to billing and data in each case.',
    bestFor: [
      'subscription products',
      'reducing churn tickets',
      'compliance with clear cancellation',
    ],
    title: 'Cancel or change your plan',
    description: 'Upgrade, downgrade or cancel, and what happens to your bill and your data.',
    collection: 'Billing',
    body: `You can change or cancel your plan yourself at any time from **Settings → Billing**. Only Owners and Billing admins see that page.

## Change your plan

:::steps
### Open Billing
Go to **Settings → Billing** and choose **Change plan**.

### Pick the new plan
Each plan shows what you gain or lose compared with the one you are on.

### Confirm
Check the price shown and choose **Confirm change**.
:::

| Change | Takes effect | Billing |
|---|---|---|
| Upgrade | Straight away | You pay the difference for the rest of this period |
| Downgrade | At the next billing date | The new, lower price from then on |
| Monthly to yearly | Straight away | Credit for unused days goes toward the year |

> [!NOTE]
> Downgrading to a plan with fewer seats? Remove people first, or the change waits until you do. The page tells you how many to remove.

## Cancel

:::steps
### Open Billing
Go to **Settings → Billing** and choose **Cancel plan** at the bottom.

### Tell us why, if you like
One question, optional. It helps us more than you would think.

### Confirm
Choose **Cancel plan**. You get an email confirming the date it ends.
:::

## What happens after you cancel

- Everything keeps working until the end of the period you paid for.
- After that, the workspace becomes read-only for [TODO: number] days, so you can export anything you need.
- Then the workspace and its data are deleted. See [Data export and deletion](#).

:::details Can I undo a cancellation?
Yes, until the end of your paid period: choose **Resume plan** in **Settings → Billing**. Nothing is lost.
:::

:::details Do I get a refund when I cancel?
[TODO: your refund policy for cancellations.]
:::
`,
  },
  {
    id: 'upgrade-page',
    name: 'Upgrade page',
    family: 'Upgrade page',
    category: 'Billing and plans',
    summary:
      'An article for a feature on a higher plan: what it does, which plan has it, and how to try or upgrade, without a hard sell.',
    bestFor: ['paid features', 'in-app upgrade links', 'trial users'],
    title: 'Get single sign-on with the Enterprise plan',
    description: 'What single sign-on gives you, which plan includes it, and how to switch it on.',
    collection: 'Billing',
    body: `Single sign-on lets your team sign in to {{brand.name}} with your company's identity provider, so access is managed in one place and removed the moment someone leaves. It is part of the Enterprise plan.

## What you get

| | Without single sign-on | With it |
|---|---|---|
| Signing in | A password for {{brand.name}} | Your company account |
| Someone leaves | Remove them in {{brand.name}} too | Removed everywhere at once |
| New starters | Invited one by one | Can join when they first sign in |
| Two-step sign-in | Set per person | Enforced by your provider |

Works with Okta, Microsoft Entra ID, Google Workspace and any SAML 2.0 provider.

## Is it worth it for us?

It usually is once you have more than about 25 people, or as soon as a security review asks for it. Below that, two-step sign-in for everyone covers most of the risk.

## Try it or upgrade

:::steps
### See the plan
Go to **Settings → Billing → Change plan** to see the Enterprise price for your team size.

### Ask for a trial if you want one
[TODO: say whether a trial of the feature is possible and how to ask.]

### Upgrade
Choose **Upgrade**. Single sign-on appears under **Settings → Security** straight away.
:::

> [!NOTE]
> Not the account owner? You will see **Ask the owner** instead of **Upgrade**: it sends them this page.
`,
  },
];
