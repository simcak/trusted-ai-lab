import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';

/**
 * Hosts the page may contact besides its own origin (connect-src). Anything else, for example a
 * script that tries to send a pasted API key or a GPX track elsewhere, is blocked by the browser.
 * - Hugging Face: the optional NER model (modul 2); downloads redirect to *.hf.co (xet bridge, CDN).
 * - Anthropic: BYOK on #/agent, only after the visitor starts a run with their own key.
 * - The compiled WebGPU libraries of the local model (one pinned repository path, modul 4).
 *
 * The WebLLM worker downloads the local model, and a worker loaded from a URL takes its policy from
 * its own HTTP response headers, which GitHub Pages cannot set. Chromium does not apply this meta
 * policy to it (checked 2026-11-28); the model hosts are listed anyway for engines that would
 * (docs/threat-model.md).
 */
export const CONNECT_HOSTS = [
  'https://huggingface.co',
  'https://*.huggingface.co',
  'https://*.hf.co',
  'https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/',
  'https://api.anthropic.com',
] as const;

/** The policy for a page whose inline scripts have these SHA-256 hashes (base64). */
export function contentSecurityPolicy(inlineScriptHashes: readonly string[]): string {
  const hashes = inlineScriptHashes.map((h) => `'sha256-${h}'`).join(' ');
  return [
    "default-src 'self'",
    // 'wasm-unsafe-eval': compiling WebAssembly (ONNX Runtime for NER), not JavaScript eval.
    // blob: transformers.js 4.3.2 imports the ONNX Runtime factory (served from this site) from a
    // blob: URL after patching it; it has no option to skip that. Creating a blob already needs
    // running script, so this adds little over 'self' (docs/threat-model.md).
    `script-src 'self' ${hashes} 'wasm-unsafe-eval' blob:`,
    `connect-src 'self' ${CONNECT_HOSTS.join(' ')}`,
    "worker-src 'self'",
    // Stylesheets only from the site; inline style attributes are how React positions sprites.
    "style-src 'self'",
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ');
}

const INLINE_SCRIPT = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g;

/**
 * Adds the policy as <meta http-equiv> to the built page (GitHub Pages cannot send headers).
 * Inline scripts (the theme script in index.html) are allowed by hash, computed at build time so
 * the hash cannot drift from the script. Build only: the dev server injects its own scripts.
 * A meta policy cannot set frame-ancestors, report-to or sandbox (docs/threat-model.md).
 */
export function cspPlugin(): Plugin {
  return {
    name: 'trusted-ai-lab:csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const hashes = [...html.matchAll(INLINE_SCRIPT)].map((m) =>
          createHash('sha256').update(m[1]!).digest('base64'),
        );
        const meta = `<meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy(hashes)}" />`;
        // Right after <meta charset>: before any script or stylesheet the policy governs.
        const charset = /<meta charset="[^"]*"\s*\/?>/i;
        if (!charset.test(html)) throw new Error('csp: <meta charset> not found in index.html');
        return html.replace(charset, (m) => `${m}\n    ${meta}`);
      },
    },
  };
}
