import type { AnnotationType, Mark } from '../sdk.ts';
import type { ViewPort } from './views.ts';
import { bindInput } from './gateway.ts';

export interface MarkStyle {
  type: AnnotationType;
  highlight: string;
}
export function mountText(port: ViewPort, styles: readonly MarkStyle[] = port.markStyles()) {
  const editor = port.editor(),
    initial = editor.read();
  const article = document.createElement('section');
  article.innerHTML =
    '<div class="tools"></div><div class="flow" role="textbox" aria-label="Passage" aria-multiline="true" contenteditable="plaintext-only" spellcheck="false"></div><aside><h3>Standoff ranges</h3><ul></ul></aside><output aria-live="polite"></output>';
  port.host.append(article);
  const flow = article.querySelector<HTMLElement>('.flow')!,
    node = document.createTextNode(initial);
  flow.append(node);
  const tools = article.querySelector('.tools')!,
    list = article.querySelector('ul')!,
    status = article.querySelector('output')!;
  const events = new AbortController();
  const pending = new Map<number, Mark | undefined>();
  let frame: number | undefined;
  function flush() {
    frame = undefined;
    // Native composition may temporarily replace the occurrence text node.
    // Its completion or cancellation restores all logical ranges.
    if (input.composing) return;
    for (const [id, mark] of pending) {
      if (mark) project(mark);
      else remove(id);
    }
    pending.clear();
  }
  const input = bindInput(
    flow,
    node,
    editor,
    (message) => {
      status.textContent = message;
    },
    () => {
      pending.clear();
      for (const id of rows.keys()) remove(id);
      for (const mark of editor.marks()) project(mark);
    },
  );
  const formats = new Map(styles.map((style) => [style.type.key, style]));
  const rows = new Map<
    number,
    { row: HTMLLIElement; caption: Text; range: Range; group?: Highlight }
  >();
  function project(mark: Mark) {
    let entry = rows.get(mark.id);
    const style = formats.get(mark.type);
    if (!entry) {
      const row = document.createElement('li'),
        range = new Range();
      row.dataset.id = String(mark.id);
      const caption = document.createTextNode(''),
        removeButton = document.createElement('button');
      removeButton.textContent = 'Remove';
      removeButton.setAttribute(
        'aria-label',
        'Remove ' + (style?.type.label ?? mark.type) + ' range ' + mark.id,
      );
      const label = document.createElement('span');
      label.append(caption);
      row.append(label, removeButton);
      if (
        !list.lastElementChild ||
        Number((list.lastElementChild as HTMLElement).dataset.id) < mark.id
      )
        list.append(row);
      else {
        const next = Array.from(list.children).find(
          (item) => Number((item as HTMLElement).dataset.id) > mark.id,
        );
        list.insertBefore(row, next ?? null);
      }
      let group: Highlight | undefined;
      if (style && globalThis.CSS?.highlights) {
        group = CSS.highlights.get(style.highlight);
        if (!group) {
          group = new Highlight();
          CSS.highlights.set(style.highlight, group);
        }
        group.add(range);
        row.className = style.highlight;
      }
      entry = { row, caption, range, group };
      rows.set(mark.id, entry);
    }
    const start = editor.unitAt(mark.start),
      end = editor.unitAt(mark.end);
    if (entry.range.startContainer !== node || entry.range.startOffset !== start)
      entry.range.setStart(node, start);
    if (entry.range.endContainer !== node || entry.range.endOffset !== end)
      entry.range.setEnd(node, end);
    const label = (style?.type.label ?? mark.type) + ' · [' + mark.start + ', ' + mark.end + ')';
    if (entry.caption.data !== label) entry.caption.data = label;
  }
  function remove(id: number) {
    const entry = rows.get(id);
    if (!entry) return;
    entry.group?.delete(entry.range);
    entry.row.remove();
    rows.delete(id);
  }
  function button(label: string, action: () => void) {
    const el = document.createElement('button');
    el.textContent = label;
    el.addEventListener('mousedown', (e) => e.preventDefault(), { signal: events.signal });
    el.addEventListener(
      'click',
      () => {
        try {
          action();
        } catch (error) {
          status.textContent = String(error);
        }
      },
      { signal: events.signal },
    );
    tools.append(el);
  }
  list.addEventListener(
    'click',
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLButtonElement)) return;
      const id = Number(target.closest('li')?.dataset.id);
      try {
        editor.dispatch({ kind: 'remove', id }, editor.revision);
      } catch (error) {
        status.textContent = String(error);
      }
    },
    { signal: events.signal },
  );
  for (const style of styles)
    button('Mark ' + style.type.label, () => {
      const b = input.selected();
      if (!b || b[0] === b[1]) throw Error('Select text in the passage first.');
      editor.dispatch(
        {
          kind: 'annotate',
          start: editor.scalarAt(b[0]),
          end: editor.scalarAt(b[1]),
          type: style.type.key,
        },
        editor.revision,
      );
    });
  for (const kind of ['undo', 'redo'] as const)
    button(kind === 'undo' ? 'Undo' : 'Redo', () => editor.dispatch({ kind }, editor.revision));
  for (const mark of editor.marks()) project(mark);
  function showState() {
    status.textContent =
      'Revision ' + editor.revision + ' · ' + (editor.dirty ? 'Modified' : 'Initial state');
  }
  showState();
  const release = editor.subscribe((delta) => {
    input.apply(delta);
    for (const change of delta.marks) {
      if (change.after) pending.set(change.after.id, change.after);
      else if (change.before) pending.set(change.before.id, undefined);
    }
    for (const mark of delta.touched) pending.set(mark.id, mark);
    if (pending.size && frame === undefined)
      frame = requestAnimationFrame(() => {
        try {
          flush();
        } catch (reason) {
          port.invalidate(reason);
        }
      });
  });
  editor.subscribeOwner('revision', showState);
  port.onClose(() => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    pending.clear();
    events.abort();
    release();
    input.dispose();
    for (const id of rows.keys()) remove(id);
    for (const { highlight } of styles)
      if (globalThis.CSS?.highlights?.get(highlight)?.size === 0) CSS.highlights.delete(highlight);
  });
}
