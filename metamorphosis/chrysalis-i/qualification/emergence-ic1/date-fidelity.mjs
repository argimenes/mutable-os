/** Compare six independent archival readings to native files written and reopened
 * through the public SDK. Each original stays outside the temporary Cabinet.
 *
 * Glossary
 * [Property](../../../ontology/glossary.md#term-property) — an annotation with its own stable file identity.
 * [Text gap](../../../ontology/glossary.md#term-text-gap) — a Unicode scalar boundary counted from the start of one Block.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCabinetHost } from '@metamorphosis/chrysalis-i1/cabinet';
import { readTeiDate } from '@metamorphosis/chrysalis-i1/media/providers';

const review = new URL('../../../verification/emergence-ic1/', import.meta.url);
const archive = JSON.parse(await fs.readFile(new URL('evidence/date-source.json', review)));
const parent = await fs.mkdtemp(path.join(tmpdir(), 'date-documents-'));
const cabinet = path.join(parent, 'dates');
const results = [];
try {
  const writerHost = createCabinetHost();
  await writerHost.create(cabinet);
  for (const { copy } of archive.specimens) {
    const grant = await writerHost.selectFile(fileURLToPath(new URL('specimens/date/' + copy, review)));
    const source = await writerHost.openMedia(grant);
    const adopted = await writerHost.adopt(source, copy);
    await adopted.save();
    adopted.close();
    source.resource.close();
    grant.release();
  }
  writerHost.close();

  const coldHost = createCabinetHost();
  await coldHost.open(cabinet);
  for (const { copy, sha256, dates } of archive.specimens) {
    const original = await fs.readFile(new URL('specimens/date/' + copy, review));
    assert.equal(createHash('sha256').update(original).digest('hex'), sha256);
    const bytes = await fs.readFile(path.join(cabinet, copy));
    const native = JSON.parse(bytes);
    const lease = await coldHost.openDocument(copy);
    const comparisons = [];
    for (const { authored, coveredWords, block } of dates) {
      const persisted = native.standoff.find(header => header.id === authored.id);
      const { id, type, value, start, end, ...sourceFields } = authored;
      assert.equal(persisted.type, 'mutable/tei-date@1');
      assert.equal(persisted.value, value);
      assert.deepEqual(persisted.meta.authored, sourceFields);
      const header = lease.semantics.headers(persisted.type).find(row => row.order === persisted.order);
      const property = lease.semantics.property(header.id);
      assert.equal(property.segments[0].block, block);
      const anchor = property.segments[0].anchor;
      assert.deepEqual(anchor, { kind: 'range', start, end: end + 1 });
      const editor = lease.editor({ owner: lease.owner, id: block });
      const reopenedWords = [...editor.read()].slice(anchor.start, anchor.end).join('');
      assert.equal(reopenedWords, coveredWords);
      assert.deepEqual(property.meta.authored, sourceFields);
      comparisons.push({
        propertyId: id, block, sourceInclusive: [start, end], nativeGaps: [anchor.start, anchor.end],
        sourceWords: coveredWords, reopenedWords, sourceMetadata: authored.metadata,
        reopenedMetadata: property.meta.authored.metadata, dateReading: readTeiDate(header),
      });
    }
    results.push({ copy, sourceSha256: sha256, nativeSha256: createHash('sha256').update(bytes).digest('hex'), comparisons });
    lease.close();
  }
  coldHost.close();
  console.log(JSON.stringify(results, null, 2));
} finally {
  await fs.rm(parent, { recursive: true, force: true });
}
