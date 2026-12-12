/** Run one registered local provider against explicitly supplied passage evidence.
 * The Gateway vends proposals and has no operation that can author a Document.
 * Glossary
 * [Agent execution](../../ontology/glossary.md#concept-agent-execution) — one cancellable invocation with an explicit input and read grant.
 * [Agent proposal](../../ontology/glossary.md#concept-agent-proposal) — offered contribution awaiting human review.
 */
import { defineServiceCapability } from '@metamorphosis/chrysalis-i1/desktop';
import type { ApplicationContext, ApplicationDefinition, ServiceBorrow } from '@metamorphosis/chrysalis-i1/desktop';
export const agentExecution = 'mutable/agent-execution@1';

export interface AgentPassage {
  /** Source text detached from a single selected, half-open Block passage. */
  text: string;
  /** Optional extension-defined, detached numeric facts about the captured passage. */
  facts?: Readonly<Record<string, number>>;
}
export interface AgentSourceEvidence {
  /** Native Document identity, independent of its mounted occurrence. */ document: string;
  /** Exact live Document revision at capture. */ revision: number;
  /** Block and half-open scalar gaps relative to its start. */ extent: { block: string; start: number; end: number };
  /** Original text read from this extent. */ quote: string;
}
/** The extension provides detached structured data. The Gateway never interprets it. */
export type DecodedAgentProposal = {
  /** Schema-specific portable value. */ value?: unknown;
  /** Optional detached target snapshot for existing reference consumers. */ record?: unknown;
};
type AgentTaskReads = Readonly<Record<string, unknown>>;
type ProviderResult = Readonly<Record<string, unknown>> & { explanation: string };

export interface AgentProposalSchema {
  /** Versioned key used for diagnostics and explicit selection. */ readonly id: string;
  /** Open the exact extension's narrow read operations for one task, if applicable. */
  openTask?(context: ApplicationContext, scope: AbortSignal): {
    /** Additional independent authority for task work. */ lifetime?: AbortSignal;
    /** Only selected detached data and budgeted operations reach the provider. */ reads: AgentTaskReads;
    /** Validate result against this task's private evidence table. */ decode?(result: ProviderResult): DecodedAgentProposal;
  };
  /** Validate result when no task evidence decoder has been installed. */
  decode(result: ProviderResult): DecodedAgentProposal;
}
export interface AgentProvider {
  /** Unique installed registration marker. It crosses the Desktop membrane by value. */ readonly identity: symbol;
  /** Stable registration identity used as the originating provider. */ readonly id: string;
  /** Exact installed result contract, pinned for this provider. */ readonly schema: AgentProposalSchema;
  /** Human-readable identity shown with every suggestion. */ readonly name: string;
  /** Execute only with detached passage and the task-local operations declared by this extension. */
  execute(input: Readonly<AgentPassage> & { signal: AbortSignal }, reads: AgentTaskReads): Promise<ProviderResult | undefined>;
}
export interface AgentProposal {
  /** Identity of this execution, ephemeral within the running Desktop. */
  execution: string;
  /** Originating provider, independent of the approving participant. */
  origin: Readonly<Pick<AgentProvider, 'id' | 'name'>>;
  /** Installed schema that governed result decoding. */ schema: string;
  /** The caller's copied source evidence. Only the publisher can validate it. */ source?: Readonly<AgentSourceEvidence>;
  /** Detached target to interpret under this registration. */ record?: unknown;
  /** Detached proposal value for this registration. */ value?: unknown;
  /** Provider-supplied reasoning, shown as attributed text. */
  explanation: string;
}
interface AgentRun {
  /** Registered provider selected by the invoking Application. */
  provider: string;
  /** Only the passage that the human explicitly offered. */
  passage: AgentPassage;
  /** Optional for existing headless callers. Research requires a verified capture. */
  source?: AgentSourceEvidence;
  /** Requested result contract, when the reviewer explicitly selects one. */
  schema?: string;
  /** Interaction owner may cancel even while its Application remains active. */
  signal: AbortSignal;
}
export interface AgentExecution {
  /** Retirement of the acquired provider or its borrower. */
  readonly lifetime: AbortSignal;
  /** Run a provider, superseding any active run within this acquisition. */
  run(request: AgentRun): Promise<AgentProposal | undefined>;
  /** Verify a detached object from this borrow against the exact original provider registration and capture. */
  matches(proposal: AgentProposal, registration: symbol, source: AgentSourceEvidence): boolean;
}

const agentPort = defineServiceCapability(agentExecution, (value): value is AgentExecution =>
  typeof value === 'object' && value !== null && 'run' in value && typeof value.run === 'function' && 'matches' in value && typeof value.matches === 'function',
);

/** Copy source evidence at admission. A structurally valid declaration still
 * has to match the live edition's independent captured writer at approval. */
function detachSourceEvidence(source: AgentSourceEvidence, quote: string) {
  const { document, revision, extent } = source;
  if (typeof document !== 'string' || !document || !Number.isSafeInteger(revision) || revision < 0 ||
      !extent || typeof extent.block !== 'string' || !extent.block || !Number.isSafeInteger(extent.start) ||
      !Number.isSafeInteger(extent.end) || extent.start < 0 || extent.end <= extent.start ||
      extent.end - extent.start !== [...quote].length || source.quote !== quote)
    throw Error('Invalid agent source evidence');
  return Object.freeze({ document, revision,
    extent: Object.freeze({ block: extent.block, start: extent.start, end: extent.end }), quote });
}

/** Freeze plain detached data before it becomes the exact review intent.
 * Reject executable, cyclic and non-JSON structured values. */
function freezeDetachedProposal(value: unknown, seen = new Set<object>()): unknown {
  if (value === null || value === undefined || typeof value === 'string' || typeof value === 'boolean' ||
      (typeof value === 'number' && Number.isFinite(value))) return value;
  if (typeof value !== 'object' || seen.has(value) ||
      (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype))
    throw Error('Invalid detached agent proposal data');
  seen.add(value);
  for (const child of Object.values(value)) freezeDetachedProposal(child, seen);
  seen.delete(value);
  return Object.freeze(value);
}

/** An independent definition supplies the provider catalogue. Neither the
 * Application host nor Ink knows the implementation of a registered provider. */
export function createAgentsGateway(
  providers: readonly AgentProvider[],
  admit: (grant: ServiceBorrow['grant']) => boolean,
): ApplicationDefinition {
  if (typeof admit !== 'function') throw Error('Agents Gateway requires an explicit acquisition policy');
  const registeredSchemas = new Map<string, AgentProposalSchema>();
  const catalogue = new Map<string, {
    registration: AgentProvider;
    schema: AgentProposalSchema;
    descriptor: Pick<AgentProvider, 'id' | 'name'>;
    execute: AgentProvider['execute'];
  }>();
  const providerIdentities = new Set<symbol>();
  for (const provider of providers) {
    if (typeof provider.identity !== 'symbol' || providerIdentities.has(provider.identity) ||
        !provider.id || !provider.name || catalogue.has(provider.id)) throw Error('Invalid agent provider registration');
    const schema = provider.schema;
    const previous = schema && registeredSchemas.get(schema.id);
    if (!schema || !/@[1-9]\d*$/.test(schema.id) || typeof schema.decode !== 'function' || (previous && previous !== schema))
      throw Error('Invalid agent proposal schema registration');
    Object.freeze(schema);
    Object.freeze(provider);
    providerIdentities.add(provider.identity);
    registeredSchemas.set(schema.id, schema);
    catalogue.set(provider.id, {
      registration: provider, schema,
      descriptor: Object.freeze({ id: provider.id, name: provider.name }),
      execute: provider.execute.bind(provider),
    });
  }

  function borrowExecution({ signal }: ServiceBorrow, context: ApplicationContext): AgentExecution {
    // This borrower owns issuance only. Its tasks can retire before a review.
    const issued = new WeakMap<AgentProposal, AgentProvider>();
    // At most one execution may publish through this borrower generation.
    let active: AbortController | undefined;
    return {
      lifetime: signal,
      matches(proposal, registration, source) {
        return !signal.aborted && issued.get(proposal)?.identity === registration && proposal.source?.document === source.document &&
          proposal.source.revision === source.revision && proposal.source.quote === source.quote &&
          proposal.source.extent.block === source.extent.block &&
          proposal.source.extent.start === source.extent.start && proposal.source.extent.end === source.extent.end;
      },
      /* <site id="agents.admit-bounded-execution" contributes="assertion:AgentCapabilityConfinement assertion:AgentTaskLifetimeIndependence"/> */
      async run({ provider: id, passage, source, schema: requestedSchema, signal: consumer }) {
        signal.throwIfAborted();
        consumer.throwIfAborted();
        const provider = catalogue.get(id);
        if (!provider) throw Error('Unknown agent provider');
        const schema = provider.schema;
        if (requestedSchema !== undefined && schema.id !== requestedSchema) throw Error('Unknown agent proposal schema');
        const text = passage.text;
        const facts = passage.facts && Object.freeze({ ...passage.facts });
        if (typeof text !== 'string' || !text.trim() || [...text].length > 600)
          throw Error('Offer a single selection of up to 600 characters.');
        if (facts && (Object.keys(facts).length > 8 || Object.values(facts).some(value => !Number.isFinite(value))))
          throw Error('Invalid passage facts');
        const evidence = source && detachSourceEvidence(source, text);
        const superseded = active;
        const run = new AbortController();
        active = run;
        superseded?.abort();
        const executionScope = AbortSignal.any([signal, consumer, run.signal]);
        const execution = crypto.randomUUID();
        try {
          executionScope.throwIfAborted();
          const task = schema.openTask?.(context, executionScope);
          const scope = task?.lifetime ? AbortSignal.any([executionScope, task.lifetime]) : executionScope;
          scope.throwIfAborted();
          const result = await provider.execute(
            Object.freeze({ text, facts, signal: scope }),
            Object.freeze(task?.reads ?? {}),
          );
          scope.throwIfAborted();
          if (!result) return;
          const { explanation } = result;
          if (typeof explanation !== 'string' || !explanation.trim() || explanation.length > 1000)
            throw Error('Invalid agent proposal');
          const data = structuredClone(task?.decode ? task.decode(result) : schema.decode(result));
          scope.throwIfAborted();
          const proposal = Object.freeze({
            execution, schema: schema.id, origin: provider.descriptor, source: evidence,
            value: freezeDetachedProposal(data.value), record: freezeDetachedProposal(data.record), explanation,
          });
          issued.set(proposal, provider.registration);
          return proposal;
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
      return { services: new Map([agentPort.provide(scope => {
        if (!admit(scope.grant)) throw Error('Agent execution acquisition refused');
        return borrowExecution(scope, context);
      })]) };
    },
  };
}

/** Obtain the scoped execution port. The caller retains review and authorship. */
export function requireAgentExecution(context: ApplicationContext): AgentExecution {
  const execution = context.service(agentExecution, context.sourceSignal) as AgentExecution | undefined;
  if (!execution) throw Error('Agents Gateway unavailable');
  return execution;
}
