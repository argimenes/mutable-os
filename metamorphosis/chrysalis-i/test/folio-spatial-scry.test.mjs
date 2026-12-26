/** Direct Link admission with a controlled owner and detached native inspections.
 * Glossary. [Segment](../../ontology/glossary.md#term-segment) denotes one part
 * of an authored Property. Scalar gaps here are relative to Block T. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { cabinetKnowledgeTarget } from '../media/knowledge-reference.mjs';
import { editionProperties } from '../media/vocabulary.mjs';
import { requireDirectLink } from '../mutable/providers/folio-link.mjs';

test('Only current Folio consent can install a Link, and only a whole duplicate suppresses it', () => {
  const cabinet = randomUUID();
  const target = cabinetKnowledgeTarget(cabinet, 'entities', randomUUID());
  const anchor = { kind:'range', start:48, end:56 };
  const segment = { block:'T', anchor };
  const header = { property:3, type:editionProperties.entityReference, value:target };
  let editable = false, queries = 0;
  let inspection = { kind:'single', segment };
  const folio = { epoch:'A', revision:1, semantics:{
    query(block, query) {
      queries++;
      assert.equal(block,'T');
      assert.deepEqual(query,{kind:'intersect',start:48,end:56});
      return [{header,segment}];
    },
    inspectPropertyExtents(id, rev) {
      assert.equal(id,3);
      assert.equal(rev,1);
      return inspection;
    },
  }};
  const flint = { ...folio, epoch:'B' };
  const capture = { lease:folio, epoch:'A', revision:1, block:'T', passage:anchor,
    canEdit:()=>editable, current:()=>true };
  const check = (suppress=true)=>requireDirectLink(capture,target,suppress);
  assert.throws(()=>check(false),/Read only/);
  editable = true;
  flint.revision++;
  check(false);
  assert.equal(queries,0);
  assert.throws(()=>check(),/Already linked/);
  inspection = {kind:'multiple',count:2};
  check();
  inspection = {kind:'single',segment};
  anchor.start--;
  capture.passage = {start:48,end:56};
  check();
  anchor.start++;
  header.value = cabinetKnowledgeTarget(cabinet,'entities',randomUUID());
  check();
  header.value = 'unknown';
  assert.throws(()=>check(),/Cannot determine/);
  check(false);
  folio.revision++;
  assert.throws(()=>check(false),/changed/);
  assert.equal(queries,5);
});
