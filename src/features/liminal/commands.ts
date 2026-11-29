import { contentLength } from '../../block-tree/inline-sequence';
import type { BlockNode, ExistingBlockDto, JsonObject } from '../../block-tree/types';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import { anchorType, edgeTitles, spaceSlot, type LiminalEdge } from './model';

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
    id, type: 'container-block', metadata: { liminalNote: true },
    children: [{ id: crypto.randomUUID(), type: 'standoff-editor-block', text: '', standoffProperties: [], children: [] }],
  };
  editor.commands.boundedStructuralTransaction('Add ' + edgeTitles[edge], () => {
    const changes = new Map<string, { key: string; previous: JsonObject[]; additions: JsonObject[] }>();
    const projection = editor.projections.get(owner.viewId);
    for (const selection of selections) {
      const source = projection?.node(selection.key);
      const record = source && editor.repository.readState().contents[source.contentKey];
      const from = Math.min(selection.anchor, selection.head), to = Math.max(selection.anchor, selection.head);
      let ancestor = source;
      while (ancestor && ancestor.key !== owner.key && ancestor.viewType !== 'document-block') ancestor = projection?.parentOf(ancestor.key);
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
    const space = editor.node(slotKey(owner, edge));
    if (space) editor.commands.insert(note, { kind: 'at', parentKey: space.key, index: space.children.length });
    else createSpace(editor, owner, edge, edgeTitles[edge], [note]);
  });
  return id;
}
