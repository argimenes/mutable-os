/** Let a researcher review one agent-originated Entity suggestion in ordinary Ink.
 * Transient preview uses the edition's existing range decoration. The captured
 * edition remains the only participant able to dispatch the authored change.
 * Glossary
 * [Agent proposal](../../../ontology/glossary.md#concept-agent-proposal) — an uncommitted suggestion with its own origin.
 * [Passage](../../../ontology/glossary.md#term-text-gap) — half-open selection in one Block's scalar coordinates.
 */
import type { ApplicationContext, ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';
import { editionPorts } from '@metamorphosis/chrysalis-i1/edition';
import { action, el } from '../ui.mjs';
import type { AgentExecution, AgentProvider } from '../agents-gateway.mts';
import { instrumentPanel } from './instruments.mts';
import type { KnowledgeReader } from '../knowledge-contracts.mts';
import { resolveAuthoringEntity } from '../semantic-authoring.mjs';

/** Offer an exact canonical label match for an unannotated selected passage.
 * It uses the local reader only and makes no claim of autonomous research. */
export const literalHistoricalProvider: AgentProvider = {
  id: 'mutable/historical-exact-label@1',
  name: 'Historical reference assistant',
  async execute({ text, existingEntityReferences, searchEntities }) {
    if (existingEntityReferences || text.length > 120) return;
    const matches = (await searchEntities(text)).filter(row => row.name.toLowerCase() === text.toLowerCase());
    if (matches.length !== 1) return;
    return {
      choice: matches[0].choice,
      explanation: 'The selected passage exactly matches this Entity label in the returned search results.',
    };
  },
};

interface ReviewerParticipation {
  /** Declared Actor label at the approval gesture. Omitted for a guest. */
  name?: string;
  /** Capture the current participation interval through the canonical check. */
  signal: AbortSignal;
}

/** Review one currently selected passage. Launching and closing this ordinary
 * Application establish and withdraw the user's research interaction. */
export function researchAgentDefinition(
  executionFrom: (context: ApplicationContext) => AgentExecution,
  knowledgeFrom: (context: ApplicationContext) => KnowledgeReader,
  currentReviewer: (context: ApplicationContext) => ReviewerParticipation | undefined,
): ApplicationDefinition {
  return {
    key: 'mutable/research-agent@1',
    title: 'Research Agent',
    icon: 'search',
    persistent: false,
    singleton: true,
    requires: [editionPorts.passages.key],
    start(context) {
      const source = editionPorts.passages.read(context);
      if (!source) throw Error('Select text in an Ink Document first');
      const review = new AbortController();
      const run = executionFrom(context);
      const knowledge = knowledgeFrom(context);
      const lifetime = AbortSignal.any([context.sourceSignal, review.signal, run.lifetime,
        ...(knowledge.lifetime ? [knowledge.lifetime] : [])]);
      const capture = source.capture(lifetime);
      const selection = capture.selection;
      const body = instrumentPanel(context, 375, 110);
      const status = el('p', '', 'Investigating the selected passage…');
      status.setAttribute('role', 'status');
      body.append(status);
      const closeReview = () => { review.abort(); return context.close(); };
      const reject = action('Reject suggestion', closeReview);
      const cancel = action('Cancel investigation', closeReview);
      body.append(cancel);
      if (!selection || !capture.link || !capture.entityReferences) {
        status.textContent = 'Select a passage in an editable Ink Document and reopen Research Agent.';
        return {};
      }
      const existingEntityReferences = capture.entityReferences();
      void run.run({
        provider: literalHistoricalProvider.id,
        passage: { text: capture.initial, existingEntityReferences },
        signal: lifetime,
      }).then(proposal => {
        if (lifetime.aborted) return;
        if (!capture.current?.()) {
          status.textContent = 'The passage changed. Select it and start a new investigation.';
          return;
        }
        if (!proposal) {
          status.textContent = 'No suggestion for this passage.';
          return;
        }

        status.textContent = proposal.origin.name + ' suggests ' + proposal.record.name + '.';
        /* <site id="agents.preview-detached-proposal" represents="concept:AgentProposalAvailable" contributes="assertion:AgentProposalCanonicalIndependence"/> */
        const clearPreview = capture.preview([selection]);
        const accept = action('Accept reference', async () => {
          // The click helper queues operations. A second queued click may have
          // entered before the first disabled the control.
          if (accept.disabled) return;
          accept.disabled = true;
          let participant: ReviewerParticipation | undefined;
          try {
            if (!capture.current?.()) throw Error('The passage changed. Select it and start a new investigation.');
            participant = currentReviewer(context);
            const approval = participant ? AbortSignal.any([lifetime, participant.signal]) : lifetime;
            const confirmed = await resolveAuthoringEntity(knowledge, proposal.record, approval);
            approval.throwIfAborted();
            if (!capture.current?.()) throw Error('The passage changed. Select it and start a new investigation.');
            /* <site id="agents.accept-captured-entity-proposal" contributes="assertion:AgentProposalFaithfulAdmission assertion:FaithfulReferenceAuthorship"/> */
            capture.link!(confirmed, [selection]);
            clearPreview();
            accept.remove();
            reject.remove();
            status.textContent = 'Reference added. Approved by ' + (participant?.name ?? 'the local reviewer') + '. Save the Document to persist it.';
          } catch (error) {
            if (!lifetime.aborted) {
              status.textContent = participant?.signal.aborted
                ? 'Participation changed. Start a new review.'
                : error instanceof Error ? error.message : String(error);
              clearPreview();
              accept.remove();
            }
          }
        });
        body.append(el('p', '', proposal.explanation), accept, reject);
      }).catch(error => {
        if (!lifetime.aborted) status.textContent = error instanceof Error ? error.message : String(error);
      }).finally(() => {
        if (!lifetime.aborted) cancel.remove();
      });
      return { dispose: () => review.abort() };
    },
  };
}
