# ADR-005: Vlastní smyčka agenta místo frameworku

- **Stav:** přijato
- **Datum:** 2026-11-24 (fáze 3)

## Kontext

Modul 3 má ukázat, jak AI bezpečně jedná. Čtenář (bezpečák, Head of IT) musí vidět každý krok: co šlo
do modelu, co model chtěl udělat, co povolila pravidla a proč. Frameworky agentů přidávají vlastní
prompty, opakování a volání, která v trace nejsou vidět.

## Rozhodnutí

Vlastní malá smyčka `runAgent` bez frameworku:

- volání modelu → návrh nástrojů → brána pravidel → spuštění nástroje → výsledek zpět modelu;
- **nejvýš 6 volání modelu** (`HARD_MAX_MODEL_CALLS`) jako pojistka runtime, která platí i s vypnutými
  pravidly; přísnější limit (5 volání, 80 000 tokenů) je věc pravidel;
- historie pro model je jen přidávaná. Systémový prompt a seznam nástrojů se během běhu nemění;
- každý krok vydá `TraceEvent` a nic se neděje mimo něj.

## Zvažované možnosti

- **LangGraph / LangChain agents.** Silné pro složité grafy, ale skrytá logika a velká závislost pro
  smyčku o pár desítkách řádků.
- **Tool runner v SDK Anthropic.** Méně kódu, ale brána pravidel by musela být uvnitř callbacků a
  smyčka by byla vázaná na jednoho poskytovatele. Replay a lokální model by šly hůř.
- **Managed agent platforma.** Vyžaduje backend ([ADR-002](002-staticky-hosting-bez-backendu.md)).

## Důsledky

- (+) Celá smyčka se dá přečíst a testovat bez LLM (`loop.test.ts`, `engine.test.ts`).
- (+) Replay je triviální: provider se vymění, smyčka zůstane.
- (−) Žádné paralelní nástroje, plánování ani paměť mezi běhy. Pro demo záměrně.
- (−) Co framework řeší sám (opakování po chybě API, streaming nástrojů), tady chybí.

## Kde v kódu

[`packages/agent-runtime/src/loop.ts`](../../packages/agent-runtime/src/loop.ts),
[`config.ts`](../../packages/agent-runtime/src/config.ts),
[`loop.test.ts`](../../packages/agent-runtime/src/loop.test.ts)
