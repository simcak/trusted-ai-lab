# Bezpečná AI v praxi: trusted-ai-lab

Čtyři interaktivní ukázky toho, jak se rozhoduje, jestli a jak nasadit AI tam, kde jde o citlivá data.

> **EN:** A static, zero-cost portfolio demo of AI architecture decisions for regulated environments:
> whether to use AI at all (rule-based intake), how to keep personal data out of the model (Czech PII
> detection), how to keep an acting agent under control (a separate policy layer, audited traces), and
> what to do when data must never leave the device (a local in-browser model). Runs entirely in the
> browser, with no backend and no API key; model outputs are recorded once and replayed.

[![Živé demo](https://img.shields.io/badge/%E2%96%B6%20%C5%BDiv%C3%A9%20demo-otev%C5%99%C3%ADt%20v%20prohl%C3%AD%C5%BEe%C4%8Di-2c56d1?style=for-the-badge)](https://simcak.github.io/trusted-ai-lab/)

Bez instalace, bez účtu a bez API klíče. Funguje v aktuálním Chrome, Edge, Firefoxu i Safari.

[![Úvodní stránka: čtyři projekty jako pixelové scény](docs/img/uvod.png)](https://simcak.github.io/trusted-ai-lab/)

## Výsledky

<!-- results:start: generuje scripts/readme-results.ts, needitujte ručně -->

- **Ochrana dat:** na 300 syntetických textech (766 osobních údajů) najdou pravidla 96,3 % údajů při přesnosti 99,3 % (F1 0,978). S volitelným NER modelem na jména 97,7 % (F1 0,987). Bez nálezu zůstane 3 % údajů, s NER 2,1 %. Chyby pravidel zůstaly jen u typů: jména, telefon. Syntetická data výkon nadhodnocují.
- **Agent pod kontrolou:** 12 nahraných běhů modelu `claude-sonnet-5-5` (2026-11-24), 6 scénářů s pojistkami a bez nich. Osobní údaje v dotazech (3): k modelu došly s pojistkami 0, bez pojistek 3. Klient dostal koncept e-mailu s pojistkami 0×, bez nich 1×. S pojistkami ukončila pravidla 2 z 6 běhů, 1 z nich bez jediného volání modelu. Volání modelu celkem: s pojistkami 16, bez nich 20.
- **Rozcestník:** 34 pravidel jako data, žádný jazykový model. Test invariantů projde všech 151 200 kombinací vstupů. Z 8 vzorových situací doporučí 2 řešení bez AI.

<!-- results:end -->

Poctivě: podvržený pokyn v popisu fondu i žádost „co mám koupit“ model v nahrávkách odmítl **i bez
pojistek**. Vrstva pravidel tam model nezachraňuje. Je to druhá obrana, která platí nezávisle na
modelu ([ADR-006](docs/adr/006-guardrails-jako-samostatna-vrstva.md),
[threat model](docs/threat-model.md)).

## Architektura

```mermaid
flowchart LR
    subgraph browser["Prohlížeč návštěvníka: všechno běží tady"]
        direction TB
        intake["1 Rozcestník"] --> rules["intake-rules<br/>pravidla jako data"]
        pii["2 Ochrana dat"] --> piicz["pii-cz<br/>detekce a pseudonymizace"]
        agent["3 Agent pod kontrolou"] --> runtime["agent-runtime<br/>smyčka + vrstva pravidel"]
        runtime --> piicz
        runtime --> core["llm-core<br/>LlmProvider + trace"]
        local["4 Lokálně"] --> piicz
        local -->|"jen agregáty"| core
        core --> replay[("nahrávky<br/>skutečného modelu")]
        core --> worker["WebLLM ve Web Workeru<br/>Qwen3 na WebGPU"]
    end
    core -.->|"volitelně BYOK,<br/>jen pseudonymy"| claude["Claude API"]
    worker -.->|"stažení vah po kliknutí"| hf["Hugging Face"]
```

Podrobně: [C4 kontext](docs/c4/context.md), [C4 kontejnery](docs/c4/container.md),
[rozhodnutí (ADR)](docs/adr/README.md).

## Co tento projekt demonstruje

Čtyři otázky, které si architekt klade v tomto pořadí:

1. **Má to vůbec být AI?** [Rozcestník](https://simcak.github.io/trusted-ai-lab/#/intake) doporučí
   vzor od „AI nepotřebujete“ po agenta se schválením, i se zamítnutými alternativami, kontrolami
   a orientační kategorií AI Act. Rozhodují pravidla, ne model, takže je jde vysvětlit a otestovat.
2. **Co nesmí odejít do modelu?** [Ochrana dat](https://simcak.github.io/trusted-ai-lab/#/pii) najde
   české osobní údaje s kontrolou součtů (rodné číslo, IČO, účet, IBAN…) a nahradí je zástupnými
   symboly. Úspěšnost je změřená evalem.
3. **Jak AI bezpečně jedná?** [Agent pod kontrolou](https://simcak.github.io/trusted-ai-lab/#/agent):
   pravidla jsou samostatná vrstva mimo prompt. Ukázka obsahuje povolené nástroje, limity, detekci
   injekce a schválení člověkem. Každý krok je v trace a jde porovnat běh s pojistkami a bez nich.
4. **Co když data nesmí opustit zařízení?** [Lokálně](https://simcak.github.io/trusted-ai-lab/#/local):
   trénink z GPX/TCX/FIT se rozebere v prohlížeči, start a cíl se skryjí a malý jazykový model běží
   na grafické kartě návštěvníka. Stránka měří, že po výběru souboru neodešel žádný požadavek.

## Jak spustit lokálně

Potřebujete Node 24 (viz `.nvmrc`) a pnpm 12 (`npm install -g pnpm@12`). Nebo otevřete repo
v Codespaces:

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/simcak/trusted-ai-lab)

```sh
pnpm install
pnpm dev          # http://localhost:5173/trusted-ai-lab/
```

| Příkaz             | Co dělá                                                                   |
| ------------------ | ------------------------------------------------------------------------- |
| `pnpm lint`        | ESLint a kontrola formátování (Prettier)                                  |
| `pnpm typecheck`   | TypeScript ve všech balíčcích                                             |
| `pnpm test`        | unit testy (Vitest)                                                       |
| `pnpm evals:check` | korpus, eval PII, nahrávky agenta a čísla v README musí odpovídat kódu    |
| `pnpm build`       | produkční build do `apps/web/dist` (s CSP)                                |
| `pnpm check:size`  | hlídá rozpočet úvodního JS (< 300 kB gzip)                                |
| `pnpm test:e2e`    | Playwright v Chromiu, Firefoxu a WebKitu: smoke, přístupnost (axe), chyby |

Před prvním `pnpm test:e2e` nainstalujte prohlížeče:
`pnpm --filter @trusted-ai-lab/web exec playwright install chromium firefox webkit`.
Nahrávky agenta znovu vytvoří `pnpm record:agent` (viz [evals/README.md](evals/README.md)).

```
apps/web/               web: úvod, 4 moduly (líné chunky), sdílený TracePanel
packages/pii-cz/        detekce a pseudonymizace českých osobních údajů, privacy zone
packages/intake-rules/  pravidla Rozcestníku (bez LLM)
packages/agent-runtime/ smyčka agenta, vrstva pravidel, nástroje, nahrávky
packages/llm-core/      rozhraní LlmProvider, replay, Anthropic, WebLLM, trace
data/, evals/, docs/    syntetická data, evaly a výsledky, dokumentace
```

## Co bych v produkci udělal jinak

- **Žádný klíč v prohlížeči.** Web by volal vlastní backend a ten model přes AI gateway s limity
  tokenů za uživatele. BYOK z prohlížeče je tu jen proto, že web nemá backend.
- **Identita místo přepínače.** Persona klient/poradce by byla role v tokenu (Entra ID) a oprávnění
  k nástrojům by ověřoval server.
- **Spravované vrstvy navíc, ne místo vlastních.** Klasifikátor injekcí (Prompt Shields), spravovaná
  detekce PII jako druhá vrstva vedle `pii-cz` a DLP a štítky citlivosti na zdrojových datech.
- **Evaly nad skutečnými daty.** Syntetický korpus výkon nadhodnocuje. Doplnil bych anonymizovaný
  vzorek a známé falešné nálezy jmen (OQ-22). Odhad nákladů bych počítal ze změřené spotřeby, ne
  z předpokladu (OQ-19).
- **Nahrávky přes Messages API.** Dnešní vznikly přes Claude Code CLI bez nativního tool use (OQ-26).
- **Audit log mimo prohlížeč** s retencí a přístupem jen pro audit. Dnes je trace jen v paměti.
- **Hlavičky místo meta CSP**, včetně `frame-ancestors` a CSP pro Web Worker lokálního modelu.

Konkrétně s ověřenými názvy služeb Azure: [docs/production.md](docs/production.md). Rizika podle OWASP
Top 10 for LLM 2026: [docs/threat-model.md](docs/threat-model.md). Všechno neověřené:
[docs/OPEN_QUESTIONS.md](docs/OPEN_QUESTIONS.md).

## Upozornění

Technické demo. Nejde o investiční, právní ani zdravotní doporučení. Bez vazby na zmíněné společnosti.
Všechna data jsou syntetická, fondy fiktivní. Klasifikace podle AI Act je pouze orientační.

## Licence

[MIT](LICENSE). Závislosti třetích stran viz [THIRD_PARTY.md](THIRD_PARTY.md).
