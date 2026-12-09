/**
 * Compare Flint typing on editions II and III, once per fixture in that order.
 * Run the standard browser workload with independent output directories.
 * Reject lost text restoration or any snapshot, worker start or service request before emitting timing samples.
 *
 * Glossary
 * [Flint](../../../metamorphosis/ontology/glossary.md#term-flint) — The continuous authoring view of the canonical document used alongside the spatial reader.
 * [Fixture](../../../metamorphosis/ontology/glossary.md#term-fixture) — A specified input document or temporary workspace used to reproduce the test.
 * [Snapshot counter](../../../metamorphosis/ontology/glossary.md#term-snapshot-counter) — The number of full document snapshots observed during the typing workload.
 */
// Run from the repository root. Both fixtures use the same real Flint benchmark and Chrome.
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const studyDirectory = fileURLToPath(new URL('.', import.meta.url));
const repositoryRoot = path.resolve(studyDirectory, '../../..');
const trials = [];
for (const [trialIndex, edition] of ['II', 'III'].entries()) {
  const fixture = path.join(
    studyDirectory,
    edition === 'II' ? '../ii/generated/bert.ink' : 'generated/bert.ink',
  );
  const trialOutput = path.join(studyDirectory, '../work/iii-benchmark-' + trialIndex);
  execFileSync(process.execPath, ['scripts/benchmark-flint-typing-browser.mjs'], {
    cwd: repositoryRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      BENCHMARK_OUTPUT: trialOutput,
      BENCHMARK_DOCUMENT_PATH: fixture,
      BENCHMARK_COMPACT: '1',
      BENCHMARK_SKIP_SCREENSHOT: '1',
      BENCHMARK_SKIP_CPU_PROFILE: '1',
    },
  });
  const { result } = JSON.parse(await readFile(path.join(trialOutput, 'results.json')));
  const {
    sync,
    settled,
    frame,
    restored,
    paragraphs,
    characters,
    snapshots,
    serviceRequests,
    workerStarts,
  } = result;
  if (!restored || snapshots || serviceRequests || workerStarts) {
    throw Error('Unexpected Flint benchmark work');
  }
  trials.push({
    edition,
    /** Dispatch-to-return milliseconds per beforeinput event, summarized as median, p95 and maximum. */
    sync,
    /** Dispatch-to-first-microtask milliseconds, summarized as median, p95 and maximum. */
    settled,
    /** Dispatch-to-next-animation-frame milliseconds, summarized as median, p95 and maximum. */
    frame,
    /** True when the final mounted text equals the text captured before alternating insert/delete events. */
    restored,
    /** Mounted reactive text flows counted at the end of the browser trial. */
    paragraphs,
    /** Initial sampled mount text length in UTF-16 code units. */
    characters,
    /** Full repository snapshot calls counted during the typing sample. */
    snapshots,
    /** Fetches targeting /api/services/ during the typing sample. */
    serviceRequests,
    /** Worker constructor calls during the typing sample. */
    workerStarts,
  });
}
await writeFile(
  path.join(studyDirectory, 'evidence/typing.json'),
  JSON.stringify(trials, null, 2) + '\n',
);
