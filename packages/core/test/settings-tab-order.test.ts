import { describe, expect, it } from 'vitest';
import { defaultSettings, mergeSettings, orderedTabs, parseSettings } from '../src/settings.js';

describe('the widget tab order', () => {
  it('starts in the built-in order and a saved order replaces it', () => {
    expect(defaultSettings().widget.tabOrder).toEqual([
      'home',
      'messages',
      'help',
      'updates',
      'roadmap',
    ]);
    const merged = mergeSettings(defaultSettings(), { widget: { tabOrder: ['help', 'home'] } });
    expect(merged.widget.tabOrder).toEqual(['help', 'home']);
    expect(orderedTabs(merged.widget.tabOrder)).toEqual([
      'help',
      'home',
      'messages',
      'updates',
      'roadmap',
    ]);
  });

  it('turns down a tab it does not know', () => {
    expect(() => parseSettings({ widget: { tabOrder: ['home', 'shop'] } })).toThrow();
    expect(orderedTabs(['home', 'home', 'shop'])).toEqual([
      'home',
      'messages',
      'help',
      'updates',
      'roadmap',
    ]);
  });
});
