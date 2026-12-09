/**
 * Compare Flint typing on one BERT publication with and without source-run Properties.
 * The four runs reverse their order halfway through.
 * Each observation records work counters alongside timing and uses a scratch copy for the stripped document.
 *
 * Glossary
 * Source run — A standoff Property connecting reconstructed text to one item in the PDF extraction evidence.
 * Snapshot counter — The number of full document snapshots observed during the typing workload.
 * Baseline — A comparison input or measurement recorded before changing the condition under study.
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
    sync,
    settled,
    frame,
    snapshots,
    serviceRequests,
    workerStarts,
    restored,
    paragraphs,
    characters,
  });
}
await writeFile(path.join(local, 'evidence/typing.json'), JSON.stringify(results, null, 2) + '\n');
