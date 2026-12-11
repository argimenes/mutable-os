/** Submit each original size payload to the registered scholarly renderer, including
 * the 2em excerpts in Documents protected for other reasons. A payload witness cannot
 * grant admission to its containing file. The census exercises that separate decision.
 *
 * Glossary
 * [Property](../../../ontology/glossary.md#term-property) — one source size record on an inventoried path.
 * [Block](../../../ontology/glossary.md#concept-block) — local owner of that record's inclusive source extent.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import {
  installLegacyMediaViews,
  editionProperties,
} from '@metamorphosis/chrysalis-i1/media/providers';
import { StandoffRenderers } from '../../html/standoff-rendering.ts';

const renderers = new StandoffRenderers();
installLegacyMediaViews({
  register() {},
  registerStandoffRenderer: (type, provider) => renderers.register(type, provider),
});
const provider = renderers.lookup(editionProperties.relativeSize).provider;
const inventory = gunzipSync(
  await readFile(
    new URL('../../../verification/emergence-ia/census/files.jsonl.gz', import.meta.url),
  ),
);
const counts = {};
for (const row of inventory
  .toString()
  .trimEnd()
  .split('\n')
  .map((line) => JSON.parse(line))) {
  if (!row.counts?.standoff?.['block/font/size']) continue;
  const bytes = await readFile(new URL('../../../../' + row.path, import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), row.sha256, row.path);
  const source = JSON.parse(bytes);
  const blocks = source.document?.blocks ? [...source.document.blocks] : [source];
  let seen = 0;
  while (blocks.length) {
    const block = blocks.pop();
    const marks = block.properties?.standoffProperties ?? block.standoffProperties ?? [];
    for (const mark of marks.filter((mark) => mark.type === 'block/font/size')) {
      const expected = new Map([
        ['0.8em', 0.8],
        ['2em', 2],
        [null, undefined],
      ]);
      assert.ok(expected.has(mark.value), row.path);
      assert.equal(
        provider.resolveRunStyle(
          Object.freeze({ type: editionProperties.relativeSize, value: mark.value }),
        )?.fontScale,
        expected.get(mark.value),
        row.path,
      );
      counts[String(mark.value)] = (counts[String(mark.value)] ?? 0) + 1;
      seen++;
    }
    if (!source.document?.blocks) {
      blocks.push(...(block.children ?? []));
      for (const related of Object.values(block.relation ?? {}))
        if (related?.type) blocks.push(related);
    }
  }
  assert.equal(seen, row.counts.standoff['block/font/size'], row.path);
}
assert.deepEqual(counts, { '0.8em': 260, '2em': 4, null: 2 });
console.log(JSON.stringify({ sourcePayloads: counts }, null, 2));
