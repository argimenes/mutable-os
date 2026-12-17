/** Graph Gateway's bounded, disposable observations of canonical Entity resolve.
 * The owner supplies ticket qualification and commit order. Eviction is a
 * memory decision. Notice invalidation and observation supersession are
 * eligibility decisions for deliveries that still hold a field.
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
  const entries = new Map();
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

  return {
    cabinet,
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
      const target = record.target;
      // Preserve existing SQLite identity matching for historical spellings.
      // Reuse only canonical lower-case GUIDs; other forms follow ordinary demand.
      if (id !== id.toLowerCase() || !target || target.cabinet !== cabinet || target.family !== 'entities' ||
          target.id !== id || !Number.isSafeInteger(record.revision) || record.revision < 0)
        return;

      const previous = entries.get(id);
      if (previous?.record.revision > record.revision) return;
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
