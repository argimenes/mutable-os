/** Offer opaque choices from a single admitted Graph reader for one task.
 * The task never receives that reader, its qualified targets, or a writer.
 *
 * Glossary. [Entity](../../ontology/glossary.md#concept-entity) — a Cabinet-qualified Knowledge record.
 */
import { isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import type { ApplicationContext } from '@metamorphosis/chrysalis-i1/desktop';
import type { AgentProposalSchema } from './agents-gateway.mts';
import type { KnowledgeReader, KnowledgeTarget } from './knowledge-contracts.mts';

interface EntityChoice {
  /** Zero-based index local to one task. */ readonly choice: number;
  /** Detached canonical label returned by a qualified read. */ readonly name: string;
}
export type SearchEntityChoices = (term: string) => Promise<readonly EntityChoice[]>;

export interface EntityProposalTarget {
  /** Stable UUID checked against the exact target. */ id: string;
  /** Exact owning Cabinet and Entity family. */ target: KnowledgeTarget;
  /** Label offered in that task. */ name: string;
}

/** Each call opens a new task budget of three searches with at most eight
 * choices per search. Candidate identities are private to its decoder. */
export function createEntityReferenceProposalSchema(acquire: (
  context: ApplicationContext, scope: AbortSignal,
) => Pick<KnowledgeReader, 'search' | 'lifetime'>): AgentProposalSchema {
  return {
    id: 'mutable/entity-reference-proposal@1',
    decode() { throw Error('Entity proposal has no admitted task evidence'); },
    openTask(context, execution) {
      const knowledge = acquire(context, execution);
      const lifetime = knowledge.lifetime ? AbortSignal.any([execution, knowledge.lifetime]) : execution;
      const candidates: EntityProposalTarget[] = [];
      let remainingSearches = 3;
      const searchEntities: SearchEntityChoices = async term => {
        lifetime.throwIfAborted();
        if (typeof term !== 'string' || !term.trim() || term.length > 120 || remainingSearches === 0)
          throw Error('Entity search exceeds this execution grant');
        remainingSearches--;
        const page = await knowledge.search('entities', { term: term.trim(), limit: 8 }, lifetime);
        lifetime.throwIfAborted();
        const found: EntityChoice[] = [];
        for (const { deleted, target, id, name } of page.rows.slice(0, 8)) {
          if (deleted || !target || !isCabinetKnowledgeTarget(target, 'entities') || target.id !== id) continue;
          const choice = candidates.push({ id, target: structuredClone(target), name }) - 1;
          found.push(Object.freeze({ choice, name }));
        }
        return Object.freeze(found);
      };
      return {
        lifetime,
        reads: { searchEntities },
        decode(result) {
          const { choice } = result;
          const record = typeof choice === 'number' && Number.isInteger(choice) ? candidates[choice] : undefined;
          if (Object.keys(result).some(key => key !== 'choice' && key !== 'explanation') || !record)
            throw Error('Invalid agent proposal');
          return { record };
        },
      };
    },
  };
}
