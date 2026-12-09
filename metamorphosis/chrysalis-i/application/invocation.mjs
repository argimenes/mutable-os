// @ts-check
/**
 * Capture the source of a menu, keyboard command or semantic lookup at invocation time. A
 * capture borrows an occurrence lifetime and lease, owns a detached selection and retains
 * the exact Document epoch and revision to revalidate later.
 *
 * Glossary
 * Invocation — versioned command request captured for one occurrence.
 * Occurrence — a mounted presentation identified by its lifetime signal.
 * Directed selection — anchor and head scalar gaps in the target Block.
 * Preparation lifetime — optional expiry of a lookup result.
 */
// The resource and mount are deliberately captured separately. Every consumer
// uses the same revision, directed logical selection, and admission path.
/** @template T @param {T} value @returns {T} */
function freezeInput(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) {
      freezeInput(child);
    }
    Object.freeze(value);
  }
  return value;
}
/** Freeze a detached source selection and version. Discovery and dispatch both expire when
 * the occurrence closes or the owner changes.
 * @type {typeof import('./index.mjs').captureInvocation} */
export const captureInvocation = function (resource, target, input, signal) {
  const expected = { epoch: resource.epoch, revision: resource.revision };
  const targetRef = Object.freeze({ ...target });
  const capturedInput = freezeInput(structuredClone(input));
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
  /** @type {ReturnType<typeof captureInvocation>} */
  const captured = {
    ref: targetRef,
    expected: Object.freeze(expected),
    discover(filters) {
      requireCurrentSource();
      return resource.discover(targetRef, filters, capturedInput);
    },
    /** Combine the retained source version with an optional asynchronous preparation lifetime.
     * Repeat the same check at writer admission to catch expiry during provider callbacks. */
    invoke(key, args = {}, origin, preparation) {
      /** Combine invocation lifetime with optional provider-result lifetime and pass the same
       * check to the writer boundary. */
      function requireCurrentPreparation() {
        requireCurrentSource();
        preparation?.throwIfAborted();
      }
      requireCurrentPreparation();
      return resource.dispatch(
        targetRef,
        key,
        args,
        expected,
        origin,
        capturedInput,
        requireCurrentPreparation,
      );
    },
  };
  return Object.freeze(captured);
};
