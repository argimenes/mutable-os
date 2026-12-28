# Authorial Agency and source retirement

[Authority](authorial-agency.smp#Agency) · [Source mutation](authorial-agency.smp#SourceMutation) · [A2 admission, replay and Save](recovery.alg.md) · [D1](decisions.md). Outcomes bind this design. [Approval II](approval-ii.smp#AgencyAndSource) settles effect and permission boundaries. The precise joint admission mechanism remains proposed for [native authoring and history](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semanticon/editor/authoring-and-history/behaviour.alg.md#L59-L130) and [Standoff](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semanticon/editor/standoff/behaviour.alg.md). No new writer exists.

## What governs an edit

| Question | Boundary |
|---|---|
| What is protected? | The author’s ability to make, contradict, correct and revoke intellectual commitments, even provisionally. |
| What establishes the act? | Current deliberate intent over identified records within actual grants. Neither an inferred referent nor a diagnosis of error establishes intent. |
| What may change? | The named subject and its admitted consequences. Replacement, detach, delete source and delete target have different closures. |
| What can refuse? | Invalid native representation, incoherent history, malformed ownership, genuine reference obligations, missing authority or stale evidence. Doubt about truth carries no veto. |
| What stays outside? | Unrequested repairs, ontology decisions, AI access, external rights, unrelated Graph or Audit effects and a universal warning service. |

**Placement.** [Authorial Agency](../../constitution/principles.md#authorial-agency-over-semantic-infallibility) · [MI-010](../../semantica/misunderstandings.xml#MI-010). The named principle sits beside [Policy Before Constraint](../../constitution/principles.md#policy-before-constraint). That principle locates policy. It still permits an operation to enforce a misguided truth test. [Plurality](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semanticon/editor/standoff/contract.xml#L7-L14) permits disagreement, [Semantic Non-Entailment](../../constitution/principles.md#semantic-non-entailment) separates the edit from inferred intentions and [Primacy](../../constitution/principles.md#primacy-of-local-persistence) protects eligible writes. Agency decides who may revise meaning *before* Save, including outside annotations. Scope is Mutable authoring under existing authority, with no new permissions.

~~~algorithmica
purpose Keep intellectual decisions with the author.
operation admitAuthorialAction(owner, intent)
  establish explicit act, current owner instance, participants and applicable policies
  prepare only its native consequences with an exact inverse
  structural integrity := valid identities, ownership, references and native representation
  operational integrity := actual authority, atomic installation and coherent replay
  intellectual correctness := the author's judgement, excluded from both admission tests
  if structural or operational proof fails -> explain exact cause, refuse intact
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
    pure insertion at p into [s,e)
      p <= s -> [s+n,e+n)
      s < p < e -> [s,e+n)
      p >= e -> [s,e)
    partial overlap or suffix -> native rebasing and translation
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
| A2 delete target · compare DW-008 | Complete inbound uses across admitted types and all incident local edges in either direction at preview revision, even on unmounted sources. | Remove every targeting use in full, retire selected subgraph, apply approved R including self-links once by edge ID. Retain source wording. No permission to change other inbound contracts. |
| Delete source · below | Owned subtree and actual placements there, plus affected headers and surviving bindings. No search for all uses of each surviving thought. | Remove only retired loci. Independent Glosses and links survive even after the last use. Other supplementary constituents follow their actual ownership. |

A2 uses [one combined structural effect](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L742-L785), [SemanticPlan](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L161-L199) and [inverse](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document-edit.ts#L134-L180). [PropertySet](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L745-L773) alone cannot express any of these paired effects. Keep the two Note comparisons conditional on separate admission, point and ownership decisions.

~~~algorithmica
purpose Let a deliberate Block deletion remove its annotations without losing independent thoughts.
operation planSourceRetirement(owner, selected, intent)
  bind lease, issuer, revision, command, lifetime and exact selection
  prove current ownership, expand only actual retiring descendants, children first
  check surviving role counts, references, placements and protected types
  if required principal composition fails
    sole required core/text@1 under Document content -> stage fresh empty sibling at zero
      new ID, no inherited marks, inverse restores old Block and removes successor
    otherwise use only an already admitted coherent consequence covered by the intent
    else return exact failed cardinality for narrow disposition, no implicit replacement
  hits := union native query(block) for each retiring Text Block, including points
  distinguish explicit structural retirement obligations from scalar editing rules
  check applicable type-specific retirement obligations before applying owner defaults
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
  checkRetirementAuthority(plan, current grants)
  recheck last grant, provider generation, lease, command and lifetime before installation
  refusal -> discard, no publication, history or dirty change
  install once via A2, publish one coherent revision including removed identities
  Undo -> restore membership slots, text, descriptors, exact headers, bindings, ranks and gaps
  Redo -> replay same images under current replay authority, no new interpretation
  either direction -> reconcile affected readers once, Save remains manual

purpose Charge authority to actual effects in both source and target retirement.
operation checkRetirementAuthority(plan, grants)
  Stage A joint commands -> structure on issuing root, edit on root and actual changes
    first use -> new member and captured source
    target -> selected member, incident members and every source losing bindings
    source -> retired subtree, changed parents and any required fresh successor
  derive under writer guard, finish with current lease and command revalidation
  derive actual mutations from detached before and after images under guard
  for each changed record, parent, role membership, header, binding and source
    require its applicable mutation grants including actual structural and root obligations
  for each unchanged surviving part, source, peer or independent target
    require only authorised validation and integrity evidence necessary for closure
    never infer edit authority is needed from sharing a header or receiving a notification
  if another existing grant applies -> preserve it, expose the exact effect and conflict
  if closure, grant, lifetime, intent or currentness fails -> refuse before any effect
~~~

**Narrow Core and SDK notice.** [Graph today](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/graph.ts#L461-L482) vetoes *any* Document-owned hit during [retirement validation](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/structure.ts#L181-L218), before semantic preparation. Collect and verify the closure **before** this check, or defer that one check until the detached joint proof exists. Never skip it for a caller flag. Stage against still-active states. [Installation](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L1044-L1108) changes membership before applying participant images. Pin exact states through [history holds](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/structure.ts#L266-L315), apply removals without fresh active lookup and restore membership before restoring marks on Undo. Keep [inactive Block-local marks](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L267-L276) replayable until [final release](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L873-L886). Verify mixed inactive and surviving participants, inverse and [delivery](domains.alg.md) before adoption. Internal failure after a canonical write seals the owner. Observer failure invalidates its view only.

**Grant correspondence.** The [lease](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/lease.mts#L165-L191) checks edit permission for every Block supplied by [semantic dispatch](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L365-L381). A true [header update](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L792-L807) involves every active target. [Removing one Segment](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L821-L845) stages the affected binding and local mark. Preserve that distinction. Reuse the [assembly checks](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/lease.mts#L357-L385) where applicable, including the receiving root for seeds and the truncated source for a split. Their coverage does not establish a new joint effect’s exact grant mapping. Keep validation readers separate from mutation participants.

**Policy conflict.** [finalSegment = refuseRemoval](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/registration.ts#L146-L158) governs Segment removal. That alone cannot settle intentional containing-Block retirement. No specific structural exception is adopted. Where an actual registered rule conflicts, identify type, rule and failed effect, then seek a narrow retirement disposition preserving unrelated scalar policy. No forced unlink, synthetic point or blanket veto. [Document content](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/extensions/foundation.ts#L94-L110) has minimum one. Removing its only eligible child needs a lawful composition, for example an explicitly approved replacement. No new rule for foreign references.

**Witness B.** In X put use P with part p and use Q with q1, with q2 in Y. Link the two target Glosses. Delete X in a valid two-child composition. P disappears, Q retains q2 by ID, both thoughts and link survive. Undo, Redo and saved reopen must agree with each installed image. With Y readable for closure and edit denied on Y alone, deletion still succeeds if every actual mutation is authorised. Deny a required mutation on X instead, or cancel. Each leaves zero effects. Contrast a protected final part. Deleting just p’s text leaves X. Detaching P leaves its text. Only confirmed Delete Gloss removes the thought and invokes D1.

**Price.** Charge subtree, touched sibling lists, actual hits and their headers’ parts, grants, inverse images and affected readers. Keep replay holds only within native history. No target-wide scan for source loss, persistent tombstone, additional transport or ordinary typing work beyond native rebasing and demanded invalidation.

## Glossary

[Document](../../ontology/glossary.md#concept-document) owns the effect. A [Segment](../../ontology/glossary.md#term-segment) is one part of a [Property](../../ontology/glossary.md#term-property). A [gap](../../ontology/glossary.md#term-text-gap) counts preceding Unicode scalars in that Block at the given revision. A [role](../../ontology/glossary.md#term-role) constrains participation.
