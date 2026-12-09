---
id: FOUNDATIONAL-DATA-STRUCTURE-DESIGN
author: Human architect
---
# Project Metamorphosis

## Foundational Data Structure Design

The human architect wishes to establish foundational data structure design as an explicit architectural discipline within Metamorphosis.

This follows from the principles of Nexus-Oriented Engineering and the practical experience of the original Speedy editor.

### Governing principle

Design data structures not merely to represent information, but to eliminate unnecessary future computation and simplify the operations that consume them.

### Architectural distinctions

Distinguish:

- Ontological entities.
- Logical resource models.
- Resident data structures.
- Durable representations.
- Algorithms.
- Execution scheduling.
- Derived and cached information.

Do not assume that an ontological entity requires a corresponding runtime class or independent durable record.

### Operation-oriented design

Identify the principal nexus points before selecting foundational data structures.

For each significant structure, investigate:

- The operations it must facilitate.
- The information those operations require.
- The simplest arrangement of that information.
- Direct references and lookup requirements.
- Structural invariants.
- Ownership and lifetime.
- Mutation and maintenance costs.
- Strategic metadata caching.
- Measurement requirements.
- Invalidation conditions.
- Memory consumption.
- Serialisation requirements.
- Alternative representations.
- Historical implementation evidence.
- Representative verification workloads.

### Data Structure Passports

Introduce structured architectural records describing significant foundational data structures.

These should complement Architectural Entity Passports and Nexus Point Passports.

Record not only the proposed structure, but its operational justification and the computation it is intended to eliminate.

Do not introduce runtime classes merely to implement these architectural classifications.

### Structural trust and coherence

Identify the operations responsible for establishing and maintaining structural integrity.

Specify when consumers can trust the information provided by a structure.

Investigate coordinated coherence passes that simplify subsequent computation.

Avoid requiring every consumer to independently rediscover, validate or repair the same information.

### Architectural economy

Prefer simple structures where they adequately support representative workloads.

Use historical Speedy techniques as a baseline where relevant.

Do not introduce sophisticated indexing, tree structures, reactive mechanisms or caching layers merely because they are theoretically attractive.

Consider the complete lifecycle cost of each structure, including creation, maintenance, consumption and release.

### Cross-phase integration

Apply this discipline throughout the remaining Metamorphosis investigations.

Give particular attention in Phase VI to:

- Authoritative resident Block state.
- Accepted mutation descriptions.
- Occurrence registries.
- Scoped subscriber collections.
- History and inverse operations.
- Dirty-state tracking.
- Resource revisions.
- Reconciliation structures.

### Pre-implementation review

Before production implementation begins, conduct a consolidated review of Mutable's foundational data structures.

Identify unnecessary duplication, hidden maintenance costs, competing sources of authority and opportunities for simplification.

Establish which structures are approved, which remain provisional and which require empirical verification.

Maintain the resulting records within the Architecture Atlas.

No production implementation is authorised by this directive.

## Glossary

- [Nexus](../ontology/glossary.md#term-nexus) — An operation whose simplicity, correctness or cost disproportionately affects surrounding code.
- [Passport](../ontology/glossary.md#term-passport) — An architectural record of one concept or structure, naming its identity, authority, lifetime, collaborators and outstanding decisions.
- [Entity / Mention](../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Mutable](../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
- [Architectural layer](../ontology/glossary.md#term-architecture-layer) — A grouping of responsibilities behind an interface used by other code.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
