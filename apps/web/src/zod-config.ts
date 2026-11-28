import { z } from 'zod';

/**
 * zod compiles parsers with `new Function` when it may, and probes for that on the first parse.
 * The site's Content-Security-Policy forbids eval (apps/web/csp.ts), and the browser reports the
 * probe as a violation even though zod catches it. Jitless parsing is slower, but the data here
 * is small. Imported first in main.tsx, before any module that parses.
 */
z.config({ jitless: true });
