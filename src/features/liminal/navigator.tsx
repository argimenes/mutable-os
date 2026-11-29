import { For, Show, createMemo, createSignal, onMount, type Accessor } from 'solid-js';
import type { BlockNode, JsonObject } from '../../block-tree/types';
import { contentSlice, contentLength } from '../../block-tree/inline-sequence';
import type { ReactiveEditor } from '../../reactive-editor/editor';
import { noteRange, type NoteOccurrence } from './anchors';
import type { LiminalEdge } from './model';

function excerpt(editor: ReactiveEditor, node: BlockNode, from = 0, to?: number) {
  const state = editor.repository.readState(), record = state.contents[node.contentKey];
  if (!record) return '';
  if (record.inlineKind !== 'standoff') return String(record.payload.text ?? '');
  return contentSlice(state, record, from, Math.min(to ?? contentLength(record), contentLength(record)))
    .map(atom => atom.kind === 'text' ? atom.text : '￼').join('');
}

// Run only when the user opens the picker. Search rich descendants of eligible notes.
export function noteText(editor: ReactiveEditor, key: string): string {
  const parts: string[] = [], seen = new Set<string>();
  const walk = (key: string) => {
    const n = editor.node(key);
    if (!n || seen.has(n.contentKey)) return;
    seen.add(n.contentKey);
    const title = (n.payload.metadata as JsonObject)?.title;
    if (typeof title === 'string') parts.push(title);
    parts.push(excerpt(editor, n));
    n.children.forEach(walk);
  };
  walk(key);
  return parts.filter(Boolean).join(' ');
}

function passageLabel(editor: ReactiveEditor, p: NoteOccurrence) {
  const source = editor.node(p.source), range = noteRange(editor, p.source, p.segment, p.note);
  if (!source || !range) return 'Unavailable passage';
  const projection = editor.projections.get(source.viewId);
  let page = projection?.parentOf(source.key);
  while (page && !['page-block','fixed-size-page-block','document-block'].includes(page.viewType)) page = projection?.parentOf(page.key);
  const metadata = page?.payload.metadata as JsonObject | undefined;
  let context = metadata?.title ?? metadata?.name ?? page?.payload.name;
  if (!context && page && page.viewType !== 'document-block') {
    const parent = projection?.parentOf(page.key);
    const tab = parent?.viewType === 'document-tab-block' ? parent.payload.metadata as JsonObject : undefined;
    const siblings = parent?.children.filter(key => {
      const kind = projection?.node(key)?.viewType;
      return kind === 'page-block' || kind === 'fixed-size-page-block';
    });
    const ordinal = (siblings?.indexOf(page.key) ?? -1) + 1;
    context = tab?.name ?? (ordinal ? 'Page ' + ordinal : 'Page');
  }
  const preview = excerpt(editor, source, Math.max(0, range.start - 18), range.start + 64);
  return String(context || 'Document') + ' · ' + (preview || 'Empty paragraph');
}

export function ReferentNavigator(props: { editor: ReactiveEditor; links: Accessor<NoteOccurrence[]>; active?: NoteOccurrence;
  navigate: (link: NoteOccurrence) => void; detach: (link: NoteOccurrence) => void; detached: boolean }) {
  const [picking, setPicking] = createSignal(false);
  const index = () => Math.max(0, props.links().findIndex(p => p.source === props.active?.source && p.segment === props.active?.segment));
  const current = () => props.links()[index()];
  const jump = (delta: number) => props.navigate(props.links()[(index() + delta + props.links().length) % props.links().length]);
  return <Show when={current()} fallback={<span>{props.detached ? 'Detached note' : 'No referents'}</span>}>
    <button type="button" onClick={() => props.navigate(current())}>Go to passage</button>
    <Show when={props.links().length === 1}><span>1 referent</span></Show>
    <Show when={props.links().length > 1}>
      <button type="button" aria-label="Previous referent" onClick={() => jump(-1)}>‹</button>
      <button type="button" aria-expanded={picking()} onClick={() => setPicking(!picking())}>Referent {index()+1} of {props.links().length}</button>
      <button type="button" aria-label="Next referent" onClick={() => jump(1)}>›</button>
      <Show when={picking()}><select aria-label="Select referent" value={index()} onChange={e => {
        props.navigate(props.links()[e.currentTarget.selectedIndex]); setPicking(false);
      }}><For each={props.links()}>{(p,i) => <option value={i()}>{i()+1}. {passageLabel(props.editor,p)}</option>}</For></select></Show>
    </Show>
    <button type="button" aria-label="Remove selected referent" onClick={() => props.detach(current())}>Remove referent</button>
  </Show>;
}

export interface NoteChoice { ownerKey: string; ownerLabel: string; key: string; edge: LiminalEdge; space: string; text: string; count: number }
export function AssociationPicker(props: {choices: NoteChoice[]; close: () => void; choose: (note: NoteChoice) => void}) {
  let dialog!: HTMLDialogElement, input!: HTMLInputElement;
  const [query, setQuery] = createSignal(''), [edge, setEdge] = createSignal('');
  const [error, setError] = createSignal('');
  const slot = (n: NoteChoice) => JSON.stringify([n.ownerKey,n.edge]);
  const spaces = [...new Map(props.choices.map(n => [slot(n), n.ownerLabel+' · '+n.space])).entries()];
  const found = createMemo(() => props.choices.filter(n => (!edge() || slot(n) === edge()) && n.text.toLowerCase().includes(query().trim().toLowerCase())));
  onMount(() => { if (dialog.showModal) dialog.showModal(); else dialog.open = true; input.focus(); });
  return <dialog ref={dialog} class="liminal-picker" aria-label="Associate with existing note" onCancel={props.close}>
    <header><strong>Associate with existing note</strong><button type="button" onClick={props.close}>Cancel</button></header>
    <input ref={input} type="search" aria-label="Search notes" placeholder="Search notes" onInput={e => setQuery(e.currentTarget.value)} />
    <select aria-label="Filter by note space" onChange={e => setEdge(e.currentTarget.value)}><option value="">All spaces</option>
      <For each={spaces}>{([key,name]) => <option value={key}>{name}</option>}</For></select>
    <ul><For each={found()} fallback={<li>No matching notes</li>}>{n => <li><button type="button" onClick={() => {
      try { props.choose(n); } catch (e) { setError(e instanceof Error ? e.message : 'The selection changed.'); }
    }}>{n.text.slice(0,96) || 'Untitled note'} · {n.ownerLabel} · {n.space} · {n.count} {n.count === 1 ? 'referent' : 'referents'}</button></li>}</For></ul>
    <Show when={error()}><p role="alert">{error()}</p></Show>
  </dialog>;
}
