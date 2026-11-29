# Architecture Decision Records

Krátká rozhodnutí ve formátu [MADR](https://adr.github.io/madr/): kontext, rozhodnutí, zvažované
možnosti, důsledky a kde je to v kódu. Drobnější rozhodnutí s datem jsou v [`CLAUDE.md`](../../CLAUDE.md)
v sekci „Změny“.

| ADR                                             | Rozhodnutí                                  | Datum      |
| ----------------------------------------------- | ------------------------------------------- | ---------- |
| [001](001-monorepo-a-sdilene-balicky.md)        | Monorepo se sdílenými balíčky               | 2026-11-23 |
| [002](002-staticky-hosting-bez-backendu.md)     | Statický hosting bez backendu               | 2026-11-23 |
| [003](003-replay-jako-vychozi-rezim.md)         | Replay jako výchozí režim                   | 2026-11-23 |
| [004](004-abstrakce-llmprovider.md)             | Abstrakce `LlmProvider` a BYOK z prohlížeče | 2026-11-23 |
| [005](005-vlastni-agent-loop.md)                | Vlastní smyčka agenta místo frameworku      | 2026-11-24 |
| [006](006-guardrails-jako-samostatna-vrstva.md) | Guardrails jako samostatná vrstva           | 2026-11-24 |
| [007](007-pii-validatory-pred-ml.md)            | PII: deterministické validátory před ML     | 2026-11-23 |
| [008](008-lokalni-model-pro-citliva-data.md)    | Lokální model pro data, která nesmí ven     | 2026-11-25 |
| [009](009-minimalizace-dat-do-llm.md)           | Minimalizace dat posílaných do LLM          | 2026-11-24 |
| [010](010-intake-bez-llm.md)                    | Intake (Rozcestník) bez LLM                 | 2026-11-24 |
