/** Solid presentation components registered by the isolated Semantex catalogue.
 * Components receive live values or stable occurrence-owned commands and own
 * no Cabinet, Document or SDK acquisitions.
 *
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) — one
 * mounted presentation with its own editable controls and cleanup.
 */
import { For, Show, onCleanup, onMount, type Accessor, type ParentProps } from 'solid-js';

/** Ordinary choice values and their visible names, owned by a controller. */
export interface Choice {
  /** Stable string emitted by the browser select. */ value: string;
  /** Label presented to the user. */ label: string;
}

export interface RowCommand {
  /** Visible and accessible action label. */ label: Accessor<string>;
  /** Icon shown on the compact row. */ glyph: string;
  /** True while the governed command can accept a new invocation. */ enabled: Accessor<boolean>;
  /** User-invoked closure returning immediately to the rendering scope. */ run: () => void;
  /** Optional accessibility state for toggled command ownership. */ pressed?: Accessor<boolean>;
}

export interface Excerpt {
  /** Current edition Segment identity, retained through text rebasing. */ identity: number;
  /** Available excerpt for the current mounted detail. */ text: Accessor<string>;
}

/** A detail owner may attach a narrow existing widget to its empty slot. */
export type MountSlot = (element: HTMLElement) => () => void;

export function InstrumentPanel(props: ParentProps<{ title: string; status: Accessor<string> }>) {
  return <section aria-label={props.title} class="semantex-instrument">
    <h3>{props.title}</h3>
    <Show when={props.status()}><p role="status">{props.status()}</p></Show>
    {props.children}
  </section>;
}
export function InstrumentToolbar(props: ParentProps) {
  return <div class="mention-tools">{props.children}</div>;
}
export function FilterInput(props: { label: string; value: Accessor<string>; onInput: (value: string) => void }) {
  return <input aria-label={props.label} placeholder={props.label} value={props.value()}
    onInput={event => props.onInput(event.currentTarget.value)} />;
}
export function SortPicker(props: { label: string; value: Accessor<string>; options: readonly Choice[]; onSelect: (value: string) => void }) {
  return <select aria-label={props.label} value={props.value()}
    onChange={event => props.onSelect(event.currentTarget.value)}>
    <For each={props.options}>{choice => <option value={choice.value}>{choice.label}</option>}</For>
  </select>;
}
export function ToggleControl(props: { label: string; checked: Accessor<boolean>; onChange: (value: boolean) => void }) {
  return <label><input type="checkbox" checked={props.checked()}
    onChange={event => props.onChange(event.currentTarget.checked)} /> {props.label}</label>;
}
export function StatusRegion(props: { status: Accessor<string> }) {
  return <small role="status">{props.status()}</small>;
}
export function BrushStatus(props: { status: Accessor<string>; onCancel: () => void }) {
  return <Show when={props.status()}>
    <p class="brush-status" role="status">{props.status()} <button onClick={props.onCancel}>Cancel brush</button></p>
  </Show>;
}
export function EntityGroupList(props: ParentProps) {
  return <div class="group-list" aria-label="Local mentions in this Document">{props.children}</div>;
}
export function EntityGroup(props: ParentProps<{
  identity: string; expanded: Accessor<boolean>; onHighlight: () => void; onClearHighlight: () => void;
}>) {
  return <section class="mention-group" data-reference={props.identity} data-expanded={props.expanded()}
    onPointerEnter={props.onHighlight} onPointerLeave={props.onClearHighlight}
    onFocusIn={props.onHighlight}
    onFocusOut={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) props.onClearHighlight(); }}>
    {props.children}
  </section>;
}
export function EntityGroupHeading(props: {
  name: Accessor<string>; count: Accessor<number>; expanded: Accessor<boolean>; onToggle: () => void;
}) {
  return <div class="mention-heading">
    <button type="button" class="group-title" aria-expanded={props.expanded()} onClick={props.onToggle}>
      {props.name()} · {props.count()}
    </button>
  </div>;
}
export function ReferenceDiagnostic(props: { status: Accessor<string> }) {
  return <small class="mention-diagnostic">{props.status()}</small>;
}
export function EntityRowCommands(props: { commands: Accessor<readonly RowCommand[]> }) {
  return <div class="mention-actions">
    <For each={props.commands()}>{command => <button type="button" disabled={!command.enabled()}
      aria-pressed={command.pressed?.()} aria-label={command.label()} title={command.label()} onClick={command.run}>{command.glyph}</button>}</For>
  </div>;
}
export function EntityDetail(props: { detail: Accessor<string> }) {
  return <small class="mention-diagnostic">{props.detail()}</small>;
}
export function MentionExcerptList(props: {
  excerpts: Accessor<readonly Excerpt[]>; onNavigate: (identity: number) => void;
}) {
  return <div>
    <For each={props.excerpts()}>{excerpt =>
      <button type="button" class="mention" onClick={() => props.onNavigate(excerpt.identity)}>{excerpt.text() || 'Mention'}</button>
    }</For>
  </div>;
}
/** Attach the controller's narrow historical widget once and release it with
 * this conditional scope before another row gains its own proposal. */
export function ReferenceInterpretations(props: { evidence: Accessor<string>; commands: MountSlot }) {
  let slot!: HTMLDivElement;
  onMount(() => {
    const dispose = props.commands(slot);
    onCleanup(dispose);
  });
  return <div><Show when={props.evidence()}><small>{props.evidence()}</small></Show><div ref={slot} /></div>;
}
