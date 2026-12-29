# C1 · contextual membership of the same native Gloss

**Installed facts.** [media/convert.mjs 528–543](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/media/convert.mjs#L528-L543) composes [extensions/gloss.mts 16–64](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/extensions/gloss.mts#L16-L64) through [extensions/document-members.mts 20–75](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/extensions/document-members.mts#L20-L75) and binds the actual installed definitions in [core/local-references.ts 20–65](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/local-references.ts#L20-L65). The [ownership helper](../../chrysalis-i/extensions/topology.ts) supplies the default end counts.

| Participant | Declared obligation |
|---|---|
| core/document@1 | owner.root, document, composition.host, visual.surface, text.composite. Ordinary owned content minimum 1 in this profile. Additional movable gloss/items@1 subject accepts 0..many peers carrying gloss/container@1. |
| gloss/container@1 | Own key, composition.host, text.composite, visual.surface. Empty settings only. Owned gloss/items@1 object requires exactly 1 document peer. No document.content capability or content object end. |
| G.content | Movable owned subject 0..many document.content children, sequence navigation. Native Text and Container have compatible owned object ends 0..1. An empty Gloss is structurally valid given its other obligations. |
| gloss/type@1 | Non-inherited entity descriptor in its own group on G. Absent or well-formed nonblank free string. No closed vocabulary. |
| gloss/use@1 | Document-owned first range targeting the received member ID. End inclusion false at both ends, coverReplacement, removeSegment, retireProperty on final loss. firstRange, wholeUse and confirmedClosure are extension choices. |

**Observation at the B tree.** A disposable in-memory read of mediaServices and memberRule reported these role counts. createIndependentGraph on G and one Text in content refused “Unsupported independent composition participant”. With the same Text under core/container@1 it admitted. The blanket refusal at [core/independent-graph.ts 66–98](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/independent-graph.ts#L66-L98) protects against admitting a member without its mandatory Document peer. Removing that line alone still fails the ordinary minimum in [core/graph.ts 105–163](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/graph.ts#L105-L163). The existing capability says what can host children. It says nothing about when a resident end applies.

## Approved narrow declaration

~~~algorithmica
Contribution for G
  add optional independentRoot eligibility to this exact bilateral membership rule
  default absent, no inheritance through a capability or display root
  validated once by composeDocument and frozen with bindMemberRule
  require one exact subject on registered Document and paired owned object on receiver
  refuse conflicting, unpaired, ambiguous or restore-only declaration
  carry the actual installed rule and exact endpoint identities, no caller override
  current profile excludes members requiring external references in independent mode

applicableEnds(node, internalContext)
  start with every registered end and its original minimum and maximum
  resident -> return all ends, require actual registered Document peer for member
  independent graph + registered member
    require eligible declaration and exact designated root node, no parent
    require corresponding resident object count zero and no such edge
    exclude just this exact object end from the required minimum test
  all other nodes -> unchanged obligations
  missing or ambiguous context -> refuse any requested exemption
  never infer the exception from ID, absence of parent, modal or displayed subtree
~~~

The opt-in belongs on the existing extension contribution and bound MembershipRule. No new public context flag, general SDK role model, satellite registry or Foundation key. Keep singleton admission and adoption unchanged. A second type conflicts with typology, a dummy Document fabricates authority, and min=0 would admit broken residents. Merely recognizing composition.host would also exempt unrelated types.

## One proof at each admission boundary

~~~algorithmica
cold independent
  privately allocate candidate designated by seed.root in this live issuer
  delay member exclusion only for the explicitly eligible candidate
  resolve actual installed ends on every edge, then apply applicableEnds to final nodes
  require parentless iff designated, other members on one owned path, acyclic
  counts, exact peers, required data, references and profile must all pass
  bind B writer and publish once, else discard privately
hot independent
  stage final touched links, counts and ancestors with immutable original designation
  apply same function to touched nodes including G when its content changes
  reject second member, root movement or retirement and foreign or expired addresses
  reject new unsupported references, no partial install or history
resident cold, hot, receiving and reopen
  derive context from actual owner, never carry source eligibility to receiver
  require matching paired ends on placement and full resident cardinality
  prove final paths, exact local identities, reference endpoints and required data
  prove the separate first-use intent only where that operation requires it
  report participant, role, required versus actual count or missing capability
  ordinary refusal -> zero destination effects
~~~

Cold pair and resident record checks run at [core/graph.ts 139–163](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/graph.ts#L139-L163) and [core/graph.ts 510–525](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/graph.ts#L510-L525). Shared placement uses [core/graph-node.ts 126–133](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/graph-node.ts#L126-L133), [core/structure.ts 121–228](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/structure.ts#L121-L228) and [core/ownership-move.ts 43–60](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/ownership-move.ts#L43-L60). Reuse [core/local-references.ts 81–101](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/local-references.ts#L81-L101) for actual pairs and resident local checks. For staged plans prove the final overlay under [core/local-references.ts 180–235](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/local-references.ts#L180-L235) before installing, never query the old links as a substitute. Preserve active issuer proof from [core/independent-graph.ts 98–179](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/independent-graph.ts#L98-L179).

## Cold, hot and receiving discriminators

| Candidate | Required result |
|---|---|
| K empty or nested, Text root, vocabulary without Gloss | Unchanged B authoring, one writer, no file. |
| G declared, independent, empty or with nested legal content | No resident edge. One writer. Remove the last eligible leaf lawfully, Undo restores it. |
| G unqualified, nested under K, or falsely called independent by a view | Refuse. K.content lacks a compatible G object end. A viewport supplies no admission. |
| Resident G missing edge, wrong owner, foreign peer, wrong role, second parent or duplicate | Cold and staged hot refusal. Include translated receiver and reopen. The resident displayed alone with the exact parent outside the view remains valid. |
| Inherent required child missing on a test-only host with minimum 1 | Cold and hot refusal even at designated root. Do not invent this minimum for G. |
| Unrelated reference-capable contribution with mandatory owner or typed peer, no first-use choice | No waiver without opt-in. Missing inherent peer still refuses with opt-in. Ordinary creation without a use remains possible where its own resident law allows. No product registration. |
| Matching ID in other graph, forged copy, old activation or revoked borrow | Fail before effects. Undo of removal requires fresh access to the same individual. |

## Glossary

A [role](../../ontology/glossary.md#term-role) declares a relationship end. [Order](../../ontology/glossary.md#term-order) belongs to a parent and role. [Block](../../ontology/glossary.md#concept-block) denotes the individual.
