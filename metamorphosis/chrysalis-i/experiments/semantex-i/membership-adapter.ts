/** Observe the edition's authoritative membership. The adapter owns the
 * initial Map handoff and optional Cabinet qualification, not its row ordering.
 *
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) is the
 * mounted edition publishing its live membership and block-local addresses.
 */
import type { MentionSource } from '@metamorphosis/chrysalis-i1/edition';
import type { KnowledgeReader } from '../../mutable/knowledge-contracts.mts';
import { bindScopedObservation } from './scoped-primitives.ts';

type Groups = ReturnType<MentionSource['observe']>;

export type EditionMembershipUpdate =
  /** One authoritative live Map, available before any affected-key delivery. */
  | { kind: 'initial'; groups: Groups }
  /** Only actual affected keys from the source's ongoing projection. */
  | { kind: 'delta'; keys: readonly string[] }
  /** Exact Graph qualifier established for legacy references, with affected keys. */
  | { kind: 'qualified'; cabinet: string; keys: readonly string[] };

export interface EditionMembershipPort {
  /** Source-owned expiry is additionally applied at native observation. */
  source: Pick<MentionSource, 'observe'>;
  /** Optional, independently admitted qualifier for legacy lexical values. */
  reader?: Pick<KnowledgeReader, 'referenceCabinet' | 'lifetime'>;
  /** Qualification-only registration counter. */
  admitted?(scope: AbortSignal): void;
  /** Report admission errors while the owning instrument is live. */
  failed(error: unknown): void;
}

/** Establish the local snapshot synchronously, even with no Graph. During
 * synchronous reentrant admission buffer only the reported keys. A temporary
 * borrow establishes Cabinet identity through the existing edition operation. */
export function observeEditionMembership(
  { source, reader, admitted, failed }: EditionMembershipPort,
  receive: (update: EditionMembershipUpdate) => void,
  owner: AbortSignal,
): void {
  bindScopedObservation<EditionMembershipUpdate>(owner, undefined, (emit, scope) => {
    let pending: Set<string> | undefined = new Set();
    const groups = source.observe(keys => {
      if (pending) for (const key of keys) pending.add(key);
      else emit({ kind: 'delta', keys });
    }, scope);
    admitted?.(scope);
    emit({ kind: 'initial', groups });
    const initialChanges = pending;
    pending = undefined;
    if (initialChanges.size) emit({ kind: 'delta', keys: [...initialChanges] });

    if (!scope.aborted && reader?.referenceCabinet) {
      const eligibility = reader.lifetime ? AbortSignal.any([scope, reader.lifetime]) : scope;
      void reader.referenceCabinet(eligibility).then(cabinet => {
        if (eligibility.aborted) return;
        const qualification = new AbortController();
        const changes = new Set<string>();
        pending = changes;
        try {
          // The edition owns this once-per-source establishment. Its accepted
          // scope is independent of the local membership demand and Graph observer.
          source.observe(() => {}, AbortSignal.any([eligibility, qualification.signal]), cabinet);
        } finally {
          qualification.abort();
          pending = undefined;
        }
        if (!eligibility.aborted) emit({ kind: 'qualified', cabinet, keys: [...changes] });
      }).catch(error => {
        if (!eligibility.aborted) failed(error);
      });
    }
  }, receive);
}
