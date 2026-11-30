import { createSignal, type Signal } from 'solid-js';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import type { BlockNode } from '../../block-tree/types';
import type { BlockMenuItem } from '../../runtime/block-menu-types';
import { attach, documentOf, restore } from './commands';
import { ghostMetadata } from './model';

const visibility = new WeakMap<ReactiveEditor, Map<string, Signal<boolean>>>();

function session(visible: Signal<boolean>) {
  return {
    visible,
    open: createSignal(false),
    selected: createSignal<string>(),
    insertion: createSignal<{ key: string; action: 'attach' | 'restore' }>(),
  };
}
const sessions = new WeakMap<BlockNode, ReturnType<typeof session>>();
export function ghostSession(editor: ReactiveEditor, doc: BlockNode) {
  let state = sessions.get(doc);
  if (!state) {
    let documents = visibility.get(editor);
    if (!documents) visibility.set(editor, documents = new Map());
    let visible = documents.get(doc.contentKey);
    if (!visible) documents.set(doc.contentKey, visible = createSignal(true));
    sessions.set(doc, state = session(visible));
  }
  return state;
}
export function viewGhost(editor: ReactiveEditor, doc: BlockNode, key: string) {
  const state = ghostSession(editor, doc);
  state.selected[1](key);
  state.open[1](true);
  editor.focus.request(key, {reveal:true, reason:'view-ghost'});
}

export function ghostActions(
  editor: ReactiveEditor,
  key: string,
  selection?: { anchor: number; head: number },
): BlockMenuItem[] {
  if (!editor.features.ghostBlocks || !selection || editor.crossText.range()) return [];
  const node = editor.node(key),
    doc = node && documentOf(editor, node);
  if (!node || !doc || ghostMetadata(node.payload) || !editor.canEditText(key)) return [];
  const revision = editor.repository.readState().contents[node.contentKey].revision;
  if (selection.anchor !== selection.head)
    return [
      {
        label: 'Unwrite',
        restoreFocus: false,
        run: () => {
          editor.commandRegistry.execute('ghost.unwrite', {
            targetKey: key,
            args: { ...selection, revision },
          });
        },
      },
    ];
  const state = ghostSession(editor, doc),
    pending = state.insertion[0]();
  if (!pending) return [];
  return [
    {
      label: pending.action === 'attach' ? 'Reattach Ghost here' : 'Restore Ghost here',
      run: () => {
        if (editor.repository.readState().contents[node.contentKey]?.revision !== revision)
          throw Error('Choose the insertion point again.');
        (pending.action === 'attach' ? attach : restore)(editor, pending.key, key, selection.head);
        state.insertion[1](undefined);
      },
    },
  ];
}
