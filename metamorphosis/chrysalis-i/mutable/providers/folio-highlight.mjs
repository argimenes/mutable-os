/** One explicit Ink background operation on the lease's current paper.
 * Glossary. [Text gaps](../../../ontology/glossary.md#term-text-gap) are
 * Block-local scalar boundaries with exclusive end. [Property](../../../ontology/glossary.md#term-property)
 * identifies the complete style, even where a page clips its appearance. */
import { readCharacterStandoff } from '@metamorphosis/chrysalis-i1';
import { inkMarks,inkPaintColour } from '@metamorphosis/chrysalis-i1/ink-repertoire';
import { action,el } from '../ui.mjs';
import { writeInkRange } from './flint-context-menu.mts';
import { revealGuard } from './folio-inventory.mjs';

const colour='#ffe69a';

/** Capture through pointer focus transfer. A new page, selection, revision
 * or client cancels the preview. Only one entire mark can be removed. */
export function installHighlight(reading,bar,readSelection,canEdit) {
  const {lease}=reading;
  const button=action('Highlight',inspectSelection);
  button.disabled=true;
  button.addEventListener('mousedown',event=>event.preventDefault());
  const panel=el('div','folio-highlight');
  bar.append(button,panel);
  let intent;
  function clear() {
    intent=undefined;
    panel.replaceChildren();
    button.disabled=true;
  }
  function eligible(selection) {
    if (!selection?.current() || !reading.current() ||
        !canEdit({owner:lease.owner,id:selection.view.block})) return false;
    const characters=readCharacterStandoff(selection.view.editor,lease.revision);
    return [selection.anchor,selection.head].every(gap=>characters.toCharacterGap(gap)!==undefined);
  }
  function inspectSelection() {
    const selection=readSelection();
    if (!eligible(selection)) return clear();
    const {view,anchor,head,signal}=selection;
    const range={start:Math.min(anchor,head),end:Math.max(anchor,head)};
    const ref={owner:lease.owner,id:view.block};
    const wording=view.editor.readRange(range.start,range.end);
    if (selection.range.toString()!==wording) return clear();
    const revision=lease.revision;
    const current=revealGuard(lease,signal,()=>intent===selection && eligible(selection) &&
      view.editor.readRange(range.start,range.end)===wording);
    intent=selection;
    const sample=el('q','',wording);
    const exact=lease.semantics.query(view.block,{kind:'intersect',...range})
      .filter(({header,segment:{anchor:a}})=>header.type===inkMarks.background &&
        a.kind==='range' && a.start===range.start && a.end===range.end);
    function apply() {
      if (!current()) throw Error('Select the passage again.');
      if (!exact.length) return writeInkRange(lease,ref,range,{type:inkMarks.background,value:colour},revision,signal);
      const property=exact[0].header.id;
      return lease.semantics.dispatch({kind:'removeProperty',property},revision,signal);
    }
    panel.replaceChildren(sample);
    const existing=exact.length===1 && lease.semantics.property(exact[0].header.id);
    if (!exact.length || existing?.segments?.length===1) {
      const paint=existing?inkPaintColour(existing.value):colour;
      if (paint) sample.style.backgroundColor=paint;
      else panel.append('Authored colour unavailable');
      panel.append(action(exact.length?'Remove highlight':'Apply highlight',apply));
    }
    else panel.append('Multiple placements · removal unavailable');
    panel.append(action('Cancel',clear));
  }
  return {clear,select(selection){clear();button.disabled=!eligible(selection);},pending:()=>!!intent};
}
