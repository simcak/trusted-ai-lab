import { z } from 'zod';

/**
 * zod compiles parsers with `new Function` when it may, and probes for that on the first parse.
 * The site's Content-Security-Policy forbids eval (apps/web/csp.ts), and the browser reports the
 * probe as a violation even though zod catches it. Jitless parsing is slower, but the data here
 * is small.
 *
 * Imported first by every module page (the only code that parses), not by main.tsx: the landing
 * does not need zod, and the initial bundle stays without it. The e2e tests fail on any CSP
 * violation, so a page that forgets the import is caught.
 */
z.config({ jitless: true });
