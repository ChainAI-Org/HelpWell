/**
 * Putting a help center theme (`helpCenter.design`) on a site.
 *
 * A theme brings its own type, hero and cards, so the settings it replaces
 * are set aside while it is on: the body and headline faces become the
 * theme's, the hero and the under cards are drawn by the theme, and the
 * light ground is the theme's own. The brand's accent and logos are kept:
 * they are what make a theme look like the product it belongs to.
 */

import {
  findHelpCenterTheme,
  type HelpCenterThemeSpec,
  type ThemeFont,
} from '@helpwell/core/settings';
import type { WebFontFamily } from '@helpwell/ui';
import type { SiteContext } from './layout.js';

/** The theme a site is drawn in, or null for none (or an id that is no longer known). */
export function siteTheme(site: Pick<SiteContext, 'design'>): HelpCenterThemeSpec | null {
  return findHelpCenterTheme(site.design ?? null);
}

/** The site as its theme draws it. A site without a theme is returned unchanged. */
export function applyTheme<T extends SiteContext>(site: T): T {
  const theme = siteTheme(site);
  if (!theme) return site;
  return {
    ...site,
    font: theme.type.body,
    headlineFont: theme.type.headline,
    background: undefined,
    hero: 'flat',
    underCards: false,
  };
}

/** The faces a theme's pages use, for the help center to declare. */
export function themeFontFamilies(theme: HelpCenterThemeSpec): WebFontFamily[] {
  const faces: ThemeFont[] = [theme.type.body, theme.type.headline];
  if (theme.type.mono) faces.push(theme.type.mono);
  // The interface's own face stays declared: the base styles fall back to it.
  return [...new Set<WebFontFamily>(['Plus Jakarta Sans', ...faces])];
}
