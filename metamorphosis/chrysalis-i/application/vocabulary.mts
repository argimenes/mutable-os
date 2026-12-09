/**
 * Index descriptive contributions to executable commands for discovery. Providers can add
 * or withdraw aliases, relations and modality exposure independently. The command registry
 * owns executable definitions and calls remove when a definition is withdrawn.
 *
 * Glossary
 * [Contribution](../../ontology/glossary.md#term-contribution) — descriptive fields owned by one provider.
 * [Modality](../../ontology/glossary.md#term-modality) — discovery surface such as menu or slash.
 * [Alias](../../ontology/glossary.md#term-alias) — searchable alternate name for a command.
 * [Relation](../../ontology/glossary.md#term-relation) — typed link to another registered command.
 */
import type { DiscoveryQuery, Vocabulary } from './command-contracts.mts';

type Contribution = Vocabulary & {
  /** Identity of the provider that contributed these descriptive fields. */
  owner: string;
};
// Descriptive contributions are separate from executable definitions. Removing a
// definition also invalidates every contribution to that registration.
export function vocabulary<
  C extends {
    /** Installed metadata displayed alongside independently contributed vocabulary. */
    descriptor: {
      /** Provider-supplied display title used for command discovery. */
      title: string;
    };
  },
>(definitions: ReadonlyMap<string, C>) {
  const contributionsByKey = new Map<string, Set<Contribution>>();
  const keysByModality = new Map<string, Set<string>>();
  /** Validate and clone the contribution before indexing it. The returned withdrawal affects
   * this contribution alone, and only removes modality exposure when its last contributor
   * leaves. */
  function contribute(owner: string, key: string, fields: Vocabulary) {
    if (!owner || !definitions.has(key)) {
      throw Error('Unknown command or contributor');
    }
    for (const field of Object.keys(fields)) {
      if (!['tags', 'aliases', 'categories', 'relations', 'modalities'].includes(field)) {
        throw Error('Unsupported descriptive metadata');
      }
    }
    const detached = structuredClone(fields);
    for (const [field, fieldValues] of Object.entries(detached)) {
      if (
        !Array.isArray(fieldValues) ||
        !fieldValues.every((v) =>
          field === 'relations'
            ? v &&
              ['antonym', 'alternative', 'prerequisite'].includes(v.kind) &&
              typeof v.key === 'string'
            : typeof v === 'string' && v.length,
        )
      ) {
        throw Error('Invalid vocabulary contribution');
      }
    }
    const record: Contribution = { ...detached, owner };
    const records = contributionsByKey.get(key) ?? new Set<Contribution>();
    contributionsByKey.set(key, records);
    records.add(record);
    for (const mode of record.modalities ?? []) {
      const keys = keysByModality.get(mode) ?? new Set<string>();
      keys.add(key);
      keysByModality.set(mode, keys);
    }
    return () => {
      if (contributionsByKey.get(key) !== records || !records.delete(record)) {
        return;
      }
      for (const mode of record.modalities ?? []) {
        if (![...records].some((contribution) => contribution.modalities?.includes(mode))) {
          keysByModality.get(mode)?.delete(key);
        }
      }
    };
  }
  /** Forget all descriptive records and modality memberships for a withdrawn command key. */
  function remove(key: string) {
    contributionsByKey.delete(key);
    for (const keys of keysByModality.values()) {
      keys.delete(key);
    }
  }
  /** Merge currently contributed fields. Drop relationships whose target command has
   * disappeared before returning detached relation descriptions. */
  function collectCommandMetadata(key: string) {
    const records = [...(contributionsByKey.get(key) ?? [])];
    const fieldValues = (field: 'aliases' | 'tags' | 'categories') => [
      ...new Set(records.flatMap((contribution) => contribution[field] ?? [])),
    ];
    return {
      contributors: [...new Set(records.map((contribution) => contribution.owner))],
      aliases: fieldValues('aliases'),
      categories: fieldValues('categories'),
      tags: fieldValues('tags'),
      relations: structuredClone(
        [...new Set(records.flatMap((record) => record.relations ?? []))].filter((contribution) =>
          definitions.has(contribution.key),
        ),
      ),
    };
  }
  /** Start with the modality index when supplied. Apply the query to command keys, titles and
   * aliases after tag, category and relationship filtering. */
  function entries({
    modality,
    query = '',
    tag,
    category,
    related,
    sharesTags,
  }: DiscoveryQuery = {}) {
    const keys = modality ? (keysByModality.get(modality) ?? []) : definitions.keys();
    const term = query.trim().toLowerCase();
    const tags = sharesTags && collectCommandMetadata(sharesTags).tags;
    const links =
      related &&
      collectCommandMetadata(related.key).relations.filter(
        (contribution) => contribution.kind === related.kind,
      );
    const result = [];
    for (const key of keys) {
      const command = definitions.get(key)!;
      const description = collectCommandMetadata(key);
      if (
        (tag && !description.tags.includes(tag)) ||
        (category && !description.categories.includes(category))
      ) {
        continue;
      }
      if (tags && !tags.some((t) => description.tags.includes(t))) {
        continue;
      }
      if (links && !links.some((contribution) => contribution.key === key)) {
        continue;
      }
      if (
        ![key, command.descriptor.title, ...description.aliases].some((t) =>
          t.toLowerCase().includes(term),
        )
      ) {
        continue;
      }
      result.push({ command, metadata: description });
    }
    return result;
  }
  return { entries, contribute, remove };
}
