# ADR-009: Minimalizace dat posílaných do LLM

- **Stav:** přijato
- **Datum:** 2026-11-24 (agent, fáze 3), 2026-11-25 (trenér, fáze 4)

## Kontext

Co model nedostane, nemůže vyzradit, zapamatovat si ani zapsat do logu poskytovatele. Platí to i pro
lokální model: jeho vstup se ukazuje v UI a v trace. GDPR to nazývá minimalizace údajů.

## Rozhodnutí

**Trenér (modul 4)**

- **Privacy zone** jako první krok: z trasy se ořízne začátek a konec do vzdálenosti 400 m od startu
  a cíle. Celé body se zahodí, i s tepem, a metriky se počítají až z oříznuté trasy. Implementace je
  v `pii-cz` (`geo.ts`), protože poloha je osobní údaj.
- Parsery přebírají jen čas, polohu, výšku, tep a kadenci. Metadata zařízení zahodí a nahlásí jen druh.
- Model dostane **jen agregáty** jako řádky `název: hodnota jednotka`, sestavené ze zod schématu
  `CoachInputSchema`, nikdy body trasy. Panel „Co uvidí AI“ ukazuje přesně odeslanou zprávu.
- Otázka návštěvníka projde `redact` z `pii-cz`.

**Agent (modul 3)**

- Vše, co jde do modelu, projde pseudonymizací. Výstupy nástrojů se pseudonymizují **po jednotlivých
  polích JSON**, aby kontext jednoho pole neovlivnil detekci v jiném.
- Kromě detekce se přesně hledají i už známé hodnoty. Samotné příjmení po re-identifikaci tak znovu
  neodejde.
- `draft_email` vrací modelu jen id a stav, ne text konceptu.

## Zvažované možnosti

- **Poslat modelu surová data a spolehnout se na smlouvu s poskytovatelem.** Smlouva je nutná
  ([production.md](../production.md)), ale nenahradí to, že data vůbec neodejdou.
- **JSON se všemi metrikami.** Při zkušebním běhu malý model JSON opakoval a pletl jednotky. Řádky
  s jednotkami fungují lépe.

## Důsledky

- (+) Trace i panel „Co uvidí AI“ jsou důkaz, co model dostal.
- (−) Pevný kruh privacy zone jde na sdílené mapě dopočítat a průchody kolem domova uprostřed trasy
  zůstávají (OQ-29).
- (−) Re-identifikace vrací první zapsaný tvar jména, takže v jiném pádě může být gramaticky špatně (OQ-25).

## Kde v kódu

[`packages/pii-cz/src/geo.ts`](../../packages/pii-cz/src/geo.ts),
[`apps/web/src/modules/local/activity/summary.ts`](../../apps/web/src/modules/local/activity/summary.ts),
[`packages/agent-runtime/src/policy/pii.ts`](../../packages/agent-runtime/src/policy/pii.ts)
