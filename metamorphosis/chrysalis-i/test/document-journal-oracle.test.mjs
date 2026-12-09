/** Compare public Document replay and manual save acknowledgements with a bounded snapshot
 * oracle. Whole snapshots belong only to this small independent test.
 *
 * Glossary
 * [Content token](../../ontology/glossary.md#term-content-token) — Identity restored with a history entry, also captured by a manual save.
 * [Publication](../../ontology/glossary.md#term-publication) — Synchronous observation of installed, mutually consistent content.
 * [Ref](../../ontology/glossary.md#term-ref) — Owner-qualified Block identifier.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry, createRuntime } from '@metamorphosis/chrysalis-i1';
import { installFoundation, trialGraph, refs, types } from '@metamorphosis/chrysalis-i1/foundation';

test('mixed finite owner history agrees with an independent snapshot model across save, eviction, replay and branch replacement', () => {
  const registry = createRegistry();
  installFoundation(registry);
  const historyLimit = 4;
  const runtime = createRuntime(registry, trialGraph('🌱'), { historyLimit });
  const owner = runtime.documentAuthority(refs.document);
  const editor = runtime.editor(refs.text);
  let current = { token: 0, text: '🌱', children: [refs.text.id] };
  const undo = [];
  const redo = [];
  const captures = [];
  let savedToken = 0;
  let confirmedCapture = -1;
  let revision = 0;
  // Fixed seed and finite small state make a failed operation reproducible by step.
  let seed = 0xcd1a;
  const draws = new Set();
  function nextDraw() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed >>> 16;
  }
  function recordCommit(next) {
    undo.push({ before: current, after: next });
    if (undo.length > historyLimit) undo.shift();
    redo.length = 0;
    current = next;
    revision++;
  }
  try {
    for (let step = 0; step < 300; step++) {
      const choice = nextDraw() % 8;
      draws.add(choice);
      if (choice === 0 || choice === 1) {
        const scalar = step % 2 ? 'é' : '🌱';
        editor.dispatch({ kind: 'replace', start: editor.length, end: editor.length, text: scalar }, revision);
        recordCommit({ ...current, token: revision + 1, text: current.text + scalar });
      } else if (choice === 2) {
        const id = 'oracle-' + step;
        runtime.assemble(refs.document, {
          create: [{ id, type: types.text, text: id }],
          place: [{ child: id, parent: refs.document.id, role: 'content', index: current.children.length }],
        }, revision);
        recordCommit({ ...current, token: revision + 1, children: [...current.children, id] });
      } else if (choice === 3 && current.children.length > 1) {
        runtime.assemble(refs.document, { retire: [current.children.at(-1)], place: [] }, revision);
        recordCommit({ ...current, token: revision + 1, children: current.children.slice(0, -1) });
      } else if (choice === 4 || choice === 5) {
        const forward = choice === 5;
        const entry = (forward ? redo : undo).pop();
        assert.equal(owner.replay(forward ? 'redo' : 'undo', revision).changed, !!entry);
        if (entry) {
          (forward ? undo : redo).push(entry);
          current = forward ? entry.after : entry.before;
          revision++;
        }
      } else if (choice === 6) {
        captures.push({ token: current.token, confirm: owner.history.checkpoint() });
      } else if (choice === 7 && captures.length) {
        const captureIndex = nextDraw() % captures.length;
        captures[captureIndex].confirm();
        if (captureIndex > confirmedCapture) {
          confirmedCapture = captureIndex;
          savedToken = captures[captureIndex].token;
        }
      }
      const actual = [
        owner.revision, owner.dirty, owner.history.canUndo, owner.history.canRedo,
        owner.history.oldestUndoableRevision, editor.read(), runtime.targets(refs.document, 'content').map((ref) => ref.id),
      ];
      assert.deepEqual(actual, [
        revision, current.token !== savedToken, !!undo.length, !!redo.length,
        undo[0]?.after.token, current.text, current.children,
      ], 'snapshot mismatch at seeded step ' + step);
    }
    assert.equal(draws.size, 8);
  } finally {
    runtime.dispose();
  }
});
