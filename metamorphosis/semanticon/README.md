# Semanticon · Mutable's Architectural Code

Semanticon is the living authoring home of Mutable's architectural meaning. It organises enduring capabilities, components and reusable modules so a developer can understand their responsibilities, computational requirements, relationships and available evidence before designing a realisation.

The long-term objective approved by the Human Architect is:

> The Semanticon should contain sufficient architectural meaning to permit an independent realisation of Mutable without dependence upon the incidental structure of its existing implementation.

The foreseeable materialisation is Mutable's current Node.js, TypeScript, SolidJS and Chrysalis stack. Distinguish architectural intent, consequential computational constraints and actual materialisation bindings where those distinctions help preserve behaviour. Independent reconstruction remains a review criterion and future investigation. It may require significant engineering and platform-specific choices.

## Begin with an enduring capability

| Architectural home | Status and current entrance |
| --- | --- |
| Persistence · Native Save | [Intent and shared dependencies](persistence/native-save/intent.md), [formal contract](persistence/native-save/contract.xml), [behaviour](persistence/native-save/behaviour.alg.md), [discriminating scenarios](persistence/native-save/scenarios.md). First accepted structural integration, with governing order of captures/replacements clarified in [I-002 acceptance](../verification/semanticon-integration-i/acceptance.md). Existing approved meanings preserved. |

The module's directory gives an architectural authoring home. Ownership, composition, permissions, membership and lifetimes follow the existing semantic relations and domain contracts. A module may consume several independently governed capabilities. Follow those relationships to their authoritative homes.

The [conventions](conventions.md) describe the lightweight authoring and realisation method. The [integration assessment](../verification/semanticon-integration-i/integration-review.md) records the structural transfer and practical walkthrough. The accepted post-I-005 baseline is `2941fdec10267c1e75cc52a7ee472ab2dbd40643`. [I-006 acceptance](../verification/exegesis-i/persistence-recovery/acceptance.md)

## Shared architectural foundations

- [Constitution](../constitution/principles.md), [Semantica lifecycle](../constitution/semantica.md) and [domain foundations](../ontology/domain-foundations.md) govern common meaning.
- The [ontology](../semantica/entities.xml), [assertion register](../semantica/assertions.xml), [scenarios](../semantica/scenarios.xml) and [relationships](../semantica/relationships.xml) connect authoritative definitions and consumers.
- The [adopted-source manifest](../semantica/register-sources.xml) selects each active declaration once. [Locations](../semantica/locations.xml) and [evidence](../semantica/evidence.xml) bind source and historical observations; [deferred work](../semantica/deferred.md) preserves pending obligations and scope.
- [Semanticate](../semanticate/README.md) conveys decisions, review requests and existing approval gates. [Atlas](../atlas/INDEX.md) offers architectural views with their own provenance.

These locations and capability folders constitute one architectural codebase. Formal declaration ownership follows manifest adoption. Historical files remain immutable witness sources. The derived inventories provide system-wide retrieval without maintaining separate competing declarations.

## Earlier authoring and experiments

This entry reconciles the earlier [Semanticon II entry](https://github.com/argimenes/mutable-os/blob/345410a91da67182234eaaaf89ff67ab6e26a2be/metamorphosis/semanticon/README.md), [architecture overview](https://github.com/argimenes/mutable-os/blob/345410a91da67182234eaaaf89ff67ab6e26a2be/metamorphosis/semanticon/architecture/overview.md), [coverage](https://github.com/argimenes/mutable-os/blob/345410a91da67182234eaaaf89ff67ab6e26a2be/metamorphosis/semanticon/architecture/coverage.md) and [regions](https://github.com/argimenes/mutable-os/blob/345410a91da67182234eaaaf89ff67ab6e26a2be/metamorphosis/semanticon/architecture/regions.json). Those navigation inventories and experimental intent retain their original baselines and adoption scope.

The earlier [Ephemeral Text Stream](https://github.com/argimenes/mutable-os/blob/345410a91da67182234eaaaf89ff67ab6e26a2be/metamorphosis/semanticon/editor/ephemeral-text-stream/intent.md), [Inline Scry II specimen](https://github.com/argimenes/mutable-os/blob/345410a91da67182234eaaaf89ff67ab6e26a2be/metamorphosis/semanticon/instruments/inline-scry/specimens/inline-scry-ii/brief.md) and [ELW II A experiment](https://github.com/argimenes/mutable-os/blob/f6296b33b1aef3e37370aa6045ffe470d7407b41/metamorphosis/semanticon/instruments/scry-window/specimens/elw-ii-a/walkthrough.md) remain separately governed on their original branches. Their intent and evidence await any separately authorised adoption.

The Human Architect endorsed capability-oriented homes such as editor, presentation, instruments, applications, gateways and persistence. Additional directories emerge as real architectural modules are integrated. See the integration assessment for the next proposed sequence.

## Glossary

- [Revision](../ontology/glossary.md#term-revision) — an identified architectural or authored state, pinned here to Git.
- [Capability](../ontology/glossary.md#term-capability) — an operation contract subject to applicable scope and authority.
- [Witness](../ontology/glossary.md#term-witness) — attributed observation at its actual revision.
