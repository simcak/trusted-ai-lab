# C4: Kontejnery

Z čeho se web skládá a co mezi částmi teče. Všechno kromě vnějších systémů vpravo běží v prohlížeči
návštěvníka. Šipky popisují data, ne volání funkcí.

```mermaid
flowchart LR
    subgraph browser["Prohlížeč návštěvníka"]
        direction TB
        shell["<b>SPA shell</b><br/>React, HashRouter, úvod<br/>úvodní JS ≈ 115 kB gzip"]

        subgraph modules["Moduly (každý líný chunk)"]
            intake["<b>1 Rozcestník</b>"]
            pii["<b>2 Ochrana dat</b>"]
            agent["<b>3 Agent pod kontrolou</b>"]
            local["<b>4 Lokálně</b>"]
        end

        subgraph packages["Sdílené balíčky (packages/)"]
            rules["intake-rules<br/>34 pravidel jako data"]
            piicz["pii-cz<br/>detekce, pseudonymizace,<br/>privacy zone"]
            runtime["agent-runtime<br/>smyčka ≤ 6 volání,<br/>vrstva pravidel, nástroje"]
            core["llm-core<br/>LlmProvider, withTracing,<br/>Replay / Anthropic / WebLLM"]
        end

        ner["NER v ONNX Runtime (WASM)<br/>volitelný, po kliknutí"]
        worker["Web Worker: WebLLM<br/>Qwen3 na WebGPU, po kliknutí"]
        static[("Statická data<br/>fondy, ceník, nahrávky,<br/>results.json")]
    end

    hf["Hugging Face"]
    mlc["GitHub raw (MLC)"]
    claude["Claude API"]

    shell --> modules
    intake --> rules
    pii --> piicz
    pii -.->|"jen jména (PER)"| ner
    agent --> runtime
    runtime -->|"vše do modelu přes pseudonymizaci"| piicz
    runtime --> core
    core -->|"replay: odpovědi z nahrávky"| static
    core -.->|"BYOK: pseudonymy, ne osobní údaje"| claude
    local -->|"oříznutá trasa → metriky"| piicz
    local -->|"jen agregáty jako text"| core
    core -->|"zprávy přes postMessage"| worker
    ner -.->|"váhy modelu"| hf
    worker -.->|"váhy modelu"| hf
    worker -.->|"knihovna WebGPU"| mlc
    modules --> static
```

| Kontejner       | Technologie                        | Odpovědnost                                  | ADR                                                                                             |
| --------------- | ---------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| SPA shell       | Vite, React 19, `HashRouter`       | směrování, téma, ErrorBoundary, CSP v buildu | [002](../adr/002-staticky-hosting-bez-backendu.md)                                              |
| `intake-rules`  | TypeScript, zod                    | vzor, kontroly, AI Act, odhad nákladů        | [010](../adr/010-intake-bez-llm.md)                                                             |
| `pii-cz`        | TypeScript, bez závislostí         | detektory s validací, 3 režimy, privacy zone | [007](../adr/007-pii-validatory-pred-ml.md), [009](../adr/009-minimalizace-dat-do-llm.md)       |
| `agent-runtime` | TypeScript, zod                    | smyčka, `Policy`, nástroje, nahrávky         | [005](../adr/005-vlastni-agent-loop.md), [006](../adr/006-guardrails-jako-samostatna-vrstva.md) |
| `llm-core`      | TypeScript, SDK Anthropic (lazy)   | rozhraní modelu, trace, replay               | [003](../adr/003-replay-jako-vychozi-rezim.md), [004](../adr/004-abstrakce-llmprovider.md)      |
| NER             | transformers.js, ONNX Runtime WASM | jména osob, volitelně                        | [007](../adr/007-pii-validatory-pred-ml.md)                                                     |
| Worker WebLLM   | WebLLM, WebGPU                     | lokální jazykový model                       | [008](../adr/008-lokalni-model-pro-citliva-data.md)                                             |

Mimo prohlížeč: **CI** (GitHub Actions) spouští lint, typy, unit testy, evaly bez sítě, build, rozpočet
JS, Playwright ve třech prohlížečích a gitleaks. Deploy na Pages proběhne jen po zeleném CI.
