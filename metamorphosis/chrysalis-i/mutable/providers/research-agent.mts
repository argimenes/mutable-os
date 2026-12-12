/** Let a researcher review one agent-originated proposal in ordinary Ink.
 * Transient preview uses the edition's existing range decoration. The captured
 * edition remains the only participant able to dispatch the authored change.
 * Glossary
 * [Agent proposal](../../../ontology/glossary.md#concept-agent-proposal) — an uncommitted suggestion with its own origin.
 * [Passage](../../../ontology/glossary.md#term-text-gap) — half-open selection in one Block's scalar coordinates.
 */
import type { ApplicationContext, ApplicationDefinition } from '@metamorphosis/chrysalis-i1/desktop';
import { approveCapturedProperty, editionPorts } from '@metamorphosis/chrysalis-i1/edition';
import { action, el } from '../ui.mjs';
import type { AgentExecution } from '../agents-gateway.mts';
import { instrumentPanel } from './instruments.mts';
import type { AgentProposalExtension } from './agent-proposal-schemas.mts';

interface ReviewerParticipation {
  /** Declared Actor label at the approval gesture. Omitted for an admitted local reviewer. */
  name?: string;
  /** Exact current participation interval, including the host's explicit guest policy. */
  signal: AbortSignal;
}

/** Keep one detached proposal in the mounted review. Its task scope can end
 * first. The approving Actor and exact authoring capture are checked anew. */
export function researchAgentDefinition(
  executionFrom: (context: ApplicationContext) => AgentExecution,
  extensions: readonly AgentProposalExtension[],
  currentReviewer: (context: ApplicationContext) => ReviewerParticipation | undefined,
): ApplicationDefinition {
  const registrations = new Map(extensions.map(extension => [extension.provider.id, extension]));
  if (registrations.size !== extensions.length) throw Error('Duplicate review registration');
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
      for (const { provider } of registrations.values()) picker.add(new Option(provider.name, provider.id));
      const status = el('p');
      status.setAttribute('role', 'status');
      const details = el('div');
      mount.append(picker, status, details);
      let currentReview: AbortController | undefined;

      /** Replace the independent review and its pending task only on an explicit
       * provider choice, or on the initial instrument launch. */
      async function requestReview({ provider, effect, review: descriptor }: AgentProposalExtension) {
        currentReview?.abort();
        const review = new AbortController();
        currentReview = review;
        const lifetime = AbortSignal.any([owner, review.signal]);
        details.replaceChildren();
        if (!descriptor) { status.textContent = 'Review is unavailable for this provider.'; return; }
        const capture = source!.capture(lifetime);
        const selection = capture.selection;
        const evidence = capture.sourceEvidence;
        const openedUnder = currentReviewer(context);
        if (!selection || !evidence) {
          status.textContent = 'Select a passage in an editable Ink Document and reopen Research Agent.';
          return;
        }
        const cancel = action('Cancel investigation', () => context.close());
        details.append(cancel);
        status.textContent = 'Investigating the selected passage…';
        try {
          const proposal = await execution.run({
            provider: provider.id, schema: provider.schema.id, source: evidence,
            passage: { text: evidence.quote, facts: descriptor.passageFacts?.(capture) },
            signal: lifetime,
          });
          if (lifetime.aborted) return;
          if (!capture.current?.()) throw Error('The passage changed. Select it and start a new investigation.');
          if (!proposal) { status.textContent = 'No suggestion for this passage.'; return; }
          if (!execution.matches(proposal, provider.identity, evidence)) throw Error('The proposal does not match the captured intent.');
          status.textContent = proposal.origin.name + ' suggests ' + descriptor.describe(proposal) + '.';
          const install = capture.installApprovedProperty;
          if (!effect || !descriptor.reviewedValue || !install) {
            details.replaceChildren(el('p', '', proposal.explanation), el('p', '', 'Approval is unavailable.'));
            return;
          }
          const value = descriptor.reviewedValue(proposal);
          if (!effect.accepts(value)) throw Error('The proposed value is outside this native operation.');
          // Keep the exact value across asynchronous review checks. Read-side
          // adapters can narrow eligibility, without replacing the intent.
          const reviewedValue = structuredClone(value);
          /* <site id="agents.preview-detached-proposal" represents="concept:AgentProposalAvailable" contributes="assertion:AgentProposalCanonicalIndependence assertion:AgentExecutionAndReviewSeparation"/> */
          const clearPreview = capture.preview([selection]);
          // This review has one effect. Its button is disabled synchronously
          // before approval I/O, so a repeated gesture never enters the writer.
          const reject = action('Reject suggestion', () => context.close());
          const accept = action(descriptor.button, async () => {
            if (accept.disabled || lifetime.aborted) return;
            accept.disabled = true;
            picker.disabled = true;
            const participant = currentReviewer(context);
            try {
              if (!openedUnder || !participant || openedUnder.signal.aborted)
                throw Error('Participation changed. Start a new review.');
              const approval = AbortSignal.any([lifetime, openedUnder.signal, participant.signal, execution.lifetime]);
              approval.throwIfAborted();
              if (!capture.current?.()) throw Error('The passage changed. Select it and start a new investigation.');
              const readLifetime = await descriptor.revalidate?.(proposal, context, approval);
              if (participant.signal.aborted || openedUnder.signal.aborted)
                throw Error('Participation changed. Start a new review.');
              approval.throwIfAborted();
              if (!execution.matches(proposal, provider.identity, evidence) || !capture.current?.())
                throw Error('The passage changed. Select it and start a new investigation.');
              /* <site id="agents.accept-captured-entity-proposal" contributes="assertion:AgentProposalFaithfulAdmission assertion:FaithfulReferenceAuthorship assertion:AgentExecutionAndReviewSeparation assertion:AgentExtensionRegistrationContinuity"/> */
              const eligible = readLifetime ? AbortSignal.any([approval, readLifetime]) : approval;
              install(approveCapturedProperty(effect, evidence, reviewedValue, eligible));
              if (!lifetime.aborted)
                status.textContent = descriptor.installed + ' Approved by ' + (participant?.name ?? 'the local reviewer') + '. Save the Document to persist it.';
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
        const effect = registrations.get(picker.value);
        if (effect) void requestReview(effect).catch(error => {
          if (!owner.aborted) status.textContent = error.message;
        });
      };
      const initial = registrations.values().next().value;
      if (initial) void requestReview(initial).catch(error => { if (!owner.aborted) status.textContent = error.message; });
      return { dispose: () => currentReview?.abort() };
    },
  };
}
