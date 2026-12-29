# Block enumeration independence

## TO-BE · authored order

~~~algorithmica
given a valid native image and a permutation of its Block records only
  preserve all identities, data, endpoint direction, roles, ranks and attributes
  preserve text, Standoff order, affinity, descriptors and every other record
  admit by identity, resolve relationships after all participants are available
  compare principal reading, children, satellite reach and reference targets
  compare policy entry, navigation, copy closure, layout and reopened meaning
  require semantic equivalence, permit incidental enumeration and byte differences
  change actual ordered membership instead -> affected projections follow that change
  never derive the default principal target from the first eligible array row
~~~

## AS-IS · six-Block discriminator

D abbreviates the constituting GUID. A, B and C are principal Texts. D owns G in its Gloss role. G owns T. One use on A targets G. Only the last row exchanges the authored ranks of A and C.

| Block enumeration | Principal ranks in reading order | Navigation entry D / G | Cold Text hint | Reopened order / hint |
|---|---|---|---|---|
| D A B C G T | A B C | A / T | A | ABC / A |
| T C G B D A | A B C | A / T | C | ABC / C |
| D A B C G T | C B A | C / T | A | CBA / A |

[Observation and method](observations.md#permutation) · [Order contract](../../semanticon/blocks/typology-and-composition/behaviour.alg.md) · [MI-006 clarification](../anamnesis-i/mi-006-clarification.smp)

| Dependency | Classification and consequence |
|---|---|
| [Wire](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/wire.mts#L37-L106) and [profile](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/profile.mts#L127-L154) | Semantic rank within subject and role. Duplicate wire ranks in that group refuse. Other groups may reuse numbers. Standoff compatibility defaults and ties are separate. |
| [Decode](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/document.mts#L80-L130) and [forest](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/core/graph.ts#L395-L415) | Identity lookup plus ranked relationships. Children can precede parents. No inferred adjacency. |
| [Initial Text](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/document.mts#L175-L189) and [lease](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/lease.mts#L89-L101) | Incidental enumeration leaks into an observable hint. The scan rejects supplementary ancestors but stops at the first remaining Text. Retirement can invalidate that load-time suggestion. |
| [Resolver](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/resolver.mts#L543-L556), [Flint](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/mutable/providers/flint.mts#L107-L120), [Folio](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/mutable/providers/folio-spread.mjs#L440-L460), [CLI](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/media/cli.mjs#L55-L62) | Open normally targets the root. Active Flint selection takes precedence over its history fallback. Folio consults the hint for commands and the CLI for firstText. No observed caret jump, incorrect Undo or altered frame is claimed. |
| [Traversal](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/extensions/edition.mts#L197-L213), [navigation](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/navigation.ts#L116-L145), [placement](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/core/structure.ts#L73-L114) | Semantic role policy, direct child traversal and zero-based destination index after detachment. Explicit focus overrides are independent presentation choices. |
| [Folio](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/extensions/folio-profile.mjs#L58-L169) | Stored traversal sorts owned ranks. Live traversal follows targets. Frames name actual Blocks and use authored page and placement order. Supplementary ancestry disqualifies frame targets. The small graphs tested the adapters, not page layout. |
| [Enumeration](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/core/graph.ts#L573-L587), [Save](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/document.mts#L214-L267), [membership projection](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/application/document.mts#L279-L346) | Representational slots survive replay. Save retains surviving wire order, appends new records and projects current relations. Unchanged sibling order retains ranks. No canonical Block sort. |
| [Copy](https://github.com/argimenes/mutable-os/blob/f93aacb45c0cfdab482a8a1e437c61fb04c76c30/metamorphosis/chrysalis-i/extensions/block-copy.mts#L40-L49) | Selected root and ordered content determine closure. The first creation seed is intentionally the selected copied root, unlike a first wire Block. |

## TRANSITION · proposed correction

~~~algorithmica
keep any lawful explicit target or application-selected focus
when a default principal Text hint is needed at cold admission
  follow eligible entry and reading policies from the constituting root
  skip supplementary branches and non-Text targets
  no eligible Text -> absent
  preserve current invalidation on retirement
~~~

Confirm entry semantics for non-linear or deliberately gated providers before adopting this proposal. The first focusable Block may be non-Text. A global sort, hard-coded depth-first rule or persisted rank index would not settle that decision.

## Glossary

[Order](../../ontology/glossary.md#term-order) is sibling position within a subject and role. An [owned edge](../../ontology/glossary.md#term-owned-edge) establishes parentage. A [role](../../ontology/glossary.md#term-role) governs participation.
