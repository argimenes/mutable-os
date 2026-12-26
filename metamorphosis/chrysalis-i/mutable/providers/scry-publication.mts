/** Pin the actual Desktop publication for a contextual launch. The description
 * carries no grant. The receiver still checks the concrete source and offer.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence)
 * denotes the particular open presentation lending its selection. */
import { editionPorts } from '@metamorphosis/chrysalis-i1/edition';

export const contextualScryKey = 'mutable/scry-contextual@1';
export const scryAvailability = 'mutable/scry-source@1';

/** Advertise Flint only alongside the real Edition passage capability.
 * Copy descriptors once per tab publication without retaining editor data. */
export function describeFlintScry(ports: ReadonlyMap<string, unknown>) {
  return ports.has(editionPorts.passages.key) ? new Map(ports).set(scryAvailability,'edition') : ports;
}
