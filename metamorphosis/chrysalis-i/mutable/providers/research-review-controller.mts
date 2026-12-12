/** Own Research task handoff, detached review and native approval for one
 * Application. Presentation receives text and explicit commands only.
 *
 * Glossary. [Agent proposal](../../../ontology/glossary.md#concept-agent-proposal)
 * is a detached suggestion. [Passage](../../../ontology/glossary.md#term-text-gap)
 * uses the captured Block's half-open scalar extent.
 */
import type { ApplicationContext } from '@metamorphosis/chrysalis-i1/desktop';
import { approveCapturedProperty, type PassageSource } from '@metamorphosis/chrysalis-i1/edition';
import type { AgentExecution } from '../agents-gateway.mts';
import type { AgentProposalExtension } from './agent-proposal-schemas.mts';

export interface ReviewerParticipation {
  /** Declared Actor label at the approval gesture, when present. */ name?: string;
  /** Exact current participation interval, including the explicit guest policy. */ signal: AbortSignal;
}
export interface ReviewAction {
  /** Tells the reviewer which native effect the approved operation will install. */ label: string;
  /** Explicit gesture, eligible only while the owner and captured revision survive. */ run(): void;
}
export interface ResearchViewState {
  /** Current execution/review phase of this Application. Authored means the edition installed the native change. */
  phase: 'idle' | 'running' | 'review' | 'approving' | 'authored' | 'finished';
  /** Current plain-text result or refusal for this review. */ status: string;
  /** Detached text at the captured Block extent, when a capture was made. */ quote?: string;
  /** Result explanation supplied by the registered proposal. */ explanation?: string;
  /** Registered execution origin, kept independent of the approving participant. */ origin?: string;
  /** Name of the admitted approving participant for a successful native operation. */ reviewer?: string;
  /** Checked approval command for this one eligible proposal. */ accept?: ReviewAction;
}
export interface ResearchView {
  /** Choices from the actual application registration, in installed order. */
  readonly providers: readonly { id: string; name: string }[];
  /** A mounted renderer may observe this occurrence's current detached result. */
  observe(publish: (state: ResearchViewState) => void): () => void;
  /** Start the explicitly selected provider under a new captured review. */ investigate(provider: string): void;
  /** Close this occurrence and withdraw its governed review and tasks. */ close(): void;
}

/** Bind the installed registration to one borrowed edition and execution
 * port. Stale async paths cannot publish or approve after replacement. */
export function createResearchReviewController(config: {
  /** Current host Application and admission boundary. */ context: ApplicationContext;
  /** Read and narrowly scoped authoring operations of its captured edition. */ source: PassageSource;
  /** Actual registered Agents Gateway borrowed by this Application. */ execution: AgentExecution;
  /** Existing provider, review and native effect catalogue. */ registrations: ReadonlyMap<string, AgentProposalExtension>;
  /** Obtain a fresh reviewer at each admission boundary. */ currentReviewer(context: ApplicationContext): ReviewerParticipation | undefined;
}): ResearchView {
  const { context, source, execution, registrations, currentReviewer } = config;
  const owner = AbortSignal.any([context.signal, context.sourceSignal]);
  const providers = [...registrations.values()].map(({ provider }) => ({ id: provider.id, name: provider.name }));
  let activeReview: AbortController | undefined;
  let state: ResearchViewState = { phase: 'idle', status: '' };
  // Both surfaces consume the same publication. The returned release is
  // also safe after the host has retired the active review.
  const listeners = new Set<(view: ResearchViewState) => void>();
  function publish(next: ResearchViewState) {
    if (owner.aborted) return;
    state = next;
    for (const receive of listeners) receive(next);
  }
  owner.addEventListener('abort', () => {
    activeReview?.abort();
    listeners.clear();
  }, { once: true });

  async function investigateProvider({ provider, effect, review: descriptor }: AgentProposalExtension) {
    activeReview?.abort();
    const review = new AbortController();
    activeReview = review;
    const lifetime = AbortSignal.any([owner, review.signal]);
    const publishReview = (next: ResearchViewState) => { if (!lifetime.aborted) publish(next); };
    if (!descriptor) {
      publishReview({ phase: 'finished', status: 'Review is unavailable for this provider.' });
      return;
    }
    let capturedQuote: string | undefined;
    try {
      const capture = source.capture(lifetime);
      const selection = capture.selection;
      const evidence = capture.sourceEvidence;
      if (!selection || !evidence) {
        publishReview({ phase: 'finished', status: 'Select a passage in an editable Ink Document and reopen Research Agent.' });
        return;
      }
      const openedUnder = currentReviewer(context);
      const quote = capturedQuote = evidence.quote;
      publishReview({ phase: 'running', quote, status: 'Investigating the selected passage…' });
      const proposal = await execution.run({
        provider: provider.id, schema: provider.schema.id, source: evidence,
        passage: { text: quote, facts: descriptor.passageFacts?.(capture) }, signal: lifetime,
      });
      if (lifetime.aborted) return;
      if (!capture.current?.()) throw Error('The passage changed. Select it and start a new investigation.');
      if (!proposal) { publishReview({ phase: 'finished', quote, status: 'No suggestion for this passage.' }); return; }
      if (!execution.matches(proposal, provider.identity, evidence))
        throw Error('The proposal does not match the captured intent.');
      const origin = proposal.origin.name;
      const explanation = proposal.explanation;
      const status = origin + ' suggests ' + descriptor.describe(proposal) + '.';
      const installation = capture.installApprovedProperty;
      if (!effect || !descriptor.reviewedValue || !installation) {
        publishReview({ phase: 'finished', quote, origin, explanation, status: status + ' Approval is unavailable.' });
        return;
      }
      const value = descriptor.reviewedValue(proposal);
      if (!effect.accepts(value)) throw Error('The proposed value is outside this native operation.');
      // The detached value stays exact while independent read-side validation runs.
      const reviewedValue = structuredClone(value);
      /* <site id="agents.preview-detached-proposal" represents="concept:AgentProposalAvailable" contributes="assertion:AgentProposalCanonicalIndependence assertion:AgentExecutionAndReviewSeparation"/> */
      const clearPreview = capture.preview([selection]);
      let acted = false;
      /** Claim this exact review before yielding to the optional Graph check. */
      const approveReview = async () => {
        if (acted || lifetime.aborted) return;
        acted = true;
        publishReview({ phase: 'approving', quote, origin, explanation, status });
        let participant: ReviewerParticipation | undefined;
        try {
          participant = currentReviewer(context);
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
          installation(approveCapturedProperty(effect, evidence, reviewedValue, eligible));
          const reviewer = participant.name ?? 'the local reviewer';
          publishReview({ phase: 'authored', quote, origin, reviewer,
            status: descriptor.installed + ' Approved by ' + reviewer + '.' });
        } catch (error) {
          const participationRetired = openedUnder?.signal.aborted || participant?.signal.aborted;
          publishReview({ phase: 'finished', quote, origin,
            status: participationRetired ? 'Participation changed. Start a new review.' : message(error) });
        } finally { clearPreview(); }
      };
      publishReview({ phase: 'review', quote, origin, explanation, status,
        accept: { label: descriptor.button, run() { void approveReview(); } } });
    } catch (error) {
      publishReview({ phase: 'finished', quote: capturedQuote, status: message(error) });
    }
  }
  return {
    providers,
    observe(receive) {
      if (owner.aborted) return () => {};
      listeners.add(receive);
      receive(state);
      return () => { listeners.delete(receive); };
    },
    investigate(id) {
      if (owner.aborted || state.phase === 'approving') return;
      const entry = registrations.get(id);
      if (entry) void investigateProvider(entry);
    },
    close() { void context.close(); },
  };
}

function message(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
