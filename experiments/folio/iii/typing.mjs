/**
 * Compare Flint typing on editions II and III, once per fixture in that order.
 * Run the standard browser workload with independent output directories.
 * Reject lost text restoration or any snapshot, worker start or service request before emitting timing samples.
 *
 * Glossary
 * Flint — The continuous authoring view of the canonical document used alongside the spatial reader.
 * Fixture — A specified input document or temporary workspace used to reproduce the test.
 * Snapshot counter — The number of full document snapshots observed during the typing workload.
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
    sync,
    settled,
    frame,
    restored,
    paragraphs,
    characters,
    snapshots,
    serviceRequests,
    workerStarts,
  });
}
await writeFile(
  path.join(studyDirectory, 'evidence/typing.json'),
  JSON.stringify(trials, null, 2) + '\n',
);
