/** Exercise the two independent v1 sources through stock's media entry point.
 * Glossary
 * [Adoption](../../ontology/glossary.md#concept-adoption) — verified publication of an independent native document.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — a zero-based boundary between scalar values.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { interpretDocument } from '@metamorphosis/chrysalis-i1/media';

const sources = [
  ['tabbed', 'edgar-allan-poe/masque-of-the-red-death-[1c48f303].ink',
    '2b8f2d68e44165080060c27f8f1e6c5b886d2f450c3710dc2b6c6c6188d508bd'],
  ['linear', 'misc/poe_masque-of-the-red-death.ink',
    'fd53ec2dccd36089a7c05705bd3d8446f1953a9959160cd555fbc54849f54879'],
];
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

for (const [name, relativePath, fingerprint] of sources) {
  test(`Masque ${name} preserves its independent owned Block and annotation identities`,
    { skip: !process.env.MUTABLE_MASQUE_SPECIMENS }, async () => {
      const location = new URL(relativePath.replaceAll('[', '%5B').replaceAll(']', '%5D'),
        new URL('../../../vaults/imported/documents/', import.meta.url));
      const bytes = await readFile(location);
      assert.equal(digest(bytes), fingerprint);
      const old = JSON.parse(bytes).document;
      const { file, report } = await interpretDocument(bytes);
      assert.equal(report.status, 'editable', report.uncertainties.join(' · '));
      assert.equal(file.owner, old.resourceId);
      assert.equal(file.root, old.root.target.blockId);
      const byId = new Map(file.blocks.map(block => [block.id, block]));
      const properties = new Map(file.standoff.map(header => [header.id, header]));
      assert.equal(byId.size, old.blocks.length);
      for (const block of old.blocks) {
        assert.ok(byId.has(block.id));
        const expected = (block.children ?? []).map(child => [child.placementId, child.target.blockId]);
        const actual = file.relations.filter(edge => edge.subject === block.id).sort((a, b) => a.order - b.order)
          .map(edge => [edge.id, edge.object.id]);
        assert.deepEqual(actual, expected);
        if (block.type !== 'standoff-editor-block') continue;
        assert.equal(byId.get(block.id).data.text, block.inline.map(atom => atom.text).join(''));
        for (const mark of block.properties.standoffProperties ?? []) {
          const header = properties.get(mark.id);
          assert.ok(header, mark.type);
          assert.equal(header.segments[0].block, block.id);
          assert.deepEqual(header.segments[0].anchor, { kind: 'range', start: mark.start, end: mark.end + 1 });
        }
      }
      assert.equal(digest(await readFile(location)), fingerprint);
    });
}
