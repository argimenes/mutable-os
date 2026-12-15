/** Own the derived saved Block editions of one verified Cabinet activation.
 * The file adapter supplies current bytes and tokens. Readers receive detached
 * saved data, while stock file acknowledgement remains with conditional storage.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — The verified scope of filenames and owner addresses.
 * [Binding](../../ontology/glossary.md#term-binding) — A checked file location and generation.
 * [Ref](../../ontology/glossary.md#term-ref) — Owner and local Block ID.
 */
import { indexSavedBlocks, retrieveAnnotatedBlock, retrieveSavedBlockDescriptor } from '../application/block-index.mts';
import { parseFile } from '../application/profile.mts';
import type { StoredFile } from '../application/resource-contracts.mts';
import type { Ref, Registry } from '../sdk.ts';

export interface SavedEditionCoverage {
  /** Current only when one verified binding still has these indexed bytes. */
  status: 'current' | 'stale' | 'unavailable';
  /** Verified generation at the known binding, if there is one. */
  token?: string;
  /** Generation of a retained complete edition, including a stale edition. */
  indexedToken?: string;
}

interface Edition {
  /** Token of the exact admitted bytes used to build this row collection. */
  readonly token: string;
  /** Completed, private row collection. Published editions receive no further writes. */
  readonly rows: ReadonlyMap<string, string>;
}

interface SavedBinding {
  /** Most recently started build for this known owner's filename. */
  attempt?: object;
  /** Last complete edition for this filename. */
  edition?: Edition;
}

/** Create a scoped publisher. A caller explicitly acknowledges, reads or retries
 * one file. Release of the enclosing Cabinet drops the locator and its editions. */
export function createSavedEditions(options: {
  /** Approved provider vocabulary for analysing saved bytes. */
  registry: Registry;
  /** Read and recheck a single binding through the Cabinet file authority. */
  read(key: string): Promise<StoredFile | null | undefined>;
  /** Assert the enclosing Cabinet is still active after asynchronous preparation. */
  requireActive(): void;
  /** Existing native builder, injectable for a scoped host witness. */
  build?: typeof indexSavedBlocks;
}) {
  const { registry, read, requireActive, build = indexSavedBlocks } = options;
  // Only paths encountered via stock read, Save or explicit retry are recorded.
  // Comparing observed aliases for one owner never enumerates the Cabinet.
  const knownByOwner = new Map<string, Map<string, SavedBinding>>();

  /** Remember an admitted filename. Multiple known representations are resolved
   * against current files before an edition can be served. */
  function observeBinding(owner: string, key: string): SavedBinding {
    let files = knownByOwner.get(owner);
    if (!files) {
      files = new Map();
      knownByOwner.set(owner, files);
    }
    let binding = files.get(key);
    if (!binding) {
      binding = {};
      files.set(key, binding);
    }
    return binding;
  }

  /** Find a unique currently verified filename for this owner. A failed inspection,
   * competing file or retired activation withholds data. If an admitted path
   * changed owner or vanished, its edition is no longer eligible. */
  async function locateSavedEdition(owner: string) {
    const files = knownByOwner.get(owner);
    if (!files) return;
    let match: { key: string; token: string; edition?: Edition } | undefined;
    for (const [key, binding] of files) {
      const image = await read(key);
      requireActive();
      if (!image || (image.token !== binding.edition?.token && parseFile(image.bytes, 'document').owner !== owner))
        continue;
      if (match) return;
      match = { key, token: image.token, edition: binding.edition };
    }
    return match;
  }

  /** Check for a competing observed representation before deriving from a binding. */
  async function requireUnambiguousBinding(owner: string, key: string) {
    observeBinding(owner, key);
    const match = await locateSavedEdition(owner);
    if (!match || match.key !== key) throw Error('Source Document has an ambiguous Cabinet binding');
  }

  /** Describe availability without serving stale rows. */
  function describeCoverage(match?: { token: string; edition?: Edition }): SavedEditionCoverage {
    if (!match) return { status: 'unavailable' };
    const { token, edition } = match;
    if (!edition) return { status: 'unavailable', token };
    return { status: edition.token === token ? 'current' : 'stale', token, indexedToken: edition.token };
  }

  /** Build only from a verified native file with the expected token. The completed
   * namespace becomes visible in one assignment after the post-build recheck.
   * Failures withhold the candidate and never invalidate the file acknowledgement. */
  /* <site id="identity.publish-verified-edition" contributes="assertion:VerifiedNativeSavedEdition"/> */
  async function publishSavedEdition(key: string, owner: string, token: string): Promise<SavedEditionCoverage> {
    try {
      const file = await read(key);
      requireActive();
      if (!file || file.token !== token || parseFile(file.bytes, 'document').owner !== owner)
        return { status: 'unavailable' };
      const binding = observeBinding(owner, key);
      if (binding.edition?.token === token) {
        const current = await locateSavedEdition(owner);
        return current?.key === key && current.token === token
          ? describeCoverage(current) : { status: 'unavailable' };
      }
      const attempt = {};
      binding.attempt = attempt;
      const rows = new Map<string, string>();
      let acceptingRows = true;
      try {
        await build(file.bytes, registry, {
          async write(rowKey, row) {
            if (!acceptingRows) throw Error('Saved edition preparation closed');
            rows.set(rowKey, row);
          },
        });
      } finally {
        acceptingRows = false;
      }
      const verified = await locateSavedEdition(owner);
      requireActive();
      if (verified?.key !== key || verified.token !== token || binding.attempt !== attempt)
        return { status: 'unavailable' };
      const edition = { token, rows };
      binding.edition = edition;
      return describeCoverage({ token, edition });
    } catch {
      const match = await locateSavedEdition(owner).catch(() => undefined);
      return match?.key === key && match.token === token ? describeCoverage(match) : { status: 'unavailable' };
    }
  }

  /** Read a known qualified address without acquiring the source runtime.
   * Two verification steps bracket the detached row read. When a discovery
   * caller supplies an expected binding, only that location and token can serve. */
  async function readSavedBlock(ref: Ref, annotated: boolean, expected?: {
    /** Verified Cabinet-relative location of the inventory observation. */ key: string;
    /** Exact file generation observed by the inventory. */ token: string;
  }) {
    try {
      const match = await locateSavedEdition(ref.owner);
      if (expected && (match?.key !== expected.key || match.token !== expected.token))
        return { edition: { status: 'unavailable' } as SavedEditionCoverage };
      const edition = match?.edition;
      if (!edition || edition.token !== match?.token) return { edition: describeCoverage(match) };
      const reader = { async read(key: string) { return edition.rows.get(key); } };
      const block = await (annotated ? retrieveAnnotatedBlock(reader, ref) : retrieveSavedBlockDescriptor(reader, ref));
      const verified = await locateSavedEdition(ref.owner);
      if (verified?.edition !== edition || verified.key !== match.key || verified.token !== edition.token)
        return { edition: { status: 'unavailable' } as SavedEditionCoverage };
      return { edition: describeCoverage(verified), block };
    } catch {
      return { edition: { status: 'unavailable' } as SavedEditionCoverage };
    }
  }

  return { observeBinding, requireUnambiguousBinding, publishSavedEdition, readSavedBlock };
}
