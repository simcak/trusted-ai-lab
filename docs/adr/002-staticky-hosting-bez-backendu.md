# ADR-002: Statický hosting bez backendu

- **Stav:** přijato
- **Datum:** 2026-11-23 (fáze 0), CSP doplněna 2026-11-28 (fáze 5)

## Kontext

Portfolio se otevírá z odkazu. Musí fungovat bez instalace, bez API klíče a s nulovými provozními
náklady, a nesmí spadnout při prezentaci. Backend by znamenal hosting, tajemství, monitoring a místo,
kde by mohla skončit data návštěvníků.

## Rozhodnutí

- Web je **čistě statický** a běží na **GitHub Pages**. Bez databáze, bez autentizace, bez serverového kódu.
- Směrování přes `HashRouter`, protože Pages neumí přepsat cestu na `index.html`.
- Deploy proběhne **jen po zeleném CI**: `deploy.yml` volá `ci.yml` jako reusable workflow.
- Pages neumí vlastní hlavičky, a proto má build **CSP jako `<meta http-equiv>`**
  ([`apps/web/csp.ts`](../../apps/web/csp.ts)).

## Zvažované možnosti

- **Malý backend (proxy na API modelu).** Skryl by klíč, ale stál by peníze, potřeboval by správu
  tajemství a otevřel by cestu pro data návštěvníků. Pro ukázku zbytečné. V produkci je to ale
  správná cesta ([production.md](../production.md)).
- **Azure Static Web Apps nebo Netlify.** Umí hlavičky (CSP, `frame-ancestors`), ale přidávají účet a
  nastavení mimo repo. GitHub Pages stačí a autor ho už má.

## Důsledky

- (+) Nulové náklady. Žádné tajemství v repu ani v CI (gitleaks to hlídá).
- (+) Co web dělá, je vidět v prohlížeči. Žádná skrytá serverová logika.
- (−) Model se nedá volat bez klíče. Řeší to replay ([ADR-003](003-replay-jako-vychozi-rezim.md)).
- (−) Meta CSP neumí `frame-ancestors`, `report-to` ani hlavičky pro Web Worker
  ([threat model](../threat-model.md)).

## Kde v kódu

[`.github/workflows/deploy.yml`](../../.github/workflows/deploy.yml),
[`apps/web/vite.config.ts`](../../apps/web/vite.config.ts), [`apps/web/csp.ts`](../../apps/web/csp.ts)
