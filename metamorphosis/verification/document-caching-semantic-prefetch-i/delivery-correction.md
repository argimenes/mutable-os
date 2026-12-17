# DW-051 · Graph reference delivery correction

**Approved focused design · 17 December 2026.** DOCUMENT-CACHING-SEMANTIC-PREFETCH-I-004 authorizes the correction, bounded requalification and conditional consolidation. The observed failure remains pinned to executable `8761ec44c55d7053db98a4259bf0ff1aaa835384` and evidence `c4b73b8e30991715c81b989bb8ab9aebfbceed1b`. The planned fence governs the same canonical Entity reference policy through the existing Graph Gateway. [Failed witness and approval boundary](qualification.md#cross-cohort-discriminator--confirmed-defect) · [KnownSupersessionCoherence](../../semantica/entities.xml#KnownSupersessionCoherence) · [DW-051](../../semantica/deferred.md#dw-051-cross-cohort-superseded-delivery)

```text
AS-IS reference resolution
  [F1] Outer resolveReferences guards caller scope and notice invalidation.
       persistent-knowledge awaits the actual ticket and qualifies local IDs.
  [F2] readEligibleEntityFields selects hits and awaits ordinary gap retrieval.
  [F3] Check interest, observation state and settled hits. Admit retrieved rows.
       fields.admit can refuse older retention. Returned rows remain the originals.
  [F4] persistent-knowledge builds typed outcomes after awaiting the inner read.
       The outer await resumes and checks lifetime before returning.

TO-BE focused Graph reference fence
  [F1] After ticket and qualification, attach comparison interest to demanded keys
       in the current canonical observation state. Seed from eligible retained
       revision or already-live comparison evidence.
  [F2] Preserve existing hit, join and physical retrieval paths.
  [F3] Fence each hit and retrieved canonical row against comparable known revisions
       before any fills. An accepted canonical row advances the comparison only for
       its already-demanded key. Ordinary eviction releases reusable fields only.
  [F4] After the existing mapping/outer await, check outward canonical evidence
       against the same live comparison and state. On known supersession use changed.
  [F5] Release on withdrawal or final settlement; delete the last interest's evidence.
```

The observation owner can share one small revision and interest count per qualified key across active canonical reference requests. Each eligible request borrows its demanded keys only while its outward assembly is live. No full values are retained for the comparison. Additional work follows demanded and accepted keys, using exact key lookups. Qualification requires zero additional physical retrieval for the fence and keeps the existing retention limits. Store continuity reset and ordered notice invalidation retain their own semantics. Missing, foreign and unqualified results have no manufactured revision. For historical GUID spellings, compare only exact qualified IDs under the existing SQLite read identity. Cache retention still uses the existing canonical lower-case policy. Same-revision disagreement continues through its existing path. [Gateway inner and outer awaits](../../chrysalis-i/mutable/graph-gateway.mjs#L70) · [Existing scoped assembly](../../chrysalis-i/mutable/shared-knowledge-reads.mjs#L55) · [Ticket, qualification and typed results](../../chrysalis-i/mutable/persistent-knowledge.mjs#L137) · [Retention and eviction](../../chrysalis-i/mutable/entity-observations.mjs)

The existing SQLite/transport witness will hold authentic N, accept N+1 through another eligible role, and first require outward changed while N+1 is retained. In a separate run, it will use ordinary canonical observations of pre-seeded Entities to exceed the unchanged byte ceiling, then prove an observed lookup misses while A remains delayed. Its proof lookup stays held until after A's outcome and cannot refill the cache. The equal-revision reverse-completion and admitted-notice controls discriminate legitimate success and the established notice fence.

## AS-BUILT · revision evidence through final delivery

```text
procedure ResolveReferences(qualified canonical targets, caller, evidencePolicy):
  [F1] Admit the role ticket; bind exact Cabinet and activation.
       Attach demanded IDs to current Entity observation state.
  [F2] Select ordinary display hits or canonical retrieval gaps.
       Await existing role-cohort join or retrieval for the gaps.
  [F3] Check state, interest and settled-hit eligibility.
       For each hit and retrieved row, compare its authoritative row revision
       with the live demand entry. A known older row returns changed.
       Admit remaining eligible observations and map ordered typed outcomes.
  [F4] After the persistent reader's await, repeat the revision comparison
       at outward delivery. Return changed on supersession.
  [F5] Release comparison interest on withdrawal or settlement.

on accepted comparable row:
  [E1] Advance the scalar revision for an already demanded exact identity.
  [E2] Apply existing field retention. Recency eviction removes only reusable fields.
       Removing the final comparison interest deletes its scalar record.
```

The comparison lives in the existing Entity observation owner. One scalar revision and interest count serve each exact key while it has eligible reference assemblies. A private callback passes the fence from the ticket-qualified read through the typed result projection to the outer Gateway await. The existing notice guard and changed error remain the refusal mechanism. The new comparison visits only demanded or returned keys and adds no field serialization, Graph retrieval, persistence or per-editor work. The existing equality check for same-revision fields and its authority remain in place. Source inspection establishes both release paths and unchanged byte/value limits. [Inner fence](../../chrysalis-i/mutable/graph-gateway.mjs#L72) · [Outward fence](../../chrysalis-i/mutable/graph-gateway.mjs#L238) · [Revision evidence and release](../../chrysalis-i/mutable/entity-observations.mjs#L50) · [Typed outcomes](../../chrysalis-i/mutable/persistent-knowledge.mjs#L139) · [Accepted generic](../../semantica/entities.xml#KnownSupersessionCoherence)

## Glossary

- [Qualified Knowledge identity](../../ontology/glossary.md#term-qualified-identity) — exact Cabinet, Entity family and GUID.
- [Continuous Cabinet activation](../../ontology/glossary.md#concept-continuous-cabinet-activation) — the selected interval that owns observation continuity.
- [Witness](../../ontology/glossary.md#term-witness) — a scoped observation at a pinned executable.
