/** Run one registered local provider against explicitly supplied passage evidence.
 * The Gateway vends proposals and has no operation that can author a Document.
 * Glossary
 * [Agent execution](../../ontology/glossary.md#concept-agent-execution) — one cancellable invocation with an explicit input and read grant.
 * [Agent proposal](../../ontology/glossary.md#concept-agent-proposal) — offered contribution awaiting human review.
 */
import { defineServiceCapability } from '@metamorphosis/chrysalis-i1/desktop';
import type { ApplicationContext, ApplicationDefinition, ServiceBorrow } from '@metamorphosis/chrysalis-i1/desktop';
import { isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import type { KnowledgeReader, KnowledgeRecord } from './knowledge-contracts.mts';

export const agentExecution = 'mutable/agent-execution@1';

export interface AgentPassage {
  /** Source text detached from a single selected, half-open Block passage. */
  text: string;
  /** Distinct authored Entity-reference Properties overlapping the selection. */
  existingEntityReferences: number;
}
export interface AgentEvidence {
  /** Choice number local to this execution. Only the Gateway can mint choices. */
  choice: number;
  /** Canonical Entity label from the granted reader. */
  name: string;
}
export interface AgentProvider {
  /** Stable registration identity used as the originating provider. */
  readonly id: string;
  /** Human-readable identity shown with every suggestion. */
  readonly name: string;
  /** Execute with one selected passage and a budgeted, read-only Entity search. */
  execute(input: Readonly<AgentPassage> & {
    /** Aborts on supersession, consumer withdrawal or Knowledge retirement. */
    signal: AbortSignal;
    /** Query only the authorised Cabinet and return opaque choices with labels. */
    searchEntities(term: string): Promise<readonly AgentEvidence[]>;
  }): Promise<{ choice: number; explanation: string } | undefined>;
}
export interface AgentProposal {
  /** Identity of this execution, ephemeral within the running Desktop. */
  execution: string;
  /** Originating provider, independent of the approving participant. */
  origin: Readonly<Pick<AgentProvider, 'id' | 'name'>>;
  /** Canonical candidate to recheck at human acceptance. */
  record: KnowledgeRecord;
  /** Provider-supplied reasoning, shown as attributed text. */
  explanation: string;
}
interface AgentRun {
  /** Registered provider selected by the invoking Application. */
  provider: string;
  /** Only the passage that the human explicitly offered. */
  passage: AgentPassage;
  /** Interaction owner may cancel even while its Application remains active. */
  signal: AbortSignal;
}
export interface AgentExecution {
  /** Retirement of the acquired provider or its borrower. */
  readonly lifetime: AbortSignal;
  /** Run a provider, superseding any active run within this acquisition. */
  run(request: AgentRun): Promise<AgentProposal | undefined>;
}

const agentPort = defineServiceCapability(agentExecution, (value): value is AgentExecution =>
  typeof value === 'object' && value !== null && 'run' in value && typeof value.run === 'function',
);

/** An independent definition supplies the provider catalogue. Neither the
 * Application host nor Ink knows the implementation of a registered provider. */
export function createAgentsGateway(
  providers: readonly AgentProvider[],
  acquireKnowledge: (context: ApplicationContext, scope: AbortSignal) => Pick<KnowledgeReader, 'search' | 'lifetime'>,
): ApplicationDefinition {
  const catalogue = new Map<string, AgentProvider>();
  for (const provider of providers) {
    if (!provider.id || !provider.name || catalogue.has(provider.id)) throw Error('Invalid agent provider registration');
    catalogue.set(provider.id, Object.freeze({
      id: provider.id, name: provider.name, execute: provider.execute.bind(provider),
    }));
  }

  function borrowExecution(
    { signal }: ServiceBorrow,
    borrowKnowledge: (scope: AbortSignal) => Pick<KnowledgeReader, 'search' | 'lifetime'>,
  ): AgentExecution {
    // At most one execution may publish through this borrower generation.
    let active: AbortController | undefined;
    return {
      lifetime: signal,
      /* <site id="agents.admit-bounded-execution" contributes="assertion:AgentCapabilityConfinement assertion:AgentTaskLifetimeIndependence"/> */
      async run({ provider: id, passage, signal: consumer }) {
        signal.throwIfAborted();
        consumer.throwIfAborted();
        const provider = catalogue.get(id);
        if (!provider) throw Error('Unknown agent provider');
        const text = passage.text;
        const existingEntityReferences = passage.existingEntityReferences;
        if (typeof text !== 'string' || !text.trim() || [...text].length > 600 || !Number.isInteger(existingEntityReferences) || existingEntityReferences < 0)
          throw Error('Offer a single selection of up to 600 characters.');
        active?.abort();
        const run = new AbortController();
        active = run;
        const executionScope = AbortSignal.any([signal, consumer, run.signal]);
        const execution = crypto.randomUUID();
        // This local table grants only choices returned by canonical queries in
        // this run. The provider receives labels and choice numbers, never the
        // reader, grant, canonical records, transport or any authoring port.
        const candidates: KnowledgeRecord[] = [];
        let remainingSearches = 3;
        try {
          const knowledge = borrowKnowledge(executionScope);
          const scope = knowledge.lifetime ? AbortSignal.any([executionScope, knowledge.lifetime]) : executionScope;
          scope.throwIfAborted();
          const result = await provider.execute(Object.freeze({
            text, existingEntityReferences,
            signal: scope,
            async searchEntities(term: string) {
              scope.throwIfAborted();
              if (typeof term !== 'string' || !term.trim() || term.length > 120 || remainingSearches === 0)
                throw Error('Entity search exceeds this execution grant');
              remainingSearches--;
              const page = await knowledge.search('entities', { term: term.trim(), limit: 8 }, scope);
              scope.throwIfAborted();
              const found: AgentEvidence[] = [];
              for (const record of page.rows.slice(0, 8)) {
                if (record.deleted || !isCabinetKnowledgeTarget(record.target, 'entities')) continue;
                const choice = candidates.push(structuredClone(record)) - 1;
                found.push(Object.freeze({ choice, name: record.name }));
              }
              return Object.freeze(found);
            },
          }));
          scope.throwIfAborted();
          if (!result) return;
          const { choice, explanation } = result;
          const record = Number.isInteger(choice) ? candidates[choice] : undefined;
          if (!record || record.target?.id !== record.id || typeof explanation !== 'string' || !explanation.trim() || explanation.length > 1000)
            throw Error('Invalid agent proposal');
          return { execution, origin: { id, name: provider.name }, record, explanation };
        } finally {
          if (active === run) active = undefined;
          run.abort();
        }
      },
    };
  }
  return {
    key: 'mutable/agents-gateway@1',
    title: 'Agents Gateway',
    resident: { provides: [agentExecution] },
    start(context) {
      return { services: new Map([agentPort.provide(scope =>
        borrowExecution(scope, lifetime => acquireKnowledge(context, lifetime)),
      )]) };
    },
  };
}

/** Obtain the scoped execution port. The caller retains review and authorship. */
export function requireAgentExecution(context: ApplicationContext): AgentExecution {
  const execution = context.service(agentExecution, context.sourceSignal) as AgentExecution | undefined;
  if (!execution) throw Error('Agents Gateway unavailable');
  return execution;
}
