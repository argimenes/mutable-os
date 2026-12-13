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

  /** Keep a binding's presentation in step with its one source lease and
   * supported shape. Reusing a compatible mount preserves occurrence state.
   * The unavailable view retains the authored binding and can be unlinked. */
  /* <site id="realignment.borrow-live-source-block" contributes="assertion:RealignmentSharedBlockEditAuthority assertion:RealignmentBoundedWorkPreservation"/> */
  function observe(
    address: BlockBindingAddress,
    receivingScope: string | undefined,
    mount: (lease: Resource, target: Ref) => () => void,
    showUnavailable: () => void,
  ) {
    if (receivingScope !== address.scope) {
      showUnavailable();
      return () => {};
    }
    const key = sourceKey(address), target = { owner: address.owner, id: address.block };
    const listeners = observers.get(key) ?? new Set<() => void>();
    let chosen: ResourceClient | undefined;
    let mounted: (() => void) | undefined;
    let stopStructure: (() => void) | undefined;
    let stopRootStructure: (() => void) | undefined;
    function releaseSource() {
      mounted?.();
      mounted = undefined;
      stopStructure?.();
      stopStructure = undefined;
      stopRootStructure?.();
      stopRootStructure = undefined;
      chosen = undefined;
    }
    function refreshPresentation() {
      const lease = chosen?.lease;
      if (lease && isEligibleSource(lease, target)) {
        if (mounted) return;
        try {
          mounted = mount(lease, target);
          return;
        } catch {
          // A refused view leaves the durable binding in place.
        }
      }
      mounted?.();
      mounted = undefined;
      showUnavailable();
    }
    function reconcileClient() {
      const next = [...(clients.get(key) ?? [])].find(client =>
        client.lease.stored && !client.lease.closed && client.blockBindingScope === address.scope);
      if (next === chosen) {
        refreshPresentation();
        return;
      }
      releaseSource();
      chosen = next;
      if (next) {
        const lease = next.lease;
        // Root changes can reactivate a retired source through Undo. The
        // target's own structural channel covers a composed source and its retirement.
        stopRootStructure = lease.subscribeStructure(lease.root, refreshSource);
      }
      refreshSource();
    }
    function refreshSource() {
      const lease = chosen?.lease;
      if (lease && !lease.closed && !stopStructure) {
        let active = false;
        try { lease.type(target); active = true; } catch { /* Retired source remains unavailable. */ }
        if (active) stopStructure = lease.subscribeStructure(target, refreshPresentation, undefined, () => {
          stopStructure = undefined;
          refreshPresentation();
        });
      }
      refreshPresentation();
    }
    listeners.add(reconcileClient);
    observers.set(key, listeners);
    reconcileClient();
    return () => {
      listeners.delete(reconcileClient);
      if (!listeners.size) observers.delete(key);
      releaseSource();
    };
  }

  /** Capture an explicitly chosen saved source in this Window. A user can
   * choose its immediate container to lend a small composed subtree. */
  function select(client: ResourceClient, target: Ref | undefined, composed: boolean) {
    const lease = client.lease, scope = client.blockBindingScope;
    if (!scope || !lease.stored || !target) throw Error('Save and select a source Block in this Cabinet first.');
    const choice = composed ? lease.parent(target)?.parent : target;
    if (!choice || !isEligibleSource(lease, choice)) throw Error('Choose a Text Block or a small container of Text Blocks.');
    selected = { scope, owner: choice.owner, block: choice.id };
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
