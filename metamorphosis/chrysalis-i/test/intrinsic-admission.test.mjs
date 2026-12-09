/**
 * Exercise provider-authored intrinsic defaults at the owner and read boundaries.
 * The same typed descriptor is also reconstructed independently from saved bytes.
 *
 * Glossary
 * [Admission](../../ontology/glossary.md#term-admission) — validate before a writer publishes.
 * [Block Property](../../ontology/glossary.md#term-block-property) — a whole-Block descriptor.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — a separate presentation of one source.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createRuntime,
  createRegistry,
  resolveBlockProperties,
  admitBlockProperties,
} from '@metamorphosis/chrysalis-i1';
import { refs, types, trialGraph, installFoundation } from '@metamorphosis/chrysalis-i1/foundation';
import { indexSavedTextBlocks, newDocument } from '@metamorphosis/chrysalis-i1/application';

const key = 'review/derived@1';
function installDerived(intrinsic) {
  const registry = createRegistry();
  installFoundation(registry);
  registry.install({
    blockProperties: [
      {
        key,
        group: 'derived',
        scopes: ['entity', 'occurrence'],
        appliesTo: ['standoff.text'],
        inherit: false,
        validateValue: (value) => typeof value === 'string',
        intrinsic,
      },
    ],
  });
  return registry;
}

test('invalid or throwing intrinsic refuses the authority atomically and rejects cold editions before any row write', async () => {
  const failures = [
    () => [{ type: types.fontSize, value: 0 }],
    () => {
      throw Error('provider exception');
    },
    () => [{ type: 'review/uninstalled@1', value: true }],
    () => ({ type: types.fontSize, value: 12 }),
  ];
  for (const intrinsic of failures) {
    const registry = installDerived(intrinsic);
    const runtime = createRuntime(registry, trialGraph('text'));
    const owner = runtime.documentAuthority(refs.text);
    let notices = 0;
    runtime.subscribeBlockProperties(refs.text, () => notices++);
    owner.subscribeOwner('revision', () => notices++);
    const set = () =>
      runtime.changeBlockProperty(refs.text, { kind: 'set', type: key, value: 'valid' }, 0);
    assert.throws(set);
    assert.deepEqual(
      [owner.revision, owner.dirty, owner.history.canUndo, notices],
      [0, false, false, 0],
    );
    assert.deepEqual(runtime.blockProperties(refs.text), []);
    assert.equal(runtime.editor(refs.text).read(), 'text');
    const descriptor = { id: 'subject', type: key, value: 'valid' };
    const graph = trialGraph('text');
    graph.blocks.find((row) => row.id === refs.text.id).properties = [descriptor];
    assert.throws(() => createRuntime(registry, graph));
    // This same definition at occurrence scope supplies only its explicit override.
    assert.deepEqual(
      admitBlockProperties(registry, ['standoff.text'], 'occurrence', [descriptor]),
      [descriptor],
    );
    const file = newDocument('saved', 'text');
    file.blocks.find((block) => block.id === 'text').properties = [{ ...descriptor, meta: {} }];
    let writes = 0;
    await assert.rejects(
      indexSavedTextBlocks(JSON.stringify(file), registry, {
        write: async () => {
          writes++;
        },
      }),
    );
    assert.equal(writes, 0);
    runtime.dispose();
  }
});

test('a late provider fault loses only its entire derived list; text edits and replay never run the provider', () => {
  let calls = 0;
  let invalid = false;
  const registry = installDerived(() => {
    calls++;
    return [
      { type: types.textColour, value: '#123456' },
      { type: types.fontSize, value: invalid ? 0 : 33 },
    ];
  });
  const runtime = createRuntime(registry, trialGraph('text'));
  const editor = runtime.editor(refs.text);
  const owner = runtime.documentAuthority(refs.text);
  const set = (type, value) =>
    runtime.changeBlockProperty(refs.text, { kind: 'set', type, value }, owner.revision);
  set(key, 'valid');
  set(types.heading, 2);
  set(types.fontSize, 16);
  const direct = runtime.blockProperties(refs.text);
  const read = (failures) =>
    resolveBlockProperties(registry, {
      target: refs.text,
      blockType: types.text,
      entity: direct,
      onIntrinsicFailure: (type, error) => {
        failures.push([type, String(error)]);
        throw Error('diagnostic also failed');
      },
    });
  const failures = [];
  assert.equal(read(failures).find((w) => w.group === 'size').value, 16);
  assert.deepEqual(failures, []);
  const before = calls;
  invalid = true;
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'x' }, owner.revision);
  for (const action of ['undo', 'undo', 'redo', 'redo']) owner.replay(action, owner.revision);
  assert.equal(calls, before);
  const winners = read(failures);
  assert.equal(winners.find((w) => w.type === key).value, 'valid');
  assert.equal(winners.find((w) => w.group === 'heading').value, 2);
  assert.equal(winners.find((w) => w.group === 'size').value, 16);
  assert.equal(
    winners.find((w) => w.group === 'foreground'),
    undefined,
  );
  assert.deepEqual(
    failures.map(([type]) => type),
    [key],
  );
  assert.equal(editor.read(), 'xtext');
  runtime.dispose();
});

test('replay and reading a retained admitted value survive subsequent schema failure', () => {
  const registry = createRegistry();
  installFoundation(registry);
  let broken = false;
  registry.install({
    blockProperties: [
      {
        key,
        group: 'derived',
        scopes: ['entity'],
        appliesTo: ['standoff.text'],
        inherit: false,
        validateValue(value) {
          if (broken) throw Error('broken schema');
          return typeof value === 'string';
        },
      },
    ],
  });
  const runtime = createRuntime(registry, trialGraph('retained text'));
  const owner = runtime.documentAuthority(refs.text);
  runtime.changeBlockProperty(refs.text, { kind: 'set', type: key, value: 'one' }, 0);
  runtime.changeBlockProperty(refs.text, { kind: 'set', type: key, value: 'two' }, 1);
  broken = true;
  for (const [direction, expected] of [
    ['undo', 'one'],
    ['redo', 'two'],
  ]) {
    owner.replay(direction, owner.revision);
    const winners = resolveBlockProperties(registry, {
      target: refs.text,
      blockType: types.text,
      entity: runtime.blockProperties(refs.text),
    });
    assert.equal(winners.find((item) => item.type === key).value, expected);
  }
  runtime.dispose();
});
