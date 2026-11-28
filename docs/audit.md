# Audit fáze 5

Stav k 2026-11-28, větev `phase-5`. Co se kontrolovalo, jak, co se našlo a opravilo a co zbývá.

## Přístupnost

**Jak:** [`apps/web/e2e/a11y.spec.ts`](../apps/web/e2e/a11y.spec.ts) pouští axe-core 4.14.1 (pravidla
WCAG 2.2 A/AA) na úvodu a na každém modulu ve světlém i tmavém tématu. U modulů běží i s otevřeným
„Pod kapotou“ (všechny sekce rozbalené) a „Pojmy“, u agenta s dialogem schválení a po odpovědi,
u trenéra po výběru ukázky. Sken běží s omezeným pohybem, aby axe viděl konečný stav animací.
Testy klávesnice pokrývají skip link, přesun fokusu při změně stránky, pauzu scény na úvodu, Esc v
„Pod kapotou“ a dialog schválení jen klávesnicí. Kontrast barevných dvojic hlídá
[`tokens.test.ts`](../apps/web/src/styles/tokens.test.ts), nově i fokus (≥ 3:1).

| Nález                                                                                                  | WCAG  | Oprava                                                                                   |
| ------------------------------------------------------------------------------------------------------ | ----- | ---------------------------------------------------------------------------------------- |
| Scéna na úvodu byla `role="button"` s názvem „Pozastavit animaci“, ale obsahovala viditelné názvy míst | 2.5.3 | klik na scénu zůstal jako zkratka myši, ovládací prvek je skutečné tlačítko v rohu scény |
| Tlačítka faktů a „proč ne?“ v Rozcestníku měla název, který nezačínal viditelným textem                | 2.5.3 | název začíná viditelným textem („Přesné řešení Ano: změnit“)                             |
| Tlačítko „⚙ Tep“ mělo název „Vaše hodnoty tepu“                                                        | 2.5.3 | „Tep: vaše hodnoty“                                                                      |
| Šedé příčky žebříčku měly kontrast 2,95:1 (světlé) a 4,07:1 (tmavé) kvůli `opacity`                    | 1.4.3 | ztlumená ikona, název tlumenou barvou textu                                              |
| JSON v trace a text konceptu e-mailu šly posouvat jen myší                                             | 2.1.1 | `tabIndex={0}`                                                                           |
| Po přechodu na jinou stránku zůstal fokus na odkazu a stránka mimo začátek                             | 2.4.3 | odrolování nahoru a fokus na `<main>` (ne při prvním načtení)                            |
| Dialog schválení: `autoFocus` Reactu proběhl před `showModal()`, po zavření padal fokus na `<body>`    | 2.4.3 | fokus na bezpečnou volbu po otevření, po zavření na konverzaci                           |
| Streamovaná odpověď trenéra se čtečce hlásila po tokenech                                              | 4.1.3 | `aria-busy` během psaní                                                                  |

**Poznámky:**

- Šest pravidel axe (`aria-allowed-attr`, `aria-conditional-attr`, `aria-prohibited-attr`,
  `label-content-name-mismatch`, `nested-interactive`, `target-size`) ve Playwrightové sestavě
  Firefoxu 159 shazuje proces stránky. Pád se opakuje na stránkách modulů (na úvodu ne), zúžení po
  prvcích vede k bloku upozornění v patičce, ale ne pokaždé stejně. Ve Firefoxu jsou proto vypnutá. Kontrolují ARIA
  v DOM, která na enginu nezávisí, a v Chromiu a WebKitu běží. Smoke testy projdou ve Firefoxu
  všechny toky bez pádu.
- Safari přechází mezi odkazy jen přes Option+Tab. Test skip linku to ve WebKitu respektuje.
- `font-weight: 500` u pixelového písma (načtené řezy 400 a 600) se podle pravidel CSS vybere jako 400
  bez syntézy, takže nevyžaduje změnu.

## Výkon

`pnpm build && pnpm check:size`:

| Co                                         | gzip                           | Kdy se stahuje                  |
| ------------------------------------------ | ------------------------------ | ------------------------------- |
| **Úvodní JS** (entry + modulepreload)      | **114,9 kB** z rozpočtu 300 kB | vždy                            |
| CSS úvodu, písmo (4 × woff2)               | 5,6 kB, 27 kB                  | vždy                            |
| Rozcestník / Ochrana dat / Agent / Lokálně | 14 / 12 / 23 / 79 kB           | při otevření modulu             |
| ProjectShell, TracePanel (sdílené)         | 26 kB, 48 kB                   | s prvním modulem                |
| Ukázkové aktivity                          | 52 kB                          | po otevření `#/local`           |
| SDK Anthropic                              | 82 kB                          | po spuštění BYOK                |
| transformers.js + ONNX Runtime WASM        | 155 kB + 6,6 MB                | po kliknutí na NER              |
| WebLLM worker                              | 2,2 MB                         | po kliknutí na stažení modelu   |
| Váhy Qwen3 0.6B / 1.7B                     | ≈ 0,36 / 0,99 GB               | po kliknutí, jednou (Cache API) |

GitHub Pages servíruje `.wasm` komprimovaně (`content-encoding: gzip`, 6 810 112 B, ověřeno
2026-11-28, OQ-16). Celé `cs.ts` je v úvodním chunku. Rozdělení po modulech by ušetřilo pár desítek
kB, ale při 115 kB z 300 kB to zatím není potřeba. Nastavení zodu bez `eval` (kvůli CSP) se importuje
jen ze stránek modulů, aby zod do úvodního bundlu nepřibyl.

## Prohlížeče

Playwright 1.65.1 pouští všechny e2e testy v **Chromiu 159, Firefoxu 159 a WebKitu 27.2**, lokálně
i v CI. Smoke, přístupnost a chybové stavy dohromady: 132 testů ve třech enginech, všechny zelené.

| Engine   | WebGPU v Playwrightu | Co návštěvník uvidí                                                                  |
| -------- | -------------------- | ------------------------------------------------------------------------------------ |
| Chromium | API i adaptér        | cesta s modelem                                                                      |
| WebKit   | API i adaptér        | cesta s modelem (Safari 26 má WebGPU zapnuté)                                        |
| Firefox  | API bez adaptéru     | „Prohlížeč WebGPU zná, ale nenašel použitelnou grafickou kartu“ a shrnutí z pravidel |

Lokálně na macOS potřebuje WebKit odemčenou obrazovku. Se zamčenou obrazovkou klik v testech
neprojde („`<html>` intercepts pointer events“) a testy vyprší (2026-11-28: celý běh zelený, po
zamčení 26 pádů jen ve WebKitu). V CI na Linuxu se to netýká.

Testy lokálního trenéra WebGPU skrývají (nebo vrací adaptér `null`), aby byl výsledek deterministický.
Skutečné stažení a běh modelu se v CI netestuje.

## Prázdné a chybové stavy

[`apps/web/e2e/errors.spec.ts`](../apps/web/e2e/errors.spec.ts) chyby vyvolává schválně. Nezachycená
výjimka nebo porušení CSP test shodí.

| Situace                                                       | Co návštěvník uvidí                                                                          | Test                                    |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------- |
| Chunk modulu se nestáhne (výpadek sítě, starý tab po deployi) | „Něco se pokazilo“ a „Načíst znovu“, titulek karty totéž; hlavička a ostatní stránky fungují | e2e                                     |
| Poškozený GPX nebo neznámý soubor                             | hláška s názvem souboru u každého souboru zvlášť, 0 požadavků                                | e2e                                     |
| BYOK s odmítnutým klíčem                                      | „Klíč nebyl přijat…“, ne text chyby z API                                                    | e2e (mock) a ručně proti skutečnému API |
| NER se nestáhne                                               | „Model se nepodařilo načíst. Detekce dál běží jen s pravidly.“, nálezy beze změny            | e2e                                     |
| NER selže na konkrétním textu                                 | nově: „Model na jména tento text nezpracoval…“ (dřív tiše)                                   | unit                                    |
| WebGPU bez adaptéru / bez API                                 | vysvětlení proč a shrnutí z pravidel                                                         | e2e                                     |
| Neznámá adresa                                                | stránka „Stránka nenalezena“                                                                 | e2e                                     |
| Prázdné pole Ochrany dat                                      | „Nalezeno: 0“                                                                                | — (beze změny)                          |
| Dlouhý text v Ochraně dat                                     | nově limit 10 000 znaků s poznámkou                                                          | —                                       |

## CSP

Build vkládá `<meta http-equiv="Content-Security-Policy">` ([`apps/web/csp.ts`](../apps/web/csp.ts)).
Každý e2e test ve všech třech enginech selže na porušení CSP. Ručně ověřeno 2026-11-28 v headless
Chromiu s WebGPU (Apple, Metal), s reálnou sítí:

- stažení NER z huggingface.co a us.aws.cdn.hf.co a jeho běh;
- stažení Qwen3-0.6B (HF a knihovna MLC z GitHubu) a odpověď trenéra; po výběru souboru 0 požadavků;
- BYOK s neplatným klíčem proti skutečnému API: hláška „Klíč nebyl přijat“;
- žádné porušení CSP. Odpověď malého modelu byla česky slabá (OQ-27).

Dvě úpravy kvůli CSP: zod běží bez `eval` (jinak hlásí porušení už při první validaci) a `script-src`
povoluje `blob:`, protože transformers.js 4.3.2 tak načítá ONNX Runtime. Na Web Worker lokálního
modelu se meta CSP nevztahuje ([threat model](threat-model.md)).

## Ruční checklist: skutečné Safari 26.3 a Firefox 156

Playwrightové enginy nejsou totéž co vydané prohlížeče. Na Macu projděte https://simcak.github.io/trusted-ai-lab/
v obou prohlížečích:

1. **Úvod:** scéna se přehraje, Tab (v Safari Option+Tab) dojde na „Přeskočit na obsah“ a na pauzu scény.
2. **Pojmy / 💡 / ?:** popover se otevře u tlačítka (nebo uprostřed) a Esc ho zavře.
3. **Pod kapotou:** dialog se otevře, Esc ho zavře a fokus se vrátí na tlačítko.
4. **Ochrana dat → „+ AI na jména“:** model se stáhne a po zapnutí přibudou nálezy. V DevTools →
   Console nesmí být „Content-Security-Policy“.
5. **Agent → S2:** dialog schválení jde potvrdit Enterem, odpověď se zobrazí.
6. **Lokálně:**
   - Safari: hláška „Model poběží na grafice…“. Zkuste **menší** model (358 MB) a pak větší (991 MB).
     Pokud stažení spadne na kvótě úložiště nebo paměti, zapište text hlášky do OQ-32.
   - Firefox: hláška o WebGPU (bez adaptéru, nebo s ním, podle verze a grafiky) a shrnutí z pravidel.
   - V obou: kontrolka „Odesláno po výběru souboru“ ukazuje 0.
7. **Agent → BYOK** s neplatným klíčem: hláška „Klíč nebyl přijat“.

## Co zbývá

- Skutečné Safari a Firefox podle checklistu výše. Cesta s modelem v Safari je neověřená (OQ-32).
- Čtečka obrazovky (VoiceOver, NVDA) se neprocházela. axe a testy klávesnice ji nenahradí.
- `frame-ancestors` a CSP pro Web Worker vyžadují hlavičky, které GitHub Pages neumí.
