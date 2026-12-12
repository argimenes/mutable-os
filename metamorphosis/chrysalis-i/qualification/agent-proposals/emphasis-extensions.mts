/** Register the two real native emphasis witnesses in the qualification catalogue.
 * Glossary. [Agent proposal](../../../ontology/glossary.md#concept-agent-proposal)
 * is detached evidence awaiting an explicit independent approval.
 */
import type { CapturedPropertyEffect } from '@metamorphosis/chrysalis-i1/edition';
import { types as foundationTypes } from '@metamorphosis/chrysalis-i1/foundation';
import type { AgentProvider } from '../../mutable/agents-gateway.mts';
import type { AgentProposalExtension, ProposalReview } from '../../mutable/providers/agent-proposal-schemas.mts';

/** Install a deterministic local emphasis offer backed by one native boolean
 * Property. Neither the provider nor review needs a Graph read. */
function createEmphasisAgent(definition: {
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

/** Supply explicitly qualified effects through the same registrations as Entity. */
export function createNativeEmphasisWitnesses(): readonly AgentProposalExtension[] {
  return [
    createEmphasisAgent({
      provider: { id: 'mutable/scholarly-emphasis@1', name: 'Scholarly emphasis assistant' },
      schema: 'mutable/italic-proposal@1',
      type: foundationTypes.italic,
      label: 'italic emphasis',
      installed: 'Italic emphasis added.',
    }),
    createEmphasisAgent({
      provider: { id: 'mutable/structural-emphasis@1', name: 'Structural emphasis assistant' },
      schema: 'mutable/bold-proposal@1',
      type: foundationTypes.bold,
      label: 'bold emphasis',
      installed: 'Bold emphasis added.',
    }),
  ];
}
