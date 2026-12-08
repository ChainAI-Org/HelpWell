/**
 * The help center themes, in a real browser on desktop and phone.
 *
 * - Each theme serves the home, a collection and an article from the
 *   playground's real docs, in its own faces, with no sideways scrolling.
 * - A dark-first theme opens dark, and the reader can still switch.
 * - A theme is found with the picker's search in Settings, Help center, and
 *   choosing it saves the theme and its layout, which the layout picker shows.
 */

import { DASHBOARD_PATH, expect, HELP_PATH, signInAsAdmin, test } from '../fixtures';

/** Every theme with the layout it is designed on (HELP_CENTER_THEMES in @helpwell/core). */
const THEMES = [
  ['magazine', 'classic'],
  ['newspaper', 'classic'],
  ['soft-paper', 'classic'],
  ['notebook', 'guide'],
  ['gallery', 'hub'],
  ['poster', 'hub'],
  ['swiss', 'classic'],
  ['brutalist', 'hub'],
  ['mono', 'docs'],
  ['enterprise', 'docs'],
  ['ledger', 'classic'],
  ['terminal', 'api'],
  ['api-split', 'api'],
  ['docs-portal', 'docs'],
  ['blueprint', 'docs'],
  ['night', 'docs'],
  ['launch', 'changelog'],
  ['bulletin', 'changelog'],
  ['playful', 'hub'],
  ['community', 'hub'],
  ['concierge', 'troubleshooting'],
  ['academy', 'guide'],
  ['field-guide', 'guide'],
  ['workshop', 'troubleshooting'],
] as const;

test.describe('help center themes', () => {
  for (const [design, layout] of THEMES) {
    test(`${design}: the home, a collection and an article fit the screen`, async ({
      page,
      settings,
    }) => {
      await settings.patch({ helpCenter: { design, layout } });
      for (const path of ['', '/c/getting-started', '/getting-started/invite-your-team']) {
        await expect(async () => {
          await page.goto(`${HELP_PATH}${path}`);
          await expect(page.locator('html')).toHaveAttribute('data-hc-design', design);
        }).toPass({ timeout: 20_000 });
        await expect(page.locator('main h1').first()).toBeVisible();
        // The theme's own faces load from the help center itself.
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, `${design} ${path || '/'} scrolls sideways`).toBeLessThanOrEqual(0);
      }
    });
  }

  test('a dark-first theme opens dark, and the reader can switch to light', async ({
    page,
    settings,
  }) => {
    await settings.patch({
      helpCenter: { design: 'night', layout: 'docs', theme: { defaultTheme: 'system' } },
    });
    await expect(async () => {
      await page.goto(HELP_PATH);
      await expect(page.locator('html')).toHaveAttribute('data-hc-design', 'night');
    }).toPass({ timeout: 20_000 });
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-hw-theme', 'dark');
    const ground = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const dark = await ground();
    await page.getByRole('button', { name: 'Switch to light mode' }).click();
    await expect(html).toHaveAttribute('data-hw-theme', 'light');
    await expect.poll(ground).not.toBe(dark);
  });

  test('is found and chosen in Settings, Help center with the picker', async ({
    page,
    context,
    settings,
  }) => {
    await signInAsAdmin(context);
    await page.goto(`${DASHBOARD_PATH}/settings?tab=knowledge`);
    const picker = page.getByRole('group', { name: 'Theme', exact: true });
    await expect(picker.getByRole('radio', { name: /No theme/ })).toBeChecked();

    const search = picker.getByRole('searchbox', { name: 'Search themes' });
    const visible = picker.locator('.db-hct__opt:not(.db-hct__opt--none):visible');
    // Every theme is in one row that scrolls sideways, and the button at its end moves it.
    const all = await visible.count();
    expect(all).toBe(THEMES.length);
    const track = picker.locator('[data-hct-track]');
    expect(await track.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    await expect(picker.getByRole('button', { name: 'Earlier themes' })).toBeHidden();
    if (await page.evaluate(() => matchMedia('(hover: none)').matches)) {
      // A finger swipes the row, so the buttons for a mouse stay out of the way.
      await expect(picker.getByRole('button', { name: 'More themes' })).toBeHidden();
      await track.evaluate((el) => el.scrollBy({ left: 200 }));
      await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    } else {
      await picker.getByRole('button', { name: 'More themes' }).click();
      await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      await expect(picker.getByRole('button', { name: 'Earlier themes' })).toBeVisible();
    }

    await search.fill('terminal');
    await expect.poll(() => visible.count()).toBeLessThan(all);
    await expect(picker.getByText('Terminal', { exact: true })).toBeVisible();
    await expect(picker.getByText('Swiss grid', { exact: true })).toBeHidden();

    await search.fill('zzzz nothing like this');
    await expect(picker.locator('[data-hct-empty]')).toBeVisible();
    await expect(visible).toHaveCount(0);

    await search.fill('dev');
    await picker.getByText('Terminal', { exact: true }).click();
    // The preview shows the theme before it is published.
    const preview = page.frameLocator('[data-draft-frame]');
    await expect(preview.locator('html')).toHaveAttribute('data-hc-design', 'terminal');
    await page.getByRole('button', { name: 'Publish changes' }).click();
    await expect(page.locator('[data-draft-status]')).toContainText('Published.');
    await expect(picker.getByRole('radio', { name: /^Terminal/ })).toBeChecked();
    // The layout picker follows the theme's layout.
    const layouts = page.getByRole('group', { name: 'Layout', exact: true });
    await expect(layouts.getByRole('radio', { name: /Developer/ })).toBeChecked();
    await expect
      .poll(async () => {
        const saved = (await settings.read()) as {
          helpCenter: { design: string | null; layout: string };
        };
        return [saved.helpCenter.design, saved.helpCenter.layout];
      })
      .toEqual(['terminal', 'api']);

    await expect(async () => {
      await page.goto(HELP_PATH);
      await expect(page.locator('html')).toHaveAttribute('data-hc-design', 'terminal');
      await expect(page.locator('body')).toHaveClass('hc-l-api');
    }).toPass({ timeout: 20_000 });

    // Back to no theme: the help center is drawn as it was.
    await page.goto(`${DASHBOARD_PATH}/settings?tab=knowledge`);
    await picker.locator('.db-hct__opt--none').click();
    await page.getByRole('button', { name: 'Publish changes' }).click();
    await expect
      .poll(
        async () =>
          ((await settings.read()) as { helpCenter: { design: string | null } }).helpCenter.design,
      )
      .toBeNull();
    await expect(async () => {
      await page.goto(HELP_PATH);
      await expect(page.locator('html')).not.toHaveAttribute('data-hc-design', /.+/);
    }).toPass({ timeout: 20_000 });
  });
});
