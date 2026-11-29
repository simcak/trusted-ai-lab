# ADR-008: Lokální model pro data, která nesmí opustit zařízení

- **Stav:** přijato
- **Datum:** 2026-11-25 (fáze 4)

## Kontext

Záznam z tréninku (GPX/TCX/FIT) obsahuje polohu, často i adresu bydliště, a tep, tedy údaj o zdraví.
Pro taková data nestačí pseudonymizace před cloudovým modelem: nemají opustit zařízení vůbec. Modul 4
to má nejen tvrdit, ale ukázat.

## Rozhodnutí

- Analýza souboru i jazykový model běží **v prohlížeči**. Model běží přes WebLLM na WebGPU ve **Web
  Workeru**. Knihovna (≈ 2,2 MB gzip) i váhy se stáhnou až po kliknutí, se zobrazenou velikostí.
- Dva modely ze stejné rodiny **Qwen3** (Apache-2.0, blog Qwen3 výslovně uvádí češtinu): 1.7B
  (≈ 0,99 GB, výchozí) a 0.6B (≈ 0,36 GB). Váhy jsou připnuté na revizi HF, knihovny WebGPU na commit.
- Bez WebGPU stránka řekne proč a ukáže **shrnutí z pravidel** (`template.ts`). Shrnutí je vidět vždy.
- Panel „Síťová aktivita“ měří požadavky přes resource timing stránky i workeru a ukazuje, že po výběru
  souboru odešlo 0 požadavků.

## Zvažované možnosti

Stav k 2026-11-24, seznam předkompilovaných modelů WebLLM 0.2.89:

- **Phi-4-mini** (2,2 GB, ≈ 3,4 GB VRAM) češtinu uvádí, ale je na první dojem příliš velký.
- **Gemma 4 E2B** (2,8 GB) je také příliš velký.
- **Qwen3.5** je novější, ale češtinu výslovně nejmenuje (OQ-27).
- **Llama 3.2, SmolLM3** češtinu mezi jazyky neuvádějí.
- **transformers.js místo WebLLM** má pro generování textu menší výběr modelů a je pomalejší.
- **Cloudový model s pseudonymizací** jde proti zadání: poloha a tep nemají odejít vůbec.

## Důsledky

- (+) Data neopustí zařízení a stránka to měří, ne jen slibuje.
- (+) Bez účtu, bez klíče, zdarma.
- (−) Malý model česky chybuje (plete jednotky a zóny). Čísla proto počítá kód a model je jen vysvětluje (OQ-27).
- (−) Bez WebGPU (část prohlížečů a zařízení) model neběží. Funguje jen shrnutí z pravidel.
- (−) Knihovny WebGPU se stahují z `raw.githubusercontent.com` a repozitář licenci neuvádí (OQ-30).

## Kde v kódu

[`apps/web/src/modules/local/coach/model.ts`](../../apps/web/src/modules/local/coach/model.ts),
[`llm.worker.ts`](../../apps/web/src/modules/local/coach/llm.worker.ts),
[`webgpu.ts`](../../apps/web/src/modules/local/coach/webgpu.ts),
[`network/network-monitor.ts`](../../apps/web/src/modules/local/network/network-monitor.ts)
