/** Visual primitives used by the stock Semantex Drawer. Their inputs are local
 * display data and command callbacks. No view acquires a Document or writer.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence).
 */
import { For, Index, Show, type JSX } from 'solid-js';
import { scholarlyStrokePath } from '../../media/ink-strokes.mjs';
import type { DrawerField, DrawerGesture, DrawerPlacement, StyledLabel } from './annotation-drawer-contracts.mts';

type Content = { children?: JSX.Element };
const paths: Record<string, string> = {
  'chevron-left': 'M14 6l-6 6 6 6', 'chevron-right': 'M10 6l6 6-6 6',
  'chevrons-left': 'M12 6l-6 6 6 6m6-12-6 6 6 6', 'chevrons-right': 'M6 6l6 6-6 6m6-12 6 6-6 6',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  search: 'M21 21l-5-5M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  inspect: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Zm13 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z',
  ellipsis: 'M4 12h1m6 0h1m6 0h1', close: 'M6 6l12 12M18 6 6 18',
  colour: 'M12 3C9 8 6 11 6 15a6 6 0 0 0 12 0c0-4-3-7-6-12Z',
};

/** Render one glyph. The button owning it supplies the accessible name. */
function Glyph(props: { name: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d={paths[props.name] ?? paths.inspect}/>
  </svg>;
}

export function AnnotationDrawerSurface(props: Content & { name: string; placement: () => DrawerPlacement }) {
  return <div class="annotation-drawer-position" data-docked={props.placement().docked}
    style={{ left: props.placement().left + 'px', top: props.placement().top + 'px',
      width: props.placement().width + 'px', '--drawer-seam': (props.placement().seam ?? 12) + 'px' }}>
    <section class="annotation-drawer" aria-label={props.name} data-docked={props.placement().docked}
      style={{ 'max-height': props.placement().maxHeight + 'px' }}>{props.children}</section>
  </div>;
}

export function AnnotationLabelStrip(props: Content & { name: string }) {
  return <div class="annotation-label-strip" role="group" aria-label={props.name}>{props.children}</div>;
}

/** Present styling through native text and the shared open-stroke primitive.
 * This sample neither mounts a Text occurrence nor enters an authored renderer. */
export function StyledTextLabel(props: { presentation: () => StyledLabel }) {
  return <span class="annotation-label-sample"
    style={{ 'font-weight': props.presentation().weight, 'font-style': props.presentation().slant, color: props.presentation().colour }}>
    <Show when={props.presentation().icon}>{icon => <span class="annotation-label-icon" aria-hidden="true">{icon()}</span>}</Show>
    {props.presentation().text}
    <Show when={props.presentation().stroke}>{stroke => <svg class="annotation-label-underline" aria-hidden="true" viewBox="0 0 100 4" preserveAspectRatio="none">
      <path d={scholarlyStrokePath(0, 2, 100)} fill="none" stroke={stroke()} vector-effect="non-scaling-stroke"/>
    </svg>}</Show>
  </span>;
}

/** Wrap one detached label in the Drawer's independent selected-state control. */
export function AnnotationMarkLabel(props: { presentation: () => StyledLabel; selected: () => boolean; onSelect(): void }) {
  return <button type="button" class="annotation-mark-label" aria-pressed={props.selected()} onClick={props.onSelect}>
    <StyledTextLabel presentation={props.presentation}/>
  </button>;
}

export function AnnotationActionRow(props: Content & { caption: () => string; detail: () => string }) {
  return <div class="annotation-action-row"><span class="annotation-active"><strong title={props.caption()}>{props.caption()}</strong>
    <Show when={props.detail()}>{detail => <small title={detail()}>{detail()}</small>}</Show></span>
    <div class="annotation-actions">{props.children}</div></div>;
}

export function AnnotationGlyph(props: { glyph: string; name: string; group: string; modifiedName: string; enabled: () => boolean; onRun(event: DrawerGesture): void }) {
  return <button type="button" class="annotation-glyph" data-group={props.group}
    data-command={props.glyph} aria-label={props.name}
    title={props.modifiedName ? props.name + ' · Shift-click: ' + props.modifiedName : props.name}
    disabled={!props.enabled()} onClick={event => props.onRun(event)}>
    <Glyph name={props.glyph}/>
  </button>;
}

export function AnnotationProviderGlyph(props: { glyph: () => string; name: () => string; enabled: () => boolean; onRun(): void }) {
  return <button type="button" class="annotation-glyph" title={props.name()} aria-label={props.name()}
    disabled={!props.enabled()} onClick={props.onRun}><Glyph name={props.glyph()}/></button>;
}

export function AnnotationSecondaryPanel(props: Content) {
  return <div class="annotation-secondary-panel">{props.children}</div>;
}

export function AnnotationTypedFields(props: {
  fields: () => readonly DrawerField[]; onEdit(change: { key: string; value: string }): void; onApply(): void; onCancel(): void;
}) {
  return <Show when={props.fields().length}>
    <form class="annotation-fields" onSubmit={event => { event.preventDefault(); props.onApply(); }}>
      <Index each={props.fields()}>{field => <label>{field().label}
        <Show when={field().kind === 'select'} fallback={
          <input type={field().kind} value={field().value} required
            onInput={event => props.onEdit({ key: field().key, value: event.currentTarget.value })}/>
        }>
          <select aria-label={field().label} value={field().value} required onChange={event => props.onEdit({ key: field().key, value: event.currentTarget.value })}>
            <option value="">Choose…</option>
            <For each={field().options}>{choice => <option value={choice.value}>{choice.label}</option>}</For>
          </select>
        </Show>
      </label>}</Index>
      <div class="annotation-field-actions"><button type="submit">Apply</button><button type="button" onClick={props.onCancel}>Cancel</button></div>
    </form>
  </Show>;
}

export function AnnotationSegmentChoices(props: {
  segments: () => readonly { id: number; label: string; selected: boolean }[]; onSelect(id: number): void;
}) {
  return <label>Segment<select aria-label="Segment" onChange={event => props.onSelect(Number(event.currentTarget.value))}>
    <For each={props.segments()}>{segment => <option value={segment.id} selected={segment.selected}>{segment.label}</option>}</For>
  </select></label>;
}

export function AnnotationCommandButton(props: { label: string; enabled: () => boolean; onRun(): void }) {
  return <button type="button" disabled={!props.enabled()} onClick={props.onRun}>{props.label}</button>;
}

export function AnnotationStatusRegion(props: { status: () => string }) {
  return <div class="annotation-status" role="status" aria-live="polite" hidden={!props.status()}>{props.status()}</div>;
}
