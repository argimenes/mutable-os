/** Synchronous Block deliveries for one Document writer. The writer opens the
 * publication after all participants and history are coherent and expires it
 * before releasing discarded history. Retaining a delta does not extend its
 * detail lookup lifetime.
 *
 * Glossary
 * [Document](../../ontology/glossary.md#concept-document) — Transaction owner.
 * [Delta](../../ontology/glossary.md#term-delta) — A committed Block-local change.
 */
import type { BlockAddress, Delta, Diagnostics, OwnerState, PropertyChange, Work } from '../sdk.ts';
import type { BlockEdit, Edit, TextState } from './document-edit.ts';

export class BlockPublication {
  /** Primary participant gets a direct slot on the ordinary single-Block typing path. */
  #publishing?: Delta<BlockAddress>;
  /** Allocated only for additional participating Blocks. */
  #participantDeltas?: Map<TextState, Delta<BlockAddress>>;
  /** Exceptional Mark changes indexed only on the first detail request for that delta. */
  #changesByPublication?: Map<Delta<BlockAddress>, Map<number, PropertyChange>>;
  /** Borrowed cumulative action and delivery counters. */
  #work: Work;
  /** Borrowed cumulative eligibility counters. */
  #detail: Diagnostics;

  constructor(work: Work, detail: Diagnostics) {
    this.#work = work;
    this.#detail = detail;
  }
  /** Read a Block's installed delta during synchronous delivery. */
  currentDeltaForBlock(state: TextState) {
    return this.#publishing?.target === state.ref
      ? this.#publishing
      : this.#participantDeltas?.get(state);
  }
  /** Resolve a local Mark at this revision only while its own Block is publishing. */
  /* <site id="publication.describe-local-mark" contributes="assertion:QualifiedChangeGranularity"/> */
  describePublishedMark(state: TextState, delta: Delta<BlockAddress>, id: number) {
    if (
      !delta ||
      (delta !== this.#publishing && delta !== this.#participantDeltas?.get(state)) ||
      delta.target !== state.ref
    ) {
      throw Error('outside target publication');
    }
    this.#changesByPublication ??= new Map();
    let changes = this.#changesByPublication.get(delta);
    if (!changes) {
      changes = new Map(
        delta.properties.map((change) => [
          'before' in change ? change.before.id : change.after.id,
          change,
        ]),
      );
      this.#changesByPublication.set(delta, changes);
    }
    return state.properties.describePropertyDuringPublication(id, delta.splice, changes.get(id), delta.splices);
  }
  /** Install every active participant's delta before the first listener can ask
   * for another Block's detail. Primary listeners precede additional participants.
   *
   * Pseudocode
   * Prepare an immutable change description for the primary Block and each active participant.
   * Make all descriptions available together, then notify the primary Block first.
   * Example: the listener for the left half of a split can inspect the right half’s
   *   change immediately, even before the right half’s listener is called.
   * The writer expires these lookups after synchronous publication.
   */
  publishBlockChanges(edit: Edit, baseRevision: number, metadata: OwnerState) {
    const { text } = edit;
    if (!text) return;
    const revision = metadata.revision;
    /** Capture this target's immutable publication before any observer may request another target's detail. */
    const makeDelta = (block: BlockEdit): Delta<BlockAddress> => {
      const { state, properties, splice, splices, headers } = block;
      this.#work.changedSegments += properties.length;
      if (!Object.isFrozen(properties)) {
        for (const change of properties) Object.freeze(change);
        Object.freeze(properties);
      }
      return Object.freeze({
        target: state.ref,
        baseRevision,
        revision,
        dirty: metadata.dirty,
        splice: splice && Object.freeze(splice),
        ...(splices && { splices: Object.freeze([Object.freeze(splices[0]), Object.freeze(splices[1])] as const) }),
        properties,
        ...(headers && { headers: Object.freeze(headers) }),
      });
    };
    const notifyBlock = (state: TextState, delta: Delta<BlockAddress>) => {
      this.#detail.eligibleBlockListeners += state.listeners.size;
      state.listeners.notifyEligibleListeners(
        delta,
        () => {
          this.#work.deliveries++;
        },
        () => {
          this.#work.listenerFailures++;
        },
      );
    };
    this.#publishing = makeDelta(text);
    if (edit.participants?.length) {
      this.#participantDeltas = new Map();
      for (const block of edit.participants) {
        if (block.state.lifetime === 'active')
          this.#participantDeltas.set(block.state, makeDelta(block));
      }
    }
    // Joint retirement can withdraw the primary source in this same turn.
    // Its lifetime closes through structure, as for any retired participant.
    if (text.state.lifetime === 'active') notifyBlock(text.state, this.#publishing);
    if (this.#participantDeltas)
      for (const [state, delta] of this.#participantDeltas) notifyBlock(state, delta);
  }
  /** End detail access for every target, including publications whose listeners threw. */
  expireBlockDetails() {
    this.#publishing = undefined;
    this.#participantDeltas = undefined;
    this.#changesByPublication = undefined;
  }
}
