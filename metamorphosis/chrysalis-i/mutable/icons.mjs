/** Lucide glyphs used by stock DOM and Solid views. The caller keeps its label,
 * action, enabled state and events. Creating an icon performs no lookup or write.
 * Glossary. [Occurrence](../../ontology/glossary.md#term-occurrence) — the view that owns the SVG node.
 */
import {
  AlignLeft, AlignCenter, AlignRight, Bold, Italic, Underline, Link2, Grid3X3, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Copy, Droplet, Ellipsis,
  Eye, FilePlus, FolderOpen, MessageSquareText, Minus, PanelsTopLeft, Plus, Redo2,
  Save, Search, Undo2, X, createElement,
} from 'lucide';

// The Drawer provider contract carries glyph names. Unknown contributions keep
// the existing inspection fallback. Other callers name only glyphs they use.
const glyphs = {
  'chevron-left': ChevronLeft, 'chevron-right': ChevronRight,
  'chevrons-left': ChevronsLeft, 'chevrons-right': ChevronsRight,
  plus: Plus, minus: Minus, search: Search, inspect: Eye, ellipsis: Ellipsis,
  close: X, colour: Droplet, 'new-file': FilePlus, 'open-folder': FolderOpen,
  copy: Copy, annotations: MessageSquareText, window: PanelsTopLeft,
  save: Save, undo: Undo2, redo: Redo2,
  bold: Bold, italic: Italic, underline: Underline, link: Link2, grid: Grid3X3,
  'align-left': AlignLeft, 'align-center': AlignCenter, 'align-right': AlignRight,
};

/** Create one fresh decorative SVG in the current browser Document. Its owning
 * control supplies the accessible name and disposes of the node on retirement.
 * @param {string} name
 */
export function createControlIcon(name) {
  const glyph = Object.hasOwn(glyphs, name) ? glyphs[name] : Eye;
  const svg = createElement(glyph);
  svg.setAttribute('class', 'control-icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('stroke-width', '1.75');
  return svg;
}

/** Decorate an existing labelled button without changing its command or name.
 * @param {HTMLButtonElement} button
 * @param {string} name
 */
/* <site id="classic.decorate-control" contributes="assertion:ClassicVisualVocabulary"/> */
export function decorateControl(button, name) {
  button.classList.add('classic-control');
  button.prepend(createControlIcon(name));
  return button;
}
