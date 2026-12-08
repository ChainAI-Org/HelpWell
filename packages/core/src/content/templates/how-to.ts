import type { ArticleTemplate } from './index.js';

export const howToTemplates: ArticleTemplate[] = [
  {
    id: 'feature-how-to',
    name: 'Feature how-to article',
    family: 'Feature how-to article',
    category: 'How-to',
    summary:
      'The everyday article: how to do one task with one feature, with who can do it, the steps, the result, and the questions people ask next.',
    bestFor: ['any product', 'feature launches', 'support deflection'],
    title: 'Schedule a recurring report',
    description:
      'Send a report to your team every day, week or month without opening {{brand.name}}.',
    collection: 'How-to',
    body: `A scheduled report emails a saved report to the people you choose, on the days you choose. Use it for the numbers your team checks every Monday, so nobody has to remember to look.

| | |
|---|---|
| **Who can do this** | Admins and Editors |
| **Plans** | [TODO: which plans include scheduled reports] |
| **Where** | **Reports → Saved reports** |

## Before you start

- Save the report first. Only saved reports can be scheduled: open it and choose **Save as**.
- Everyone who receives it needs a {{brand.name}} account, or an address on your workspace's allowed domains.

## Schedule it

:::steps
### Open the report
Go to **Reports → Saved reports** and open the report you want to send.

### Choose Schedule
It is in the top right, next to **Share**. The schedule panel opens on the right.

### Pick when it goes out
Choose **Daily**, **Weekly** or **Monthly**, then the time. Reports go out in your workspace's time zone, which you can see under **Settings → General**.

> [!TIP]
> Send weekly reports on Monday at 8:00. The numbers cover the whole previous week, and they arrive before the first meeting of the day.

### Add the people who get it
Type a name or email address and press **Enter** after each one. Add yourself if you want a copy.

### Save
Choose **Save schedule**. The first report goes out at the next time you picked.
:::

## What happens next

Each report arrives as an email with the numbers in the message and a PDF attached. The schedule shows on the report with a clock icon, and every scheduled report is listed under **Reports → Schedules**, where you can pause, edit or delete it.

## Common questions

:::details Can I send a report right now, without waiting?
Yes. Open the schedule and choose **Send now**. It does not change the schedule.
:::

:::details Why can I not see Schedule?
Your role may not include it, or your plan may not. Ask an admin to check your role in **Settings → Team**.
:::

:::details What happens when the person who made the schedule leaves?
The schedule keeps running. An admin can change its owner in **Reports → Schedules**.
:::

## Related

- [Build a saved report](#)
- [Change your workspace time zone](#)
`,
  },
  {
    id: 'feature-how-to-by-platform',
    name: 'Feature how-to article, by platform',
    family: 'Feature how-to article',
    category: 'How-to',
    summary:
      'A how-to with tabbed steps for web, desktop and mobile, for tasks that work differently on each.',
    bestFor: ['apps on web and mobile', 'desktop apps', 'browser extensions'],
    title: 'Share a project on web, desktop and mobile',
    description: 'Give someone access to a project from any version of {{brand.name}}.',
    collection: 'How-to',
    body: `You can share a project from any version of {{brand.name}}. The steps differ a little on each, so pick yours below. Whoever you share with gets an email with a link straight to the project.

:::tabs
== Web
:::steps
### Open the project
Choose it in the left sidebar.

### Choose Share
It is in the top right, next to your profile photo.

### Add people
Type a name or email address, pick **Can view** or **Can edit**, and choose **Send invite**.
:::

== Desktop app
:::steps
### Open the project
Press **Ctrl+K** on Windows or **Cmd+K** on macOS and type the project's name.

### Choose Share
Or press **Ctrl+Shift+S** / **Cmd+Shift+S**.

### Add people
Type a name or email address, pick their access and choose **Send invite**. If you are offline, the invite goes out as soon as you reconnect.
:::

== iPhone and Android
:::steps
### Open the project
Tap **Projects** at the bottom of the screen, then the project.

### Tap Share
Tap the three dots in the top right, then **Share**.

### Add people
Type an email address, choose their access and tap **Send**.
:::
:::

> [!NOTE]
> Changes made on one device show on the others within a few seconds. If one does not, pull down to refresh on mobile, or press **F5** in the desktop app.

## Access levels

| Access | Can view | Can comment | Can edit | Can share |
|---|---|---|---|---|
| Can view | Yes | No | No | No |
| Can comment | Yes | Yes | No | No |
| Can edit | Yes | Yes | Yes | [TODO: yes, or only when the owner allows it] |

## If your screen looks different

The apps update on their own schedule. If your screen does not match these steps, update the app from the App Store, Google Play, or **Help → Check for updates** on desktop.

## Related

- [Team roles and permissions](#)
- [Stop sharing a project](#)
`,
  },
  {
    id: 'feature-how-to-quick-answer',
    name: 'Feature how-to article, quick answer',
    family: 'Feature how-to article',
    category: 'How-to',
    summary:
      'A short answer to one specific question, with the answer in the first line: the shape AI answers and search snippets quote best.',
    bestFor: ['frequent support questions', 'AI agent answers', 'search snippets'],
    title: 'How do I download an invoice?',
    description: 'Open Settings, then Billing, and choose Download next to the invoice.',
    collection: 'How-to',
    body: `Open **Settings → Billing**, scroll to **Invoices**, and choose **Download** next to the month you need. You get a PDF with your company details and tax number on it.

## Step by step

1. In {{brand.name}}, open **Settings** from the bottom of the left sidebar.
2. Choose **Billing**.
3. Under **Invoices**, choose **Download** next to the invoice. To get several at once, tick them and choose **Download selected**.

> [!NOTE]
> Only Owners and Billing admins can see invoices. If **Billing** is missing from your settings, ask one of them.

## Good to know

- Invoices are kept for [TODO: number] years.
- To have every invoice emailed to your finance team, add their address under **Billing → Invoice recipients**.

:::details Can I change the details on an invoice?
Edit **Billing → Billing details** before the next one is issued. Past invoices keep the details they were issued with; for a corrected copy of one, write to us from **Help** with the invoice number.
:::
`,
  },
  {
    id: 'video-tutorial',
    name: 'Video tutorial page',
    family: 'Video tutorial page',
    category: 'How-to',
    summary:
      'A page built around a short video, with chapters, a written summary of each step and a transcript for people who cannot watch.',
    bestFor: ['visual workflows', 'onboarding', 'feature launches'],
    title: 'Video: build your first dashboard',
    description: 'A six-minute walkthrough, with every step written out below.',
    collection: 'How-to',
    body: `Watch how to build a dashboard in {{brand.name}}, from an empty page to one you can share, in about six minutes.

[TODO: replace this line with the video. Put its link on a line of its own, written as an image whose address is the YouTube, Vimeo, Loom or Wistia page or an .mp4 file]

## Chapters

| Time | What it covers |
|---|---|
| 0:00 | What you will build |
| 0:40 | Creating the dashboard and picking a layout |
| 2:15 | Adding charts from saved reports |
| 4:30 | Filters, sharing, and checking it works |

## The steps in writing

:::steps
### Create the dashboard
Go to **Dashboards** and choose **New dashboard**. Pick the two-column layout to start; you can change it later.

### Add charts
Choose **Add chart**, then pick a saved report. Drag a chart's corner to resize it.

### Add a filter
Choose **Add filter** and pick **Date range**. Every chart on the dashboard follows it.

### Share it
Choose **Share** and add your team. They see the same filters you saved.
:::

> [!TIP]
> Following along? Open {{brand.name}} in a second window and pause the video at the end of each chapter.

:::details Transcript
[TODO: paste the transcript. Captions are not enough: a transcript can be searched, read by the AI agent and translated.]
:::

## Related

- [Dashboards: every chart type](#)
- [Schedule a recurring report](#)
`,
  },
];
