# Authorial Agency and source retirement

[Authority](authorial-agency.smp#Agency) · [Source mutation](authorial-agency.smp#SourceMutation) · [A2 admission, replay and Save](recovery.alg.md) · [D1](decisions.md). Outcomes bind this design. The joint retirement plan below is a **proposal** for [native authoring and history](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semanticon/editor/authoring-and-history/behaviour.alg.md#L59-L130) and [Standoff](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semanticon/editor/standoff/behaviour.alg.md). No new writer exists.

## What governs an edit

| Question | Boundary |
|---|---|
| What is protected? | The author’s ability to make, contradict, correct and revoke intellectual commitments, even provisionally. |
| What establishes the act? | Current deliberate intent over identified records within actual grants. Neither an inferred referent nor a diagnosis of error establishes intent. |
| What may change? | The named subject and its admitted consequences. Replacement, detach, delete source and delete target have different closures. |
| What can refuse? | Invalid native representation, incoherent history, malformed ownership, genuine reference obligations, missing authority or stale evidence. Doubt about truth carries no veto. |
| What stays outside? | Unrequested repairs, ontology decisions, AI access, external rights, unrelated Graph or Audit effects and a universal warning service. |

**Placement.** [Authorial Agency](../../constitution/principles.md#authorial-agency-over-semantic-infallibility) · [MI-010](../../semantica/misunderstandings.xml#MI-010). Propose a named principle beside [Policy Before Constraint](../../constitution/principles.md#policy-before-constraint). That principle locates policy. It still permits an operation to enforce a misguided truth test. [Plurality](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semanticon/editor/standoff/contract.xml#L7-L14) permits disagreement, [Semantic Non-Entailment](../../constitution/principles.md#semantic-non-entailment) separates the edit from inferred intentions and [Primacy](../../constitution/principles.md#primacy-of-local-persistence) protects eligible writes. Agency decides who may revise meaning *before* Save, including outside annotations. Proposed extent is Mutable authoring under existing authority, with no new permissions.

~~~algorithmica
purpose Keep intellectual decisions with the author.
operation admitAuthorialAction(owner, intent)
  establish explicit act, current owner instance, participants and applicable policies
  prepare only its native consequences with an exact inverse
  if evidence, authority, native integrity or history fails -> explain, refuse intact
  if disclosure offered -> describe consequences outside writer, honour cancellation
  if act requires confirmation -> bind it to this exact preview
  ignore predictions of intellectual error for admission and for selecting effects
  recheck under writer guard, install once, allow ordinary revision or revocation

purpose Edit wording without deciding what the author meant.
on ordinary native replace(block, [lo, hi), inserted)
  require editable current text and legal Block scalar gaps
  if native equal replacement -> retain revision and history
  let n = scalar count of inserted
  for each affected Gloss part under native rebasing
    existing point -> follow admitted affinity, including inside cut
    insertion or partial overlap or suffix -> native inclusion and translation
    positive extent fully consumed with n > 0 -> cover [lo, lo+n), same header and part
    positive extent fully consumed with n = 0 -> remove that part
  per affected use retire header only when no part survives
  preserve Gloss identities, wording and local links, publish with original text effect
~~~

**Witness A · correction MI-010.** [Prior D2](https://github.com/argimenes/mutable-os/blob/048f92e6001eb8aa1e20d3ac4a032b4a960aae07/metamorphosis/verification/gloss-mode-local-references-i/recovery.alg.md#L174) assigned truth maintenance to the editor. With “Leonardo’s master” on Verrocchio [0,10), replacing it with Botticelli [0,10) preserves the same use and part even if the claim now seems false. Equal length can leave coordinates unchanged despite a real edit. Undo restores Verrocchio. A malformed parent or denied authorisation still fails. Reuse [ordinary replacement](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L786-L804), [point and range policy](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/ranges.ts#L30-L86) and [final removal](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L529-L551). Do not extend ordinary equality to a composite operation that also adds meaning.

## Three effects through one writer

| Candidate | Closure the writer must prove | Effect and boundary |
|---|---|---|
| A2 create · compare DW-018 | One new typed member and first authorised attachment to existing text. Validate target in staged membership. | New descriptor and owned member plus independent use. [Seeds](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L714-L725) currently resolve only new text. |
| A2 delete target · compare DW-008 | Complete inbound uses across admitted types and all incident local edges in either direction at preview revision, even on unmounted sources. | Remove every targeting use in full, retire selected subgraph, apply confirmed R or U. Retain source wording. No permission to change other inbound contracts. |
| Delete source · below | Owned subtree and actual placements there, plus affected headers and surviving bindings. No search for all uses of each surviving thought. | Remove only retired loci. Independent Glosses and links survive even after the last use. Other supplementary constituents follow their actual ownership. |

A2 uses [one combined structural effect](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L742-L785), [SemanticPlan](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L161-L199) and [inverse](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document-edit.ts#L134-L180). [PropertySet](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L745-L773) alone cannot express any of these paired effects. Keep the two Note comparisons conditional on separate admission, point and ownership decisions.

~~~algorithmica
purpose Let a deliberate Block deletion remove its annotations without losing independent thoughts.
operation planSourceRetirement(owner, selected, intent)
  bind lease, issuer, revision, command, lifetime and exact selection
  prove current ownership, expand only actual retiring descendants, children first
  check surviving role counts, references, placements and protected types
  hits := union native query(block) for each retiring Text Block, including points
  check explicit type-specific retirement obligations before applying owner defaults
  group by owner and Property, deduplicate by Segment identity
  for each touched header resolve complete active parts at this revision
    lost := parts targeting retiring Blocks
    kept := parts minus lost
    require lost matches actual hits exactly
    Block-owned local -> require lawful owner closure, retain replay state with Block
    Document-owned with kept -> stage lost bindings and marks out, keep same header and kept IDs
    Document-owned with none -> apply registered final policy
      Gloss -> remove whole association
      permitted retirement -> remove header once
      conflicting retention or unknown policy -> identify type and rule for disposition
  collect affected IDs and former membership inputs for active observations
    absence of a label provider or observer cannot prevent this edit
  optionally disclose removed Blocks, parts and uses versus independent survivors
  cancel -> drop plan, no effect

operation commitSourceRetirement(plan)
  enter existing revision guard, recompute exact closure against live nodes and marks
  require equality with captured consequences, no hidden new participants
  stage structural retirement only against proof covering all retiring Document-owned parts
  if a conflicting type remains unresolved -> return exact conflict before any write
  combine detached relationship edit with one semantic patch for all affected headers
  prove no remaining live placement names a retired Block, no orphaned required header
  derive grants from removed nodes, changed parents, roles, headers and actual participants
    check every affected source and required peer, including surviving participants
    require read evidence for closure, no edit to an independent Gloss
  recheck last grant, provider generation, lease, command and lifetime before installation
  refusal -> discard, no publication, history or dirty change
  install once via A2, publish one coherent revision including removed identities
  Undo -> restore membership slots, text, descriptors, exact headers, bindings, ranks and gaps
  Redo -> replay same images under current replay authority, no new interpretation
  either direction -> reconcile affected readers once, Save remains manual
~~~

**Narrow Core and SDK notice.** [Graph today](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/graph.ts#L461-L482) vetoes *any* Document-owned hit during [retirement validation](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/structure.ts#L181-L218), before semantic preparation. Collect and verify the closure **before** this check, or defer that one check until the detached joint proof exists. Never skip it for a caller flag. Stage against still-active states. [Installation](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L1044-L1108) changes membership before applying participant images. Pin exact states through [history holds](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/structure.ts#L266-L315), apply removals without fresh active lookup and restore membership before restoring marks on Undo. Keep [inactive Block-local marks](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L267-L276) replayable until [final release](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L873-L886). Verify mixed inactive and surviving participants, inverse and [delivery](domains.alg.md) before adoption. Internal failure after a canonical write seals the owner. Observer failure invalidates its view only.

**Policy conflict.** [finalSegment = refuseRemoval](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/registration.ts#L146-L158) expressly protects a last part. Whole-Property removal is a different intent. Return the affected type for an explicit structural retirement exception or separately authorised relocation, with ordinary scalar policy unchanged. No automatic conversion to a point. No standing unlink prerequisite. A sole required content child also needs a valid surviving composition, for example an explicitly chosen replacement, before retirement. No new general rule for incoming or foreign references.

**Witness B.** In X put use P with part p and use Q with q1, with q2 in Y. Link the two target Glosses. Delete X in a valid two-child composition. P disappears, Q retains q2 by ID, both thoughts and link survive. Undo, Redo and saved reopen must agree with each installed image. Cancel and denial on the last participant each leave zero effects. Contrast a protected final part. Deleting just p’s text leaves X. Detaching P leaves its text. Only confirmed Delete Gloss removes the thought and invokes D1.

**Price.** Charge subtree, touched sibling lists, actual hits and their headers’ parts, grants, inverse images and affected readers. Keep replay holds only within native history. No target-wide scan for source loss, persistent tombstone, additional transport or ordinary typing work beyond native rebasing and demanded invalidation.

## Glossary

[Document](../../ontology/glossary.md#concept-document) owns the effect. A [Segment](../../ontology/glossary.md#term-segment) is one part of a [Property](../../ontology/glossary.md#term-property). A [gap](../../ontology/glossary.md#term-text-gap) counts preceding Unicode scalars in that Block at the given revision. A [role](../../ontology/glossary.md#term-role) constrains participation.
