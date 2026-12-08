/**
 * The changelog tab's pictures of where it shows: they start from the saved settings, and a
 * managed install (no config file) is never shown a config key it cannot set.
 */

import { defaultSettings } from '@helpwell/core/settings';
import { describe, expect, it } from 'vitest';
import { configOnlyCard } from '../src/config-only.js';
import { changelogPreview, ROADMAP_LANES, roadmapPreview } from '../src/pages/changelog-preview.js';

describe('changelog previews', () => {
  const changelog = defaultSettings().changelog;

  it('starts each picture from the saved settings', () => {
    const html = String(
      changelogPreview({ ...changelog, publicPage: false, notification: 'modal', groupBy: 'date' }),
    );
    expect(html).toContain('data-public="off"');
    expect(html).toContain('data-notify="modal"');
    expect(html).toContain('data-group="date"');
    expect(html).toContain('data-for="modal"');
    const roadmap = String(roadmapPreview(changelog));
    for (const lane of ROADMAP_LANES) expect(roadmap).toContain(lane);
  });

  it('names the roadmap lanes in the picture, not as a config key, for a managed install', () => {
    expect(configOnlyCard('changelog', { contentMode: 'managed' })).toBeNull();
    expect(String(configOnlyCard('changelog'))).toContain('changelog.roadmap.statuses');
  });
});
