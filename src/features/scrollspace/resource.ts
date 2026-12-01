import { createSignal } from 'solid-js';
import { decodeSpace, type SpaceManifest } from './manifest';
import { vaultPath, type VaultLocation } from '../../application/document-vault';

async function request(action: string, body: unknown, signal?: AbortSignal) {
  const response = await fetch('/api/scrollspace/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.headers.get('content-type')?.includes('json'))
    throw Error('Scrollspace storage is unavailable.');
  const result = await response.json();
  if (!response.ok || !result.Success) {
    throw Object.assign(Error(result.Error || 'Scrollspace storage is unavailable.'), {
      status: response.status,
    });
  }
  return result.Data;
}
export async function readSpace(location: VaultLocation, signal?: AbortSignal) {
  const result = await request('open', location, signal);
  return { manifest: decodeSpace(result.manifest), hash: String(result.hash), location };
}
export interface SpaceListing {
  location: VaultLocation;
  spaceId?: string;
  title?: string;
  sourceId?: string;
  error?: string;
}
export async function listSpaces(folder: string, signal?: AbortSignal): Promise<SpaceListing[]> {
  return (await request('list', { folder }, signal)).spaces;
}

export function spaceSession(manifest: SpaceManifest, file?: { location: VaultLocation; hash: string }) {
  const [state, set] = createSignal(manifest);
  const [saved, acknowledge] = createSignal(file ? manifest : undefined);
  const [binding, bind] = createSignal(file);
  const [saving, busy] = createSignal(false);
  let uncertain: { capture: SpaceManifest; location: VaultLocation } | undefined;
  type Step = { label: string; state: SpaceManifest };
  const [past, previous] = createSignal<Step[]>([]),
    [future, next] = createSignal<Step[]>([]);
  function change(label: string, value: SpaceManifest) {
    if (value === state()) return;
    decodeSpace(value);
    previous([...past(), { label, state: state() }]);
    next([]);
    set(value);
  }
  function move(x: number, y: number) {
    const m = state(),
      paper = m.surfaces[0];
    if (!paper) return;
    const snap = (n: number) =>
      Math.max(
        -1e6,
        Math.min(1e6, m.grid.snap ? Math.round(n / m.grid.spacing) * m.grid.spacing : Math.round(n)),
      );
    x = snap(x);
    y = snap(y);
    if (x !== paper.x || y !== paper.y) change('Move Scroll', { ...m, surfaces: [{ ...paper, x, y }] });
  }
  function undo() {
    const step = past().at(-1);
    if (!step) return;
    next([...future(), { label: step.label, state: state() }]);
    previous(past().slice(0, -1));
    set(step.state);
  }
  function redo() {
    const step = future().at(-1);
    if (!step) return;
    previous([...past(), { label: step.label, state: state() }]);
    next(future().slice(0, -1));
    set(step.state);
  }
  async function save(location: VaultLocation, signal?: AbortSignal) {
    if (saving()) throw Error('Space Save already in progress.');
    const capture = state();
    busy(true);
    try {
      // A lost response can race later edits. Reconcile the previous capture
      // on manual retry before sending a newer generation to the same file.
      if (uncertain) {
        try {
          const disk = await readSpace(uncertain.location, signal);
          if (JSON.stringify(disk.manifest) === JSON.stringify(uncertain.capture)) {
            bind({ location: disk.location, hash: disk.hash });
            acknowledge(uncertain.capture);
          }
        } catch (error) {
          if ((error as { status?: number }).status !== 404) throw error;
        }
        uncertain = undefined;
      }
      const baseline = binding();
      if (baseline && vaultPath(baseline.location) !== vaultPath(location))
        throw Error('Space file binding changed.');
      try {
        const result = await request(
          'save',
          { ...location, manifest: capture, expectedHash: baseline?.hash ?? null },
          signal,
        );
        signal?.throwIfAborted();
        bind({ location, hash: result.hash });
        acknowledge(capture);
      } catch (error) {
        if (!(error as { status?: number }).status || (error as { status: number }).status >= 500)
          uncertain = { capture, location };
        throw error;
      }
    } finally {
      busy(false);
    }
  }
  return {
    state,
    change,
    move,
    binding,
    dirty: () => state() !== saved(),
    saving,
    save,
    undo,
    redo,
    undoLabel: () => past().at(-1)?.label,
    redoLabel: () => future().at(-1)?.label,
  };
}
export type SpaceSession = ReturnType<typeof spaceSession>;
