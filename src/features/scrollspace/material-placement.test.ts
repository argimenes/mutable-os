import { describe, it, expect, vi } from 'vitest';
import { decodeSpace, newSpace, type SpaceResource } from './manifest';
import { spaceSession } from './resource';
import { placeMaterials } from './material-placement';
import { enumerate, managedDirectory } from './material-files';

const linked: SpaceResource = {
  ref: 'r',
  resourceId: 'photo',
  kind: 'linked-file',
  file: { name: 'image.png', sha256: 'a'.repeat(64), format: 'image' },
};
describe('arrival and material transactions', () => {
  it('keeps pristine identity through temporary edits, undo, redo and manual acknowledgement', () => {
    const before = newSpace('Untitled Space'),
      s = spaceSession(before, undefined, true);
    const network = vi.spyOn(globalThis, 'fetch');
    try {
      expect(s.dirty()).toBe(false);
      const ids = placeMaterials(
        s,
        [
          { resource: linked, type: 'file-material' },
          { resource: linked, type: 'file-material' },
        ],
        { x: 48, y: 48 },
        [{ x: 48, y: 48, width: 900, height: 700 }],
      );
      const placed = s.state();
      expect(placed.spaceId).toBe(before.spaceId);
      expect(placed.resources).toHaveLength(1);
      expect(ids).toHaveLength(2);
      expect(placed.surfaces[0].x).toBeGreaterThan(948);
      expect(placed.surfaces[1].x).toBeGreaterThan(placed.surfaces[0].x + 480);
      expect(s.dirty()).toBe(true);
      s.undo();
      expect(s.state()).toBe(before);
      expect(s.dirty()).toBe(false);
      s.redo();
      expect(s.state()).toBe(placed);
      s.acknowledgePortable(placed);
      expect(s.dirty()).toBe(false);
      expect(network).not.toHaveBeenCalled();
    } finally {
      network.mockRestore();
    }
  });
  it('rejects invalid file metadata and mismatched references before changing history', () => {
    const s = spaceSession(newSpace('Example'), undefined, true),
      old = s.state();
    expect(() =>
      placeMaterials(
        s,
        [{ resource: { ...linked, file: { ...linked.file!, sha256: 'invalid' } }, type: 'file-material' }],
        { x: 0, y: 0 },
        [],
      ),
    ).toThrow();
    expect(s.state()).toBe(old);
    expect(s.undoLabel()).toBeUndefined();
    placeMaterials(s, [{ resource: linked, type: 'file-material' }], { x: 0, y: 0 }, []);
    const m = s.state();
    expect(() => decodeSpace({ ...m, schemaVersion: 7 })).toThrow();
    expect(() => decodeSpace({ ...m, surfaces: [{ ...m.surfaces[0], type: 'resource-card' }] })).toThrow();
    expect(() =>
      decodeSpace({ ...m, resources: [{ ...linked, file: { ...linked.file, handle: 'on-device' } }] }),
    ).toThrow();
  });
  it('enumerates only the requested folder without discovery, even with unrelated entries', async () => {
    const calls = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({
        Success: true,
        Data: {
          entries: [
            { name: 'child', directory: true },
            { name: 'sample.pdf', directory: false },
          ],
        },
      }),
    );
    try {
      const items = await enumerate(managedDirectory('letters'), new AbortController().signal);
      expect(items.map((i) => i.path)).toEqual(['letters/child', 'letters/sample.pdf']);
      expect(calls).toHaveBeenCalledTimes(1);
      expect(calls.mock.calls[0][0]).toBe('/api/native/files?folder=letters');
    } finally {
      calls.mockRestore();
    }
  });
});
