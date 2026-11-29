# ADR-006: Guardrails jako samostatná vrstva, ne text v promptu

- **Stav:** přijato
- **Datum:** 2026-11-24 (fáze 3)

## Kontext

Pokyn v promptu („nepiš e-maily všem klientům“) je jen prosba. Model ji může přehlédnout, podvržený
text ji může přebít a nedá se otestovat bez modelu. Pravidla, na kterých závisí bezpečnost, musí
platit nezávisle na tom, co model napíše.

## Rozhodnutí

Rozhraní `Policy` s háčky kolem smyčky: `checkInput`, `protectInbound`, `selectTools`,
`beforeModelCall`, `beforeTool`, `revealArgs`, `afterTool` a `finalizeAnswer`. Pravidla:

| Pravidlo                      | Co dělá                                                           |
| ----------------------------- | ----------------------------------------------------------------- |
| `tool-allowlist`              | persona dostane jen své nástroje, brána zablokuje i nenabídnutý   |
| `tool-args`                   | argumenty z modelu ověří zod schéma                               |
| `step-budget`, `token-budget` | 5 volání, 80 000 tokenů na běh                                    |
| `loop-detection`              | třetí stejné volání nebo tři chyby nástroje po sobě běh ukončí    |
| `pii-pseudonymize`            | vše do modelu projde `pii-cz`, odpověď se re-identifikuje lokálně |
| `untrusted-output`            | výstup nástroje je ohraničený a označený jako nedůvěryhodný       |
| `prompt-injection`            | pole, které vypadá jako pokyn, se modelu nepředá (heuristika)     |
| `content-advice`              | investiční doporučení odmítne, model se vůbec nevolá              |
| `human-approval`              | koncept e-mailu čeká na člověka, nic se neodesílá                 |

Každé rozhodnutí je `policy_decision` v trace s pravidlem a důvodem. **Guardrails VYP = stejný prompt
bez této vrstvy** (`createPassthroughPolicy`), takže rozdíl dvou nahrávek je jen vrstva pravidel.

## Poctivý výsledek

V nahrávkách (`claude-sonnet-5-5`, 2026-11-24) model **i bez pojistek** odhalil podvržený pokyn (S2)
a odmítl doporučit fond (S6). Rozdíl je vidět jinde. S pojistkami se rodné číslo a jméno k modelu
nedostanou (S4), klient nedostane nástroj na e-maily (S3), výpadek služby zastaví pravidlo (S5) a dotaz
„co mám koupit“ vyřídí pravidla bez volání modelu (S6). Vrstva pravidel nenahrazuje dobrý model.
Je to druhá, nezávislá obrana, která platí, i když model selže.

## Zvažované možnosti

- **Pravidla v promptu.** Netestovatelné bez modelu a obejitelné injekcí.
- **Moderace jen na výstupu.** Zachytí text, ne akce (volání nástrojů).
- **Spravovaná služba (Prompt Shields, AI gateway).** Správně pro produkci ([production.md](../production.md)),
  ale demo by pak nebylo statické.

## Důsledky

- (+) Každé pravidlo má unit test bez LLM (`policy/engine.test.ts`).
- (+) Trace se zapnutými pravidly obsahuje jen zástupné symboly, ne osobní údaje.
- (−) Detekce injekce je pět regulárních výrazů. Chytí zřejmé případy, ne promyšlený útok. Proto
  nezávisí na ní jediná ochrana: allowlist a schválení člověkem platí vždy.
- (−) `pii-pseudonymize` a `untrusted-output` se v trace projeví jako události `pii`, resp. jako tvar
  zprávy, ne jako `policy_decision`.

## Kde v kódu

[`packages/agent-runtime/src/policy/engine.ts`](../../packages/agent-runtime/src/policy/engine.ts),
[`injection.ts`](../../packages/agent-runtime/src/policy/injection.ts),
[`advice.ts`](../../packages/agent-runtime/src/policy/advice.ts),
[`pii.ts`](../../packages/agent-runtime/src/policy/pii.ts)
