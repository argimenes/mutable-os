/** Scope a native editor to one active borrow or mounted occurrence.
 * Glossary. [Occurrence](../../ontology/glossary.md#term-occurrence) means
 * one presentation. [Text gaps](../../ontology/glossary.md#term-text-gap)
 * count preceding Unicode scalars from this Text's start. */
import type { BlockAddress, Editor, WriterPrimitive } from '../sdk.ts';

// A captured command or subscription expires with its originating view.
// Read methods expose immutable values from the resident owner.
/** Wrap a canonical text editor for one occurrence. Every read and dispatch checks the mount lifetime, and subscriptions release automatically when the occurrence closes. */
export function createOccurrenceEditorPort<Address extends BlockAddress>(
  editor: Editor<Address>,
  requireMounted: () => void,
  onClose: (cleanup: () => void) => () => void,
  invalidateSurface: (reason: unknown) => void,
  dispose: () => void,
  // A closed profile receives the original request and returns its admitted data.
  readOnly: boolean | ((command: WriterPrimitive) => WriterPrimitive) = false,
): Editor<Address> {
  /** Run the provider failure hook and invalidate this surface even if the hook throws. */
  function onProjectionFailure(handler?: (reason: unknown) => void) {
    return (reason: unknown) => {
      try {
        handler?.(reason);
      } finally {
        invalidateSurface(reason);
      }
    };
  }
  /** A closed writer invalidates all access through this occurrence. Run the caller hook before
   * disposing, even when the hook throws. */
  function onOwnerClosed(handler?: () => void) {
    return () => {
      try {
        handler?.();
      } finally {
        dispose();
      }
    };
  }
  /** Attach a writer unsubscribe callback to this occurrence and allow the consumer to
   * release it early. */
  function trackOccurrenceSubscription(unsubscribeFromWriter: () => void) {
    const unregisterCleanup = onClose(unsubscribeFromWriter);
    return () => {
      unregisterCleanup();
      unsubscribeFromWriter();
    };
  }
  return Object.freeze<Editor<Address>>({
    target: editor.target,
    get publishing() {
      requireMounted();
      return editor.publishing;
    },
    get revision() {
      requireMounted();
      return editor.revision;
    },
    get dirty() {
      requireMounted();
      return editor.dirty;
    },
    get length() {
      requireMounted();
      return editor.length;
    },
    readRange(a, b) {
      requireMounted();
      return editor.readRange(a, b);
    },
    read() {
      requireMounted();
      return editor.read();
    },
    mark(id, revision) {
      requireMounted();
      return editor.mark(id, revision);
    },
    detail(delta, id) {
      requireMounted();
      return editor.detail(delta, id);
    },
    boundaries(at) {
      requireMounted();
      return editor.boundaries(at);
    },
    marks() {
      requireMounted();
      return editor.marks();
    },
    intersect(a, b) {
      requireMounted();
      return editor.intersect(a, b);
    },
    scalarAt(unit) {
      requireMounted();
      return editor.scalarAt(unit);
    },
    unitAt(gap) {
      requireMounted();
      return editor.unitAt(gap);
    },
    dispatch(cmd, base, origin, revalidate) {
      requireMounted();
      if (readOnly === true) throw Error('This occurrence is read-only');
      if (typeof readOnly === 'function') {
        // A spread here would erase unsupported non-enumerable fields.
        // Recheck the borrow after capture and again at the writer barrier.
        cmd = readOnly(cmd);
        requireMounted();
      }
      if (editor.target.owner !== null) return editor.dispatch(cmd, base, origin);
      return editor.dispatch(cmd, base, origin, () => {
        revalidate?.();
        requireMounted();
      });
    },
    subscribe(fn, closed, fail) {
      requireMounted();
      return trackOccurrenceSubscription(
        editor.subscribe(fn, onOwnerClosed(closed), onProjectionFailure(fail)),
      );
    },
    subscribeOwner(field, fn, closed, fail) {
      requireMounted();
      return trackOccurrenceSubscription(
        editor.subscribeOwner(field, fn, onOwnerClosed(closed), onProjectionFailure(fail)),
      );
    },
  });
}
