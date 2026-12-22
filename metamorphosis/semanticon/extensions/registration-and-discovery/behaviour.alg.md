# Extension registration and discovery · Algorithmica

[Intent](intent.md) · [Contract](contract.xml) · [Scenarios](scenarios.md). Extensibility starts with a provider's declared meaning, proceeds through actual installation and detached discovery, and becomes authored content only through native admission. Pseudo-TypeScript names express existing semantic relationships and delegated responsibilities; they do not specify an executable API.

## Owner, inputs and outputs

~~~algorithmica
export opaque type ExactTypeKey   // actual versioned installed type identifier
type Maximum = number | "unbounded"

export type RoleEndpoint = {
  name: string
  end: "subject" | "object"
  kind: "owned" | "reference"
  peer: string                 // capability required at opposite endpoint
  min: number
  max: Maximum
}

opaque type CapturedBlockPolicy

export type InstalledBlockDefinition = {
  key: ExactTypeKey
  capabilities: Collection<string>
  roles: Collection<RoleEndpoint>
  policy: CapturedBlockPolicy
}

type BlockDescription = {
  key: ExactTypeKey
  capabilities: Collection<string>
  roles: Collection<RoleEndpoint>
}
~~~

The extension/provider owns declared intention and its applicable policy functions; the composing Registry admits exact installed vocabulary. Collection denotes existing metadata relationships, with concrete ordering/representation left to the governing contract. Block types declare actual peer/bounds and data, creation or other applicable policies; semantic Property/annotation types have their separately applicable value/anchor policies. Captured callbacks retain the provider's intended roles. A detached description includes exact installed Block semantics at capture time and has a data lifetime independent of later registration, unlike the installed definition or actual individually admitted native Block and its access. The versioned key is the exact installed identifier. The generic core interprets registered constraints and invokes admitted policies under their respective contracts; extension-specific operation meaning stays with its provider.

~~~algorithmica
operation installOfferedBatch(offeredDefinitions, composingAuthority)
  read offered definitions and policy data
  capture detached immutable values and applicable callback identities
  validate key, role/capability shape, policy and defaults
  AFTER provider reads:
    reserve every captured key against live installed keys and all other batch keys
    refuse the offered batch on conflict or invalid definition
  publish admitted batch in installed vocabulary under composing authority

operation describeInstalledBlockTypes(eligibleReader): Collection<BlockDescription>
  obtain current admitted Block definitions
  detach exact descriptions of keys, capabilities and endpoints
  preserve earlier snapshots as independent data
  no provider handler execution, native seed/construction or acquisition

opaque type EligibleVocabularyPort
export abstract operation lookupInstalledBlockType(port: EligibleVocabularyPort,
                                                    key: ExactTypeKey):
    InstalledBlockDefinition | "unavailable"
  find exact installed type through actual eligible independent participant port
  provide registered policy to actual native owner admission
  native owner checks current operation, target, authority and applicable policy
~~~

[PreAdmissionBlockTypologyDiscovery](contract.xml#PreAdmissionBlockTypologyDiscovery) establishes metadata-before-admission. Actual native creation or mutation independently requires the receiving owner and permitted roles; a metadata description, even if correct, has no native writer or acquisition grant. A definition's metadata read does not invoke a creation handler.

**Current materialisation.** E08–E11 in the [I-013 source table](../../../verification/exegesis-i/extensions-instruments-block-typology/selected-source-references.tsv) trace capture/freeze, staged maps and final reservation in [Registry](../../../chrysalis-i/core/registry.ts). The final live-key and intra-batch collision check follows provider reads. During those reads a nested independent registration can successfully install a conflicting key; refuse only the outer offered batch and preserve the nested admitted definition. Refusal is batch-local; independent installer effects survive. E12/E13 physically narrow the vocabulary facade; E02/E03 explicit versioned aliases preserve provider compatibility. Current detached metadata sorts exact keys and represents an unbounded maximum (Infinity in installed Role) as null. The conceptual Maximum above names the meaning, not the actual encoded field.

## Independent visual contribution

~~~algorithmica
import { OccurrenceScope } from "../../presentation/occurrences-and-projection/behaviour.alg.md"
~~~

Admit a separate visual provider under actual visual-owner scope and interpret the current authored type or mark in its eligible OccurrenceScope. Valid native authored meaning survives missing renderer and can be omitted or reported visually unavailable. Unknown required semantic type follows checked native refusal. Visual-provider withdrawal removes only relevant effects and dependent work; registered rendering does not confer native mutation. Private preview and local reflow retain their occurrence scope; explicit authored change goes through native owner, history and Save. Reuse [projection](../../presentation/occurrences-and-projection/behaviour.alg.md) and [Instrument lifecycle](../../instruments/context-and-lifecycle/behaviour.alg.md); E04/E33/E34 keep independent visual registration and interpretation.

Explicit install capture costs offered definitions, role counts, declared values and actual policy evaluation; description costs installed metadata enumerated and current sorting. A local edit consults applicable installed policies and affected records. Unrelated visual changes do not demand broad metadata enumeration, native scan or reconstruction. The [discriminating discovery and rendering scenarios](scenarios.md) and original E/Capabilities source/evidence preserve prior scopes.

## Glossary

- [Registration](../../../ontology/glossary.md#term-registration) — Declaration admission under composing authority.
- [Typology](../../../ontology/glossary.md#term-typology) — Exact installed type metadata and definitions.
- [Role](../../../ontology/glossary.md#term-role) — Named constrained relationship endpoint.
