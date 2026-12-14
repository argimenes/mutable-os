/** Verify that native conversion of the fingerprinted Vincent Price source preserves
 * actual ownership slots as well as ordinary ordered children and authored points.
 *
 * Glossary
 * [Placement](../../ontology/glossary.md#term-placement) — Identified ownership position.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Boundary from one Block's start.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { documentAssetReferences, interpretDocument } from '@metamorphosis/chrysalis-i1/media';
import { inkBlocks, inkNoteRole } from '@metamorphosis/chrysalis-i1/ink-repertoire';

const sourceFile = new URL('../../../vaults/imported/documents/misc/Vincent%20Price/vincent-price.mutable.json', import.meta.url);
const fingerprint = 'ff9f3b54465a346d46583ead2e482970dd974f9ac7d51612429bd77da02177f9';

test('Vincent Price admits the exact source, typed values, owned slots and scalar points', {
  skip: !process.env.MUTABLE_VINCENT_SPECIMEN,
}, async () => {
  const bytes = await readFile(sourceFile);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), fingerprint);
  const source = JSON.parse(bytes).document;
  const { file, report } = await interpretDocument(bytes);
  assert.equal(report.status, 'editable', report.uncertainties.join(' · '));
  assert.equal(file.owner, source.resourceId);
  assert.equal(file.root, source.root.target.blockId);
  const blocks = new Map(file.blocks.map(block => [block.id, block]));
  const placements = new Map(file.relations.map(edge => [edge.id, edge]));
  const marks = new Map(file.standoff.map(mark => [mark.id, mark]));
  assert.equal(blocks.size, source.blocks.length);
  for (const original of source.blocks) {
    const block = blocks.get(original.id);
    assert.ok(block, original.id);
    for (const [order, child] of (original.children ?? []).entries()) {
      const edge = placements.get(child.placementId);
      assert.equal(edge.subject, block.id);
      assert.equal(edge.object.id, child.target.blockId);
      assert.equal(edge.order, order);
    }
    for (const [role, child] of Object.entries(original.relations?.owned ?? {})) {
      const edge = placements.get(child.placementId);
      assert.equal(edge.subject, block.id);
      assert.equal(edge.object.id, child.target.blockId);
      if (role.startsWith('liminal:')) assert.equal(edge.role, inkNoteRole(role));
      if (role === 'mutable:ghosts') {
        assert.equal(blocks.get(edge.object.id).type, inkBlocks.retainedFragments);
        assert.equal(blocks.get(edge.object.id).data.legacyOwnershipRole, role);
      }
    }
    if (original.inline?.length === 1 && original.inline[0].kind === 'image')
      assert.deepEqual(block.data.legacyInlineImage, original.inline[0].properties);
    else if (original.inline) assert.equal(block.data.text, original.inline.map(atom => atom.text).join(''));
    for (const descriptor of original.properties.blockProperties ?? []) {
      assert.ok(block.properties.some(property => property.id === descriptor.id), descriptor.type);
    }
    for (const originalMark of original.properties.standoffProperties ?? []) {
      const current = marks.get(originalMark.id);
      assert.equal(current.value, originalMark.value ?? null);
      assert.equal(current.segments[0].block, original.id);
      assert.deepEqual(current.segments[0].anchor, originalMark.isZeroWidth
        ? { kind: 'point', at: originalMark.start, affinity: originalMark.affinity ??
          (originalMark.start === [...block.data.text].length ? 'before' : 'after') }
        : { kind: 'range', start: originalMark.start, end: originalMark.end + 1 });
    }
  }
  assert.deepEqual(documentAssetReferences(file).local, []);
  assert.deepEqual(await readFile(sourceFile), bytes);
});
