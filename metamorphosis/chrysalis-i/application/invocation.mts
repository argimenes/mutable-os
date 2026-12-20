/**
 * Capture the source of a menu, keyboard command or semantic lookup at invocation time. A
 * capture borrows an occurrence lifetime and lease, owns a detached selection and retains
 * the exact Document epoch and revision to revalidate later.
 *
 * Glossary
 * [Invocation](../../ontology/glossary.md#term-invocation) — versioned command request captured for one occurrence.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — a mounted presentation identified by its lifetime signal.
 * [Directed selection](../../ontology/glossary.md#concept-selection) — anchor and head scalar gaps in the target Block.
 * [Preparation lifetime](../../ontology/glossary.md#term-preparation-lifetime) — optional expiry of a lookup result.
 */
import type { Resource } from './resource-contracts.mts';
import type { DiscoveryQuery, InvocationInput } from './command-contracts.mts';
import type { EditOrigin, Ref } from '../sdk.ts';
// The resource and mount are deliberately captured separately. Every consumer
// uses the same revision, directed logical selection, and admission path.
/** Freeze the detached command input and its descendants so providers cannot change what the user selected.
 */
function freezeDetachedInputTree<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) {
      freezeDetachedInputTree(child);
    }
    Object.freeze(value);
  }
  return value;
}
/** Freeze a detached source selection and version. Discovery and dispatch both expire when
 * the occurrence closes or the owner changes.
 */
/* <site id="invocation.capture-contextual-target" contributes="assertion:ContextMenuInvocationIdentity"/> */
export function captureInvocation(
  resource: Resource,
  target: Ref,
  input: InvocationInput,
  signal: AbortSignal,
) {
  const expected = { epoch: resource.epoch, revision: resource.revision };
  const targetRef = Object.freeze({ ...target });
  const capturedInput = freezeDetachedInputTree(structuredClone(input));
  /** Refuse closed occurrence, expired lease or changed owner revision before discovery or
   * admission. */
  function requireCurrentSource() {
    if (resource.closed || signal.aborted) {
      throw Error('Invoking occurrence closed');
    }
    if (resource.epoch !== expected.epoch || resource.revision !== expected.revision) {
      throw Error('Source changed. Reopen the interaction.');
    }
  }
  const captured = {
    ref: targetRef,
    expected: Object.freeze(expected),
    /** Recheck this source and borrow one known executable generation, without discovery. */
    registration(key: string) {
      requireCurrentSource();
      return resource.commandRegistration?.(key);
    },
    discover(filters?: DiscoveryQuery) {
      requireCurrentSource();
      return resource.discover(targetRef, filters, capturedInput);
    },
    /** Execute a command for the captured target, input and owner version. An optional preparation signal expires asynchronous tool results.
     * Repeat the same check at writer admission to catch expiry during provider callbacks. */
    invoke(key: string, args: object = {}, origin?: EditOrigin, preparation?: AbortSignal) {
      requireCurrentSource();
      preparation?.throwIfAborted();
      // Closing either source invalidates this request even if the Document stays
      // live at the same revision. A separate tool can still target this occurrence.
      const lifetime = preparation ? AbortSignal.any([signal, preparation]) : signal;
      return resource.dispatch(
        targetRef,
        key,
        args,
        expected,
        origin,
        capturedInput,
        lifetime,
      );
    },
  };
  return Object.freeze(captured);
}
