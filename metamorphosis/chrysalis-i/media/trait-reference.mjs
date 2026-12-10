/** Interpret historical reference identities for independent scholarly readers.
 * The caller chooses its catalogue. An ended or unavailable provider cannot change
 * an authored header. No reader or cache is registered on a Document.
 *
 * Glossary
 * [Trait](../../ontology/glossary.md#concept-trait) — a historically attributed characteristic, represented by a Claim of type Trait.
 * [Property](../../ontology/glossary.md#term-property) — the annotation pointing to the attribution.
 */
import { editionProperties } from './vocabulary.mjs';

/** Check the GUID shape found in the historical portable target namespace.
 * This admission predicate preserves original casing and does no catalogue I/O. */
export function isHistoricalTraitId(value) {
  return typeof value === 'string' && value.length === 36 &&
    value !== '00000000-0000-0000-0000-000000000000' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

/** Resolve one explicitly inspected header using only its exact identifier and the
 * supplied Trait reader. Missing catalogues and failed reads remain distinguishable
 * from a successful lookup with no matching attribution. The source is read-only. */
/* <site id="media.resolve-trait" contributes="assertion:TraitReferentIntegrity"/> */
export async function inspectTraitReference(header, readTrait) {
  const target = header?.value;
  if (header?.type !== editionProperties.traitReference || !isHistoricalTraitId(target))
    return { status: 'invalid', target };
  if (!readTrait) return { status: 'unavailable', target };
  try {
    const record = await readTrait(target);
    if (record?.id !== target || record.type !== 'Trait') return { status: 'unresolved', target };
    // Read independent provider fields within its failure boundary. No late
    // getter or mutable catalogue object escapes into the mounted presentation.
    const name = record.name;
    if (name != null && typeof name !== 'string') return { status: 'unavailable', target };
    return { status: 'resolved', target, record: { id: target, type: 'Trait', name } };
  } catch {
    return { status: 'unavailable', target };
  }
}
