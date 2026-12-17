/** Graph Gateway's bounded, disposable observations of canonical Entity resolve.
 * The owner supplies ticket qualification and commit order. Eviction is a
 * memory decision. Notice invalidation and observation supersession are
 * eligibility decisions for deliveries that still hold a field. Track only
 * comparable row revisions for the lifetime of interested reference assemblies.
 *
 * Glossary
 * [Qualified Knowledge identity](../../ontology/glossary.md#term-qualified-identity) — Graph Cabinet, family and GUID.
 * [Continuous Cabinet activation](../../ontology/glossary.md#concept-continuous-cabinet-activation) — the selection interval owning this map.
 */
const valueLimit = 1024;
const byteLimit = 2 * 1024 * 1024;

/** Store equivalent canonical resolve observations for one Graph activation.
 * Values are detached and all canonical fields were returned together. */
export function createEntityObservations(cabinet) {
  /** Retained, reusable observations in demand-recency order. */
  const entries = new Map();
  /** Exact demanded ID to latest comparable revision and number of live
   * reference assemblies. These scalar entries survive field eviction and
   * disappear at the last release or semantic continuity reset. */
  const demandedRevisions = new Map();
  /** Estimated current retained bytes of encoded fields plus per-entry allowance. */
  let charge = 0;

  function remove(id) {
    const entry = entries.get(id);
    if (!entry) return;
    entries.delete(id);
    charge -= entry.charge;
  }

  function invalidateEntity(id) {
    const entry = entries.get(id);
    if (entry) entry.eligible = false;
    remove(id);
  }

  /** Read the actual canonical row revision in this exact Cabinet and ID.
   * Missing values and observations without row provenance have no ordering. */
  function comparableRevision(id, record) {
    const target = record?.target;
    if (target?.cabinet === cabinet && target.family === 'entities' && target.id === id &&
        Number.isSafeInteger(record.revision) && record.revision >= 0)
      return record.revision;
  }

  /** Borrow comparison evidence for these exact qualified keys through outward
   * delivery. The handle owns no Entity field values and releases idempotently. */
  function holdDemandedRevisions(ids) {
    const held = new Map();
    for (const id of ids) {
      let entry = demandedRevisions.get(id);
      if (!entry) {
        entry = { revision: entries.get(id)?.record.revision, readers: 0 };
        demandedRevisions.set(id, entry);
      }
      entry.readers++;
      held.set(id, entry);
    }
    return {
      /** Compare a delivered candidate only with its own demanded revision. */
      supersedes(id, record) {
        const accepted = held.get(id)?.revision;
        const revision = comparableRevision(id, record);
        return accepted !== undefined && revision !== undefined && accepted > revision;
      },
      release() {
        for (const [id, entry] of held) {
          if (--entry.readers === 0 && demandedRevisions.get(id) === entry)
            demandedRevisions.delete(id);
        }
        held.clear();
      },
    };
  }

  return {
    cabinet,
    holdDemandedRevisions,
    /** Return the current eligible observation and record demand recency. */
    use(id) {
      const entry = entries.get(id);
      if (!entry) return;
      entries.delete(id);
      entries.set(id, entry);
      return entry;
    },
    /** A newer admitted observation can supersede a hit even if it was evicted
     * while the caller awaited other fields. Eviction alone leaves it eligible. */
    stillObserved(id, hit) {
      const current = entries.get(id);
      return hit.eligible && (!current || current === hit ||
        (current.record.revision === hit.record.revision &&
         JSON.stringify(current.record) === JSON.stringify(hit.record)));
    },
    /** Retire a changed Entity observation before observer publication. */
    invalidate: invalidateEntity,
    clear() {
      demandedRevisions.clear();
      for (const [id, entry] of entries) {
        entry.eligible = false;
        remove(id);
      }
    },
    /** Admit only a positive, qualified real row revision. Preserve the newer
     * observation on reordering. The caller already owns the authoritative
     * retrieval when equal revisions disagree, so decline retention. */
    admit(id, record) {
      if (!record) {
        // A successful current retrieval found no row. Discard the old positive
        // without retaining a negative.
        invalidateEntity(id);
        return;
      }
      const revision = comparableRevision(id, record);
      if (revision === undefined) return;

      const demanded = demandedRevisions.get(id);
      if (demanded && (demanded.revision === undefined || revision > demanded.revision))
        demanded.revision = revision;

      // Preserve SQLite's exact historical spelling in comparisons, while
      // keeping reusable retention restricted to canonical lower-case GUIDs.
      if (id !== id.toLowerCase()) return;
      const previous = entries.get(id);
      if (previous?.record.revision > revision) return;
      if (record.deleted) {
        invalidateEntity(id);
        return;
      }
      const encoded = JSON.stringify(record);
      if (previous) {
        if (previous.record.revision === record.revision && JSON.stringify(previous.record) === encoded) return;
        previous.eligible = false;
        remove(id);
        if (previous.record.revision === record.revision) return;
      }

      // Estimate charge for one detached value. The transient encoding supports
      // equality above and is discarded after admission.
      const bytes = 3 * encoded.length + 256;
      if (bytes > byteLimit) return;
      while (entries.size >= valueLimit || charge + bytes > byteLimit) {
        remove(entries.keys().next().value);
      }
      entries.set(id, { record: structuredClone(record), charge: bytes, eligible: true });
      charge += bytes;
    },
  };
}
