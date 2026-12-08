import type { Editor, Mark } from '../sdk.ts';
import type { MarkStyle } from './text-view.ts';

// Fixed ID bands keep each page bounded even as history removes/restores IDs.
// A lifecycle change touches one band. A splice only invalidates visible rows.
export function inspector(
  list: HTMLUListElement,
  editor: Editor,
  styles: ReadonlyMap<string, MarkStyle>,
  signal: AbortSignal,
) {
  const size = 20;
  const picker = document.createElement('select');
  picker.setAttribute('aria-label', 'Range IDs');
  list.before(picker);
  const pages = new Map<number, { option: HTMLOptionElement; ids: Set<number> }>();
  const rows = new Map<number, { row: HTMLLIElement; caption: Text }>();
  function member(id: number, exists: boolean) {
    const band = Math.floor((id - 1) / size);
    let page = pages.get(band);
    if (exists) {
      if (!page) {
        const option = new Option(
          'Ranges ' + (band * size + 1) + '–' + (band + 1) * size,
          String(band),
        );
        // IDs normally arrive in order. Undo may restore an earlier page.
        let i = picker.length;
        while (i && Number(picker.options[i - 1].value) > band) i--;
        picker.add(option, i);
        page = { option, ids: new Set() };
        pages.set(band, page);
      }
      page.ids.add(id);
    } else if (page) {
      page.ids.delete(id);
      if (!page.ids.size) {
        page.option.remove();
        pages.delete(band);
      }
    }
  }
  let lastVisibleEnd = -1;
  function render() {
    lastVisibleEnd = -1;
    picker.hidden = pages.size < 2;
    const ids = pages.get(Number(picker.value))?.ids;
    for (const [id, entry] of rows)
      if (!ids?.has(id)) {
        entry.row.remove();
        rows.delete(id);
      }
    if (!ids) return;
    for (const id of [...ids].sort((a, b) => a - b)) {
      const mark = editor.mark(id);
      if (!mark) continue;
      lastVisibleEnd = Math.max(lastVisibleEnd, mark.end);
      const style = styles.get(mark.type),
        name = style?.type.label ?? mark.type;
      let entry = rows.get(id);
      if (!entry) {
        const row = document.createElement('li'),
          label = document.createElement('span');
        row.dataset.id = String(id);
        if (style) row.className = style.highlight;
        const caption = document.createTextNode(''),
          button = document.createElement('button');
        label.append(caption);
        button.textContent = 'Remove';
        button.setAttribute('aria-label', 'Remove ' + name + ' range ' + id);
        row.append(label, button);
        const next = Array.from(list.children).find(
          (el) => Number((el as HTMLElement).dataset.id) > id,
        );
        list.insertBefore(row, next ?? null);
        rows.set(id, (entry = { row, caption }));
      }
      const text = name + ' · [' + mark.start + ', ' + mark.end + ')';
      if (entry.caption.data !== text) entry.caption.data = text;
    }
  }
  picker.addEventListener('change', render, { signal });
  return {
    member,
    render,
    affected: (at: number) => at <= lastVisibleEnd,
    reset(marks: readonly Mark[]) {
      pages.clear();
      picker.replaceChildren();
      for (const m of marks) member(m.id, true);
      render();
    },
  };
}
