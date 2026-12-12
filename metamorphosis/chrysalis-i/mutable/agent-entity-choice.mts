/** Compatibility decoder for established two-argument Gateway callers.
 * Choosing a numbered exact record confers no native writer access.
 *
 * Glossary. [Entity](../../ontology/glossary.md#concept-entity) — a Cabinet-qualified Knowledge record.
 */
import type { AgentProposalSchema } from './agents-gateway.mts';

export const entityReferenceProposalSchema: AgentProposalSchema = {
  id: 'mutable/entity-reference-proposal@1',
  readsEntities: true,
  decode(result, choices) {
    const { choice } = result;
    const record = typeof choice === 'number' && Number.isInteger(choice) ? choices[choice] : undefined;
    if (Object.keys(result).some(key => key !== 'choice' && key !== 'explanation') ||
        !record || record.target?.id !== record.id)
      throw Error('Invalid agent proposal');
    return { record };
  },
};
