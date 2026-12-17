# Document Caching and Semantic Prefetch I · construction record

**AS-BUILT · Human Approval II recorded 17 December 2026.** DOCUMENT-CACHING-SEMANTIC-PREFETCH-I-002 authorizes A, B and C1. It permits ordinary construction checks and reserves formal qualification. The pilot at a1a1d63959495fc0996549399dc0fc99b44b2b87 descends from the resumed design at 0b5a9872db1a98f84678a5d0d7b41f182fd63040 and accepted main at bfcbe46672d630c101e170a28563511725c6e689. [Pending design](resumed-design.md) · [Pilot comparison](algorithmica-pilot.md) · [Qualification proposal](resumed-qualification.md)

Commission attachment SHA-256 is `2e88749fa4ff114a2d879125cb1ef3789ce0b5e3fcf2d8cf4e0177a4e95902df`. Its Human Approval II records “Construction approved. Let’s keep going with Algorithmica for the time being and refining.”

## A · Acquire a Document and retain its acknowledged capture

```text
procedure LoadAndRegisterResident(reserved slot, native source, fresh):
  [A1] if existing slot: follow existing pending join or resident proof
       borrow = closed wire for slot binding and activation unless fresh
  [A2] reply = await native source(slot.key, previousToken = borrow?.image.token)
       // Host still reads/digests and admits the profile and providers once.
       if proof-only and borrow matches owner/root/token and remains eligible:
           reply.bytes = borrow.exactWire
       else if proof-only:
           reply = await native source(slot.key)
  [A3] require live slot and activation
       admit browser wire, check owner/root, reconstruct fresh epoch
       release borrow; stage existing wire; issue independently eligible lease

procedure AcknowledgeSavedCapture(slot, bytes and checkpoint A, receipt):
  [A4] checkpoint A.acknowledge()
       if latest offer and same slot and activation:
           stage paid A with acknowledged token, owner and root
       // A later dirty B is not serialized for this offer.
  [A5] on last pin: publish closed eligibility, unlink slot and dispose writer
```

A stages paid wire in the bounded activation-scoped map while the writer is live. Only its final pin opens that entry to closed reuse. Slot identity and exact owner/root/token serve different proofs. The locator is the admitted relative binding within this Resolver. The candidate carries the owner and root and the returned proof must match them. Native index observation remains on the existing host path. Ordinary mismatch carries the body in the same response. A lost proof-only candidate can cost one extra full fetch. Node still performs exact I/O, digest and profile admission. The browser still parses and reconstructs. Save does zero additional I/O. It stages the exact acknowledged capture with no fresh file metadata claim, and known Save failure leaves no new eligible offer. The starting charges are at most 16 values, 16 MiB total, 2 MiB each, estimated at three bytes per UTF-16 code unit plus 256 bytes. Borrowed wire counts through browser admission or refusal. The cache releases eligibility on activation retirement, and stores no dormant writer. [Resolver acquisition and Save](../../chrysalis-i/application/resolver.mts#L237) · [Save acknowledgement](../../chrysalis-i/application/resolver.mts#L339) · [Wire lifetime and charge](../../chrysalis-i/application/closed-document-wire.mts) · [Host source](../../chrysalis-i/mutable/cabinet-service.mjs#L112) · [Shared acquisition](../../semantica/revisions/resident-gateways-symbiosis-i.xml#DocumentGatewaySharedAcquisition) · [Primacy of Local Persistence](../../constitution/principles.md#primacy-of-local-persistence)

## B · Read observed or current Entity evidence

```text
procedure ResolveReferences(targets, caller, evidence = current):
  [B1] ticket = await existing role admission; qualify local identities
       guard delivery under the caller, role cohort and activation
  [B2] hits = eligible canonical fields only when evidence is observed
       missing = requested identities without hits
       rows = await role-scoped retrieval(missing) when any are missing
  [B3] recheck every hit and unsettled delivery against known notices,
       continuity and superseding observations before return
       retain eligible positive observations; detach ordered typed results

on admitted ordered commit:
  [B4] evict affected field observation and invalidate matching assemblies
       publish notice to downstream observers
```

LER and the association SDK request observed display evidence. The existing default reference resolve, legacy resolve and exact inspection take their authoritative retrieval paths. A settled hit uses the existing role ticket, with no additional Graph data request. The browser stores only whole canonical Entity observations under independently equivalent standard read roles. There is no endpoint enrichment and no partial endpoint provenance is manufactured. A newer canonical observation replaces the old fields. Older observations cannot replace it, and same-revision field disagreement drops the retained observation. Known withdrawn or missing outcomes remove the positive without retention. Noncanonical GUID spelling follows its ordinary exact lookup. Charge at most 1,024 entries or 2 MiB estimated field encoding plus per-entry charge, with demand recency eviction and 100 IDs per physical batch. Known gaps, observed failures and transport/activation withdrawal discard eligibility. The host's durable commit can precede notice arrival. No wall-clock expiry, polling or age-based currency is used. [Ticket admission](../../chrysalis-i/mutable/persistent-knowledge.mjs#L51) · [Observed fields and assemblies](../../chrysalis-i/mutable/graph-gateway.mjs#L70) · [Notice ordering](../../chrysalis-i/mutable/graph-gateway.mjs#L143) · [Field ownership](../../chrysalis-i/mutable/entity-observations.mjs) · [Accepted cache coherence](../../semantica/revisions/resident-gateways-symbiosis-i.xml#GatewayKnowledgeCacheCoherence) · [Semantic Non-Entailment](../../constitution/principles.md#semantic-non-entailment)

## C1 · Read associated Entities through the SDK

```text
procedure ReadAssociatedEntities(Instrument context, admitted route,
                                 qualified Document, live or saved, cursor):
  [C1] borrow Document source and Graph ticket independently
  [C2] if live: check existing writer; read its SDK reference headers
       else: await SQLite owner-property page at eligible indexed generation
       if unavailable or stale: return source outcome
  [C3] interpret and deduplicate references within page
       fields = await ResolveReferences(targets, observed) when nonempty
  [C4] fence grant, route and the original live epoch/revision or saved token
       return source coverage, scoped cursor and per-target Graph outcomes
```

An Instrument that already holds the Document route calls the function from the existing Document access package. It needs its own Graph reader. Live access borrows only an existing exact resident; a live miss returns unavailable. Existing typed enumeration is explicit demand. A live cursor uses an offset across registered type headers at one epoch and revision. Saved access performs one owner/property-key range read in a SQLite snapshot. It considers at most 100 rows, including one lookahead when the page continues, and interprets only Entity-reference values. Empty results can still carry a continuation. A requested generation mismatch or known pending publication with an indexed head returns stale. After a Graph wait, the saved path rechecks the head only and the live path compares the owner revision without enumerating headers. The original membership can become ineligible while independent observed fields remain useful elsewhere. The saved-coverage locator now separates reverse Entity discovery from the exact Block generation gate and the new addressed page. [SDK entry](../../chrysalis-i/mutable/document-gateway.mts#L166) · [Route and live SDK](../../chrysalis-i/mutable/resources.mts#L480) · [Reverse discovery](../../chrysalis-i/host/native-corpus.mjs#L443) · [Addressed saved page](../../chrysalis-i/host/native-corpus.mjs#L464) · [Saved generation contract](../../semantica/revisions/identity-realignment-ii.xml#VerifiedNativeSavedEdition)

C1 is demand-only. The existing typed SDK accessor materializes and sorts its whole collection, and the existing signals do not establish both eligible authoring and safe spare browser/host capacity. No code dispatches optional warming. The browser main thread still owns SDK traversal and renderer work. File reads and synchronous SQLite share the Node host, and the index Worker retains its existing purpose. These dependencies establish placement and ordering. No measured latency gain or physical concurrency is claimed. C2, D and the separate Explorer, restore and Save notice changes remain at their existing gates. [Typed header cost](../../chrysalis-i/core/standoff.ts#L291) · [Temporal Economy](../../ontology/temporal-flow.md#principle-of-temporal-economy) · [Deferred outcomes](../../semantica/deferred.md#dw-048-restore-explorer-independence)

## Legibility and method

The proof-only late fallback and the mixed hit/miss fence are visible as separate branches. The narrower callable operations each identify the owner and representation without naming new foundational concepts. No new editor callback, layout read, typing scan, snapshot or repository validation runs on input. Readable source boundaries are the checked wire reply, confirmed capture, ticket acquisition, notice admission, saved head and post-Graph recheck. The Algorithmica expressions replace sequential prose here. Prose carries the charge assumptions, observed-versus-current contract, and readiness justification with less repetition. The documentary approval record and pilot remain traceable at their original commits.

## Glossary

- [Binding](../../ontology/glossary.md#term-binding) — Admitted filename association and acknowledgement token.
- [Epoch](../../ontology/glossary.md#term-epoch) — Lifetime of one live writer reconstruction.
- [Qualified identity](../../ontology/glossary.md#term-qualified-identity) — Graph Cabinet, family and GUID.
- [Standoff property](../../ontology/glossary.md#concept-standoff-property) — Authored mark. Saved cursors count records in persistent property-key order within one Document generation.
