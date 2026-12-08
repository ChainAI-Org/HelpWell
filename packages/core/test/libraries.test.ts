/**
 * The two template libraries in core: engagements new ones start from, and
 * the house rules a playbook can add.
 */

import { describe, expect, it } from 'vitest';
import {
  addToPlaybook,
  PLAYBOOK_CATEGORIES,
  PLAYBOOK_TEMPLATES,
  playbookTemplate,
} from '../src/agent.js';
import {
  checkEngagement,
  ENGAGE_TEMPLATES,
  ENGAGEMENT_KINDS,
  engageStartingPoint,
  parseEngagement,
  searchEngageTemplates,
  TEMPLATE_CATEGORIES,
} from '../src/repos.js';

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe('engage templates', () => {
  it('have unique kebab-case keys and unique titles', () => {
    const keys = ENGAGE_TEMPLATES.map((t) => t.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) expect(key).toMatch(KEBAB);
    const titles = ENGAGE_TEMPLATES.map((t) => t.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('cover every kind and every category', () => {
    for (const kind of ENGAGEMENT_KINDS)
      expect(ENGAGE_TEMPLATES.some((t) => t.kind === kind)).toBe(true);
    for (const category of TEMPLATE_CATEGORIES)
      expect(ENGAGE_TEMPLATES.some((t) => t.category === category)).toBe(true);
  });

  it('keep the keys older links open', () => {
    for (const key of [
      'announcement',
      'feature-launch',
      'nps',
      'onboarding-tour',
      'maintenance-banner',
      'new-feature-hotspot',
    ])
      expect(ENGAGE_TEMPLATES.some((t) => t.key === key)).toBe(true);
  });

  it.each(ENGAGE_TEMPLATES.map((t) => [t.key, t]))(
    '%s parses as it is and is complete enough to go live',
    (_key, template) => {
      const start = engageStartingPoint(template.key, `t-${template.key}`)!;
      expect(start.kind).toBe(template.kind);
      const parsed = parseEngagement(start);
      expect(checkEngagement(parsed)).toEqual([]);
      // Its name is the library's name, so the list reads the same as the library.
      expect(parsed.name).toBe(template.title);
    },
  );

  it('keep to one text block and one button per slide or banner', () => {
    for (const t of ENGAGE_TEMPLATES) {
      const d = t.definition as Record<
        string,
        { slides?: { blocks: unknown[] }[]; blocks?: unknown[] }
      >;
      const lists =
        t.kind === 'modal'
          ? d.modal!.slides!.map((s) => s.blocks)
          : t.kind === 'banner'
            ? [d.banner!.blocks!]
            : [];
      for (const blocks of lists) {
        const types = (blocks as { type: string; buttons?: unknown[] }[]).map((b) => b.type);
        expect(types.filter((x) => x === 'text')).toHaveLength(1);
        expect(types.every((x) => x === 'text' || x === 'buttons')).toBe(true);
        for (const b of blocks as { type: string; buttons?: unknown[] }[])
          if (b.type === 'buttons') expect(b.buttons).toHaveLength(1);
      }
    }
  });

  it('starts blanks of every kind, and nothing for an unknown key', () => {
    for (const kind of ENGAGEMENT_KINDS) {
      const blank = engageStartingPoint(`blank-${kind}`, 'b1');
      expect(blank?.kind).toBe(kind);
      expect(parseEngagement(blank).id).toBe('b1');
    }
    expect(engageStartingPoint('nope', 'x')).toBeNull();
  });

  it('gives each start its own copy', () => {
    const a = engageStartingPoint('nps', 'a') as { survey: { questions: unknown[] } };
    a.survey.questions.length = 0;
    const b = engageStartingPoint('nps', 'b') as { survey: { questions: unknown[] } };
    expect(b.survey.questions.length).toBeGreaterThan(0);
  });

  it('searches every word across title, family and description', () => {
    expect(searchEngageTemplates('trial bottom').map((t) => t.key)).toEqual([
      'trial-ending-banner-bottom',
    ]);
    expect(searchEngageTemplates('NPS').length).toBeGreaterThanOrEqual(3);
    expect(searchEngageTemplates('')).toHaveLength(ENGAGE_TEMPLATES.length);
  });
});

describe('playbook templates', () => {
  it('have unique kebab-case ids and a heading each', () => {
    const ids = PLAYBOOK_TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of PLAYBOOK_TEMPLATES) {
      expect(t.id).toMatch(KEBAB);
      expect(t.markdown).toMatch(/^## \S/);
      expect(t.markdown.endsWith('\n')).toBe(true);
      expect(PLAYBOOK_CATEGORIES).toContain(t.category);
    }
    expect(PLAYBOOK_TEMPLATES.length).toBeGreaterThanOrEqual(16);
  });

  it('name no product, price or date, and use no emoji', () => {
    for (const t of PLAYBOOK_TEMPLATES) {
      expect(t.markdown).not.toMatch(/\$\d|\b20\d\d\b|\{\{/);
      expect(t.markdown).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  it('adds a section at the end of a playbook, or starts one', () => {
    const refund = playbookTemplate('refund-requests')!;
    expect(addToPlaybook('', refund)).toBe(`# Playbook\n\n${refund.markdown}`);
    expect(addToPlaybook('# Playbook\n\n- Be brief.\n\n\n', refund)).toBe(
      `# Playbook\n\n- Be brief.\n\n${refund.markdown}`,
    );
    expect(playbookTemplate('nope')).toBeNull();
  });
});
