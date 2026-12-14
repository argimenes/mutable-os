# Cell coordinates · in-memory observation

Run from the repository root using the runtime at `50dd0656ad7d41b6b9a5f18cb63eeaa3b2de6416`. The observed environment was Node 22.12.0. The script constructs synthetic Documents, performs one in-memory edit, captures native bytes and reopens them. It uses no mounted browser, real Document or Cabinet and writes no files.

```sh
node --disable-warning=ExperimentalWarning --experimental-strip-types --input-type=module <<'JS'
import { createCellProjection, createRegistry } from './metamorphosis/chrysalis-i/index.ts';
import { installFoundation, types } from './metamorphosis/chrysalis-i/extensions/foundation.ts';
import { newDocument, parseFile } from './metamorphosis/chrysalis-i/application/profile.mts';
import { reconstruct } from './metamorphosis/chrysalis-i/application/document.mts';

const registry = createRegistry();
installFoundation(registry);
const open = (bytes) => reconstruct(registry, parseFile(bytes, 'document'), false);
const make = (text) => newDocument('cell-review', text);
for (const text of ['AB', 'éX', 'e\u0301X', '𝄞X', '👩\u200d💻X']) {
  const resident = open(JSON.stringify(make(text)));
  const editor = resident.runtime.editor(resident.first);
  const cells = createCellProjection(editor);
  const identities = Array.from({length: cells.length}, (_, i) => cells.at(i));
  const units = Array.from({length: editor.length + 1}, (_, gap) => editor.unitAt(gap));
  const scalarAtUtf16 = Array.from({length: text.length + 1}, (_, gap) => {
    try { return editor.scalarAt(gap); } catch { return null; }
  });
  console.log(JSON.stringify({text, cells: identities.length, units, scalarAtUtf16}));
  cells.dispose();
  resident.runtime.dispose();
}
const file = make('eX');
file.schema = 2;
file.standoff = [
  ['range', {kind: 'range', start: 0, end: 1}],
  ['before', {kind: 'point', at: 1, affinity: 'before'}],
  ['after', {kind: 'point', at: 1, affinity: 'after'}],
].map(([id, anchor], order) => ({
  id, order, owner: {kind: 'block', block: 'text'},
  type: id === 'range' ? types.red : types.blue, value: id, meta: {},
  segments: [{id: id + '-segment', order: 0, block: 'text', anchor}],
}));
const resident = open(JSON.stringify(file));
const editor = resident.runtime.editor(resident.first);
const cells = createCellProjection(editor);
const base = cells.at(0);
editor.dispatch({kind:'replace', start:1, end:1, text:'\u0301'}, resident.authority.revision);
const snapshot = resident.wire.capture().bytes;
const cold = open(snapshot);
console.log(JSON.stringify({
  text: editor.read(),
  baseCellSurvives: cells.at(0) === base,
  standoff: JSON.parse(snapshot).standoff.map(({id, segments:[segment]}) => [id, segment.id, segment.anchor]),
  sameWireOnReopen: cold.wire.capture().bytes === snapshot,
}));
cells.dispose();
cold.runtime.dispose();
resident.runtime.dispose();
JS
```

```text
{"text":"AB","cells":2,"units":[0,1,2],"scalarAtUtf16":[0,1,2]}
{"text":"éX","cells":2,"units":[0,1,2],"scalarAtUtf16":[0,1,2]}
{"text":"éX","cells":3,"units":[0,1,2,3],"scalarAtUtf16":[0,1,2,3]}
{"text":"𝄞X","cells":2,"units":[0,2,3],"scalarAtUtf16":[0,null,1,2]}
{"text":"👩‍💻X","cells":4,"units":[0,2,3,5,6],"scalarAtUtf16":[0,null,1,2,null,3,4]}
{"text":"éX","baseCellSurvives":true,"standoff":[["range","range-segment",{"kind":"range","start":0,"end":1}],["before","before-segment",{"kind":"point","at":1,"affinity":"before"}],["after","after-segment",{"kind":"point","at":2,"affinity":"after"}]],"sameWireOnReopen":true}
```

## Glossary

- [Cell projection](../../ontology/glossary.md#term-cell) — A disposable working view with one slot per scalar in the current Block.
- [UTF-16 unit](../../ontology/glossary.md#term-utf16-unit) — A JavaScript code unit. Here offsets start at the beginning of the observed Block.
- [Point affinity](../../ontology/glossary.md#term-affinity) — The side a point follows when text is inserted at its gap.
