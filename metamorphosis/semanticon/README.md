# Semanticon · Mutable's Architectural Code

Semanticon is the living authoring home of Mutable's architectural meaning. It organises enduring capabilities, components and reusable modules so a developer can understand their responsibilities, computational requirements, relationships and available evidence before designing a realisation.

The long-term objective approved by the Human Architect is:

> The Semanticon should contain sufficient architectural meaning to permit an independent realisation of Mutable without dependence upon the incidental structure of its existing implementation.

The foreseeable materialisation is Mutable's current Node.js, TypeScript, SolidJS and Chrysalis stack. Distinguish architectural intent, consequential computational constraints and actual materialisation bindings where those distinctions help preserve behaviour. Independent reconstruction remains a review criterion and future investigation. It may require significant engineering and platform-specific choices.

## Begin with an enduring capability

| Architectural home | Status and current entrance |
| --- | --- |
| Persistence · Native Save | [Intent and shared dependencies](persistence/native-save/intent.md), [formal contract](persistence/native-save/contract.xml), [behaviour](persistence/native-save/behaviour.alg.md), [discriminating scenarios](persistence/native-save/scenarios.md). First accepted structural integration, with governing order of captures/replacements clarified in [I-002 acceptance](../verification/semanticon-integration-i/acceptance.md). Existing approved meanings preserved. |
| Persistence · Canonical Knowledge | [Intent](persistence/knowledge/intent.md), [contract](persistence/knowledge/contract.xml), [behaviour](persistence/knowledge/behaviour.alg.md), [scenarios](persistence/knowledge/scenarios.md). Accepted I-004 placement; existing canonical authority and scoped commitment. |
| Persistence · Saved-source index | [Intent](persistence/saved-source-index/intent.md), [contract](persistence/saved-source-index/contract.xml), [behaviour](persistence/saved-source-index/behaviour.alg.md), [scenarios](persistence/saved-source-index/scenarios.md). Accepted I-004 placement; complete verified saved generation, scoped publication and coverage. |
| Persistence · Cabinet storage | [Intent](persistence/cabinet-storage/intent.md), [contract](persistence/cabinet-storage/contract.xml), [behaviour](persistence/cabinet-storage/behaviour.alg.md), [scenarios](persistence/cabinet-storage/scenarios.md). Accepted I-004 placement; actual owner binding/admission and conditional recovery. |
| Applications · Application lifecycle | [Intent](applications/application-lifecycle/intent.md), [contract](applications/application-lifecycle/contract.xml), [behaviour](applications/application-lifecycle/behaviour.alg.md), [scenarios](applications/application-lifecycle/scenarios.md). Accepted I-006 placement; identity, meaningful state, current participation and closure. |
| Workspace · Resource routes | [Intent](workspace/resource-routes/intent.md), [contract](workspace/resource-routes/contract.xml), [behaviour](workspace/resource-routes/behaviour.alg.md), [scenarios](workspace/resource-routes/scenarios.md). Accepted I-006 placement; canonical membership, occupation, revalidation, admission and retirement. |
| Workspace · Arrangement | [Intent](workspace/arrangement/intent.md), [contract](workspace/arrangement/contract.xml), [behaviour](workspace/arrangement/behaviour.alg.md), [scenarios](workspace/arrangement/scenarios.md). Accepted I-006 placement; meaningful context, canonical restoration references and ordered independent receipts. |
| Editor · Text and coordinates | [Intent](editor/text-and-coordinates/intent.md), [contract](editor/text-and-coordinates/contract.xml), [behaviour](editor/text-and-coordinates/behaviour.alg.md), [scenarios](editor/text-and-coordinates/scenarios.md). I-007 structural review candidate; exact authored text, logical Cell and native coordinate continuity. |
| Editor · Standoff | [Intent](editor/standoff/intent.md), [contract](editor/standoff/contract.xml), [behaviour](editor/standoff/behaviour.alg.md), [scenarios](editor/standoff/scenarios.md). I-007 structural review candidate; qualified independent Property/Segment identities, anchors and policies. |
| Editor · Authoring and history | [Intent](editor/authoring-and-history/intent.md), [shared governing contracts](editor/authoring-and-history/contract.md), [behaviour](editor/authoring-and-history/behaviour.alg.md), [scenarios](editor/authoring-and-history/scenarios.md). I-007 structural review candidate; coherent source edit, replay, checkpoint and independent views. |

A module's directory gives an architectural authoring home. Ownership, composition, permissions, membership and lifetimes follow the existing semantic relations and domain contracts. A module may consume several independently governed capabilities. Follow those relationships to their authoritative homes.

The [conventions](conventions.md) describe the lightweight authoring and realisation method. The [Native Save integration review](../verification/semanticon-integration-i/integration-review.md) and [I-002 acceptance](../verification/semanticon-integration-i/acceptance.md) record the first structural transfer and ordering precision. The [I-003 review](../verification/semanticon-integration-i-003/integration-review.md) records the further transfers and bounded walkthroughs. [I-004 acceptance](../verification/semanticon-integration-i-003/acceptance.md) records independent review and the conditional predecessor clarification. The [I-006 acceptance](../verification/exegesis-i/persistence-recovery/acceptance.md) preserves confirmed persistence and recovery meaning. The [I-008 acceptance](../verification/exegesis-i/application-workspace-presentation/acceptance.md) records the approved host/Workspace authority and removal precision at verified accepted main `c9b83358f76d5aaf6d849d889b4917152b9bd0e4`. The [I-005 integration review](../verification/semanticon-integration-i-005/integration-review.md) records the three further structural homes reviewed and accepted in [Integration I-006](../verification/semanticon-integration-i-005/acceptance.md). Seven maintained capability homes now govern 27 transferred declarations.

## Shared architectural foundations

The [Exegesis I-010 acceptance](../verification/exegesis-i/editor-architecture/acceptance.md) preserves the approved Editor meaning and distinguishes source admission, resulting revision and actual captured revision in the saved-mention journey. The [Integration I-007 review](../verification/semanticon-integration-i-007/integration-review.md) proposes three further maintained homes. The candidate contains ten capability homes, with five additional declaration transfers and explicit shared governing links for native authoring and history. Independent review and Human Approval III govern their structural adoption.

- [Constitution](../constitution/principles.md), [Semantica lifecycle](../constitution/semantica.md) and [domain foundations](../ontology/domain-foundations.md) govern common meaning.
- The [ontology](../semantica/entities.xml), [assertion register](../semantica/assertions.xml), [scenarios](../semantica/scenarios.xml) and [relationships](../semantica/relationships.xml) connect authoritative definitions and consumers.
- The [adopted-source manifest](../semantica/register-sources.xml) selects each active declaration once. [Locations](../semantica/locations.xml) and [evidence](../semantica/evidence.xml) bind source and historical observations; [deferred work](../semantica/deferred.md) preserves pending obligations and scope.
- [Semanticate](../semanticate/README.md) conveys decisions, review requests and existing approval gates. [Atlas](../atlas/INDEX.md) offers architectural views with their own provenance.

These locations and capability folders constitute one architectural codebase. Formal declaration ownership follows manifest adoption. Historical files remain immutable witness sources. The derived inventories provide system-wide retrieval without maintaining separate competing declarations.

## Earlier authoring and experiments

This entry reconciles the earlier [Semanticon II entry](https://github.com/argimenes/mutable-os/blob/345410a91da67182234eaaaf89ff67ab6e26a2be/metamorphosis/semanticon/README.md), [architecture overview](https://github.com/argimenes/mutable-os/blob/345410a91da67182234eaaaf89ff67ab6e26a2be/metamorphosis/semanticon/architecture/overview.md), [coverage](https://github.com/argimenes/mutable-os/blob/345410a91da67182234eaaaf89ff67ab6e26a2be/metamorphosis/semanticon/architecture/coverage.md) and [regions](https://github.com/argimenes/mutable-os/blob/345410a91da67182234eaaaf89ff67ab6e26a2be/metamorphosis/semanticon/architecture/regions.json). Those navigation inventories and experimental intent retain their original baselines and adoption scope.

The earlier [Ephemeral Text Stream](https://github.com/argimenes/mutable-os/blob/345410a91da67182234eaaaf89ff67ab6e26a2be/metamorphosis/semanticon/editor/ephemeral-text-stream/intent.md), [Inline Scry II specimen](https://github.com/argimenes/mutable-os/blob/345410a91da67182234eaaaf89ff67ab6e26a2be/metamorphosis/semanticon/instruments/inline-scry/specimens/inline-scry-ii/brief.md) and [ELW II A experiment](https://github.com/argimenes/mutable-os/blob/f6296b33b1aef3e37370aa6045ffe470d7407b41/metamorphosis/semanticon/instruments/scry-window/specimens/elw-ii-a/walkthrough.md) remain separately governed on their original branches. Their intent and evidence await any separately authorised adoption.

The Human Architect endorsed capability-oriented homes such as editor, presentation, instruments, applications, gateways and persistence. Additional directories emerge as real architectural modules are integrated. See the I-003 integration assessment for the next proposed sequence.

## Glossary

- [Revision](../ontology/glossary.md#term-revision) — an identified architectural or authored state, pinned here to Git.
- [Capability](../ontology/glossary.md#term-capability) — an operation contract subject to applicable scope and authority.
- [Witness](../ontology/glossary.md#term-witness) — attributed observation at its actual revision.
