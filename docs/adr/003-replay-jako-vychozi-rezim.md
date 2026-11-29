# ADR-003: Replay (přehrání nahrávky) jako výchozí režim

- **Stav:** přijato
- **Datum:** 2026-11-23 (fáze 0), podoba nahrávek 2026-11-24 (fáze 3)

## Kontext

Agent má ukázat skutečné chování modelu, ale web nemá backend ani klíč ([ADR-002](002-staticky-hosting-bez-backendu.md)).
Ručně psané odpovědi by byly podvod (pravidlo 6 v CLAUDE.md). Živé volání při každé návštěvě by stálo
peníze a pokaždé dopadlo jinak.

## Rozhodnutí

- Autor scénáře **jednou nahraje se skutečným modelem** (`pnpm record:agent`) a web je přehrává.
- **Nahrávka obsahuje jen odpovědi modelu a rozhodnutí člověka.** Smyčka agenta, pravidla, nástroje a
  `pii-cz` běží v prohlížeči živě nad stejným kódem.
- Každý krok nese **SHA-256 kanonického požadavku**. `pnpm evals:check` v CI přehraje všech 12 nahrávek
  bez sítě a selže, když kód posílá modelu něco jiného než při nahrání. Pak je potřeba nahrát znovu.
- Každá nahrávka nese model, datum, verzi promptu, rozhraní a limity pravidel.

## Zvažované možnosti

- **Nahrát celý trace včetně rozhodnutí pravidel.** Web by jen přehrával obrázky a nedokazoval by, že
  pravidla v kódu opravdu fungují.
- **Ručně psané fixture.** Rychlé, ale nepoctivé. Zůstalo jen u náhledu z fáze 0, a to s viditelným
  štítkem. Ve fázi 3 je pryč.
- **Jen BYOK.** Bez vlastního klíče by stránka nic neukázala.

## Důsledky

- (+) Web funguje bez sítě a pokaždé stejně. E2E test přehraje všechny scénáře ve třech prohlížečích.
- (+) Otisk požadavku je drift check: nahrávku nejde potichu „ohnout“ změnou promptu.
- (−) Nahrávky vznikly přes Claude Code CLI (předplatné autora), ne přes Messages API. Nástroje volá
  strukturovaným výstupem, ne nativním tool use (OQ-26). Stránka to u nahrávky uvádí.
- (−) Otisk není ochrana proti úmyslné manipulaci, jen proti nechtěnému rozjetí kódu a nahrávky.

## Kde v kódu

[`packages/llm-core/src/replay-provider.ts`](../../packages/llm-core/src/replay-provider.ts),
[`packages/llm-core/src/request-hash.ts`](../../packages/llm-core/src/request-hash.ts),
[`packages/agent-runtime/src/recording.ts`](../../packages/agent-runtime/src/recording.ts),
[`scripts/record-agent.ts`](../../scripts/record-agent.ts), [`evals/agent/recordings/`](../../evals/agent/recordings/)
