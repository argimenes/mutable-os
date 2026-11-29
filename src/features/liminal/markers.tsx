import { For, Show, createMemo, onCleanup } from 'solid-js';
import type { BlockNode, JsonObject } from '../../block-tree/types';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import { noteRange } from './anchors';
import { anchorType } from './model';
import { sourceHosts } from './presentation';

export function NoteMarkers(props: { editor: ReactiveEditor; source: BlockNode; annotations: readonly JsonObject[] }) {
  const {editor, source} = props;
  const layer = 'liminal-marker:' + source.key;
  const clear = () => editor.decorations.disposeSession(layer);
  onCleanup(clear);
  const entries = createMemo(() => props.annotations.filter(p => p.type === anchorType && !p.isDeleted &&
    typeof p.value === 'string' && typeof p.id === 'string').map(p => ({id: String(p.id), note: String(p.value)})),
    [], {equals: (a, b) => a.length === b.length && a.every((p, i) => p.id === b[i].id && p.note === b[i].note)});
  function preview(id: string, note: string) {
    const range = noteRange(editor, source.key, id, note);
    if (range && range.end > range.start) editor.decorations.attachRanges(layer, [editor.textRanges.snapshot(source.key, range.start, range.end)]);
  }
  return <For each={entries()}>{entry => {
    const target = createMemo(() => {
      for (const host of sourceHosts(editor, source.key)) {
        const marker = host.ordinal(entry.note);
        if (marker) return {host, ...marker};
      }
    });
    return <Show when={target()}>{t => <button class="liminal-marker" type="button"
      aria-label={t().host.title(t().edge) + ' ' + t().label}
      onFocus={() => preview(entry.id, entry.note)} onBlur={clear} onPointerEnter={() => preview(entry.id, entry.note)} onPointerLeave={clear}
      onClick={() => t().host.reveal(t().edge, entry.note, {source:source.key, segment:entry.id, note:entry.note})}>{t().label}</button>}</Show>;
  }}</For>;
}
