/**
 * Maintain the visible page of numeric annotation captions for one mounted Text Block. The
 * inspector indexes mark IDs in fixed bands and resolves positions only for visible rows;
 * ordinary suffix shifts leave earlier pages alone.
 *
 * Glossary
 * [Band](../../ontology/glossary.md#term-band) — contiguous group of twenty positive mark IDs.
 * [Visible end](../../ontology/glossary.md#term-visible-end) — greatest scalar end among captions on the selected page.
 * [Membership](../../ontology/glossary.md#term-inspector-band-membership) — presence of a live mark ID in its band.
 * [Reanchoring](../../ontology/glossary.md#term-reanchoring) — moving an existing mark endpoint without changing membership.
 */
import type { Editor, Mark } from '../sdk.ts';
import type { MarkStyle } from './text-view.ts';

// Fixed ID bands keep each page bounded even as history removes/restores IDs.
// A lifecycle change touches one band. A splice only invalidates visible rows.
/** Mount a paged list of the active Block’s annotations. Keep each visible row bound to a Property ID so ordinary edits resolve only the displayed band. */
export function inspector(
  list: HTMLUListElement,
  editor: Pick<Editor, 'mark' | 'readRange' | 'length' | 'marks'>,
  styles: ReadonlyMap<string, MarkStyle>,
  signal: AbortSignal,
  allowRemoval = true,
) {
  /** Twenty consecutive positive IDs form one display page. This display choice bounds
   * caption work per refresh regardless of the total number of annotations. */
  const idsPerPage = 20;
  const picker = document.createElement('select');
  picker.setAttribute('aria-label', 'Range IDs');
  list.before(picker);
  const pagesByBand = new Map<
    number,
    {
      /** Picker entry owned by this nonempty band; removed when the last ID leaves. */
      option: HTMLOptionElement;
      /** Current Property handles whose numeric IDs belong to this display band. */
      ids: Set<number>;
    }
  >();
  const visibleRows = new Map<
    number,
    {
      /** List element mounted for this Property in the currently displayed band. */
      row: HTMLLIElement;
      /** Owned Text node updated when this Property’s visible range caption changes. */
      caption: Text;
    }
  >();
  /** Place or remove one mark ID in its fixed band, retaining option order when Undo restores
   * a lower ID. */
  function reconcileInspectorMembership(id: number, exists: boolean) {
    const band = Math.floor((id - 1) / idsPerPage);
    let page = pagesByBand.get(band);
    if (exists) {
      if (!page) {
        const option = new Option(
          'Ranges ' + (band * idsPerPage + 1) + '–' + (band + 1) * idsPerPage,
          String(band),
        );
        // IDs normally arrive in order. Undo may restore an earlier page.
        let insertionIndex = picker.length;
        while (insertionIndex && Number(picker.options[insertionIndex - 1].value) > band) {
          insertionIndex--;
        }
        picker.add(option, insertionIndex);
        page = { option, ids: new Set() };
        pagesByBand.set(band, page);
      }
      page.ids.add(id);
    } else if (page) {
      page.ids.delete(id);
      if (!page.ids.size) {
        page.option.remove();
        pagesByBand.delete(band);
      }
    }
  }
  let lastVisibleScalarEnd = -1;
  /** Resolve current scalar endpoints for the selected band, preserve unchanged row nodes and
   * remember the furthest visible end for later splice invalidation. */
  function renderVisiblePage() {
    lastVisibleScalarEnd = -1;
    picker.hidden = pagesByBand.size < 2;
    const ids = pagesByBand.get(Number(picker.value))?.ids;
    for (const [id, entry] of visibleRows) {
      if (!ids?.has(id)) {
        entry.row.remove();
        visibleRows.delete(id);
      }
    }
    if (!ids) {
      return;
    }
    for (const id of [...ids].sort((a, b) => a - b)) {
      const mark = editor.mark(id);
      if (!mark) {
        continue;
      }
      lastVisibleScalarEnd = Math.max(lastVisibleScalarEnd, mark.end);
      const style = styles.get(mark.type);
      const name = style?.type.label ?? mark.type;
      let entry = visibleRows.get(id);
      if (!entry) {
        const row = document.createElement('li');
        const label = document.createElement('span');
        row.dataset.id = String(id);
        if (style) {
          row.className = style.highlight;
        }
        const caption = document.createTextNode('');
        const button = document.createElement('button');
        label.append(caption);
        button.textContent = 'Remove';
        button.setAttribute('aria-label', 'Remove ' + name + ' range ' + id);
        row.append(label);
        if (allowRemoval) row.append(button);
        const next = Array.from(list.children).find(
          (el) => Number((el as HTMLElement).dataset.id) > id,
        );
        list.insertBefore(row, next ?? null);
        entry = { row, caption };
        visibleRows.set(id, entry);
      }
      const text = name + ' · [' + mark.start + ', ' + mark.end + ')';
      if (entry.caption.data !== text) {
        entry.caption.data = text;
      }
    }
  }
  picker.addEventListener('change', renderVisiblePage, { signal });
  return {
    member: reconcileInspectorMembership,
    render: renderVisiblePage,
    /** Check whether a splice starting at this scalar gap could shift any visible caption. */
    affected: (spliceStartGap: number) => spliceStartGap <= lastVisibleScalarEnd,
    /** Rebuild ID bands from the supplied full inventory on mount or recovery. Rendering after
     * this rebuild is still limited to the selected band. */
    reset(marks: readonly Mark[]) {
      pagesByBand.clear();
      picker.replaceChildren();
      for (const m of marks) {
        reconcileInspectorMembership(m.id, true);
      }
      renderVisiblePage();
    },
  };
}
