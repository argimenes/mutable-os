/** Ordinary scoped read-side adapters called by generated declaration factories.
 * Graph owns the permission and record. Solid owns local status and dependencies.
 *
 * Glossary. [Lifetime-scoped observation](../../../ontology/glossary.md#concept-lifetime-scoped-observation)
 * qualifies callback entry according to the instrument's current owner.
 */
import { createMemo, createSignal, type Accessor } from 'solid-js';
import { entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import type { KnowledgeInspection, KnowledgeReader, KnowledgeTarget } from '../../mutable/knowledge-contracts.mts';
import { bindScopedObservation, bindScopedRead, type ReadState } from './scoped-primitives.ts';

export type KnowledgeCommit = Parameters<Parameters<KnowledgeReader['observe']>[0]>[0];

export interface DeclarationContext {
  /** Host instrument/source lifetime nested under the Solid disposer. */ signal: AbortSignal;
  /** Explicit admitted Graph reader. */ ports: { knowledgeReader: KnowledgeReader };
  /** Explicit catalogue endpoints for invalidation and latest selected read. */
  controller: {
    /** Accept a notice under the live owner. */ inspectionChanged(event: KnowledgeCommit): void;
    /** Get detached current exact intent. */ inspectionIntent: Accessor<{ target: string | KnowledgeTarget } | undefined>;
  };
}

/** Observe native Graph commits for one owner and this independently admitted reader. */
export function observeKnowledgeChanges(reader: KnowledgeReader, receive: (event: KnowledgeCommit) => void, owner: AbortSignal) {
  bindScopedObservation(owner, reader.lifetime, (emit, scope) => reader.observe(emit, scope), receive);
}

/** Read the selected exact target through Graph. Transport outcomes remain
 * structured until the instrument's presentation chooses its wording. */
/* <site id="semantex.read-latest-exact-record" contributes="assertion:KnowledgeObserverEligibility assertion:GraphGenerationScopedReadCoherence"/> */
export function bindExactKnowledgeInspection(
  reader: KnowledgeReader,
  selected: DeclarationContext['controller']['inspectionIntent'],
  owner: AbortSignal,
) {
  const inspect = reader.inspect?.bind(reader);
  const port = inspect && reader.lifetime
    ? { lifetime: reader.lifetime, read: (intent: { target: string | KnowledgeTarget }, request: AbortSignal) =>
        inspect('entities', intent.target, request) }
    : undefined;
  return bindScopedRead(selected, port, owner);
}

/** Preserve the historical II-A StatusRegion binding. Current results are
 * withdrawn synchronously on retirement of the exact admitted reader. */
export function readLatestExactRecord(
  reader: KnowledgeReader,
  selected: DeclarationContext['controller']['inspectionIntent'],
  owner: AbortSignal,
): Accessor<string> {
  const state = bindExactKnowledgeInspection(reader, selected, owner);
  return () => describeEntityInspection(state());
}

function describeEntityInspection(state: ReadState<KnowledgeInspection>): string {
  switch (state.kind) {
    case 'idle': return 'No exact Entity selected';
    case 'pending': return 'Reading Entity…';
    case 'retired': return 'Entity reader retired';
    case 'unavailable': return 'Entity inspection unavailable';
    case 'changed': return 'Record changed during inspection. Select it again.';
    case 'refused':
    case 'failed': return state.diagnostic;
    case 'resolved': {
      const { status, record } = state.value;
      if (status === 'resolved' && record) return 'Current Entity · ' + record.name;
      if (status === 'retired') return 'Retired Entity · ' + (record?.name ?? '');
      return status === 'missing' ? 'Entity missing' : 'Entity inspection unavailable';
    }
  }
}

/** Invalidate a selected read only for a matching committed Entity. Other
 * instrument instances and unrelated notices do not restart this request. */
export function bindInspectionIntent(selected: Accessor<string | KnowledgeTarget | undefined>) {
  const [version, advance] = createSignal(0);
  const inspectionIntent = createMemo(() => {
    const target = selected();
    version();
    return target ? { target } : undefined;
  });
  return {
    inspectionIntent,
    inspectionChanged(event: KnowledgeCommit) {
      const target = selected();
      if (event.kind !== 'entities' || !target) return;
      if (typeof target === 'string' ? event.id === target :
        !!event.target && entityReferenceKey(event.target) === entityReferenceKey(target))
        advance(previous => previous + 1);
    },
  };
}
