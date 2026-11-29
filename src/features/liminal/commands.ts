import { contentLength } from '../../block-tree/inline-sequence';
import type { BlockNode, ContentRecord, ExistingBlockDto, JsonObject } from '../../block-tree/types';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import { anchorType, edgeTitles, slotEdge, spaceSlot, type LiminalEdge } from './model';

export interface NoteSelection {
  key: string;
  revision: number;
  anchor: number;
  head: number;
}

export function slotKey(owner: BlockNode, edge: LiminalEdge) {
  return owner.ownedRelations[spaceSlot(edge)];
}

export function createSpace(editor: ReactiveEditor, owner: BlockNode, edge: LiminalEdge, title: string, children: ExistingBlockDto[]) {
  return editor.commands.setRelation(owner.key, spaceSlot(edge), {
    id: crypto.randomUUID(), type: 'container-block', metadata: { title }, children,
  });
}

export function addNote(editor: ReactiveEditor, owner: BlockNode, edge: LiminalEdge, selections: readonly NoteSelection[] = []) {
  const id = crypto.randomUUID();
  const note: ExistingBlockDto = {
    id, type: 'container-block', metadata: { liminalNote: true, ...(selections.length ? { previouslyAnchored: true } : {}) },
    children: [{ id: crypto.randomUUID(), type: 'standoff-editor-block', text: '', standoffProperties: [], children: [] }],
  };
  editor.commands.boundedStructuralTransaction('Add ' + edgeTitles[edge], () => {
    writeAnchors(editor, owner, id, selections);
    const space = editor.node(slotKey(owner, edge));
    if (space) editor.commands.insert(note, { kind: 'at', parentKey: space.key, index: space.children.length });
    else createSpace(editor, owner, edge, edgeTitles[edge], [note]);
  });
  return id;
}

function writeAnchors(editor: ReactiveEditor, owner: BlockNode, id: string, selections: readonly NoteSelection[]) {
  const changes = new Map<string, { key: string; previous: JsonObject[]; additions: JsonObject[] }>();
  const projection = editor.projections.get(owner.viewId);
  for (const selection of selections) {
    const source = projection?.node(selection.key);
    const record = source && editor.repository.readState().contents[source.contentKey];
    const from = Math.min(selection.anchor, selection.head), to = Math.max(selection.anchor, selection.head);
    let ancestor = source;
    while (ancestor && ancestor.key !== owner.key && ancestor.viewType !== 'document-block') {
      const parent = projection?.parentOf(ancestor.key);
      if (parent && Object.entries(parent.ownedRelations).some(([name,key])=>slotEdge(name) && key===ancestor!.key)) break;
      ancestor = parent;
    }
    if (ancestor?.key !== owner.key || source?.viewType !== 'standoff-editor-block' || !record || record.revision !== selection.revision ||
      !Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to > contentLength(record)) {
      throw Error('The source selection changed. Select the passage again.');
    }
    let change = changes.get(source.contentKey);
    if (!change) {
      change = { key: source.key, previous: (record.payload.standoffProperties ?? []) as JsonObject[], additions: [] };
      changes.set(source.contentKey, change);
    }
    change.additions.push({ id: crypto.randomUUID(), type: anchorType, value: id, start: from,
      end: to === from ? from : to - 1, ...(from === to ? { isZeroWidth: true } : {}) });
  }
  for (const {key, previous, additions} of changes.values()) {
    editor.commands.setPayloadField(key, 'standoffProperties', [...previous, ...additions], 'Anchor note',
      [...previous.map((_, i) => i), ...additions.map(() => null)]);
  }
}

export function associateNote(editor: ReactiveEditor, owner: BlockNode, edge: LiminalEdge, key: string, selections: readonly NoteSelection[]) {
  const view = editor.projections.get(owner.viewId);
  const note = view?.node(key);
  if (!note || !view?.node(slotKey(owner, edge))?.children.includes(key) || !(note.payload.metadata as JsonObject)?.liminalNote) {
    throw Error('This note is no longer available.');
  }
  editor.commands.boundedStructuralTransaction('Associate passage with note', () => {
    writeAnchors(editor, owner, String(note.payload.id), selections);
    const metadata = editor.repository.readState().contents[note.contentKey].payload.metadata as JsonObject;
    if (!metadata.previouslyAnchored) editor.commands.setPayloadField(key, 'metadata', {...metadata, previouslyAnchored:true});
  });
}

export function noteSourcePlacements(editor: ReactiveEditor, placement: string) {
  for (const view of editor.projections.values()) {
    const note = view.nodeForPlacement(placement);
    if (!note || !view.noteSources) continue;
    const documentOf = (node: BlockNode) => {
      let parent: BlockNode | undefined = node;
      while (parent && parent.viewType !== 'document-block') parent = view.parentOf(parent.key);
      return parent?.contentKey;
    };
    const document = documentOf(note);
    // A projection rooted below a Document cannot prove the complete source set.
    if (!document) continue;
    const keys = Object.keys(view.noteSources.entries(String(note.payload.id)) ?? {});
    return keys.flatMap(content => {
      const source = view.nodesForContent(content).find(n=>documentOf(n)===document);
      return source ? [source.placementKey] : [];
    });
  }
  return unprojectedNoteSources(editor, placement);
}

function unprojectedNoteSources(editor: ReactiveEditor, placement: string) {
  // A headless command or a subtree-only view has no complete reverse index.
  // For this explicit deletion, inspect the owning Page or Document's principal Blocks.
  const repository = editor.repository, state = repository.readState();
  const space = repository.locationOf(placement)?.ownerContentKey;
  if (!space) return [];
  const noteId = state.contents[state.placements[placement].contentKey].payload.id;
  const sources: string[] = [];
  const seen = new Set<string>();
  const pending: string[] = [];
  const enqueueChildren = (block: ContentRecord) => {
    for (const child of block.children) pending.push(child);
    for (const [slot, child] of Object.entries(block.ownedRelations)) {
      if (!slotEdge(slot)) pending.push(child);
    }
  };
  for (const key of repository.ownedPlacementKeys(space)) {
    const at = repository.locationOf(key);
    if (at?.slot.kind === 'relation' && slotEdge(at.slot.name)) enqueueChildren(state.contents[at.ownerContentKey]);
  }
  while (pending.length) {
    const key = pending.pop()!, child = state.placements[key];
    if (!child || child.externalReference || child.resolvedReference || seen.has(child.contentKey)) continue;
    const block = state.contents[child.contentKey];
    if (!block || block.viewType === 'document-block') continue;
    seen.add(block.key);
    if (block.viewType === 'standoff-editor-block') {
      const properties = block.payload.standoffProperties;
      if (Array.isArray(properties) && properties.some(p => p?.type === anchorType && p.value === noteId)) sources.push(key);
    }
    enqueueChildren(block);
  }
  return sources;
}

export function removeAssociation(editor: ReactiveEditor, note: BlockNode, segment?: {source: string; segment: string}) {
  if (!segment) { editor.commands.remove(note.key); return; }
  const source = editor.projections.get(note.viewId)?.node(segment.source);
  if (!source) return;
  const annotations = (editor.repository.readState().contents[source.contentKey].payload.standoffProperties ?? []) as JsonObject[];
  const keep = annotations.map((_,i)=>i).filter(i=>{
    const p = annotations[i];
    return p.type !== anchorType || p.value !== note.payload.id || p.id !== segment.segment;
  });
  if (keep.length === annotations.length) return;
  editor.commands.boundedStructuralTransaction('Remove note referent', () => {
    editor.commands.setPayloadField(source.key,'standoffProperties',keep.map(i=>annotations[i]),'Remove note referent',keep);
    const metadata = editor.repository.readState().contents[note.contentKey].payload.metadata as JsonObject;
    if (!metadata.previouslyAnchored) editor.commands.setPayloadField(note.key,'metadata',{...metadata,previouslyAnchored:true});
  });
}
