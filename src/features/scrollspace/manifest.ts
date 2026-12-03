import { modalities, type MaterialCollection } from '../material/collection.js';
import { validExposure, type SurfaceExposure } from '../material/exposure.js';
import { validateComposition, type Composition } from './composition.js';
import { validateTethers, type Tether } from './tethers.js';
// Wire format shared by the confined store and the application.
export const noteColours = ['butter', 'sage', 'rose', 'sky', 'lilac'] as const;
export interface StickyPresentation {
  noteId: string;
  paperId: string;
  colour: (typeof noteColours)[number];
  leafHeight: number;
  continuation: 'cascading' | 'front-and-back';
  attachment: 'fixed' | 'relative';
  connections: boolean;
  passageId?: string;
  // Authored origin of the preferred source paper and initial passage ordinate.
  paperX: number;
  paperY: number;
  anchorY: number;
}
export const materialFormats = ['text','native','pdf','image','audio','video'] as const;
export type MaterialFormat = typeof materialFormats[number];
export interface MaterialReference { name: string; format: MaterialFormat; sha256: string }
export interface SpaceManifest {
  kind: 'mutable-scrollspace';
  schemaVersion: 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
  collections?: MaterialCollection[];
  composition?: Composition;
  trailId?: string;
  tethers?: Tether[];
  spaceId: string;
  title: string;
  principalOccurrenceId?: string;
  resources: { ref: string; kind: 'document' | 'linked-file'; resourceId: string; locationHint?: string; file?: MaterialReference }[];
  surfaces: {
    id: string;
    type: 'document-scroll' | 'resource-card' | 'sticky-note' | 'portal' | 'file-material';
    portalId?: string;
    section?: string;
    exposure?: SurfaceExposure;
    weighted?: boolean;
    note?: StickyPresentation;
    presentation?: { mode: 'unfurled' } | { mode: 'constrained'; height: number };
    ref: string;
    x: number;
    y: number;
    width: number;
    z: number;
  }[];
  grid: { style: 'dots' | 'graph' | 'plain'; spacing: number; snap: boolean };
}
export const isSpaceFilename = (name: string) => /\.scroll$/i.test(name);
function fields(value: unknown, allowed: string[]): asserts value is Record<string, any> {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).some((k) => !allowed.includes(k))
  )
    throw Error('Unsupported Scrollspace fields or resource type.');
}
const name = (value: unknown) => typeof value === 'string' && value.trim().length > 0 && value.length <= 1024;
const coordinate = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 1_000_000;
export function decodeSpace(value: unknown): SpaceManifest {
  fields(value, [
    'kind',
    'schemaVersion',
    'spaceId',
    'title',
    'principalOccurrenceId',
    'resources',
    'surfaces',
    'grid',
    'tethers',
    'composition',
    'trailId',
    'collections',
  ]);
  if (
    value.kind !== 'mutable-scrollspace' ||
    ![1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(value.schemaVersion) ||
    (value.trailId !== undefined && (value.schemaVersion < 6 || !name(value.trailId))) ||
    !name(value.spaceId) ||
    !name(value.title)
  )
    throw Error('Invalid Scrollspace identity or unsupported schema version.');
  if (
    !Array.isArray(value.resources) ||
    !Array.isArray(value.surfaces) ||
    (value.schemaVersion === 1 && (value.resources.length > 1 || value.surfaces.length > 1))
  )
    throw Error('Version 1 supports one document surface.');
  if (value.schemaVersion >= 4) validateTethers(value.tethers);
  else if (value.tethers !== undefined) throw Error('Tethers require Space version 4.');
  const refs = new Set<string>(),
    sources = new Set<string>(),
    occurrences = new Set<string>();
  for (const resource of value.resources) {
    fields(resource, ['ref', 'kind', 'resourceId', 'locationHint', ...(value.schemaVersion >= 8 ? ['file'] : [])]);
    if (resource.kind === 'linked-file') {
      fields(resource.file, ['name', 'format', 'sha256']);
      if (!name(resource.file.name) || /[\\/\0]/.test(resource.file.name) ||
          !materialFormats.includes(resource.file.format) || typeof resource.file.sha256!=='string' || !/^[a-f0-9]{64}$/.test(resource.file.sha256))
        throw Error('Invalid linked file.');
    } else if (resource.file !== undefined) throw Error('Unexpected file locator.');
    if (refs.has(resource.ref) || sources.has(resource.resourceId))
      throw Error('Duplicate source reference.');
    refs.add(resource.ref);
    sources.add(resource.resourceId);
    if (
      (resource.kind !== 'document' && !(value.schemaVersion >= 8 && resource.kind === 'linked-file')) ||
      !name(resource.ref) ||
      !name(resource.resourceId) ||
      (resource.locationHint !== undefined &&
        (!name(resource.locationHint) ||
          resource.locationHint.startsWith('/') ||
          /[\\\0]/.test(resource.locationHint) ||
          resource.locationHint.split('/').includes('..')))
    )
      throw Error('Invalid source reference.');
  }
  const files = new Set(value.resources.filter((r: any) => r.kind === 'linked-file').map((r: any) => r.ref));
  for (const surface of value.surfaces) {
    fields(surface, [
      'id',
      'type',
      'ref',
      'x',
      'y',
      'width',
      ...(value.schemaVersion >= 9 && surface.type === 'document-scroll' && !surface.section ? ['exposure', 'weighted'] : []),
      ...(value.schemaVersion >= 7 && surface.type === 'portal' ? ['portalId'] : []),
      ...(value.schemaVersion >= 5 ? ['section'] : []),
      'z',
      ...(value.schemaVersion >= 2 ? ['presentation'] : []),
      ...(value.schemaVersion >= 3 && surface.type === 'sticky-note' ? ['note'] : []),
    ]);
    if ((surface.exposure !== undefined && !validExposure(surface.exposure)) ||
        (surface.weighted !== undefined && typeof surface.weighted !== 'boolean'))
      throw Error('Invalid material presentation.');
    if (files.has(surface.ref) !== (surface.type === 'file-material')) throw Error('Incompatible surface material.');
    if (occurrences.has(surface.id)) throw Error('Duplicate occurrence identity.');
    occurrences.add(surface.id);
    if (surface.type === 'sticky-note') {
      const n = surface.note;
      fields(n, [
        'noteId',
        'paperId',
        'colour',
        'leafHeight',
        'continuation',
        'attachment',
        'connections',
        'passageId',
        'paperX',
        'paperY',
        'anchorY',
      ]);
      if (
        value.schemaVersion < 3 ||
        !name(n.noteId) ||
        !name(n.paperId) ||
        !noteColours.includes(n.colour) ||
        !['cascading', 'front-and-back'].includes(n.continuation) ||
        !['relative', 'fixed'].includes(n.attachment) ||
        typeof n.connections !== 'boolean' ||
        !Number.isFinite(n.leafHeight) ||
        n.leafHeight < 160 ||
        n.leafHeight > 1600 ||
        ![n.paperX, n.paperY, n.anchorY].every(coordinate) ||
        (n.passageId !== undefined && !name(n.passageId))
      )
        throw Error('Invalid spatial note.');
    }
    if (surface.type === 'portal' && (!name(surface.portalId) || surface.presentation?.mode !== 'constrained' || surface.section !== undefined))
      throw Error('Invalid Portal placement.');
    if (value.schemaVersion >= 2 && (surface.type === 'document-scroll' || surface.type === 'portal')) {
      const mode = surface.presentation;
      fields(mode, mode?.mode === 'constrained' ? ['mode', 'height'] : ['mode']);
      if (
        mode.mode !== 'unfurled' &&
        !(
          mode.mode === 'constrained' &&
          Number.isFinite(mode.height) &&
          mode.height >= 120 &&
          mode.height <= 16000
        )
      )
        throw Error('Invalid scroll presentation.');
    } else if (surface.presentation !== undefined) throw Error('Unexpected scroll presentation.');
    if (
      !(
        surface.type === 'document-scroll' ||
        (value.schemaVersion >= 2 && surface.type === 'resource-card') ||
        (value.schemaVersion >= 7 && surface.type === 'portal') ||
        (value.schemaVersion >= 8 && surface.type === 'file-material') ||
        (value.schemaVersion >= 3 && surface.type === 'sticky-note')
      ) ||
      !name(surface.id) ||
      !refs.has(surface.ref) ||
      !coordinate(surface.x) ||
      !coordinate(surface.y) ||
      !(surface.width >= 240 && surface.width <= 4096 && Number.isFinite(surface.width)) ||
      !Number.isSafeInteger(surface.z)
    )
      throw Error('Invalid Scrollspace surface.');
  }
  if (
    value.principalOccurrenceId !== undefined &&
    !value.surfaces.some((p) => p.id === value.principalOccurrenceId && p.type !== 'sticky-note' && p.type !== 'portal')
  )
    throw Error('Missing principal occurrence.');
  if (value.schemaVersion >= 10) {
    if (!Array.isArray(value.collections)) throw Error('Missing material collections.');
    const ids = new Set<string>(occurrences), members = new Set<string>();
    const papers = new Map<string,SpaceSurface>(value.surfaces.map((s:SpaceSurface) => [s.id,s]));
    for (const c of value.collections) {
      fields(c,['id','title','modality','foreground','members']);
      if (!name(c.id) || ids.has(c.id) || !name(c.title) || !modalities.includes(c.modality) ||
          !Array.isArray(c.members) || !c.members.length || !c.members.includes(c.foreground))
        throw Error('Invalid material collection.');
      ids.add(c.id);
      const origin = papers.get(c.foreground);
      for (const id of c.members) {
        const paper = papers.get(id);
        if (!paper || paper.type !== 'document-scroll' || paper.section || members.has(id) ||
            paper.x !== origin?.x || paper.y !== origin?.y)
          throw Error('Invalid collection membership or origin.');
        members.add(id);
      }
    }
  } else if (value.collections !== undefined) throw Error('Collections require Space version 10.');
  if (value.schemaVersion >= 5) validateComposition(value.composition, value.surfaces);
  else if (value.composition !== undefined) throw Error('Composition requires Space version 5.');
  fields(value.grid, ['style', 'spacing', 'snap']);
  if (
    !['dots', 'graph', 'plain'].includes(value.grid.style) ||
    !Number.isFinite(value.grid.spacing) ||
    value.grid.spacing < 4 ||
    value.grid.spacing > 256 ||
    typeof value.grid.snap !== 'boolean'
  )
    throw Error('Invalid Scrollspace grid.');
  if (value.schemaVersion === 1)
    return {
      ...value,
      schemaVersion: 2,
      surfaces: value.surfaces.map((surface) => ({ ...surface, presentation: { mode: 'unfurled' } })),
    } as SpaceManifest;
  return value as SpaceManifest;
}
export function newSpace(title: string, resourceId?: string, locationHint?: string): SpaceManifest {
  const occurrence = crypto.randomUUID();
  return decodeSpace({
    kind: 'mutable-scrollspace',
    schemaVersion: 2,
    spaceId: crypto.randomUUID(),
    title,
    ...(resourceId ? { principalOccurrenceId: occurrence } : {}),
    resources: resourceId
      ? [{ ref: 'source', kind: 'document', resourceId, ...(locationHint ? { locationHint } : {}) }]
      : [],
    surfaces: resourceId
      ? [
          {
            id: occurrence,
            type: 'document-scroll',
            ref: 'source',
            x: 0,
            y: 0,
            width: 760,
            z: 0,
            presentation: { mode: 'unfurled' },
          },
        ]
      : [],
    grid: { style: 'dots', spacing: 32, snap: false },
  });
}

export type SpaceSurface = SpaceManifest['surfaces'][number];
export type SpaceResource = SpaceManifest['resources'][number];
