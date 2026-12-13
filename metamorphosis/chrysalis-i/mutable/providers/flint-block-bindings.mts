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
import type { ResourceClient } from '@metamorphosis/chrysalis-i1/desktop/resources';
import {
  insertBlockBinding, unlinkBlockBinding, type BlockBindingAddress,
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
  let selected: BlockBindingAddress | undefined;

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
    function withdraw() {
      if (!members.delete(client)) return;
      if (!members.size) clients.delete(key);
      stop();
      publish();
    }
    return withdraw;
  }

  /** Present the eligible writer from this Window when one exists. Otherwise
   * borrow a non-presented read through the Document Gateway. Each receiving
   * occurrence owns its pending admission, mount and structure observations. */
  /* <site id="realignment.borrow-live-source-block" contributes="assertion:RealignmentSharedBlockEditAuthority assertion:RealignmentBoundedWorkPreservation"/> */
  function observe(address: BlockBindingAddress, options: {
    readonly receivingScope?: string;
    borrow?(lifetime: AbortSignal): Promise<Resource>;
    mount(lease: Resource, target: Ref, readOnly: boolean, savedSource?: () => ResourceClient['savedSource']): () => void;
    unavailable(diagnostic?: string): void;
  }) {
    if (options.receivingScope !== address.scope) {
      options.unavailable('Source belongs to a different Cabinet');
      return () => {};
    }
    const key = sourceKey(address), target = { owner: address.owner, id: address.block };
    const listeners = observers.get(key) ?? new Set<() => void>();
    let writer: Resource | undefined, reader: Resource | undefined, active: Resource | undefined;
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
        try {
          const displayed = active;
          const savedSource = displayed === writer
            ? () => [...(clients.get(key) ?? [])].find(client => client.lease === displayed)?.savedSource
            : undefined;
          mounted = options.mount(displayed, target, displayed === reader, savedSource);
          return;
        }
        catch (error) { options.unavailable(error instanceof Error ? error.message : String(error)); return; }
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
    function reconcileClient() {
      const next = [...(clients.get(key) ?? [])].find(client =>
        client.lease.stored && !client.lease.closed && client.blockBindingScope === address.scope)?.lease;
      if (next && next === writer && active === next) return;
      if (!next && (request || active === reader && reader && !reader.closed)) return;
      releasePresentation();
      closeReader();
      writer = next;
      if (next) { followLease(next); return; }
      if (!options.borrow) { options.unavailable(); return; }
      const pending = new AbortController();
      request = pending;
      void options.borrow(pending.signal).then(lease => {
        if (request !== pending || pending.signal.aborted) {
          if (!lease.closed) lease.close();
          return;
        }
        request = undefined;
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
    return () => {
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
    selected = { scope, owner: choice.owner, block: choice.id,
      ...(client.key ? { hint: client.key } : {}) };
    return selected;
  }

  /** Insert just the captured source address in the current receiving Document.
   * A retired, cross-Cabinet or unsupported source refuses before mutation. */
  function insert(client: ResourceClient) {
    const lease = client.lease;
    const source = selected;
    if (!source || client.blockBindingScope !== source.scope || lease.owner === source.owner)
      throw Error('Choose a source in a different Document in this Cabinet.');
    const owners = clients.get(sourceKey(source));
    if (![...(owners ?? [])].some(c => c.blockBindingScope === source.scope &&
        isEligibleSource(c.lease, { owner: source.owner, id: source.block })))
      throw Error('The selected source is unavailable.');
    lease.dispatch(lease.root, insertBlockBinding, { id: crypto.randomUUID(), source },
      { epoch: lease.epoch, revision: lease.revision });
  }

  /** Make independent content in the selected receiving Document. Source
   * selection and the canonical source revision remain explicit. */
  function duplicate(client: ResourceClient) {
    const source = selected;
    if (!source || client.blockBindingScope !== source.scope) throw Error('Choose a source in this Cabinet');
    const openSource = [...(clients.get(sourceKey(source)) ?? [])].find(candidate => !candidate.lease.closed);
    if (!openSource) throw Error('The selected source is unavailable');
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
