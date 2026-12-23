/** Own the detached recovery outcomes of a Scry definition and admit explicit native Links.
 * The Map keeps one operation per durable Cabinet per Desktop session. The live panel owns all
 * source callbacks, intent, read interests and presentation. The ledger owns canonical outcomes.
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) is the scope of one recovery slot.
 * [Uncertain write](../../../ontology/glossary.md#term-uncertain-write) may already have committed. */
import { cabinetKnowledgeTarget, entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import type { KnowledgeReader, KnowledgeRecord, KnowledgeTarget } from '../knowledge-contracts.mts';
import { resolveAuthoringEntity } from '../semantic-authoring.mjs';

export interface ScryCreationRequest {
  /** Qualified Cabinet resolved through both the reader and creation capability. */
  readonly cabinet: string;
  /** New canonical Entity UUID, retained across equivalent retries. */
  readonly id: string;
  /** Immutable identity of the submitted logical operation. */
  readonly operationId: string;
  /** Expected absence is the only eligible Entity revision for this capability. */
  readonly expected: null;
  /** Opaque original participation used even when retry has a new current participation. */
  readonly origin: string;
  /** Independently authored plain canonical fields, captured once. */
  readonly name: string;
  readonly description?: string;
  /** Original complete-zero predicate evidence, present only for observed Inline creation. */
  readonly zeroObservation?: { readonly term: string; readonly proof: string };
}
export interface ScryEntityCreator {
  /** Resolve the durable Cabinet of the pinned acquisition before submission. */
  identify(): Promise<string>;
  /** Obtain the original participation before starting any potentially delayed submission. */
  captureOrigin(): string | undefined;
  /** Submit expected-absence Entity creation or retrieve its immutable equivalent receipt. */
  create(request: ScryCreationRequest, admission?: AbortSignal): Promise<KnowledgeRecord>;
}

/** Successful or incomplete operations can survive source retirement. Confirmed stores only
 * the exact returned qualified target, with the immutable request identifying the operation. */
type ScryCreation =
  | { readonly phase: 'pending'; readonly request: ScryCreationRequest }
  | { readonly phase: 'unconfirmed'; readonly request: ScryCreationRequest }
  | { readonly phase: 'confirmed'; readonly request: ScryCreationRequest; readonly target: KnowledgeTarget };

/** Verify today's exact Entity, then recheck this explicit intent before admitting one Mention.
 * Re-selecting A after B cannot renew A's previous intent. No source writer runs during the read. */
export async function confirmScryMention(input: {
  reader: KnowledgeReader;
  target: KnowledgeTarget;
  signal: AbortSignal;
  current: () => boolean;
  /** Explicit current candidate observation, when the nominee belongs to a search page. */
  checkObservation?: () => Promise<void>;
  write: (target: KnowledgeTarget) => void;
}) {
  const { reader, target, signal, current, checkObservation, write } = input;
  signal.throwIfAborted();
  if (!current()) throw Error('The Link confirmation changed.');
  await resolveAuthoringEntity(reader, { id: target.id, cabinet: target.cabinet, target }, signal);
  signal.throwIfAborted();
  if (!current()) throw Error('The Link confirmation changed. Confirm the current choice.');
  if (checkObservation) {
    await checkObservation();
    signal.throwIfAborted();
    if (!current()) throw Error('The Link confirmation changed. Confirm the current choice.');
  }
  write(target);
}

/** Track exact request ownership across successive presentations. Settling, retrying and
 * abandoning affect only the matching operation. Subscribers belong to open panels and retire
 * with their lifetime. Empty Cabinets keep no retained slot. */
export function createScryRecovery() {
  const slots = new Map<string, ScryCreation>();
  const listeners = new Map<string, Set<() => void>>();

  function publishRecovery(cabinet: string, state?: ScryCreation) {
    if (state) slots.set(cabinet, state);
    else slots.delete(cabinet);
    for (const notify of listeners.get(cabinet) ?? []) {
      // A detached Graph outcome is already established before any outward redraw.
      try { notify(); } catch (error) { console.error('Scry recovery presentation failed', error); }
    }
  }

  return {
    read: (cabinet: string) => slots.get(cabinet),
    observe(cabinet: string, notify: () => void, signal: AbortSignal) {
      if (signal.aborted) return;
      const peers = listeners.get(cabinet) ?? new Set();
      listeners.set(cabinet, peers);
      peers.add(notify);
      signal.addEventListener('abort', () => {
        peers.delete(notify);
        if (!peers.size) listeners.delete(cabinet);
      }, { once: true });
    },
    /** Reserve before dispatch. Only a confirmed response for the allocated key may be used
     * for linking. A refused retry can leave its earlier effect uncertain, so retain it. */
    async submit(request: ScryCreationRequest,
      execute: (request: ScryCreationRequest) => Promise<KnowledgeRecord>, retry?: ScryCreation) {
      const { cabinet, id } = request;
      if (slots.get(cabinet) !== retry || retry && (retry.phase !== 'unconfirmed' || retry.request !== request))
        throw Error('The Cabinet already has a creation to recover.');
      publishRecovery(cabinet, { request, phase: 'pending' });
      let state: ScryCreation;
      try {
        const record = await execute(request);
        const target = cabinetKnowledgeTarget(cabinet, 'entities', id);
        if (record.id !== id || entityReferenceKey(record.target) !== entityReferenceKey(target))
          throw Object.assign(Error('Creation acknowledgement did not identify the submitted Entity.'), { code: 'uncertain' });
        state = { phase: 'confirmed', request, target };
      } catch (error) {
        if (!retry && (error as { code?: unknown })?.code !== 'uncertain') {
          publishRecovery(cabinet);
          throw error;
        }
        state = { phase: 'unconfirmed', request };
      }
      publishRecovery(cabinet, state);
      return state;
    },
    /** Release local retry only after a settled unconfirmed result and informed UI confirmation. */
    abandon(state: ScryCreation) {
      if (state.phase !== 'unconfirmed' || slots.get(state.request.cabinet) !== state) return false;
      publishRecovery(state.request.cabinet);
      return true;
    },
    /** Release an exact acknowledged receipt after a linked Mention or deliberate dismissal. */
    dismissReceipt(state: ScryCreation) {
      if (state.phase !== 'confirmed' || slots.get(state.request.cabinet) !== state) return;
      publishRecovery(state.request.cabinet);
    },
  };
}
export type ScryRecovery = ReturnType<typeof createScryRecovery>;
