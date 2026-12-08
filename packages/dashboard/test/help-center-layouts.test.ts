/**
 * The help center layout picker on Settings, Help center: a radio card per
 * layout, the saved one checked, each saving `helpCenter.layout`.
 */

import { HELP_CENTER_LAYOUTS } from '@helpwell/core/settings';
import { describe, expect, it } from 'vitest';
import { layoutPicker } from '../src/pages/help-center-layouts.js';

describe('layoutPicker', () => {
  it('offers every layout, with the saved one checked', () => {
    const markup = layoutPicker('docs').value;
    const radios = [...markup.matchAll(/<input type="radio"[^>]*>/g)].map((m) => m[0]);
    expect(radios).toHaveLength(HELP_CENTER_LAYOUTS.length);
    for (const radio of radios) {
      expect(radio).toContain('name="helpCenterLayout"');
      expect(radio).toContain('data-patch="helpCenter.layout"');
    }
    expect(radios.filter((r) => r.includes(' checked'))).toEqual([
      '<input type="radio" name="helpCenterLayout" value="docs" data-patch="helpCenter.layout" checked>',
    ]);
    for (const layout of HELP_CENTER_LAYOUTS) {
      expect(markup).toContain(layout.name);
      expect(markup).toContain(layout.summary.replaceAll('"', '&quot;'));
    }
    // A group with a name for screen readers, drawings hidden from them.
    expect(markup).toContain('<legend class="db-hcl__legend">Layout</legend>');
    expect(markup.match(/class="db-hcl__thumb" aria-hidden="true"/g)).toHaveLength(
      HELP_CENTER_LAYOUTS.length,
    );
  });

  it('marks classic as the default', () => {
    const markup = layoutPicker('classic').value;
    expect(markup).toMatch(/value="classic" data-patch="helpCenter.layout" checked/);
    expect(markup).toContain('Classic <span class="db-hcl__default">Default</span>');
  });
});
