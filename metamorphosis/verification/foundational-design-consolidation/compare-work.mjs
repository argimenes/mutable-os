/** Compare two checked-out editor implementations in one process. Use absolute checkout
 * paths as the two arguments and run with Node --expose-gc --experimental-strip-types.
 * Each pair receives the same text, marks and edit stream. Compare counters outside timing.
 *
 * Glossary
 * [Cycle](../../ontology/glossary.md#term-cycle) — Insert and remove a scalar and query a ten-scalar interval.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — Work measured independently of timing variance.
 */
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Construct a headless one-million-scalar Document with 512 independent mark intervals.
 * Each measurement returns elapsed milliseconds per cycle. Dispose after paired sampling. */
async function openDenseDocument(root) {
  const entry = (file) => pathToFileURL(resolve(root, 'metamorphosis/chrysalis-i', file));
  const { createRegistry, createRuntime } = await import(entry('index.ts'));
  const { installFoundation, trialGraph, refs, types } = await import(
    entry('extensions/foundation.ts')
  );
  const registry = createRegistry();
  installFoundation(registry);
  const size = 1_000_000;
  const runtime = createRuntime(registry, trialGraph('abcd🦋'.repeat(size / 5)));
  const editor = runtime.editor(refs.text);
  const send = (command) => editor.dispatch(command, editor.revision);
  for (let i = 0; i < 512; i++) {
    const start = Math.floor((i * (size - 20)) / 512);
    send({ kind: 'annotate', start, end: start + 20, type: i % 2 ? types.blue : types.red });
  }
  const at = size / 2;
  return {
    measure(cycles) {
      const begin = performance.now();
      for (let i = 0; i < cycles; i++) {
        send({ kind: 'replace', start: at, end: at, text: 'Ω' });
        send({ kind: 'replace', start: at, end: at + 1, text: '' });
        editor.intersect(at, at + 10);
      }
      return (performance.now() - begin) / cycles;
    },
    counters: () => ({ ...runtime.work(), ...runtime.diagnostics() }),
    dispose: () => runtime.dispose(),
  };
}

const [controlRoot, candidateRoot] = process.argv.slice(2);
assert(controlRoot && candidateRoot, 'Supply the control and candidate checkout paths');
const pairs = [];
for (let pair = 0; pair < 5; pair++) {
  const control = await openDenseDocument(controlRoot);
  const candidate = await openDenseDocument(candidateRoot);
  control.measure(500);
  candidate.measure(500);
  const samples = { control: [], candidate: [] };
  for (let batch = 0; batch < 8; batch++) {
    const order = (batch + pair) % 2 ? ['candidate', 'control'] : ['control', 'candidate'];
    for (const name of order)
      samples[name].push((name === 'control' ? control : candidate).measure(250));
  }
  assert.deepEqual(candidate.counters(), control.counters());
  pairs.push({ samples, counters: candidate.counters() });
  control.dispose();
  candidate.dispose();
  global.gc();
}
console.log(JSON.stringify({ unit: 'milliseconds per cycle', pairs }, null, 2));
