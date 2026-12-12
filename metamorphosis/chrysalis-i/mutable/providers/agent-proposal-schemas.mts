/** Install proposal families with independent task, human review and native
 * responsibilities. The composition root selects which families are present.
 *
 * Glossary. [Agent proposal](../../../ontology/glossary.md#concept-agent-proposal)
 * is a reviewable suggestion under a registered result contract.
 */
import type { ApplicationContext } from '@metamorphosis/chrysalis-i1/desktop';
import type { CapturedPropertyEffect, PassageCapture } from '@metamorphosis/chrysalis-i1/edition';
import { isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import type { AgentProposal, AgentProvider } from '../agents-gateway.mts';
import type { KnowledgeReader } from '../knowledge-contracts.mts';
import {
  createEntityReferenceProposalSchema, type EntityProposalTarget, type SearchEntityChoices,
} from '../agent-entity-choice.mts';
import { resolveAuthoringEntity } from '../semantic-authoring.mjs';

export interface ProposalReview {
  /** Label for the explicit approval command. */ readonly button: string;
  /** Report the authored outcome separately from saving. */ readonly installed: string;
  /** Describe the detached intent before acquiring any authoring resource. */
  describe(proposal: AgentProposal): string;
  /** Select review-specific facts from the exact source before sending it to the provider. */
  passageFacts?(capture: PassageCapture): Readonly<Record<string, number>>;
  /** Select the detached native value shown to the reviewer, before any approval I/O. */
  reviewedValue?(proposal: AgentProposal): unknown;
  /** Recheck the reviewed intent, then return any additional governing read lifetime. */
  revalidate?(proposal: AgentProposal, context: ApplicationContext, signal: AbortSignal): Promise<AbortSignal>;
}

export interface AgentProposalExtension {
  /** Exact provider registration, including its versioned decoding role. */ readonly provider: AgentProvider;
  /** Optional review role. Its existence conveys no authoring rights. */ readonly review?: ProposalReview;
  /** Optional native contract, independently installed by the edition publisher. */ readonly effect?: CapturedPropertyEffect;
}

/** Compose an exact Entity-reference offer and recheck its target under an
 * independently borrowed Graph reader before installing in the native Document. */
export function createEntityReferenceAgent(
  type: string,
  acquire: (context: ApplicationContext, scope: AbortSignal) => KnowledgeReader,
): AgentProposalExtension {
  const effect: CapturedPropertyEffect = Object.freeze({
    type,
    owner: 'document',
    accepts: (value: unknown): value is Readonly<Record<string, string>> => isCabinetKnowledgeTarget(value, 'entities'),
  });
  const provider: AgentProvider = {
    identity: Symbol('Entity reference provider'),
    id: 'mutable/historical-exact-label@1',
    name: 'Historical reference assistant',
    schema: createEntityReferenceProposalSchema(acquire),
    async execute({ text, facts }, reads) {
      if (facts?.existingEntityReferences !== 0 || text.length > 120) return;
      const search = reads.searchEntities as SearchEntityChoices;
      const matches = (await search(text)).filter(row => row.name.toLowerCase() === text.toLowerCase());
      if (matches.length !== 1) return;
      return { choice: matches[0].choice,
        explanation: 'The selected passage exactly matches this Entity label in the returned search results.' };
    },
  };
  const review: ProposalReview = {
    button: 'Accept reference',
    installed: 'Reference added.',
    describe: proposal => (proposal.record as EntityProposalTarget).name,
    passageFacts: capture => ({ existingEntityReferences: capture.entityReferences?.() ?? -1 }),
    reviewedValue: proposal => (proposal.record as EntityProposalTarget).target,
    async revalidate(proposal, context, signal) {
      const reader = acquire(context, signal);
      if (!reader.lifetime) throw Error('The Entity approval requires a continuous reader.');
      const approval = AbortSignal.any([signal, reader.lifetime]);
      await resolveAuthoringEntity(reader, proposal.record as EntityProposalTarget, approval);
      return approval;
    },
  };
  return Object.freeze({ provider, effect, review: Object.freeze(review) });
}

/** Install a deterministic local emphasis offer backed by one native boolean
 * Property. Neither the provider nor review needs a Graph read. */
export function createEmphasisAgent(definition: {
  /** Versioned provider key and display name. */ provider: { id: string; name: string };
  /** Versioned portable result schema. */ schema: string;
  /** Exact vocabulary type admitted by the native edition. */ type: string;
  /** Text for explicit approval and authored outcome. */ label: string;
  /** Status reported after native installation. */ installed: string;
}): AgentProposalExtension {
  const { provider: descriptor, schema, type, label, installed } = definition;
  const effect: CapturedPropertyEffect = Object.freeze({
    type,
    owner: 'block',
    accepts: (value: unknown): value is true => value === true,
  });
  const provider: AgentProvider = {
    ...descriptor,
    identity: Symbol(descriptor.id),
    schema: {
      id: schema,
      decode(result) {
        if (Object.keys(result).some(key => key !== 'value' && key !== 'explanation') || result.value !== true)
          throw Error('Invalid emphasis proposal');
        return { value: true };
      },
    },
    async execute({ text }) {
      if (!/\p{L}/u.test(text)) return;
      return { value: true, explanation: 'Apply ' + label + ' to the selected words.' };
    },
  };
  const review: ProposalReview = {
    button: 'Apply ' + label,
    installed,
    describe: () => label,
    reviewedValue: proposal => proposal.value,
  };
  return Object.freeze({ provider, effect, review: Object.freeze(review) });
}
