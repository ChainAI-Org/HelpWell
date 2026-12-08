import { describe, expect, it } from 'vitest';
import {
  ARTICLE_TEMPLATE_CATEGORIES,
  ARTICLE_TEMPLATES,
  articleTemplateVariants,
  fillArticleTemplate,
  getArticleTemplate,
  searchArticleTemplates,
  templateSlots,
} from '../src/content.js';

/** The library's promise: these names, exactly, so links to them never break. */
const REQUIRED = [
  'Getting started guide',
  'Quickstart for developers',
  'API reference page',
  'Authentication and API keys',
  'Webhooks guide',
  'SDK installation guide',
  'Integration setup guide',
  'Troubleshooting article',
  'Error code reference',
  'Billing and plans FAQ',
  'Cancel or change your plan',
  'Account and security settings',
  'Data export and deletion',
  'Migration guide from another tool',
  'Release notes and changelog entry',
  'Known issues and status page',
  'Feature how-to article',
  'Glossary',
  'Self-hosting guide',
  'Team roles and permissions',
  'Onboarding checklist',
  'FAQ page',
  'Video tutorial page',
  'Privacy and data handling',
  'Keyboard shortcuts',
];

describe('article templates', () => {
  it('has every named template, each id and name once', () => {
    const names = ARTICLE_TEMPLATES.map((t) => t.name);
    for (const name of REQUIRED) expect(names).toContain(name);
    expect(new Set(names).size).toBe(names.length);
    const ids = ARTICLE_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('groups variants under the first one, and gives the most used ones several', () => {
    for (const template of ARTICLE_TEMPLATES) {
      const variants = articleTemplateVariants(template);
      // A family is named after its first variant, whose name is the family's.
      expect(variants[0]?.name).toBe(template.family);
      if (template.name !== template.family)
        expect(template.name.startsWith(`${template.family}, `)).toBe(true);
    }
    for (const family of [
      'Getting started guide',
      'Feature how-to article',
      'Troubleshooting article',
    ]) {
      expect(ARTICLE_TEMPLATES.filter((t) => t.family === family).length).toBe(3);
    }
    for (const family of [
      'Quickstart for developers',
      'API reference page',
      'Billing and plans FAQ',
    ]) {
      expect(ARTICLE_TEMPLATES.filter((t) => t.family === family).length).toBe(2);
    }
  });

  it('lists templates in category order, every category used', () => {
    const order = ARTICLE_TEMPLATES.map((t) => ARTICLE_TEMPLATE_CATEGORIES.indexOf(t.category));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(ARTICLE_TEMPLATES.map((t) => t.category)).size).toBe(
      ARTICLE_TEMPLATE_CATEGORIES.length,
    );
  });

  it('writes bodies the editor can open: no H1, balanced blocks, only known slots', () => {
    for (const template of ARTICLE_TEMPLATES) {
      const { body } = template;
      expect(body, template.id).not.toMatch(/^# /m);
      expect(body.length, template.id).toBeGreaterThan(600);
      expect(body, template.id).not.toMatch(/lorem|ipsum/i);
      // The house style: no emoji, "help center", and no long dash chains.
      expect(body, template.id).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(`${body} ${template.summary}`, template.id).not.toMatch(/centre/i);
      expect(body, template.id).not.toContain('—');
      // The only curly token is the brand name.
      const tokens =
        `${template.title} ${template.description} ${body}`.match(/\{\{[^}]*\}\}/g) ?? [];
      for (const token of tokens) expect(token).toBe('{{brand.name}}');
      // Code fences are closed, and every block that opens closes.
      const lines = body.split('\n');
      expect(lines.filter((line) => line.startsWith('```')).length % 2, template.id).toBe(0);
      let depth = 0;
      let fenced = false;
      for (const line of lines) {
        if (line.startsWith('```')) fenced = !fenced;
        if (fenced) continue;
        if (/^:::\w/.test(line)) depth++;
        else if (line.trim() === ':::') depth--;
        expect(depth, template.id).toBeGreaterThanOrEqual(0);
      }
      expect(depth, template.id).toBe(0);
      // A slot never holds a bracket, so the editor can find where it ends.
      expect(body.match(/\[TODO:[^\]]*\[/), template.id).toBeNull();
      expect(template.summary.length).toBeLessThan(200);
    }
  });

  it('fills in the product name and keeps the slots for the team', () => {
    const template = getArticleTemplate('getting-started-guide');
    expect(template).not.toBeNull();
    const filled = fillArticleTemplate(template!, { name: 'Lumen' });
    expect(filled.title).toBe('Get started with Lumen');
    expect(filled.body).not.toContain('{{brand.name}}');
    expect(filled.body).toContain('Lumen helps your team');
    expect(templateSlots(filled.body).todos).toBe(templateSlots(template!.body).todos);
    expect(templateSlots(filled.body).links).toBeGreaterThan(0);
    // No name set: still reads as a sentence.
    expect(fillArticleTemplate(template!, { name: '  ' }).title).toBe(
      'Get started with your product',
    );
    expect(getArticleTemplate('no-such-template')).toBeNull();
  });

  it('searches by any words in any order, within a category', () => {
    expect(searchArticleTemplates('api keys').map((t) => t.id)).toContain(
      'authentication-api-keys',
    );
    expect(searchArticleTemplates('KEYS API').map((t) => t.id)).toContain(
      'authentication-api-keys',
    );
    expect(searchArticleTemplates('', 'Developers').every((t) => t.category === 'Developers')).toBe(
      true,
    );
    expect(searchArticleTemplates('webhooks', 'Billing and plans')).toEqual([]);
    expect(searchArticleTemplates().length).toBe(ARTICLE_TEMPLATES.length);
  });

  it('counts what is left to fill in', () => {
    expect(templateSlots('Plain words.')).toEqual({ todos: 0, links: 0 });
    expect(templateSlots('[TODO: price] and [TODO: date], see [Billing](#).')).toEqual({
      todos: 2,
      links: 1,
    });
  });
});
