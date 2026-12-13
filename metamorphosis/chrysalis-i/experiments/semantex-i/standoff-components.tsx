/** Solid presentation of detached Standoff observations and explicit actions.
 * All domain reads, commands, freshness decisions and receipts belong to the controller.
 * Glossary. [Standoff Property](../../../ontology/glossary.md#concept-standoff-property).
 */
import { For, Show, type Accessor, type ParentProps } from 'solid-js';
import type { KnowledgeTarget } from '../../mutable/knowledge-contracts.mts';
import type { StandoffSourceView, InverseMode, InverseQueryView, MarkPage, MarkTarget, StandoffRecordView, EnrichmentDraft } from './standoff-contracts';

/** Supply layout and an accessible name for the choices composed by Semantex. */
export function StandoffCaptureChoiceList(props: ParentProps) {
  return <div role="group" aria-label="Overlapping Ink annotations">{props.children}</div>;
}

/** Present one exact controller command with the label of its current capture. */
export function StandoffCaptureChoiceButton(props: { label: Accessor<string>; enabled: Accessor<boolean>; onRun: () => void }) {
  return <button type="button" disabled={!props.enabled()} onClick={props.onRun}>{props.label()}</button>;
}

function Witness(props: { source: StandoffSourceView; onTarget?: (target: KnowledgeTarget) => void }) {
  return <div>
    <p>{props.source.status} · {props.source.observation}</p>
    <small>Document {props.source.document} · Property {props.source.property} · {props.source.scope}</small>
    <Show when={props.source.excerpt}><p>Excerpt at capture: {props.source.excerpt}</p></Show>
    <Show when={props.source.authoredTarget}>{target =>
      <Show when={props.onTarget} fallback={<p>Observed authored target: {target().label}</p>}>{open =>
        <button type="button" onClick={() => open()(target().target)}>Open authored referent {target().label}</button>
      }</Show>
    }</Show>
  </div>;
}
/** Display detached source evidence and delegate the exact authored referent command. */
export function StandoffSourceCard(props: { source: Accessor<StandoffSourceView | undefined>; onTarget: (target: KnowledgeTarget) => void }) {
  return <section aria-label="Selected authored mark"><h4>Authored source</h4>
    <Show when={props.source()} fallback={<p>No exact mark selected.</p>}>{source => <Witness source={source()} onTarget={props.onTarget}/>}</Show>
  </section>;
}
export function StandoffInverseQuery(props: { query: Accessor<InverseQueryView>; onMode: (mode: InverseMode) => void; onRun: () => void; canRun: Accessor<boolean> }) {
  return <section aria-label="Inverse Standoff inquiry"><h4>Enrolled marks only</h4>
    <p>{props.query().target?.label ?? 'Select Knowledge in CARDex to start inquiry'}</p>
    <label>Find marks by <select value={props.query().mode} onChange={e => props.onMode(e.currentTarget.value === 'authored-target' ? 'authored-target' : 'enrichment-target')}>
      <option value="authored-target">Authored reference</option><option value="enrichment-target">Independent enrichment</option>
    </select></label>
    <button type="button" disabled={!props.canRun()} onClick={props.onRun}>Find marks</button>
    <p role="status">{props.query().status}</p>
  </section>;
}
export function StandoffResultList(props: { page: Accessor<MarkPage>; onSelect: (target: MarkTarget) => void; onNext: () => void; onPrevious: () => void }) {
  return <section aria-label="Enrolled mark results">
    <p role="status">{props.page().status}</p>
    <ul><For each={props.page().rows}>{row => <li><button type="button" onClick={() => props.onSelect(row.target)}>{row.label} · {row.status} · {row.target.id}</button></li>}</For></ul>
    <button type="button" disabled={!props.page().hasPrevious} onClick={props.onPrevious}>Previous</button>
    <button type="button" disabled={!props.page().hasNext} onClick={props.onNext}>Next</button>
  </section>;
}
export function StandoffRecordCard(props: { record: Accessor<StandoffRecordView | undefined>; onTarget: (target: KnowledgeTarget) => void; onEdit: (id: string) => void }) {
  return <section aria-label="Graph-side mark"><h4>Graph-side mark</h4>
    <Show when={props.record()} fallback={<p>No enrolled mark selected.</p>}>{record => <>
      <small>{record().target.namespace} · {record().target.id}</small>
      <Witness source={record().source}/>
      <h5>Independently authored Graph associations (outgoing)</h5>
      <ul><For each={record().associations}>{row => <li>
        <span>{row.role} · </span><button type="button" onClick={() => props.onTarget(row.target.target)}>{row.target.label}</button>
        <button type="button" disabled={!row.canEdit} onClick={() => props.onEdit(row.id)}>Edit association</button>
      </li>}</For></ul>
      <Show when={!record().associationsComplete}><p>Additional associations not included in this inspection.</p></Show>
    </>}</Show>
  </section>;
}
export function StandoffEnrichmentEditor(props: {
  draft: Accessor<EnrichmentDraft>; onRole: (role: string) => void; onTerm: (term: string) => void; onSearch: () => void;
  onTarget: (target: KnowledgeTarget) => void; canCommit: Accessor<boolean>; canWithdraw: Accessor<boolean>;
  canRecover: Accessor<boolean>; onCommit: () => void; onWithdraw: () => void; onCancel: () => void; onRecover: () => void;
}) {
  return <section aria-label="Independent enrichment draft"><h4>Graph association</h4>
    <fieldset disabled={!props.draft().editable}>
      <label>Association role <input value={props.draft().role} onInput={e => props.onRole(e.currentTarget.value)}/></label>
      <label>Find an existing Entity, Concept or Claim <input value={props.draft().term} onInput={e => props.onTerm(e.currentTarget.value)}/></label>
      <button type="button" disabled={!props.draft().canSearch} onClick={props.onSearch}>Search Knowledge</button>
      <ul><For each={props.draft().candidates}>{candidate => <li><button type="button" onClick={() => props.onTarget(candidate.target)}>{candidate.label} · {candidate.target.family} · {candidate.target.id}</button></li>}</For></ul>
      <p>Selected target: {props.draft().selected?.label ?? 'None'}</p>
    </fieldset>
    <p role="status">{props.draft().status}</p>
    <button type="button" disabled={!props.canCommit()} onClick={props.onCommit}>Commit association</button>
    <button type="button" disabled={!props.canWithdraw()} onClick={props.onWithdraw}>Withdraw association</button>
    <button type="button" disabled={!props.draft().canCancel} onClick={props.onCancel}>Cancel</button>
    <button type="button" disabled={!props.canRecover()} onClick={props.onRecover}>Recover committed outcome</button>
  </section>;
}
