/**
 * The template library: where a new modal, banner, hotspot, tour or survey
 * starts. Each template is a complete definition that saves as it is and
 * reads well in the preview; the editor gives it an id.
 *
 * Templates come in families (an upgrade banner, an NPS survey...), and a
 * family can have variants: a banner at the top or the bottom, a modal, a
 * corner card, a tooltip. Selectors in tours, hotspots and click triggers
 * name elements your app does not have yet (`#invite-team`, `#cancel-plan`);
 * point them at your own before going live. Event triggers name events your
 * code sends with `helpwell.track(name)`.
 *
 * Modal and banner templates keep to one text block and at most one button
 * per slide or banner, so a host with a simpler editor of its own can open
 * them without losing anything.
 *
 * Links are paths on your own site (`/billing`, `/settings/team`). Nothing
 * here is personal data, and nothing goes live until it is saved and turned
 * on.
 */

import type { EngagementKind } from './schema.js';

export const TEMPLATE_CATEGORIES = [
  'Onboarding',
  'Announcements',
  'Billing',
  'Feedback',
  'Status',
] as const;
export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];

export interface EngageTemplate {
  /** Stable: `?template=<key>` opens the editor on it. */
  key: string;
  kind: EngagementKind;
  /** The name shown in the library, e.g. "Trial ending banner, top". */
  title: string;
  /** The template it is a variant of, e.g. "Trial ending banner". */
  family: string;
  category: TemplateCategory;
  /** What makes this variant different: "Top banner", "Modal", "Corner card"... */
  variant: string;
  description: string;
  /** The kinds of product it suits best. */
  bestFor: readonly string[];
  /** A definition without an id. */
  definition: Record<string, unknown>;
}

const text = (markdown: string) => ({ type: 'text', markdown });
const button = (label: string, action: string, value = '', style = 'primary') => ({
  type: 'buttons',
  buttons: [{ label, action, value, style }],
});
const SAAS = ['SaaS', 'B2B software'];

export const ENGAGE_TEMPLATES: readonly EngageTemplate[] = [
  /* ------------------------------------------------------------ onboarding */
  {
    key: 'welcome-modal',
    kind: 'modal',
    title: 'Welcome modal',
    family: 'Welcome modal',
    category: 'Onboarding',
    variant: 'Modal',
    description: 'A short hello on the first visit, with one place to start.',
    bestFor: SAAS,
    definition: {
      name: 'Welcome modal',
      targeting: { audience: 'identified' },
      triggers: [{ type: 'delay', seconds: 2 }],
      modal: {
        size: 'small',
        slides: [
          {
            blocks: [
              text(
                '## Welcome aboard\n\nYou are set up and ready. Most people start by creating their first project, which takes about a minute.',
              ),
              button('Create a project', 'url', '/projects/new'),
            ],
          },
        ],
      },
    },
  },
  {
    key: 'welcome-carousel',
    kind: 'modal',
    title: 'Welcome modal, three slides',
    family: 'Welcome modal',
    category: 'Onboarding',
    variant: 'Carousel',
    description: 'Three slides on the first visit: what it does, how it works, where to start.',
    bestFor: SAAS,
    definition: {
      name: 'Welcome modal, three slides',
      targeting: { audience: 'identified' },
      triggers: [{ type: 'delay', seconds: 2 }],
      modal: {
        size: 'medium',
        progress: 'dots',
        slides: [
          {
            blocks: [
              text('## Welcome aboard\n\nHere is the whole idea in three slides.'),
              button('Next', 'next'),
            ],
          },
          {
            blocks: [
              text(
                '## Everything in one place\n\nProjects hold your work, and your team sees the same thing you do.',
              ),
              button('Next', 'next'),
            ],
          },
          {
            blocks: [
              text('## Start with one project\n\nYou can invite your team once it is set up.'),
              button('Create a project', 'url', '/projects/new'),
            ],
          },
        ],
      },
    },
  },
  {
    key: 'onboarding-tour',
    kind: 'tour',
    title: 'Onboarding tour',
    family: 'Onboarding product tour',
    category: 'Onboarding',
    variant: 'Four steps',
    description:
      'A welcome, then three stops around the app. Point the steps at your own elements.',
    bestFor: SAAS,
    definition: {
      name: 'Onboarding tour',
      targeting: { audience: 'identified' },
      tour: {
        steps: [
          {
            target: '',
            blocks: [text('### Welcome aboard\n\nA quick look around: it takes 30 seconds.')],
          },
          {
            target: '#main-nav',
            placement: 'right',
            blocks: [text('**Everything lives here.** Your projects, reports and settings.')],
          },
          {
            target: '#new-project',
            placement: 'bottom',
            advance: 'click',
            blocks: [text('**Start a project.** Click here to make your first one.')],
          },
          {
            target: '#help',
            placement: 'left',
            blocks: [text('**Stuck?** Ask us anything, any time.')],
          },
        ],
      },
    },
  },
  {
    key: 'onboarding-tour-across-pages',
    kind: 'tour',
    title: 'Onboarding tour, across pages',
    family: 'Onboarding product tour',
    category: 'Onboarding',
    variant: 'Across pages',
    description:
      'Walks someone from the dashboard to settings and back, moving on as each page opens.',
    bestFor: SAAS,
    definition: {
      name: 'Onboarding tour, across pages',
      targeting: { audience: 'identified' },
      tour: {
        steps: [
          {
            target: '#settings-link',
            placement: 'right',
            page: '/dashboard',
            advance: 'url',
            url: '/settings/**',
            blocks: [text('**First, your settings.** Open them to add your company details.')],
          },
          {
            target: '#company-name',
            placement: 'bottom',
            page: '/settings/**',
            blocks: [text('**Your company name** shows on everything you send.')],
          },
          {
            target: '#back-to-dashboard',
            placement: 'right',
            page: '/settings/**',
            advance: 'url',
            url: '/dashboard',
            blocks: [text('**All set.** Head back to the dashboard to start.')],
          },
          {
            target: '',
            page: '/dashboard',
            blocks: [text('### That is the tour\n\nYou can replay it any time from Help.')],
          },
        ],
      },
    },
  },
  {
    key: 'empty-state-nudge',
    kind: 'hotspot',
    title: 'Empty-state nudge',
    family: 'Empty-state nudge',
    category: 'Onboarding',
    variant: 'Tooltip',
    description: 'A pulsing dot on the create button of an empty page, with one line of help.',
    bestFor: SAAS,
    definition: {
      name: 'Empty-state nudge',
      targeting: { audience: 'identified' },
      hotspot: {
        target: '#create-first',
        placement: 'bottom',
        beacon: 'pulse',
        blocks: [
          text('**Nothing here yet.** Create your first one and this page fills up.'),
          button('Got it', 'dismiss'),
        ],
      },
    },
  },
  {
    key: 'invite-team-banner',
    kind: 'banner',
    title: 'Invite your team banner',
    family: 'Invite your team',
    category: 'Onboarding',
    variant: 'Top banner',
    description: 'A strip across the top for people working alone, with a link to invite.',
    bestFor: ['Team software', 'SaaS'],
    definition: {
      name: 'Invite your team banner',
      targeting: { audience: 'identified' },
      frequency: { everyDays: 14 },
      banner: {
        position: 'top',
        tone: 'accent',
        blocks: [
          text('**Better with your team.** Invite a teammate and work on the same projects.'),
          button('Invite teammates', 'url', '/settings/team'),
        ],
      },
    },
  },
  {
    key: 'invite-team-modal',
    kind: 'modal',
    title: 'Invite your team modal',
    family: 'Invite your team',
    category: 'Onboarding',
    variant: 'Modal',
    description: 'A small card after someone finishes their first piece of work.',
    bestFor: ['Team software', 'SaaS'],
    definition: {
      name: 'Invite your team modal',
      targeting: { audience: 'identified' },
      triggers: [{ type: 'event', name: 'first_project_created' }],
      modal: {
        size: 'small',
        slides: [
          {
            blocks: [
              text(
                '## Nice work. Who else should see this?\n\nTeammates you invite get their own sign-in and see the same projects.',
              ),
              button('Invite teammates', 'url', '/settings/team'),
            ],
          },
        ],
      },
    },
  },
  {
    key: 'docs-tip-hotspot',
    kind: 'hotspot',
    title: 'Docs tip',
    family: 'Docs tip',
    category: 'Onboarding',
    variant: 'Tooltip',
    description: 'A question-mark badge beside a tricky setting, opening the article about it.',
    bestFor: ['Developer tools', 'SaaS'],
    definition: {
      name: 'Docs tip',
      frequency: 'always',
      hotspot: {
        target: '#advanced-settings',
        placement: 'right',
        beacon: 'question',
        blocks: [
          text('**Not sure what this does?** The guide explains each option with an example.'),
          button('Read the guide', 'article', 'getting-started'),
        ],
      },
    },
  },

  /* --------------------------------------------------------- announcements */
  {
    key: 'announcement',
    kind: 'modal',
    title: 'New feature pop-up',
    family: 'New feature pop-up',
    category: 'Announcements',
    variant: 'Modal',
    description: 'One card in the middle of the screen, with a call to action.',
    bestFor: SAAS,
    definition: {
      name: 'New feature pop-up',
      modal: {
        size: 'small',
        slides: [
          {
            blocks: [
              text('## Something new\n\nOne or two sentences on what changed and why it helps.'),
              button('Take a look', 'url', '/'),
            ],
          },
        ],
      },
    },
  },
  {
    key: 'feature-launch',
    kind: 'modal',
    title: 'New feature pop-up, carousel',
    family: 'New feature pop-up',
    category: 'Announcements',
    variant: 'Carousel',
    description: 'A short carousel: what it is, how it works, where to start.',
    bestFor: SAAS,
    definition: {
      name: 'New feature pop-up, carousel',
      modal: {
        size: 'medium',
        mediaPosition: 'top',
        slides: [
          {
            blocks: [
              text('## Meet reports\n\nSee how your team is doing without leaving the app.'),
            ],
          },
          {
            blocks: [
              text('## Build one in a minute\n\nPick a metric, pick a range, and share the link.'),
            ],
          },
          {
            blocks: [
              text('## Ready when you are\n\nYour first report is one click away.'),
              button('Create a report', 'url', '/reports/new'),
            ],
          },
        ],
      },
    },
  },
  {
    key: 'new-feature-hotspot',
    kind: 'hotspot',
    title: 'New feature pop-up, tooltip',
    family: 'New feature pop-up',
    category: 'Announcements',
    variant: 'Tooltip',
    description: 'A pulsing dot on the new button, with a line about it.',
    bestFor: SAAS,
    definition: {
      name: 'New feature pop-up, tooltip',
      hotspot: {
        target: '#new-feature',
        placement: 'auto',
        blocks: [text('**New:** export straight to a spreadsheet.'), button('Got it', 'dismiss')],
      },
    },
  },
  {
    key: 'new-feature-banner',
    kind: 'banner',
    title: 'New feature banner',
    family: 'New feature pop-up',
    category: 'Announcements',
    variant: 'Top banner',
    description: 'A quieter announcement: one line across the top, dismissed with a click.',
    bestFor: SAAS,
    definition: {
      name: 'New feature banner',
      frequency: 'once',
      banner: {
        position: 'top',
        tone: 'accent',
        blocks: [
          text('**New:** export any report straight to a spreadsheet.'),
          button('See how', 'url', '/reports'),
        ],
      },
    },
  },
  {
    key: 'changelog-modal',
    kind: 'modal',
    title: 'Changelog announcement',
    family: 'Changelog announcement',
    category: 'Announcements',
    variant: 'Modal',
    description: 'What shipped this month, in three short lines, with a link to the changelog.',
    bestFor: SAAS,
    definition: {
      name: 'Changelog announcement',
      targeting: { audience: 'identified' },
      modal: {
        size: 'medium',
        slides: [
          {
            blocks: [
              text(
                '## New this month\n\n- **Faster search** across every project.\n- **Bulk edit** for up to 500 items at once.\n- **Dark mode**, in Settings → Appearance.',
              ),
              button('Read the changelog', 'url', '/changelog'),
            ],
          },
        ],
      },
    },
  },
  {
    key: 'changelog-banner',
    kind: 'banner',
    title: 'Changelog announcement, bottom banner',
    family: 'Changelog announcement',
    category: 'Announcements',
    variant: 'Bottom banner',
    description: 'A floating strip at the bottom of the page that links to what is new.',
    bestFor: SAAS,
    definition: {
      name: 'Changelog announcement, bottom banner',
      targeting: { audience: 'identified' },
      banner: {
        position: 'bottom',
        style: 'floating',
        tone: 'neutral',
        blocks: [
          text('**Three new features** shipped this month.'),
          button('See what is new', 'url', '/changelog'),
        ],
      },
    },
  },
  {
    key: 'beta-opt-in',
    kind: 'modal',
    title: 'Beta opt-in',
    family: 'Beta opt-in',
    category: 'Announcements',
    variant: 'Modal',
    description: 'Asks people to try a feature before everyone else, with one clear yes.',
    bestFor: SAAS,
    definition: {
      name: 'Beta opt-in',
      targeting: { audience: 'identified' },
      triggers: [{ type: 'time_on_page', seconds: 20 }],
      modal: {
        size: 'small',
        slides: [
          {
            blocks: [
              text(
                '## Try it before anyone else\n\nWe are testing a new editor with a small group. Join the beta and tell us what you think. You can leave it at any time.',
              ),
              button('Join the beta', 'url', '/settings/beta'),
            ],
          },
        ],
      },
    },
  },
  {
    key: 'webinar-invite-banner',
    kind: 'banner',
    title: 'Webinar invite',
    family: 'Webinar invite',
    category: 'Announcements',
    variant: 'Top banner',
    description: 'A strip across the top with the date and a sign-up link.',
    bestFor: ['SaaS', 'Education'],
    definition: {
      name: 'Webinar invite',
      banner: {
        position: 'top',
        tone: 'accent',
        blocks: [
          text(
            '**Live walkthrough on Thursday at 17:00 UTC.** 30 minutes, with time for questions.',
          ),
          button('Save a seat', 'url', '/webinar'),
        ],
      },
    },
  },
  {
    key: 'webinar-invite-modal',
    kind: 'modal',
    title: 'Webinar invite, modal',
    family: 'Webinar invite',
    category: 'Announcements',
    variant: 'Modal',
    description: 'A card with what the session covers, shown once to signed-in people.',
    bestFor: ['SaaS', 'Education'],
    definition: {
      name: 'Webinar invite, modal',
      targeting: { audience: 'identified' },
      triggers: [{ type: 'delay', seconds: 10 }],
      modal: {
        size: 'small',
        slides: [
          {
            blocks: [
              text(
                '## Join the live walkthrough\n\nThursday at 17:00 UTC, 30 minutes. We set up a project from scratch and answer your questions.',
              ),
              button('Save a seat', 'url', '/webinar'),
            ],
          },
        ],
      },
    },
  },

  /* --------------------------------------------------------------- billing */
  {
    key: 'trial-ending-banner',
    kind: 'banner',
    title: 'Trial ending banner',
    family: 'Trial ending banner',
    category: 'Billing',
    variant: 'Top banner',
    description: 'A strip across the top in the last days of a trial, linking to billing.',
    bestFor: ['SaaS with a free trial'],
    definition: {
      name: 'Trial ending banner',
      targeting: { audience: 'identified' },
      frequency: 'always',
      banner: {
        position: 'top',
        tone: 'accent',
        blocks: [
          text('**Your trial ends in 3 days.** Choose a plan to keep your work.'),
          button('Choose a plan', 'url', '/billing'),
        ],
      },
    },
  },
  {
    key: 'trial-ending-banner-bottom',
    kind: 'banner',
    title: 'Trial ending banner, bottom',
    family: 'Trial ending banner',
    category: 'Billing',
    variant: 'Bottom banner',
    description:
      'The same reminder, floating at the bottom of the page where it stays out of the way.',
    bestFor: ['SaaS with a free trial'],
    definition: {
      name: 'Trial ending banner, bottom',
      targeting: { audience: 'identified' },
      frequency: 'always',
      banner: {
        position: 'bottom',
        style: 'floating',
        tone: 'neutral',
        blocks: [
          text(
            '**3 days left in your trial.** Your projects stay as they are when you pick a plan.',
          ),
          button('See plans', 'url', '/billing'),
        ],
      },
    },
  },
  {
    key: 'trial-ending-modal',
    kind: 'modal',
    title: 'Trial ending modal',
    family: 'Trial ending banner',
    category: 'Billing',
    variant: 'Modal',
    description: 'A card on the last day of a trial, once, with the plan link.',
    bestFor: ['SaaS with a free trial'],
    definition: {
      name: 'Trial ending modal',
      targeting: { audience: 'identified' },
      modal: {
        size: 'small',
        slides: [
          {
            blocks: [
              text(
                '## Your trial ends tomorrow\n\nPick a plan today and nothing changes: same projects, same teammates, same settings.',
              ),
              button('Choose a plan', 'url', '/billing'),
            ],
          },
        ],
      },
    },
  },
  {
    key: 'upgrade-limit-banner',
    kind: 'banner',
    title: 'Upgrade banner at plan limits',
    family: 'Upgrade banner at plan limits',
    category: 'Billing',
    variant: 'Top banner',
    description: 'Says plainly that a limit is reached and what the next plan allows.',
    bestFor: ['SaaS with usage limits'],
    definition: {
      name: 'Upgrade banner at plan limits',
      targeting: { audience: 'identified' },
      triggers: [{ type: 'event', name: 'plan_limit_reached' }],
      frequency: 'always',
      banner: {
        position: 'top',
        tone: 'warning',
        blocks: [
          text('**You have used all 3 projects on your plan.** Upgrade for unlimited projects.'),
          button('Compare plans', 'url', '/billing/plans'),
        ],
      },
    },
  },
  {
    key: 'upgrade-limit-modal',
    kind: 'modal',
    title: 'Upgrade modal at plan limits',
    family: 'Upgrade banner at plan limits',
    category: 'Billing',
    variant: 'Modal',
    description: 'Opens when someone tries to go past a limit, with the plan that removes it.',
    bestFor: ['SaaS with usage limits'],
    definition: {
      name: 'Upgrade modal at plan limits',
      targeting: { audience: 'identified' },
      triggers: [{ type: 'event', name: 'plan_limit_reached' }],
      frequency: 'always',
      modal: {
        size: 'small',
        slides: [
          {
            blocks: [
              text(
                '## You have reached your plan’s limit\n\nYour current plan includes 3 projects. The next plan has no limit, and you only pay the difference for the rest of this month.',
              ),
              button('Upgrade', 'url', '/billing/plans'),
            ],
          },
        ],
      },
    },
  },
  {
    key: 'card-expiring-banner',
    kind: 'banner',
    title: 'Card expiring banner',
    family: 'Card expiring banner',
    category: 'Billing',
    variant: 'Top banner',
    description:
      'A warning strip before a saved card expires, linking straight to payment details.',
    bestFor: ['Subscription businesses'],
    definition: {
      name: 'Card expiring banner',
      targeting: { audience: 'identified' },
      frequency: 'always',
      banner: {
        position: 'top',
        tone: 'warning',
        blocks: [
          text('**Your card expires this month.** Update it to keep your plan running.'),
          button('Update card', 'url', '/billing/payment'),
        ],
      },
    },
  },

  /* -------------------------------------------------------------- feedback */
  {
    key: 'nps',
    kind: 'survey',
    title: 'NPS survey',
    family: 'NPS survey',
    category: 'Feedback',
    variant: 'Corner card',
    description: 'The 0 to 10 question, a follow-up for detractors, and a thank-you.',
    bestFor: SAAS,
    definition: {
      name: 'NPS survey',
      frequency: { everyDays: 90 },
      triggers: [{ type: 'time_on_page', seconds: 30 }],
      survey: {
        questions: [
          {
            id: 'score',
            kind: 'nps',
            prompt: 'How likely are you to recommend us to a friend or colleague?',
            followUp: {
              enabled: true,
              prompt: 'What is the one thing we should fix?',
              when: 'detractors',
            },
            branches: [{ min: 0, max: 6, goto: 'improve' }],
            next: 'end',
          },
          {
            id: 'improve',
            kind: 'multi',
            prompt: 'Which of these would help most?',
            choices: ['Speed', 'Price', 'Documentation', 'Something else'],
            required: false,
          },
        ],
        thankYou: [text('Thank you. Every answer is read.')],
      },
    },
  },
  {
    key: 'nps-center',
    kind: 'survey',
    title: 'NPS survey, centered',
    family: 'NPS survey',
    category: 'Feedback',
    variant: 'Centered dialog',
    description: 'The same question as a dialog over the page, asking everyone why.',
    bestFor: SAAS,
    definition: {
      name: 'NPS survey, centered',
      targeting: { audience: 'identified' },
      frequency: { everyDays: 90 },
      triggers: [{ type: 'time_on_page', seconds: 45 }],
      survey: {
        placement: 'center',
        questions: [
          {
            id: 'score',
            kind: 'nps',
            prompt: 'How likely are you to recommend us to a friend or colleague?',
            followUp: {
              enabled: true,
              prompt: 'What is the main reason for your score?',
              when: 'always',
            },
          },
        ],
        thankYou: [text('Thank you. We read every answer.')],
      },
    },
  },
  {
    key: 'nps-bar',
    kind: 'survey',
    title: 'NPS survey, bottom bar',
    family: 'NPS survey',
    category: 'Feedback',
    variant: 'Bottom bar',
    description: 'A thin strip along the bottom that never covers the page.',
    bestFor: SAAS,
    definition: {
      name: 'NPS survey, bottom bar',
      targeting: { audience: 'identified' },
      frequency: { everyDays: 90 },
      triggers: [{ type: 'scroll', percent: 40 }],
      survey: {
        placement: 'bar',
        questions: [
          {
            id: 'score',
            kind: 'nps',
            prompt: 'How likely are you to recommend us?',
            followUp: { enabled: true, prompt: 'What would make it a 10?', when: 'detractors' },
          },
        ],
        thankYou: [text('Thank you.')],
      },
    },
  },
  {
    key: 'csat-after-chat',
    kind: 'survey',
    title: 'CSAT survey after a chat',
    family: 'CSAT survey after a chat',
    category: 'Feedback',
    variant: 'Corner card',
    description: 'Asks how a support chat went once it ends. Your app tracks chat_closed.',
    bestFor: ['Support teams'],
    definition: {
      name: 'CSAT survey after a chat',
      frequency: 'always',
      triggers: [{ type: 'event', name: 'chat_closed' }],
      survey: {
        placement: 'corner',
        questions: [
          {
            id: 'rating',
            kind: 'csat',
            prompt: 'How satisfied are you with the help you got?',
            followUp: {
              enabled: true,
              prompt: 'What could we have done better?',
              when: 'detractors',
            },
          },
        ],
        thankYou: [text('Thanks for letting us know.')],
      },
    },
  },
  {
    key: 'csat-after-chat-stars',
    kind: 'survey',
    title: 'CSAT survey after a chat, stars',
    family: 'CSAT survey after a chat',
    category: 'Feedback',
    variant: 'Stars',
    description: 'Five stars and an optional comment, for a lighter touch.',
    bestFor: ['Support teams', 'Ecommerce'],
    definition: {
      name: 'CSAT survey after a chat, stars',
      frequency: 'always',
      triggers: [{ type: 'event', name: 'chat_closed' }],
      survey: {
        questions: [
          { id: 'stars', kind: 'stars', prompt: 'How would you rate this chat?' },
          {
            id: 'comment',
            kind: 'text',
            prompt: 'Anything to add?',
            placeholder: 'Optional',
            required: false,
          },
        ],
        thankYou: [text('Thank you.')],
      },
    },
  },
  {
    key: 'feedback-first-use',
    kind: 'survey',
    title: 'Feedback request after first use',
    family: 'Feedback request after first use',
    category: 'Feedback',
    variant: 'Corner card',
    description: 'Two quick questions right after someone uses a feature for the first time.',
    bestFor: SAAS,
    definition: {
      name: 'Feedback request after first use',
      targeting: { audience: 'identified' },
      triggers: [{ type: 'event', name: 'feature_first_used' }],
      survey: {
        questions: [
          {
            id: 'ease',
            kind: 'stars',
            prompt: 'How easy was that?',
          },
          {
            id: 'missing',
            kind: 'text',
            prompt: 'What almost stopped you?',
            placeholder: 'One sentence is plenty',
            required: false,
          },
        ],
        thankYou: [text('Thank you. This goes straight to the people building it.')],
      },
    },
  },
  {
    key: 'cancellation-survey',
    kind: 'survey',
    title: 'Cancellation survey',
    family: 'Cancellation survey',
    category: 'Feedback',
    variant: 'Centered dialog',
    description: 'Asks why someone is leaving when they click cancel, then lets them go.',
    bestFor: ['Subscription businesses'],
    definition: {
      name: 'Cancellation survey',
      targeting: { audience: 'identified' },
      triggers: [{ type: 'click', selector: '#cancel-plan' }],
      frequency: 'always',
      survey: {
        placement: 'center',
        questions: [
          {
            id: 'reason',
            kind: 'single',
            prompt: 'Before you go, what is the main reason you are cancelling?',
            choices: [
              'Too expensive',
              'Missing a feature I need',
              'Switching to another tool',
              'Only needed it for a short time',
              'Something else',
            ],
            branches: [{ choices: ['Missing a feature I need'], goto: 'feature' }],
            next: 'detail',
          },
          {
            id: 'feature',
            kind: 'text',
            prompt: 'Which feature would have kept you?',
            required: false,
            next: 'end',
          },
          {
            id: 'detail',
            kind: 'text',
            prompt: 'Anything we should know?',
            placeholder: 'Optional',
            required: false,
          },
        ],
        thankYou: [
          text('Thank you for telling us. Your plan stays active until the end of the period.'),
        ],
      },
    },
  },

  /* ---------------------------------------------------------------- status */
  {
    key: 'maintenance-banner',
    kind: 'banner',
    title: 'Maintenance banner',
    family: 'Outage or maintenance banner',
    category: 'Status',
    variant: 'Scheduled maintenance',
    description: 'A warning strip across the top before planned downtime.',
    bestFor: SAAS,
    definition: {
      name: 'Maintenance banner',
      frequency: 'always',
      banner: {
        tone: 'warning',
        blocks: [
          text(
            '**Scheduled maintenance** on Sunday from 02:00 to 03:00 UTC. The app will be read-only.',
          ),
          button('Status page', 'url', 'https://status.example.com', 'primary'),
        ],
      },
    },
  },
  {
    key: 'outage-banner',
    kind: 'banner',
    title: 'Outage banner',
    family: 'Outage or maintenance banner',
    category: 'Status',
    variant: 'Live incident',
    description: 'Says something is wrong and you are on it, before people have to ask.',
    bestFor: SAAS,
    definition: {
      name: 'Outage banner',
      frequency: 'always',
      dismissible: false,
      banner: {
        position: 'top',
        tone: 'warning',
        blocks: [
          text('**Some pages are loading slowly.** We are on it and will post updates as we go.'),
          button('Follow updates', 'url', 'https://status.example.com'),
        ],
      },
    },
  },
  {
    key: 'resolved-banner',
    kind: 'banner',
    title: 'Incident resolved banner',
    family: 'Outage or maintenance banner',
    category: 'Status',
    variant: 'Bottom banner',
    description: 'A calm note at the bottom once an incident is over, linking to what happened.',
    bestFor: SAAS,
    definition: {
      name: 'Incident resolved banner',
      frequency: 'once',
      banner: {
        position: 'bottom',
        style: 'floating',
        tone: 'neutral',
        blocks: [
          text('**Everything is running normally again.** Thanks for your patience.'),
          button('What happened', 'url', 'https://status.example.com'),
        ],
      },
    },
  },
];

const BLANK: Record<EngagementKind, Record<string, unknown>> = {
  modal: { modal: { slides: [{ blocks: [text('')] }] } },
  banner: { banner: { blocks: [text('')] } },
  hotspot: { hotspot: { target: '', blocks: [text('')] } },
  tour: { tour: { steps: [{ target: '', blocks: [text('')] }] } },
  survey: { survey: { questions: [{ id: 'q1', kind: 'nps', prompt: '' }] } },
};

/** A template by key, or null. */
export function engageTemplate(key: string): EngageTemplate | null {
  return ENGAGE_TEMPLATES.find((t) => t.key === key) ?? null;
}

/**
 * Where a new engagement starts: a template (or a blank of a kind,
 * `blank-<kind>`) as a definition, with `id` given. Null for an unknown key.
 */
export function engageStartingPoint(key: string, id: string): Record<string, unknown> | null {
  const template = engageTemplate(key);
  if (template) return structuredClone({ ...template.definition, kind: template.kind, id });
  const kind = key.replace(/^blank-/, '') as EngagementKind;
  if (key.startsWith('blank-') && kind in BLANK) {
    return structuredClone({ ...BLANK[kind], kind, id });
  }
  return null;
}

/** The templates whose title, family, category or description has every word of `query`. */
export function searchEngageTemplates(query: string): EngageTemplate[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return ENGAGE_TEMPLATES.filter((t) => {
    const hay = `${t.title} ${t.family} ${t.category} ${t.variant} ${t.description}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
