/**
 * A small, believable help center for the layout tests: four collections,
 * an article with code samples, problems to troubleshoot and three updates.
 */

import type { Article } from '@helpwell/core/content';
import type { Db } from '@helpwell/core/db';
import { createChangelogEntry } from '@helpwell/core/repos';
import { indexArticles, indexCollections } from '@helpwell/core/search';
import { SettingsStore } from '@helpwell/core/settings';

function article(
  partial: Pick<Article, 'slug' | 'collection' | 'title'> & Partial<Article>,
): Article {
  return {
    description: null,
    headings: [],
    status: 'published' as const,
    appliesTo: null,
    order: 0,
    readingMinutes: 3,
    path: `${partial.slug}.md`,
    updatedAt: new Date('2026-10-01T12:00:00Z'),
    contentHash: `hash-${partial.slug}`,
    body: 'Body text.',
    ...partial,
  } as Article;
}

export const API_BODY = `Every request is authenticated with a secret key.

## Authenticate

Send your key in the \`Authorization\` header. Keys start with \`sk_\`.

\`\`\`bash
curl https://api.acme.test/v1/orders \\
  -H "Authorization: Bearer sk_test_123"
\`\`\`

## Create an order

Post the items and the customer. The response is the new order.

\`\`\`js
const order = await acme.orders.create({ customer: 'cus_1', items: [{ sku: 'tee', qty: 2 }] });
\`\`\`

\`\`\`json
{ "id": "ord_1", "status": "open" }
\`\`\`

:::steps
### Install the library

\`\`\`bash
npm install acme
\`\`\`
:::

## Errors

Errors use ordinary HTTP status codes.
`;

export async function seedLayoutDemo(db: Db): Promise<void> {
  const store = new SettingsStore(db);
  await store.update({
    product: { name: 'Acme', locale: 'en-US', timezone: 'UTC' },
    changelog: { publicPage: true },
  });
  await indexArticles(db, [
    article({
      slug: 'getting-started/create-account',
      collection: 'getting-started',
      title: 'Create your account',
      description: 'Sign up and verify your email.',
      order: 1,
      body: '## Sign up\n\nOpen the sign-up page.\n\n## Verify your email\n\nClick the link we send.',
    }),
    article({
      slug: 'getting-started/invite-team',
      collection: 'getting-started',
      title: 'Invite your team',
      description: 'Add teammates and choose their roles.',
      order: 2,
    }),
    article({
      slug: 'getting-started/first-project',
      collection: 'getting-started',
      title: 'Set up your first project',
      order: 3,
    }),
    article({
      slug: 'billing/invoices',
      collection: 'billing',
      title: 'Download invoices',
      description: 'Every invoice is in Settings, Billing.',
    }),
    article({
      slug: 'troubleshooting/cannot-sign-in',
      collection: 'troubleshooting',
      title: 'I cannot sign in',
      description: 'Reset your password, then check your email address.',
      order: 1,
    }),
    article({
      slug: 'troubleshooting/emails-not-arriving',
      collection: 'troubleshooting',
      title: 'Emails are not arriving',
      description: 'Check spam, then add our address to your contacts.',
      order: 2,
    }),
    article({
      slug: 'api/orders',
      collection: 'api',
      title: 'Orders API',
      description: 'Create and read orders.',
      body: API_BODY,
    }),
  ]);
  await indexCollections(db, [
    collection('getting-started', 'Getting started', 1, 'Everything for your first day.'),
    collection('billing', 'Billing', 2, 'Plans, invoices and payments.'),
    collection('troubleshooting', 'Troubleshooting', 3, 'Fixes for common problems.'),
    collection('api', 'Developers', 4, 'Build on the Acme API.'),
  ]);
  for (const [version, title, day] of [
    ['2.2.0', 'Faster search', '2026-10-12'],
    ['2.1.0', 'Bulk invites', '2026-09-28'],
    ['2.0.0', 'A new dashboard', '2026-09-02'],
  ] as const) {
    await createChangelogEntry(db, {
      version,
      title,
      summary: `${title}, for every plan.`,
      tags: ['New'],
      status: 'published',
      publishedAt: new Date(`${day}T12:00:00Z`),
    });
  }
}

function collection(id: string, title: string, order: number, description: string) {
  return {
    id,
    title,
    description,
    icon: 'folder',
    tint: 'lavender',
    order,
    askAgent: true,
    visibility: 'public' as const,
    articles: [],
  };
}
