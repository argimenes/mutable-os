# Document Caching and Semantic Prefetch I · construction record

**TO-BE · Human Approval II, 17 December 2026.** DOCUMENT-CACHING-SEMANTIC-PREFETCH-I-002 authorizes A, B and C1. It permits ordinary construction checks and reserves formal qualification. The pilot at a1a1d63959495fc0996549399dc0fc99b44b2b87 descends from the resumed design at 0b5a9872db1a98f84678a5d0d7b41f182fd63040 and accepted main at bfcbe46672d630c101e170a28563511725c6e689. [Pending design](resumed-design.md) · [Pilot comparison](algorithmica-pilot.md) · [Qualification proposal](resumed-qualification.md)

Commission attachment SHA-256 is `2e88749fa4ff114a2d879125cb1ef3789ce0b5e3fcf2d8cf4e0177a4e95902df`. Its Human Approval II records “Construction approved. Let’s keep going with Algorithmica for the time being and refining.”

## Approved algorithms

```text
[A1] Resolver.admittedOpen(route, caller):
       if existingSlot: join or verify live binding under existing authority
       candidate = borrowClosedWire(route) unless explicit fresh acquisition
       response = await checkedNativeSource(route, candidate.token)
       if retired: refuse
       if response.provesExactWire and candidate lost eligibility:
           response = await ordinaryCheckedSource(route)
       admit current reply or eligible retained wire; reconstruct fresh epoch

[A2] Resolver.acknowledgeSave(capture A, actual receipt):
       acknowledge A through conditional binding
       stage paid exact A as proof-pending; keep newer edits dirty
       offer only under bounded activation residency and final writer release

[B1] GraphGateway.resolve(targets, caller, evidencePolicy):
       ticket = await admitOrdinaryTicket(caller)
       hits, gaps = eligibleFields(targets, ticket, evidencePolicy)
       rows = await currentRoleCohort(gaps) if gaps
       fence hits and rows against accepted notices and caller lifetime
       admit positive canonical revision observations; detach own ordered result
[B2] on accepted notice: retire affected fields and assemblies before observers

[C1] Participant.readAssociatedEntities(admitted route, Graph reader, scope, cursor):
       page = live SDK type headers at current source observation
              or indexed owner/property rows at exact eligible saved generation
       fields = await Graph reader for distinct page targets
       return page only if its own source authority and observation still hold
[C2] offer only when existing signals prove bounded input, authoring readiness
     and resource opportunity; otherwise use ordinary demand
```

A owns volatile wire under Cabinet activation. Bound retention at 16 entries, 16 MiB estimated total and 2 MiB per entry. Borrowed wire stays charged until settlement. Closed hits retain one host read, digest and profile admission and one browser admission and reconstruction. A late unusable proof may require one ordinary fetch. Save offers only the existing capture and receipt, with zero added I/O. [Shared acquisition](../../semantica/revisions/resident-gateways-symbiosis-i.xml#DocumentGatewaySharedAcquisition) · [Local persistence](../../constitution/principles.md#primacy-of-local-persistence)

B owns one volatile positive map per Graph activation, capped at 1,024 entries or 2 MiB estimated charge. Demand recency drives eviction. Passage of time has no eligibility or retrieval consequence. Borrowed roles require actual lazy ticket admission before a hit. Cache coverage describes observed Entity fields only. Exact canonical demand uses current authority. Existing ordered notices invalidate before observer publication. Connection/store continuity matters independently of the age of an observation, and delivered notices cannot prove instantaneous canonical currency. Physical batches stay at 100. [Cache coherence](../../semantica/revisions/resident-gateways-symbiosis-i.xml#GatewayKnowledgeCacheCoherence) · [Semantic Non-Entailment](../../constitution/principles.md#semantic-non-entailment)

C1 uses independently admitted Document and Graph authority. For saved membership, reverse Entity discovery illustrates known-gap handling and exact Block retrieval illustrates the generation gate. The addressed owner/property page is new at that same native index boundary. A page has at most 100 properties. Live SDK typed enumeration materializes a whole type and remains explicit demand work. The optional ceilings remain limits (512 distinct keys, 16 summaries or 256 KiB, with offers of up to 64 IDs and 32 per batch, one running and one waiting). Browser input and rendering and Node SQLite share their respective turns. Use demand-only where scoped existing signals cannot establish safe opportunity. C2 Core observer and D Workspace hints remain deferred. [Saved index gates](../../chrysalis-i/host/native-corpus.mjs#L443) · [Exact Block generation](../../chrysalis-i/host/native-corpus.mjs#L460) · [Temporal Economy](../../ontology/temporal-flow.md#principle-of-temporal-economy)

## Glossary

- [Binding](../../ontology/glossary.md#term-binding) — Admitted filename association and acknowledgement token.
- [Epoch](../../ontology/glossary.md#term-epoch) — Lifetime of one live writer reconstruction.
- [Qualified identity](../../ontology/glossary.md#term-qualified-identity) — Graph Cabinet, family and GUID.
- [Standoff property](../../ontology/glossary.md#concept-standoff-property) — Authored mark. Saved cursors count records in persistent property-key order within one Document generation.
