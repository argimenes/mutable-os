# Cell Semantics II · Focused performance witness

Node 22.12.0 on Apple M1, macOS arm64. Compare accepted review `3e0a1ecaf3058fa411e37557801d93201086210a` and executable candidate `3f190b36922d6d89f83c7b2cec06d985a98b2e7b`. Each sample measures 120 native writer text replacements without an annotation request, then separately measures one cold annotation request and commit after a change to the same Block. The control knows the equivalent scalar interval for the same target. Six warm-up samples precede 21 reported samples per workload. The fixture uses memory only. The whole-character result is checked after every measured placement.

Copy the JavaScript below to a temporary `.mjs` file. Run it with Node's `--experimental-strip-types` and pass the path to each checkout as its argument. The baseline and candidate use the same installed dependencies.

```js
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const load = (file) => import(pathToFileURL(resolve(process.argv[2], 'metamorphosis/chrysalis-i', file)));
const {createRegistry, readCharacterStandoff} = await load('index.ts');
const {installFoundation, types} = await load('extensions/foundation.ts');
const {newDocument} = await load('application/profile.mts');
const {reconstruct} = await load('application/document.mts');
const samples = 21;
const warmup = 6;
const insertions = 120;
const round = value => Math.round(value * 1000) / 1000;
const describe = times => {
  const sorted = times.toSorted((a, b) => a - b);
  return {medianMs: round(sorted[Math.floor(sorted.length / 2)]), p95Ms: round(sorted[Math.ceil(sorted.length * .95) - 1])};
};
for (const [workload, text] of [['ASCII', 'Text for ordinary typing. '.repeat(9)], ['multi-scalar', 'ab e\u0301 𝄞 👩\u200d💻 '.repeat(1200)]]) {
  const prefix = [...text].length;
  const characterGap = new Intl.Segmenter('und', {granularity: 'grapheme'}).segment(text);
  const charactersBeforeX = [...characterGap].length;
  const registry = createRegistry();
  installFoundation(registry);
  const resident = reconstruct(registry, newDocument('benchmark', text + 'X'), false);
  const editor = resident.runtime.editor(resident.first);
  const typing = [], placement = [];
  for (let n = -warmup; n < samples; n++) {
    const startTyping = performance.now();
    for (let i = 0; i < insertions; i++) {
      editor.dispatch({kind: 'replace', start: 0, end: 1, text: i % 2 ? 'A' : 'B'}, editor.revision);
    }
    const endTyping = performance.now();
    // Change the source on every sample to measure a cold annotation request.
    editor.dispatch({kind: 'replace', start: 0, end: 1, text: n % 2 ? 'C' : 'D'}, editor.revision);
    const revision = editor.revision;
    const startPlacement = performance.now();
    const selected = readCharacterStandoff
      ? readCharacterStandoff(editor, revision).toScalarAnchor({kind: 'range', start: charactersBeforeX, end: charactersBeforeX + 1})
      : {kind: 'range', start: prefix, end: prefix + 1};
    const receipt = resident.authority.semantics.dispatch({
      kind: 'createProperty', owner: {kind: 'block', block: 'text'}, type: types.red,
      value: 'benchmark', segments: [{block: 'text', anchor: selected}],
    }, revision);
    const endPlacement = performance.now();
    if (selected.start !== prefix || selected.end !== prefix + 1) throw Error('Placement did not address X');
    resident.authority.semantics.dispatch({kind: 'removeProperty', property: receipt.property}, editor.revision);
    if (n >= 0) {
      typing.push((endTyping - startTyping) / insertions);
      placement.push(endPlacement - startPlacement);
    }
  }
  console.log(JSON.stringify({runtime: process.version, mode: readCharacterStandoff ? 'character' : 'scalar', workload,
    sourceScalars: prefix + 1, sourceCharacters: charactersBeforeX + 1, samples, insertions,
    typingPerEdit: describe(typing), coldPlacement: describe(placement)}));
  resident.runtime.dispose();
}
```

The default Flint browser typing benchmark was also run on both checkout states, using its retained editor path. With 12 sampled keystrokes, synchronous median and p95 were 4.20 and 7.90 ms before, and 4.40 and 8.60 ms after. Both runs restored their original text and recorded zero snapshots and status reads. This is a retained-path observation. The direct native writer measurements above exercise Chrysalis, and the mounted stock Ink witness exercises the candidate integration. [Flint runner](../../../scripts/benchmark-flint-typing-browser.mjs) · [Results and scope](review.md#demand-work-and-legibility)

For repeated demand on the 14,401-scalar fixture, use the same editor to read twenty views at one unchanged revision and inspect an after-affinity point at scalar gap `3 + 12 * i` for each lookup `i = 0…19`. Repeat with distinct read-source wrappers over the same editor so every request builds a table. Each wrapper delegates `revision`, `read` and `readRange`. On the same Node environment, the median of nine samples per condition, after two warm-ups and alternating test order, was 0.036 ms with a reused table and 68.664 ms with fresh segmentation. Timing includes view creation, revision checks and exact point lookup. Heap size was outside the measurement.

## Glossary

- [Text gap](../../ontology/glossary.md#term-text-gap) — A boundary counted from the beginning of one Block in the named unit.
- [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — A check of the work charged by a defined operation.
