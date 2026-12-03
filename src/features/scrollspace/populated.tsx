import { CollectionControls, CollectionDialog } from './collection-controls';
import { memberIndex } from '../material/collection';
import type { CollectionAction } from '../material/collection';
import { logicalInline } from '../../block-tree/inline-sequence';
import { exposureState, exteriorHeight, RolledEdge, MaterialRibbons, MaterialTabs } from './material-edge';
import { fullReading, type SurfaceExposure } from '../material/exposure';
import type { Waypoint } from './research/model';
import { resolveWaypoint } from './research/waypoints';
import {InspectorFrame} from './inspector-frame';
import {MaterialBrowser,type Pick} from './material-browser';
import {MaterialView} from './material-view';
import {bytesOf,formatOf,type WorkingFolder,type MaterialFiles,type MaterialEntry,type Grant} from './material-files';
import {placeMaterials,type MaterialPlacement} from './material-placement';
import type {VaultLocation} from '../../application/document-vault';
import { PaperDetailContext, type PaperDetail } from '../../rendering/block-render-geometry';
import { paperDetail } from './detail';
import { IconPointer, IconHandStop, IconScissors, IconBlocks, IconLink, IconBookmark, IconNote, IconX, IconMaximize, IconMap, IconGridDots, IconPlus, IconMinus, IconDots, IconMagnet } from '@tabler/icons-solidjs';
import { Action, Disclosure, GridSettings, inspectorPanels, type ScrollChrome } from './shell-controls';
import { editorInputBoundary } from '../../runtime/editor-input';
import { sourceHosts } from '../liminal/presentation';
import { createResearchDesk } from './research/desk';
import type { ResearchController } from './research/controller';
import { createCompositionDesk } from './composition-desk';
import { SectionBody } from './section-body';
import { endpointFrames, watchPassageMembership } from './tether-geometry';
import { createTetherDesk } from './tether-desk';
import { createStore } from 'solid-js/store';
import type { RetainedDocumentSession } from '../../application/document-sessions';
import { locateNote, registerNoteDesk, stickyActions } from './note-context';
import { noteColours, type StickyPresentation } from './manifest';
import { addFirstPageNote, addNote, associateNote } from '../liminal/commands';
import { PaperMargins } from '../liminal/adaptive-margins';
import { isPage } from '../liminal/model';
import { noteRange } from '../liminal/anchors';
import { StickyAssociation, passageParts } from './sticky-association';
import { StickyLeaves } from './sticky-leaves';
import {
  For,
  Show,
  batch,
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
  onMount,
  untrack,
} from 'solid-js';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import type { PortalHost, SpatialPortal } from '../portals/flint-portals';
import { ReactiveViewProvider, useReactiveView } from '../../reactive-editor/context';
import { RetainedDocumentHost } from '../../rendering/retained-document-view';
import { TransientDocumentView, type DocumentViewBookmark } from '../../rendering/transient-document-view';
import { vaultPath, type VaultDiscovery } from '../../application/document-vault';
import { drawDocumentOverview } from './overview';
import { createCanvasInteractions } from '../canvas/interactions';
import { attachScrollTrackpad } from './trackpad';
import type { SpaceResource, SpaceSurface } from './manifest';
import { initialPortalSize, type SpaceSession } from './resource';

type Row = VaultDiscovery['documents'][number];
export function spaceViewState() {
  return {
    bookmarks: new Map<string, DocumentViewBookmark>(),
    previousReadings: new Map<string, SurfaceExposure>(),
    openEdgeTabs: new Map<string,string>(),
    // Reading offsets follow the actual history generation, including undo and redo.
    readingOffsets: new WeakMap<SurfaceExposure | SpaceSurface, number>(),
    collectionFolds: new Map<string,NonNullable<ReturnType<ReactiveEditor['concertina']['suspendView']>>>(),
    leafBookmarks: new Map<string, string>(),
    scrollPositions: new Map<string, number>(),
    heights: new Map<string, { width: number; height: number }>(),
    camera: undefined as { x: number; y: number; zoom: number } | undefined,
  };
}
type Bounds = { x: number; y: number; width: number; height: number };
const livePaperBudget = 2;
const liveCompositionBudget = 6;
const visibleEditorBudget = 32;
const estimatedEditorsPerPaper = 8;
export function PopulatedSpace(props: {
  arrival:boolean; welcome:boolean; placed():void; files:MaterialFiles; materialDialog?:'add'|'search';
  acquire(mode:'add'|'search'):void;closeMaterials():void;workingFolder:(signal:AbortSignal)=>Promise<WorkingFolder|undefined>;indexStatus?:string;
  selectedFile(location:VaultLocation,signal:AbortSignal,importMarkdown?:boolean):Promise<string>;
  research?: ResearchController;
  chrome: ScrollChrome;
  libraryOpen: boolean;
  portalTitle?(id: string): string | undefined;
  portals?(id: string, place?: PortalHost['place'], surface?: SpatialPortal): import('solid-js').JSX.Element;
  editor: ReactiveEditor;
  owner: string;
  space: SpaceSession;
  view: ReturnType<typeof spaceViewState>;
  active(): string | undefined;
  openSelection(row: Row, asScroll: boolean): Promise<void>;
  select(id: string): void;
  discover(refresh: boolean): Promise<VaultDiscovery>;
  resolve(ref: SpaceResource, backgroundAdmission?:boolean): Promise<string | undefined>;
  dirty(id: string): boolean;
  readOnly(id: string): boolean;
  ready(id: string, placement: string | undefined): void;
  notify(message: string): void;
  initialBookmark?: DocumentViewBookmark;
  openFlint(transfer?: boolean): void;
}) {
  const space = props.space,
    context = useReactiveView();
  let port!: HTMLDivElement,
    alive = true;
  const [zoom, setZoom] = createSignal(1),
    [viewport, setViewport] = createSignal<Bounds>({ x: -24, y: -24, width: 800, height: 500 });
  const geometric = props.editor.features.scrollGeometricRendering;
  const material = props.editor.features.surfaceExposure;
  const eligible = (s: SpaceSurface) => material && s.type === 'document-scroll' && !s.section;
  const furled = (s: SpaceSurface) => eligible(s) && !!s.exposure?.furled;
  const materialCommands = new Map<string, (command: 'toggle'|'full'|'partial'|'weight') => void>();
  const ribbonsBySource = createMemo(() => {
    const grouped = new Map<string, Waypoint[]>();
    if (material && props.research) for (const w of props.research.library().waypoints()) {
      if (w.target.kind !== 'passage' && w.target.kind !== 'block') continue;
      const points = grouped.get(w.target.documentId) ?? [];
      points.push(w);
      grouped.set(w.target.documentId, points);
    }
    return grouped;
  });
  const chrome = props.chrome;
  const inspectorVisible = () => chrome.layout.inspector && !chrome.reading();
  const panelIs = (panel: string) => inspectorVisible() && effectivePanel() === panel;
  const effectivePanel=()=>props.arrival && chrome.layout.panel==='Resources'?'Surfaces':chrome.layout.panel;
  const explore = () => !props.arrival && panelIs('Resources'), inspect = () => panelIs('Surfaces');
  const [pan, setPan] = createSignal(false), [temporaryPan, holdPan] = createSignal(false);
  const [discovery, setDiscovery] = createSignal<VaultDiscovery>();
  const [loadingResources, setLoadingResources] = createSignal(false);
  const [resourceError, setResourceError] = createSignal('');
  const [resourceQuery, setResourceQuery] = createSignal('');
  const [resourceLimit, setResourceLimit] = createSignal(100);
  const [addingResource, setAddingResource] = createSignal<Row>();
  const matchingResources = createMemo(() => {
    const rows = discovery()?.documents ?? [];
    const query = resourceQuery().trim().toLowerCase();
    const words = query.split(/\s+/).filter(word => !['a','an','and','at','in','of','the'].includes(word));
    if (!query) return rows;
    return rows.filter(row => {
      const text = (row.title + ' ' + vaultPath(row.location)).toLowerCase();
      return text.includes(query) || (words.length > 0 && words.every(word => text.includes(word)));
    });
  });
  function resourceStatus() {
    if (loadingResources()) return 'Loading Documents…';
    if (resourceError()) return 'Could not load Documents. ' + resourceError();
    const adding = addingResource();
    if (adding) return 'Opening ' + (adding.title || adding.location.filename) + '…';
    const result = discovery();
    if (!result) return '';
    if (!result.complete) return 'Resource listing incomplete. ' + (result.diagnostics[0]?.message ?? 'Refresh to retry.');
    if (!result.documents.length) return 'No native Documents in this Cavern.';
    const count = matchingResources().length;
    if (!count) return 'No Documents match your search.';
    if (count > resourceLimit()) return `Showing ${resourceLimit()} of ${count.toLocaleString()} Documents`;
    return `${count.toLocaleString()} Document${count === 1 ? '' : 's'}`;
  }
  const resourcesBusy = () => loadingResources() || !!addingResource();
  const { bookmarks, scrollPositions, heights } = props.view;
  if (props.initialBookmark && props.active() && !bookmarks.has(props.active()!))
    bookmarks.set(props.active()!, props.initialBookmark);
  const previews = new Map<string, HTMLCanvasElement>();
  const editorCounts = new Map<string, number>();
  const costs = new Map<string, {font:number; annotations:number}>();

  const [mountVersion, mountsChanged] = createSignal(0);
  const [focused, focus] = createSignal<string>(),
    [composing, compose] = createSignal<string>(),
    [gesture, hold] = createSignal<string>();
  const [extent, changed] = createSignal(0);
  const manifest = space.state;
  const sourceHeights = new Map<string, { width: number; height: number }>();
  const gridStep = () => {
    const spacing = manifest().grid.spacing;
    return spacing * 2 ** Math.round(Math.log2(32 / (spacing * zoom())));
  };
  const surfaces = createMemo(() => manifest().surfaces);
  const records = createMemo(() => new Map(surfaces().map((s) => [s.id, s])));
  const collections = createMemo(() => manifest().collections);
  const membership = createMemo(() => memberIndex(collections() ?? []));
  const groupFor = (id:string) => membership().get(id);
  const groupLocked = (id:string) => groupFor(id)?.members.some(key=>records().get(key)?.weighted) ?? false;
  const [arranging,setArranging] = createSignal<{origin:string; collection?:string}>();
  const copyLabels=createMemo(()=>{
    if(!arranging() && !collections()?.length)return;
    const groups=new Map<string,string[]>();
    for(const s of surfaces()){
      if(s.type!=='document-scroll')continue;
      const ids=groups.get(s.ref);
      if(ids)ids.push(s.id);else groups.set(s.ref,[s.id]);
    }
    const labels=new Map<string,string>();
    for(const ids of groups.values())if(ids.length>1)ids.forEach((id,i)=>labels.set(id,' · copy '+(i+1)));
    return labels;
  });
  const memberLabel = (id:string) => {
    const s=records().get(id);
    return s ? title(refFor(s))+(copyLabels()?.get(id)??'') : id;
  };
  async function peekMember(id:string) {
    const surface=records().get(id);
    if (!surface) return 'Occurrence unavailable';
    const key=await props.resolve(refFor(surface),true);
    if (!key) return 'Source unavailable';
    const state=props.editor.repository.readState(), pending=[key];
    for (let visited=0;pending.length && visited<32;visited++) {
      const edge=state.placements[pending.pop()!], content=edge && state.contents[edge.contentKey];
      if (!content) continue;
      if (content.inlineKind==='standoff') {
        let excerpt='';
        for (const atom of logicalInline(state,content)) {
          if(atom.kind==='text')excerpt+=atom.text.slice(0,240-excerpt.length);
          if(excerpt.length>=240)break;
        }
        if(excerpt.trim())return excerpt;
      }
      pending.push(...content.children.slice(0,32).reverse());
    }
    return 'No opening passage available';
  }
  function arrange(action:CollectionAction) {
    try {
      if(composing() || props.editor.selectionGestures.owner()) throw Error('Finish the active text interaction first.');
      const ids='members' in action ? action.members : [];
      for(const id of ids)check(id);
      if('id' in action){const current=collections()?.find(c=>c.id===action.id);if(current)check(current.foreground);}
      space.collection(action);
      if(action.kind==='foreground' || action.kind==='create' || action.kind==='extract') {
        const id=action.kind==='create'?action.members[0]:action.kind==='foreground'?action.member:
          collections()?.find(c=>c.id===action.id)?.foreground ?? action.member;
        props.select(id);
        requestAnimationFrame(()=>{if(alive && props.active()===id)
          port.querySelector<HTMLElement>('[data-occurrence="'+CSS.escape(id)+'"] .collection-index')?.focus({preventScroll:true});});
      }
      return true;
    } catch(error){props.notify(String(error));return false;}
  }
  createEffect(() => {
    const known = records();
    for (const cache of [
      bookmarks,
      props.view.previousReadings,
      props.view.openEdgeTabs,
      props.view.collectionFolds,
      props.view.leafBookmarks,
      scrollPositions,
      heights,
      previews,
      editorCounts,
      costs,
    ]) {
      for (const id of cache.keys()) if (!known.has(id)) cache.delete(id);
    }
  });
  const [papers, setPaper] = createStore<Record<string, RetainedDocumentSession | undefined>>({});
  const [anchorOffsets, setAnchorOffset] = createStore<Record<string, number | undefined>>({});
  const [relink, setRelink] = createSignal<string>();
  const margins = () => props.editor.features.spatialMarginalia && props.editor.features.liminalSpaces;
  const preferredPaper = (s: SpaceSurface) => {
    const chosen = s.note && records().get(s.note.paperId);
    return chosen?.type === 'document-scroll' && chosen.ref === s.ref
      ? chosen
      : manifest().surfaces.find((r) => r.type === 'document-scroll' && r.ref === s.ref);
  };
  function position(s: SpaceSurface): { x: number; y: number } {
    const joined = s.section && joinedPositions().get(s.id);
    if (joined) return joined();
    const n = s.note,
      paper = n?.attachment === 'relative' && preferredPaper(s);
    if (!n || !paper) return { x: s.x, y: s.y };
    const at = position(paper);
    return {
      x: s.x + at.x - n.paperX,
      y: s.y + at.y - n.paperY + (anchorOffsets[s.id] ?? n.anchorY) - n.anchorY,
    };
  }
  const resourceRows = createMemo(() => manifest().resources);
  const resources = createMemo(() => new Map(resourceRows().map((r) => [r.ref, r])));
  const refFor = (s: SpaceSurface) => resources().get(s.ref)!;
  const discoveredById = createMemo(
    () => new Map(discovery()?.documents.map((row) => [row.resourceId, row])),
  );
  const firstOccurrence = createMemo(() => {
    const bySource = new Map<string, string>();
    for (const s of manifest().surfaces) {
      const id = refFor(s).resourceId;
      if (s.type !== 'portal' && !bySource.has(id)) bySource.set(id, s.id);
    }
    return bySource;
  });
  const title = (r: SpaceResource) =>
    r.file?.name || discoveredById().get(r.resourceId)?.title || r.locationHint?.split('/').pop() || r.resourceId;
  const [sectionSizes, setSectionSize] = createStore<
    Record<string, { width: number; height: number } | undefined>
  >({});
  createEffect(() => {
    const known = records();
    for (const id of untrack(() => Object.keys(sectionSizes)))
      if (!known.get(id)?.section) setSectionSize(id, undefined);
  });
  function naturalHeight(s: SpaceSurface) {
    const cached =
      (s.section ? sectionSizes[s.id] : undefined) ??
      heights.get(s.id) ??
      (s.section ? undefined : sourceHeights.get(s.ref));
    if (cached?.width === s.width) return cached.height;
    return cached ? Math.max(160, cached.height * Math.max(1, cached.width / s.width)) : 640;
  }
  const h = (s: SpaceSurface) =>
    furled(s) ? exteriorHeight : eligible(s) && s.exposure?.open.extent !== undefined
      ? exteriorHeight + s.exposure.open.extent : s.type === 'file-material' ? 340 : s.note
      ? Math.max(s.note.leafHeight, heights.get(s.id)?.height ?? 0)
      : s.type === 'resource-card'
        ? 116
        : s.presentation?.mode === 'constrained'
          ? s.presentation.height
          : naturalHeight(s);
  const [materialRoots, setMaterialRoot] = createStore<Record<string, string | undefined>>({});
  const [sourceStatus, setSourceStatus] = createStore<Record<string, string | undefined>>({});
  const [paperWings, setWings] = createStore<Record<string, { left: number; right: number } | undefined>>({});
  createEffect(() => {
    const known = records();
    for (const id of untrack(() => Object.keys(paperWings))) if (!known.has(id)) setWings(id, undefined);
  });
  const wings = (s: SpaceSurface) => (s.presentation?.mode === 'unfurled' ? paperWings[s.id] : undefined);
  // Proposed order is topological for confirmed joins. Share each parent's derived origin down the chain.
  const groups = createMemo(() => manifest().composition?.groups);
  const joinedPositions = createMemo(() => {
    const positions = new Map<string, () => { x: number; y: number }>();
    for (const group of groups() ?? []) {
      if (!group.joins.length) continue;
      const above = new Map(group.joins.map((j) => [j.b, j.a]));
      for (const id of group.proposed) {
        const upper = above.get(id);
        if (!upper) continue;
        const parent = positions.get(upper);
        positions.set(
          id,
          createMemo(() => {
            const a = records().get(upper)!,
              b = records().get(id)!;
            const at = parent?.() ?? a;
            return { x: at.x - (wings(a)?.left ?? 0) + (wings(b)?.left ?? 0), y: at.y + h(a) };
          }),
        );
      }
    }
    return positions;
  });
  function bounds(s: SpaceSurface) {
    const at = position(s),
      w = wings(s);
    return {
      x: at.x - (w?.left ?? 0),
      y: at.y,
      width: s.width + (w?.left ?? 0) + (w?.right ?? 0),
      height: h(s),
    };
  }
  const deskSurfaces=createMemo(()=>{
    if(!collections()?.length)return surfaces();
    return surfaces().filter(s=>{const c=groupFor(s.id);return !c || c.foreground===s.id;});
  });
  const layout = createMemo(() => {
    extent();
    return deskSurfaces().map((s) => ({
      id: s.id,
      objectId: s.ref,
      order: s.z,
      bounds: bounds(s),
    }));
  });
  const limits = createMemo(() => {
    let left = 0,
      top = 0,
      right = 1000,
      bottom = 720;
    for (const { bounds: b } of layout()) {
      left = Math.min(left, b.x);
      top = Math.min(top, b.y);
      right = Math.max(right, b.x + b.width);
      bottom = Math.max(bottom, b.y + b.height);
    }
    // Recomputing the field after a drop must leave room for the current view,
    // including at zoom levels where it is larger than the padded contents.
    // Panning alone doesn't change the field or require another placement scan.
    const view = untrack(viewport);
    return {
      left: Math.min(left - 800, view.x),
      top: Math.min(top - 600, view.y),
      right: Math.max(right + 800, view.x + view.width),
      bottom: Math.max(bottom + 600, view.y + view.height),
    };
  });
  const originTop = createMemo(() => limits().top);
  function sample() {
    if (!port) return;
    const v = {
      x: port.scrollLeft + limits().left,
      y: port.scrollTop + limits().top,
      width: port.clientWidth,
      height: port.clientHeight,
    };
    const before = viewport();
    if (v.x !== before.x || v.y !== before.y || v.width !== before.width || v.height !== before.height) {
      if (chrome.menu() === surfaceMenu) chrome.open('');
      setViewport(v);
    }
  }
  function camera(x: number, y: number, z = zoom()) {
    if (!geometric && z < 0.5 && zoom() >= 0.5)
      for (const paper of port.querySelectorAll<HTMLElement>('.space-sheet[data-live=true]')) {
        const thumbnail = drawDocumentOverview(
          paper,
          Math.min(0.45, 420 / paper.offsetWidth, 720 / paper.offsetHeight),
        );
        previews.set(paper.dataset.occurrence!, thumbnail);
      }
    if (!geometric && z >= 0.5 && zoom() < 0.5) previews.clear();
    setZoom(z);
    port.style.setProperty('--scrollspace-scale', String(z));
    port.scrollLeft = x - limits().left;
    port.scrollTop = y - limits().top;
    sample();
  }
  let generation = 0;
  const [pending, setPending] = createSignal<string>();
  const sessions = props.editor.documentSessions!;
  function supersede() {
    ++generation;
    setPending(undefined);
  }
  const selected = () => records().get(props.active() ?? '');
  const surfaceMenu = 'More selection actions';
  const [menuAnchor, setMenuAnchor] = createSignal<{ id: string; left: number; top: number; above: boolean }>();
  const menuFor = (id: string) => chrome.menu() === surfaceMenu && menuAnchor()?.id === id;
  const menuSurface = () => {
    const id = props.active();
    return id && menuFor(id) ? records().get(id) : undefined;
  };
  function toggleSurfaceMenu(id: string, button: HTMLButtonElement) {
    if (menuFor(id)) { chrome.open(''); return; }
    const frame = port.parentElement!;
    const box = frame.getBoundingClientRect(), trigger = button.getBoundingClientRect();
    const scale = box.width / frame.clientWidth;
    const below = (trigger.bottom - box.top) / scale;
    const above = below > frame.clientHeight / 2;
    setMenuAnchor({ id, left: (trigger.left - box.left) / scale,
      top: above ? (box.bottom - trigger.top) / scale : below, above });
    chrome.open(surfaceMenu);
  }
  function removeSurface(id: string) {
    try {
      check(id);
      space.remove(id);
      port.focus({preventScroll:true});
    } catch (error) {
      props.notify(String(error));
    }
  }
  function reveal(id: string, editing = false, restoreCaret = true) {
    const s = records().get(id);
    if (!s || (composing() && composing() !== id)) return;
    const collection=groupFor(id);
    if (collection && collection.foreground!==id && !arrange({kind:'foreground',id:collection.id,member:id})) return;
    input.finish();
    supersede();
    props.select(id);
    const at = position(s);
    camera(at.x - 32, at.y - 24, editing ? 1 : zoom());
    if (editing && restoreCaret && (s.type === 'document-scroll' || s.type === 'sticky-note')) setPending(id);
  }
  function placePortal(ownerId: string, definition: string, anchor?: Element) {
    const paper = selected();
    if (!paper || refFor(paper).resourceId !== ownerId) return;
    input.finish();
    const view = viewport(),
      box = port.getBoundingClientRect();
    const scale = zoom() * (context.coordinates?.scale() ?? 1);
    const rect = anchor?.getBoundingClientRect();
    const gap = 18,
      {width,height} = initialPortalSize,
      paperBox = bounds(paper);
    let x = paperBox.x + paperBox.width + gap;
    let y = rect ? view.y + (rect.top - box.top) / scale : paperBox.y;
    if (x + width > view.x + view.width && paperBox.x - gap - width >= view.x) x = paperBox.x - gap - width;
    // Stack into the first free gap alongside the selection. A second Portal
    // should leave the first one's text and handles accessible.
    const neighbours = layout()
      .map((placement) => placement.bounds)
      .filter((b) => b.x < x + width + gap && b.x + b.width + gap > x)
      .sort((a, b) => a.y - b.y);
    for (const b of neighbours) {
      if (b.y >= y + height + gap) break;
      if (b.y + b.height + gap > y) y = b.y + b.height + gap;
    }
    const id = space.placePortal(paper.ref, definition, x, y);
    if (x + width > view.x + view.width || x < view.x || y < view.y || y + height > view.y + view.height) {
      const placed = records().get(id);
      if (placed) camera(placed.x - (view.width - width) / 2, placed.y - 32);
    }
  }
  function check(id: string) {
    const session = props.editor.documentSessions
      ?.sessions()
      .find((s) => s.host.ownerKey === props.owner && s.host.slotKey === id);
    if (session) props.editor.documentSessions!.presentations.checkInteraction(session);
  }
  const input = createCanvasInteractions({
    available: () => !composing(),
    parentScale: context.coordinates?.scale,
    layout: () => ({ camera: { x: viewport().x, y: viewport().y, zoom: zoom() }, placements: layout() }),
    camera: (c) => camera(c.x, c.y, c.zoom),
    bounds: (id, b) => {
      const s = records().get(id);
      if (!s) return;
      const before = bounds(s);
      if (composition?.commitMove(id)) return;
      if (input.previewBounds()?.move && (b.x !== before.x || b.y !== before.y)) {
        space.move(b.x + (wings(s)?.left ?? 0), b.y, id);
      } else if (
        b.width !== before.width ||
        (s.note && b.height !== h(s)) ||
        (s.presentation?.mode === 'constrained' && b.height !== s.presentation.height)
      )
        space.update(id, 'Resize surface', {
          width: Math.round(Math.min(4096, Math.max(240, s.width + b.width - before.width))),
          ...(s.note
            ? { note: { ...s.note, leafHeight: Math.max(160, Math.min(1600, Math.round(b.height))) } }
            : {}),
          ...(s.presentation?.mode === 'constrained'
            ? {
                presentation: {
                  mode: 'constrained',
                  height: Math.round(Math.min(16000, Math.max(120, b.height))),
                },
              }
            : {}),
        });
    },
  });
  createEffect(() => {
    const c = input.previewCamera();
    if (c) untrack(() => camera(c.x, c.y, c.zoom));
  });
  let passes = 0;
  const dragId = createMemo(() => input.previewBounds()?.id);
  const visible = createMemo(() => {
    const v = viewport(),
      pins = [pending(), focused(), composing(), gesture(), dragId()];
    passes++;
    return layout()
      .filter(
        ({ id, bounds: b }) =>
          pins.includes(id) ||
          (b.x < v.x + v.width + 64 &&
            b.x + b.width > v.x - 64 &&
            b.y < v.y + v.height + 64 &&
            b.y + b.height > v.y - 64),
      )
      .map((s) => s.id);
  });
  const detail = createMemo<PaperDetail>(previous => {
    if (!geometric) return zoom() < .5 ? 'proxy' : 'live';
    mountVersion();
    const ids = visible().filter(id=>records().get(id)?.type === 'document-scroll' && !furled(records().get(id)!));
    const blocks = ids.reduce((n,id)=>n + (editorCounts.get(id) ?? estimatedEditorsPerPaper),0);
    const samples = ids.map(id=>costs.get(id)).filter(sample=>!!sample);
    const font = samples.length ? samples.reduce((sum,s)=>sum+s.font,0)/samples.length : 16;
    const density = samples.length ? samples.reduce((sum,s)=>sum+s.annotations,0)/samples.length : 0;
    return paperDetail(previous, font * zoom() * (context.coordinates?.scale() ?? 1), ids.length, blocks, density);
  }, 'live');
  // Load cold visible papers in small batches. Leaving the viewport cancels
  // queued work. The selected/source-resolution path always has priority.
  const readingQueue = new Set<() => Promise<void>>();
  let readingBusy = false;
  let readingFrame = 0;
  async function flushReading() {
    readingFrame = 0;
    const next = readingQueue.values().next().value;
    if (next) {
      readingQueue.delete(next);
      readingBusy = true;
      try { await next(); } finally { readingBusy = false; }
    }
    if (alive && readingQueue.size) readingFrame = requestAnimationFrame(flushReading);
  }
  onCleanup(()=>{cancelAnimationFrame(readingFrame);readingQueue.clear();});
  const admitted = createMemo(() => {
    const ids = visible().filter((id) => records().get(id)?.type === 'document-scroll' && !furled(records().get(id)!));
    const pins = [composing(), gesture(), focused(), pending()].filter(
      (id): id is string => !!id && ids.includes(id),
    );
    const preferred = [...new Set([...pins, props.active(), ...ids])].filter(
      (id): id is string => !!id && ids.includes(id),
    );
    mountVersion();
    const required = new Set(pins);
    if (detail() !== 'live') return required;
    const cost = (id: string) => {
      const measured = editorCounts.get(id);
      if (measured !== undefined) return measured;
      const group = records().get(id)?.section;
      const count =
        group &&
        manifest()
          .composition?.groups.find((g) => g.id === group)
          ?.sections.find((s) => s.id === id)?.members.length;
      return typeof count === 'number'
        ? Math.min(visibleEditorBudget, Math.max(count, 1))
        : estimatedEditorsPerPaper;
    };
    let editors = [...required].reduce((total, id) => total + cost(id), 0);
    let wholePapers = [...required].filter((id) => !records().get(id)?.section).length;
    for (const id of preferred) {
      if (required.has(id)) continue;
      if (
        id !== props.active() &&
        required.size &&
        (required.size >= liveCompositionBudget ||
          (!records().get(id)?.section && wholePapers >= livePaperBudget) ||
          editors + cost(id) > visibleEditorBudget)
      )
        continue;
      required.add(id);
      editors += cost(id);
      if (!records().get(id)?.section) wholePapers++;
    }
    return required;
  });
  const liveNotes = createMemo(() => {
    const ids = visible().filter((id) => records().get(id)?.note && margins());
    const pins = [composing(), focused(), gesture(), pending()].filter(
      (id): id is string => !!id && ids.includes(id),
    );
    return new Set(
      !geometric && zoom() < 0.5
        ? pins
        : [...new Set([...pins, props.active(), ...ids])]
            .filter((id): id is string => !!id && ids.includes(id))
            .slice(0, Math.max(4, pins.length)),
    );
  });
  function place(paper: SpaceSurface, noteId: string, key?: string) {
    const session = papers[paper.id];
    const parts = session?.projection.noteSources?.entries(noteId);
    const first = Object.entries(parts ?? {})[0];
    const source = key ?? (first && session?.projection.nodesForContent(first[0])[0]?.key);
    const part = first?.[1][0];
    const element = source && props.editor.mounts.get(source)?.focusElement;
    const marker =
      element && part && element.querySelector('[data-liminal-segment="' + CSS.escape(part.id) + '"]');
    const article = session?.element.closest('.space-sheet');
    const top = article?.getBoundingClientRect().top;
    const scale = (context.coordinates?.scale() ?? 1) * zoom();
    const anchorY =
      top !== undefined && element ? ((marker || element).getBoundingClientRect().top - top) / scale : 32;
    const outer = bounds(paper);
    const right = outer.x + outer.width + 28,
      left = outer.x - 316;
    const x = right + 288 <= viewport().x + viewport().width || left < viewport().x ? right : left;
    let y = outer.y + anchorY;
    for (const item of layout()
      .filter((r) => records().get(r.id)?.note)
      .sort((a, b) => a.bounds.y - b.bounds.y)) {
      const b = item.bounds;
      if (x < b.x + b.width + 8 && x + 288 > b.x && y < b.y + b.height + 12 && y + 220 > b.y)
        y = b.y + b.height + 12;
    }
    const id = space.placeNote(
      paper,
      {
        noteId,
        paperId: paper.id,
        paperX: position(paper).x,
        paperY: outer.y,
        anchorY,
        passageId: part?.passage,
        colour: 'butter',
        attachment: source ? 'relative' : 'fixed',
        connections: true,
        leafHeight: 220,
        continuation: 'cascading',
      },
      x,
      y,
    );
    const v = viewport();
    if (zoom() >= 0.5 && x >= v.x && x + 288 <= v.x + v.width && y >= v.y && y + 220 <= v.y + v.height) {
      supersede();
      props.select(id);
      setPending(id);
    } else reveal(id, true);
  }
  if (margins())
    onCleanup(
      registerNoteDesk(props.editor, props.owner, {
        accepts: (source) =>
          manifest().surfaces.some((s) => s.type === 'document-scroll' && refFor(s).resourceId === source),
        project: (id, source, noteId) => {
          const paper =
            manifest().surfaces.find((s) => s.id === id && s.type === 'document-scroll') ??
            manifest().surfaces.find((s) => s.type === 'document-scroll' && refFor(s).resourceId === source);
          if (paper)
            try {
              place(paper, noteId);
            } catch (e) {
              props.notify(String(e));
            }
        },
        relinking: (id) => {
          const s = records().get(relink() ?? '');
          return !!s && preferredPaper(s)?.id === id;
        },
        attach: (id, owner, selections) => {
          const paper = records().get(id);
          if (!paper || !papers[id]?.current()) return;
          if (props.readOnly(refFor(paper).resourceId)) {
            props.notify('This note’s source is read-only.');
            return;
          }
          try {
            const old = records().get(relink() ?? '');
            if (old?.note) {
              const session = papers[id]!;
              const record = locateNote(
                props.editor.repository.state,
                session.projection.node(session.rootKey)!.placementKey,
                old.note.noteId,
              );
              if (!record || record.owner !== owner.placementKey)
                throw Error('Select a passage on the Page that owns this note.');
              const target = session.projection.nodeForPlacement(record.placement);
              if (!target) throw Error('The note is unavailable.');
              const passageId = crypto.randomUUID();
              associateNote(
                props.editor,
                owner,
                record.edge,
                target.key,
                selections.map((s) => ({ ...s, passageId })),
              );
              space.update(old.id, 'Prefer passage', { note: { ...old.note, passageId, paperId: id } });
              setRelink(undefined);
              return;
            }
            const noteId = isPage(owner.viewType)
              ? addNote(props.editor, owner, 'east', selections)
              : addFirstPageNote(props.editor, owner, 'east', selections).id;
            try {
              place(paper, noteId, selections[0]?.key);
            } catch (e) {
              props.notify('Note created in Right notes. Use Show as Sticky Note to place it. ' + String(e));
            }
          } catch (e) {
            props.notify(String(e));
          }
        },
      }),
    );
  async function navigatePassage(s: SpaceSurface, associate = false) {
    const paper = preferredPaper(s);
    if (!paper) {
      props.notify('Add its source as a scroll to locate the note’s passage.');
      return;
    }
    setRelink(associate ? s.id : undefined);
    reveal(paper.id, false);
    const ticket = generation;
    const current = () =>
      alive && generation === ticket && props.active() === paper.id && records().has(s.id);
    for (let i = 0; i < 120 && current() && !papers[paper.id]; i++) await new Promise(requestAnimationFrame);
    const session = papers[paper.id];
    if (!current() || !s.note || !session) return;
    if (associate) {
      props.notify('Select the new passage and choose Associate Sticky Note Here.');
      return;
    }
    const part = passageParts(session, s.note)[0];
    if (!part) {
      props.notify('Passage unavailable. Use Associate… to link a selection on its owning Page.');
      return;
    }
    await props.editor.focus.ensureRendered(part.key, current);
    if (!current()) return;
    const mount = props.editor.mounts.get(part.key),
      r = noteRange(props.editor, part.key, part.id, s.note.noteId);
    if (!mount || !r) return;
    mount.root.scrollIntoView({ block: 'center', inline: 'nearest' });
    props.editor.focus.request(part.key, { reason: 'sticky-referent', valid: current });
    mount.restoreInlineSelection?.({ anchor: r.start, head: r.end });
  }
  let frame = 0;
  function schedule() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        sample();
      });
  }
  onMount(() => {
    let previous = limits();
    const initial = selected();
    const saved = props.view.camera;
    if (saved) camera(saved.x, saved.y, saved.zoom);
    else camera((initial?.x ?? 0) - 32, (initial?.y ?? 0) - 24);
    onCleanup(() => {
      props.view.camera = { x: viewport().x, y: viewport().y, zoom: zoom() };
    });
    createEffect(() => {
      const next = limits();
      if (next.left !== previous.left || next.top !== previous.top) {
        untrack(() => camera(viewport().x, viewport().y));
      }
      previous = next;
    });
    const size = new ResizeObserver(schedule);
    size.observe(port);
    const end = () => hold(undefined);
    window.addEventListener('pointerdown', supersede, true);
    window.addEventListener('keydown', supersede, true);
    onCleanup(() => {
      window.removeEventListener('pointerdown', supersede, true);
      window.removeEventListener('keydown', supersede, true);
    });
    window.addEventListener('pointerup', end, true);
    window.addEventListener('pointercancel', end, true);
    const wheel = (e: WheelEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const r = port.getBoundingClientRect(),
          outer = context.coordinates?.scale() ?? 1;
        input.wheel(e, { x: (e.clientX - r.left) / outer, y: (e.clientY - r.top) / outer });
      }
    };
    port.addEventListener('wheel', wheel, { passive: false });
    onCleanup(attachScrollTrackpad(port, input, context.coordinates?.scale));
    onCleanup(() => {
      alive = false;
      size.disconnect();
      input.cancel();
      cancelAnimationFrame(frame);
      port.removeEventListener('wheel', wheel);
      window.removeEventListener('pointerup', end, true);
      window.removeEventListener('pointercancel', end, true);
    });
  });
  const [dropped,setDropped]=createSignal<MaterialEntry[]>([]);
  let dragMaterial:{token:string;apply:()=>void}|undefined;
  const [hovered,hover]=createSignal<string>();
  createEffect(()=>{if(!chrome.layout.inspector)hover(undefined);});
  let insertion:{x:number;y:number}|undefined,adding=false;
  const life=new AbortController();
  onCleanup(()=>life.abort());
  function openMaterials(mode:'add'|'search'){insertion=undefined;setDropped([]);props.acquire(mode);}
  async function addFiles(picks:Pick[],signal:AbortSignal){
    if(adding)throw Error('Materials are already being added.');
    adding=true;
    try{
      const prepared=new Map<Pick,MaterialPlacement|undefined>();
      const added:string[]=[],rejected:string[]=[];
      for(const pick of picks){
        const {entry,card,importMarkdown}=pick;
        signal.throwIfAborted();life.signal.throwIfAborted();
        try{
          if(entry.managed && importMarkdown){
            await bytesOf(entry,signal);
            prepared.set(pick,undefined);
          }else if(entry.managed && (formatOf(entry.name)==='native'||/\.json$/i.test(entry.name))){
            const id=await props.selectedFile(entry.managed,signal);
            prepared.set(pick,{resource:{kind:'document',ref:crypto.randomUUID(),resourceId:id,locationHint:entry.path},type:card?'resource-card':'document-scroll',height:card?116:undefined});
          }else{
            const resource=await props.files.identify(entry,signal,space.state().resources);
            prepared.set(pick,{resource,type:'file-material'});
          }
        }catch(e){signal.throwIfAborted();rejected.push(entry.name+' · '+(e as Error).message);}
      }
      // A mixed selection gets a review before any spatial change or Markdown import.
      if(rejected.length)return {added,rejected,available:Array.from(prepared.keys(),p=>p.entry.key)};
      const items:MaterialPlacement[]=[];
      for(const [pick,item] of prepared){
        signal.throwIfAborted();life.signal.throwIfAborted();
        if(item)items.push(item);
        else{
          const id=await props.selectedFile(pick.entry.managed!,signal,true);
          items.push({resource:{kind:'document',ref:crypto.randomUUID(),resourceId:id},type:'document-scroll'});
        }
        added.push(pick.entry.key);
      }
      signal.throwIfAborted();life.signal.throwIfAborted();
      const ids=placeMaterials(space,items,insertion??{x:viewport().x+48,y:viewport().y+48},layout().map(v=>v.bounds),Math.max(viewport().width,1320));
      if(ids?.length){props.placed();props.select(ids[0]);const used=picks.filter(p=>added.includes(p.entry.key)).map(p=>p.entry);
        props.files.recent.splice(0,props.files.recent.length,...[...used,...props.files.recent.filter(e=>!added.includes(e.key))].slice(0,50));}
      return {added,rejected};
    }finally{adding=false;}
  }
  async function dropFiles(entries:Promise<MaterialEntry[]>,at:{x:number;y:number}){
    try{
      const picks=await entries;if(!alive||!picks.length)return;
      insertion=at;const result=await addFiles(picks.map(entry=>({entry,card:false})),life.signal);
      if(result.rejected.length){props.notify(result.rejected.join(' · '));setDropped(picks.filter(p=>!result.added.includes(p.key)));props.acquire('add');}
    }catch(e){if(alive)props.notify(String(e));}
  }
  let listingRequest: Promise<void> | undefined;
  async function refresh(force = false) {
    if (listingRequest) return listingRequest;
    setLoadingResources(true);
    setResourceError('');
    listingRequest = props
      .discover(force)
      .then(
        (result) => {
          if (alive) setDiscovery(result);
        },
        (e) => {
          if (alive) setResourceError(e instanceof Error ? e.message : String(e));
        },
      )
      .finally(() => {
        listingRequest = undefined;
        if (alive) setLoadingResources(false);
      });
    return listingRequest;
  }
  async function add(row: Row, type: 'resource-card' | 'document-scroll', x = viewport().x + 48, y = viewport().y + 48) {
    const listing = discovery(),
      matches = listing?.documents.filter((r) => r.resourceId === row.resourceId);
    if (resourcesBusy() || resourceError()) return;
    if ((!props.arrival && !listing?.complete) || matches?.length !== 1 || ['ambiguous', 'pending', 'unavailable'].includes(row.state)) {
      props.notify('Source identity unavailable. Refresh resources.');
      return;
    }
    props.notify('');
    setAddingResource(row);
    try {
      await props.openSelection(row, type === 'document-scroll');
      if (!alive || listing !== discovery()) return;
      const id = space.addOccurrence(row.resourceId, vaultPath(row.location), x, y, type);
      props.select(id);
    } catch (e) {
      if (alive) props.notify('Could not open ' + (row.title || row.location.filename) + '. ' +
        (e instanceof Error ? e.message : String(e)) + '. Refresh resources and try again.');
    } finally {
      if (alive) setAddingResource(undefined);
    }
  }
  function transform(id: string, kind: 'card' | 'scroll' | 'toggle') {
    try {
      check(id);
    } catch (e) {
      props.notify(String(e));
      return;
    }
    const s = records().get(id)!;
    if (kind === 'card')
      space.update(id, 'Make resource card', { type: 'resource-card', presentation: undefined, width: 270 });
    else if (kind === 'scroll')
      space.update(id, 'Unfurl Document', {
        type: 'document-scroll',
        presentation: { mode: 'unfurled' },
        width: 760,
      });
    else {
      const local = port.querySelector<HTMLElement>(
        '[data-occurrence="' + CSS.escape(id) + '"] .space-local',
      );
      const was = s.presentation?.mode === 'constrained';
      const offset = was ? (local?.scrollTop ?? 0) : Math.max(0, viewport().y - position(s).y);
      space.update(id, was ? 'Unfurl' : 'Constrain', {
        presentation: was ? { mode: 'unfurled' } : { mode: 'constrained', height: 360 },
      });
      camera(viewport().x, position(s).y + (was ? offset : 0) - 12);
      if (local) local.scrollTop = was ? 0 : offset;
    }
  }
  const composition =
    props.editor.features.spatialComposition || manifest().composition
      ? createCompositionDesk({
          editor: props.editor,
          space,
          port: () => port,
          active: props.active,
          session: (id) => papers[id],
          bounds: (s) => {
            extent();
            return bounds(s);
          },
          origin: () => ({ x: limits().left, y: limits().top }),
          visible,
          scale: () => (context.coordinates?.scale() ?? 1) * zoom(),
          reveal: (id) => reveal(id, true),
          select: props.select,
          notify: props.notify,
          composing: () => !!composing(),
          preview: input.previewBounds,
          west: (s) => wings(s)?.left ?? 0,
        })
      : undefined;
  const preview = () => composition?.preview() ?? input.previewBounds();
  const geometry = {
    editor: props.editor,
    port: () => port,
    scale: () => (context.coordinates?.scale() ?? 1) * zoom(),
    records,
    visible,
    viewport,
    bounds: (s: SpaceSurface) => {
      extent();
      return preview()?.id === s.id ? preview()!.bounds : bounds(s);
    },
    dormantHost: (id:string) => {const c=groupFor(id);return c && c.foreground!==id ? records().get(c.foreground) : undefined;},
    materialRoot: (s: SpaceSurface) => materialRoots[s.id],
    westMargin: (s: SpaceSurface) => wings(s)?.left ?? 0,
    origin: () => ({ x: limits().left, y: limits().top }),
    source: (s: SpaceSurface) => refFor(s).resourceId,
    sectionContains: composition?.contains,
    availability: (s: SpaceSurface) => sourceStatus[s.id],
    watchAnchor: watchPassageMembership(props.editor),
    frames: endpointFrames(() => port),
    session: (id: string) => papers[id],
  };
  const research =
    props.research &&
    createResearchDesk(props.research, {
      ...geometry,
      manifest,
      zoom,
      active: selected,
      editing: (id, restore = true) => reveal(id, true, restore),
      title: (s) => title(refFor(s)),
      resolve: async (id) => {
        const ref = manifest().resources.find((r) => r.resourceId === id);
        return ref && props.resolve(ref);
      },
    });
  const connections = props.editor.features.spatialTethers
    ? createTetherDesk({
        ...geometry,
        space,
        owner: props.owner,
        overview: createMemo(() => zoom() < 0.5),
        inspectorOpen: () => panelIs('Tethers'),
        showInspector: open => {
          if (open) chrome.inspect('Tethers');
          else if (panelIs('Tethers')) chrome.prefer({inspector:false});
        },
        session: (id) => papers[id],
        readOnly: props.readOnly,
        notify: props.notify,
        current: (id) => props.active() === id,
        document: async (id) => {
          const ref = manifest().resources.find((r) => r.resourceId === id);
          return ref && props.resolve(ref);
        },
        reveal: (s, editing) => reveal(s.id, editing, false),
      })
    : undefined;
  if (composition && connections) {
    createEffect(() => {
      if (composition.draft()) untrack(() => connections.cancel());
    });
    createEffect(() => {
      if (connections.draft()) untrack(() => { composition.cancel(); composition.show(false); setPan(false); });
    });
  }
  createEffect(() => {
    if (explore()) untrack(() => { if (!discovery()) void refresh(); });
  });
  function resetTool() {
    input.cancel();
    composition?.cancel(); composition?.show(false); connections?.cancel();
    setPan(false); holdPan(false);
  }
  function startTool(tool: 'select'|'pan'|'scissors'|'composition'|'tether') {
    const was = mode();
    resetTool();
    if (was === tool) return;
    if (tool === 'pan') setPan(true);
    if (tool === 'scissors') composition?.startCut();
    if (tool === 'composition') composition?.show(true);
    if (tool === 'tether') connections?.start();
  }
  const mode = () => composition?.draft() ? 'scissors' : connections?.draft() ? 'tether'
    : composition?.panel() ? 'composition' : pan() || temporaryPan() ? 'pan' : 'select';
  const hint = () => {
    if (chrome.reading()) return 'Reading mode';
    if (composition?.draft()) return 'Cut before paragraph ' + (composition.draft()!.index + 1) + ' · ↑ ↓ to choose · Enter to cut';
    if (connections?.draft()) return connections.hint();
    if (composition?.panel()) return 'Arrange and compose Sections';
    if (mode()==='pan') return 'Drag to pan';
    return 'Select or edit · Space + drag to pan';
  };
  createEffect(() => { if (chrome.reading()) untrack(resetTool); });
  function attachNote() {
    const selectedPaper = selected();
    if (!selectedPaper) return;
    const paper = papers[selectedPaper.id], root = paper?.projection.node(paper.rootKey);
    if (!paper || !root || props.readOnly(refFor(selectedPaper).resourceId)) return;
    try {
      const key = props.editor.focus.state.lastFocusedKey ?? props.editor.focus.state.focusedKey;
      const action = key && paper.projection.node(key) && stickyActions(props.editor, key, props.editor.mounts.get(key)?.captureInlineSelection?.()).find(a=>a.label==='Attach Sticky Note');
      if (action) action.run?.();
      else {
        // An unanchored note belongs to the current Page, or to the Document when no Page is focused.
        const owner = key && paper.projection.node(key) && sourceHosts(props.editor, key)[0]?.owner;
        place(selectedPaper, addNote(props.editor, owner || root, 'east'));
      }
    } catch(e) { props.notify(String(e)); }
  }
  onMount(() => {
    const keyboard = (ev:KeyboardEvent) => {
      if (ev.defaultPrevented || ev.isComposing || !(ev.target instanceof Element) ||
          !port.closest('.persistent-space')?.contains(ev.target) || editorInputBoundary(ev) ||
          ev.target.closest('input,textarea,select,[contenteditable=true],[role=textbox]')) return;
      if (ev.key==='Escape' && !chrome.menu() && chrome.layout.overview && !chrome.reading()) {
        chrome.prefer({overview:false}); ev.preventDefault(); ev.stopPropagation();
      } else if (ev.key==='Escape' && !chrome.menu() && (mode()!=='select' || input.owned())) {
        resetTool(); ev.preventDefault(); ev.stopPropagation();
      } else if (ev.code==='Space' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.shiftKey &&
          !ev.target.closest('button,a,summary') && port.contains(ev.target) && !chrome.menu() && !connections?.draft() && !composition?.draft()) {
        holdPan(true); ev.preventDefault();
      }
    };
    const release=(ev:KeyboardEvent)=>{if(ev.code==='Space') holdPan(false);};
    const blur=()=>holdPan(false);
    const capture=(ev:PointerEvent)=>{
      if ((pan() || temporaryPan()) && !chrome.reading() && ev.button===0) {input.start(ev,'pan');ev.stopImmediatePropagation();}
    };
    window.addEventListener('keydown',keyboard);
    window.addEventListener('keyup',release,true); window.addEventListener('blur',blur);
    port.addEventListener('pointerdown',capture,true);
    onCleanup(()=>{window.removeEventListener('keydown',keyboard);window.removeEventListener('keyup',release,true);window.removeEventListener('blur',blur);port.removeEventListener('pointerdown',capture,true);});
  });
  function Surface(p: { id: string }) {
    // Reconciliation removes the keyed child in the same update as its record.
    // Keep the last value available to the child's final cleanup.
    const s = createMemo<SpaceSurface>((previous) => records().get(p.id) ?? previous, records().get(p.id)!);
    const ref = createMemo<SpaceResource>((previous) => resources().get(s().ref) ?? previous, refFor(s()));
    const pageWidths = new Map<string, [number, number]>();
    function reportMargins(page: string, left: number, right: number) {
      if (!left && !right && !untrack(() => visible().includes(p.id) && showPaper())) return;
      if (left || right) pageWidths.set(page, [left, right]);
      else pageWidths.delete(page);
      let west = 0,
        east = 0;
      for (const [l, r] of pageWidths.values()) {
        west = Math.max(west, l);
        east = Math.max(east, r);
      }
      setWings(p.id, { left: west, right: east });
    }
    const collection = createMemo(()=>groupFor(p.id));
    const moveLocked = () => !!s().weighted || groupLocked(p.id);
    const b = () => (preview()?.id === p.id ? preview()!.bounds : undefined);
    const legacyConstrained = () => s().presentation?.mode === 'constrained';
    const materialPaper = createMemo(() => eligible(s()));
    const reading = createMemo(() => materialPaper() ? s().exposure ?? fullReading : fullReading);
    const partial = () => reading().open.extent !== undefined && !reading().furled;
    const constrained = () => legacyConstrained() || partial();
    const [previewOpen, setPreviewOpen] = createSignal(false);
    let article!: HTMLElement, local!: HTMLDivElement;
    const [placement, loaded] = createSignal<string>(),
      [error, failed] = createSignal(''),
      [retry, recheck] = createSignal(0);
    const livePlacement = createMemo(() => {
      const pk = placement();
      if (!pk) return;
      const state = props.editor.repository.state,
        edge = state.placements[pk],
        doc = edge && state.contents[edge.contentKey];
      return doc?.viewType === 'document-block' &&
        ((doc.payload.metadata as { documentId?: string })?.documentId ?? doc.payload.id) === ref().resourceId
        ? pk
        : undefined;
    });
    if (material) {
      createEffect(() => setMaterialRoot(p.id, livePlacement() || undefined));
      onCleanup(() => setMaterialRoot(p.id, undefined));
    }
    const mapped = () =>
      !!research &&
      s().type === 'document-scroll' &&
      !s().section &&
      research.level() !== 'Textual' && !(reading().open.waypointId && focused() === p.id) &&
      composing() !== p.id &&
      gesture() !== p.id;
    const isLive = createMemo(() => !mapped() && (s().note ? liveNotes().has(p.id) : admitted().has(p.id)));
    const paperLevel = (): PaperDetail => {
      if (isLive() && (detail() === 'live' || pending() === p.id || composing() === p.id)) return 'live';
      return detail() === 'proxy' ? 'proxy' : 'text';
    };
    // A small sample from the existing layout frame is sufficient for admission.
    // Accumulate outside Solid and publish after measurement has finished.
    const samples = new Map<string,{font:number;annotations:number}>();
    let sampleFrame = 0;
    const rendering = {
      detail: paperLevel,
      sample(key:string,font:number,annotations:number) {
        const previous = samples.get(key);
        if ((!previous && samples.size >= 8) || (previous?.font===font && previous.annotations===annotations)) return;
        samples.set(key,{font,annotations});
        if (!sampleFrame) sampleFrame=requestAnimationFrame(()=>{
          sampleFrame=0;
          const values=[...samples.values()];
          const font=values.map(s=>s.font).sort((a,b)=>a-b)[values.length >> 1];
          costs.set(p.id,{font,annotations:values.reduce((n,s)=>n+s.annotations,0)/values.length});
          mountsChanged(n=>n+1);
        });
      },
    };
    onCleanup(()=>cancelAnimationFrame(sampleFrame));
    const spatialPaper = () => s().type === 'document-scroll' || (!!s().note && margins());
    const showPaper = () => (!furled(s()) || previewOpen()) && (isLive() || (geometric && !mapped() && spatialPaper()) || previewOpen());
    const editingSurface = () => geometric && !isLive() && !mapped() && spatialPaper();
    const canResume = () => geometric && paperLevel() !== 'live' && !mapped() && spatialPaper();
    const notePlacement = createMemo(() => {
      const doc = livePlacement(),
        n = s().note;
      return doc && n && locateNote(props.editor.repository.state, doc, n.noteId)?.placement;
    });
    createEffect(() => {
      if (!props.arrival && s().type === 'resource-card' && !discovery()) void refresh();
    });
    const availability = () => {
      if(props.arrival && !discovery())return 'Linked Document';
      const row = discoveredById().get(ref().resourceId);
      return row
        ? ['ambiguous', 'pending'].includes(row.state)
          ? 'Identity needs review'
          : 'Available'
        : discovery()?.complete
          ? 'Source unavailable'
          : 'Checking source';
    };

    if (connections) {
      createEffect(() => {
        const status =
          s().type === 'resource-card'
            ? availability()
            : error()
              ? 'Source unavailable'
              : s().note && livePlacement() && !notePlacement()
                ? 'Missing or ambiguous owned note'
                : undefined;
        setSourceStatus(p.id, status === 'Available' ? undefined : status);
      });
      onCleanup(() => setSourceStatus(p.id, undefined));
    }
    const worldY = createMemo(() => position(s()).y - originTop());
    createEffect(() => {
      worldY();
      if (showPaper() && placement() && !constrained()) {
        const frame = requestAnimationFrame(() =>
          port.dispatchEvent(new CustomEvent('scrollspace-origin', { detail: { occurrence: p.id } })),
        );
        onCleanup(() => cancelAnimationFrame(frame));
      }
    });
    createEffect(() => {
      const live = showPaper(),
        r = ref();
      retry();
      let current = true;
      onCleanup(() => {
        current = false;
      });
      if (!live && !furled(s())) return;
      if (untrack(livePlacement) && !untrack(error)) return;
      failed('');
      const resolve = () => untrack(() => props.resolve(r,!!collection())).then(
        (pk) => {
          if (current) {
            loaded(pk);
            props.ready(p.id, pk);
          }
        },
        (e) => {
          if (current) {
            loaded(undefined);
            failed(String(e));
            props.ready(p.id, undefined);
            if (pending() === p.id) supersede();
          }
        },
      );
      if (untrack(isLive) || untrack(placement)) resolve();
      else {
        readingQueue.add(resolve);
        if (!readingBusy && !readingFrame) readingFrame = requestAnimationFrame(flushReading);
        onCleanup(()=>readingQueue.delete(resolve));
      }
    });
    createEffect(() => {
      if (!showPaper() || !placement() || constrained() || previewOpen()) return;
      const observer = new ResizeObserver((entries) => {
        const height = entries[0]?.borderBoxSize[0]?.blockSize,
          width = s().width;
        if (!height || !width || !alive || article.hasAttribute('data-exposing') || furled(s()) || constrained()) return;
        const old = heights.get(p.id);
        if (!old || old.width !== width || old.height !== height) {
          const size = { width, height };
          heights.set(p.id, size);
          if (!s().note && !s().section) sourceHeights.set(s().ref, size);
          batch(() => {
            if (s().section) setSectionSize(p.id, size);
            changed((n) => n + 1);
          });
        }
      });
      observer.observe(article, { box: 'border-box' });
      onCleanup(() => observer.disconnect());
    });
    onCleanup(() => {
      if (local && records().get(p.id)?.presentation?.mode === 'constrained')
        scrollPositions.set(p.id, local.scrollTop);
    });
    const select = () => {
      if (composing() && composing() !== p.id) return;
      props.select(p.id);
    };
    createEffect(() => {
      const pk = s().note ? notePlacement() : placement();
      if (pending() !== p.id || !pk || !isLive()) return;
      const ticket = generation;
      queueMicrotask(async () => {
        const session = sessions
          .sessions()
          .find((s) => s.host.slotKey === p.id && s.host.ownerKey === props.owner);
        const current = () =>
          alive &&
          generation === ticket &&
          props.active() === p.id &&
          !!session?.current() &&
          session.host.activity().active &&
          records().has(p.id);
        if (!current() || !session) return;
        const saved = bookmarks.get(p.id);
        const node = saved
          ? session.projection.nodeForPlacement(saved.placement)
          : Object.values(session.projection.state.nodes).find(
              (n) => props.editor.mounts.get(n.key)?.inputPolicy === 'standoff',
            );
        try {
          if (!node || !(await props.editor.focus.ensureRendered(node.key, current)) || !current()) return;
          const mount = props.editor.mounts.get(node.key);
          if (!mount?.root.isConnected) return;
          props.editor.focus.request(node.key, {
            reason: 'activate-space-occurrence',
            valid: current,
            caret: 'start',
          });
          if (
            saved?.inline &&
            props.editor.repository.state.contents[node.contentKey]?.revision === saved.version
          )
            mount.restoreInlineSelection?.(saved.inline);
        } finally {
          if (generation === ticket) setPending(undefined);
        }
      });
    });
    onMount(() => {
      const start = (event: PointerEvent) => {
        if (composing() && composing() !== p.id) {
          event.preventDefault();
          event.stopImmediatePropagation();
          return;
        }
        select();
        if ((event.target as Element)?.closest('[contenteditable],input,textarea,.cm-editor')) hold(p.id);
      };
      article.addEventListener('pointerdown', start, true);
      onCleanup(() => article.removeEventListener('pointerdown', start, true));
    });
    function rememberText(target: EventTarget | null) {
      if (!geometric || !(target instanceof HTMLElement)) return;
      const hit = props.editor.mounts.resolveElement(target);
      if (hit?.handle.inputPolicy !== 'standoff') return;
      const n = papers[p.id]?.projection.node(hit.nodeKey);
      const primarySet = props.editor.selections.sets[hit.nodeKey];
      const primary = primarySet?.items.find(row=>row.id===primarySet.primaryId);
      const inline = hit.handle.captureInlineSelection?.() ?? (primary && {
        anchor:primary.anchor.boundary.index, head:primary.head.boundary.index,
      });
      if (n && inline) bookmarks.set(p.id,{placement:n.placementKey,version:props.editor.repository.state.contents[n.contentKey].revision,
        selectionRevision:primarySet?.revision,inline});
    }
    const [canReturn, setCanReturn] = createSignal(props.view.previousReadings.has(p.id));
    let readingTicket = 0, directVisit = false, highlightTimer = 0;
    let restoreFold: (() => void) | undefined;
    const offsets = props.view.readingOffsets;
    let pendingOffset: number | undefined;
    const scale = () => (context.coordinates?.scale() ?? 1) * zoom();
    const capacity = () => {
      const mode = s().presentation;
      if (mode?.mode === 'constrained') return Math.max(1,mode.height - exteriorHeight);
      // Sample a clipped body's natural capacity once on gesture or command entry.
      // A cold roll can still restore every unit of its last persisted opening.
      if (partial() && local?.isConnected) return Math.max(1,local.scrollHeight,reading().open.extent ?? 0);
      return Math.max(1,naturalHeight(s()) - exteriorHeight,reading().open.extent ?? 0);
    };
    const visibleExtent = () => reading().furled ? 0 : reading().open.extent ?? capacity();
    const snapshot = (): SurfaceExposure => {
      const current = reading();
      if (current.furled) return current;
      const offset = constrained() ? pendingOffset ?? (papers[p.id] && local?.isConnected ? local.scrollTop : undefined)
        ?? offsets.get(current) ?? current.open.offset : Math.max(0, viewport().y - position(s()).y);
      return { ...current, open: { ...current.open, offset } };
    };
    function allowed() {
      if (composing()) { props.notify('Finish composing before changing the exposure.'); return false; }
      const editor = props.editor, key = editor.focus.state.focusedKey;
      if (input.previewBounds() || editor.selectionGestures.owner() ||
          (key && papers[p.id]?.projection.node(key) && editor.currentTextOperation.active()?.owns(key))) {
        props.notify('Finish the current gesture or text operation first.');
        return false;
      }
      return true;
    }
    function commitReading(value: SurfaceExposure, label = 'Change surface exposure') {
      if (!allowed()) return;
      const old = reading();
      if (old.furled === value.furled && old.open.extent === value.open.extent &&
          old.open.offset === value.open.offset && old.open.waypointId === value.open.waypointId) return;
      if (!old.furled) offsets.set(s().exposure ?? s(), snapshot().open.offset);
      space.update(p.id, label, { exposure: value });
      if (viewport().y >= position(s()).y + h(s())) camera(viewport().x, position(s()).y - 24);
    }
    const runMaterial = (command: 'toggle'|'full'|'partial'|'weight') => {
      if (!allowed()) return;
      if (command === 'weight') space.update(p.id, s().weighted ? 'Remove paperweight' : 'Apply paperweight', {weighted: !s().weighted});
      else {
        const before = snapshot();
        commitReading(command === 'toggle' ? { ...before, furled: !before.furled } : {
          furled:false, open:{offset:before.open.offset, ...(command === 'partial' ? {extent:Math.min(360,capacity())} : {})}
        });
      }
      article.querySelector<HTMLElement>('.material-roll')?.focus({preventScroll:true});
    };
    materialCommands.set(p.id, runMaterial);
    onCleanup(() => { materialCommands.delete(p.id); readingTicket++; clearTimeout(highlightTimer); });
    let collisionAt: number | undefined;
    function previewExtent(value?: number) {
      if (!article) return;
      if (value === undefined) {
        article.removeAttribute('data-exposing');
        article.removeAttribute('data-material-overlap');
        article.style.removeProperty('--drag-height');
        collisionAt = undefined;
        setPreviewOpen(false);
        return;
      }
      if (collisionAt === undefined) {
        const box = bounds(s());
        collisionAt = Infinity;
        for (const other of layout()) {
          const b = other.bounds;
          if (other.id !== p.id && b.y >= box.y + h(s()) && b.x < box.x + box.width && b.x + b.width > box.x)
            collisionAt = Math.min(collisionAt, b.y - box.y);
        }
      }
      article.style.setProperty('--drag-height', value + exteriorHeight + 'px');
      article.setAttribute('data-exposing','');
      article.toggleAttribute('data-material-overlap', value + exteriorHeight > collisionAt);
      setPreviewOpen(value > 0);
    }
    let highlights: ReturnType<typeof props.editor.temporaryRanges.createCollection> | undefined;
    onCleanup(() => highlights?.dispose());
    function follow(w: Waypoint) {
      if (!allowed()) return;
      const pk = livePlacement();
      if (!pk) { props.notify(error() || 'Source unavailable.'); return; }
      const resolved = resolveWaypoint(props.editor, pk, w);
      if (resolved.status !== 'Available target' || !resolved.pk) { props.notify(resolved.status); return; }
      props.view.previousReadings.set(p.id, snapshot()); setCanReturn(true);
      focus(p.id);
      directVisit = true;
      const maximum = capacity();
      const previous = reading().open.extent ?? 320;
      const extent = Math.min(maximum, Math.max(120, previous > 480 ? 320 : previous));
      commitReading({furled:false, open:{extent,offset:0,waypointId:w.id}}, 'Reveal ribbon passage');
      if (directVisit) { directVisit = false; requestVisit(w, true); }
    }
    function back() {
      const previous = props.view.previousReadings.get(p.id);
      if (!previous || !allowed()) return;
      props.view.previousReadings.delete(p.id); setCanReturn(false);
      commitReading(previous, 'Restore preceding reading');
      article.querySelector<HTMLElement>('.material-roll')?.focus({preventScroll:true});
    }
    function requestVisit(w: Waypoint, focusReading: boolean) {
      void visit(w,focusReading).catch(error => {
        if (alive && reading().open.waypointId === w.id) props.notify(String(error));
      });
    }
    async function visit(w: Waypoint, focusReading: boolean, retry = true): Promise<void> {
      const ticket = ++readingTicket;
      const current = () => ticket === readingTicket && alive && !reading().furled && reading().open.waypointId === w.id;
      await new Promise(requestAnimationFrame);
      const session = papers[p.id], root = livePlacement();
      if (!session || !root || !current()) return;
      const found = resolveWaypoint(props.editor, root, w);
      if (found.status !== 'Available target' || !found.pk) { props.notify(found.status); return; }
      const node = session.projection.nodeForPlacement(found.pk);
      const version = node && props.editor.repository.readState().contents[node.contentKey]?.inlineRevision;
      if (node && props.editor.concertina.state.owner) {
        restoreFold?.();
        const range = found.range && props.editor.textRanges.snapshot(node.key,found.range.start,found.range.end);
        restoreFold = props.editor.concertina.revealMarker(node.key, {id:'material-' + w.id,
          anchor:range ? {kind:'text-range',range} : {kind:'block',nodeKey:node.key}});
      }
      if (!node || !await props.editor.focus.ensureRendered(node.key, current) || !current()) {
        if (current()) props.notify('Target is unavailable in this reading.');
        return;
      }
      if (props.editor.repository.readState().contents[node.contentKey]?.inlineRevision !== version) {
        if (retry) return visit(w, focusReading, false);
        props.notify('Passage changed during reveal. Follow the ribbon again.');
        return;
      }
      const mount = props.editor.mounts.get(node.key);
      if (!mount || !local) return;
      const region = local.getBoundingClientRect(), box = mount.focusElement.getBoundingClientRect();
      let target = box;
      if (found.range) {
        const {start,end} = found.range;
        const rects = props.editor.measurements.retainedRangeRects(node.key,start,end,
          props.editor.repository.state.contents[node.contentKey].inlineRevision,box,scale());
        target = rects[0] ?? box;
        highlights ??= props.editor.temporaryRanges.createCollection('material-ribbon-' + crypto.randomUUID());
        highlights.replace([{id:w.id,range:props.editor.textRanges.snapshot(node.key,start,end),
          renderers:[{id:'ribbon',name:'svg-highlight',params:{color:'#e4ba61'}}]}]);
      }
      local.scrollTop += (target.top - region.top) / scale() - local.clientHeight / 3;
      if (focusReading) local.focus({preventScroll:true});
      clearTimeout(highlightTimer);
      highlightTimer = window.setTimeout(() => highlights?.replace([]), 1400);
    }
    createEffect(() => {
      const conf = reading(), se = papers[p.id], pk = livePlacement();
      if (!materialPaper() || conf.furled || !se || !pk) return;
      const offsetKey = untrack(() => s().exposure ?? s());
      const offset = offsets.get(offsetKey) ?? conf.open.offset;
      const id = conf.open.waypointId;
      const w = id && props.research?.library().waypoint(id);
      untrack(() => {
        if (w) { const focus = directVisit; directVisit = false; requestVisit(w, focus); }
        else if (conf.open.extent !== undefined || legacyConstrained()) {
          const expected = conf === fullReading && legacyConstrained() ? scrollPositions.get(p.id) ?? 0 : offset;
          pendingOffset = expected;
          const frame = requestAnimationFrame(() => {
            if (local?.isConnected) local.scrollTop = expected;
            pendingOffset = undefined;
          });
          onCleanup(() => { cancelAnimationFrame(frame); pendingOffset = undefined; });
        } else if (offset) camera(viewport().x, position(s()).y + offset);
      });
      onCleanup(() => { readingTicket++; restoreFold?.(); restoreFold = undefined; highlights?.replace([]); });
    });
    const materialUsed = createMemo(() => materialPaper() && (!!s().exposure || legacyConstrained()));
    createEffect(() => {
      if (!materialUsed() || !props.research) return;
      const lib = props.research.library();
      untrack(() => { void lib.load().catch(e => { if (alive) props.notify(String(e)); }); });
    });
    const coordinates = {
      scale: () => (context.coordinates?.scale() ?? 1) * zoom(),
      scaledScrollport: () => (constrained() ? local : port),
    };
    return (
      <article
        ref={article}
        class="space-sheet"
        data-occurrence={p.id} data-inspector-hover={hovered()===p.id}
        data-kind={s().type}
        data-colour={s().note?.colour}
        data-note-id={s().note?.noteId}
        data-section={s().section}
        data-continuity-focus={composition?.highlighted(s())}
        data-collection={collection()?.id} data-modality={collection()?.modality}
        data-mode={s().presentation?.mode} data-exposure={eligible(s()) ? exposureState(s()) : undefined}
        data-weighted={s().weighted || undefined}
        data-selected={props.active() === p.id}
        data-live={isLive()}
        data-detail={geometric && !mapped() && spatialPaper() ? paperLevel() : undefined}
        tabIndex={canResume() ? 0 : undefined}
        onDblClick={e => {if (canResume() && !(e.target as Element).closest('button,header,[contenteditable=true]')) reveal(p.id,true);}}
        onKeyDown={e => {if(e.target===article && e.key==='Enter' && canResume()){e.preventDefault();reveal(p.id,true);}}}
        style={{
          '--sticky-leaf-height': s().note ? s().note!.leafHeight + 'px' : undefined,
          '--paper-west': (wings(s())?.left ?? 0) + 'px',
          '--paper-east': (wings(s())?.right ?? 0) + 'px',
          left: (b()?.x ?? bounds(s()).x) - limits().left + 'px',
          top: (b()?.y ?? position(s()).y) - limits().top + 'px',
          width: (b()?.width ?? bounds(s()).width) + 'px',
          'z-index': s().z,
          height:
            s().type === 'file-material' ? '340px' : s().type === 'resource-card'
              ? '116px'
              : constrained()
                ? (b()?.height ?? h(s())) + 'px'
                : !showPaper()
                  ? h(s()) + 'px'
                  : undefined,
        }}
        onPointerDown={e=>{if(e.button===0 && s().type==='file-material')select();}}
        onFocusIn={() => {
          select();
          if (isLive() || s().type === 'portal') focus(p.id);
        }}
        onFocusOut={event => {
          rememberText(event.target);
          queueMicrotask(() => {
            if (focused() === p.id && !article.contains(document.activeElement)) focus(undefined);
          });
        }}
        onCompositionStart={() => compose(p.id)}
        onCompositionEnd={() => compose(undefined)}
      >
        <Show when={collection()}>{c=><CollectionControls collection={c()} label={memberLabel} peek={peekMember}
          act={arrange} manage={()=>setArranging({origin:p.id,collection:c().id})}/>}</Show>
        {composition && <composition.Edges surface={s()} />}
        <header>
          {connections && (
            <button
              aria-label={connections.draft() ? 'Choose surface endpoint' : 'Create Tether from Here'}
              title="Connect this occurrence"
              onClick={() => connections.choose(connections.surfaceEndpoint(s()))}
            >
              ↗
            </button>
          )}
          <Show when={s().weighted}><button class="material-weight" aria-label="Remove paperweight" title="Position locked · Remove paperweight" onClick={() => runMaterial('weight')}>◆</button></Show>
          <strong>
            {s().type === 'portal' ? props.portalTitle?.(p.id) || 'Portal' : s().note ? 'Margin note' : s().section && composition ? composition.label(s()) : title(ref())}
          </strong>
          <button
            class="space-grip" disabled={moveLocked()}
            aria-label={collection() ? 'Move collection' : s().type === 'portal' ? 'Move Portal' : 'Move Scroll'}
            title="Move scroll · arrow keys move by one grid interval"
            onPointerDown={(e) => {
              select();
              if (!moveLocked()) input.start(e, 'move', p.id);
            }}
            onKeyDown={(e) => {
              const d: Record<string, number[]> = {
                ArrowUp: [0, -1],
                ArrowDown: [0, 1],
                ArrowLeft: [-1, 0],
                ArrowRight: [1, 0],
              };
              if (d[e.key] && !moveLocked()) {
                e.preventDefault();
                const move = composition?.moveByKeyboard ?? space.move;
                move(
                  position(s()).x + d[e.key][0] * manifest().grid.spacing,
                  position(s()).y + d[e.key][1] * manifest().grid.spacing,
                  p.id,
                );
              }
            }}
          >
            ⠿
          </button>
          <Show when={s().type === 'document-scroll'}>
            <button
              title={legacyConstrained() ? 'Unfurl' : 'Constrain'}
              aria-label={legacyConstrained() ? 'Unfurl' : 'Constrain'}
              onClick={() => transform(p.id, 'toggle')}
            >
              {legacyConstrained() ? '↕' : '↧'}
            </button>
          </Show>
          <div class="scroll-disclosure" data-expanded={menuFor(p.id)}>
            <button type="button" class="scroll-action" aria-label="Surface actions" title="Surface actions"
              aria-expanded={menuFor(p.id)} onClick={event => {
                select();
                if (props.active() === p.id) toggleSurfaceMenu(p.id, event.currentTarget);
              }}><IconDots/></button>
          </div>
          <Action label="Close surface" class="scroll-close-surface" icon={<IconX/>}
            tip={s().section ? 'Restore the original paper before removing this Section.' : 'Close surface'}
            disabled={!!s().section || !!collection()} run={() => removeSurface(p.id)}/>
        </header>
        <Show when={eligible(s())}>
          <div class="material-edge-strip" data-shared-edge={(position(s()).x - viewport().x) * zoom() < 170}>
          <MaterialTabs editor={props.editor} root={livePlacement()} owner={props.owner} occurrence={p.id}
            source={ref().resourceId} active={props.active() === p.id} readOnly={props.readOnly(ref().resourceId)}
            openTabs={props.view.openEdgeTabs} blocked={() => !!composing()}/>
          <MaterialRibbons points={ribbonsBySource().get(ref().resourceId) ?? []} follow={follow}
            back={canReturn() ? back : undefined}/>
          </div>
        </Show>
        <Show when={!furled(s()) || previewOpen()}>
        <Show
          when={s().note}
          fallback={
            <>
              {' '}
              <Show
                when={s().type === 'document-scroll'}
                fallback={<Show when={s().type==='file-material'} keyed fallback={<Show when={s().type === 'portal'} fallback={
                  <section class="space-card">
                    <small>
                      Document · {availability()} {props.dirty(ref().resourceId) ? '· Unsaved source' : ''}
                    </small>
                    <button onClick={() => transform(p.id, 'scroll')}>Unfurl Document</button>
                  </section>}>
                  <div class="space-portal-body">
                    <Show when={props.portals && props.editor.features.scrollPortalSurfaces && ref().resourceId} keyed fallback={<p>Portal Surfaces are disabled.</p>}>
                      {ownerId=><ReactiveViewProvider editor={props.editor} projection={context.projection} coordinates={coordinates}>
                        {props.portals!(ownerId, undefined, {
                          occurrenceId:p.id, definitionId:()=>s().portalId!,
                          relink:(owner,definition)=>{
                            const ref=resourceRows().find(r=>r.resourceId===owner);
                            if (ref) space.relinkPortal(p.id,ref.ref,definition);
                          }
                        })}
                      </ReactiveViewProvider>}
                    </Show>
                  </div>
                </Show>}><MaterialView resource={ref()} files={props.files}/></Show>}
              >
                <Show
                  when={showPaper()}
                  fallback={
                    <Show
                      when={mapped() && research}
                      fallback={
                        <div class="space-lightweight">
                          {previews.get(p.id)}
                          <button class="space-overview-paper" onClick={() => reveal(p.id, true)}>
                            Return to Editing
                          </button>
                        </div>
                      }
                    >
                      {research && <research.Overview surface={s()} />}
                    </Show>
                  }
                >
                  <div
                    class="space-local" inert={editingSurface()} tabindex="-1" aria-label="Document reading position"
                    onScroll={e => {
                      if (!constrained() || pendingOffset !== undefined || !papers[p.id] || !e.currentTarget.isConnected) return;
                      const offset = e.currentTarget.scrollTop;
                      if (partial()) offsets.set(reading(),offset);
                      else scrollPositions.set(p.id,offset);
                    }}
                    ref={(el) => {
                      local = el;
                      if (legacyConstrained() && !partial())
                        queueMicrotask(() => {
                          el.scrollTop = scrollPositions.get(p.id) ?? 0;
                        });
                    }}
                  >
                    <Show
                      when={livePlacement()}
                      keyed
                      fallback={
                        <div class="space-placeholder">
                          {error() || (placement() ? 'Source Document unavailable' : 'Resolving source…')}{' '}
                          <Show when={error() || placement()}>
                            <button onClick={() => void refresh(true).then(() => recheck((n) => n + 1))}>
                              Retry source resolution
                            </button>
                          </Show>
                        </div>
                      }
                    >
                      {(pk) => (
                        <RetainedDocumentHost
                          kind="scrollspace"
                          ownerKey={props.owner}
                          slotKey={p.id}
                          placement={pk}
                          selected={true}
                          active={props.active() === p.id}
                          sourceDocumentId={ref().resourceId}
                          render={(session) => {
                            setPaper(p.id, () => session);
                            const fold=props.view.collectionFolds.get(p.id);
                            if(fold){props.view.collectionFolds.delete(p.id);props.editor.concertina.restoreView(session.projection,fold);}
                            onCleanup(()=>{
                              if(groupFor(p.id)){
                                const reading=props.editor.concertina.suspendView(session.projection);
                                if(reading)props.view.collectionFolds.set(p.id,reading);
                              }
                            });
                            onCleanup(() => setPaper(p.id, undefined));
                            onCleanup(session.host.useContentCoordinates(coordinates));
                            // Mount changes are batched. Keystrokes in an existing row
                            // neither enumerate DOM nodes nor recompute admission.
                            const editors = new Set<string>();
                            let frame = 0;
                            function scheduleCount() {
                              if (frame) return;
                              frame = requestAnimationFrame(() => {
                                frame = 0;
                                if (!isLive() || editorCounts.get(p.id) === editors.size) return;
                                editorCounts.set(p.id, editors.size);
                                mountsChanged((n) => n + 1);
                              });
                            }
                            onCleanup(
                              props.editor.mounts.subscribe(
                                (key, handle) => {
                                  if (
                                    !['standoff', 'native-text'].includes(handle.inputPolicy) ||
                                    !session.projection.node(key)
                                  )
                                    return;
                                  editors.add(key);
                                  scheduleCount();
                                },
                                (key) => {
                                  if (editors.delete(key)) scheduleCount();
                                },
                              ),
                            );
                            onCleanup(() => cancelAnimationFrame(frame));
                            const partition = composition?.filter(s, session);
                            const body = (parent: string, keys: readonly string[]) => {
                              const selected = partition?.(parent, keys) ?? keys;
                              return eligible(s()) && parent === session.rootKey
                                ? selected.filter(key => session.projection.node(key)?.viewType !== 'sticky-tab-row-block') : selected;
                            };
                            return (
                              <SectionBody.Provider value={body}>
                                <PaperDetailContext.Provider value={geometric ? rendering : undefined}><PaperMargins.Provider value={reportMargins}>
                                  <TransientDocumentView
                                    editor={props.editor}
                                    placement={pk}
                                    selected={false}
                                    contentCoordinates={coordinates}
                                    bookmark={() => bookmarks.get(p.id)}
                                    remember={(v) => bookmarks.set(p.id, v)}
                                  />
                                </PaperMargins.Provider></PaperDetailContext.Provider>
                              </SectionBody.Provider>
                            );
                          }}
                        />
                      )}
                    </Show>
                  </div>
                </Show>
              </Show>
            </>
          }
        >
          {(getNote) => (
            <Show
              when={showPaper()}
              fallback={
                <button onClick={() => reveal(p.id, true)}>
                  {margins() ? 'Return to note' : 'Spatial marginalia disabled'}
                </button>
              }
            >
              <div class="sticky-links">
                <StickyAssociation
                  editor={props.editor}
                  note={getNote()}
                  article={() => article}
                  session={() => papers[preferredPaper(s())?.id ?? '']}
                  scale={coordinates.scale}
                  invalidate={() => [position(s()).x, position(s()).y, s().width, preferredPaper(s())?.width]}
                  align={(y) => {
                    if (Math.abs((anchorOffsets[p.id] ?? getNote().anchorY) - y) > 0.5)
                      setAnchorOffset(p.id, y);
                  }}
                  reveal={() => void navigatePassage(s())}
                  relink={() => void navigatePassage(s(), true)}
                />
              </div>
              <Show
                when={notePlacement()}
                keyed
                fallback={
                  <p class="sticky-unavailable">
                    {error() ||
                      (livePlacement()
                        ? 'Owned note unavailable. Restore it in its Drawer.'
                        : 'Resolving source…')}
                  </p>
                }
              >
                {(pk) => (
                  <RetainedDocumentHost
                    documentChrome={false}
                    passive={props.readOnly(ref().resourceId)}
                    kind="scrollspace"
                    ownerKey={props.owner}
                    slotKey={p.id}
                    placement={pk}
                    selected={true}
                    active={props.active() === p.id}
                    sourceDocumentId={ref().resourceId}
                    render={(session) => {
                      setPaper(p.id, () => session);
                      onCleanup(() => setPaper(p.id, undefined));
                      onCleanup(session.host.useContentCoordinates(coordinates));
                      return (
                        <PaperDetailContext.Provider value={geometric ? rendering : undefined}><StickyLeaves
                          editor={props.editor}
                          session={session}
                          note={getNote()}
                          scale={coordinates.scale}
                          bookmark={() => props.view.leafBookmarks.get(p.id)}
                          remember={(id) => props.view.leafBookmarks.set(p.id, id)}
                          inert={editingSurface()}
                        /></PaperDetailContext.Provider>
                      );
                    }}
                  />
                )}
              </Show>
            </Show>
          )}
        </Show>
        </Show>
        <Show when={eligible(s())}>
          <RolledEdge state={snapshot} extent={visibleExtent} capacity={capacity}
            scale={scale} allowed={allowed} preview={previewExtent} commit={commitReading} label={title(ref())}/>
        </Show>
        <button
          class="space-resize"
          aria-label="Resize surface"
          title="Resize surface"
          onPointerDown={(e) => {
            select();
            input.start(e, 'resize', p.id);
          }}
        >
          ◢
        </button>
      </article>
    );
  }
  const size = (field: 'width' | 'height', value: number) => {
    const s = selected();
    if (!s || !Number.isFinite(value)) return;
    if (field === 'width')
      space.update(s.id, 'Resize width', { width: Math.max(240, Math.min(4096, value)) });
    else if (s.note)
      space.update(s.id, 'Resize leaf', {
        note: { ...s.note, leafHeight: Math.max(160, Math.min(1600, value)) },
      });
    else
      space.update(s.id, 'Resize height', {
        presentation: { mode: 'constrained', height: Math.max(120, Math.min(16000, value)) },
      });
  };
  function fitDocument(whole: boolean) {
    input.finish();
    const s = selected();
    if (!s) return;
    const scale = Math.min(
      4,
      (port.clientWidth * zoom() - 48) / bounds(s).width,
      whole ? (port.clientHeight * zoom() - 48) / h(s) : 4,
    );
    camera(bounds(s).x - 24 / scale, position(s).y - 24 / scale, scale);
  }
  return (
    <div
      class="space-desk"
      data-tool={mode()} data-traversal={research?.marked()}
      data-map-inventories={research?.work()}
      data-spatial-lines={research?.layers['Spatial connections']}
      data-liminal-lines={connections?.liminal()}
      data-tether-tool={!!connections?.draft()}
    >
      <Show when={arranging()} keyed>{draft=><CollectionDialog origin={draft.origin} collection={collections()?.find(c=>c.id===draft.collection)}
        candidates={surfaces().filter(s=>s.type==='document-scroll' && !s.section && !groupFor(s.id)).map(s=>s.id)}
        label={memberLabel} apply={arrange} close={()=>setArranging(undefined)}/>}</Show>
      <Show when={props.materialDialog}>{mode=><MaterialBrowser files={props.files} workingFolder={props.workingFolder} search={mode()==='search'} initial={dropped()} indexStatus={props.indexStatus}
        present={entry=>manifest().resources.some(r=>entry.managed?r.locationHint===entry.path:props.files.entries.get(r.resourceId)?.key===entry.key)}
        reveal={async(entry,signal)=>{
          const id=entry.managed&&(formatOf(entry.name)==='native'||/\.json$/i.test(entry.name))?await props.selectedFile(entry.managed,signal):(await props.files.identify(entry,signal,manifest().resources)).resourceId;
          signal.throwIfAborted();const placed=surfaces().find(s=>refFor(s).resourceId===id);
          if(!placed)throw Error('This version has no occurrence in the Space.');reveal(placed.id);
        }}
        drag={(transfer,apply)=>{const token=crypto.randomUUID();dragMaterial={token,apply};transfer.setData('application/x-scroll-materials',token);transfer.effectAllowed='copy';}}
        endDrag={()=>{dragMaterial=undefined;}} close={()=>{dragMaterial=undefined;insertion=undefined;setDropped([]);props.closeMaterials();}} add={addFiles}/>}</Show>
      <div class="space-bench">
        <div class="space-camera-frame">
          <Show when={!chrome.reading()}>
            <Show when={!props.libraryOpen && !surfaces().length && !explore()}>
              <Show when={props.arrival} fallback={<button class="scroll-empty-add" onClick={() => chrome.inspect('Resources')}>Add Document from Vault</button>}>
                <Show when={!props.welcome}><div class="scroll-empty-invite"><h2>What are you exploring?</h2><p>Begin with a question, a collection of documents or a spark of curiosity.</p>
                  <button class="scroll-primary" onClick={()=>openMaterials('add')}>Add materials</button> <button onClick={()=>openMaterials('search')}>Search files</button>
                  <small>Or drop files anywhere on the canvas</small></div></Show>
              </Show>
            </Show>
            <Show when={chrome.layout.palette}>
              <nav class="scroll-palette" aria-label="Spatial tools">
                <Action label="Select" icon={<IconPointer/>} pressed={mode()==='select'} run={()=>startTool('select')}/>
                <Action label="Pan" icon={<IconHandStop/>} pressed={mode()==='pan'} run={()=>startTool('pan')}/>
                <Show when={props.editor.features.spatialComposition && composition && (!props.arrival || selected()?.type==='document-scroll')}><hr/>
                  <Action label="Scissors" icon={<IconScissors/>} pressed={mode()==='scissors'} run={()=>startTool('scissors')}/>
                  <Action label="Composition" icon={<IconBlocks/>} pressed={mode()==='composition'} run={()=>startTool('composition')}/>
                </Show>
                <Show when={connections && (!props.arrival || selected())}><Action label="Tether" icon={<IconLink/>} pressed={mode()==='tether'} run={()=>startTool('tether')}/></Show>
                <Show when={(research || margins()) && (!props.arrival || selected()?.type==='document-scroll')}><hr/></Show>
                <Show when={research && (!props.arrival || selected()?.type==='document-scroll')}><Action label="Mark source" icon={<IconBookmark/>} disabled={!selected() || selected()?.type==='portal'} run={()=>research!.documentPoint()}/></Show>
                <Show when={margins() && (!props.arrival || selected()?.type==='document-scroll')}><Action label="Add sticky note" icon={<IconNote/>} disabled={!selected() || !papers[selected()!.id] || !!selected()?.note || props.readOnly(refFor(selected()!).resourceId)} run={attachNote}/></Show>
              </nav>
            </Show>
            <Show when={menuSurface()}>{item =>
              <div class="scroll-disclosure scroll-popover scroll-surface-menu" data-expanded="true" role="group"
                aria-label={surfaceMenu} style={{
                  left: `clamp(4px, ${menuAnchor()!.left}px, max(4px, 100% - 184px))`,
                  [menuAnchor()!.above ? 'bottom' : 'top']: `${menuAnchor()!.top + 4}px`,
                }}
                ref={el => queueMicrotask(() => el.querySelector('button')?.focus({preventScroll:true}))}
                onClick={event => { if ((event.target as Element).closest('button')) chrome.open(''); }}>
                <Show when={props.editor.features.materialCollections && item().type==='document-scroll' && !item().section && !groupFor(item().id)}>
                  <button onClick={()=>setArranging({origin:item().id})}>Create Stack…</button>
                </Show>
                <Show when={eligible(item())}>
                  <button onClick={() => materialCommands.get(item().id)?.('toggle')}>{furled(item()) ? 'Restore exposure' : 'Furl surface'}</button>
                  <button onClick={() => materialCommands.get(item().id)?.('partial')}>Expose a reading window</button>
                  <button onClick={() => materialCommands.get(item().id)?.('full')}>Expose entire surface</button>
                  <button onClick={() => materialCommands.get(item().id)?.('weight')}>{item().weighted ? 'Remove paperweight' : 'Apply paperweight'}</button>
                </Show>
                <Show when={item().section}><button onClick={()=>startTool('composition')}>Section composition</button></Show>
                <Show when={item().note?.passageId}><button onClick={()=>void navigatePassage(item())}>Reveal passage</button></Show>
                <Show when={item().type !== 'portal' && item().type !== 'file-material'}>
                  <button onClick={()=>props.openFlint()}>Open in Flint</button>
                  <button onClick={()=>props.openFlint(true)}>Switch to Flint</button>
                  <button onClick={()=>reveal(item().id,true)}>Return to Scroll</button>
                </Show>
                <button onClick={()=>fitDocument(true)}>Fit selected surface</button>
                <button onClick={()=>chrome.inspect('Surfaces')}>Inspect surface</button>
                {connections && <button onClick={()=>connections.choose(connections.surfaceEndpoint(item()))}>Tether this surface</button>}
                <Show when={panelIs('Tethers') && connections?.editing()}>{t=><>
                  <button onClick={()=>void connections?.reveal(t().a,t().id,'a')}>Go to start</button>
                  <button onClick={()=>void connections?.reveal(t().b,t().id,'b')}>Go to end</button>
                </>}</Show>
              </div>}
            </Show>
          </Show>
          <Show when={props.portals && !chrome.reading() && (selected()?.type === 'portal' ? refFor(selected()!).resourceId :
            selected()?.type === 'document-scroll' && papers[selected()!.id]?.sourceDocumentId)} keyed>
            {id => props.portals!(id, props.editor.features.scrollPortalSurfaces ? (definition,anchor)=>placePortal(id,definition,anchor) : undefined)}
          </Show>
          <Show when={research && chrome.layout.overview && !chrome.reading()}>
            <section class="scroll-map-popover" aria-label="Map view"><header>Overview<Action label="Close overview" icon={<IconX/>} run={()=>chrome.prefer({overview:false})}/></header>{research && <research.MapSettings/>}</section>
          </Show>
          <div
            class="space-camera"
            role="region"
            aria-label="Space viewport"
            tabindex="0"
            ref={port}
            onScroll={schedule}
            onPointerDown={(e) => {
              // Menus mounted in the application overlay bubble through their Solid owner.
              if(props.arrival && e.button===0 && !(e.target as Element).closest('.space-sheet,[data-tether-id]') && mode()==='select')props.select('');
              if (
                port.contains(e.target as Node) &&
                !(e.target as Element).closest('.space-sheet,[data-tether-id]')
              )
                input.start(e, 'pan');
            }}
            onDragOver={(e) => {
              if (e.dataTransfer?.types.includes('application/x-mutable-resource') || props.arrival && (e.dataTransfer?.types.includes('Files')||e.dataTransfer?.types.includes('application/x-scroll-materials'))) e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              if(dragMaterial&&e.dataTransfer?.getData('application/x-scroll-materials')===dragMaterial.token){
                const rect=port.getBoundingClientRect(),scale=zoom()*(context.coordinates?.scale()??1);
                insertion={x:port.scrollLeft+limits().left+(e.clientX-rect.left)/scale,y:port.scrollTop+limits().top+(e.clientY-rect.top)/scale};
                dragMaterial.apply();dragMaterial=undefined;return;
              }
              if(props.arrival && e.dataTransfer?.files.length){
                const rect=port.getBoundingClientRect(),scale=zoom()*(context.coordinates?.scale()??1);
                const at={x:port.scrollLeft+limits().left+(e.clientX-rect.left)/scale,y:port.scrollTop+limits().top+(e.clientY-rect.top)/scale};
                const entries=Array.from(e.dataTransfer.items).filter(i=>i.kind==='file').map(async item=>{
                  const file=item.getAsFile();
                  const handle=await (item as DataTransferItem & {getAsFileSystemHandle?():Promise<Grant>}).getAsFileSystemHandle?.().catch(()=>undefined);
                  if(!file||handle?.kind==='directory')throw Error('Choose a folder in Add materials to browse its contents.');
                  return {key:crypto.randomUUID(),name:file.name,path:file.name,...(handle?{handle}:{file})};
                });
                void dropFiles(Promise.all(entries),at);return;
              }
              const row = discovery()?.documents.find(
                (r) => r.resourceId === e.dataTransfer?.getData('application/x-mutable-resource'),
              );
              if (!row) return;
              const rect = port.getBoundingClientRect(),
                scale = zoom() * (context.coordinates?.scale() ?? 1);
              void add(
                row,
                'document-scroll',
                port.scrollLeft + limits().left + (e.clientX - rect.left) / scale,
                port.scrollTop + limits().top + (e.clientY - rect.top) / scale,
              );
            }}
          >
            <div
              class="space-field"
              data-distant={geometric && zoom()<.16}
              data-grid={manifest().grid.style}
              data-visibility-passes={(visible(), passes)}
              style={{
                width: limits().right - limits().left + 'px',
                height: limits().bottom - limits().top + 'px',
                'background-size': gridStep() + 'px ' + gridStep() + 'px',
                'background-position': -limits().left + 'px ' + -limits().top + 'px',
              }}
            >
              {composition && <composition.Layer />}
              {connections && <connections.Layer />}
              {research && <research.Layer />}
              <For each={visible()}>{(id) => <Surface id={id} />}</For>
            </div>
          </div>
        </div>
        {composition && <composition.Panel/>}
        <Show when={inspectorVisible()}>
          <InspectorFrame modern={props.arrival} chrome={chrome}>
            <nav aria-label="Inspector panels"><For each={inspectorPanels.filter(panel=>(!props.arrival||panel!=='Resources')&&(connections || (panel!=='Connections' && panel!=='Tethers')))}>{panel=>
              <button aria-pressed={panelIs(panel)} onClick={()=>chrome.inspect(panel)}>{panel}</button>
            }</For></nav>
            {connections && <><connections.Inspector/><Show when={panelIs('Connections')}><aside aria-label="Connection visibility"><connections.VisibilityControls/></aside></Show></>}
        <Show when={explore()}>
          <aside aria-label="Resource Explorer">
            <button disabled={resourcesBusy()} onClick={() => void refresh(true)}>Refresh resources</button>
            <input type="search" aria-label="Find a Document" placeholder="Find a Document" value={resourceQuery()}
                onInput={e => { setResourceQuery(e.currentTarget.value); setResourceLimit(100); }} />
            <small role="status">{resourceStatus()}</small>
            <For each={matchingResources().slice(0, resourceLimit())}>
              {(row) => (
                <div
                  draggable={!['ambiguous', 'pending'].includes(row.state)}
                  onDragStart={(e) =>
                    e.dataTransfer?.setData('application/x-mutable-resource', row.resourceId)
                  }
                >
                  <strong>{row.title || row.location.filename}</strong>
                  <small>{vaultPath(row.location)}</small>
                  <Show when={firstOccurrence().get(row.resourceId)}>
                    {(existing) => (
                      <button onClick={() => reveal(existing(), true)}>Reveal existing occurrence</button>
                    )}
                  </Show>
                  <button disabled={resourcesBusy() || !!resourceError()} onClick={() => void add(row, 'document-scroll')}>{addingResource() === row ? 'Opening…' : 'Add as Scroll'}</button>
                  <button disabled={resourcesBusy() || !!resourceError()} onClick={() => void add(row, 'resource-card')}>Add as Resource Card</button>
                </div>
              )}
            </For>
            <Show when={matchingResources().length > resourceLimit()}>
              <button onClick={() => setResourceLimit(n => n + 100)}>Show more Documents</button>
            </Show>
          </aside>
        </Show>
        <Show when={inspect()}>
          <aside aria-label="Surface Inspector">
            <For each={manifest().surfaces}>
              {(s) => (
                <button data-occurrence-id={s.id} onPointerEnter={()=>hover(s.id)} onPointerLeave={()=>hover(undefined)} onClick={() => reveal(s.id)}>
                  {s.type === 'portal' ? 'Portal · ' + (props.portalTitle?.(s.id) || title(refFor(s))) : s.section && composition ? composition.label(s) : title(refFor(s))} ·{' '}
                  {Math.round(position(s).x)}, {Math.round(position(s).y)}
                </button>
              )}
            </For>
            <Show when={selected()}>
              {(get) => {
                const s = get;
                return (
                  <div>
                    <label>
                      Width{' '}
                      <input
                        type="number"
                        value={s().width}
                        onChange={(e) => size('width', e.currentTarget.valueAsNumber)}
                      />
                    </label>
                    <Show when={s().note}>
                      {(n) => (
                        <>
                          <label>
                            Paper colour{' '}
                            <select
                              value={n().colour}
                              onChange={(e) =>
                                space.update(s().id, 'Change paper colour', {
                                  note: {
                                    ...n(),
                                    colour: e.currentTarget.value as StickyPresentation['colour'],
                                  },
                                })
                              }
                            >
                              <For each={noteColours}>{(c) => <option value={c}>{c}</option>}</For>
                            </select>
                          </label>
                          <label>
                            Continuation{' '}
                            <select
                              value={n().continuation}
                              onChange={(e) =>
                                space.update(s().id, 'Change continuation', {
                                  note: {
                                    ...n(),
                                    continuation: e.currentTarget.value as StickyPresentation['continuation'],
                                  },
                                })
                              }
                            >
                              <option value="cascading">Cascading leaves</option>
                              <option value="front-and-back">Front and back</option>
                            </select>
                          </label>
                          <label>
                            Placement{' '}
                            <select
                              value={n().attachment}
                              onChange={(e) => {
                                const at = position(s()),
                                  paper = preferredPaper(s());
                                space.update(s().id, 'Change note attachment', {
                                  ...at,
                                  note: {
                                    ...n(),
                                    attachment: e.currentTarget.value as StickyPresentation['attachment'],
                                    paperX: paper ? position(paper).x : n().paperX,
                                    paperY: paper ? position(paper).y : n().paperY,
                                    anchorY: anchorOffsets[s().id] ?? n().anchorY,
                                  },
                                });
                              }}
                            >
                              <option value="relative">Follow passage</option>
                              <option value="fixed">Fixed on Space</option>
                            </select>
                          </label>
                          <label>
                            <input
                              type="checkbox"
                              checked={n().connections}
                              onChange={(e) =>
                                space.update(s().id, 'Show connection', {
                                  note: { ...n(), connections: e.currentTarget.checked },
                                })
                              }
                            />{' '}
                            Show connection
                          </label>
                        </>
                      )}
                    </Show>
                    <Show when={s().note || s().presentation?.mode === 'constrained'}>
                      <label>
                        Height{' '}
                        <input
                          type="number"
                          value={s().note?.leafHeight ?? h(s())}
                          onChange={(e) => size('height', e.currentTarget.valueAsNumber)}
                        />
                      </label>
                    </Show>
                    <Show when={s().type === 'document-scroll'}>
                      <button onClick={() => transform(s().id, 'toggle')}>
                        {s().presentation?.mode === 'constrained' ? 'Unfurl scroll' : 'Constrain scroll'}
                      </button>
                    </Show>
                    <Show when={s().type === 'resource-card' || s().type === 'document-scroll'}>
                      <button
                        disabled={!!groupFor(s().id)} title={groupFor(s().id) ? 'Extract this member before changing its surface type' : undefined}
                        onClick={() => transform(s().id, s().type === 'resource-card' ? 'scroll' : 'card')}
                      >
                        {s().type === 'resource-card' ? 'Unfurl Document' : 'Make resource card'}
                      </button>
                    </Show>
                    <button
                      onClick={() =>
                        space.update(s().id, 'Bring forward', {
                          z: manifest().surfaces.reduce((z, p) => Math.max(p.z, z), s().z) + 1,
                        })
                      }
                    >
                      Bring forward
                    </button>
                    <button
                      onClick={() =>
                        space.update(s().id, 'Send backward', {
                          z: manifest().surfaces.reduce((z, p) => Math.min(p.z, z), s().z) - 1,
                        })
                      }
                    >
                      Send backward
                    </button>
                    <button
                      disabled={!!s().note || s().type==='portal' || s().type==='file-material'}
                      onClick={() =>
                        space.change('Set principal', {
                          ...manifest(),
                          principalOccurrenceId:
                            manifest().principalOccurrenceId === s().id ? undefined : s().id,
                        })
                      }
                    >
                      {manifest().principalOccurrenceId === s().id ? 'Clear principal' : 'Set principal'}
                    </button>
                    <button disabled={!!groupFor(s().id)} title={groupFor(s().id) ? 'Extract this member before removing its occurrence' : undefined} onClick={() => removeSurface(s().id)}>
                      Remove from Space
                    </button>
                  </div>
                );
              }}
            </Show>
          </aside>
        </Show>
          </InspectorFrame>
        </Show>
      </div>
      <footer class="scroll-statusbar">
        <span class="scroll-hint" role="status">{hint()}</span>
        <Show when={chrome.reading()}><button onClick={()=>chrome.read(false)}>Exit reading mode</button></Show>
        <Show when={connections?.draft()}><button onClick={()=>connections?.cancel()}>Cancel Tether</button></Show>
        <span class="scroll-header-space"/>
        <output aria-label="Scroll position">{Math.round(viewport().x)}, {Math.round(viewport().y)}</output>
        <Disclosure chrome={chrome} label="Grid settings" icon={manifest().grid.snap?<IconMagnet/>:<IconGridDots/>} class={manifest().grid.snap?'scroll-snapping':''}><GridSettings space={space}/></Disclosure>
        <Action label="Zoom out" icon={<IconMinus/>} run={()=>input.zoom(0.8,{x:0,y:0})}/>
        <button title="Reset to 100%" aria-label="Reset to 100%" onClick={()=>{input.finish();camera(viewport().x,viewport().y,1);}}>{Math.round(zoom()*100)}%</button>
        <Action label="Zoom in" icon={<IconPlus/>} run={()=>input.zoom(1.25,{x:0,y:0})}/>
        <Disclosure chrome={chrome} label="Fit" icon={<IconMaximize/>} text="Fit">
          <button disabled={!selected()} onClick={()=>fitDocument(false)}>Fit Width</button>
          <button disabled={!selected()} onClick={()=>fitDocument(true)}>Fit Document</button>
        <button
          onClick={() => {
            input.finish();
            const a = layout();
            if (!a.length) return;
            const l = limits(),
              w = l.right - l.left - 1600,
              h = l.bottom - l.top - 1200;
            camera(
              l.left + 780,
              l.top + 580,
              Math.min(2, (port.clientWidth * zoom()) / (w + 40), (port.clientHeight * zoom()) / (h + 40)),
            );
          }}
        >
          Fit Space
        </button>
        </Disclosure>
        <Show when={!geometric && zoom()<0.5 && selected()}><button onClick={()=>reveal(selected()!.id,true)}>Return to Editing</button></Show>
        <Show when={research}><Action label="Overview" text="Overview" icon={<IconMap/>} pressed={chrome.layout.overview && !chrome.reading()} run={()=>{chrome.read(false);chrome.prefer({overview:!chrome.layout.overview});}}/></Show>
      </footer>
    </div>
  );
}
