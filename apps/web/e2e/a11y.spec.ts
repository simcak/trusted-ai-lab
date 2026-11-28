import AxeBuilder from '@axe-core/playwright';
import type { Browser, Page } from '@playwright/test';
import { expect, hideWebGpu, modules, test } from './fixtures.ts';

/** WCAG 2.2 level A and AA rules of axe-core. */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/**
 * Rules that crash the page process of Playwright's Firefox build on the module pages
 * (2026-11-28, axe-core 4.14.1, Playwright 1.65.1; found rule by rule, the trigger is the footer
 * disclaimer). They check ARIA roles, attributes and names in the DOM, which does not depend on
 * the engine, so Chromium and WebKit cover them; colour contrast still runs in Firefox.
 */
const FIREFOX_CRASHING_RULES = [
  'aria-allowed-attr',
  'aria-conditional-attr',
  'aria-prohibited-attr',
  'label-content-name-mismatch',
  'nested-interactive',
  'target-size',
];

/** Violations as short strings, so a failing test says what and where. */
async function violations(page: Page): Promise<string[]> {
  const builder = new AxeBuilder({ page }).withTags(WCAG);
  if (page.context().browser()?.browserType().name() === 'firefox') {
    builder.disableRules(FIREFOX_CRASHING_RULES);
  }
  const { violations } = await builder.analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`));
}

/** Reduced motion: axe sees the final frame of every animation, not a frame in between. */
async function open(browser: Browser, theme: 'light' | 'dark', hash: string) {
  const context = await browser.newContext({ colorScheme: theme, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.addInitScript(hideWebGpu);
  await page.goto(`./${hash}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  return { context, page };
}

const focusedId = (page: Page) => page.evaluate(() => document.activeElement?.id ?? '');

for (const theme of ['light', 'dark'] as const) {
  test(`landing has no WCAG violations (${theme})`, async ({ browser }) => {
    const { context, page } = await open(browser, theme, '');
    expect(await violations(page)).toEqual([]);
    await context.close();
  });

  for (const m of modules) {
    test(`${m.hash} has no WCAG violations, also with „Pod kapotou“ and „Pojmy“ open (${theme})`, async ({
      browser,
    }) => {
      const { context, page } = await open(browser, theme, m.hash);
      expect(await violations(page), 'page').toEqual([]);

      await page.getByRole('button', { name: 'Pod kapotou' }).click();
      const drawer = page.getByRole('dialog');
      await expect(drawer).toBeVisible();
      await drawer.locator('details').evaluateAll((all) => {
        for (const d of all) (d as HTMLDetailsElement).open = true;
      });
      expect(await violations(page), 'Pod kapotou').toEqual([]);
      await page.keyboard.press('Escape');

      await page.getByRole('button', { name: 'Pojmy' }).click();
      expect(await violations(page), 'Pojmy').toEqual([]);
      await context.close();
    });
  }

  test(`agent run with an approval and local coach with a sample have no WCAG violations (${theme})`, async ({
    browser,
  }) => {
    test.setTimeout(60_000);
    const agent = await open(browser, theme, '#/agent?scenario=s2-injekce');
    await agent.page.getByRole('button', { name: 'Spustit', exact: true }).click();
    const dialog = agent.page.getByTestId('approval-dialog');
    await expect(dialog).toBeVisible({ timeout: 20_000 });
    expect(await violations(agent.page), 'approval').toEqual([]);
    await dialog.getByRole('button', { name: 'Pokračovat' }).click();
    await expect(agent.page.getByTestId('agent-answer')).toBeVisible({ timeout: 20_000 });
    expect(await violations(agent.page), 'answer').toEqual([]);
    await agent.context.close();

    const local = await open(browser, theme, '#/local');
    await local.page.getByRole('button', { name: /Celý týden/ }).click();
    await expect(local.page.getByTestId('metrics')).toBeVisible();
    expect(await violations(local.page), 'local').toEqual([]);
    await local.context.close();
  });
}

test('the skip link moves focus to the main content', async ({ page, browserName }) => {
  await page.goto('./');
  // Safari moves through links only with Option+Tab (or with „Press Tab to highlight each item“).
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await expect(page.getByRole('link', { name: 'Přeskočit na obsah' })).toBeFocused();
  await page.keyboard.press('Enter');
  expect(await focusedId(page)).toBe('main');
  await expect(page).toHaveURL(/#\/$|\/$/);
});

test('a new page starts at the top with focus on the main content', async ({ page }) => {
  await page.goto('./#/pii');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page
    .getByRole('navigation', { name: 'Projekty' })
    .getByRole('link', { name: 'Agent pod kontrolou' })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Agent pod kontrolou' })).toBeVisible();
  await expect.poll(() => focusedId(page)).toBe('main');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('the landing scene pauses and plays with the keyboard', async ({ page }) => {
  await page.goto('./');
  const pause = page.getByRole('button', { name: 'Pozastavit animaci' });
  await pause.focus();
  await page.keyboard.press('Enter');
  const play = page.getByRole('button', { name: 'Přehrát animaci' });
  await expect(play).toBeFocused();
  await page.keyboard.press(' ');
  await expect(pause).toBeFocused();
});

test('„Pod kapotou“ opens and closes with the keyboard and gives focus back', async ({ page }) => {
  await page.goto('./#/pii');
  const opener = page.getByRole('button', { name: 'Pod kapotou' });
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(opener).toBeFocused();
});

test('the approval dialog works with the keyboard alone and focus stays in the page', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto('./#/agent?scenario=s2-injekce');
  await page.getByRole('button', { name: 'Spustit', exact: true }).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByTestId('approval-dialog');
  await expect(dialog).toBeVisible({ timeout: 20_000 });
  await expect(dialog.getByRole('button', { name: 'Pokračovat' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  // Not <body>: the next Tab would start from the top of the page. The answer arrives in the chat.
  expect(await focusedId(page)).toBe('agent-chat');
});
