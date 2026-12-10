/** Compare the archived source, actual adopted file and cold reader for the Landucci
 * footnote. Produce JSON only after every checked fact agrees. The archived Knowledge
 * tables are read independently in this process and never loaded into the Cabinet.
 *
 * Glossary
 * [Trait](../../../ontology/glossary.md#concept-trait) — an attributed characteristic carried by an identified Claim.
 * [Adoption](../../../ontology/glossary.md#concept-adoption) — explicit publication of the selected working image.
 * [Text gap](../../../ontology/glossary.md#term-text-gap) — a scalar boundary relative to the start of one Block.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCabinetHost } from '@metamorphosis/chrysalis-i1/cabinet';
import { inspectTraitReference } from '@metamorphosis/chrysalis-i1/media/providers';

const sourcePath = fileURLToPath(new URL('../../../verification/emergence-ic1/specimens/trait-landucci-footnote.ink', import.meta.url));
const claimsPath = new URL('../../../../data/graph/nodes/claims.json', import.meta.url);
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const original = await readFile(sourcePath);
const source = JSON.parse(original);
const paragraph = source.document.blocks.find((b) => b.type === 'standoff-editor-block');
const claims = JSON.parse(await readFile(claimsPath, 'utf8'));
const byId = new Map(claims.map((r) => [r.Guid, { id: r.Guid, type: r.Role, name: r.Name }]));
const folder = await mkdtemp(path.join(os.tmpdir(), 'trait-fidelity-'));
const destination = path.join(folder, 'Edition');
const name = 'footnote.ink';
try {
  const writer = createCabinetHost();
  const selection = await writer.selectFile(sourcePath);
  const draft = await writer.openMedia(selection);
  assert.equal(draft.kind, 'external', JSON.stringify(draft.report));
  await writer.create(destination);
  const lease = await writer.adopt(draft, name);
  const receipt = await lease.save();
  lease.close();
  draft.resource.close();
  selection.release();
  writer.close();

  const disk = JSON.parse(await readFile(path.join(destination, name), 'utf8'));
  const reader = createCabinetHost();
  await reader.open(destination);
  const cold = await reader.openDocument(name);
  const text = cold.editor(cold.first).read();
  assert.equal(text, paragraph.inline[0].text);
  assert.equal(disk.owner, source.resourceId);
  assert.equal(cold.owner, source.resourceId);
  const comparison = [];
  for (const property of paragraph.properties.standoffProperties.filter((p) => p.type === 'codex/trait-reference')) {
    const written = disk.standoff.find((p) => p.id === property.id);
    assert.equal(written.type, 'mutable/trait-reference@1');
    assert.equal(written.value, property.value);
    const header = cold.semantics.headers(written.type).find((h) => h.value === property.value);
    assert.ok(header);
    const { anchor, block } = cold.semantics.property(header.id).segments[0];
    assert.equal(block, paragraph.id);
    assert.deepEqual(anchor, { kind: 'range', start: property.start, end: property.end + 1 });
    assert.deepEqual(written.segments[0].anchor, anchor);
    assert.deepEqual(header.meta.authored.metadata, property.metadata);
    const unavailable = await inspectTraitReference(header);
    assert.equal(unavailable.status, 'unavailable');
    const result = await inspectTraitReference(header, (target) => byId.get(target));
    const excerpt = [...text].slice(anchor.start, anchor.end).join('');
    assert.deepEqual(result.record, { id: property.value, type: 'Trait', name: excerpt });
    comparison.push({
      sourceProperty: property.id, nativeProperty: written.id, target: property.value,
      sourceType: property.type, coldType: header.type, sourceInclusive: [property.start, property.end],
      coldScalarGaps: [anchor.start, anchor.end], coldPassage: excerpt,
      sourceMetadata: property.metadata, coldMetadata: header.meta.authored.metadata,
      withoutProvider: unavailable.status, graphReader: result,
    });
  }
  assert.equal(comparison.length, 2);
  const unchanged = await readFile(sourcePath);
  assert.deepEqual(unchanged, original);
  cold.close();
  reader.close();
  console.log(JSON.stringify({
    owner: disk.owner, block: paragraph.id, sourceBefore: digest(original), sourceAfter: digest(unchanged),
    savedDurability: receipt.durability, reopenedInNewHost: true, comparison,
  }, null, 2));
} finally {
  await rm(folder, { recursive: true, force: true });
}
