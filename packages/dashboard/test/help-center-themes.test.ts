/**
 * The help center theme picker on Settings, Help center: "No theme" first
 * and checked by default, then every theme in its group, each saving the
 * theme and its layout in one change, with a drawing set in its own faces.
 */

import { HELP_CENTER_THEMES, THEME_GROUPS } from '@helpwell/core/settings';
import { describe, expect, it } from 'vitest';
import { clientScriptFile } from '../src/client/index.js';
import { THEME_PICKER_JS } from '../src/client/settings.js';
import { themePicker } from '../src/pages/help-center-themes.js';

const radios = (markup: string) =>
  [...markup.matchAll(/<input type="radio" name="helpCenterDesign"[^>]*>/g)].map((m) => m[0]);
const decode = (value: string) => value.replaceAll('&quot;', '"').replaceAll('&amp;', '&');

describe('themePicker', () => {
  it('starts with no theme, checked by default', () => {
    const markup = themePicker(null).value;
    const all = radios(markup);
    expect(all).toHaveLength(HELP_CENTER_THEMES.length + 1);
    const checked = all.filter((r) => r.includes(' checked'));
    expect(checked).toHaveLength(1);
    expect(decode(checked[0]!)).toContain('value="{"design":null}"');
    expect(markup).toContain('No theme <span class="db-hct__default">Default</span>');
  });

  it('offers every theme, saving the theme and its layout together', () => {
    const markup = themePicker('swiss').value;
    for (const radio of radios(markup)) {
      expect(radio).toContain('name="helpCenterDesign"');
      expect(radio).toContain('data-patch="helpCenter" data-patch-type="json"');
    }
    for (const theme of HELP_CENTER_THEMES) {
      const value = JSON.stringify({ design: theme.id, layout: theme.layout });
      const radio = radios(markup).find((r) => decode(r).includes(`value="${value}"`));
      expect(radio, theme.id).toBeTruthy();
      expect(radio).toContain(`data-layout="${theme.layout}"`);
      expect(JSON.parse(value)).toEqual({ design: theme.id, layout: theme.layout });
      expect(markup).toContain(theme.name);
    }
    const checked = radios(markup).filter((r) => r.includes(' checked'));
    expect(checked).toHaveLength(1);
    expect(decode(checked[0]!)).toContain('"design":"swiss"');
  });

  it('groups the themes in order, each with a heading', () => {
    const markup = themePicker(null).value;
    const headings = [...markup.matchAll(/<h3 class="db-hct__heading">([^<]+)<\/h3>/g)].map(
      (m) => m[1],
    );
    expect(headings).toEqual([...THEME_GROUPS]);
    // Each theme sits in its own group's section.
    const sections = markup.split('<section class="db-hct__group"').slice(1);
    for (const [index, group] of THEME_GROUPS.entries()) {
      for (const theme of HELP_CENTER_THEMES.filter((t) => t.group === group)) {
        expect(sections[index]).toContain(theme.name);
      }
    }
    // All of them are in one row that scrolls, "No theme" first: nothing waits behind a button.
    const track = markup.slice(markup.indexOf('data-hct-track'));
    expect(track.indexOf('db-hct__opt--none')).toBeLessThan(track.indexOf('db-hct__heading'));
    expect(markup).not.toContain('Show all');
    expect(markup).toContain('data-hct-nudge="-1" aria-label="Earlier themes" hidden');
    expect(markup).toContain('data-hct-nudge="1" aria-label="More themes" hidden');
    // The chosen theme's sentence is under the row.
    expect(markup).toContain('data-hct-about aria-live="polite"><strong>No theme</strong>');
    expect(themePicker('swiss').value).toMatch(
      /data-hct-about[^>]*><strong>Swiss grid<\/strong> \S/,
    );
  });

  it('draws each theme in its own faces and neutrals, with the help center accent', () => {
    const markup = themePicker(null, {
      accent: '#0F7B6C',
      fontsPath: '/admin/helpwell/_fonts',
    }).value;
    expect(markup.match(/class="db-hct__thumb" aria-hidden="true"/g)).toHaveLength(
      HELP_CENTER_THEMES.length,
    );
    expect(markup).toContain('--hct-accent:#0F7B6C');
    for (const theme of HELP_CENTER_THEMES) {
      expect(markup).toContain(`--tlg:${theme.light.ground}`);
      expect(markup).toContain(`--tdg:${theme.dark.ground}`);
      expect(markup).toContain(`font-family: ${JSON.stringify(theme.type.headline)}`);
    }
    expect(markup).toContain('/admin/helpwell/_fonts/newsreader-latin.woff2');
    // No fonts route, no faces declared.
    expect(themePicker(null).value).not.toContain('@font-face');
  });

  it('refuses an accent that is not a colour', () => {
    const markup = themePicker(null, { accent: 'red;}</style><script>' }).value;
    expect(markup).toContain('--hct-accent:#7A3BEB');
    expect(markup).not.toContain('<script>');
  });

  it('is searchable by name, summary, group and keywords', () => {
    const markup = decode(themePicker(null).value);
    expect(markup).toContain('data-hct-search');
    for (const theme of HELP_CENTER_THEMES) {
      const text = markup
        .split('data-hct-text="')
        .slice(1)
        .find((chunk) => chunk.includes(`"design":"${theme.id}"`));
      expect(text, theme.id).toBeTruthy();
      for (const word of [theme.group, ...theme.keywords]) {
        expect(text!.toLowerCase()).toContain(word.toLowerCase());
      }
    }
  });

  it('offers the brand colors first, then ready-made ones and any color, and how much of it', () => {
    const markup = themePicker('swiss', {
      accent: '#0f7b6c',
      tone: 'tinted',
      brandColors: ['#0F7B6C', '#F0EAFE', 'red', '#231F33'],
    }).value;
    const brand = markup.slice(
      markup.indexOf('Your brand'),
      markup.indexOf('db-hct-colors__group">'),
    );
    // Too light to carry text (a tint) and anything not a colour are left out.
    expect(brand).toContain('value="#0F7B6C"');
    expect(brand).toContain('value="#231F33"');
    expect(brand).not.toContain('#F0EAFE');
    expect(markup).toMatch(/value="#0F7B6C" data-patch="helpCenter.theme.accent" checked/);
    expect(markup).toContain('value="#1F6FEB" data-patch="helpCenter.theme.accent"');
    expect(markup).toContain('<input type="color" name="hcAccent" value="#0f7b6c"');
    expect(markup).toContain('data-tone="tinted"');
    expect(markup).toMatch(/value="tinted" data-patch="helpCenter.theme.tone" checked/);
    expect(themePicker(null).value).not.toContain('Your brand');
  });

  it('follows the copy and design rules', () => {
    const markup = themePicker(null).value;
    expect(markup).not.toMatch(/text-transform:\s*uppercase/);
    expect(markup).not.toMatch(/border-(left|inline-start):/);
    expect(markup).toContain('prefers-reduced-motion: reduce');
    expect(markup).toContain('#F0EAFE');
    expect(markup).toContain('#6A2FD6');
    expect(markup).not.toMatch(/centre/i);
  });

  it('ships its behaviour as a served script, not inline', () => {
    expect(themePicker(null).value).not.toContain('<script');
    expect(clientScriptFile('theme-picker')).toMatch(/^theme-picker\.[0-9a-f]{12}\.js$/);
    expect(THEME_PICKER_JS).toContain('helpCenterLayout');
    expect(() => new Function(THEME_PICKER_JS)).not.toThrow();
  });
});
