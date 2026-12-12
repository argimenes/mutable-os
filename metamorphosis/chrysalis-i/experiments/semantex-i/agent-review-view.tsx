/** Adapt the real Research controller to Semantex presentation bindings.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence)
 * is the instrument which supplies the detached review publication.
 */
import { createSignal, onCleanup, type Accessor } from 'solid-js';
import { render } from 'solid-js/web';
import type { ReviewAction, ResearchView, ResearchViewState } from '../../mutable/providers/research-review-controller.mts';
import type { ResearchPresenter } from '../../mutable/providers/research-agent.mts';
import { AgentReview, createAgentReviewState } from './AgentReview.generated';

export interface AgentReviewController {
  /** Current human-readable review or operation status. */ panelStatus: Accessor<string>;
  /** Detached choices for the admitted provider registration. */ providers: readonly { value: string; label: string }[];
  /** False while current approval may publish its native result. */ canInvestigate: Accessor<boolean>;
  /** True while waiting for a currently eligible task. */ running: Accessor<boolean>;
  /** Forward one explicit captured investigation gesture. */ investigate(id: string): void;
  /** Withdraw the Application with its current owner. */ close(): void;
  /** Exact detached text of the captured passage. */ quote: Accessor<string>;
  /** A detached review is currently available. */ hasReview: Accessor<boolean>;
  /** Explanation supplied by the registered exact result. */ explanation: Accessor<string>;
  /** Eligible approval command signed by the native controller. */ approval: Accessor<ReviewAction | undefined>;
  /** Task origin as reported by the admitted result. */ origin: Accessor<string>;
  /** Approving participant as witnessed by successful authoring. */ reviewer: Accessor<string>;
  /** Successful native installation under the reviewed capture. */ authored: Accessor<boolean>;
}

/** The speculative view owns selection UI and subscriptions only. */
export interface AgentReviewDeclarations {
  /** Existing occurrence controls for this view composition. */ controller: AgentReviewController;
}

/** Mount the generated Research surface while the shared owner remains
 * responsible for task eligibility, preview and exact approval. */
export const presentSemantexAgentReview: ResearchPresenter = (mount, view) =>
  render(() => assembleAgentReview(view), mount);

function assembleAgentReview(view: ResearchView) {
  const [result, setResult] = createSignal<ResearchViewState>({ phase: 'idle', status: '' });
  onCleanup(view.observe(setResult));
  const providers = view.providers.map(provider => ({ value: provider.id, label: provider.name }));
  const local = createAgentReviewState();
  local.setSelectedProvider(providers[0]?.value ?? '');
  const controller: AgentReviewController = {
    providers,
    panelStatus: () => result().status,
    canInvestigate: () => result().phase !== 'approving',
    running: () => result().phase === 'running',
    investigate: view.investigate,
    close: view.close,
    quote: () => result().quote ?? '',
    hasReview: () => !!result().explanation,
    explanation: () => result().explanation ?? '',
    approval: () => result().accept,
    origin: () => result().origin ?? '',
    reviewer: () => result().reviewer ?? '',
    authored: () => result().phase === 'authored',
  };
  return <AgentReview controller={controller} local={local} />;
}
