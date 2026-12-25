/** Focused IMP-I-019 controls on a real leased owner.
 * Glossary. [Revision](../../ontology/glossary.md#term-revision) counts owner changes.
 * [Text gap](../../ontology/glossary.md#term-text-gap) is a Block-local scalar boundary. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createResolver, memoryStorage, makeBlock, newDocument, relation } from '../application/index.mjs';
import { mediaServices } from '../media/convert.mjs';

/** Two independently editable Blocks let the last participant refuse a prepared edit. */
async function openFixture(authorize, wording = 'Leonardo') {
  const seed = newDocument(crypto.randomUUID(), wording);
  seed.blocks.push(makeBlock('other', 'core/text@1', { text: 'Leonardo' }));
  seed.relations.push(relation('second', 'owned', 'content', seed.owner, seed.owner, 'other', 1));
  return createResolver({ ...mediaServices(), storage: memoryStorage(), authorize }).create('Review.ink', { seed });
}

test('last placement, participant grant, expiry and stale revision refuse everything before one reversible installation', async () => {
  let denied = false, expire;
  const grants = [];
  const doc = await openFixture(({ action, target }) => {
    if (action === 'edit') {
      grants.push(target.id);
      if (target.id === 'other') { expire?.abort(); return !denied; }
    }
    return true;
  });
  const a = { block: 'text', start: 0, end: 3 }, b = { block: 'other', start: 0, end: 8 };
  const create = (last = b, revision = 0) => doc.semantics.createRangeProperties({
    type: 'core/bold@1', value: true, ranges: [a, { ...a, start: 3, end: 8 }, last],
  }, revision, expire?.signal);
  assert.equal(typeof doc.semantics.createRangeProperties, 'function');
  assert.throws(() => create({ ...b, end: 9 }));
  assert.throws(() => create(b, 1));
  denied = true;
  assert.throws(() => create(), /authority/);
  denied = false;
  expire = new AbortController();
  assert.throws(() => create(), /abort/i);
  expire = undefined;
  assert.equal(doc.revision, 0);
  assert.deepEqual(doc.semantics.properties(), []);
  const editor = doc.editor(doc.first);
  assert.equal(editor.dispatch({kind:'undo'}, 0).changed, false);
  grants.length = 0;
  const receipt = create();
  assert.deepEqual(grants, ['text', 'other']);
  assert.equal(receipt.revision, 1);
  const identities = () => receipt.properties.map(id => doc.semantics.authoredId(id));
  const ids = identities();
  assert.equal(new Set(ids).size, 3);
  assert.deepEqual(receipt.properties.map(id => doc.semantics.property(id).owner.block), ['text','text','other']);
  editor.dispatch({kind:'undo'}, 1);
  assert.deepEqual(doc.semantics.properties(), []);
  editor.dispatch({kind:'redo'}, 2);
  assert.deepEqual(identities(), ids);
  doc.close();
});
