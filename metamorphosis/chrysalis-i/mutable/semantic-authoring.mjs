/** Shared admission for LER and Scry Entity authoring. The reader verifies the
 * identity. Only the captured edition port can commit the Document operation.
 *
 * Glossary
 * [Entity](../../ontology/glossary.md#concept-entity) — Knowledge target of an authored reference.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Block-local boundary captured by the publisher.
 */
import { entityReferenceKey, isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';

/** Recheck the chosen record in the supplied reader. Capture its complete key
 * before I/O and refuse a missing, retired or substituted result. */
export async function resolveAuthoringEntity(knowledge, selected, signal) {
  signal.throwIfAborted();
  const { id, cabinet, target } = selected;
  const qualified = isCabinetKnowledgeTarget(target, 'entities') ? { ...target } : undefined;
  if ((cabinet || target) && !qualified) throw Error('The selected target lacks durable qualification.');
  let record;
  if (qualified) {
    const resolved = knowledge.resolveReferences
      ? (await knowledge.resolveReferences([qualified], signal))[0]
      : await knowledge.inspect?.('entities', qualified, signal);
    const candidate = resolved?.record;
    if (resolved?.status !== 'resolved' || !candidate ||
        entityReferenceKey(qualified) !== entityReferenceKey(candidate.target))
      throw Error('The selected Cabinet Knowledge target is unavailable.');
    record = candidate;
  } else {
    record = (await knowledge.resolve([id], signal)).get(id);
    if (record?.target || record?.cabinet) throw Error('Choose an explicitly qualified target.');
  }
  signal.throwIfAborted();
  if (!record || record.id !== id || record.deleted) throw Error('Entity is unavailable. Choose another target.');
  return record;
}

/** Confirm exactly one live selected range. A nonempty selection, its revision,
 * the originating surface and the mode must still agree after independent I/O. */
/* <site id="instruments.commit-confirmed-selection" contributes="assertion:SemanticSelectionCommitment assertion:LERSelectionAuthoring assertion:SemanticBrushLifetime" checks="assertion:FaithfulReferenceAuthorship"/> */
export async function linkCapturedSelection(knowledge, capture, target, lifetime, requireFocus) {
  if (!capture.selection || !capture.link || !capture.current?.(requireFocus)) return false;
  const confirmed = capture.selection;
  const record = await resolveAuthoringEntity(knowledge, target, lifetime);
  lifetime.throwIfAborted();
  if (!capture.current(requireFocus)) throw Error('The confirmed selection changed. Select text and try again.');
  capture.link(record, [confirmed]);
  capture.restore();
  return true;
}

/** Start a persistent series of explicit confirmations on the borrowed source.
 * Enter admits one request at a time. End detaches input and invalidates any
 * pending reader result. Pointer events never enter the writer. */
export function armSemanticBrush(source, knowledge, target, owner, ended, report) {
  const controller = new AbortController();
  const lifetime = AbortSignal.any([controller.signal, owner]);
  const retire = () => controller.abort();
  let pending = false;
  source.borrowInput({
    handle(key) {
      if (key.gesture === 'Escape') {
        retire();
        return 'consume';
      }
      if (key.gesture !== 'Enter') return 'delegate';
      if (key.repeat || pending || lifetime.aborted) return 'suppress';
      pending = true;
      // Capture synchronously on Enter, before other selection or focus events.
      try {
        const capture = source.capture(lifetime);
        void linkCapturedSelection(knowledge, capture, target, lifetime, true)
          .catch(error => { if (!lifetime.aborted) report(error); })
          .finally(() => { pending = false; });
      } catch (error) {
        pending = false;
        if (!lifetime.aborted) report(error);
      }
      return 'consume';
    },
    ended() {
      retire();
      ended();
    },
  }, lifetime);
  return retire;
}
