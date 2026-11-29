// Only committed writes publish invalidations. Each reader reloads from its own Vault.
export type SemanticChangeKind = 'claims' | 'relationships' | 'identity';
type Listener = (vault: string, kind: SemanticChangeKind, ids?: readonly string[]) => void;
interface Change {
  vault: string;
  kind: SemanticChangeKind;
  ids?: readonly string[];
}
const listeners = new Set<Listener>();
const channelName = 'mutable-semantic-changes-v1';
let receiver: BroadcastChannel | undefined;

function notify({ vault, kind, ids }: Change) {
  for (const listener of listeners) {
    try {
      listener(vault, kind, ids);
    } catch (error) {
      console.error('Semantic view refresh failed', error);
    }
  }
}

function openChannel() {
  try {
    if (typeof window !== 'undefined' && window.BroadcastChannel)
      return new window.BroadcastChannel(channelName);
  } catch {
    // Same-window notifications also work in origins that deny channel access.
  }
}

export function watchSemanticChanges(listener: Listener) {
  listeners.add(listener);
  if (!receiver) {
    receiver = openChannel();
    if (receiver)
      receiver.onmessage = ({ data }) => {
        if (
          typeof data?.vault === 'string' &&
          ['claims', 'relationships', 'identity'].includes(data.kind) &&
          (data.ids === undefined ||
            (Array.isArray(data.ids) && data.ids.every((id: unknown) => typeof id === 'string')))
        )
          notify(data);
      };
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      receiver?.close();
      receiver = undefined;
    }
  };
}

export function publishSemanticChange(vault: string, kind: SemanticChangeKind, ids?: readonly string[]) {
  const change = { vault, kind, ids };
  notify(change);
  const channel = receiver ?? openChannel();
  if (channel) {
    try {
      channel.postMessage(change);
    } catch (error) {
      console.warn('Could not notify other Mutable windows of the committed change', error);
    } finally {
      if (channel !== receiver) channel.close();
    }
  }
}
