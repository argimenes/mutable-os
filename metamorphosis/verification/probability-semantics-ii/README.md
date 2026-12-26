# IMP-I-030 · Bounded authorial decision

Governing [commission](../folio-c-native-spatial-semantics/spatial-scry-iii.smp#Construct-Probability-Semantics-II) at 68feb993, accepted base 90c3e5a8. Reviewed the [inventory](../probability-semantics-i/README.md) at that base. [Algorithm](../../semanticon/applications/folio/native-spatial.alg.md) and [Semantex](../../semanticon/applications/folio/presentation.stx) precede effects.

## Representation and limits

Use the existing Entity Reference type and its untouched four-field target or bound historical GUID. The optional Property metadata member `mutable/epistemic@1` contains nomination only for UNDECIDED and certainty only for explicitly expressed UNKNOWN, POSSIBLE, PROBABLE or CERTAIN. Omission means NOMINATED and no assessment respectively. An empty, malformed, unsupported or ambiguous explicit payload is invalid. Preserve it for inspection or explicit rejection. No silent repair. Multiple nominations may coexist. Hidden alternatives remain independently authored. A qualitative change to a nominated Link cannot withdraw nomination by itself.

The native command in sdk/standoff.ts, metadata capture and history in core/standoff.ts and application/standoff-codec.mts already carry JSON and restore authored IDs. Neither wire schema negotiates extension judgement. Older readers can preserve bytes while misreporting candidates, including through derived rows they publish. Use qualification-aware readers and writers together. No migration, Core or schema changes. Review mixed-version exchange before adoption across installations.

## Scope and economics

Folio's stored passage lends the native writer. The Scry inspector separates candidates from intersecting assertions. Live intersections and each hit's constituents bound inspection work. The existing saved-block reader serves only the selected annotated interval with an exact generation token. A saved intersection does not claim the whole Property is visible. Count distinct Properties here, preserve current Segment counts in Edition and existing Entity and range units in Scry. Ordinary rendering hides alternatives, with explicit text disclosure. No retained inquiry set or extra Cabinet traversal.

Use the existing saved-standoff original, isEntityReference and targetEntityGuid as the ordinary membership projection. native-index-projection fingerprints the whole row, native-linked-projection requires positive eligibility, CARDex native sources already query by target. Keep original metadata available for annotated retrieval. An attractive list can pass while five references pollute rank. Discriminate by checking an empty ordinary result with five native rows, then a qualification-only change and exact saved generation. Check the original independent editor too.

## Decision requested for bulk

The SemanticCommand union accepts updateProperty or removeProperty for one handle. createRangeProperties shares type, value and metadata across ranges. It cannot express five targets or mixed revisions and removals. Withhold bulk. Consider one purpose-specific native command taking an expected editor generation and exact elected reference changes, validating all targets where required, all old headers, identities, placements, wording and authority before one history installation. No general transaction port. Future witness should substitute an equal-size set and deny the last participant with zero effects, then apply the unchanged mixed set and verify single Undo and Redo. No construction of that command here.

## Glossary

[Property](../../ontology/glossary.md#term-property) denotes an authored assertion. [Segment](../../ontology/glossary.md#term-segment) denotes an identified constituent in Block-local half-open [scalar gaps](../../ontology/glossary.md#term-text-gap).
