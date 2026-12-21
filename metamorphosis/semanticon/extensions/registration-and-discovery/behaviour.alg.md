# Extension registration and discovery · Algorithmica

[Intent](intent.md) · [Contract](contract.xml) · [Scenarios](scenarios.md). This exposition preserves current source-derived operations and their authorial responsibilities.

## Owner, inputs and outputs

The composing registry owns installed definitions. A provider supplies a batch of definitions and associated data or policy functions, including exact key/version, capabilities, named endpoints and value/anchor policy. The detached description returned to a reader is a snapshot of installed Block metadata with endpoint name, end, kind, peer and minimum/maximum count (unbounded maximum has explicit representation). Its lifetime is independent of subsequent registration. Provider callbacks retain their own intended roles. Native individual and owner admission occur elsewhere.

~~~algorithmica
Install offered batch under composing authority
  read offered definitions and policy data
  capture detached values; retain applicable callback identities
  validate key, role/capability shape, policy and defaults
  after provider reads, check every captured key against live keys and all other batch keys
  if a key conflicts or definition is invalid: refuse the offered batch
  publish the admitted batch into installed vocabulary
  grant no native instance or writer solely through registration

Read installed typologies on explicit eligible request
  obtain current admitted Block definitions
  return detached exact descriptions of keys, capabilities and endpoints
  preserve prior snapshots as independent data
  no provider handler execution, instance construction or acquisition

Consume declared vocabulary
  through eligible independent participant port, find exact installed type
  supply registered policy to actual native owner admission
  check current target, authority and applicable policy at operation boundary
  retain existing authored information independently of visual interpretation
~~~

The final collision check follows provider reads because a nested independent registration can succeed before the outer attempt publishes. If it takes a conflicting key, the outer batch refuses and the nested admitted definition survives. Success or refusal concerns that batch; the sequence of trusted installer calls has its separate boundaries. Current E08–E11 implements maps and a capture/freeze process with final staged reservation; E12/E13 lends a physically narrowed lookup facade. Versioned alias handling in E02/E03 is explicit provider compatibility. The current metadata snapshot sorts exact keys and expresses Infinity as null. Equivalent mechanisms retain detached exact meaning, actual final eligibility and independent privileges.

## Independent visual contribution

Admit registered rendering under actual visual-owner scope; resolve current native header or Block type for the eligible occurrence; apply only its applicable visual effect. If the mark remains valid but no renderer is present, preserve native meaning and allow the presentation to omit or report unavailable visual interpretation. Unknown required semantic type follows checked native refusal. Withdrawal of a visual provider removes its current effects and dependent work under ordinary occurrence authority. Actual preview or local reflow is private presentation; an authored change enters its owner through applicable native admission, history and Save. See [projection](../../presentation/occurrences-and-projection/behaviour.alg.md) and [Instrument lifecycle](../../instruments/context-and-lifecycle/behaviour.alg.md).

Explicit capture costs the offered definitions, role counts, declared values and policy evaluation. Describing installed Block types costs the installed metadata and its current sorting policy. Local native edits consult valid installed policies and affected records; no unconditional metadata enumeration, broad native scan or reconstruction follows a view's changed interpretation. Actual historical E/Capabilities witnesses are scoped in [scenarios](scenarios.md).

## Glossary

- [Registration](../../../ontology/glossary.md#term-registration) — Declaration admission under the composing registry.
- [Typology](../../../ontology/glossary.md#term-typology) — Exact installed type metadata and definitions.
- [Role](../../../ontology/glossary.md#term-role) — Named constrained relationship endpoint.
