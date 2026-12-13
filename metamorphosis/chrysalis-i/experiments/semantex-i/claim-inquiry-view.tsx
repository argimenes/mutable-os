/** Mount the compiled Claim inquiry against a real Graph Gateway reader in the
 * isolated Desktop. Explicit controls change immutable intents. The generated
 * declarations own page/record fetches and release them with the instrument.
 *
 * Glossary
 * [Claim](../../../ontology/glossary.md#concept-claim) — a statement with independently identifiable role incidences.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — the lifetime of the mounted instrument.
 */
import { createSignal } from 'solid-js';
import { render } from 'solid-js/web';
import type { ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';
import { graphRead } from '@metamorphosis/chrysalis-i1/desktop/graph-access';
import { isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { experimentalClaimAuthoring } from './claim-authoring-view';
import { ClaimInquiry, bindClaimInquiryReads, createClaimInquiryState } from './ClaimInquiry.generated';
import { claimInquiryPort } from './realignment-adapters';
import type {
  ClaimInquiryController, ClaimInspectionIntent, ClaimQueryDraft, ClaimQueryIntent,
  ExactPredicate, KnowledgeReader, PredicateDraft,
} from './realignment-contracts';

const emptyDraft = (): ClaimQueryDraft => ({
  mode: 'lexical', kind: '', term: '', participants: [], qualifiers: [], validation: [],
});
const roles = {
  participants: ['Subject', 'Object', 'From', 'To', 'AccordingTo'],
  qualifiers: ['type-of', 'at-time', 'context'],
};

/** Register the isolated read companion. CARDex retains ownership of all writes.
 * The experiment can navigate to the installed Entity inspection handler. */
export function realignmentClaimInquiryDefinition(): ApplicationDefinition {
  return {
    key: 'experiment/claim-inquiry@1', title: 'Claim Inquiry · Semantex', icon: 'search', persistent: false,
    start(context) {
      const reader = context.service(graphRead, context.signal) as KnowledgeReader | undefined;
      if (!reader?.referenceCabinet || !reader.inquireClaims) throw Error('Qualified Graph inquiry unavailable.');
      const host = context.window({ x: 900, y: 95, width: 520, height: 650, z: 0 });
      context.own(render(() => {
        const [draft, setDraft] = createSignal(emptyDraft());
        const [query, setQuery] = createSignal<ClaimQueryIntent>();
        const [inspection, setInspection] = createSignal<ClaimInspectionIntent>();
        const [status, setStatus] = createSignal('');
        const [cabinet, setCabinet] = createSignal<string>();
        const port = claimInquiryPort(reader, context.signal);
        const lookup = new Map<string, AbortController>();
        const pages: (string | undefined)[] = [undefined];
        const limit = 12;
        reader.referenceCabinet?.(port.lifetime).then(value => {
          if (!port.lifetime.aborted) setCabinet(value);
        }).catch((error: Error) => { if (!port.lifetime.aborted) setStatus(error.message); });
        port.lifetime.addEventListener('abort', () => setStatus('Graph reader retired.'), { once: true });

        const reads = bindClaimInquiryReads({
          signal: context.signal, ports: { claimReader: port, knowledgeReader: reader },
          controller: {
            queryIntent: query, inspectionIntent: inspection,
            knowledgeChanged(event) {
              if (event.kind === 'claims') {
                setStatus('Knowledge changed. Refresh to start a current result sequence.');
                const selected = inspection();
                if (selected?.target.id === event.id) setInspection({ ...selected });
              }
            },
          },
        });
        const replaceRow = (family: 'participants' | 'qualifiers', key: string, edit: Partial<PredicateDraft>) =>
          setDraft(current => ({ ...current, [family]: current[family].map(row => row.key === key ? { ...row, ...edit } : row) }));

        /** Change only the selected predicate. Superseded lookup responses cannot
         * populate a different row or create a selectable target from plain text. */
        const changeQuery: ClaimInquiryController['changeQuery'] = edit => {
          if (!('family' in edit)) {
            setDraft(current => ({ ...current, [edit.kind]: edit.value, validation: [] }));
            return;
          }
          const { family } = edit;
          if (edit.kind === 'add') {
            const row = { key: crypto.randomUUID(), role: '', roleChoices: roles[family], targetChoices: [] };
            setDraft(current => ({ ...current, [family]: [...current[family], row], validation: [] }));
            return;
          }
          const { key } = edit;
          if (edit.kind === 'remove') {
            lookup.get(key)?.abort();
            lookup.delete(key);
            setDraft(current => ({ ...current, [family]: current[family].filter(row => row.key !== key), validation: [] }));
          } else if (edit.kind === 'role') {
            replaceRow(family, key, { role: edit.value });
          } else if (edit.kind === 'target') {
            const choice = draft()[family].find(row => row.key === key)?.targetChoices.find(
              item => item.target.id === edit.value.id && item.target.cabinet === edit.value.cabinet);
            if (choice) replaceRow(family, key, { target: choice.target, targetLabel: choice.label });
          } else if (edit.kind === 'lookup') {
            lookup.get(key)?.abort();
            const request = new AbortController();
            lookup.set(key, request);
            replaceRow(family, key, { lookupTerm: edit.value, target: undefined, targetChoices: [], lookupStatus: 'Reading…' });
            const signal = AbortSignal.any([port.lifetime, request.signal]);
            void reader.search('entities', { term: edit.value, limit: 8 }, signal).then(page => {
              if (signal.aborted) return;
              const choices = page.rows.flatMap(row =>
                row.target && !row.deleted && isCabinetKnowledgeTarget(row.target, 'entities') &&
                  row.target.cabinet === cabinet() ? [{ target: row.target, label: row.name }] : []);
              replaceRow(family, key, { targetChoices: choices, lookupStatus: choices.length ? '' : 'No available targets.' });
            }).catch((error: Error) => {
              if (!signal.aborted) replaceRow(family, key, { lookupStatus: error.message });
            }).finally(() => { if (lookup.get(key) === request) lookup.delete(key); });
          }
        };
        function runQuery() {
          const scope = cabinet();
          if (!scope || port.lifetime.aborted) return;
          const current = draft();
          const qualified = (rows: readonly PredicateDraft[]): ExactPredicate[] =>
            rows.flatMap(row => row.role && row.target ? [{ role: row.role, entity: row.target }] : []);
          const participants = qualified(current.participants), qualifiers = qualified(current.qualifiers);
          if (current.mode === 'semantic' && participants.length + qualifiers.length !==
            current.participants.length + current.qualifiers.length) {
            setDraft({ ...current, validation: ['Choose a role and exact target for every predicate.'] });
            return;
          }
          setStatus('');
          setDraft({ ...current, validation: [] });
          setInspection(undefined);
          pages.splice(1);
          const base = { cabinet: scope, offset: 0, limit, kind: current.kind || undefined };
          setQuery(current.mode === 'lexical' ? { ...base, mode: current.mode, term: current.term } :
            { ...base, mode: current.mode, participants, qualifiers });
        }
        const controller: ClaimInquiryController = {
          panelStatus: status, queryDraft: draft, canRun: () => Boolean(cabinet()) && !port.lifetime.aborted,
          changeQuery, runQuery, refreshQuery: runQuery,
          clearQuery() {
            for (const request of lookup.values()) request.abort();
            lookup.clear();
            setDraft(emptyDraft()); setQuery(undefined); setInspection(undefined);
          },
          selectClaim(target) { setInspection({ target }); },
          nextPage() {
            const previous = query(), latest = reads.page();
            if (!previous || latest.kind !== 'resolved' || !latest.value.hasMore) return;
            if (previous.mode === 'semantic' && !latest.value.nextAfter) return;
            pages.push(latest.value.nextAfter);
            setQuery({ ...previous, offset: previous.offset + limit, after: latest.value.nextAfter,
              consistency: latest.value.consistency });
          },
          previousPage() {
            const previous = query();
            if (!previous || previous.offset === 0) return;
            pages.pop();
            setQuery({ ...previous, offset: previous.offset - limit, after: pages.at(-1) });
          },
          navigateEntity(target) { void context.open({ kind: 'mutable/knowledge-entity@1', value: target }); },
          canEdit: () => context.discover().some(definition => definition.key === experimentalClaimAuthoring),
          editClaim(target) { void context.open({ kind: experimentalClaimAuthoring, value: target }); },
          canCreate: () => context.discover().some(definition => definition.key === experimentalClaimAuthoring),
          newClaim() { void context.launch(experimentalClaimAuthoring); },
          queryIntent: query, inspectionIntent: inspection, knowledgeChanged() {},
        };
        return <ClaimInquiry controller={controller} local={{ ...createClaimInquiryState(), ...reads }} />;
      }, host.body));
      return {};
    },
  };
}
