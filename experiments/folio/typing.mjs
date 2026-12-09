/**
 * Compare Flint typing on one BERT publication with and without source-run Properties.
 * The four runs reverse their order halfway through.
 * Each observation records work counters alongside timing and uses a scratch copy for the stripped document.
 *
 * Glossary
 * [Source run](../../metamorphosis/ontology/glossary.md#term-source-run) — A standoff Property connecting reconstructed text to one item in the PDF extraction evidence.
 * [Snapshot counter](../../metamorphosis/ontology/glossary.md#term-snapshot-counter) — The number of full document snapshots observed during the typing workload.
 * [Baseline](../../metamorphosis/ontology/glossary.md#term-baseline) — A comparison input or measurement recorded before changing the condition under study.
 */
// Paired trials with the repository's standard Flint benchmark and identical native text.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../../', import.meta.url));
const local = path.join(root, 'experiments/folio');
const sourceFixture = path.join(local, 'generated/bert.ink');
const comparisonDocument = JSON.parse(await readFile(sourceFixture));
const work = path.join(local, 'work');
await mkdir(work, {
  recursive: true,
});
for (const block of comparisonDocument.document.blocks) {
  if (block.properties.standoffProperties) {
    block.properties.standoffProperties = block.properties.standoffProperties.filter(
      (p) => p.type !== 'spatial/source-run',
    );
  }
}
const strippedFixture = path.join(work, 'bert-no-spatial-ranges.ink');
await writeFile(strippedFixture, JSON.stringify(comparisonDocument));
const results = [];
for (const [trial, fixture] of [
  ['withoutSourceRanges', strippedFixture],
  ['withSourceRanges', sourceFixture],
  ['withSourceRanges', sourceFixture],
  ['withoutSourceRanges', strippedFixture],
]) {
  const trialOutput = path.join(work, trial);
  execFileSync(process.execPath, ['scripts/benchmark-flint-typing-browser.mjs'], {
    cwd: root,
    stdio: 'inherit',
    env: {
      ...process.env,
      BENCHMARK_COMPACT: '1',
      BENCHMARK_SKIP_SCREENSHOT: '1',
      BENCHMARK_SKIP_CPU_PROFILE: '1',
      BENCHMARK_DOCUMENT_PATH: fixture,
      BENCHMARK_OUTPUT: trialOutput,
    },
  });
  const { result } = JSON.parse(await readFile(path.join(trialOutput, 'results.json')));
  const {
    sync,
    settled,
    frame,
    snapshots,
    serviceRequests,
    workerStarts,
    restored,
    paragraphs,
    characters,
  } = result;
  results.push({
    trial,
    /** Dispatch-to-return milliseconds per beforeinput event, summarized as median, p95 and maximum. */
    sync,
    /** Dispatch-to-first-microtask milliseconds, summarized as median, p95 and maximum. */
    settled,
    /** Dispatch-to-next-animation-frame milliseconds, summarized as median, p95 and maximum. */
    frame,
    /** Full repository snapshot calls counted during the typing sample. */
    snapshots,
    /** Fetches targeting /api/services/ during the typing sample. */
    serviceRequests,
    /** Worker constructor calls during the typing sample. */
    workerStarts,
    /** True when the final mounted text equals the text captured before alternating insert/delete events. */
    restored,
    /** Mounted reactive text flows counted at the end of the browser trial. */
    paragraphs,
    /** Initial sampled mount text length in UTF-16 code units. */
    characters,
  });
}
await writeFile(path.join(local, 'evidence/typing.json'), JSON.stringify(results, null, 2) + '\n');
