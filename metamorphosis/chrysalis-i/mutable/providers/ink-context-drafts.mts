/** Provider-local drafts for admitted Ink assemblies. Native fields retain input
 * ownership. Only the explicit Apply callback supplies arguments to the writer.
 * Glossary. [Assembly](../../../ontology/glossary.md#term-assembly) — one authored composition and history entry.
 */
import { inkComposerLimit } from '../../extensions/ink-repertoire-commands.mts';

/** Mount a labelled native field in this draft and give the provider its value. */
export function draftInput(host: HTMLElement, name: string, type: string, value = '') {
  const label = host.ownerDocument.createElement('label');
  const control = host.ownerDocument.createElement('input');
  label.textContent = name;
  control.type = type;
  control.value = value;
  control.required = true;
  label.append(control);
  host.append(label);
  return control;
}

/** Build a 5×5 graphical chooser and bounded native numeric alternatives. Only
 * integer dimensions within the provider's eight-by-eight limit may submit. */
export function prepareGridDraft(host: HTMLFormElement, apply: (args: { rows: number; columns: number }) => unknown) {
  const grid = host.ownerDocument.createElement('div');
  grid.className = 'context-grid-choices';
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', 'Grid dimensions in rows and columns');
  host.append(grid);
  const fields = host.ownerDocument.createElement('div'); fields.className = 'context-grid-fields';
  host.append(fields);
  const rows = draftInput(fields, 'Rows', 'number', '2');
  const columns = draftInput(fields, 'Columns', 'number', '3');
  for (const field of [rows, columns]) { field.min = '1'; field.max = String(inkComposerLimit); field.step = '1'; }
  const cells: { row: number; column: number; button: HTMLButtonElement }[] = [];
  function paintDraft() {
    for (const { row, column, button } of cells) {
      button.dataset.included = String(row <= rows.valueAsNumber && column <= columns.valueAsNumber);
      button.setAttribute('aria-pressed', String(row === rows.valueAsNumber && column === columns.valueAsNumber));
    }
  }
  for (let row = 1; row <= 5; row++) for (let column = 1; column <= 5; column++) {
    const button = host.ownerDocument.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', `Rows ${row}, columns ${column}`);
    button.onclick = () => { rows.value = String(row); columns.value = String(column); paintDraft(); };
    cells.push({ row, column, button });
    grid.append(button);
  }
  rows.oninput = columns.oninput = paintDraft;
  paintDraft();
  return { label: 'Insert Grid', apply: () => apply({ rows: rows.valueAsNumber, columns: columns.valueAsNumber }) };
}

/** Keep prospective tab names in native fields. Submit the ordered, explicit
 * labels together. The Ink writer owns placement and authored label identity. */
export function prepareTabsDraft(host: HTMLFormElement, apply: (args: { labels: string[] }) => unknown) {
  const list = host.ownerDocument.createElement('div'); host.append(list);
  const labels = [draftInput(list, 'Tab 1', 'text', 'Notes'), draftInput(list, 'Tab 2', 'text', 'Sources')];
  const add = host.ownerDocument.createElement('button'); add.type = 'button'; add.textContent = 'Add tab';
  const remove = host.ownerDocument.createElement('button'); remove.type = 'button'; remove.textContent = 'Remove last tab';
  const update = () => { add.disabled = labels.length >= inkComposerLimit; remove.disabled = labels.length <= 1; };
  add.onclick = () => {
    if (labels.length >= inkComposerLimit) return;
    const field = draftInput(list, 'Tab ' + (labels.length + 1), 'text');
    labels.push(field); field.focus(); update();
  };
  remove.onclick = () => { if (labels.length > 1) labels.pop()?.parentElement?.remove(); update(); };
  host.append(add, remove);
  return { label: 'Create tabs', apply: () => apply({ labels: labels.map(field => field.value) }) };
}
