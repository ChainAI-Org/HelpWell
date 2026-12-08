/**
 * The help center themes as data: each must be complete, distinct and
 * readable in both schemes, since the help center and the dashboard both
 * draw from it.
 */

import { describe, expect, it } from 'vitest';
import {
  findHelpCenterTheme,
  HELP_CENTER_LAYOUTS,
  HELP_CENTER_THEMES,
  parseSettings,
  THEME_GROUPS,
  type ThemePalette,
} from '../src/settings.js';

function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map((i) => Number.parseInt(value.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe('help center themes', () => {
  it('has two dozen themes with unique ids and names, in known groups and layouts', () => {
    expect(HELP_CENTER_THEMES.length).toBeGreaterThanOrEqual(24);
    const ids = HELP_CENTER_THEMES.map((theme) => theme.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(HELP_CENTER_THEMES.map((theme) => theme.name)).size).toBe(ids.length);
    const layouts = HELP_CENTER_LAYOUTS.map((layout) => layout.id) as string[];
    for (const theme of HELP_CENTER_THEMES) {
      expect(theme.id).toMatch(/^[a-z][a-z-]*$/);
      expect(THEME_GROUPS).toContain(theme.group);
      expect(layouts).toContain(theme.layout);
      expect(theme.summary.length).toBeGreaterThan(20);
      // Sentence case: no title-cased summaries, no shouting.
      expect(theme.summary).not.toMatch(/[A-Z]{3,}/);
    }
    // Every group is used, and every layout carries at least one theme.
    for (const group of THEME_GROUPS) {
      expect(HELP_CENTER_THEMES.some((theme) => theme.group === group)).toBe(true);
    }
    for (const layout of layouts) {
      expect(
        HELP_CENTER_THEMES.some((theme) => theme.layout === layout),
        layout,
      ).toBe(true);
    }
  });

  it('makes no two themes the same design', () => {
    const fingerprints = HELP_CENTER_THEMES.map((theme) =>
      JSON.stringify([
        theme.type.headline,
        theme.type.body,
        theme.hero,
        theme.cards,
        theme.header,
        theme.texture,
        theme.light.ground,
      ]),
    );
    expect(new Set(fingerprints).size).toBe(fingerprints.length);
  });

  it.each(
    HELP_CENTER_THEMES.flatMap((theme) =>
      (['light', 'dark'] as const).map(
        (scheme) => [`${theme.id} ${scheme}`, theme[scheme]] as const,
      ),
    ),
  )('%s text is readable on every surface (4.5:1)', (_name, palette: ThemePalette) => {
    for (const ground of [palette.ground, palette.surface, palette.inner]) {
      for (const text of [palette.ink, palette.ink2, palette.muted]) {
        expect(contrast(text, ground), `${text} on ${ground}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('the dark scheme is dark and the light scheme light', () => {
    for (const theme of HELP_CENTER_THEMES) {
      expect(luminance(theme.light.ground), theme.id).toBeGreaterThan(0.6);
      expect(luminance(theme.dark.ground), theme.id).toBeLessThan(0.05);
    }
  });

  it('finds a theme by id, and nothing for none or an unknown id', () => {
    expect(findHelpCenterTheme('swiss')?.name).toBeTruthy();
    expect(findHelpCenterTheme(null)).toBeNull();
    expect(findHelpCenterTheme('made-up')).toBeNull();
  });

  it('the design setting defaults to none and forgets an unknown theme', () => {
    expect(parseSettings({}).helpCenter.design).toBeNull();
    expect(parseSettings({ helpCenter: { design: 'swiss' } }).helpCenter.design).toBe('swiss');
    expect(parseSettings({ helpCenter: { design: 'gone' } }).helpCenter.design).toBeNull();
  });
});
