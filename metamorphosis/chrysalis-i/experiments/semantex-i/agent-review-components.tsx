/** Render detached review details and forward explicit gestures. No component
 * borrows a service, captures a source or owns an approval lifetime.
 * Glossary. [Agent proposal](../../../ontology/glossary.md#concept-agent-proposal)
 * is the detached result described by the currently registered review.
 */
import { Show, type Accessor } from 'solid-js';
import type { ReviewAction } from '../../mutable/providers/research-review-controller.mts';

/** Offer explicit initiation and cancellation for the currently selected provider. */
export function InvestigationControls(props: {
  /** Selected registration ID. */ selected: Accessor<string>;
  /** Approval locks task replacement until native completion. */ canInvestigate: Accessor<boolean>;
  /** Current investigation has admitted a task. */ running: Accessor<boolean>;
  /** Capture and start on this explicit gesture. */ investigate(id: string): void;
  /** Retire the review Application. */ cancel(): void;
}) {
  return <>
    <button type="button" disabled={!props.selected() || !props.canInvestigate()}
      onClick={() => props.investigate(props.selected())}>Investigate passage</button>
    <Show when={props.running()}><button type="button" onClick={props.cancel}>Cancel investigation</button></Show>
  </>;
}

export function SourcePassage(props: { /** Text at the captured native selection. */ quote: Accessor<string> }) {
  return <Show when={props.quote()}><blockquote aria-label="Captured source passage">{props.quote()}</blockquote></Show>;
}

export function ProposalReview(props: { /** Registered human-readable explanation. */ explanation: Accessor<string> }) {
  return <p>{props.explanation()}</p>;
}

export function ApprovalControls(props: {
  /** Current eligible checked command, independent of this button's lifetime. */ command: Accessor<ReviewAction | undefined>;
  /** Retire the current Application with no authored outcome. */ reject(): void;
}) {
  return <Show when={props.command()} keyed>{command => <>
    <button type="button" onClick={command.run}>{command.label}</button>
    <button type="button" onClick={props.reject}>Reject suggestion</button>
  </>}</Show>;
}

export function ContributionOrigin(props: {
  /** Name of the registered proposal origin. */ origin: Accessor<string>;
  /** Acknowledged approving human or local guest, when authored. */ reviewer: Accessor<string>;
}) {
  return <Show when={props.origin()}>
    <dl>
      <dt>Proposal origin</dt><dd>{props.origin()}</dd>
      <Show when={props.reviewer()}><dt>Approving participant</dt><dd>{props.reviewer()}</dd></Show>
    </dl>
  </Show>;
}

export function AuthorshipOutcome(props: { /** The native edition reported successful authorship. */ authored: Accessor<boolean> }) {
  return <Show when={props.authored()}><p>Authored in Ink. Use Save to persist your edits.</p></Show>;
}
