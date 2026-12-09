# Durable ordering of Properties and Segments

Two equal-ranked headers reversed after a manual capture and cold reconstruction of `ad3940b2`. The control admitted wire IDs `alpha`, `beta` and `p2` with ranks 1, 0 and 1. The first capture sorted them as `beta, alpha, p2`. Reopening allocated a different numeric handle to `alpha`, and the next query returned `beta, p2, alpha`. The same edition reversed equal-ranked Segments `first` and `s2`. The witness uses independent values and scalar end gaps to identify live hits. [Control TAP](../../chrysalis-i/qualification/i5b/snapshot/order-witness.tap)

The primary key remains the authored rank. Among equal ranks, a Document preserves the relative sequence of its admitted Property array. Each Property independently preserves the relative sequence of its admitted Segment array. This gives a historical record with ties an explicit interpretation based on its saved order. A previous writer that already saved a permuted sequence supplies that sequence. There is no older intent in those bytes to recover. Schema 1 retains its historical single-range interpretation and appearance order.

The live catalogue retains a restored header's ordinal with its immutable image. A replacement image inherits the ordinal. A Segment's binding carries its ordinal through transfers and replay. A new authoring command allocates distinct ranks. Manual capture emits the ordered arrays and preserves the authored ranks. Reordering unequal ranks during capture can change absolute array indexes while preserving every relative tie. Independent index construction writes those source ordinals in the existing posting order columns. A descriptor from a previous derived index identifies an edition that must be rebuilt from the authored bytes. [Catalogue](../../chrysalis-i/core/standoff.ts) · [Codec](../../chrysalis-i/application/standoff-codec.mts) · [Detached reader](../../chrysalis-i/application/block-index.mts)

The regression checks four editions, two different sets of numeric handles, header-only lookup, complete Property inspection, Block queries, detached whole-Block and clipped-fragment retrieval, value and opaque-field preservation, and history replay. The accompanying migration test verifies opaque version-one fields after promotion. Interval and header access retain the original indexing boundaries. A comparator resolves a tied header or Segment from the active table by key. No unrelated headers or extents are visited. The physical cold-row tests vary unrelated Blocks and nearby annotation density. [Candidate TAP](../../chrysalis-i/qualification/i5b/consolidated/order-witness.tap)

From `metamorphosis/chrysalis-i` with the locked dependencies installed, run the following under Node 22.12.0. To reproduce the historical failure, copy the candidate persistence test into a clean export of `ad3940b2` and select the mixed-ID witness by name.

```sh
node --experimental-strip-types --test test/independent-block-retrieval.test.mjs test/standoff-persistence.test.mjs
node --experimental-strip-types --test --test-name-pattern='authored Property and Segment ties' test/standoff-persistence.test.mjs
```

## Glossary

- [Property](../../ontology/glossary.md#term-property) — the identified semantic header, whose rank is scoped to its Document.
- [Segment](../../ontology/glossary.md#term-segment) — an identified extent whose rank is scoped to its Property.
- [Wire record](../../ontology/glossary.md#term-wire-record) — a persistent record whose saved array position breaks equal ranks.
- [Scalar gap](../../ontology/glossary.md#term-text-gap) — a position counted in Unicode scalars from the beginning of the named source Block at the inspected revision.
