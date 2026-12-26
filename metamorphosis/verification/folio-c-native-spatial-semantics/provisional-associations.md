# Provisional Entity Associations · design for disposition

[Commission](spatial-scry-i.smp#Design-Provisional-Entity-Associations) · Documentary only. The author may retain likely interpretations of an exact passage, including after Save. The Document Editor owns admission, adjudication and history. The Document owns the unresolved material. A producer supplies evidence. Even a single surviving candidate requires a decision.

## Proposed operations

~~~algorithmica
ExplicitAssociate(editor, extent, evidence, chosenMembers)
  require current human admission and explicit agreement to this extent and set
  members := distinct qualified Entity identities in chosenMembers
  require nonempty members supported by this admitted inquiry
  retain one provisional Property over extent with frozen members and observation
  no definitive Mention, canonical change or automatic Save

Review(association)
  read authored extent, frozen candidates and observation
  for each requested member show current eligible details or its original qualified identity
  distinguish unavailable, missing and retired from confirmed current
  nominate a course → pending choice only

CommitChoice(editor, frozenSelection, course)
  require explicit confirmation of these exact associations and per-association choices
  recheck editor epoch, revision, authority, extent, wording, membership and status
  Resolve → require each expressly chosen target is a member and eligible now
            settle selected associations and establish only the approved definitive References
  Reject  → settle only selected associations, create no References
  if any check fails → no effects, explain discrepancy and invite reselection
  one local history action for confirmed set, preserve other Properties and canonical records

Undo → restore prior authored state, including unresolved membership and identities
Redo → restore adjudicated state without rerunning inquiry
manual Save → retain current authored state, independent Open → same state with fresh handles
~~~

Folio, Flint or Scry could gather evidence. A future admitted agent could propose it. Neither producer status nor possession of an address grants a write. [DW-071](../../semantica/deferred.md#dw-071-authorial-permission) still governs future multi-author work. Independent Opens do not exchange live changes.

## Decisions for the Architect

| Question | Recommendation and reason | Alternative and cost |
| --- | --- | --- |
| What travels with the extent? | A dedicated Standoff meaning with an embedded finite snapshot. Reuse native Segment identities and Block-relative scalar ranges. Keep each candidate’s Cabinet, namespace, family and GUID. Retain field, predicate, scope identity, observed generation when available, coverage (complete, partial or unknown) and whether the author retained a subset. An optional observed label aids offline review. | Re-running a query can change membership. A shared collection store introduces additional lifetime and portability obligations. No type key, wire shape or registration selected. |
| Which identities survive? | Retire the provisional Property on resolution and allocate independent definitive identities for expressly chosen targets. One association can yield several outcomes. On rejection remove the selected provisional Property. Prefer local reversible history, with no new durable rejection ledger. | Retyping in place preserves a handle but conflates meanings and leaves a split ambiguous. A persisted rejected state could prevent repeat suggestions at a storage and privacy cost. Exact identity, duplicate handling and atomic writer strategy require review. |
| Can evidence change? | Preserve missing and retired members. Show refreshed details on demand. Require a separately confirmed change to replace or narrow the snapshot. | Automatic refresh changes the author’s evidence. A new independent snapshot preserves both versions but may increase repetition. |
| What can bulk consent cover later? | Start within one working instance and revision. Offer exact current wording as a filter. Require actual unresolved membership of each chosen qualified target. Freeze each selected Property ID, Segment IDs, Blocks, ranges, wording, membership and choice. Explicit rejection needs no target. Recheck every member, refuse the entire changed set. | Allowing wording variants needs visible inclusion rules. Neither same spelling nor equal count can substitute another association. |

Example: two “Landucci” passages have candidate sets {Luca, Marco} and {Marco}. Choosing Luca makes only the first eligible. Rejecting the second leaves the first untouched. A page with one row under partial coverage cannot establish uniqueness.

## Correspondence and economy

- [Standoff membership](../../chrysalis-i/core/standoff.ts) and the [lease](../../chrysalis-i/application/lease.mts) supply native reads and guarded effects. Existing range creation alone cannot promise an atomic mixed settlement. Confirm writer support and reversibility before selecting a transition sequence.
- [Wire identity](../../chrysalis-i/application/standoff-codec.mts) separates authored IDs from handles. Review type validation, round trip, and older reader behaviour before registration. Store one copy per explicit association, proportional to selected members and Segments plus bounded provenance. Avoid result pages, live cursors and full Graph records. Reopen requires no search.
- [Saved projection](../../chrysalis-i/host/saved-standoff.mjs), [live Mentions](../../chrysalis-i/extensions/edition-mentions.mjs) and [Scry](../../chrysalis-i/mutable/providers/scry-link-text.mts) discriminate by registered reference family. Keep provisional meaning outside that family in saved discovery, CARDex, Linked Text and Folio inventory. Prefer on-demand typed reads in the open Document. No separate projection justified yet.

**Future witness after approval.** Explicitly associate both passages, Save in Folio and independently Open in Flint. Verify unresolved membership, an unavailable member and zero definitive Mentions. Refuse a same-count substitution. Resolve the first and reject the second, replay locally, Save and reopen. Only the chosen definitive Mention should enter discovery. No new Graph writes.

## Glossary

[Property](../../ontology/glossary.md#concept-standoff-property) covers identified [Segments](../../ontology/glossary.md#term-segment). Each range uses half-open [scalar gaps](../../ontology/glossary.md#term-text-gap) from its Block start at that revision. A candidate is a possible [Entity](../../ontology/glossary.md#concept-entity) interpretation awaiting the author.
