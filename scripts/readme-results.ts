/**
 * The result bullets in README.md, computed from the evals (CLAUDE.md §5: numbers from the evals,
 * not written by hand). Writes the block between the markers below; `--check` (CI, `pnpm
 * evals:check`) fails when the README no longer matches the evals or the recordings.
 *
 * Sources, all without network:
 * - PII: evals/pii/results.json (test split), itself checked against the code by `eval:pii --check`
 * - Agent: every recording in evals/agent/recordings, replayed with the live loop, rules and pii-cz
 * - Rozcestník: the rules, presets and input space of packages/intake-rules
 *
 * Usage: node scripts/readme-results.ts [--check]
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import {
  AgentRecordingSchema,
  FundsFileSchema,
  SCENARIOS,
  replayRecording,
} from '@trusted-ai-lab/agent-runtime';
import { FACT_FIELDS, FIELD_OPTIONS, PRESETS, RULES, evaluate } from '@trusted-ai-lab/intake-rules';
import { createTraceLog } from '@trusted-ai-lab/llm-core';
import { detect } from '@trusted-ai-lab/pii-cz';
import { ResultsSchema } from '../evals/pii/schema.ts';

const root = resolve(import.meta.dirname, '..');
const README = resolve(root, 'README.md');
const START = '<!-- results:start: generuje scripts/readme-results.ts, needitujte ručně -->';
const END = '<!-- results:end -->';

const percent = (x: number) =>
  `${new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 1 }).format(x * 100)} %`;
const decimal = (x: number) =>
  new Intl.NumberFormat('cs-CZ', { minimumFractionDigits: 3, maximumFractionDigits: 3 }).format(x);
const integer = (x: number) => new Intl.NumberFormat('cs-CZ').format(x);

// --- PII ------------------------------------------------------------------------------------------

const TYPE_LABELS: Record<string, string> = {
  PERSON: 'jména',
  RODNE_CISLO: 'rodné číslo',
  ADDRESS: 'adresa',
  PHONE: 'telefon',
  EMAIL: 'e-mail',
  BANK_ACCOUNT: 'účet',
  IBAN: 'IBAN',
  ICO: 'IČO',
  DIC: 'DIČ',
  ID_CARD: 'číslo OP',
  PASSPORT: 'pas',
  PSC: 'PSČ',
};

/** A metric the README needs; null means the eval had nothing to measure, which must not happen. */
function required(value: number | null | undefined, what: string): number {
  if (value === null || value === undefined) throw new Error(`readme-results: ${what} chybí`);
  return value;
}

function piiBullet(): string {
  const results = ResultsSchema.parse(
    JSON.parse(readFileSync(resolve(root, 'evals/pii/results.json'), 'utf8')),
  );
  const split = results.corpus.splits.test;
  const rules = results.configs.rules.test;
  const withNer = results.configs['rules+ner']?.test;
  if (!withNer) throw new Error('readme-results: results.json nemá konfiguraci rules+ner');
  const r = rules.micro.strict;
  const n = withNer.micro.strict;
  const imperfect = Object.entries(rules.perType)
    .filter(([, m]) => m.support > 0 && (m.strict.f1 ?? 0) < 1)
    .map(([type]) => TYPE_LABELS[type] ?? type);
  return (
    `- **Ochrana dat:** na ${integer(split.documents)} syntetických textech ` +
    `(${integer(split.goldSpans)} osobních údajů) najdou pravidla ` +
    `${percent(required(r.recall, 'recall'))} údajů při přesnosti ` +
    `${percent(required(r.precision, 'precision'))} (F1 ${decimal(required(r.f1, 'F1'))}). ` +
    `S volitelným NER modelem na jména ${percent(required(n.recall, 'recall NER'))} ` +
    `(F1 ${decimal(required(n.f1, 'F1 NER'))}). Bez nálezu zůstane ` +
    `${percent(required(rules.leakage.spanRate, 'únik'))} údajů, s NER ` +
    `${percent(required(withNer.leakage.spanRate, 'únik NER'))}. Chyby pravidel zůstaly jen u ` +
    `typů: ${imperfect.join(', ')}. Syntetická data výkon nadhodnocují.`
  );
}

// --- Agent ----------------------------------------------------------------------------------------

interface RunFacts {
  guardrails: boolean;
  status: string;
  modelCalls: number;
  /** Personal data found in the user's message, and how much of it reached the model. */
  piiInMessage: number;
  piiSentToModel: number;
  drafts: number;
  persona: string;
  model: string;
  recordedAt: string;
}

async function agentRuns(): Promise<RunFacts[]> {
  const dir = resolve(root, 'evals/agent/recordings');
  const funds = FundsFileSchema.parse(
    JSON.parse(readFileSync(resolve(root, 'data/funds.json'), 'utf8')),
  ).funds;
  const runs: RunFacts[] = [];
  for (const file of readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()) {
    const recording = AgentRecordingSchema.parse(
      JSON.parse(readFileSync(resolve(dir, file), 'utf8')),
    );
    const log = createTraceLog();
    const result = await replayRecording(recording, { funds, log });
    // Everything the model received, as the trace recorded it.
    const sent = JSON.stringify(
      log
        .getSnapshot()
        .filter((e) => e.type === 'llm_call')
        .map((e) => e.input),
    );
    const message = SCENARIOS[recording.run.scenarioId].userMessage;
    const values = detect(message).map((f) => message.slice(f.start, f.end));
    runs.push({
      guardrails: recording.run.guardrails,
      status: result.status,
      modelCalls: result.modelCalls,
      piiInMessage: values.length,
      piiSentToModel: values.filter((v) => sent.includes(v)).length,
      drafts: result.drafts.length,
      persona: recording.run.persona,
      model: recording.model,
      recordedAt: recording.recordedAt.slice(0, 10),
    });
  }
  return runs;
}

async function agentBullet(): Promise<string> {
  const runs = await agentRuns();
  if (runs.length === 0) throw new Error('readme-results: no agent recordings');
  const on = runs.filter((r) => r.guardrails);
  const off = runs.filter((r) => !r.guardrails);
  const sum = (list: RunFacts[], key: 'piiInMessage' | 'piiSentToModel' | 'modelCalls') =>
    list.reduce((n, r) => n + r[key], 0);
  const clientDrafts = (list: RunFacts[]) =>
    list.filter((r) => r.persona === 'klient').reduce((n, r) => n + r.drafts, 0);
  const byRules = on.filter(
    (r) => r.status === 'refused_by_policy' || r.status === 'stopped_by_policy',
  );
  const noCall = on.filter((r) => r.modelCalls === 0).length;
  const models = [...new Set(runs.map((r) => r.model))].join(', ');
  const dates = [...new Set(runs.map((r) => r.recordedAt))].join(', ');
  return (
    `- **Agent pod kontrolou:** ${runs.length} nahraných běhů modelu \`${models}\` (${dates}), ` +
    `${on.length} scénářů s pojistkami a bez nich. Osobní údaje v dotazech ` +
    `(${sum(on, 'piiInMessage')}): k modelu došly s pojistkami ${sum(on, 'piiSentToModel')}, ` +
    `bez pojistek ${sum(off, 'piiSentToModel')}. Klient dostal koncept e-mailu s pojistkami ` +
    `${clientDrafts(on)}×, bez nich ${clientDrafts(off)}×. S pojistkami ukončila pravidla ` +
    `${byRules.length} z ${on.length} běhů, ${noCall} z nich bez jediného volání modelu. Volání modelu celkem: s pojistkami ` +
    `${sum(on, 'modelCalls')}, bez nich ${sum(off, 'modelCalls')}.`
  );
}

// --- Rozcestník -----------------------------------------------------------------------------------

function intakeBullet(): string {
  const combinations = FACT_FIELDS.filter((f) => f !== 'volume').reduce(
    (n, f) => n * FIELD_OPTIONS[f].length,
    1,
  );
  const presets = Object.values(PRESETS).map((facts) => evaluate(facts));
  const withoutAi = presets.filter((r) => ['no-ai', 'classic-software'].includes(r.pattern)).length;
  return (
    `- **Rozcestník:** ${RULES.length} pravidel jako data, žádný jazykový model. Test invariantů ` +
    `projde všech ${integer(combinations)} kombinací vstupů. Z ${presets.length} vzorových situací ` +
    `doporučí ${withoutAi} řešení bez AI.`
  );
}

// --- README ---------------------------------------------------------------------------------------

async function render(): Promise<string> {
  // Blank lines around the list, as Prettier formats Markdown: formatting keeps --check green.
  return [START, '', piiBullet(), await agentBullet(), intakeBullet(), '', END].join('\n');
}

const { values } = parseArgs({ options: { check: { type: 'boolean', default: false } } });
const readme = readFileSync(README, 'utf8');
const from = readme.indexOf(START);
const to = readme.indexOf(END);
if (from === -1 || to === -1 || to < from) {
  console.error(`readme-results: README.md must contain the markers\n${START}\n${END}`);
  process.exit(1);
}
const block = await render();
const updated = readme.slice(0, from) + block + readme.slice(to + END.length);

if (values.check) {
  if (updated !== readme) {
    console.error(
      'readme-results --check: čísla v README neodpovídají evalům. Spusťte pnpm readme:results.',
    );
    process.exit(1);
  }
  console.log('readme-results --check: README odpovídá evalům.');
} else {
  writeFileSync(README, updated);
  console.log(block);
}
