# C4: Kontext systému

Kdo s webem pracuje a s čím web komunikuje. Diagram je v notaci C4 nakreslený jako Mermaid
`flowchart`, protože experimentální `C4Context` GitHub vykresluje nespolehlivě.

```mermaid
flowchart TB
    visitor(["👤 Návštěvník<br/>HR, IT, bezpečnost, studenti"])
    author(["👤 Autor<br/>nahrává scénáře agenta"])

    subgraph browser["Prohlížeč návštěvníka"]
        web["<b>Bezpečná AI v praxi</b><br/>statický web, 4 moduly, vše běží zde"]
    end

    pages["GitHub Pages<br/>hosting statických souborů"]
    hf["Hugging Face<br/>váhy modelů (NER, Qwen3)"]
    mlc["GitHub raw: mlc-ai/binary-mlc-llm-libs<br/>knihovny WebGPU pro lokální model"]
    claude["Claude API (Anthropic)<br/>jen BYOK, klíč návštěvníka"]
    cc["Claude Code CLI<br/>jen při nahrávání"]
    gh["GitHub Actions<br/>CI, evaly, deploy"]

    visitor -->|"otevře odkaz, klikne"| web
    pages -->|"HTML, JS, CSS, WASM<br/>nahrávky a eval výsledky (JSON)"| web
    web -->|"po kliknutí: stažení modelu<br/>(žádná data návštěvníka)"| hf
    web -->|"po kliknutí: knihovna modelu"| mlc
    web -.->|"volitelně, jen pseudonymy<br/>s guardrails ZAP"| claude
    author -->|"pnpm record:agent"| cc
    cc -->|"skutečné odpovědi modelu<br/>→ evals/agent/recordings"| gh
    gh -->|"build jen po zeleném CI"| pages
```

**Co z prohlížeče neodchází:** text z modulu Ochrana dat, soubory GPX/TCX/FIT, výsledky Rozcestníku
ani dotazy na lokální model. Volitelná výjimka je BYOK v modulu Agent: odejde dotaz návštěvníka, se
zapnutými guardrails jen v pseudonymizované podobě. CSP v buildu dovolí stránce kontaktovat jen hosty
v diagramu ([`apps/web/csp.ts`](../../apps/web/csp.ts)).

Podrobnější pohled: [container.md](container.md).
