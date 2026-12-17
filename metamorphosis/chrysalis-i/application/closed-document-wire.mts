/** Resolver-owned, volatile saved wire. A candidate carries the exact captured
 * bytes and identity, and acquires reuse eligibility only after the writer pin
 * retires and the host proves those bytes under the current native binding.
 *
 * Glossary
 * [Binding](../../ontology/glossary.md#term-binding) — admitted relative filename and saved token.
 * [Epoch](../../ontology/glossary.md#term-epoch) — the originating writer lifetime, held here as a string only.
 * [UTF-16 code unit](../../ontology/glossary.md#term-utf16-unit) — unit of the estimated wire charge.
 */
export interface SavedWireImage {
  /** Qualified owner under the Resolver's native Cabinet activation. */ owner: string;
  /** Local root of the admitted native image. */ root: string;
  /** Host digest of the exact wire. */ token: string;
  /** Exact admitted or acknowledged UTF-8-equivalent string. */ bytes: string;
}

export interface ClosedWireBorrow {
  /** Exact saved string and proof inputs held for one acquisition. */ image: SavedWireImage;
  /** Whether this capture still belongs to the same admitted locator and activation. */ current(): boolean;
  /** Release its budget interest once the browser admission or refusal settles. */ release(): void;
}

interface Candidate extends SavedWireImage {
  /** Writer that must retire before reuse. */ epoch: string;
  /** Uninterrupted Cabinet selection that owns this candidate. */ activation: AbortSignal;
  /** Estimated bytes charged until eviction and settlement of all borrows. */ charge: number;
  /** Pending host proofs currently holding this string. */ borrowers: number;
  /** Final pin of the originating writer has retired. */ closed: boolean;
}

const totalLimit = 16 * 1024 * 1024;
const entryLimit = 16;
const imageLimit = 2 * 1024 * 1024;

/** Keep one candidate per admitted locator, with owner/root checked by proof.
 * A detached but borrowed candidate continues using both budget units. */
export function createClosedDocumentWire() {
  const byBinding = new Map<string, Candidate>();
  /** Current estimated bytes and values, including detached borrowed candidates. */
  let chargedBytes = 0, chargedValues = 0;

  function releaseCharge(candidate: Candidate) {
    chargedBytes -= candidate.charge;
    chargedValues--;
  }

  function removeBinding(key: string) {
    const candidate = byBinding.get(key);
    if (!candidate) return;
    byBinding.delete(key);
    if (!candidate.borrowers) releaseCharge(candidate);
  }

  /** Stage already paid wire without I/O, using demand order for bounded eviction. */
  function stageSavedWire(key: string, epoch: string, activation: AbortSignal, image: SavedWireImage) {
    if (activation.aborted) return;
    const charge = 3 * image.bytes.length + 256;
    removeBinding(key);
    if (charge > imageLimit) return;
    for (const [oldKey, old] of byBinding) {
      if (chargedValues < entryLimit && chargedBytes + charge <= totalLimit) break;
      if (!old.borrowers) removeBinding(oldKey);
    }
    if (chargedValues >= entryLimit || chargedBytes + charge > totalLimit) return;
    byBinding.set(key, { ...image, epoch, activation, charge, borrowers: 0, closed: false });
    chargedBytes += charge;
    chargedValues++;
  }

  /** Borrow only from an eligible closed binding, touching its demand order. */
  function borrowClosedWire(key: string, activation: AbortSignal): ClosedWireBorrow | undefined {
    const candidate = byBinding.get(key);
    if (!candidate?.closed || candidate.activation !== activation || activation.aborted) return;
    byBinding.delete(key);
    byBinding.set(key, candidate);
    candidate.borrowers++;
    let released = false;
    return {
      image: candidate,
      current: () => !activation.aborted && byBinding.get(key) === candidate,
      release() {
        if (released) return;
        released = true;
        if (--candidate.borrowers === 0 && byBinding.get(key) !== candidate) releaseCharge(candidate);
      },
    };
  }

  return {
    stageSavedWire, borrowClosedWire, removeBinding,
    /** Expose staged wire after last pin without retaining the retired writer. */
    retireWriter(key: string, epoch: string) {
      const candidate = byBinding.get(key);
      if (candidate?.epoch === epoch) candidate.closed = true;
    },
    withdraw() {
      for (const key of byBinding.keys()) removeBinding(key);
    },
  };
}
