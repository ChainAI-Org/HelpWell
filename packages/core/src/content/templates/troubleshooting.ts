import type { ArticleTemplate } from './index.js';

export const troubleshootingTemplates: ArticleTemplate[] = [
  {
    id: 'troubleshooting-article',
    name: 'Troubleshooting article',
    family: 'Troubleshooting article',
    category: 'Troubleshooting',
    summary:
      'One symptom, its likely causes from most to least common, and the fix for each, so readers stop at the first one that works.',
    bestFor: ['support deflection', 'common problems', 'AI agent answers'],
    title: 'Emails from {{brand.name}} are not arriving',
    description: 'Why notification and invitation emails go missing, and how to fix each cause.',
    collection: 'Troubleshooting',
    body: `If you or a teammate are not getting emails from {{brand.name}}, work through the causes below in order. They are sorted from most to least common, so most people are fixed by the second one.

| Cause | The tell |
|---|---|
| 1. Spam or another folder | Some emails arrive, others do not |
| 2. A company email filter | Nobody at your company gets them |
| 3. The notification is off | Only one kind of email is missing |
| 4. A wrong or bounced address | Nothing arrives, not even password resets |

## Quick check

Send yourself a test email from **Settings → Notifications → Send test email**. If it arrives, emails work and the problem is your notification settings (cause 3). If it does not, start at cause 1.

## 1. It went to spam or another folder

Search your mailbox for "{{brand.name}}", including **Spam**, **Junk**, **Promotions** and **Updates**. If you find it, mark it as not spam: future emails then go to your inbox.

## 2. Your company's email filter blocked it

Many companies filter incoming email before it reaches you. Ask your IT team to allow email from [TODO: the domain your emails come from].

> [!TIP]
> Send IT this article. It has everything they need.

## 3. The notification is switched off

Open **Settings → Notifications** and check the email column is ticked for the notifications you want. Each person sets their own: an admin cannot switch them on for you.

## 4. The address is wrong, or bounced before

Check your address under **Settings → Profile**. If an earlier email to it bounced, we stop sending to protect delivery for everyone. Choose **Resume email** next to the address to start again.

## Still not arriving?

Contact us from **Help** in the app and include:

- the email address that is not receiving,
- roughly when an email should have arrived, and
- which email it was, such as an invitation or a daily summary.
`,
  },
  {
    id: 'troubleshooting-checks',
    name: 'Troubleshooting article, step by step checks',
    family: 'Troubleshooting article',
    category: 'Troubleshooting',
    summary:
      'An ordered checklist for problems with many possible causes, where each check rules something out before the next.',
    bestFor: ['installs and connections', 'sync problems', 'technical products'],
    title: 'The sync stopped working',
    description: 'Six checks, in order, to find out why data stopped syncing.',
    collection: 'Troubleshooting',
    body: `Data that stopped syncing is almost always one of six things. Do these checks in order: each one rules out a cause, and the later ones assume the earlier ones passed.

:::steps
### Check the status page
Open [our status page](#). If there is an incident with syncing, it is on our side: you do not need to do anything, and syncs catch up on their own once it is fixed.

### Look at the last sync
Go to **Settings → Integrations** and open the integration. **Last synced** shows when it last worked, and **Last error**, when there is one, says why it stopped.

### Reconnect
Choose **Reconnect** and sign in to the other tool again. Connections expire when the password changes, when two-step sign-in is switched on, or when the person who connected it leaves.

### Check permissions in the other tool
The account that connected must still be able to see the data. If they were moved to another team or lost admin rights, the sync can only see what they can.

### Check for limits
If **Last error** mentions a limit, the other tool is refusing more requests for now. Syncs retry on their own; most catch up within an hour.

### Run a sync by hand
Choose **Sync now**. Watch the progress under **Activity**. If it fails, the error there is the one to send us.
:::

> [!NOTE]
> Syncing never deletes data in {{brand.name}} because it is missing in the other tool for a while. Nothing is lost while a sync is stopped.

## Send us the details

If all six checks pass and it still is not syncing, contact support with the integration's name, the **Last error** text, and the time you ran **Sync now**.

[TODO: add any check specific to your integrations here.]
`,
  },
  {
    id: 'troubleshooting-error-message',
    name: 'Troubleshooting article, one error message',
    family: 'Troubleshooting article',
    category: 'Troubleshooting',
    summary:
      'An article for one exact error message: the words people paste into search, what it means and how to clear it.',
    bestFor: ['error messages', 'search traffic', 'support macros'],
    title: '"Your session has expired" when saving',
    description: 'Why the message appears and how to save your work without losing it.',
    collection: 'Troubleshooting',
    body: `> [!CAUTION] The message
> "Your session has expired. Sign in again to continue."

This means {{brand.name}} signed you out while the page was open, usually after a long time away or a password change. Whatever you were typing is still on the page.

## Keep your work, then sign in

:::steps
### Copy what you typed
Select the text you were writing and copy it, so it is safe whatever happens next.

### Sign in in a new tab
Open {{brand.name}} in a new tab and sign in. Leave the old tab open.

### Go back and save
Return to the first tab and choose **Save** again. It now works, because the new tab renewed your session.
:::

## Why it happens

| Cause | How long |
|---|---|
| No activity | After [TODO: hours] hours |
| Password changed | Straight away, on every device |
| Signed out from another device | Straight away |
| Admin ended all sessions | Straight away |

## Stop it happening again

- Choose **Keep me signed in** when you sign in on a computer only you use.
- If it happens within minutes of signing in, your browser may be blocking cookies for {{brand.name}}. Allow them in your browser's privacy settings.
`,
  },
  {
    id: 'known-issues',
    name: 'Known issues and status page',
    family: 'Known issues and status page',
    category: 'Troubleshooting',
    summary:
      'A living page of problems the team knows about, with workarounds and status, plus where to check for outages.',
    bestFor: ['fast-moving products', 'beta features', 'reducing duplicate tickets'],
    title: 'Known issues',
    description: 'Problems we know about, what to do in the meantime, and when they will be fixed.',
    collection: 'Troubleshooting',
    body: `These are problems we know about and are working on. Each has a workaround you can use now. If yours is not here, please tell us: that is how this list starts.

> [!NOTE] Is it an outage?
> For anything affecting everyone at once, check [our status page](#) first. It updates within minutes and you can subscribe to it.

## Open issues

| Issue | Affects | Workaround | Status |
|---|---|---|---|
| Exports over 50,000 rows time out | Large workspaces | Filter by date and export in parts | Fix in progress |
| Images in comments do not show in the iPad app | iPad app 4.2 | Open the comment on the web | Fixed in the next release |
| [TODO: issue] | [TODO: who] | [TODO: workaround] | [TODO: status] |

## Details

:::details Exports over 50,000 rows time out
**What happens:** the export spins, then fails with "Export failed".

**Workaround:** add a date filter and export one quarter at a time.

**Status:** we are moving exports to run in the background and email you a link. Expected in [TODO: month].
:::

:::details Images in comments do not show in the iPad app
**What happens:** an image someone added to a comment shows as a grey box on iPad.

**Workaround:** open the comment in a browser.

**Status:** fixed in version 4.3, which is in App Store review.
:::

## Recently fixed

| Issue | Fixed in |
|---|---|
| Calendar showed the wrong week near New Year | [TODO: version or date] |

[TODO: update this page whenever an issue is opened or closed, and move fixed issues to Recently fixed for 30 days.]
`,
  },
];
