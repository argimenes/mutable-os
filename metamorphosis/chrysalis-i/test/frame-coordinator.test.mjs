/**
 * Drive the frame coordinator with a controllable host clock. A native request,
 * a delivered callback and a phase operation are three distinct observations.
 *
 * Glossary
 * [Frame](../../ontology/glossary.md#term-animation-frame) — a host delivery with one ordered pass over three phases.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted consumer group with its own lifetime.
 * [Publication](../../ontology/glossary.md#term-publication) — synchronous notification through an owner's channel.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRuntime, createRegistry } from '@metamorphosis/chrysalis-i1';
import { refs, trialGraph, installFoundation } from '@metamorphosis/chrysalis-i1/foundation';
import { createFrameCoordinator } from '../html/frame-coordinator.ts';
import { Channel } from '../shared/publication.ts';

const phases = ['layout', 'measure', 'paint'];
const noop = () => {};

/** Capture exactly the requests pending at entry to advance(). New requests
 * during delivery remain pending until the next explicit clock advance. */
function createManualFrameClock() {
  let requests = 0;
  const pending = new Map();
  return {
    request(callback) {
      pending.set(++requests, callback);
      return requests;
    },
    cancel(handle) {
      pending.delete(handle);
    },
    advance() {
      const eligible = [...pending.keys()];
      for (const handle of eligible) {
        const callback = pending.get(handle);
        pending.delete(handle);
        callback?.();
      }
    },
    firstCallback: () => pending.values().next().value,
    pending: () => pending.size,
    requests: () => requests,
  };
}

test('two publication channels and 32 independent subscribers retain every damage value while sharing one ordered frame', (t) => {
  // The independent control already coalesces notifications within each subscriber.
  // Both versions execute the same number of callbacks and consume the same payload.
  function exercise(coordinated) {
    const clock = createManualFrameClock();
    const shared = createFrameCoordinator(clock).scope();
    const channels = [new Channel(), new Channel()];
    const consumed = new Map();
    const trace = [];
    const subscribers = 32;
    for (let index = 0; index < subscribers; index++) {
      const scope = shared.reactions();
      const damage = new Set();
      const phase = phases[(index + 2) % phases.length];
      let requested = false;
      function consumeDamage() {
        trace.push(phase);
        consumed.set(index, [...damage]);
        damage.clear();
        requested = false;
      }
      for (const channel of channels) {
        channel.registerListener((value) => {
          damage.add(value);
          if (coordinated) scope.enqueue(phase, damage, consumeDamage);
          else if (!requested) {
            clock.request(consumeDamage);
            requested = true;
          }
        });
      }
    }
    for (let value = 0; value < 8; value++) {
      channels[value % 2].notifyEligibleListeners(value, noop, assert.fail);
    }
    assert.equal(consumed.size, 0);
    assert.equal(clock.pending(), coordinated ? 1 : subscribers);
    clock.advance();
    assert.equal(consumed.size, subscribers);
    for (const values of consumed.values()) assert.deepEqual(values, [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.equal(clock.pending(), 0);
    const work = shared.work();
    shared.dispose();
    return { callbacks: trace.length, requests: clock.requests(), trace, work };
  }
  const independent = exercise(false);
  const coordinated = exercise(true);
  assert.equal(coordinated.callbacks, independent.callbacks);
  assert.notDeepEqual(independent.trace, coordinated.trace);
  assert.deepEqual(
    coordinated.trace,
    phases.flatMap((phase) => coordinated.trace.filter((item) => item === phase)),
  );
  assert.deepEqual(coordinated.work, {
    reactionsSubmitted: 256,
    reactionsCoalesced: 224,
    reactionsExecuted: 32,
    reactionsCancelled: 0,
    framesScheduled: 1,
    framesFlushed: 1,
    layoutOperations: 11,
    measureOperations: 10,
    paintOperations: 11,
    deferredToNextCadence: 0,
    synchronousReconciliations: 0,
    failedReactions: 0,
    pending: 0,
  });
  t.diagnostic(
    JSON.stringify({
      independentHostRequests: independent.requests,
      coordinatedHostRequests: coordinated.requests,
      independentCallbacks: independent.callbacks,
      coordinatedWork: coordinated.work,
    }),
  );
});

test('an offer during each phase runs this cadence only when the target phase is strictly later', () => {
  const clock = createManualFrameClock();
  const scope = createFrameCoordinator(clock).scope();
  const trace = [];
  for (const source of phases) {
    scope.enqueue(source, {}, () => {
      assert.equal(scope.phase(), source);
      trace.push(source);
      for (const target of phases) {
        scope.enqueue(target, {}, () => {
          assert.equal(scope.phase(), target);
          trace.push(source + ' to ' + target);
        });
      }
    });
  }
  clock.advance();
  assert.deepEqual(trace, [
    'layout',
    'measure',
    'layout to measure',
    'paint',
    'layout to paint',
    'measure to paint',
  ]);
  assert.equal(scope.phase(), 'idle');
  assert.equal(scope.work().pending, 6);
  assert.equal(scope.work().deferredToNextCadence, 6);
  assert.equal(clock.pending(), 1);
  trace.length = 0;
  clock.advance();
  assert.deepEqual(trace, [
    'layout to layout',
    'measure to layout',
    'paint to layout',
    'measure to measure',
    'paint to measure',
    'paint to paint',
  ]);
  assert.equal(clock.requests(), 2);
  assert.equal(scope.work().pending, 0);
  assert.equal(clock.pending(), 0);
});

test('key identity is private to each scope and phase; superseding captured current-phase work retires it immediately', () => {
  const clock = createManualFrameClock();
  const shared = createFrameCoordinator(clock);
  const owner = shared.scope();
  const peer = shared.scope();
  const key = {};
  const trace = [];
  owner.enqueue('measure', {}, () => {
    owner.enqueue('measure', key, () => trace.push('replacement'));
  });
  owner.enqueue('measure', key, () => trace.push('retired'));
  owner.enqueue('paint', key, () => trace.push('paint'));
  peer.enqueue('measure', key, () => trace.push('peer'));
  clock.advance();
  assert.deepEqual(trace, ['peer', 'paint']);
  clock.advance();
  assert.deepEqual(trace, ['peer', 'paint', 'replacement']);
  assert.equal(owner.work().reactionsCoalesced, 1);
  assert.equal(clock.pending(), 0);
});

test('provider withdrawal, rebinding, cancellation and occurrence retirement spare live siblings during a flush', () => {
  const clock = createManualFrameClock();
  const host = createFrameCoordinator(clock);
  const oldOccurrence = host.scope();
  const liveOccurrence = host.scope();
  const retiredBinding = oldOccurrence.reactions();
  const provider = liveOccurrence.reactions();
  const key = {};
  const trace = [];
  retiredBinding.enqueue('paint', key, () => trace.push('old binding'));
  const retiredHostCallback = clock.firstCallback();
  oldOccurrence.dispose();
  assert.equal(clock.pending(), 0);
  const freshBinding = liveOccurrence.reactions();
  provider.enqueue('measure', key, () => trace.push('withdrawn provider'));
  freshBinding.enqueue('layout', key, () => {
    trace.push('replacement');
    provider.dispose();
    freshBinding.cancel('paint', key);
    freshBinding.cancel('paint', key);
    provider.reactions().enqueue('paint', {}, () => trace.push('late registration'));
  });
  freshBinding.enqueue('paint', key, () => trace.push('cancelled'));
  liveOccurrence.enqueue('paint', key, () => trace.push('peer'));
  retiredHostCallback();
  assert.deepEqual(trace, []);
  clock.advance();
  assert.deepEqual(trace, ['replacement', 'peer']);
  assert.equal(liveOccurrence.work().reactionsCancelled, 3);
  assert.equal(liveOccurrence.work().framesFlushed, 1);
  assert.equal(clock.pending(), 0);
  liveOccurrence.dispose();
});

test('a throwing subscriber retires its dependent work before reporting; a throwing diagnostic leaves siblings eligible', () => {
  const clock = createManualFrameClock();
  const host = createFrameCoordinator(clock).scope();
  const trace = [];
  const damaged = host.reactions((reason) => {
    trace.push(reason.message);
    damaged.enqueue('paint', {}, () => trace.push('revived parent'));
    dependent.enqueue('paint', {}, () => trace.push('revived child'));
    throw Error('failed diagnostic');
  });
  const dependent = damaged.reactions();
  for (const phase of phases) dependent.enqueue(phase, {}, () => trace.push('dependent ' + phase));
  damaged.enqueue('layout', {}, () => {
    throw Error('failed subscriber');
  });
  damaged.enqueue('measure', {}, () => trace.push('invalid geometry'));
  host.reactions().enqueue('paint', {}, () => trace.push('unrelated paint'));
  clock.advance();
  assert.deepEqual(trace, ['dependent layout', 'failed subscriber', 'unrelated paint']);
  assert.equal(host.work().failedReactions, 1);
  assert.equal(host.work().reactionsCancelled, 3);
  assert.equal(host.work().pending, 0);
  assert.equal(clock.pending(), 0);
});

test('synchronous reconciliation takes only the requested pending layout and cannot reenter or force another consumer', () => {
  const clock = createManualFrameClock();
  const owner = createFrameCoordinator(clock).scope();
  const peer = owner.reactions();
  const exact = {};
  const unrelated = {};
  const trace = [];
  owner.enqueue('layout', exact, () => {
    trace.push(owner.phase());
    assert.equal(owner.reconcileLayout(unrelated), false);
    assert.equal(peer.reconcileLayout(exact), false);
    owner.enqueue('measure', exact, () => trace.push('measure'));
  });
  owner.enqueue('layout', unrelated, () => trace.push('other layout'));
  peer.enqueue('layout', exact, () => trace.push('other scope'));
  assert.equal(owner.reconcileLayout({}), false);
  assert.equal(owner.reconcileLayout(exact), true);
  assert.equal(owner.reconcileLayout(exact), false);
  assert.deepEqual(trace, ['layout']);
  assert.equal(owner.phase(), 'idle');
  assert.equal(owner.work().synchronousReconciliations, 1);
  clock.advance();
  assert.deepEqual(trace, ['layout', 'other layout', 'other scope', 'measure']);
  assert.equal(clock.pending(), 0);
});

test('ordinary headless edits publish immediately without requesting a presentation frame', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame');
  let requests = 0;
  Object.defineProperty(globalThis, 'requestAnimationFrame', {
    configurable: true,
    value: () => ++requests,
  });
  try {
    const registry = createRegistry();
    installFoundation(registry);
    const runtime = createRuntime(registry, trialGraph('a'));
    const owner = runtime.documentAuthority(refs.text);
    const snapshots = [];
    const editor = runtime.editor(refs.text);
    owner.subscribeOwner('revision', () => snapshots.push([owner.revision, editor.read()]));
    editor.dispatch({ kind: 'replace', start: 0, end: 1, text: 'b' }, 0);
    assert.deepEqual(snapshots, [[1, 'b']]);
    assert.equal(owner.dirty, true);
    owner.replay('undo', owner.revision);
    assert.deepEqual(snapshots, [
      [1, 'b'],
      [2, 'a'],
    ]);
    runtime.dispose();
    assert.equal(requests, 0);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'requestAnimationFrame', previous);
    else delete globalThis.requestAnimationFrame;
  }
});
