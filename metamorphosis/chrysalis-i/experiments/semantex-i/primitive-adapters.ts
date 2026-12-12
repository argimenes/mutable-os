/** Ordinary scoped read-side adapters called by generated declaration factories.
 * Graph owns the permission and record. Solid owns local status and dependencies.
 *
 * Glossary. [Lifetime-scoped observation](../../../ontology/glossary.md#concept-lifetime-scoped-observation)
 * qualifies callback entry according to the instrument's current owner.
 */
import { createEffect, createMemo, createSignal, on, onCleanup, type Accessor } from 'solid-js';
import { entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import type { KnowledgeReader, KnowledgeTarget } from '../../mutable/knowledge-contracts.mts';
import { latestQuery, observeKnowledgeCommits } from '../../mutable/ui.mjs';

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

/** Tie one registered observer to the host and its current Solid owner.
 * Withdrawal during synchronous admission cannot retain a registration. */
export function observeKnowledgeChanges(reader: KnowledgeReader, receive: (event: KnowledgeCommit) => void, owner: AbortSignal) {
  const local = new AbortController();
  const scope = AbortSignal.any([local.signal, owner]);
  onCleanup(() => local.abort());
  if (scope.aborted) return;
  observeKnowledgeCommits(reader, (event: KnowledgeCommit) => {
    if (!scope.aborted) receive(event);
  }, scope);
}

/** Deliver only the latest exact inspection in this instrument. A new intent
 * cancels the existing request even when it clears selection entirely.
 */
/* <site id="semantex.read-latest-exact-record" contributes="assertion:KnowledgeObserverEligibility assertion:GraphGenerationScopedReadCoherence"/> */
export function readLatestExactRecord(
  reader: KnowledgeReader,
  selected: DeclarationContext['controller']['inspectionIntent'],
  owner: AbortSignal,
): Accessor<string> {
  const local = new AbortController();
  const scope = AbortSignal.any([local.signal, owner]);
  const [status, setStatus] = createSignal('No exact Entity selected');
  const readLatest = latestQuery(scope);
  onCleanup(() => local.abort());
  createEffect(on(selected, intent => {
    if (scope.aborted) return;
    setStatus(intent ? 'Reading Entity…' : 'No exact Entity selected');
    void readLatest(async (request: AbortSignal) => {
      if (!intent) return 'No exact Entity selected';
      if (!reader.inspect) return 'Entity inspection unavailable';
      try {
        const result = await reader.inspect('entities', intent.target, request);
        if (result.status === 'resolved' && result.record) return 'Current Entity · ' + result.record.name;
        if (result.status === 'retired') return 'Retired Entity · ' + (result.record?.name ?? '');
        if (result.status === 'missing') return 'Entity missing';
        return 'Entity inspection unavailable';
      } catch (error) {
        if ((error as { code?: string })?.code === 'changed') return 'Record changed during inspection. Select it again.';
        return 'Entity inspection unavailable';
      }
    }, setStatus);
  }));
  return status;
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
