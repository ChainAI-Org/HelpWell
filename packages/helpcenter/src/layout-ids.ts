/**
 * Which help center layouts are drawn differently from the classic pages
 * (`helpCenter.layout`). Kept apart from pages/layouts.ts so the page shell
 * can ask without importing the pages.
 */

/** The layouts pages/layouts.ts draws; `classic` is home.ts and article.ts. */
export const DRAWN_LAYOUTS = [
  'hub',
  'docs',
  'guide',
  'api',
  'troubleshooting',
  'changelog',
] as const;
export type DrawnLayout = (typeof DRAWN_LAYOUTS)[number];

/** The layout to draw, or null for the classic pages. Anything unknown is classic. */
export function drawnLayout(site: { layout?: string }): DrawnLayout | null {
  return (DRAWN_LAYOUTS as readonly string[]).includes(site.layout ?? '')
    ? (site.layout as DrawnLayout)
    : null;
}
