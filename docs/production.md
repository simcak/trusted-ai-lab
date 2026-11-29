# Co by se změnilo v produkci (Azure)

Demo je záměrně statické, bez backendu a bez identity ([ADR-002](adr/002-staticky-hosting-bez-backendu.md)).
V podniku by se stejné principy (rozhodnout před AI, minimalizovat data, pravidla mimo prompt, lokálně
tam, kde data nesmí ven) opřely o spravované služby. **Názvy a odkazy jsou ověřené na Microsoft Learn
k 2026-11-28.** Microsoft služby přejmenovává (Azure AI Foundry → Microsoft Foundry, Azure AI Services
→ Foundry Tools), proto má každý řádek odkaz.

## Přehled

| Oblast                 | V demu                                                | V produkci                                                                                                                    | Služba (odkaz)                                                                                                                                                                                                                                                                                              |
| ---------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identita a role        | přepínač persony klient/poradce                       | přihlášení přes podnikovou identitu, role v tokenu, allowlist nástrojů podle role                                             | Microsoft Entra ID, [app roles](https://learn.microsoft.com/entra/identity-platform/howto-add-app-roles-in-apps)                                                                                                                                                                                            |
| Přístup k modelu       | BYOK z prohlížeče (klíč návštěvníka)                  | prohlížeč volá vlastní backend, backend volá model přes gateway; klíč nikdy v prohlížeči                                      | [AI gateway v Azure API Management](https://learn.microsoft.com/azure/api-management/genai-gateway-capabilities)                                                                                                                                                                                            |
| Limity a náklady       | 5 volání, 80 000 tokenů na běh                        | limity tokenů za uživatele a čas, metriky spotřeby po týmech                                                                  | APIM politiky `llm-token-limit`, `llm-emit-token-metric` (tamtéž)                                                                                                                                                                                                                                           |
| Hostování modelů       | Claude API veřejně, lokální Qwen3                     | modely v Microsoft Foundry, bez veřejného přístupu, přes privátní endpoint                                                    | [Microsoft Foundry](https://learn.microsoft.com/azure/foundry/what-is-foundry), [Claude v Foundry](https://learn.microsoft.com/azure/foundry/foundry-models/how-to/use-foundry-models-claude), [síťová izolace (private endpoint)](https://learn.microsoft.com/azure/foundry/how-to/configure-private-link) |
| Tajemství              | žádná (statický web)                                  | klíče a certifikáty v trezoru, služby se ověřují spravovanou identitou bez hesel                                              | [Azure Key Vault](https://learn.microsoft.com/azure/key-vault/general/overview), [managed identities](https://learn.microsoft.com/entra/identity/managed-identities-azure-resources/overview)                                                                                                               |
| Klasifikace dat a DLP  | Rozcestník se ptá na typ dat                          | štítky citlivosti na dokumentech, DLP politiky, přehled o tom, co jde do AI aplikací                                          | Microsoft Purview: [sensitivity labels](https://learn.microsoft.com/purview/sensitivity-labels), [DLP](https://learn.microsoft.com/purview/dlp-learn-about-dlp), [DSPM for AI](https://learn.microsoft.com/purview/dspm-for-ai) (stránka popisuje klasickou verzi, kterou nahrazuje nová s podporou agentů) |
| Detekce PII            | vlastní `pii-cz` v prohlížeči                         | `pii-cz` (česká čísla s kontrolním součtem) **a k tomu** spravovaná detekce jako druhá vrstva; text PII **podporuje češtinu** | [PII detection v Azure Language in Foundry Tools](https://learn.microsoft.com/azure/ai-services/language-service/personally-identifiable-information/overview), [jazyková podpora](https://learn.microsoft.com/azure/ai-services/language-service/personally-identifiable-information/language-support)     |
| Ochrana proti injekcím | regex heuristika + schválení člověkem                 | klasifikátor přímých i nepřímých útoků (v dokumentech, e-mailech), v gateway nebo před modelem; schválení člověkem zůstává    | [Prompt Shields v Azure AI Content Safety](https://learn.microsoft.com/azure/ai-services/content-safety/concepts/jailbreak-detection), APIM [`llm-content-safety`](https://learn.microsoft.com/azure/api-management/llm-content-safety-policy)                                                              |
| Audit a observabilita  | `TraceLog` v paměti, „Zkopírovat jako JSON“           | trace jako OpenTelemetry, uložené s retencí a přístupem jen pro audit; bez osobních údajů (jen zástupné symboly)              | [Application Insights + OpenTelemetry](https://learn.microsoft.com/azure/azure-monitor/app/opentelemetry-overview), [observabilita ve Foundry](https://learn.microsoft.com/azure/foundry/concepts/observability)                                                                                            |
| Evaly v CI             | `pnpm evals:check` nad syntetickými daty a nahrávkami | totéž a navíc evaly nad anonymizovaným vzorkem skutečných dat a evaly agenta jako brána PR                                    | [evaluace Foundry v GitHub Actions](https://learn.microsoft.com/azure/foundry/how-to/evaluation-github-action)                                                                                                                                                                                              |
| Hosting webu           | GitHub Pages, CSP v `<meta>`                          | statický web se skutečnými hlavičkami (CSP včetně `frame-ancestors`, CSP pro Web Worker)                                      | [Azure Static Web Apps, `globalHeaders`](https://learn.microsoft.com/azure/static-web-apps/configuration)                                                                                                                                                                                                   |
| Data, která nesmí ven  | WebLLM v prohlížeči                                   | lokální inference v aplikaci na zařízení, nebo model ve vlastní síti bez odchozího provozu                                    | [Foundry Local](https://learn.microsoft.com/azure/foundry-local/what-is-foundry-local)                                                                                                                                                                                                                      |

## Poznámky k jednotlivým bodům

**Identita místo přepínače.** Allowlist nástrojů (`PERSONA_TOOLS`) by se mapoval na app roles z tokenu.
Rozhodnutí by se nedělalo v prohlížeči, ale v backendu, který token ověří. Schválení konceptu by
neslo identitu schvalovatele (dnes `decidedBy: 'user'`).

**Gateway jako místo pro pravidla.** Politiky v API Management (limity tokenů, metriky, kontrola obsahu)
platí pro všechny aplikace najednou. Pravidla specifická pro doménu (allowlist nástrojů, schválení,
pseudonymizace před modelem) zůstávají ve vlastní vrstvě aplikace jako v demu
([ADR-006](adr/006-guardrails-jako-samostatna-vrstva.md)). Gateway je nenahradí, protože nevidí
význam nástrojů.

**Smlouva s poskytovatelem modelu.** Claude ve Foundry patří mezi „models from partners and community“
a předplatné jde přes Azure Marketplace. Před nasazením je potřeba ověřit, kde se data zpracují, jak dlouho
se uchovají a že se nepoužijí k tréninku (kontrola `provider-terms` v Rozcestníku).

**Spravovaná detekce PII nenahradí `pii-cz`.** Rodné číslo, IČO nebo český účet s kontrolním součtem
umí deterministický validátor přesně. Spravovaná služba přidá šíři (jména, adresy, další typy).
Kombinace obou se dá změřit stejným evalem jako v `evals/pii`.

**Ceny Azure se v demu neuvádějí.** Závisí na regionu a typu nasazení (Global Standard, Data Zone,
Regional Provisioned). Modely partnerů se účtují přes Azure Marketplace. Odhad v Rozcestníku proto
počítá jen s veřejnými ceníky Anthropic a OpenAI ([`data/pricing.json`](../data/pricing.json)).

**Co by se změnilo v kódu**

- Replay by zůstal pro testy a dema. Ostrý provoz by šel přes `LlmProvider` napojený na backend
  ([ADR-004](adr/004-abstrakce-llmprovider.md)).
- Trace by se odesílal na backend místo kopírování do schránky, se stejným schématem (`TraceEventSchema`).
- Nahrávky agenta by vznikaly přes Messages API s nativním tool use, ne přes Claude Code CLI (OQ-26).
- Korpus PII by doplnily anonymizované skutečné texty a známé falešné nálezy (OQ-22).
