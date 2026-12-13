/** Describe the detached Research presentation and its explicit gestures.
 * The contract carries text and narrowly scoped commands across the composition
 * boundary. It imports no provider or authority.
 * Glossary. [Agent proposal](../../ontology/glossary.md#concept-agent-proposal)
 * here means the detached result presented for a human decision.
 */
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

/** Mount one trusted view over detached state, returning its presentation cleanup. */
export type ResearchPresenter = (mount: HTMLElement, view: ResearchView) => () => void;
