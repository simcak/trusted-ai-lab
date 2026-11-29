# ADR-010: Intake (Rozcestník) bez LLM

- **Stav:** přijato
- **Datum:** 2026-11-24 (fáze 2)

## Kontext

Rozcestník odpovídá na první otázku architekta: má to vůbec být AI? Doporučuje vzor, kontroly a
orientační kategorii AI Act. Kdyby to rozhodoval jazykový model, stejný vstup by mohl dát jinou
odpověď, nedala by se vysvětlit a sama ukázka by si protiřečila: AI na otázku, jestli je AI potřeba.

## Rozhodnutí

- **Pravidlový engine** `intake-rules`: 34 pravidel `{ id, when, effect, rationale, reference }`.
  Podmínky jsou data (`is`, `in`, `all`, `any`, `not`), ne funkce, takže je stránka umí ukázat česky
  a odkázat na článek předpisu.
- **Vyhodnocení ve dvou krocích:** nejdřív se vybere vzor (zakázaná praktika výběr ukončí, jinak vyhraje
  nejjednodušší nevyřazený z `no-ai` → `agent`), pak se ze vstupu a vzoru odvodí lidský dohled,
  kategorie AI Act a kontroly.
- Výstup ukazuje, **která pravidla se uplatnila** a proč prohrály jednodušší i složitější vzory.

## Zvažované možnosti

- **LLM s instrukcemi.** Nevysvětlitelné, netestovatelné, stojí peníze a potřebuje klíč.
- **Rozhodovací strom v kódu (if/else).** Testovatelný, ale stránka by ho nemohla ukázat ani citovat.
- **LLM jen na převod volného popisu na fakta.** Zvažováno. Od fáze 4b se proto fakta vybírají
  klikáním, ne psaním.

## Důsledky

- (+) Unit test pro každé pravidlo a každou předvolbu. Test invariantů prochází všech 151 200
  kombinací vstupů.
- (+) Deterministické, zdarma, offline.
- (−) Umí jen situace, které pravidla znají. Klasifikace AI Act je orientační (stav k datu v
  `ai-act.ts`), ne právní posouzení.
- (−) Odhad nákladů počítá s předpokládaným počtem tokenů, ne s měřením (OQ-19).

## Kde v kódu

[`packages/intake-rules/src/rules.ts`](../../packages/intake-rules/src/rules.ts),
[`engine.ts`](../../packages/intake-rules/src/engine.ts),
[`ai-act.ts`](../../packages/intake-rules/src/ai-act.ts),
[`invariants.test.ts`](../../packages/intake-rules/src/invariants.test.ts)
