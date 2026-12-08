// @ts-check
// The resource and mount are deliberately captured separately. Every consumer
// uses the same revision, directed logical selection, and admission path.
/** @template T @param {T} value @returns {T} */
function freezeInput(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freezeInput(child);
    Object.freeze(value);
  }
  return value;
}
/** @type {typeof import('./index.mjs').captureInvocation} */
export const captureInvocation = function (resource, target, input, signal) {
  const expected = { epoch: resource.epoch, revision: resource.revision };
  const ref = Object.freeze({ ...target }),
    selection = freezeInput(structuredClone(input));
  function check() {
    if (resource.closed || signal.aborted) throw Error('Invoking occurrence closed');
    if (resource.epoch !== expected.epoch || resource.revision !== expected.revision)
      throw Error('Source changed. Reopen the interaction.');
  }
  /** @type {ReturnType<typeof captureInvocation>} */
  const captured = {
    ref,
    expected: Object.freeze(expected),
    discover(filters) {
      check();
      return resource.discover(ref, filters, selection);
    },
    invoke(key, args = {}, origin, preparation) {
      function current() {
        check();
        preparation?.throwIfAborted();
      }
      current();
      return resource.dispatch(ref, key, args, expected, origin, selection, current);
    },
  };
  return Object.freeze(captured);
};
