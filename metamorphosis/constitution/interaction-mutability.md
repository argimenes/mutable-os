---
id: INTERACTION-MUTABILITY
author: Human architect
---
# Metamorphosis — Interaction Mutability

## Input Gateways, Modes, Submodes and SDK Extensibility

The human architect wishes to recognise interaction mutability as a fundamental architectural dimension of Mutable OS.

Capabilities determine what a resource can do. Interaction modes establish the user's current operational intention. Input event gateways mediate the interpretation and delegation of input.

### Architectural investigation

Recover and extend the existing input event gateway, contextual interaction and capability contract investigations.

Distinguish:

- Physical input events.
- Native input behaviour.
- DOM focus.
- Logical interaction context.
- Input ownership.
- Logical selection.
- Mutation authority.
- Hierarchical modes and submodes.
- Orthogonal authoring modes.
- Temporary interaction state.
- Durable authored state.

### Mode architecture

Investigate both interpretive modes, which change the meaning of input, and augmenting modes, which modify the consequences of otherwise ordinary operations.

Use representative examples:

- Slash command mode.
- Bold and italic annotation extension.
- Explicit hyperlink extension.
- Scry search and entity-selection submodes.
- Specialist Block interaction.
- IME composition.
- Spatial manipulation.

Permit compatible authoring intentions to coexist.

Preserve enclosing interaction contexts when entering submodes, including logical source ranges, resource identities and intended operations.

Specify explicit policies for entry, exit, cancellation, suspension, resumption, invalidation and delegation.

### SDK extensibility

Investigate how developers can contribute input bindings, modes and submodes when defining new Block types, Standoff Property types, Block Property types and capability implementations.

Do not require changes to a universal keyboard handler whenever a new interaction capability is introduced.

Preserve distinct category-specific contracts while providing consistent developer-facing conventions.

### Nexus-Oriented Engineering

Treat input resolution and mode activation as candidate Nexus Points.

Investigate mode transitions as Coherence Cadences at which relevant capabilities, context references and input bindings can be resolved and retained.

Avoid repeating capability discovery, resource resolution and contextual validation unnecessarily on every input event.

Investigate economical foundational structures for hierarchical and orthogonal interaction state.

### Formal modelling

Consider David Harel's 1987 Statecharts formalism as a historical engineering foundation for hierarchical and concurrent behavioural modelling.

Do not assume that adopting statecharts for architectural specification requires implementing a general-purpose statechart engine.

### Constraints

Preserve native input behaviour and accessibility where appropriate.

Do not force ordinary typing through an elaborate global dispatcher.

Distinguish universal interaction contracts from centralised implementation.

Keep mode state scoped to the relevant interaction environment.

Do not confuse input ownership with permission to mutate a resource.

Integrate these findings into the Engineering Constitution, desktop interaction architecture, capability contracts, Data Structure Passports, Coherence Cadence inventory and prospective Mutable SDK.

No production implementation is authorised.

## Glossary

- [Nexus](../ontology/glossary.md#term-nexus) — An operation whose simplicity, correctness or cost disproportionately affects surrounding code.
- [Capability](../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
- [Command / Event](../ontology/glossary.md#concept-command) — A command requests an operation that an owner can refuse. An event reports input or something that occurred.
- [Standoff property](../ontology/glossary.md#concept-standoff-property) — Typed meaning, value and metadata attached to an extent or point.
- [Mutable](../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
