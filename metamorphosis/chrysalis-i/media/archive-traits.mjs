/** Prepare and consult the bundled historical Trait label catalogue. This is a
 * read-only edition dependency. The build projects only non-deleted Trait Claims.
 * A running Desktop fetches the index on first explicit inspection and shares its
 * pending or successful load across its editions. A failed load can be retried.
 *
 * Glossary
 * [Trait](../../ontology/glossary.md#concept-trait) — an attributed Claim, distinct from its characteristic Concept.
 * [SDK](../../ontology/glossary.md#term-sdk) — the public contracts available to independent readers.
 */
import { isHistoricalTraitId } from './trait-reference.mjs';

/** Project the archived Claim table once at build time. A null name represents an
 * identified but unlabelled attribution. Duplicate or malformed identities make
 * the build fail before publication. */
export function indexHistoricalTraits(claims) {
  const labels = Object.create(null);
  for (const claim of claims) {
    if (claim.Role !== 'Trait' || claim.IsDeleted) continue;
    if (!isHistoricalTraitId(claim.Guid) || Object.hasOwn(labels, claim.Guid))
      throw Error('Invalid historical Trait identity in the bundled catalogue');
    labels[claim.Guid] = claim.Name ?? null;
  }
  return labels;
}

/** Bind an independent source of archived labels to one Desktop. A lookup makes
 * one keyed read. A provider outage is reported by the caller's inspection operation. */
export function createArchiveTraitReader(loadLabels) {
  let loading;
  return async function readArchivedTrait(id) {
    /* <site id="media.load-trait-catalogue" contributes="assertion:TraitReferentIntegrity"/> */
    if (!loading) {
      loading = Promise.resolve().then(loadLabels).then(labels => {
        if (!labels || typeof labels !== 'object' || Array.isArray(labels))
          throw Error('Incomplete historical Trait catalogue');
        // Validate and detach once per successful load. Subsequent inspections
        // perform a single key lookup even when the archive grows.
        const index = Object.create(null);
        for (const [id, name] of Object.entries(labels)) {
          if (!isHistoricalTraitId(id) || (name !== null && typeof name !== 'string'))
            throw Error('Invalid historical Trait label record');
          index[id] = name;
        }
        return index;
      }).catch(error => {
        loading = undefined;
        throw error;
      });
    }
    const labels = await loading;
    if (Object.hasOwn(labels, id)) return { id, type: 'Trait', name: labels[id] };
  };
}
