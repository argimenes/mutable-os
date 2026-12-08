import type { AnnotationType, Mark } from '../sdk.ts';
import type { ViewPort } from './views.ts';
import { inspector } from './inspector.ts';
import { bindInput } from './gateway.ts';

export interface MarkStyle {
  type: AnnotationType;
  highlight: string;
}
export interface TextSurface {
  element: HTMLElement;
  occurrence: HTMLElement;
  editor: ReturnType<ViewPort['editor']>;
  signal: AbortSignal;
  selection(): { anchor: number; head: number } | undefined;
  hit(x: number, y: number): number | undefined;
  restore(anchor: number, head: number): void;
  preview(ranges: readonly { start: number; end: number }[]): () => void;
  composing(): boolean;
  keydown(event: KeyboardEvent): void;
}
export interface TextViewOptions {
  keyScope?(occurrence: HTMLElement): object;
  restoreFocus?(occurrence: HTMLElement, bookmark: import('../sdk.ts').FocusBookmark): void;
  surface?(surface: TextSurface): void;
  showOwnerStatus?: boolean;
  clipboard?: Pick<Clipboard, 'readText' | 'writeText'>;
}
export function mountText(
  port: ViewPort,
  styles: readonly MarkStyle[] = port.markStyles(),
  options: TextViewOptions = {},
) {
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
  const formats = new Map(styles.map((style) => [style.type.key, style]));
  const captions = inspector(list, editor, formats, events.signal);
  const ranges = new Map<number, { range: Range; group: Highlight }>();
  const pending = new Set<number>(),
    lifecycle = new Set<number>();
  let frame: number | undefined;
  let captionsDirty = false;
  function remove(id: number) {
    const entry = ranges.get(id);
    if (entry) {
      entry.group.delete(entry.range);
      ranges.delete(id);
    }
  }
  function project(mark: Mark) {
    let entry = ranges.get(mark.id);
    if (!entry) {
      const style = formats.get(mark.type);
      if (!style || !globalThis.CSS?.highlights) return;
      let group = CSS.highlights.get(style.highlight);
      if (!group) {
        group = new Highlight();
        CSS.highlights.set(style.highlight, group);
      }
      const range = new Range();
      group.add(range);
      ranges.set(mark.id, (entry = { range, group }));
    }
    const { range } = entry,
      start = editor.unitAt(mark.start),
      end = editor.unitAt(mark.end);
    if (range.startContainer !== node || range.startOffset !== start) range.setStart(node, start);
    if (range.endContainer !== node || range.endOffset !== end) range.setEnd(node, end);
  }
  function reset() {
    pending.clear();
    lifecycle.clear();
    for (const id of ranges.keys()) remove(id);
    const marks = editor.marks();
    for (const mark of marks) project(mark);
    captions.reset(marks);
    captionsDirty = false;
  }
  // One frame repairs live DOM range endpoints and inspector membership.
  // The accepted text patch itself happens synchronously in input.apply.
  function flush() {
    frame = undefined;
    if (input.composing) return;
    for (const id of pending) {
      // A later splice may have translated this ID since the frame was queued.
      const mark = editor.mark(id);
      if (mark) project(mark);
      else remove(id);
      if (lifecycle.has(id)) captions.member(id, !!mark);
    }
    pending.clear();
    lifecycle.clear();
    if (captionsDirty) captions.render();
    captionsDirty = false;
  }
  const input = bindInput(
    flow,
    node,
    editor,
    (message) => {
      status.textContent = message;
    },
    reset,
    options.clipboard,
    port.navigation,
    !!options.keyScope,
    options.restoreFocus &&
      options.keyScope && {
        scope: options.keyScope(port.occurrence),
        restore: (b) => options.restoreFocus!(port.occurrence, b),
      },
  );
  port.navigation?.target(input);
  options.surface?.({
    keydown: input.keydown,
    element: flow,
    occurrence: port.occurrence,
    editor,
    signal: events.signal,
    selection: input.directed,
    restore: input.restoreSelection,
    composing: () => input.composing,
    hit(x, y) {
      const caret = flow.ownerDocument.caretRangeFromPoint(x, y);
      if (caret?.startContainer === node) return editor.scalarAt(caret.startOffset);
    },
    preview(spans) {
      const name = 'chrysalis-preview';
      const group = CSS.highlights.get(name) ?? new Highlight();
      const owned = spans.map((span) => {
        const range = new Range();
        range.setStart(node, editor.unitAt(span.start));
        range.setEnd(node, editor.unitAt(span.end));
        return range;
      });
      CSS.highlights.set(name, group);
      for (const range of owned) group.add(range);
      function clear() {
        for (const range of owned) group.delete(range);
        if (!group.size && CSS.highlights.get(name) === group) CSS.highlights.delete(name);
        events.signal.removeEventListener('abort', clear);
      }
      events.signal.addEventListener('abort', clear, { once: true });
      return clear;
    },
  });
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
    button(kind === 'undo' ? 'Undo' : 'Redo', () => input.history(kind));
  reset();
  function showState() {
    status.textContent =
      'Revision ' + editor.revision + ' · ' + (editor.dirty ? 'Modified' : 'Unmodified');
  }
  const release = editor.subscribe((delta) => {
    input.apply(delta);
    for (const c of delta.properties) {
      const id = 'before' in c ? c.before.id : c.after.id;
      pending.add(id);
      if (c.kind !== 'reanchored') lifecycle.add(id);
    }
    // replaceData collapses endpoints in the cut onto its left edge. Surviving
    // logical endpoints following the insertion at its right edge need repair.
    const s = delta.splice;
    if (s?.insertedScalars)
      for (const id of editor.boundaries(s.at + s.insertedScalars)) pending.add(id);
    captionsDirty ||= delta.properties.length > 0 || (!!s && captions.affected(s.at));
    if ((pending.size || captionsDirty) && frame === undefined)
      frame = requestAnimationFrame(() => {
        try {
          flush();
        } catch (reason) {
          port.invalidate(reason);
        }
      });
  });
  if (options.showOwnerStatus !== false) {
    showState();
    editor.subscribeOwner('revision', showState);
    editor.subscribeOwner('dirty', showState);
  }
  port.onClose(() => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    pending.clear();
    lifecycle.clear();
    events.abort();
    release();
    input.dispose();
    for (const id of ranges.keys()) remove(id);
    for (const { highlight } of styles)
      if (globalThis.CSS?.highlights?.get(highlight)?.size === 0) CSS.highlights.delete(highlight);
  });
}
