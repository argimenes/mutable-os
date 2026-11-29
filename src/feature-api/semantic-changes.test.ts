// @vitest-environment node
import { expect, it, vi } from 'vitest';
import { publishSemanticChange, watchSemanticChanges } from './semantic-changes';

it('refreshes local and same-origin listeners once and releases them when their surfaces close', async () => {
  vi.stubGlobal('window', { BroadcastChannel });
  const peer = new BroadcastChannel('mutable-semantic-changes-v1');
  const local = vi.fn();
  const stop = watchSemanticChanges(local);
  try {
    const delivered = new Promise((resolve) => {
      peer.onmessage = (event) => resolve(event.data);
    });
    publishSemanticChange('vault-A', 'identity', ['entity-A']);
    expect(await delivered).toEqual({ vault: 'vault-A', kind: 'identity', ids: ['entity-A'] });
    expect(local).toHaveBeenCalledTimes(1);
    peer.postMessage({ vault: 'vault-B', kind: 'claims' });
    await vi.waitFor(() => expect(local).toHaveBeenCalledWith('vault-B', 'claims', undefined));
    expect(local).toHaveBeenCalledTimes(2);
    stop();
    publishSemanticChange('vault-A', 'relationships');
    expect(local).toHaveBeenCalledTimes(2);
  } finally {
    stop();
    peer.close();
    vi.unstubAllGlobals();
  }
});
