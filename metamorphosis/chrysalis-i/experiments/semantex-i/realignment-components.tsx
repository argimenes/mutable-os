/** Glossary. [Capability](../../../ontology/glossary.md#term-capability) — a scoped native role borrowed by an occurrence. */
/** Candidate pure SolidJS presentation. No provider access, authority acquisition,
 * persistence, effect-driven command or global Application selection. All actions
 * originate in a user event and are revalidated by the occurrence controller.
 * Use existing CSS/theme contracts; class names here are local presentation hints.
 */
import { For, Show } from 'solid-js';
import type { PredicateDraft, KnowledgeTarget, KnowledgeParticipant,
  ReadState, QueryCriteriaProps, ClaimQueryResultsProps,
  ClaimInspectionProps, CommandButtonProps, ClaimDraftFieldsProps, IncidenceEditorProps,
  EvidenceFieldsProps, CommitControlsProps, AssociationSearchProps, AssociationResultsProps,
  AssociationInspectionProps, CaptureStatusProps, CitationControlsProps, BindingSourceProps,
  BindingContextProps, BindingInspectionProps, BindingCommandsProps } from './realignment-contracts';

function targetKey(t: KnowledgeTarget): string {
  // UI option identity only: never use it as an admission or canonical resolver.
  return JSON.stringify([t.cabinet, t.namespace, t.family, t.id]);
}
function stateMessage<T>(s: ReadState<T>): string {
  switch (s.kind) {
    case 'idle': return 'No current request';
    case 'pending': return 'Reading…';
    case 'retired': return 'Reader retired — no current result';
    case 'unavailable': return 'Reader unavailable';
    case 'changed': return s.diagnostic;
    case 'refused': return s.diagnostic;
    case 'failed': return s.diagnostic;
    case 'resolved': return '';
  }
}
function resolved<T>(s: ReadState<T>): T | undefined { return s.kind === 'resolved' ? s.value : undefined; }
function Status(props: { text: string }) { return <Show when={props.text}><p role="status">{props.text}</p></Show>; }
function Validation(props: { errors: readonly string[] }) {
  return <Show when={props.errors.length}><ul aria-label="Validation"><For each={props.errors}>{error => <li>{error}</li>}</For></ul></Show>;
}
function PredicateFields(props: {
  row: PredicateDraft; enabled: boolean; onRole: (v: string) => void; onLookup: (v: string) => void;
  onTarget: (v: KnowledgeTarget) => void; onRemove: () => void;
}) {
  return <fieldset disabled={!props.enabled}>
    <label>Role <select value={props.row.role} onChange={e => props.onRole(e.currentTarget.value)}>
      <option value="">Select a role</option>
      <For each={props.row.roleChoices}>{role => <option value={role}>{role}</option>}</For>
    </select></label>
    <label>Find Entity or Concept <input value={props.row.lookupTerm ?? ''} onInput={e => props.onLookup(e.currentTarget.value)}/></label>
    <Status text={props.row.lookupStatus ?? ''}/>
    <Show when={props.row.target}>{target => <p>Selected: {props.row.targetLabel ?? target().id}</p>}</Show>
    <label>Exact target <select value={props.row.target ? targetKey(props.row.target) : ''} onChange={e => {
      const choice = props.row.targetChoices.find(c => targetKey(c.target) === e.currentTarget.value);
      if (choice && !choice.disabled) props.onTarget(choice.target);
    }}>
      <option value="">Select a result</option>
      <For each={props.row.targetChoices}>{choice => <option value={targetKey(choice.target)} disabled={choice.disabled}>{choice.label} · {choice.target.id}</option>}</For>
    </select></label>
    <button type="button" onClick={props.onRemove}>Remove</button>
  </fieldset>;
}
export function QueryCriteria(props: QueryCriteriaProps) {
  return <section aria-label="Claim query criteria">
    <label>Inquiry type <select value={props.draft().mode} onChange={e => {
      const value = e.currentTarget.value;
      if (value === 'lexical' || value === 'semantic') props.onChange({kind:'mode', value});
    }}><option value="lexical">Literal expression</option><option value="semantic">Participant and qualifier roles</option></select></label>
    <label>Statement kind (optional) <input value={props.draft().kind} onInput={e => props.onChange({kind:'kind',value:e.currentTarget.value})}/></label>
    <Show when={props.draft().mode === 'lexical'} fallback={
      <For each={['participants','qualifiers'] as const}>{family => <section aria-label={family}>
        <h4>{family === 'participants' ? 'Role-bearing participants' : 'Context and qualifiers'}</h4>
        <For each={props.draft()[family].map(row => row.key)}>{key => <PredicateFields
          row={props.draft()[family].find(row => row.key === key)!} enabled={true}
          onRole={value => props.onChange({kind:'role',family,key,value})}
          onLookup={value => props.onChange({kind:'lookup',family,key,value})}
          onTarget={value => props.onChange({kind:'target',family,key,value})}
          onRemove={() => props.onChange({kind:'remove',family,key})}/> }</For>
        <button type="button" onClick={() => props.onChange({kind:'add',family})}>Add {family === 'participants' ? 'participant' : 'qualifier'}</button>
      </section>}</For>
    }><label>Expression <input value={props.draft().term} onInput={e => props.onChange({kind:'term',value:e.currentTarget.value})}/></label></Show>
    <Validation errors={props.draft().validation}/>
    <button type="button" disabled={!props.canRun()} onClick={props.onRun}>Run inquiry</button>
    <button type="button" onClick={props.onClear}>Clear inquiry</button>
  </section>;
}
export function ClaimQueryResults(props: ClaimQueryResultsProps) {
  return <section aria-label="Claim results">
    <Status text={stateMessage(props.state())}/>
    <Show when={resolved(props.state())}>{page => <>
      <p>{page().scopeLabel}</p><Status text={page().diagnostic ?? (!page().complete ? 'Result window is incomplete; inspect scope or request the next page.' : '')}/>
      <Show when={page().rows.length} fallback={<p>No matching statements in this result window.</p>}>
        <ul><For each={page().rows}>{row => <li>
          <button type="button" disabled={!row.target} onClick={() => { if (row.target) props.onSelect(row.target); }}>{row.name || row.id}</button>
          <small> {row.type ?? 'Claim'} · {row.id}</small>
        </li>}</For></ul>
      </Show>
      <button type="button" disabled={!page().hasPrevious} onClick={props.onPrevious}>Previous</button>
      <button type="button" disabled={!page().hasMore} onClick={props.onNext}>Next</button>
      <p>Showing {page().rows.length} at offset {page().offset}</p>
    </>}</Show>
    <button type="button" onClick={props.onRefresh}>Refresh inquiry</button>
  </section>;
}
function Endpoints(props: { title: string; rows: readonly KnowledgeParticipant[]; onNavigate: (v: KnowledgeTarget) => void }) {
  return <section aria-label={props.title}><h4>{props.title}</h4><ul><For each={props.rows}>{row => <li>
    {row.role ?? 'Unspecified role'} · <button type="button" disabled={row.status !== 'resolved'} onClick={() => props.onNavigate(row.target)}>{row.name ?? row.target.id}</button>
    <small> {row.status}</small><Show when={typeof row.time?.expression === 'string' ? String(row.time?.expression) : ''}>{time => <span> · {time()}</span>}</Show>
  </li>}</For></ul></section>;
}
export function ClaimInspection(props: ClaimInspectionProps) {
  return <section aria-label="Exact statement inspection"><Status text={stateMessage(props.state())}/>
    <Show when={resolved(props.state())}>{result => <>
      <Status text={result().status}/>
      <Show when={result().record}>{record => <>
        <h4>{record().name}</h4><p>{record().type ?? 'Claim'} · {record().id}</p>
        <p>{record().expression ?? 'No authored expression'}</p>
        <Endpoints title="Participants" rows={record().participants ?? []} onNavigate={props.onNavigate}/>
        <Endpoints title="Qualifiers" rows={(record().qualifiers ?? []) as readonly KnowledgeParticipant[]} onNavigate={props.onNavigate}/>
        <p>{record().evidence?.length ?? 0} evidence records in this response{result().complete === false ? ' (incomplete)' : ''}</p>
        <Show when={record().attribution}><details><summary>Recording attribution</summary><pre>{JSON.stringify(record().attribution, null, 2)}</pre></details></Show>
        <button type="button" disabled={!props.canEdit() || result().status !== 'resolved' || !record().target} onClick={() => { const t=record().target; if(t) props.onEdit(t); }}>Edit statement</button>
      </>}</Show>
      <Status text={result().complete === false ? 'Inspection is incomplete.' : ''}/>
    </>}</Show>
  </section>;
}
export function CommandButton(props: CommandButtonProps) { return <button type="button" disabled={!props.enabled()} onClick={props.onRun}>{props.label}</button>; }
export function ClaimDraftFields(props: ClaimDraftFieldsProps) {
  return <fieldset disabled={!props.enabled()}><legend>{props.draft().mode === 'create' ? 'New statement' : 'Edit statement'}</legend>
    <p>Recording Actor: {props.draft().actorLabel}</p><Show when={props.draft().target}>{target => <p>{target().id} · revision {props.draft().revision}</p>}</Show>
    <label>Kind <select value={props.draft().kind} onChange={e => props.onChange({kind:'kind',value:e.currentTarget.value})}>
      <option value="">Unspecified (where admitted)</option><For each={props.draft().kindChoices}>{kind => <option value={kind}>{kind}</option>}</For>
    </select></label>
    <label>Statement expression <textarea value={props.draft().expression ?? ''} onInput={e => props.onChange({kind:'expression',value:e.currentTarget.value})}/></label>
    <button type="button" onClick={() => props.onChange({kind:'expression',value:null})}>No expression</button>
    <Validation errors={props.draft().validation}/>
  </fieldset>;
}
export function IncidenceEditor(props: IncidenceEditorProps) {
  return <section aria-label={props.title}><h4>{props.title}</h4>
    <For each={props.rows().map(row => row.key)}>{key => <PredicateFields row={props.rows().find(row => row.key === key)!} enabled={props.enabled()}
      onRole={value => props.onChange({kind:'role',key,value})}
      onLookup={value => props.onChange({kind:'lookup',key,value})}
      onTarget={value => props.onChange({kind:'target',key,value})}
      onRemove={() => props.onChange({kind:'remove',key})}/> }</For>
    <button type="button" disabled={!props.enabled()} onClick={props.onAdd}>Add incidence</button>
  </section>;
}
export function EvidenceFields(props: EvidenceFieldsProps) {
  return <section aria-label="Optional evidence"><h4>Optional evidence</h4><Status text={props.state().status}/>
    <For each={props.state().links}>{link => <p>{link.label} <button type="button" disabled={!props.enabled() || !link.removable} onClick={() => props.onChange({kind:'remove',identity:link.identity})}>Remove evidence link</button></p>}</For>
    <Show when={props.state().supported}><For each={props.state().choices}>{choice => <button type="button" disabled={!props.enabled()} onClick={() => props.onChange({kind:'add',identity:choice.identity})}>Attach {choice.label}</button>}</For></Show>
    <p>A text witness is not required to author a statement.</p>
  </section>;
}
export function CommitControls(props: CommitControlsProps) {
  return <section aria-label="Statement command"><Status text={`${props.state().kind}: ${props.state().message}`}/>
    <Show when={props.state().receiptLabel}>{label => <p>Receipt: {label()}</p>}</Show>
    <button type="button" disabled={!props.canCommit()} onClick={props.onCommit}>Commit statement</button>
    <button type="button" onClick={props.onCancel}>Cancel draft</button>
    <button type="button" disabled={!props.canRecover()} onClick={props.onRecover}>Recover established outcome</button>
  </section>;
}
export function AssociationSearch(props: AssociationSearchProps) {
  return <section aria-label="Find an association"><label>Association type, label or exact ID <input value={props.draft().term} onInput={e => props.onChange({term:e.currentTarget.value})}/></label>
    <Validation errors={props.draft().validation}/><button type="button" disabled={!props.canRun()} onClick={props.onRun}>Find associations</button>
  </section>;
}
export function AssociationResults(props: AssociationResultsProps) {
  return <section aria-label="Association results"><Status text={stateMessage(props.state())}/>
    <Show when={resolved(props.state())}>{page => <><p>{page().scopeLabel}</p>
      <Status text={page().diagnostic ?? (!page().complete ? 'Incomplete result window' : '')}/>
      <Show when={page().rows.length} fallback={<p>No matching associations in this window.</p>}><ul><For each={page().rows}>{row => <li>
        <button type="button" onClick={() => props.onSelect(row.association)}>{row.label}</button><small> {row.roleSummary} · {row.association.target.id}</small>
      </li>}</For></ul></Show>
      <button type="button" disabled={!page().hasPrevious} onClick={props.onPrevious}>Previous</button><button type="button" disabled={!page().hasMore} onClick={props.onNext}>Next</button>
    </>}</Show>
  </section>;
}
export function AssociationInspection(props: AssociationInspectionProps) {
  return <section aria-label="Exact association"><Status text={stateMessage(props.state())}/>
    <Show when={resolved(props.state())}>{result => <>
      <Status text={result().status}/><p>{result().label ?? result().association.target.id}</p>
      <p>{result().association.representation} · {result().association.target.id}</p>
      <Endpoints title="Directional endpoints" rows={result().endpoints} onNavigate={props.onNavigate}/>
      <p>{result().contextLabel ?? ''}</p><Status text={result().complete ? '' : 'Incomplete inspection'}/>
      <h4>Textual witnesses</h4><Show when={result().witnessAvailability === 'available'} fallback={<p>Witness navigation: {result().witnessAvailability}</p>}>
        <Show when={result().witnesses.length} fallback={<p>No current witnesses in this result.</p>}><For each={result().witnesses}>{w => <button type="button" onClick={() => props.onWitness(w.target)}>{w.label}</button>}</For></Show>
      </Show>
    </>}</Show>
  </section>;
}
export function CaptureStatus(props: CaptureStatusProps) {
  return <section aria-label="Text capture"><Status text={`${props.capture().status}: ${props.capture().message}`}/>
    <p>{props.capture().documentLabel ?? ''}</p><blockquote>{props.capture().passage ?? ''}</blockquote><p>{props.capture().markLabel ?? ''}</p>
    <button type="button" disabled={!props.canCapture()} onClick={props.onCapture}>Capture selected passage or mark</button><button type="button" onClick={props.onClear}>Clear capture</button>
  </section>;
}
export function CitationControls(props: CitationControlsProps) {
  return <section aria-label="Relationship reference command"><Status text={`${props.state().outcome}: ${props.state().message}`}/><p>Chosen association: {props.state().selectedLabel ?? 'None'}</p>
    <button type="button" disabled={!props.canLink()} onClick={props.onLink}>Link selected passage</button>
    <button type="button" disabled={!props.canReassign()} onClick={props.onReassign}>Reassign selected mark</button><button type="button" onClick={props.onCancel}>Cancel</button>
  </section>;
}
export function BindingSource(props: BindingSourceProps) {
  return <section aria-label="Progenitor Block"><h4>Source Block</h4><Status text={`${props.state().status}: ${props.state().message}`}/><p>{props.state().label ?? ''}</p>
    <button type="button" disabled={!props.canSelectSource()} onClick={props.onSelectSource}>Use explicitly selected source Block</button><button type="button" onClick={props.onClear}>Clear source</button>
  </section>;
}
export function BindingContext(props: BindingContextProps) {
  return <section aria-label="Receiving composition"><h4>Receiving composition</h4><p>{props.state().documentLabel ?? ''} · {props.state().placementLabel ?? ''}</p><Status text={props.state().message}/>
    <button type="button" disabled={!props.canSelectDestination()} onClick={props.onSelectDestination}>Use explicitly selected receiving position</button>
  </section>;
}
export function BindingInspection(props: BindingInspectionProps) {
  return <section aria-label="Binding inspection"><Status text={stateMessage(props.state())}/>
    <Show when={resolved(props.state())}>{result => <><Status text={`${result().status}: ${result().message}`}/><p>Source: {result().sourceLabel}</p><p>Receiver: {result().receivingLabel ?? 'Not yet selected'} · {result().placementId ?? 'No existing placement'}</p>
      <p>{result().readOnly ? 'Read-only occurrence' : 'Source editing may be available through the admitted writer'}</p>
      <button type="button" disabled={result().status !== 'resolved'} onClick={props.onNavigateSource}>Navigate to source</button></>}</Show>
    <button type="button" onClick={props.onRefresh}>Refresh binding inspection</button>
  </section>;
}
export function BindingCommands(props: BindingCommandsProps) {
  return <section aria-label="Binding operations"><Status text={`${props.state().outcome}: ${props.state().message}`}/>
    <button type="button" disabled={!props.canBind()} onClick={props.onBind}>Transclude live source</button>
    <button type="button" disabled={!props.canUnlink()} onClick={props.onUnlink}>Unlink receiving placement only</button>
    <button type="button" disabled={!props.canDetach()} onClick={props.onDetach}>Detach into independent copy</button>
    <button type="button" disabled={!props.canDuplicate()} onClick={props.onDuplicate}>Duplicate independently</button>
    <button type="button" onClick={props.onCancel}>Cancel selection</button>
  </section>;
}
