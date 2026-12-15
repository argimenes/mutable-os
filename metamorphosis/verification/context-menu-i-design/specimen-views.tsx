/** Render design fixtures into static evidence. These views own no operation,
 * resource, session, or input frame. Fields demonstrate native argument surfaces.
 * Glossary. [Occurrence](../../ontology/glossary.md#term-occurrence) — one displayed fixture or control.
 */
import { For, Show, type ParentProps } from 'solid-js';
import { AlignCenter, AlignLeft, AlignRight, Check, Grid3X3, Link2, createElement } from 'lucide';
import { createControlIcon } from '../../chrysalis-i/mutable/icons.mjs';

// The design has no runtime binding capabilities. Every fixture value is local.
export type DesignSpecimen = Record<string, never>;

/** Wrap the rendered cases in their responsive comparison sheet. */
export function Gallery(props: ParentProps) {
  return <main class="gallery"><header class="intro"><h1>Context Menu I</h1><p>Design specimens in Mutable Classic</p></header>{props.children}</main>;
}

/** Name a comparison state and select its visual layout. */
export function Case(props: ParentProps<{ name: string; layout: string }>) {
  return <section class="design-case" data-layout={props.layout} aria-label={props.name}>
    <h2>{props.name}</h2><div class="case-body">{props.children}</div>
  </section>;
}

/** Render the scope and accessible label appropriate to the displayed surface. */
export function Surface(props: ParentProps<{ name: string; kind: string }>) {
  return <section class="surface" data-kind={props.kind} aria-label={props.name}>{props.children}</section>;
}

/** Display local grouping and arrangement without assigning operational identity. */
export function Group(props: ParentProps<{ label: string; layout: string }>) {
  return <div class="group" data-layout={props.layout} role={props.layout === 'choices' ? 'radiogroup' : 'group'} aria-label={props.label || undefined}>
    <Show when={props.label}><span class="group-label">{props.label}</span></Show>
    {props.children}
  </div>;
}

const supplemental = {
  check: Check, grid: Grid3X3, link: Link2,
  'align-left': AlignLeft, 'align-center': AlignCenter, 'align-right': AlignRight,
};

/** Borrow an existing Classic glyph or render a supplementary Lucide glyph. */
function Glyph(props: { name: string }) {
  return <Show when={props.name} keyed>{name => {
    if (name === 'B' || name === 'I' || name === 'U')
      return <span class="format-letter" data-letter={name} aria-hidden="true">{name}</span>;
    if (!Object.hasOwn(supplemental, name)) return createControlIcon(name);
    const svg = createElement(supplemental[name as keyof typeof supplemental]);
    svg.setAttribute('class', 'control-icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('stroke-width', '1.75');
    return svg;
  }}</Show>;
}

/** Show one command, choice or toggle. A specimen button carries its label and
 * indication only. Unavailable actions explain the blocker beside their label. */
export function Control(props: { glyph: string; label: string; shortcut: string; kind: string; reason: string }) {
  const exclusive = () => props.kind.startsWith('graphical-choice');
  const iconOnly = () => exclusive() || ['icon', 'toggle', 'toggle-on'].includes(props.kind);
  const pressed = () => props.kind === 'toggle-on' || props.kind === 'graphical-choice-on';
  return <div class="control" data-kind={props.kind}>
    <button type="button" disabled={props.kind === 'unavailable'} title={props.reason || props.label}
      aria-label={props.label} role={exclusive() ? 'radio' : undefined} aria-checked={exclusive() ? pressed() : undefined}
      aria-pressed={props.kind.startsWith('toggle') ? pressed() : undefined}
      aria-haspopup={props.kind === 'submenu' ? 'menu' : undefined}>
      <Glyph name={props.glyph}/>
      <Show when={!iconOnly()}><span>{props.label}</span></Show>
      <Show when={props.shortcut}><kbd>{props.shortcut}</kbd></Show>
      <Show when={props.kind === 'submenu'}><Glyph name="chevron-right"/></Show>
    </button>
  </div>;
}

// Both mounts borrow these definitions. Each caller displays a separate surface.
const formatting = [
  { glyph: 'B', label: 'Bold', kind: 'toggle-on' },
  { glyph: 'I', label: 'Italic', kind: 'toggle' },
  { glyph: 'U', label: 'Underline', kind: 'toggle' },
];

/** Present the named segment in either surface using the same control declarations. */
export function PaletteSegment(props: { segment: string; title: string }) {
  if (props.segment !== 'text-formatting') throw Error('Unknown specimen segment: ' + props.segment);
  return <div class="segment" data-segment={props.segment} role="group" aria-label={props.title}>
    <span class="group-label">{props.title}</span>
    <For each={formatting}>{control => <Control {...control} shortcut="" reason=""/>}</For>
  </div>;
}

/** Show the same authored selection at both presentation sites as fixture text. */
export function Reading(props: { text: string; selection: string; tail: string }) {
  return <p class="reading">{props.text} <mark>{props.selection}</mark> {props.tail}</p>;
}

export function Information(props: { text: string }) {
  return <p class="information">{props.text}</p>;
}

/** Show a native field with provisional fixture content and a persistent label. */
export function Field(props: { label: string; kind: string; value: string }) {
  return <label class="field"><span>{props.label}</span>
    <Show when={props.kind === 'textarea'} fallback={<input type={props.kind} value={props.value}/> }>
      <textarea rows="2">{props.value}</textarea>
    </Show>
  </label>;
}

/** Present the current arguments beside explicit submission and cancellation.
 * Unavailable specimen operations remain visibly disabled. */
export function Draft(props: ParentProps<{ title: string; action: string; availability: string }>) {
  return <div class="draft"><h3>{props.title}</h3>{props.children}
    <Show when={props.availability}><p class="availability">{props.availability}</p></Show>
    <div class="draft-actions"><button type="button">Cancel</button>
      <button type="button" class="apply" disabled={!!props.availability}>{props.action}</button>
    </div>
  </div>;
}

/** Draw a fixed graphical choice state and expose its dimensions in native inputs.
 * Grid placement counts one-based rows and columns in this four-by-five preview. */
export function GridPreview(props: { rows: string; columns: string }) {
  const rows = Number(props.rows), columns = Number(props.columns);
  const cells = Array.from({ length: 20 }, (_, index) => ({ row: Math.floor(index / 5) + 1, column: (index % 5) + 1 }));
  return <div class="grid-preview">
    <div class="grid-cells" aria-label={`${rows} rows by ${columns} columns shown`}>
      <For each={cells}>{cell => <button type="button" aria-label={`Rows ${cell.row}, columns ${cell.column}`}
        aria-pressed={cell.row === rows && cell.column === columns}
        data-included={cell.row <= rows && cell.column <= columns}>
        <Show when={cell.row === rows && cell.column === columns}><Glyph name="check"/></Show>
      </button>}</For>
    </div>
    <div class="dimensions"><Field label="Rows" kind="number" value={props.rows}/><Field label="Columns" kind="number" value={props.columns}/></div>
  </div>;
}
