/** Let a researcher review one agent-originated proposal in ordinary Ink.
 * Transient preview uses the edition's existing range decoration. The captured
 * edition remains the only participant able to dispatch the authored change.
 * Glossary
 * [Agent proposal](../../../ontology/glossary.md#concept-agent-proposal) — an uncommitted suggestion with its own origin.
 * [Passage](../../../ontology/glossary.md#term-text-gap) — half-open selection in one Block's scalar coordinates.
 */
import type { ApplicationContext, ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';
import { editionPorts, type PassageCapture } from '@metamorphosis/chrysalis-i1/edition';
import { action, el } from '../ui.mjs';
import type { AgentExecution, AgentProposal, AgentProvider } from '../agents-gateway.mts';
import { instrumentPanel } from './instruments.mts';
import type { KnowledgeReader } from '../knowledge-contracts.mts';
import { resolveAuthoringEntity } from '../semantic-authoring.mjs';
import { entityReferenceProposalSchema, italicProposalSchema, scholarlyEmphasisProvider } from './agent-proposal-schemas.mts';

/** Offer an exact canonical label match for an unannotated selected passage.
 * It uses the local reader only and makes no claim of autonomous research. */
export const literalHistoricalProvider: AgentProvider = {
  id: 'mutable/historical-exact-label@1',
  name: 'Historical reference assistant',
  schema: entityReferenceProposalSchema.id,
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

interface ReviewEffect {
  /** Local provider that produces the corresponding result contract. */ provider: AgentProvider;
  /** Registered Gateway result identity. */ schema: string;
  /** Explicit action presented for current human approval. */ button: string;
  /** What an installed result means in the current Document. */ installed: string;
  /** Describe the detached result before any authority is acquired. */ describe(proposal: AgentProposal): string;
  /** Return one synchronous effect after independently checking any domain inputs. */
  prepare(proposal: AgentProposal, capture: PassageCapture, read: () => KnowledgeReader, signal: AbortSignal): Promise<() => void>;
}

const reviewEffects: readonly ReviewEffect[] = [
  {
    provider: literalHistoricalProvider, schema: entityReferenceProposalSchema.id,
    button: 'Accept reference', installed: 'Reference added.',
    describe: proposal => proposal.record?.name ?? '',
    async prepare(proposal, capture, read, signal) {
      if (!proposal.record || !capture.link || !capture.selection) throw Error('Entity reference not available for this capture.');
      const confirmed = await resolveAuthoringEntity(read(), proposal.record, signal);
      const { link, selection } = capture;
      return () => link(confirmed, [selection], signal);
    },
  },
  {
    provider: scholarlyEmphasisProvider, schema: italicProposalSchema.id,
    button: 'Apply italic emphasis', installed: 'Italic emphasis added.',
    describe: () => 'italic emphasis',
    async prepare(proposal, capture, _read, signal) {
      if (proposal.value !== true || !capture.applyItalicEmphasis) throw Error('Italic authoring unavailable for this capture.');
      const apply = capture.applyItalicEmphasis;
      return () => apply(signal);
    },
  },
];

/** Keep one detached proposal in the mounted review. Its task scope can end
 * first. The approving Actor and exact authoring capture are checked anew. */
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
      const execution = executionFrom(context);
      const owner = AbortSignal.any([context.signal, context.sourceSignal]);
      const mount = instrumentPanel(context, 375, 110);
      const picker = el('select');
      picker.setAttribute('aria-label', 'Research provider');
      for (const effect of reviewEffects) picker.add(new Option(effect.provider.name, effect.provider.id));
      const status = el('p');
      status.setAttribute('role', 'status');
      const details = el('div');
      mount.append(picker, status, details);
      let currentReview: AbortController | undefined;

      /** Replace the independent review and its pending task only on an explicit
       * provider choice, or on the initial instrument launch. */
      async function requestReview(effect: ReviewEffect) {
        currentReview?.abort();
        const review = new AbortController();
        currentReview = review;
        const lifetime = AbortSignal.any([owner, review.signal]);
        details.replaceChildren();
        const capture = source!.capture(lifetime);
        const selection = capture.selection;
        const evidence = capture.sourceEvidence;
        const openedUnder = currentReviewer(context);
        if (!selection || !evidence || !capture.link || !capture.entityReferences) {
          status.textContent = 'Select a passage in an editable Ink Document and reopen Research Agent.';
          return;
        }
        const cancel = action('Cancel investigation', () => context.close());
        details.append(cancel);
        status.textContent = 'Investigating the selected passage…';
        try {
          const proposal = await execution.run({
            provider: effect.provider.id, schema: effect.schema, source: evidence,
            passage: { text: evidence.quote, existingEntityReferences: capture.entityReferences() },
            signal: lifetime,
          });
          if (lifetime.aborted) return;
          if (!capture.current?.()) throw Error('The passage changed. Select it and start a new investigation.');
          if (!proposal) { status.textContent = 'No suggestion for this passage.'; return; }
          if (proposal.origin.id !== effect.provider.id || proposal.schema !== effect.schema ||
              JSON.stringify(proposal.source) !== JSON.stringify(evidence)) throw Error('The proposal does not match the captured intent.');
          status.textContent = proposal.origin.name + ' suggests ' + effect.describe(proposal) + '.';
          /* <site id="agents.preview-detached-proposal" represents="concept:AgentProposalAvailable" contributes="assertion:AgentProposalCanonicalIndependence assertion:AgentExecutionAndReviewSeparation"/> */
          const clearPreview = capture.preview([selection]);
          // This review has one effect. Its button is disabled synchronously
          // before approval I/O, so a repeated gesture never enters the writer.
          const reject = action('Reject suggestion', () => context.close());
          const accept = action(effect.button, async () => {
            if (accept.disabled || lifetime.aborted) return;
            accept.disabled = true;
            picker.disabled = true;
            const participant = currentReviewer(context);
            try {
              const approval = AbortSignal.any([lifetime,
                ...(participant ? [participant.signal] : []),
                ...(openedUnder ? [openedUnder.signal] : []),
              ]);
              if (openedUnder?.signal.aborted || participant?.signal.aborted)
                throw Error('Participation changed. Start a new review.');
              approval.throwIfAborted();
              if (!capture.current?.()) throw Error('The passage changed. Select it and start a new investigation.');
              const install = await effect.prepare(proposal, capture, () => knowledgeFrom(context), approval);
              if (openedUnder?.signal.aborted || participant?.signal.aborted)
                throw Error('Participation changed. Start a new review.');
              approval.throwIfAborted();
              if (!capture.current?.()) throw Error('The passage changed. Select it and start a new investigation.');
              /* <site id="agents.accept-captured-entity-proposal" contributes="assertion:AgentProposalFaithfulAdmission assertion:FaithfulReferenceAuthorship assertion:AgentExecutionAndReviewSeparation"/> */
              install();
              if (!lifetime.aborted)
                status.textContent = effect.installed + ' Approved by ' + (participant?.name ?? 'the local reviewer') + '. Save the Document to persist it.';
            } catch (error) {
              if (!lifetime.aborted) status.textContent = error instanceof Error ? error.message : String(error);
            } finally {
              clearPreview();
              accept.remove();
              reject.remove();
              picker.disabled = false;
            }
          });
          details.replaceChildren(el('p', '', proposal.explanation), accept, reject);
        } catch (error) {
          if (!lifetime.aborted) status.textContent = error instanceof Error ? error.message : String(error);
        } finally { cancel.remove(); }
      }
      picker.onchange = () => {
        const effect = reviewEffects.find(entry => entry.provider.id === picker.value);
        if (effect) void requestReview(effect).catch(error => {
          if (!owner.aborted) status.textContent = error.message;
        });
      };
      void requestReview(reviewEffects[0]).catch(error => { if (!owner.aborted) status.textContent = error.message; });
      return { dispose: () => currentReview?.abort() };
    },
  };
}
