# ADR-007: PII: deterministické validátory před ML

- **Stav:** přijato
- **Datum:** 2026-11-23 (fáze 1)

## Kontext

Než text odejde do modelu, musí se z něj odstranit osobní údaje. Česká čísla (rodné číslo, IČO, účet,
IBAN) mají kontrolní součty, takže se dají ověřit přesně. Obecné modely pro rozpoznávání entit (NER)
česká čísla neznají a u jmen chybují jinak než pravidla.

## Rozhodnutí

- Knihovna `pii-cz` bez runtime závislostí. U každého typu je **validace, ne jen regex**: rodné číslo
  (dělitelnost 11, měsíc +50/+20/+70, platné datum), IČO a účet (váhy mod 11), IBAN (mod 97). Kontextová
  slova („r.č.“, „č. ú.“) zvyšují skóre. Jména hledá slovník křestních jmen MV ČR a heuristika příjmení.
- **NER je volitelný plugin** (`createNerDetector`) s injektovaným klasifikátorem. Web stáhne model
  (≈ 15 MB) až po kliknutí a používá ho jen pro jména (PER).
- Tři režimy: `redact`, `pseudonymize` a `reversible` (mapa jen v paměti, re-identifikace lokálně).
- Eval nad syntetickým korpusem (dev/test, zlaté spany, záměrně těžké případy). Výsledky jsou jen
  v `evals/pii/results.json` a CI kontroluje, že odpovídají kódu.

## Zvažované možnosti

- **Jen NER model.** U čísel bez kontrolního součtu by hádal. Eval ukazuje, že samotný NER je u jmen
  slabší než pravidla (čísla viz README).
- **Spravovaná detekce PII (Azure Language).** Česky umí (ověřeno 2026-11-28), ale text by musel
  opustit prohlížeč. Pro produkci je to rozumná vrstva navíc ([production.md](../production.md)).
- **Hotová knihovna (Presidio).** Python a server. Česká čísla by stejně bylo potřeba dopsat.

## Důsledky

- (+) Pravidla jsou vysvětlitelná: každý nález nese důvod (`reason`) a skóre.
- (+) Stejný kód běží v prohlížeči, v agentovi i v evalu.
- (−) **Syntetická data výkon nadhodnocují**: šablony korpusu i detektory psal stejný autor. Stránka
  to říká u čísel.
- (−) Známé falešné nálezy jmen (OQ-22) a neověřené detaily algoritmů (OQ-05 až OQ-10).

## Kde v kódu

[`packages/pii-cz/src/`](../../packages/pii-cz/src/), [`ner.ts`](../../packages/pii-cz/src/ner.ts),
[`evals/pii/`](../../evals/pii/), [`data/pii/generate.ts`](../../data/pii/generate.ts)
