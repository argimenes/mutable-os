import type { BlockNode } from '../../block-tree/types';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import { edges, isSpaceOwner, spaceSlot, type LiminalEdge } from './model';
import type { NoteChoice } from './navigator';
import type { NoteOccurrence } from './anchors';
import type { NoteSelection } from './commands';

export interface LiminalHost {
  owner: BlockNode;
  title(edge: LiminalEdge): string;
  isOpen(edge: LiminalEdge): boolean;
  reveal(edge: LiminalEdge, noteId?: string, referent?: NoteOccurrence): void;
  ordinal(id: string): { edge: LiminalEdge; number: number; label: string } | undefined;
  choices(): NoteChoice[];
  associate(choice: NoteChoice, selection: readonly NoteSelection[]): void;
  pick(selection: readonly NoteSelection[], owners: LiminalHost[]): void;
  add(edge: LiminalEdge, selection: readonly NoteSelection[]): void;
}

const hosts = new WeakMap<ReactiveEditor, Map<string, LiminalHost>>();
export function registerHost(editor: ReactiveEditor, host: LiminalHost) {
  let map = hosts.get(editor);
  if (!map) hosts.set(editor, map = new Map());
  map.set(host.owner.key, host);
  return () => { if (map.get(host.owner.key) === host) map.delete(host.owner.key); };
}

export function sourceHosts(editor: ReactiveEditor, key: string) {
  const result: LiminalHost[] = [];
  const map = hosts.get(editor);
  let n = editor.node(key);
  const projection = n && editor.projections.get(n.viewId);
  while (n && map) {
    const host = map.get(n.key);
    if (host) result.push(host);
    if (n.viewType === 'document-block') break;
    const parent = projection?.parentOf(n.key);
    if (parent && spaceEdgeForChild(parent, n.key)) break;
    n = parent;
  }
  return result;
}

export function noteActions(editor: ReactiveEditor, key: string, selection?: {anchor: number; head: number}) {
  if (!editor.features.liminalSpaces || editor.mounts.get(key)?.composing) return [];
  const cross = editor.crossText.range(), set = editor.selections.sets[key];
  let segments: {key: string; anchor: number; head: number}[];
  if (cross && editor.crossText.segments[key]) {
    segments = editor.crossText.resolve(cross.anchor, cross.head).filter(s => s.end > s.start)
      .map(s => ({key: s.nodeKey, anchor: s.start, head: s.end}));
  } else if (set?.items.length > 1) {
    segments = set.items.map(item => ({key, anchor: item.anchor.boundary.index, head: item.head.boundary.index}));
  } else segments = selection ? [{key, ...selection}] : [];
  if (!segments.length) return [];
  const captured = segments.map(s => ({...s, revision: editor.repository.readState().contents[editor.node(s.key)!.contentKey].revision}));
  const owners = sourceHosts(editor, key);
  const others = [...new Set(segments.map(segment => segment.key))].filter(source => source !== key)
    .map(source => sourceHosts(editor, source));
  const eligible = owners.filter(host => others.every(available => available.includes(host)));
  return eligible.map(host => ({
    label: 'Add note to ' + (host.owner.viewType === 'document-block' ? 'document' : 'page'),
    children: [...edges.map(edge => ({ label: host.title(edge),
      restoreFocus: false, run: () => host.add(edge, captured) })), {label: 'Associate with existing note…', restoreFocus:false, run: () => host.pick(captured,eligible)}],
  }));
}

export function revealSpaceChild(editor: ReactiveEditor, parent: BlockNode, child: string) {
  const host = hosts.get(editor)?.get(parent.key);
  if (!host) return;
  const edge = spaceEdgeForChild(parent, child);
  if (edge) host.reveal(edge);
}

export function spaceEdgeForChild(parent: BlockNode, key: string) {
  if (!isSpaceOwner(parent.viewType)) return;
  return edges.find(edge => parent.ownedRelations[spaceSlot(edge)] === key);
}

export function foldedSpace(editor: ReactiveEditor, parent: BlockNode, key: string) {
  const edge = spaceEdgeForChild(parent, key);
  return edge && hosts.get(editor)?.get(parent.key)?.isOpen(edge) === false;
}
