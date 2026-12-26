/** Connect a receiving binding to a source already opened in this Flint Window.
 * Opening and saving remain the tab owner's operations. The directory publishes
 * source availability only on tab membership changes, never on text edits.
 *
 * Glossary
 * [Document](../../../ontology/glossary.md#concept-document) — canonical owner of a native Block.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — a view with independent Cells and input state.
 */
import type { Ref } from '@metamorphosis/chrysalis-i1';
import type { Resource } from '@metamorphosis/chrysalis-i1/application';
import type { ParticipantResources, ResourceClient } from '@metamorphosis/chrysalis-i1/desktop/resources';
import { types } from '@metamorphosis/chrysalis-i1/foundation';
import {
  insertBlockBinding, unlinkBlockBinding, type BlockBindingAddress, type BoundEditionPresentation,
  blockCopyReaderForLease, captureBlockCopy, commitBlockCopy, readCopySourceBlocks,
} from '@metamorphosis/chrysalis-i1/edition';

const sourceKey = ({ scope, owner }: Pick<BlockBindingAddress, 'scope' | 'owner'>) =>
  JSON.stringify([scope, owner]);

function isEligibleSource(lease: Resource, source: Ref) {
  try { return readCopySourceBlocks(lease, source).length > 0; }
  catch { return false; }
}

/** Each receiving occurrence borrows a view of one eligible source. The disposer
 * retires that presentation alone. Its source lease remains with the open tab. */
export function createFlintBlockBindings() {
  const clients = new Map<string, Set<ResourceClient>>();
  const observers = new Map<string, Set<() => void>>();
  /** Selection carries a live client only within this Window. Only the address is authored. */
  let selected: { address: BlockBindingAddress; client: ResourceClient } | undefined;
  /** Retain a placement's choice across pane remounts for this receiver alone.
   * Epochs narrow the registered clients, never grant access or enter saved data.
   * A null entry withholds a previously ambiguous source after a sibling closes. */
  const choices = new WeakMap<ResourceClient, Map<string, string | null>>();

  function placementChoices(receiver: ResourceClient) {
    let entries = choices.get(receiver);
    if (!entries) choices.set(receiver, entries = new Map());
    return entries;
  }


  /** Publish or retire one saved Document client. The key pairs Cabinet and
   * Document ownership, so neither a filename nor a same-ID peer can substitute. */
  function register(client: ResourceClient) {
    const scope = client.blockBindingScope;
    if (!scope) return () => {};
    const key = sourceKey({ scope, owner: client.lease.owner });
    const members = clients.get(key) ?? new Set<ResourceClient>();
    members.add(client);
    clients.set(key, members);
    const publish = () => observers.get(key)?.forEach(refresh => refresh());
    publish();
    const stop = client.lease.onClose(withdraw);
    const stopAdmission = client.onRouteAdmitted?.(publish);
    function withdraw() {
      if (!members.delete(client)) return;
      if (selected?.client === client) selected = undefined;
      if (!members.size) clients.delete(key);
      stop();
      stopAdmission?.();
      publish();
    }
    return withdraw;
  }

  /** Present the existing source client through an ordinary Text Echo when
   * possible. This observation owns the dependent occurrence and any borrowed
   * reader. A legacy composed binding retains its existing presentation path. */
  /* <site id="realignment.borrow-live-source-block" contributes="assertion:RealignmentSharedBlockEditAuthority assertion:RealignmentBoundedWorkPreservation"/> */
  function observe(address: BlockBindingAddress, options: {
    /** Exact receiving client and authored native placement. */ readonly receiver: ResourceClient;
    readonly binding: Ref;
    connect?: ParticipantResources['connectBlockEcho'];
    borrow?(lifetime: AbortSignal): Promise<Resource>;
    mount(presentation: BoundEditionPresentation): () => void;
    unavailable(diagnostic?: string): void;
  }) {
    const { receiver, binding } = options;
    if (receiver.blockBindingScope !== address.scope) {
      options.unavailable('Source belongs to a different Cabinet');
      return () => {};
    }
    const key = sourceKey(address), target = { owner: address.owner, id: address.block };
    const listeners = observers.get(key) ?? new Set<() => void>();
    let writer: ResourceClient | undefined, reader: Resource | undefined, active: Resource | undefined;
    let request: AbortController | undefined;
    let mounted: (() => void) | undefined;
    let stopStructure: (() => void) | undefined;
    let stopRoot: (() => void) | undefined;
    let stopParent: (() => void) | undefined;
    let stopClose: (() => void) | undefined;
    /** Release only this occurrence and any headless reader it acquired. */
    function releasePresentation() {
      mounted?.(); mounted = undefined;
      stopStructure?.(); stopStructure = undefined;
      stopRoot?.(); stopRoot = undefined;
      stopParent?.(); stopParent = undefined;
      stopClose?.(); stopClose = undefined;
      active = undefined;
    }
    function refreshPresentation() {
      if (active && isEligibleSource(active, target)) {
        if (mounted) return;
        const occurrence = new AbortController();
        try {
          const displayed = active;
          const source = displayed === writer?.lease ? writer : undefined;
          const ordinaryText = displayed.type(target) === types.text;
          const echo = ordinaryText && source && options.connect
            ? options.connect({ receiver, binding, source, target, lifetime: occurrence.signal })
            : undefined;
          const readOnly = ordinaryText
            ? echo?.permission !== 'read-write'
            : displayed === reader;
          const closeView = options.mount({ lease: displayed, target, readOnly, echo,
            savedSource: source && (() => source.savedSource) });
          function retireEchoPresentation() {
            mounted?.();
            mounted = undefined;
            options.unavailable('Live Echo access retired');
          }
          mounted = () => {
            echo?.signal.removeEventListener('abort', retireEchoPresentation);
            try { closeView(); }
            finally { occurrence.abort(); }
          };
          if (echo?.signal.aborted) retireEchoPresentation();
          else echo?.signal.addEventListener('abort', retireEchoPresentation, { once: true });
          return;
        }
        catch (error) {
          occurrence.abort();
          options.unavailable(error instanceof Error ? error.message : String(error));
          return;
        }
      }
      mounted?.(); mounted = undefined;
      options.unavailable('Source Block retired or unsupported');
    }
    function refreshStructure() {
      if (active && !active.closed && !stopStructure) {
        try { active.type(target); }
        catch { refreshPresentation(); return; }
        const parent = active.parent(target)?.parent;
        if (parent && parent.id !== active.root.id) {
          stopParent?.();
          stopParent = active.subscribeStructure(parent, refreshPresentation);
        }
        stopStructure = active.subscribeStructure(target, refreshPresentation, undefined, () => {
          stopStructure = undefined;
          refreshPresentation();
        });
      }
      refreshPresentation();
    }
    function followLease(lease: Resource) {
      active = lease;
      stopRoot = active.subscribeStructure(active.root, refreshStructure);
      stopClose = active.onClose(() => {
        releasePresentation();
        options.unavailable('Source acquisition retired');
      });
      refreshStructure();
    }
    function closeReader() {
      request?.abort();
      request = undefined;
      const closing = reader;
      reader = undefined;
      if (closing && !closing.closed) closing.close();
    }
    /** Keep each dependent occurrence on its admitted source. A saved address
     * alone cannot choose A over B, or make B the successor of a retired A. */
    function reconcileClient() {
      const placements = placementChoices(receiver);
      const chosen = placements.get(binding.id);
      const local = address.owner === receiver.lease.owner && chosen === undefined;
      const candidates = [...(clients.get(key) ?? [])].filter(client =>
        client.lease.stored && !client.lease.closed && client.blockBindingScope === address.scope &&
        (chosen === undefined || client.lease.epoch === chosen));
      const ambiguous = !local && new Set(candidates.map(client => client.lease.epoch)).size > 1;
      const next = local ? receiver : ambiguous ? undefined : candidates[0];
      if (ambiguous || (!next && chosen !== undefined)) {
        if (ambiguous) placements.set(binding.id, null);
        if (reader && !reader.closed && reader.epoch === chosen) return;
        releasePresentation();
        closeReader();
        writer = undefined;
        options.unavailable(ambiguous ? 'Ambiguous live Document source' : 'Source participation retired');
        return;
      }
      if (next && next === writer && active === next.lease) { refreshStructure(); return; }
      if (!next && (request || active === reader && reader && !reader.closed)) return;
      releasePresentation();
      closeReader();
      writer = next;
      if (next) {
        placements.set(binding.id, next.lease.epoch);
        followLease(next.lease);
        return;
      }
      if (!options.borrow) { options.unavailable(); return; }
      const pending = new AbortController();
      request = pending;
      void options.borrow(pending.signal).then(lease => {
        if (request !== pending || pending.signal.aborted) {
          if (!lease.closed) lease.close();
          return;
        }
        request = undefined;
        placements.set(binding.id, lease.epoch);
        reader = lease;
        followLease(lease);
      }).catch(error => {
        if (request !== pending || pending.signal.aborted) return;
        request = undefined;
        options.unavailable(error instanceof Error ? error.message : String(error));
      });
    }
    listeners.add(reconcileClient);
    observers.set(key, listeners);
    reconcileClient();
    const stopAdmission = receiver.onRouteAdmitted?.(refreshPresentation);
    return () => {
      stopAdmission?.();
      listeners.delete(reconcileClient);
      if (!listeners.size) observers.delete(key);
      releasePresentation();
      closeReader();
    };
  }

  /** Capture an explicitly chosen saved source in this Window. A user can
   * choose its immediate container to lend a small composed subtree. */
  function select(client: ResourceClient, target: Ref | undefined, composed: boolean) {
    const lease = client.lease, scope = client.blockBindingScope;
    if (!scope || !lease.stored || !target) throw Error('Save and select a source Block in this Cabinet first.');
    const choice = composed ? lease.parent(target)?.parent : target;
    if (!choice || !isEligibleSource(lease, choice)) throw Error('Choose a Text Block or a small container of Text Blocks.');
    const address = { scope, owner: choice.owner, block: choice.id,
      ...(client.key ? { hint: client.key } : {}) };
    selected = { address, client };
    return address;
  }

  /** Insert just the captured source address in the current receiving Document.
   * A retired, cross-Cabinet or unsupported source refuses before mutation. */
  function insert(client: ResourceClient) {
    const lease = client.lease;
    const source = selected?.address;
    if (!source || client.blockBindingScope !== source.scope)
      throw Error('Choose a source in this Cabinet.');
    if (lease.owner === source.owner &&
        lease.type({ owner: source.owner, id: source.block }) !== types.text)
      throw Error('Choose an ordinary Text Block for a same-Document Echo.');
    const origin = selected?.client;
    if (!origin || !clients.get(sourceKey(source))?.has(origin) || origin.lease.closed ||
        !isEligibleSource(origin.lease, { owner: source.owner, id: source.block }))
      throw Error('The selected source is unavailable.');
    // Dispatch can mount synchronously. Reserve the chosen epoch before
    // publication and undo this transient choice if the command refuses.
    const id = crypto.randomUUID();
    const placements = placementChoices(client);
    placements.set(id, origin.lease.epoch);
    try {
      lease.dispatch(lease.root, insertBlockBinding, { id, source },
        { epoch: lease.epoch, revision: lease.revision });
    } catch (failure) {
      placements.delete(id);
      throw failure;
    }
  }

  /** Make independent content in the selected receiving Document. Source
   * selection and the canonical source revision remain explicit. */
  function duplicate(client: ResourceClient) {
    const source = selected?.address;
    if (!source || client.blockBindingScope !== source.scope) throw Error('Choose a source in this Cabinet');
    const openSource = selected?.client;
    if (!openSource || openSource.lease.closed || !clients.get(sourceKey(source))?.has(openSource)) throw Error('The selected source is unavailable');
    const capture = captureBlockCopy(blockCopyReaderForLease(openSource.lease), { owner: source.owner, id: source.block });
    return commitBlockCopy(client.lease, capture);
  }

  return { register, observe, select, insert, duplicate };
}

/** Unlink exactly this receiving Block. Source and peer placements never
 * participate in the receiving Document's revision or history entry. */
export function unlinkFlintBlockBinding(lease: Resource, binding: Ref) {
  return lease.dispatch(lease.root, unlinkBlockBinding, { id: binding.id },
    { epoch: lease.epoch, revision: lease.revision });
}
