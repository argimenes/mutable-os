/** Own each provider's published offers and each publication's cancellation signal.
 * Replacing offers cannot select a different provider. Explicit selection terminates
 * the old contextual generation before any new borrow can act on its behalf.
 *
 * Glossary
 * [Publication](../../ontology/glossary.md#term-publication) — coherent installation of a provider's validated offers.
 */
import { admitContextOffer, borrowContextOffer } from './capabilities.mts';
/** Keep publication storage private to one host; opaque owner identity includes the
 * running generation. Only supplied offers are visited, never unrelated instances. */
export function createPublications<Owner extends object>() {
  type Publication = {
    /** Map detached from the provider's mutable catalogue. */
    offers: ReadonlyMap<string, unknown>;
    /** Ends pinned and following borrows of this publication. */
    lifetime: AbortController;
  };
  const publications = new WeakMap<Owner, Publication>();
  let selected: Owner | undefined;
  function select(owner: Owner | undefined) {
    if (owner === selected) return;
    const previous = selected && publications.get(selected);
    selected = owner;
    if (previous) {
      const old = previous.lifetime;
      previous.lifetime = new AbortController();
      old.abort();
    }
  }
  function publish(owner: Owner, offers: ReadonlyMap<string, unknown> | undefined) {
    const previous = publications.get(owner);
    if (!offers) {
      publications.delete(owner);
      previous?.lifetime.abort();
      return;
    }
    if (
      previous &&
      previous.offers.size === offers.size &&
      [...offers].every(([key, v]) => previous.offers.has(key) && previous.offers.get(key) === v)
    )
      return;
    const checked = new Map<string, unknown>();
    for (const [key, value] of offers) {
      if (typeof key !== 'string' || !key) throw Error('Invalid contextual offer key');
      checked.set(key, admitContextOffer(value));
    }
    publications.set(owner, { offers: checked, lifetime: new AbortController() });
    previous?.lifetime.abort();
  }
  return {
    select,
    publish,
    get selected() {
      return selected;
    },
    available: (owner: Owner | undefined, key: string) =>
      !!owner && publications.get(owner)?.offers.has(key) === true,
    publishing: (owner: Owner) => publications.has(owner),
    signal: (owner: Owner | undefined) =>
      owner ? publications.get(owner)?.lifetime.signal : undefined,
    read(owner: Owner | undefined, key: string, lifetime: AbortSignal) {
      const publication = owner && publications.get(owner);
      return publication && !lifetime.aborted
        ? borrowContextOffer(publication.offers.get(key), lifetime)
        : undefined;
    },
    retire(owner: Owner) {
      if (selected === owner) selected = undefined;
      publish(owner, undefined);
    },
  };
}
