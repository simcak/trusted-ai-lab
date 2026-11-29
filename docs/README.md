# Dokumentace

Pro technické čtenáře: jak je ukázka postavená, proč a co by se změnilo v podniku.

| Dokument                                                        | Co v něm najdete                                                               |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [C4: kontext](c4/context.md), [C4: kontejnery](c4/container.md) | kdo s webem pracuje, z čeho se skládá a co kudy teče                           |
| [Rozhodnutí (ADR 001–010)](adr/README.md)                       | proč statický web, replay, vlastní agent, pravidla mimo prompt, lokální model… |
| [Threat model](threat-model.md)                                 | mapování na OWASP Top 10 for LLM Applications 2026, mitigace, co chybí         |
| [Produkce na Azure](production.md)                              | identita, AI gateway, modely v privátní síti, DLP, observabilita, evaly        |
| [Audit fáze 5](audit.md)                                        | přístupnost, výkon, prohlížeče, chybové stavy, ruční checklist                 |
| [Otevřené otázky](OPEN_QUESTIONS.md)                            | vše, co čeká na ověření (`TODO(verify)`) nebo na rozhodnutí                    |

Evaly a jejich čísla: [`evals/README.md`](../evals/README.md). Licence závislostí:
[`THIRD_PARTY.md`](../THIRD_PARTY.md).
