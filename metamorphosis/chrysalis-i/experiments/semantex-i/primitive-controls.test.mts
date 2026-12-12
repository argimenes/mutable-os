/** Independent retirement controls at the generated adapters' shared boundary.
 * Glossary. [Qualification](../../../ontology/glossary.md#term-qualification)
 * uses an observer that can outlive its owner during admission.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { createRoot, createSignal } from 'solid-js';
import { observeKnowledgeChanges, readLatestExactRecord, type KnowledgeCommit } from './primitive-adapters.ts';
import type { KnowledgeReader, KnowledgeInspection } from '../../mutable/knowledge-contracts.mts';

test('a registration that returns after reentrant retirement is withdrawn exactly once', () => {
  const owner = new AbortController();
  let stopped = 0;
  let received = 0;
  let deliver: ((commit: KnowledgeCommit) => void) | undefined;
  const port = {
    observe(callback: (commit: KnowledgeCommit) => void) {
      deliver = callback;
      owner.abort();
      return () => { stopped++; };
    },
  } as KnowledgeReader;
  createRoot(dispose => {
    observeKnowledgeChanges(port, () => { received++; }, owner.signal);
    deliver?.({ kind: 'entities', id: 'historical' });
    assert.equal(received, 0);
    assert.equal(stopped, 1);
    dispose();
    assert.equal(stopped, 1);
  });
});

test('uncooperative old results are unable to replace a newer read or a retired owner', async () => {
  const owner = new AbortController();
  const results = new Map<string, ReturnType<typeof Promise.withResolvers<KnowledgeInspection>>>();
  const readerScope = new AbortController();
  const reader = {
    lifetime: readerScope.signal,
    inspect(_family, target) {
      const result = Promise.withResolvers<KnowledgeInspection>();
      results.set(String(target), result);
      return result.promise;
    },
  } as KnowledgeReader;
  const holder = createRoot(dispose => {
    const [selected, select] = createSignal({ target: 'older' });
    return { dispose, select, status: readLatestExactRecord(reader, selected, owner.signal) };
  });
  holder.select({ target: 'newer' });
  results.get('newer')!.resolve({ status: 'resolved', record: { id: 'newer', name: 'newer' } });
  await setImmediate();
  results.get('older')!.resolve({ status: 'resolved', record: { id: 'older', name: 'older' } });
  await setImmediate();
  assert.equal(holder.status(), 'Current Entity · newer');
  holder.select({ target: 'closed' });
  readerScope.abort();
  assert.equal(holder.status(), 'Entity reader retired');
  results.get('closed')!.resolve({ status: 'resolved', record: { id: 'closed', name: 'closed' } });
  await setImmediate();
  assert.equal(holder.status(), 'Entity reader retired');
  holder.dispose();
});


test('reselecting the same exact intent cannot make its first request current again', async () => {
  const provider = new AbortController();
  const pending: ReturnType<typeof Promise.withResolvers<KnowledgeInspection>>[] = [];
  const reader: KnowledgeReader = {
    async resolve() { return new Map(); },
    async search() { return { rows: [] }; },
    observe() { return () => {}; },
    lifetime: provider.signal,
    inspect() {
      const request = Promise.withResolvers<KnowledgeInspection>();
      pending.push(request);
      return request.promise;
    },
  };
  const original = { target: 'same-record' };
  const holder = createRoot(dispose => {
    const [selected, select] = createSignal(original);
    return { dispose, select, status: readLatestExactRecord(reader, selected, new AbortController().signal) };
  });
  holder.select({ target: 'other-record' });
  holder.select(original);
  pending[2].resolve({ status: 'resolved', record: { id: 'same-record', name: 'New read' } });
  await setImmediate();
  pending[0].resolve({ status: 'resolved', record: { id: 'same-record', name: 'Stale read' } });
  pending[1].resolve({ status: 'missing' });
  await setImmediate();
  assert.equal(holder.status(), 'Current Entity · New read');
  holder.dispose();
});
