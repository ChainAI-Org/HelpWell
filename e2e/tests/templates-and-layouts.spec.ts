/**
 * The knowledge base's template library and the help center layouts, in a
 * real browser on desktop and phone.
 *
 * - The library filters as someone types, moves with the arrow keys, shows
 *   the picked template, and starts a new article from it without saving.
 * - Each layout serves its own home, collection and article pages from the
 *   playground's real docs, fits a phone without sideways scrolling, and is
 *   chosen from Settings, Help center with the picker.
 */

import {
  DASHBOARD_PATH,
  expect,
  HELP_PATH,
  type SettingsControl,
  signInAsAdmin,
  test,
} from '../fixtures';

const LAYOUTS = ['classic', 'hub', 'docs', 'guide', 'api', 'troubleshooting', 'changelog'] as const;

test.describe('the template library', () => {
  test.beforeEach(async ({ context }) => {
    await signInAsAdmin(context);
  });

  test('filters, moves with the keyboard, and starts an unsaved article', async ({ page }) => {
    await page.goto(`${DASHBOARD_PATH}/knowledge`);
    // "New article" is one menu: a blank article, or a template.
    await page.locator('.db-kb__new > summary').click();
    await page.getByRole('link', { name: 'From template' }).click();
    await expect(page).toHaveURL(/\/knowledge\/_templates/);

    const search = page.getByRole('searchbox', { name: 'Search templates' });
    const list = page.locator('[data-tpl-list]');
    const shown = list.locator('[data-tpl-item]:not([hidden])');
    const all = await shown.count();
    expect(all).toBeGreaterThanOrEqual(20);

    await search.fill('troubleshooting');
    await expect.poll(() => shown.count()).toBeLessThan(all);
    await expect(shown.first()).toContainText(/troubleshooting/i);

    await search.fill('zzzz nothing like this');
    await expect(list.locator('[data-tpl-none]')).toBeVisible();
    await expect(shown).toHaveCount(0);

    // Arrow down from the box lands on the first template, then the next.
    await search.fill('troubleshooting');
    await search.press('ArrowDown');
    await expect(shown.nth(0).locator('a')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(shown.nth(1).locator('a')).toBeFocused();

    await list
      .locator('a.db-tpl-item', {
        has: page.locator('.db-tpl-item__name', { hasText: /^Troubleshooting article$/ }),
      })
      .click();
    await expect(page.locator('#db-tpl-name')).toHaveText('Troubleshooting article');
    await expect(page.locator('.db-tpl-sheet')).toContainText('are not arriving');
    await expect(page.locator('.db-tpl-sheet')).not.toContainText('{{brand.name}}');
    // The placeholders to fill in are marked in the preview.
    await expect(page.locator('.db-tpl-sheet .db-slot').first()).toBeVisible();

    await page.getByRole('link', { name: 'Use this template' }).click();
    await expect(page).toHaveURL(/\/knowledge\/new\?template=troubleshooting-article/);
    await expect(page.getByText('Nothing is saved yet.')).toBeVisible();
    const title = page.locator('input[name="title"]');
    await expect(title).toHaveValue(/are not arriving$/);
    await expect(title).not.toHaveValue(/\{\{/);
  });
});

test.describe('help center layouts', () => {
  for (const layout of LAYOUTS) {
    test(`${layout}: the home, a collection and an article fit the screen`, async ({
      page,
      settings,
    }) => {
      await useLayout(settings, layout);
      for (const path of ['', '/c/getting-started', '/getting-started/invite-your-team']) {
        await expect(async () => {
          await page.goto(`${HELP_PATH}${path}`);
          const body = page.locator('body');
          if (layout === 'classic') await expect(body).not.toHaveAttribute('class', /hc-l-/);
          else await expect(body).toHaveClass(`hc-l-${layout}`);
        }).toPass({ timeout: 20_000 });
        await expect(page.locator('main h1').first()).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, `${layout} ${path || '/'} scrolls sideways`).toBeLessThanOrEqual(0);
      }
    });
  }

  test('docs: the sidebar marks the article, and folds away on a phone', async ({
    page,
    settings,
    isMobile,
  }) => {
    await useLayout(settings, 'docs');
    await expect(async () => {
      await page.goto(`${HELP_PATH}/getting-started/invite-your-team`);
      await expect(page.locator('body')).toHaveClass('hc-l-docs');
    }).toPass({ timeout: 20_000 });
    const current = page.locator('.hc-sidenav a[aria-current="page"]');
    if (isMobile) {
      await expect(page.locator('.hc-docs__tree')).toBeHidden();
      await page.getByText('Browse the docs').click();
      await expect(current.first()).toBeVisible();
    } else {
      await expect(page.locator('.hc-docs__fold')).toBeHidden();
      await expect(page.locator('.hc-docs__tree').locator(current)).toBeVisible();
    }
    await expect(current.first()).toHaveText(/invite your team/i);
  });

  test('troubleshooting: a problem opens to its short answer', async ({ page, settings }) => {
    await useLayout(settings, 'troubleshooting');
    await expect(async () => {
      await page.goto(HELP_PATH);
      await expect(page.locator('body')).toHaveClass('hc-l-troubleshooting');
    }).toPass({ timeout: 20_000 });
    const problems = page.locator('.hc-problem');
    await expect(problems.first()).toHaveAttribute('open', '');
    const second = problems.nth(1);
    if ((await problems.count()) > 1) {
      await second.locator('summary').click();
      await expect(second).toHaveAttribute('open', '');
      await expect(second.getByRole('link', { name: 'Read the fix' })).toBeVisible();
    }
  });

  test('is chosen in Settings, Help center with the picker', async ({
    page,
    context,
    settings,
  }) => {
    await signInAsAdmin(context);
    await page.goto(`${DASHBOARD_PATH}/settings?tab=knowledge`);
    const picker = page.getByRole('group', { name: 'Layout' });
    await expect(picker.getByRole('radio', { name: /Classic/ })).toBeChecked();

    await picker.getByText('Step-by-step guide').click();
    // A draft first: the preview shows it, nothing is saved until "Publish changes".
    await expect(page.locator('[data-draft-status]')).toHaveText('1 unpublished change');
    await expect(page.locator('[data-draft-frame]')).toHaveAttribute('src', /preview=/);
    expect(((await settings.read()) as { helpCenter: { layout: string } }).helpCenter.layout).toBe(
      'classic',
    );
    await page.getByRole('button', { name: 'Publish changes' }).click();
    await expect(page.locator('[data-draft-status]')).toContainText('Published.');
    await expect(picker.getByRole('radio', { name: /Step-by-step guide/ })).toBeChecked();
    const saved = (await settings.read()) as { helpCenter: { layout: string } };
    expect(saved.helpCenter.layout).toBe('guide');

    // The arrow keys move between layouts, and publishing saves the last one.
    await picker.getByRole('radio', { name: /Step-by-step guide/ }).press('ArrowRight');
    await page.getByRole('button', { name: 'Publish changes' }).click();
    await expect
      .poll(
        async () =>
          ((await settings.read()) as { helpCenter: { layout: string } }).helpCenter.layout,
      )
      .toBe('api');

    await expect(async () => {
      await page.goto(HELP_PATH);
      await expect(page.locator('body')).toHaveClass('hc-l-api');
    }).toPass({ timeout: 20_000 });
  });
});

async function useLayout(settings: SettingsControl, layout: (typeof LAYOUTS)[number]) {
  await settings.patch({ helpCenter: { layout } });
}
