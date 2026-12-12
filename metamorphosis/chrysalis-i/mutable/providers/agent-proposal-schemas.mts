/** Register two extension-owned proposal shapes. These decoders can only
 * produce detached evidence. Ink and its admitted native writer own effects.
 *
 * Glossary. [Agent proposal](../../../ontology/glossary.md#concept-agent-proposal)
 * is a reviewable suggestion under a registered result contract.
 */
import type { AgentProposalSchema, AgentProvider } from '../agents-gateway.mts';

export { entityReferenceProposalSchema } from '../agent-entity-choice.mts';

export const italicProposalSchema: AgentProposalSchema = {
  id: 'mutable/italic-proposal@1',
  decode(result) {
    if (Object.keys(result).some(key => key !== 'value' && key !== 'explanation') || result.value !== true)
      throw Error('Invalid italic proposal');
    return { value: true };
  },
};

/** A distinct deterministic provider offers emphasis for explicitly supplied
 * text containing a word. It requires no account, Graph query or network. */
export const scholarlyEmphasisProvider: AgentProvider = {
  id: 'mutable/scholarly-emphasis@1',
  name: 'Scholarly emphasis assistant',
  schema: italicProposalSchema.id,
  async execute({ text }) {
    if (!/\p{L}/u.test(text)) return;
    return { value: true, explanation: 'Apply italic emphasis to the selected words.' };
  },
};
