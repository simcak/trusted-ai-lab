# ADR-004: Abstrakce `LlmProvider` a BYOK z prohlížeče

- **Stav:** přijato
- **Datum:** 2026-11-23 (fáze 0), BYOK 2026-11-24 (fáze 3), lokální model 2026-11-25 (fáze 4).
  Dokumentace Anthropic znovu ověřena 2026-11-28.

## Kontext

Stejná smyčka agenta má běžet nad nahrávkou, nad API s klíčem návštěvníka a lokální model má běžet
v prohlížeči. Každé volání se má zapsat do trace stejně, bez ohledu na to, kdo odpověděl.

## Rozhodnutí

- Jedno rozhraní `LlmProvider.complete(req, signal)`. Odpověď nese text, volání nástrojů, `usage`
  a latenci. Implementace: `ReplayProvider`, Anthropic (BYOK a nahrávání), Claude Code (jen nahrávání)
  a `WebLlmProvider`.
- **Tracing je samostatná vrstva** `withTracing(provider, log)`, ne odpovědnost providerů. Trace nikdy
  nenese `providerState` (podepsané thinking bloky).
- SDK Anthropic a WebLLM jsou v podcestách (`llm-core/anthropic`, `llm-core/webllm`). Web je načte
  až po kliknutí a `llm-core` na WebLLM nezávisí (strukturální rozhraní enginu).
- **BYOK jen pro Anthropic**, přes oficiální SDK s `dangerouslyAllowBrowser`. Klíč žije jen v objektu
  providera v paměti stránky, s `logLevel: 'off'`, nikdy v `localStorage`, URL ani v trace. Ověřuje to e2e test.

## Riziko BYOK z prohlížeče

Podle dokumentace Anthropic ([Authentication → Browser-based applications](https://platform.claude.com/docs/en/manage-claude/authentication),
ověřeno 2026-11-28):

- API přijme požadavek z prohlížeče jen s hlavičkou `anthropic-dangerous-direct-browser-access: true`,
  kterou SDK posílá při `dangerouslyAllowBrowser`.
- Doporučení je volat API z vlastního backendu, protože „anyone who uses a webpage can read an API
  key in that page's code“.
- Organizace se zero data retention (a některá další nastavení) z prohlížeče volat nemohou a dostanou
  401 `CORS requests are not allowed for this Organization`. Web tuto chybu rozpozná a vysvětlí.

Pro ukázku je to přijatelné: klíč patří návštěvníkovi, zadává ho vědomě a zůstává jen v jeho
prohlížeči. CSP (`connect-src`) navíc omezuje, kam může skript na stránce poslat data
([threat model](../threat-model.md)). V produkci by klíč držel backend nebo gateway ([production.md](../production.md)).

## Zvažované možnosti

- **Framework s vlastní abstrakcí (LangChain, Vercel AI SDK).** Další vrstva, kterou by bylo potřeba
  číst, a skrytá volání ([ADR-005](005-vlastni-agent-loop.md)).
- **BYOK i pro OpenAI.** Rozhraní s tím počítá (`byok-openai`), chybí převod nástrojů a ověření volání
  z prohlížeče (OQ-24).

## Důsledky

- (+) Smyčka, pravidla i UI jsou stejné pro nahrávku, API i lokální model.
- (+) SDK (≈ 82 kB gzip) ani WebLLM (≈ 2,2 MB gzip) nejsou v úvodním bundlu.
- (−) `LlmRequest` záměrně nemá `temperature`: API 2026-10-21 sampling parametry odmítá. Lokální model
  dostává vzorkování přes `sampling` provideru.

## Kde v kódu

[`packages/llm-core/src/types.ts`](../../packages/llm-core/src/types.ts),
[`with-tracing.ts`](../../packages/llm-core/src/with-tracing.ts),
[`anthropic-provider.ts`](../../packages/llm-core/src/anthropic-provider.ts),
[`webllm-provider.ts`](../../packages/llm-core/src/webllm-provider.ts),
[`apps/web/src/modules/agent/ByokPanel.tsx`](../../apps/web/src/modules/agent/ByokPanel.tsx)
