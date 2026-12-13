/** Run the generated citation instrument with the native Graph and Edition ports.
 * Glossary. [Relationship](../../../ontology/glossary.md#concept-relationship) —
 * the exact directional association selected at a graph generation.
 */
import { createSignal, Show } from 'solid-js';
import { render } from 'solid-js/web';
import type { ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';
import { graphRead } from '@metamorphosis/chrysalis-i1/desktop/graph-access';
import { commitCapturedRelationship } from '@metamorphosis/chrysalis-i1/instruments';
import { editionPorts, type PassageCapture } from '@metamorphosis/chrysalis-i1/edition';
import { importedRelationshipNamespace, historicalRelationshipSource } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { RelationshipCitation, bindRelationshipCitationReads } from './RelationshipCitation.generated';
import { associationCitationPort } from './realignment-adapters';
import type {
  AssociationTarget, AssociationQueryIntent, AssociationInspectionIntent, CaptureView,
  CitationCommandState, KnowledgeReader, RelationshipCitationController,
} from './realignment-contracts';

/** The opt-in composition borrows one independently scoped Edition writer
 * and one Graph reader. Generated declarations own search and inspection. */
export function realignmentRelationshipCitationDefinition(): ApplicationDefinition {
  return {
    key: 'experiment/relationship-citation@1', title: 'Relationship Citation · Semantex', icon: 'search',
    persistent: false, requires: [editionPorts.passages.key],
    start(context) {
      const source = editionPorts.passages.read(context);
      const reader = context.service(graphRead, context.sourceSignal) as KnowledgeReader | undefined;
      if (!source || !reader?.referenceCabinet || !reader.inspect) throw Error('Edition and Graph readers required');
      const scope = AbortSignal.any([context.signal, context.sourceSignal]);
      const window = context.window({ x: 890, y: 85, width: 535, height: 680, z: 0 });
      context.own(render(() => {
        const [cabinet, setCabinet] = createSignal<string>();
        const [term, setTerm] = createSignal('');
        const [history, setHistory] = createSignal('');
        const [query, setQuery] = createSignal<AssociationQueryIntent>();
        const [inspection, setInspection] = createSignal<AssociationInspectionIntent>();
        const [diagnostic, setDiagnostic] = createSignal('');
        const [mark, setMark] = createSignal<PassageCapture>();
        const [reassigned, setReassigned] = createSignal<number>();
        const [capture, setCapture] = createSignal<CaptureView>({ status: 'none', message: 'Select a passage in the Edition.' });
        const [command, setCommand] = createSignal<CitationCommandState>({ outcome: 'idle', message: '' });
        const port = associationCitationPort(reader, scope, source);
        void reader.referenceCabinet!(scope).then(id => {
          if (!scope.aborted) setCabinet(id);
        }).catch((error: Error) => { if (!scope.aborted) setDiagnostic(error.message); });
        const controllerReads: RelationshipCitationDeclaration = {
          queryIntent: query, inspectionIntent: inspection, knowledgeChanged() {},
        };
        const local = bindRelationshipCitationReads({ signal: scope,
          ports: { associationReader: port, knowledgeReader: reader }, controller: controllerReads });
        const chosen = () => {
          const result = local.inspection();
          return result.kind === 'resolved' && result.value.status === 'resolved' ? result.value.association.target : undefined;
        };
        function clearCapture() {
          setMark(undefined);
          setReassigned(undefined);
          setCapture({ status: 'none', message: 'Select a passage in the Edition.' });
        }
        function search(offset: number) {
          const id = cabinet();
          if (!id || scope.aborted) return;
          setInspection(undefined);
          setQuery({ cabinet: id, term: term(), offset, limit: 12 });
        }
        function captureSelection() {
          try {
            const current = source!.capture(scope);
            if (!current.citeRelationship || !current.selection) throw Error('Choose a nonempty editable passage');
            setMark(current);
            setReassigned(undefined);
            setCapture({ status: 'captured', passage: current.initial, message: 'Passage captured.' });
          } catch (error) { setCapture({ status: 'stale', message: String(error) }); }
        }
        async function commit(property?: number) {
          const captured = mark(), target = chosen();
          if (!captured || !target || command().outcome === 'pending') return;
          setCommand({ outcome: 'pending', selectedLabel: target.id, message: 'Verifying exact association.' });
          try {
            await commitCapturedRelationship({ reader, mark: captured, target, lifetime: scope, property,
              stillCurrent: () => mark() === captured && chosen() === target });
            clearCapture();
            setCommand({ outcome: 'committed', selectedLabel: target.id, message: 'Native citation changed.' });
          } catch (error) {
            if (!scope.aborted) setCommand({ outcome: 'refused', selectedLabel: target.id, message: String(error) });
          }
        }
        const enabled = () => !!mark() && !!chosen() && !scope.aborted && command().outcome !== 'pending';
        const controller: RelationshipCitationController = {
          ...controllerReads, panelStatus: diagnostic, queryDraft: () => ({ term: term(), validation: [] }),
          changeQuery: edit => { setTerm(edit.term); }, runQuery: () => search(0), canRun: () => !!cabinet() && !scope.aborted,
          selectAssociation(association) { setInspection({ association }); },
          nextPage: () => search((query()?.offset ?? 0) + 12),
          previousPage: () => search(Math.max(0, (query()?.offset ?? 0) - 12)),
          navigateEntity: target => { void context.open({ kind: 'mutable/knowledge-entity@1', value: target }); },
          navigateWitness(target) {
            const selected = chosen();
            if (!selected) return;
            try {
              const rows = source.relationshipWitnesses?.(selected).rows ?? [];
              const row = rows.find(item => item.document === target.document.owner &&
                String(item.property) === target.propertyId && String(item.segment) === target.segmentId);
              if (!row) throw Error('Relationship citation changed');
              source.navigateRelationshipWitness?.(row);
            } catch (error) { setDiagnostic(String(error)); }
          },
          capture, captureSelection, clearCapture, canCapture: () => !scope.aborted,
          commandState: command, canLink: enabled, canReassign: () => enabled() && reassigned() !== undefined,
          link() { void commit(); }, reassign() { const id = reassigned(); if (id !== undefined) void commit(id); },
          cancel: clearCapture,
        };
        function inspectHistoricalAssociation() {
          const scope = cabinet(), id = history().trim();
          if (!scope || !id) return;
          const association: AssociationTarget = {
            representation: 'legacy-relation-assertion',
            target: { cabinet: scope, family: 'relationships', namespace: importedRelationshipNamespace, id },
            convention: historicalRelationshipSource,
          };
          setInspection({ association });
        }
        return <>
          <label>Historical MetaRelation UUID <input value={history()} onInput={event => setHistory(event.currentTarget.value)} /></label>
          <button type="button" onClick={inspectHistoricalAssociation}>Inspect historical association</button>
          <RelationshipCitation controller={controller} local={local} />
          <Show when={mark()?.relationshipMarks?.length}>
            <label>Captured mark <select value={reassigned() ?? ''} onChange={event => setReassigned(event.currentTarget.value ? Number(event.currentTarget.value) : undefined)}>
              <option value="">Choose a mark</option>
              {mark()?.relationshipMarks?.map(item => <option value={item.id}>Mark {item.id}</option>)}
            </select></label>
          </Show>
        </>;
      }, window.body));
      return {};
    },
  };
}
type RelationshipCitationDeclaration = Pick<RelationshipCitationController,
  'queryIntent' | 'inspectionIntent' | 'knowledgeChanged'>;
