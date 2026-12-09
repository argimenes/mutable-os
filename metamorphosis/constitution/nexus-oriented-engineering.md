---
id: NEXUS-ORIENTED-ENGINEERING
author: Human architect
---
# Nexus-Oriented Engineering

## A coding praxis for Mutable OS

Derived from the human architect's programming aphorisms of July 2021 and June 2024, and the engineering experience of the original Speedy editor.

### I. Architectural leverage

Identify the nexus points of a system: operations whose simplicity, correctness and performance exert disproportionate influence over surrounding code.

Devote particular architectural attention to these operations.

### II. Complexity relocation

Shift unnecessary complexity away from nexus points.

Do not require frequently executed operations to repeatedly compensate for deficiencies in the data structures they consume.

Relocate necessary complexity to clearly bounded operations where it can be understood, maintained and verified.

### III. Deterministic complexity

Prefer predictable, bounded and deliberately scheduled complexity to complexity that emerges unpredictably during execution.

Where computation is unavoidable, make its cost, timing and consequences intelligible.

### IV. Data structures as computational infrastructure

Design data structures not merely to represent information, but to facilitate the operations that will consume that information.

A successful data structure eliminates unnecessary future computation.

The smallest representation is not necessarily the most economical representation.

### V. Structural trust

Establish explicit invariants governing the integrity of data structures.

Assign responsibility for maintaining those invariants to authoritative mutation operations.

Allow internal consumers to rely upon established guarantees rather than repeatedly rediscovering or repairing them.

Validate untrusted inputs and protect mutation boundaries.

### VI. Coherence passes

Establish deliberate points in the execution pipeline at which structural integrity or derived state is brought into coherence.

A successful coherence pass simplifies subsequent execution.

Avoid exposing incomplete or stale state to consumers that require current, coherent information.

### VII. Strategic timing

Perform computation at the most economical point in its lifecycle.

Neither eager computation nor lazy computation is inherently preferable.

Choose timing according to correctness, reuse, locality and measured cost.

### VIII. Strategic measurement

Consolidate expensive measurement into coordinated passes where appropriate.

Avoid fragmented measurement and repeated interrogation of external systems or presentation structures.

Make the resulting information available to compatible consumers.

### IX. Strategic caching

Retain information whose anticipated reuse justifies its creation, memory and maintenance costs.

Associate cached information with clear ownership, validity conditions and invalidation semantics.

Prefer direct access to reliable cached information over repeated discovery.

### X. Locality and latent complexity

The cost of an operation should primarily reflect the material and capabilities actually involved.

Inactive features should impose negligible overhead upon unrelated operations.

Do not introduce speculative infrastructure without a demonstrated requirement.

### XI. Human legibility

The success of an architecture is reflected in the simplicity of its essential operations.

A developer should be able to understand a nexus point without navigating unnecessary layers of indirection.

Sophisticated capabilities should emerge from coherent data structures and the composition of understandable operations.

### XII. Empirical verification

Verify architectural claims through representative workloads, invariant testing and comparative measurement.

Distinguish historical experience, static analysis, expected behaviour and demonstrated performance.

Do not mistake theoretical sophistication for practical efficiency.

---

**The governing principle**

Arrange data, computation and responsibility so that the most consequential operations become the simplest.

Maintain the integrity of that arrangement through deliberate, predictable and economical work.

The purpose of architecture is to provide a smooth road for computation.

## Glossary

- [Nexus](../ontology/glossary.md#term-nexus) — An operation whose simplicity, correctness or cost disproportionately affects surrounding code.
- [Mutable](../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
- [Architectural layer](../ontology/glossary.md#term-architecture-layer) — A grouping of responsibilities behind an interface used by other code.
- [Bounded-work check](../ontology/glossary.md#term-bounded-work) — A check that measures the work caused by an operation as unrelated data grows.
- [Coherence cadence](../ontology/glossary.md#term-coherence) — The stage or frequency at which particular derived state must agree with its authority.
