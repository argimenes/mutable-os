import type { BlockTreeProjection } from '../../block-tree/projection';
import type { BlockNode, JsonObject } from '../../block-tree/types';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import { anchorType, slotEdge } from './model';
import { contentLength } from '../../block-tree/inline-sequence';

export interface NoteOccurrence { source: string; segment: string; note: string }
export function properties(editor: ReactiveEditor, node: BlockNode | undefined): readonly JsonObject[] {
  return (node && (editor.repository.residentAnnotations(node.contentKey) ?? node.payload.standoffProperties) || []) as JsonObject[];
}

export function noteRange(editor: ReactiveEditor, source: string, segment: string, note: string) {
  const node = editor.node(source);
  const record = node && editor.repository.readState().contents[node.contentKey];
  if (!record) return;
  const p = properties(editor, node).find(p => p.id === segment && p.value === note && p.type === anchorType && !p.isDeleted);
  return checkedRange(p, contentLength(record));
}

export function checkedRange(p: JsonObject | undefined, length: number) {
  if (!p || typeof p.start !== 'number' || typeof p.end !== 'number') return;
  const start = p.start, end = p.isZeroWidth ? start : p.end + 1;
  if (Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end >= start && end <= length) return {start, end};
}

/** Compare occurrence paths only for paragraphs that actually anchor these notes.
 * Their stable local ranks survive offset rebasing and refresh after a split. */
export function orderedSources(projection: BlockTreeProjection, root: string, ids: Iterable<string>) {
  projection.structureVersion();
  const paths = new Map<string, number[] | undefined>();
  function path(node: BlockNode): number[] | undefined {
    if (node.key === root) return [];
    if (paths.has(node.key)) return paths.get(node.key);
    const parent = projection.parentOf(node.key);
    let value: number[] | undefined;
    if (parent && node.viewType !== 'document-block') {
      const prefix = path(parent);
      if (prefix) {
        const child = parent.children.indexOf(node.key);
        if (child >= 0) value = [...prefix, child];
        else {
          const slots = Object.entries(parent.ownedRelations).filter(([name]) => !slotEdge(name));
          const i = slots.findIndex(([, key]) => key === node.key);
          if (i >= 0) value = [...prefix, parent.children.length + i];
        }
      }
    }
    paths.set(node.key, value);
    return value;
  }
  const rows: { path: number[]; occurrence: NoteOccurrence }[] = [];
  for (const id of ids) {
    for (const [content, segments] of Object.entries(projection.noteSources?.entries(id) ?? {})) {
      for (const source of projection.nodesForContent(content)) {
        const route = path(source);
        if (route) for (const segment of segments) rows.push({ path: [...route, -1, segment.order],
          occurrence: { source: source.key, segment: segment.id, note: id } });
      }
    }
  }
  rows.sort((a,b) => {
    for (let i=0; i<Math.min(a.path.length,b.path.length); i++) if (a.path[i] !== b.path[i]) return a.path[i] - b.path[i];
    return a.path.length - b.path.length;
  });
  return rows.map(row => row.occurrence);
}
