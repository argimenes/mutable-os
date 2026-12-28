# SatelliteBlock · approved meaning and proposed expression

[Human decision](commission.smp#Ontology) · [Foundations](../../ontology/domain-foundations.md#1-document-block-and-composition) · [Native feasibility](native.alg.md) · [Anchor labels](labels.alg.md)

## TO-BE · approved invariants

~~~algorithmica
purpose Keep authored content alive through changes of passage and presentation.
concept SatelliteBlock specialises Block in meaning
  associate an independently composed authored subgraph with a principal composition
  identity := (owning Document D, native Block ID)
  structural parent := actual admitted parent in D, possibly a Page or internal container
  no principal reading slot required, no obligatory authored Space or compass position
  default presentation may be separate, hidden or remote from any marked passage
  source associations := zero or more independently identified Properties in D
  deleting every association leaves the subgraph intact
  no superclass instance, alternate owner, second file, satellite key or parallel repository

concept GlossBlock specialises SatelliteBlock
  extension declares a concrete container of ordinary authored children
  recognise it from its Block typology alone
  allow an optional author-defined string as Gloss Type
  allow intellectual relationships under their own authorisation

concept NoteBlock specialises SatelliteBlock
  compose independent supplementary note content from ordinary children
  permit an authored orientation preference where appropriate
  leave intermediate hierarchy and existing Note registrations unchanged

invariant separate decisions
  purpose, parentage, association, intellectual relation, orientation, occurrence
    each changes only through its own applicable act
  source Segment, marker, ordinal, child text, display row and target have distinct identities
  an item outside principal traversal alone proves no SatelliteBlock semantics
~~~

## Five Whats

| What it is | What it does | What determines it | What it depends on | What it excludes |
|---|---|---|---|---|
| SatelliteBlock · abstract ancestor | Keeps associated composition independent | Authorial purpose and native identity | Admitted ownership in D | Mandatory commentary, text, source or separate Document |
| GlossBlock · concrete container | Holds an observation, question or interpretation | Extension typology and root ID | Child Blocks and optional author label | Special editor subclass, mandatory classification |
| NoteBlock · supplementary composition | Holds independently editable note material | Its own typology and ID | Native children and applicable Note rules | Edge slot, number or required association |
| Satellite Space · grouping | Presents related satellites together | View choice or deliberately authored membership | Host occurrence or actual owning container | Required stored space for every satellite |
| Inline reveal · occurrence | Opens the same target from a passage | Explicit activation of a use | Current permitted target and view | Scalar insertion or ephemeral authorship |
| Marginal presentation · contextual occurrence | Shows content alongside its principal | Identified passage or authored placement | Actual context and available layout | Compass side alone or implied retargeting |
| Gloss Type · author text | Names a chosen reading | Explicit wording | Optional root property in the candidate | Software registration, Entity or truth assertion |
| Source use · Standoff Property | Refers to one local root | Property ID with distinct part IDs | Eligible text and valid local target | Parentage, predicate or content copy |
| Intellectual link · authored directed relation | Relates independently identified peers | Own identity and explicit predicate | Admitted endpoints and permission | Inference, Cabinet Claim or permission grant |

## TRANSITION · two presentations of one thought

~~~algorithmica
given D owns G, G owns Text T, and independent uses A and B target G
  show G in a detached west space, reveal G through A and optionally beside B
  edit permitted T through any occurrence -> one change in that Open
  another independent Open keeps its current image
  dismiss west view -> release occurrence only
  detach A -> remove A only
  move G -> require an explicit legal structural act, preserve B's target
  delete B's wording -> G survives with no uses

given Note N in a deliberately authored Page space
  fix one point label, derive another, activate either to reveal N
  change layout temporarily -> no authored effect
  change an authored orientation -> ordinary property edit and history
  a narrow view may adapt without overwriting that preference
  deleting one label display leaves both uses and the Note
~~~

**Evidence and recommendation.** [Historical named slots](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/docs/development/LIMINAL_SPACES_INVESTIGATION.md#L5-L15) and [Note actions](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/docs/development/LIMINAL_SPACES_REFINEMENT_AND_QUALIFICATION_REPORT.md#L27-L44) support Document or Page contexts. [Current Ink](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/extensions/ink-repertoire.mts#L166-L183) gives Pages four edge roles. [Add Note](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/extensions/ink-repertoire-commands.mts#L179-L192) seeds an edge container and content or appends text. [Target selection](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/mutable/annotation-drawer/providers.mts#L16-L32) and [the picker](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/mutable/annotation-drawer/providers.mts#L106-L123) select eligible same-Page children, including Text and list items. The edge groups notes. Its identity cannot stand for every individual note.

A Note subtype would fit if all Glosses necessarily share a particular Note contract. An untyped Gloss used across Pages without any orientation is a counterexample to inheriting today's Note restrictions. **Recommend sibling meanings with shared compatible behaviours.** Keep the intermediate hierarchy open. Paratext describes a relationship to a work and comment describes one purpose. Neither covers every interactive or illustrative satellite.

Treat header, footer, left and right as placements unless a distinction survives relocation, such as a bibliographic note requiring a citation. For one independent Note, consider an optional Note property. For a deliberately grouped set, consider one authored space default. A view alone needs neither. If both later coexist, individual preference before space default is a proposal. Layout may adapt either. A west space can appear on a separate screen. An [authored margin](../../semanticon/blocks/typology-and-composition/marginality.md) retains its context even when stacked. No renaming, reparenting or conversion of Liminal Notes follows.

## Glossary

[Container](../../ontology/glossary.md#concept-container) holds admitted members. [Placement](../../ontology/glossary.md#term-placement) relates a constituent to context. [Occurrence](../../ontology/glossary.md#term-occurrence) is one mounted appearance. [Projection](../../ontology/glossary.md#term-projection) derives a view from its source.
