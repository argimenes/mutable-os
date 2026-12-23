/** Discriminate an atomic two-seam native edit from replacing the interior or
 * separately publishing both insertions.
 * Glossary: [Text gap](../../ontology/glossary.md#term-text-gap) counts Block scalars.
 * [Cell](../../ontology/glossary.md#term-cell) identifies a surviving scalar in its projection.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, createRegistry, createCellProjection } from '@metamorphosis/chrysalis-i1';
import { TextBuffer } from '../core/text-buffer.ts';
import { installFoundation, refs, trialGraph, types } from '@metamorphosis/chrysalis-i1/foundation';

function trial(text) {
  const registry = createRegistry();
  installFoundation(registry);
  const runtime = createRuntime(registry, trialGraph(text));
  const editor = runtime.editor(refs.text);
  return { runtime, editor, dispatch: command => editor.dispatch(command, editor.revision) };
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


test('literal seam affinity and exact inverse preserve all four range policies', () => {
  const registry=createRegistry();
  installFoundation(registry);
  const policies=[];
  for(const includeStart of [false,true])for(const includeEnd of [false,true]){
    const key='test/surround-affinity-'+policies.length+'@1';
    const policy={key,label:'Surround affinity',includeStart,includeEnd};
    registry.install({annotations:[policy]});
    policies.push(policy);
  }
  const runtime=createRuntime(registry,trialGraph('abcdef'));
  const editor=runtime.editor(refs.text);
  for(const policy of policies) editor.dispatch({kind:'annotate',type:policy.key,start:1,end:5},editor.revision);
  const original=editor.marks();
  editor.dispatch({kind:'surroundRange',start:1,end:5,prefix:'[[',suffix:']]'},editor.revision);
  for(const policy of policies){
    const actual=editor.marks().find(mark=>mark.type===policy.key);
    assert.equal(actual.start,1+(policy.includeStart?0:2));
    assert.equal(actual.end,7+(policy.includeEnd?2:0));
  }
  editor.dispatch({kind:'undo'},editor.revision);
  assert.deepEqual(editor.marks(),original);
});

test('surround preparation refusal after staging publishes no partial change', t=>{
  const {editor,dispatch}=trial('a'.repeat(3000));
  const prepare=TextBuffer.prototype.prepareSurroundSplices;
  const initial=editor.read(),revision=editor.revision;
  let deliveries=0;
  editor.subscribe(()=>deliveries++);
  const failure=t.mock.method(TextBuffer.prototype,'prepareSurroundSplices',function(splices){
    prepare.call(this,splices);
    throw Error('Injected staged seam refusal');
  });
  assert.throws(()=>dispatch({kind:'surroundRange',start:5,end:2800,prefix:'[[',suffix:']]'}),/Injected/);
  assert.equal(deliveries,0);assert.equal(editor.read(),initial);assert.equal(editor.revision,revision);
  failure.mock.restore();
  dispatch({kind:'surroundRange',start:5,end:2800,prefix:'[[',suffix:']]'});
  assert.equal(deliveries,1);
});

test('same two seams repack only touched leaves as unrelated interior grows',()=>{
  const observations=[];
  for(const length of [5000,50000]){
    const {runtime,dispatch}=trial('a'.repeat(length));
    const before=runtime.diagnostics(),work=runtime.work();
    dispatch({kind:'surroundRange',start:11,end:length-11,prefix:'[[',suffix:']]'});
    const after=runtime.diagnostics();
    const observation={length,chunksMade:after.chunksMade-before.chunksMade,unitsIndexed:after.unitsIndexed-before.unitsIndexed,
      directoryWrites:after.directoryWrites-before.directoryWrites,unitsJoined:after.unitsJoined-before.unitsJoined,
      segmentVisits:runtime.work().segmentVisits-work.segmentVisits};
    assert.equal(observation.unitsJoined,0);assert.equal(observation.segmentVisits,0);
    assert.ok(observation.unitsIndexed<=2052);assert.ok(observation.chunksMade<=4);
    observations.push(observation);
  }
  console.log('surround affected-work',JSON.stringify(observations));
});
