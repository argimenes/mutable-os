/** Connect headless Echoes within the issuing Workspace. Native lease ports
 * deliver and author source transactions. This module retains only dependent
 * access, permission and lifetime state.
 *
 * Glossary
 * [Echo](../../ontology/glossary.md#term-echo) — A live dependent connection to authored source.
 * [Originator](../../ontology/glossary.md#term-originator) — Existing authored Block followed by Echoes.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Offset between Unicode scalars from the source Text's start.
 */
import type { Delta, EditOrigin, Editor, JsonValue, Receipt, Ref, SegmentHit, SegmentQuery, StandoffAnchor, StandoffHeader } from '../sdk.ts';
import { blockBindingType, isBlockBindingAddress } from '../extensions/block-binding.mts';
import type { LeasedTextOriginator } from './lease.mts';
import type { Resource } from './resource-contracts.mts';

export interface WorkspaceTransclusionOptions {
  /** Host-owned lifetime of this Workspace session. */
  readonly lifetime: AbortSignal;
  /** Verified Cabinet scope used when an existing structural binding participates. */
  readonly cabinetScope?: string;
}

interface Participant {
  /** Native resource lease already admitted with this route. */
  readonly lease: Resource;
  /** Exact resource route issued by this Workspace for the lease. */
  readonly route: string;
}

export type EchoIntent =
  | {
      /** Replace the half-open source scalar interval at the expected owner revision. */
      readonly kind: 'replace';
      readonly start: number;
      readonly end: number;
      readonly text: string;
    }
  | {
      /** Create an authored Block-owned property on this Originator alone. */
      readonly kind: 'createProperty';
      readonly type: string;
      readonly value: JsonValue;
      readonly meta?: StandoffHeader['meta'];
      /** Anchored extent in the Originator's own scalar coordinates. */
      readonly anchor: StandoffAnchor;
    };

export interface OriginatorOffer {
  /** Exact authored source. An offer's identity is recognised only by its issuing Gateway. */
  readonly originator: Ref;
}

export interface OriginatorDelegation {
  /** Transferable offer for a receiving participant; carries no source control methods. */
  readonly offer: OriginatorOffer;
  /** Permanently withdraw this offer's write permission while keeping eligible readers. */
  downgrade(): void;
  /** Retire every Echo depending on this offer. */
  close(): void;
}

export interface EchoSnapshot {
  /** Coherent native owner revision at observation entry. */
  readonly revision: number;
  /** Explicit initial Text snapshot, materialised only on request. */
  readonly text: string;
  /** Semantic hits initially anchored in the source Text. */
  readonly standoff: readonly SegmentHit[];
}

/** Presentation-local native history metadata. These UTF-16 bookmarks and
 * opaque grouping identities carry no permission to replay or write. */
export type EchoEditOrigin = Pick<EditOrigin, 'occurrence' | 'typingGroup' | 'before' | 'after'>;

export interface ResidentEcho {
  /** Dependent connection identity for this session. */
  readonly id: string;
  /** Authored source address. */
  readonly originator: Ref;
  /** Existing receiving Block address when the caller connects a structural binding. */
  readonly binding?: Ref;
  /** Connection lifetime. The owner aborts it on withdrawal or terminal retirement. */
  readonly signal: AbortSignal;
  /** Current scoped permission; an expired connection refuses this query. */
  readonly permission: 'read-only' | 'read-write';
  /** Source owner revision, for the next proposed intention. */
  readonly revision: number;
  /** Explicitly read the current native source text. */
  read(): string;
  /** Read one source-local Standoff query at the live revision. */
  queryStandoff(query: SegmentQuery): readonly SegmentHit[];
  /** Capture coherent initial state and register direct native deltas in one turn. */
  observe(receive: (delta: Delta) => void): { initial: EchoSnapshot; unsubscribe: () => void };
  /** Follow native deltas without repeating the initial whole-Block reads. A
   * synchronous presenter can first read its initial text in the same turn. */
  subscribe: Editor['subscribe'];
  /** Submit a scoped intention to the original writer at its expected revision. */
  dispatch(intent: EchoIntent, revision: number, origin?: EchoEditOrigin): Receipt & { readonly property?: number };
  /** Release this Echo and its dependent registrations. */
  close(): void;
}

export interface TransclusionGateway {
  /** Issue a source-owned offer from a live leased Text Block in this Workspace. */
  offerOriginator(request: {
    readonly source: Participant;
    readonly target: Ref;
    /** Optional synchronous source policy. Return false to refuse this intention. */
    readonly allow?: (intent: EchoIntent, receiver: Ref) => boolean;
  }): OriginatorDelegation;
  /** Connect a receiver already admitted in the same session. No files are opened. */
  connectEcho(offer: OriginatorOffer, request: {
    readonly receiver: Participant;
    readonly binding?: Ref;
    /** Omit for requested read-write, subject to the source and existing lease grant. */
    readonly mode?: 'read-only' | 'read-write';
  }): ResidentEcho;
}

interface WorkspaceAuthority {
  /** Actual live route membership from the Workspace that owns the Gateway. */
  hasParticipant(lease: Resource, route: string): boolean;
  /** Observe native shell structure publication until this listener withdraws. */
  observeRoutes(check: () => void): () => void;
  /** Borrow native source ports from the Resolver that issued this exact lease. */
  borrowText(lease: Resource, target: Ref): LeasedTextOriginator;
  /** Verify the lease belongs to the still-resident slot in that Resolver. */
  isResident(lease: Resource): boolean;
}

interface OfferedSource {
  /** Borrowed native operations for the exact offered Text. */
  readonly text: LeasedTextOriginator;
  /** Source retirement also withdraws each dependent Echo. */
  readonly lifetime: AbortSignal;
  /** Check source access, current route and active target. */
  requireLive(): void;
  /** True while the source has not downgraded this offer. */
  allowsWriting(): boolean;
  /** Optional live source acceptance policy for this intention. */
  allow?: (intent: EchoIntent, receiver: Ref) => boolean;
}

/** Establish a Gateway using the owning Workspace's private membership, not a
 * consumer's environment hints. Its offers and lifetime are local to one session. */
export function createResidentTransclusionGateway(
  authority: WorkspaceAuthority,
  { lifetime, cabinetScope }: WorkspaceTransclusionOptions,
): TransclusionGateway {
  const offers = new WeakMap<OriginatorOffer, OfferedSource>();

  /** Check the lease object and its admitted route without joining a new resident. */
  function requireParticipant({ lease, route }: Participant) {
    lifetime.throwIfAborted();
    if (!authority.hasParticipant(lease, route) || !authority.isResident(lease))
      throw Error('Participant is unavailable in this Workspace route');
  }

  /** Monitor exact membership and target guards after native commits. The caller
   * owns the withdrawal controller. No check enumerates authored contents. */
  function observeParticipant(participant: Participant, connection: AbortController, check: () => void) {
    const close = () => connection.abort(new Error('Transclusion connection retired'));
    const releases: (() => void)[] = [];
    function verifyParticipant() {
      try { check(); } catch { close(); }
    }
    lifetime.addEventListener('abort', close, { once: true, signal: connection.signal });
    connection.signal.addEventListener('abort', () => {
      for (const withdraw of releases) withdraw();
      releases.length = 0;
    }, { once: true });
    try {
      releases.push(participant.lease.onClose(close));
      releases.push(authority.observeRoutes(verifyParticipant));
      releases.push(participant.lease.subscribeOwner('revision', verifyParticipant, close));
      check();
    } catch (reason) {
      close();
      throw reason;
    }
  }

  /** An existing authored placement participates only when its receiving root
   * and exact typed source address agree with this offer. */
  function requireBinding(receiver: Resource, binding: Ref, originator: Ref) {
    const parent = receiver.parent(binding);
    if (binding.owner !== receiver.owner || receiver.type(binding) !== blockBindingType ||
        parent?.parent.id !== receiver.root.id || parent.role !== 'content')
      throw Error('Expected a root-level receiving Block binding');
    const address = receiver.settings(binding);
    if (!cabinetScope || !isBlockBindingAddress(address) || address.scope !== cabinetScope ||
        address.owner !== originator.owner || address.block !== originator.id)
      throw Error('Receiving binding does not identify this Originator');
  }

  return Object.freeze<TransclusionGateway>({
    offerOriginator({ source, target, allow }) {
      // Capture the request before retaining any native authority.
      const participant = { lease: source.lease, route: source.route };
      const ref = Object.freeze({ owner: target.owner, id: target.id });
      requireParticipant(participant);
      const text = authority.borrowText(participant.lease, ref);
      const connection = new AbortController();
      const offer = Object.freeze({ originator: text.editor.target });
      let writable = true;
      function requireLive() {
        connection.signal.throwIfAborted();
        requireParticipant(participant);
        void text.editor.revision;
      }
      observeParticipant(participant, connection, requireLive);
      const close = () => connection.abort(new Error('Originator offer retired'));
      offers.set(offer, { text, lifetime: connection.signal, requireLive, allowsWriting: () => writable, allow });
      connection.signal.addEventListener('abort', () => offers.delete(offer), { once: true });
      return Object.freeze({ offer, close, downgrade() { writable = false; } });
    },
    /* <site id="transclusion.connect-resident-echo" contributes="assertion:ResidentEchoConnection"/> */
    connectEcho(offer, request) {
      const offered = offers.get(offer);
      if (!offered) throw Error('Originator offer retired or unavailable in this Workspace');
      const source = offered;
      const participant = { lease: request.receiver.lease, route: request.receiver.route };
      const binding = request.binding && Object.freeze({ owner: request.binding.owner, id: request.binding.id });
      const { editor } = source.text;
      const originator = editor.target;
      const connection = new AbortController();
      const close = () => connection.abort(new Error('Echo connection retired'));
      function requireReceiver() {
        connection.signal.throwIfAborted();
        requireParticipant(participant);
        if (binding) requireBinding(participant.lease, binding, originator);
      }
      function requireLiveEcho() {
        source.requireLive();
        requireReceiver();
      }
      requireLiveEcho();
      let writable = request.mode !== 'read-only' && source.allowsWriting() && source.text.canEdit();
      requireLiveEcho();
      source.lifetime.addEventListener('abort', close, { once: true, signal: connection.signal });
      observeParticipant(participant, connection, requireLiveEcho);

      /** Native authorisers are live. A detected withdrawal seals this connection's
       * mutation port without releasing its independent source reading. */
      function canWrite() {
        requireLiveEcho();
        if (writable) writable = source.allowsWriting() && source.text.canEdit();
        requireLiveEcho();
        return writable;
      }

      /** Recheck only connection policy here. The native writer separately checks
       * the exact actor, target, command registration and revision. */
      function requireWriteConnection() {
        requireLiveEcho();
        if (!writable || !source.allowsWriting()) throw Error('Echo is read-only');
      }

      /** Subscribe directly to this source's native publication, with withdrawal
       * owned by the Echo. Each delivered delta rechecks both participants. */
      const subscribe: Editor['subscribe'] = (receive, onClose, onFailure) => {
        requireLiveEcho();
        const release = editor.subscribe(delta => {
          try { requireLiveEcho(); } catch { close(); return; }
          receive(delta);
        }, close, reason => {
          unsubscribe();
          onFailure?.(reason);
        });
        function unsubscribe() {
          connection.signal.removeEventListener('abort', retire);
          release();
        }
        function retire() {
          unsubscribe();
          onClose?.();
        }
        connection.signal.addEventListener('abort', retire, { once: true });
        return unsubscribe;
      };

      return Object.freeze<ResidentEcho>({
        id: crypto.randomUUID(),
        originator,
        binding,
        signal: connection.signal,
        get permission() { return canWrite() ? 'read-write' : 'read-only'; },
        get revision() { requireLiveEcho(); return editor.revision; },
        close,
        read() { requireLiveEcho(); return editor.read(); },
        queryStandoff(query) { requireLiveEcho(); return source.text.queryStandoff(query); },
        subscribe,
        /* <site id="transclusion.observe-native-deltas" contributes="assertion:ResidentEchoConnection"/> */
        observe(receive) {
          requireLiveEcho();
          const initial = Object.freeze({
            revision: editor.revision, text: editor.read(), standoff: source.text.queryStandoff({ kind: 'block' }),
          });
          // The reads and registration are synchronous native operations. No caller
          // code runs between the captured reads and registration of the listener.
          const unsubscribe = subscribe(delta => {
            if (delta.revision > initial.revision) receive(delta);
          });
          return { initial, unsubscribe };
        },
        /* <site id="transclusion.delegate-originator-edit" contributes="assertion:ResidentEchoWriterAuthority"/> */
        dispatch(intent, revision, origin) {
          requireWriteConnection();
          const proposed = structuredClone(intent);
          if (proposed.kind !== 'replace' && proposed.kind !== 'createProperty')
            throw Error('Unsupported Echo intention');
          if (!canWrite()) throw Error('Echo is read-only');
          /** Ask the source policy at the native final admission boundary, after
           * provider validation. A policy can downgrade or retire its own offer. */
          function admitEchoIntention() {
            requireWriteConnection();
            if (source.allow) {
              if (!source.allow(structuredClone(proposed), participant.lease.root))
                throw Error('Originator refused the Echo intention');
              if (!canWrite()) throw Error('Echo is read-only');
            }
            requireWriteConnection();
          }
          return proposed.kind === 'replace'
            ? source.text.replace(proposed, revision, admitEchoIntention, origin && {
              occurrence: origin.occurrence, typingGroup: origin.typingGroup, before: origin.before, after: origin.after,
            })
            : source.text.createProperty(proposed, revision, admitEchoIntention);
        },
      });
    },
  });
}
