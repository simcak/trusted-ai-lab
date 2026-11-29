# ADR-001: Monorepo se sdílenými balíčky

- **Stav:** přijato
- **Datum:** 2026-11-23 (fáze 0)

## Kontext

Čtyři moduly webu sdílejí logiku: agent i lokální trenér používají detekci osobních údajů, každé volání
modelu jde přes stejné rozhraní a stejný záznam kroků (trace). Kdyby každý modul měl vlastní kopii,
pravidla by se rozešla a nedala by se testovat samostatně. `pii-cz` má být navíc publikovatelná na npm.

## Rozhodnutí

Jedno repo s **pnpm workspaces**: `apps/web` a balíčky `pii-cz`, `llm-core`, `agent-runtime`,
`intake-rules`. Balíčky exportují zdrojové `.ts` (`exports: ./src/index.ts`) bez build kroku a používají
jen „erasable“ syntaxi TypeScriptu, takže je Node spustí přímo (skripty v `scripts/`, evaly). Jen
`pii-cz` má build pro npm (`tsc` → `dist`).

## Zvažované možnosti

- **Jeden balíček s moduly ve složkách.** Hranice by hlídala jen disciplína. Balíček nelze vydat zvlášť.
- **Více repozitářů.** Každá změna rozhraní by znamenala koordinované vydání. Pro jednoho autora zbytečná režie.
- **Monorepo s build krokem v každém balíčku.** Pomalejší cyklus a riziko, že web přeloží jinou verzi, než testují testy.

## Důsledky

- (+) Agent a trenér importují `pii-cz`, nekopírují ji. Změna pravidla se projeví všude a otestuje se jednou.
- (+) Skripty pro evaly a nahrávání běží nad stejným kódem jako prohlížeč.
- (−) Balíčky nemají vlastní verze. Pro web to nevadí, pro npm (`pii-cz`) se verze řeší až při vydání.
- (−) Nutná disciplína v importech (přípona `.ts`, `erasableSyntaxOnly`), kterou hlídá `tsc`.

## Kde v kódu

[`pnpm-workspace.yaml`](../../pnpm-workspace.yaml), [`tsconfig.base.json`](../../tsconfig.base.json),
[`packages/`](../../packages/)
