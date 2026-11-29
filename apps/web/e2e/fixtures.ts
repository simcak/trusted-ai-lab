import { test as base, expect } from '@playwright/test';

export { expect };

/** Reports Content-Security-Policy violations as console errors (the same in every engine). */
export const reportCspViolations = () =>
  document.addEventListener('securitypolicyviolation', (e) =>
    console.error(`CSP violation: ${e.effectiveDirective} ${e.blockedURI}`),
  );

/** Fails any test that logs a console error, breaks the CSP or throws an uncaught exception. */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      await page.addInitScript(reportCspViolations);
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      page.on('pageerror', (err) => errors.push(err.message));
      await use(errors);
      expect(errors, 'console errors').toEqual([]);
    },
    { auto: true },
  ],
});

export const modules = [
  { hash: '#/intake', title: 'Rozcestník', question: 'Má to vůbec být AI?' },
  { hash: '#/pii', title: 'Ochrana dat', question: 'Co nesmí odejít do modelu?' },
  { hash: '#/agent', title: 'Agent pod kontrolou', question: 'Jak AI bezpečně jedná?' },
  { hash: '#/local', title: 'Lokálně', question: 'Co když data nesmí opustit zařízení?' },
];

/** Headless browsers may or may not expose WebGPU; hiding it makes the fallback deterministic. */
export const hideWebGpu = () =>
  Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined, configurable: true });
