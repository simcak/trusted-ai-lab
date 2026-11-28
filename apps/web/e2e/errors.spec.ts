import { test as base, expect } from '@playwright/test';
import { hideWebGpu, reportCspViolations } from './fixtures.ts';

/**
 * Error and empty states: what a visitor sees when something fails. These tests provoke errors on
 * purpose, so they do not use the console-error guard; an uncaught exception or a CSP violation
 * still fails them (that would be a crash or a policy gap, not a handled error).
 */
const test = base.extend<{ uncaught: string[] }>({
  uncaught: [
    async ({ page }, use) => {
      await page.addInitScript(reportCspViolations);
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));
      page.on('console', (msg) => {
        if (msg.text().startsWith('CSP violation')) errors.push(msg.text());
      });
      await use(errors);
      expect(errors, 'uncaught exceptions').toEqual([]);
    },
    { auto: true },
  ],
});

test('a module chunk that fails to load shows the error page, and the rest of the site works', async ({
  page,
}) => {
  await page.route(/\/assets\/PiiPage-[^/]*\.js$/, (route) => route.abort());
  await page.goto('./#/pii');
  await expect(page.getByRole('alert')).toContainText('Něco se pokazilo');
  await expect(page.getByRole('button', { name: 'Načíst znovu' })).toBeVisible();
  await expect(page).toHaveTitle('Něco se pokazilo · Bezpečná AI v praxi');

  // The header still works and the error does not stick to other pages.
  await page
    .getByRole('navigation', { name: 'Projekty' })
    .getByRole('link', { name: 'Rozcestník' })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Rozcestník' })).toBeVisible();
});

test('local coach: a broken or unknown file gets a message with its name, nothing is sent', async ({
  page,
}) => {
  await page.addInitScript(hideWebGpu);
  await page.goto('./#/local');
  await page.waitForLoadState('networkidle');
  const requests: string[] = [];
  page.on('request', (req) => requests.push(req.url()));

  await page.getByTestId('activity-file').setInputFiles([
    { name: 'poskozeny.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from('<gpx><trk>') },
    { name: 'poznamky.txt', mimeType: 'text/plain', buffer: Buffer.from('Běh v pondělí.') },
  ]);
  const alerts = page.getByRole('alert');
  await expect(alerts.filter({ hasText: 'poskozeny.gpx' })).toBeVisible();
  await expect(alerts.filter({ hasText: 'poznamky.txt: Tohle není soubor GPX' })).toBeVisible();
  await expect(page.getByTestId('network-after-file')).toHaveText('0');
  expect(requests).toEqual([]);
});

test('BYOK: a rejected key gets a plain message, not a stack trace', async ({ page }) => {
  const cors = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'POST, OPTIONS',
  };
  await page.route('https://api.anthropic.com/**', (route) =>
    route.request().method() === 'OPTIONS'
      ? route.fulfill({ status: 204, headers: cors })
      : route.fulfill({
          status: 401,
          headers: { ...cors, 'content-type': 'application/json' },
          // Shape of the API's error body; a test fixture, not a real response.
          body: JSON.stringify({
            type: 'error',
            error: { type: 'authentication_error', message: 'invalid x-api-key' },
          }),
        }),
  );
  await page.goto('./#/agent');
  const panel = page.getByTestId('byok-panel');
  await panel.locator('summary').click();
  await panel.getByLabel('API klíč Anthropic').fill('test-key-not-real');
  await panel.getByRole('button', { name: 'Spustit s vlastním klíčem' }).click();
  await expect(page.getByTestId('agent-error')).toContainText('Klíč nebyl přijat');
  await expect(page.getByTestId('agent-error')).not.toContainText('invalid x-api-key');
});

test('NER that cannot be downloaded leaves the rules running', async ({ page }) => {
  await page.route(/huggingface\.co|\.hf\.co/, (route) => route.abort());
  await page.goto('./#/pii');
  const found = page.getByText(/Nalezeno: \d+/).first();
  const before = await found.textContent();
  await page.getByRole('button', { name: /^\+ AI na jména/ }).click();
  await expect(page.getByRole('alert')).toContainText('Model se nepodařilo načíst');
  await expect(found).toHaveText(before!);
});

test('local coach: WebGPU without a usable graphics adapter (Firefox today) explains why and keeps the rule summary', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(Navigator.prototype, 'gpu', {
      get: () => ({ requestAdapter: () => Promise.resolve(null) }),
      configurable: true,
    }),
  );
  await page.goto('./#/local');
  await expect(page.getByTestId('webgpu-unsupported')).toContainText(
    'nenašel použitelnou grafickou kartu',
  );
  await page.getByRole('button', { name: /Celý týden/ }).click();
  await expect(page.getByTestId('coach-template')).toContainText('Za týden: 3 aktivity');
  await expect(page.getByRole('button', { name: /Stáhnout a spustit/ })).toHaveCount(0);
});
