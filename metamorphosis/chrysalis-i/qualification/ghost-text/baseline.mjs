/** Contrast missing stock admission with the result of actual suffix truncation.
 * Glossary. [Gap](../../../ontology/glossary.md#term-text-gap) counts scalars in the source Text. */
import assert from 'node:assert/strict';
import { mediaServices } from '../../media/convert.mjs';
import { createResolver, memoryStorage } from '../../application/index.mjs';
import { createRuntime } from '../../index.ts';
import { types } from '../../extensions/foundation.ts';
import { inkBlocks, inkMarks } from '../../extensions/ink-repertoire.mts';
const services = mediaServices();
const lease = await createResolver({ ...services, storage: memoryStorage() }).create('Baseline.ink');
console.log('Unwrite registered', !!lease.commandRegistration('ink/unwrite@1'));
lease.close({ discard: true });
const owner = 'origin',
  root = { owner, id: 'root' },
  s = { owner, id: 's' };
const runtime = createRuntime(
  services.registry,
  {
    blocks: [
      { ...root, type: types.document },
      { ...s, type: types.text, text: 'A🌱BC' },
    ],
    edges: [{ from: root, role: 'content', to: s }],
  },
  { semanticAuthoring: true },
);
const plan = {
  create: [
    { id: 'g', type: inkBlocks.retainedFragments },
    { id: 'f', type: inkBlocks.retainedText, text: '🌱B' },
  ],
  place: [
    { child: 'g', parent: 'root', role: 'content', index: 1 },
    { child: 'f', parent: 'g', role: 'content', index: 0 },
  ],
  truncate: { block: 's', at: 1 },
};
const standoff = [
  {
    type: inkMarks.retainedPoint,
    owner: { kind: 'block', block: 's' },
    value: 'f',
    meta: {},
    segments: [{ block: 's', order: 0, anchor: { kind: 'point', at: 1, affinity: 'before' } }],
  },
];
assert.throws(
  () => runtime.assemble(root, { ...plan, standoff }, 0),
  (e) => {
    console.log(e.message);
    return /Cannot seed/.test(e.message);
  },
);
runtime.assemble(root, plan, 0);
console.log('Suffix at 1', runtime.editor(s).read(), 'required AC for [1,3)');
assert.equal(runtime.editor(s).read(), 'A');
runtime.dispose();
