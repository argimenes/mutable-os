import { emptyComposition } from './composition';
import type { SpaceResource, SpaceSurface } from './manifest';
import type { SpaceSession } from './resource';
import { surfaceCoordinate } from './resource';

export type MaterialPlacement = {
  resource: SpaceResource;
  type: 'document-scroll' | 'resource-card' | 'file-material';
  height?: number;
};
export type Box = { x: number; y: number; width: number; height: number };
export function placeMaterials(
  space: SpaceSession,
  items: MaterialPlacement[],
  at: { x: number; y: number },
  occupied: Box[],
  rowWidth = Infinity,
) {
  if (!items.length) return;
  const before = space.state(),
    resources = [...before.resources],
    surfaces = [...before.surfaces],
    boxes = [...occupied];
  const snap = (n: number) => surfaceCoordinate(n, before.grid),
    gap = Math.max(32, before.grid.spacing);
  let z = surfaces.reduce((acc, s) => Math.max(acc, s.z), -1);
  let left = snap(at.x);
  const start = left;
  let top = snap(at.y),
    rowBottom = top;
  const added: string[] = [];
  for (const { resource, type, height } of items) {
    let ref = resources.find((r) => r.resourceId === resource.resourceId);
    if (ref && (ref.kind !== resource.kind || ref.file?.sha256 !== resource.file?.sha256))
      throw Error('A different version of this file is already in the Space.');
    if (!ref) {
      ref = resource;
      resources.push(ref);
    }
    const width = type === 'document-scroll' ? 760 : type === 'resource-card' ? 270 : 480;
    const h = height ?? (type === 'resource-card' ? 116 : type === 'file-material' ? 340 : 640);
    if (left > start && left + width > start + rowWidth) {
      left = start;
      top = snap(rowBottom + gap + (before.grid.snap ? before.grid.spacing / 2 : 0));
      if (top >= 1e6) throw Error('Placement exceeds the Space boundary. Choose another insertion point.');
    }
    let x = snap(left);
    const y = top;
    for (const b of [...boxes].sort((a, b) => a.x - b.x)) {
      if (x < b.x + b.width + gap && x + width + gap > b.x && y < b.y + b.height + gap && y + h + gap > b.y) {
        x = snap(b.x + b.width + gap + (before.grid.snap ? before.grid.spacing / 2 : 0));
        if (x >= 1e6) throw Error('Placement exceeds the Space boundary. Choose another insertion point.');
      }
    }
    const id = crypto.randomUUID(),
      surface: SpaceSurface = { id, ref: ref.ref, type, x, y, width, z: ++z };
    if (type === 'document-scroll') surface.presentation = { mode: 'unfurled' };
    boxes.push({ x, y, width, height: h });
    surfaces.push(surface);
    added.push(id);
    left = x + width + gap;
    rowBottom = Math.max(rowBottom, y + h);
    if (left > 1e6 && added.length < items.length)
      throw Error('Not enough room for this batch at the insertion point.');
  }
  const linked = items.some((item) => item.type === 'file-material');
  space.change('Add materials', {
    ...before,
    ...(linked
      ? {
          schemaVersion: 8,
          tethers: before.tethers ?? [],
          composition: before.composition ?? emptyComposition(),
        }
      : {}),
    resources,
    surfaces,
  });
  return added;
}
