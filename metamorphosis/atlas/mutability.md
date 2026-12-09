# Mutability as an Atlas dimension

**TO-BE · L2–L5 · structural, behavioural, informational and temporal.** Follow an object across a transformation. A presentation may change independently of the resource, and an immutable source can participate in a new interpretation. [Constitution](../constitution/principles.md) · [Existing identity matrix](../ontology/identity-lifecycle.md)

### Passport convention

For each significant entity record (1) mutable fields or roles, (2) invariants, (3) identity-preserving actions, (4) actions creating identities, (5) composition changes, (6) semantic effects, (7) fate of inbound and outbound references, (8) reversal or recovery scope, (9) required lineage and attribution, and (10) prohibited transformations. Mark an unresolved answer open and give a counterexample. Include the authority, starting revision, affected dependants and distinction between committed and presented change. [Atlas conventions](modelling.md) · [Semantic passports](../ontology/semantic-knowledge.md)

| Transformation and kind | Invariants, composition and reference effects | Reversal, provenance and forbidden shortcut |
|---|---|---|
| Rename Entity · mutation | Same Entity GUID and bindings. Label readers refresh. Quoted spelling remains authored text. | Retain actor/revision. Reverse with a valid subsequent edit. Creating an alias from every occurrence would change knowledge. |
| Reclassify Entity · mutation | GUID survives only when typed dependants remain valid. Time and Concept role constraints can prevent the edit. | Inspect impact and reject invalid change atomically. Record accepted type change. |
| Qualify Claim · mutation | Claim and existing participants survive. An added role/target has its own child identity and ordinal. | Reverse that child change with valid revisions. A rival author's incompatible assertion deserves its own Claim and evidence. |
| Rebind Mention · mutation | Preserve a continuing authored annotation where supported. Source words and Entity identities survive. Its semantic target changes. | Document Undo restores the previous binding. Revalidate the property before acting on a stale search hit. |
| Move Block across Documents · recomposition | Intended continuing Block, changed owner/location. Placement links and document-qualified evidence require explicit resolution. | Record old/new context. Cross-owner atomicity, save order and evidence redirects are open. Silent evidence substitution is prohibited. |
| Split / merge Blocks · structural change | One becomes many or many become one. Determine surviving IDs and directed predecessor/successor mapping. Split ranges can span the join. | Retain old locators, boundary decisions and attribution. A proposed automatic retarget needs proof of unique source continuity. |
| Enter a submode or arm an authoring intention · interaction change | The same resource can support ordinary editing, an anchored search, or explicitly extending a hyperlink. Keep the source identity and intended operation while a child control owns input. | Cancel transient state or resume at a validated bookmark. Accepted text and Property changes enter the source owner’s history. [Interaction Mutability](interaction-mutability.md) |
| Withdraw or replace a capability · change in available operations | Keep authored identity, definition, child order, endpoints and references. Rediscover only the affected bindings for the new provider and host. | Reopen with a compatible provider and check the same authored material. Conversion or removal of that material requires an explicit mutation. [Category contracts and contraction witnesses](capability-independence.md) |
| Change presentation · projection | Block ID, authored text and graph survive host/style change. Per-occurrence selection can differ. | Discard local view state or reopen it. Persist an authored presentation choice only on explicit material edit. |
| Transclude · recomposition | A new placement refers to the same target. Authored references have one logical incidence across mounted copies. | Remove placement independently. Verify whether passage links identify target or placement. |
| Copy / derive | A copy introduces independent identities for copied authored records. A derivation additionally declares its source and interpretive transformation. Shared external Entity targets can survive both. | Undo insertion or retire derivative. Validate scoped ID remaps. Never silently attach copied evidence to a different source. |
| Retire source into Ghost / restore | Retirement preserves historical material and separates active incidence from retired bindings. Restoration must verify target, ownership and range. | Retain lineage and former binding. Where the source cannot be proven, keep an unresolved historical pointer. |
| Reverse / fold / recompose material object | Flipping an existing object changes exposed face. Folding may be occurrence-only. Moving a constituent alters authored membership if committed. | Undo at the owner of the change. Preserve each Leaf/target and distinguish a hidden face from deletion. |
| Import external knowledge | A recognised contribution may reuse identity. A deliberate fork or remapped collision may need a new local ID and mapping. | Preserve contributor, original IDs, evidence, comparison and acceptance. Never overwrite dirty local work based on a timestamp. |

```mermaid
flowchart LR
 B["BLOCK · cited source"] -->|project or flip| V["VIEW · same target"]
 B -->|transclude| P["new placement → same Block"]
 B -->|copy or derive| N["new BLOCK with lineage"]
 B -->|retire| G["Ghost with retained source"]
 G -->|validate and restore| R["restored source and bindings"]
 B -->|split or join| M["explicit identity and locator mapping"]
```

**Review witness.** A reader cites the verso of a Spread. Flip it, transclude it elsewhere, then copy its Leaf and retire the original passage. Which interactions should still navigate to the original? A flip and an extra placement leave the target intact. A copy adds another potential source. Retirement changes availability. Identical visible words alone cannot decide which source the reader cited. [Material Grammar](../specifications/material-grammar.md) · [Source authority](../specifications/text-graph-authority.md)

## Glossary

- [Ghost](../ontology/glossary.md#concept-ghost) — Retired text or material with source provenance and optional anchors.
- [Placement / occurrence](../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Passport](../ontology/glossary.md#term-passport) — An architectural record of one concept or structure, naming its identity, authority, lifetime, collaborators and outstanding decisions.
- [Entity / Mention](../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
