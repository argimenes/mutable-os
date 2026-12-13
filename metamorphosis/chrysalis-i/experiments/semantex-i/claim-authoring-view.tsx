/** Use the generated Claim draft with the admitted Graph writer and Edition
 * saved-passage capture. The controller owns effects and immutable retry intent.
 * Glossary. [Claim](../../../ontology/glossary.md#concept-claim) — an independently identified statement.
 */
import { createSignal } from 'solid-js';
import { render } from 'solid-js/web';
import type { ApplicationDefinition, ApplicationContext } from '@metamorphosis/chrysalis-i1/desktop';
import { graphClaimWrite, graphRead } from '@metamorphosis/chrysalis-i1/desktop/graph-access';
import { editionPorts } from '@metamorphosis/chrysalis-i1/edition';
import { isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import type { ClaimDraftCommit, ClaimEvidenceEdit, ClaimWriter, KnowledgeReader, KnowledgeTarget } from '@metamorphosis/chrysalis-i1/instruments';
import { ClaimAuthoring } from './ClaimAuthoring.generated';
import type { ClaimAuthoringController, ClaimDraft, CommitState, EvidenceDraft, IncidenceDraft, IncidenceEdit } from './realignment-contracts';

export const experimentalClaimAuthoring = 'experiment/claim-authoring@1';
const kindChoices = ['Trait', 'Event'];
const participantRoles = ['Subject', 'Object', 'AccordingTo', 'From', 'To'];
const qualifierRoles = ['type-of', 'at-time', 'context'];
const blank = (): ClaimDraft => ({
  mode: 'create', kind: '', expression: null, actorLabel: 'Selected local Actor', validation: [], kindChoices,
});

/** Register the separate experimental draft Application. It shares the real
 * Claim ticket, portable payload, canonical commit and receipt protocol. */
export function realignmentClaimAuthoringDefinition(): ApplicationDefinition {
  const uncertain = new Map<string, { change: ClaimDraftCommit; origin: string | undefined }>();
  return {
    key: experimentalClaimAuthoring, icon: 'cardex', title: 'Claim Authoring · Semantex',
    handles: [experimentalClaimAuthoring], persistent: false,
    start(context, input) {
      const writer = context.service(graphClaimWrite) as ClaimWriter | undefined;
      const reader = context.service(graphRead) as KnowledgeReader | undefined;
      if (!writer || !reader?.inspect) throw Error('Claim authoring and inspection grants required.');
      return mountDraft(context, writer, reader, uncertain, input.argument);
    },
  };
}

/** Bind generated command slots to one Cabinet and scoped draft. */
function mountDraft(
  context: ApplicationContext,
  writer: ClaimWriter,
  reader: KnowledgeReader,
  uncertain: Map<string, { change: ClaimDraftCommit; origin: string | undefined }>,
  argument: unknown,
) {
  const scope = context.signal;
  const window = context.window({ x: 830, y: 75, width: 615, height: 740, z: 0 });
  let inspectTarget: (target: unknown) => Promise<void>;
  const app = render(() => {
    const [cabinet, setCabinet] = createSignal<string>();
    const [draft, setDraft] = createSignal<ClaimDraft>(blank());
    const [participants, setParticipants] = createSignal<readonly IncidenceDraft[]>([]);
    const [qualifiers, setQualifiers] = createSignal<readonly IncidenceDraft[]>([]);
    const [state, setState] = createSignal<CommitState>({ kind: 'draft', message: 'Edit a draft or cancel.' });
    const [evidence, setEvidence] = createSignal<readonly Readonly<Record<string, unknown>>[]>([]);
    const [amendments, setAmendments] = createSignal<readonly ClaimEvidenceEdit[]>([]);
    const pendingLookups = new Map<string, AbortController>();
    let loadedRequest = 0;
    let pending: { change: ClaimDraftCommit; origin: string | undefined } | undefined;
    const canEdit = () => !!cabinet() && !scope.aborted && state().kind !== 'pending' && state().kind !== 'uncertain';
    function reset() {
      loadedRequest++;
      for (const lookup of pendingLookups.values()) lookup.abort();
      pendingLookups.clear();
      setDraft(blank()); setParticipants([]); setQualifiers([]); setEvidence([]); setAmendments([]);
      setState({ kind: 'draft', message: 'Draft ready.' });
    }
    inspectTarget = async candidate => {
      const target = candidate as KnowledgeTarget;
      if (!target || !isCabinetKnowledgeTarget(target, 'claims') || target.cabinet !== cabinet()) return;
      const requested = ++loadedRequest;
      try {
        const inspected = await reader.inspect!('claims', target, scope);
        if (scope.aborted || requested !== loadedRequest) return;
        const row = inspected.record;
        if (inspected.status !== 'resolved' || inspected.complete === false || !row || row.id !== target.id ||
            row.target?.cabinet !== target.cabinet) throw Error('Exact editable Claim unavailable.');
        reset();
        setDraft({ ...blank(), mode: 'edit', target, revision: row.revision, kind: row.type ?? '', expression: row.expression ?? null });
        const readRows = (rows: typeof row.participants, roleChoices: readonly string[]): IncidenceDraft[] =>
          (rows ?? []).map(item => ({
            key: String(item.incidence?.guid), existingIdentity: String(item.incidence?.guid),
            role: item.role ?? '', target: item.target, targetLabel: item.name, roleChoices, targetChoices: [],
          }));
        setParticipants(readRows(row.participants, participantRoles));
        setQualifiers(readRows(row.qualifiers, qualifierRoles));
        setEvidence(row.evidence ?? []);
      } catch (error) {
        if (!scope.aborted && requested === loadedRequest) setState({ kind: 'refused', message: String(error) });
      }
    };
    void writer.identify().then(id => {
      if (scope.aborted) return;
      setCabinet(id);
      pending = uncertain.get(id);
      if (pending) setState({ kind: 'uncertain', message: 'Recover the original operation before editing.' });
      else void inspectTarget(argument);
    }).catch((error: Error) => { if (!scope.aborted) setState({ kind: 'refused', message: error.message }); });

    function addRow(family: 'participants' | 'qualifiers') {
      if (!canEdit()) return;
      const update = family === 'participants' ? setParticipants : setQualifiers;
      update(rows => [...rows, { key: crypto.randomUUID(), role: '',
        roleChoices: family === 'participants' ? participantRoles : qualifierRoles, targetChoices: [] }]);
    }
    /** Replace one predicate and revoke its superseded Entity lookup. Rules for
     * canonical roles and admissible references remain in the Graph writer. */
    function editRow(family: 'participants' | 'qualifiers', edit: IncidenceEdit) {
      if (!canEdit()) return;
      const update = family === 'participants' ? setParticipants : setQualifiers;
      const rows = family === 'participants' ? participants : qualifiers;
      const modify = (patch: Partial<IncidenceDraft>) =>
        update(current => current.map(row => row.key === edit.key ? { ...row, ...patch } : row));
      if (edit.kind === 'remove') {
        pendingLookups.get(edit.key)?.abort(); pendingLookups.delete(edit.key);
        update(items => items.filter(row => row.key !== edit.key));
      } else if (edit.kind === 'role') modify({ role: edit.value });
      else if (edit.kind === 'clear-target') modify({ target: undefined, targetLabel: undefined });
      else if (edit.kind === 'target') {
        const choice = rows().find(row => row.key === edit.key)?.targetChoices.find(choice =>
          choice.target.id === edit.value.id && choice.target.cabinet === edit.value.cabinet);
        if (choice) modify({ target: choice.target, targetLabel: choice.label });
      } else if (edit.kind === 'lookup') {
        pendingLookups.get(edit.key)?.abort();
        const request = new AbortController();
        pendingLookups.set(edit.key, request);
        modify({ lookupTerm: edit.value, target: undefined, lookupStatus: 'Reading…' });
        const signal = AbortSignal.any([scope, request.signal]);
        void reader.search('entities', { term: edit.value, limit: 8 }, signal).then(page => {
          if (signal.aborted) return;
          const targetChoices = page.rows.flatMap(row => row.target && !row.deleted &&
            isCabinetKnowledgeTarget(row.target, 'entities') && row.target.cabinet === cabinet()
            ? [{ target: row.target, label: row.name }] : []);
          modify({ targetChoices, lookupStatus: targetChoices.length ? '' : 'No available targets.' });
        }).catch((error: Error) => { if (!signal.aborted) modify({ lookupStatus: error.message }); });
      }
    }

    async function submit() {
      const scopeId = cabinet(), header = draft();
      if (!scopeId || scope.aborted || state().kind === 'pending') return;
      try {
        if (!pending) {
          const format = (rows: readonly IncidenceDraft[]) => rows.map(row => {
            if (!row.target) throw Error('Choose an exact Entity for every incidence.');
            return { id: row.existingIdentity ?? row.key, role: row.role || null, target: row.target };
          });
          pending = { origin: writer.captureOrigin(), change: {
            cabinet: scopeId, id: header.target?.id ?? crypto.randomUUID(),
            operationId: crypto.randomUUID(), expected: header.revision ?? null,
            kind: header.kind || null, expression: header.expression,
            participants: format(participants()), qualifiers: format(qualifiers()),
            ...(amendments().length && { evidenceEdits: amendments() }),
          } };
          uncertain.set(scopeId, pending);
        }
        setState({ kind: 'pending', message: 'Awaiting the native receipt.' });
        const receipt = await writer.commitClaim(pending.change, pending.origin);
        uncertain.delete(scopeId); pending = undefined;
        if (scope.aborted) return;
        await inspectTarget(receipt.target);
        if (!scope.aborted) setState({ kind: 'committed', message: 'Claim committed.', receiptLabel: receipt.id });
      } catch (error) {
        const refusal = error as Error & { code?: string };
        if (refusal.code !== 'uncertain') { uncertain.delete(scopeId); pending = undefined; }
        if (!scope.aborted) setState({
          kind: refusal.code === 'uncertain' ? 'uncertain' : /revision/i.test(refusal.message) ? 'stale' : 'refused',
          message: refusal.message,
        });
      }
    }
    const controller: ClaimAuthoringController = {
      panelStatus: () => '', draft, canEditDraft: canEdit, participants, qualifiers,
      changeHeader(edit) { if (canEdit()) setDraft(current => ({ ...current, [edit.kind]: edit.value })); },
      editParticipant: edit => editRow('participants', edit), editQualifier: edit => editRow('qualifiers', edit),
      addParticipant: () => addRow('participants'), addQualifier: () => addRow('qualifiers'),
      evidence: (): EvidenceDraft => ({
        supported: true, status: amendments().length ? 'Evidence changes drafted.' : 'No evidence change drafted.',
        choices: [{ identity: 'current-saved-passage', label: 'captured saved passage' }],
        links: evidence().map(row => ({ identity: String(row.guid), label: String(row.excerpt ?? row.resourceGuid),
          removable: Number.isSafeInteger(row.revision) && !amendments().some(edit => edit.id === row.guid) })),
      }),
      canEditEvidence: canEdit,
      changeEvidence(edit) {
        if (!canEdit()) return;
        try {
          if (edit.kind === 'remove') {
            const row = evidence().find(row => row.guid === edit.identity);
            if (row && typeof row.revision === 'number')
              setAmendments(items => [...items, { op: 'remove', id: edit.identity, expected: row.revision as number }]);
          } else {
            const selected = editionPorts.passages.read(context)?.capture(scope);
            if (!selected?.savedClaimEvidence) throw Error('Select a passage in a saved native Edition.');
            const passage = selected.savedClaimEvidence();
            setAmendments(items => [...items, { op: 'add', id: crypto.randomUUID(), expected: null, passage }]);
          }
        } catch (error) { setState({ kind: 'refused', message: String(error) }); }
      },
      commitState: state, canCommit: canEdit, canRecover: () => state().kind === 'uncertain' && !!pending,
      commit() { void submit(); }, recover() { void submit(); },
      cancel() { if (canEdit()) reset(); },
    };
    return <ClaimAuthoring controller={controller} />;
  }, window.body);
  context.own(app);
  return { open: (request: { value: unknown }) => inspectTarget(request.value) };
}
