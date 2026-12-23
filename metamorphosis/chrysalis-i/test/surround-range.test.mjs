/** Discriminate an atomic two-seam native edit from replacing the interior or
 * separately publishing both insertions.
 * Glossary: [Text gap](../../ontology/glossary.md#term-text-gap) counts Block scalars.
 * [Cell](../../ontology/glossary.md#term-cell) identifies a surviving scalar in its projection.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, createRegistry, createCellProjection } from '@metamorphosis/chrysalis-i1';
import { installFoundation, refs, trialGraph, types } from '@metamorphosis/chrysalis-i1/foundation';

function trial(text) {
  const registry = createRegistry();
  installFoundation(registry);
  const runtime = createRuntime(registry, trialGraph(text));
  const editor = runtime.editor(refs.text);
  return { editor, dispatch: command => editor.dispatch(command, editor.revision) };
}

for (const [label, text, start, end] of [
  ['same leaf','a😀bcdef',1,5],
  ['different leaves','a'.repeat(1200)+'😀'+ 'b'.repeat(1600),7,2010],
]) {
  test('surround preserves native interior and publishes one revision: '+label, () => {
    const {editor,dispatch}=trial(text);
    dispatch({kind:'annotate',start,end,type:types.red});
    const priorMark=editor.marks()[0];
    const cells=createCellProjection(editor);
    const interior=cells.at(start+1);
    const changes=[];
    editor.subscribe(delta=>changes.push({delta, text:editor.read(), detail:editor.detail(delta,priorMark.id)}));
    const before=editor.revision;
    const result=dispatch({kind:'surroundRange',start,end,prefix:'[[',suffix:']]'});
    const source=[...text];
    const expected=source.slice(0,start).join('')+'[['+source.slice(start,end).join('')+']]'+source.slice(end).join('');
    assert.equal(result.revision,before+1);
    assert.equal(changes.length,1);
    assert.equal(changes[0].text,expected);
    assert.equal(changes[0].delta.splices.length,2);
    assert.equal(cells.at(start+3),interior);
    assert.equal(editor.marks()[0].id,priorMark.id);
    assert.deepEqual(changes[0].detail.before,priorMark);
    dispatch({kind:'undo'});
    assert.equal(editor.read(),text);
    assert.deepEqual(editor.marks()[0],priorMark);
    assert.equal(cells.at(start+1),interior);
    dispatch({kind:'redo'});
    assert.equal(editor.read(),expected);
    assert.equal(cells.at(start+3),interior);
    assert.equal(changes.length,3);
    cells.dispose();
  });
}

test('coincident gaps use one splice and invalid preparation installs nothing', () => {
  const {editor,dispatch}=trial('ab');
  const changes=[];
  editor.subscribe(delta=>changes.push(delta));
  assert.throws(()=>dispatch({kind:'surroundRange',start:0,end:2,prefix:'(',suffix:'\ud800'}));
  assert.equal(editor.read(),'ab');
  assert.equal(changes.length,0);
  dispatch({kind:'surroundRange',start:1,end:1,prefix:'((',suffix:'))'});
  assert.equal(editor.read(),'a(())b');
  assert.equal(changes.length,1);
  assert.equal(changes[0].splice.inserted,'(())');
  dispatch({kind:'undo'});
  assert.equal(editor.read(),'ab');
});
