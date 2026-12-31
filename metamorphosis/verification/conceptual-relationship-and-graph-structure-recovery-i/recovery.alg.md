# Local References · Design I

[Approval I and scope](commission.smp#Purpose) · [Presentation](presentation.stx) · [Authorised checks](qualification.md). [Human Approval II and R1](construction.smp) against semantica-chrysalis `2cccce3352404ca151ef28b2b2b3e01a6f14ddab`. Historical source links below resolve at the design pin. [Construction evidence and actual caller timeline](evidence.md) cover the [accepted scope](acceptance.md#accepted-scope).

**Approved.** A reader can connect two admitted Glosses in one Document, change the connection and follow either direction. One thought can participate through many paths, even without a passage. Only deliberate authoring changes the Document. [Prior I](../gloss-mode-local-references-i/approval-i.smp), [II and R](../gloss-mode-local-references-i/approval-ii.smp#DeliberateDeletionAndRelations) and [accepted native authoring](../editor-root-independence-i/acceptance.md) stand.

**Accepted in scope.** Retain the production vocabulary, internal writer guard, primitive grants, comparison and bounded interaction below. These decisions leave the public SDK and wire schema intact. They add native provider keys and a private Core admission rule. The original proposal remains at a6d3e94fa74cba8f9d08e65376f189b5e4681845.

## A · Give each connection its own identity

Home — [typology and composition](../../semanticon/blocks/typology-and-composition/behaviour.alg.md). [Incident fixture](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/extensions/gloss.mts#L69-L103) demonstrates a leaf with two exact references. [Its remit](../satellite-block-reconsideration-i/construction.smp#Scope) ends at deletion proof. [Stock admission](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/media/convert.mjs#L528-L556) installs only the Gloss member. [Omission control](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/test/satellite-a.test.mjs#L667-L681) requires stock refusal of fixture files.

~~~algorithmica
extensions/gloss-relations.mts → production Contribution beside glossMember
  mediaServices default → [glossMember(), conceptualRelationMember()]
  explicit contributions stay exact, register commands only with this provider and Gloss
  composeDocument installs one paired, non-reading, owned role gloss/relations@1
  Document → leaf gloss/relation@1, exactly one owning membership per leaf
  leaf ID = authored edge ID within that owner, data {}, no text, children, use or independent root
  one required entity descriptor in its own group gloss/triple@1, non-inherited
    value = exactly {source, predicate, target}, each a string
    references.fields = {source: gloss/container@1, target: gloss/container@1}
    source and target resolve to active exact Gloss members in this same Open
    predicate = well-formed Unicode, at least one scalar outside Unicode White_Space
      reject C0/C1 controls and U+2028/U+2029 for single-line entry
      preserve every admitted scalar, including surrounding spaces and combining marks
  authoring = dependentRelationship + guarded authoring, never restoreOnly
  non-reading membership rank carries no intellectual direction, category or parentage
  no automatic inverse, truth, inference, label, provenance, association or extra metadata
~~~

Reuse [composition and namespace checks](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/extensions/document-members.mts#L24-L81), [bilateral membership and reference proof](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/core/local-references.ts#L93-L133) and [cold admission](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/core/graph.ts#L516). Reject malformed, missing, foreign or wrong-kind ends. Never coerce a caption into an ID. A valid repeated triple in a file represents distinct authored records. No stored override flag. Keep `gloss/links@1`, `gloss/link@1` and `gloss/local-link@1` fixture-only. Earlier stock hosts lacking the new provider may refuse an enriched file. Missing-provider handling must leave its bytes intact.

**Why this shape.** A [WireRelation](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/application/wire.mts#L19-L55) has direction and identity but no free predicate field or corresponding native predicate edit. Encoding prose in registered roles would require vocabulary per spelling. A list on one Gloss would couple unrelated edge identities to replacement of one property and defeat existing incident closure. The leaf buys independent ID, replay and two validated ends for one Block, one descriptor and one owned membership. This choice applies only to this local feature. Two identical captions or two identical arrows must still survive removal of just one edge.

## B · Admit one confirmed effect

Home — [authoring and history](../../semanticon/editor/authoring-and-history/behaviour.alg.md). Caller `mountFlintGloss` → Local References → extension preview / confirm → [Resource.dispatch](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/application/resource-contracts.mts#L180-L198) → [command admission](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/application/commands.mts#L342-L455) → [lease](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/application/lease.mts#L358-L414) → shared writer. Use the active lease’s read scope. [Grant](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/application/command-contracts.mts#L42) has no separate endpoint-read action. Endpoints are unchanged peers. No borrowed Open, Cabinet, AI, source Text edit or synthetic grant.

~~~algorithmica
preview(lease, operation, edgeID?, proposed triple?)
  freeze issuer lease, owner, epoch, expected revision, active invocation, operation
  resolve each chosen endpoint by exact Ref and actual root membership
  for change or removal read exact live edge, descriptor ID and full before image
  reverse → swap the two IDs, keep predicate, compare like any change
  unchanged result including reverse of self → no effect or history
  for create or changed triple scan current relation role, excluding only edited ID
    matches = all IDs with same ordered pair and exact predicate string
    "supports" ≠ "Supports" ≠ "supports " and "é" ≠ "e" + U+0301
    any match → show conflicting IDs, withhold normal confirmation
    Allow duplicate confirms only that frozen proposal and exact match set
  missing evidence or permission → unavailable, never silently treat partial as empty

confirm once, synchronously through a registered contextual command
  invalidate on cancel, withdrawal, changed form or stale proof
  bind a private one-use ticket to this invocation, never accept caller proof fields
  reread from the issuing lease, require same target, before image, endpoints and matches
  require explicit matching override if conflict, otherwise fresh preview
  dispatch with exact epoch/revision and invocation signal, consume ticket, clear in finally
  use contextual document commands for creation and removal, block for leaf changes
  create → structure at Document root, plus receiving root edit for authored seed
    one assemble, fresh leaf and descriptor IDs, one append to relations, standoff: []
    inverse withdraws the created member, Redo restores those same identities
  edit / retarget / reverse → edit on exact leaf, one blockProperty set in triple group
    inverse reinstalls old descriptor image, both directions retain leaf and descriptor IDs
  remove → structure at Document root, one assemble, place: [], retire: [edgeID]
    inverse reinstates that one leaf, value and position, no endpoint retirement
  writer rechecks grants, current registration, lifetime and version before installation
  ordinary refusal → zero publication, dirty/token change or journal movement, Redo intact
  success → one owner revision and history entry, normal dirty tracking and publication
  history grant → replay installed images, never rerun duplicate detection or allocate IDs
~~~

The empty seed list follows [Gloss creation](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/extensions/gloss.mts#L272-L300). [Same-group set](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/core/block-properties.ts#L161) preserves descriptor identity. [Property replay](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/core/graph.ts#L68-L84) and [membership replay](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/core/structure.ts#L267-L327) already publish installed images. Preserve existing writer failure boundaries. A sealed installer or uncertain outcome is never a safe automatic retry.

### R1 · Confirmation isolation

~~~algorithmica
concept RelationshipConfirmation
  issuedFor := (exact issuing live lease, its owner, its Open epoch,
                expected revision, active invocation, operation,
                exact member/descriptor identity where applicable,
                immutable actual before/proposed images, exact endpoint evidence,
                exact duplicate match set and explicit override if required)
  lifetime := one applicable invocation, while its original proof remains valid
  not persistent, transferable between Opens, reusable, or caller-supplied proof

on confirm(proof, invokingLease, invocation)
  require live applicable original issuing lease and invocation
  require invokingLease == proof.issuingLease
  require invokingLease.epoch == proof.issuingEpoch
  require exact owner, expected revision and current relevant proof
  mint private one-use intent only after confirmed actual effect is validated
  correlate once to detached registered command and original issuing lease/epoch
  under writer version and authority guard
    require original issuing epoch as bound by the actual lease
    require exact authorised materialised effect and applicable grants
    consume protected intent once
    install only the approved effect
  otherwise refuse; no partial mutation, dirty/revision/history change or publication
  do not redirect confirmation to another Open, accept an equivalent saved image,
    treat matching owner/revision as issuing authority, synthesise or reuse a ticket

discriminator R1 (within N4)
  open same stored Document independently as A and B
  establish same persisted owner, actual local endpoint identities,
    relationship/descriptor IDs as applicable and equal revisions, distinct Open epochs
  permit otherwise applicable native operation in both
  issue actual relationship confirmation from A
  attempt to apply that confirmation to B for the same proposed effect
  expect refusal because the original issuing Open/lease does not match
  verify BOTH A and B retain exact pre-attempt graph and history,
    dirty/revision and publication state
  positive control: ordinary independently confirmed authoring remains possible
    in its own Open (reuse N1/N4 success, not a new journey)
~~~

### Approved narrow Core guard

Simply removing `restoreOnly` would allow a structurally valid generic set to turn one edge into an accidental duplicate. [Resource.changeBlockProperty](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/application/lease.mts#L586-L599) bypasses registered command preparation. The existing [intent transfer](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/core/local-references.ts#L174-L228) serves assemblies only. [Current graph gates](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/core/graph.ts#L479-L510) and [property admission](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/core/graph.ts#L548-L571) cannot distinguish a confirmed edit from that set.

~~~algorithmica
approved private delta, confined to opted-in dependent leaves
  extensions/document-members.mts → admit guarded flag only with declared dependent references
    disallow restoreOnly, use, independent root or owned children in this combination
  extensions/gloss-relations.mts → mint protected intent only from verified ticket
    capture operation, epoch, root, exact member and descriptor, before and proposed images
  application/commands.mts → carry once across structuredClone
    assembly → detachLocalIntent to detached plan, bindDependentEffect at actual lease
    blockProperty → transfer private proof to the detached inner command, bind current epoch
  application/lease.mts → require exact Resource, epoch and revision for guarded assembly or set
  core/local-references.ts → extend private intent and consume on this guarded invocation
    require exact plan shape and identities, existing active endpoints, no mixed operations
    consume guarded create/remove before first-use or R branches, never borrow R authority
    under writer version guard compare the actual staged values to confirmed immutable values
  core/graph.ts → gate actual created node, descriptor change and retirement
    create → check materialised type and admitted descriptor as well as protected plan
    set → require guarded set for same live leaf and group, proveLocalRecord on proposed image
    remove → require exact guarded single retirement OR independently proved R closure
    retain requireNoRemainingReferences for any required inbound reference to that leaf
    direct set/remove, unmarked assembly, reused or substituted intent → refuse
  never accept proof in JSON, persist it, or expose authoring authority through the SDK
~~~

Duplicate policy stays in the provider. The rechecked set is bound to the same revision through admission. The Core checks scope and exact effect without knowing Gloss keys or predicates. Keep generic reference providers, fixture protection, first-use, source retirement and adoption unchanged. Reordering inside the only eligible role changes no triple. Moving to a different role must fail existing paired membership. No new transaction, general graph service or Core store. If this boundary proves insufficient, return the specific change before widening it.

## C · Preserve closure and native persistence

[Standoff](../../semanticon/editor/standoff/behaviour.alg.md#L231-L263) and [MI-010](../../semantica/misunderstandings.xml#MI-010) stand. Nonempty replacement retains the use. Detachment or final part loss retires the use alone. Neither changes conceptual membership.

~~~algorithmica
Delete Gloss → existing previewRemoval and confirmRemoval, same proof and grants
  discover owned subtree, departing source parts, all targeting uses and dependent closure
  enumerate both ends, visit retiring identity once, self once, parallel IDs separately
  display each triple and peer, preserve principal wording, other thoughts and unrelated edges
  stale, incomplete, extra or obstructed closure → refuse intact
  one protected R effect and exact inverse, including uses, ranks and IDs
manual Save → captureDocumentForSave → existing queued native write and acknowledgement
  current active leaves plus descriptor IDs and values, owned membership ID and rank
fresh independent Open → registered properties, ownership, endpoint proof, new view state
  same authored IDs and direction, independent writer and history, no inferred reconstruction
~~~

Reuse [preview](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/extensions/gloss.mts#L167-L234), [closure](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/core/local-references.ts#L376-L505), [visible deletion](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/mutable/providers/flint-gloss.mts#L588-L656), [wire capture](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/application/document.mts#L203-L254) and [independent Open and Save](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/application/resolver.mts#L185-L186). Existing last successful managed Save and opaque-property protections stand. No format revision, persisted projection, derived index or extra write.

## D · One demanded projection

Home — [occurrences](../../semanticon/presentation/occurrences-and-projection/behaviour.alg.md) and [Flint](../../semanticon/applications/flint/presentation.stx#L161-L164). Add one extension-local reader and one Flint panel beside [mountFlintGloss](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/mutable/providers/flint-gloss.mts#L40-L78). Use [current file, Edition, withdrawal and native mount](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/mutable/providers/flint-tabs.mts#L588-L604). Share the existing single-panel slot. No new Application or resident lease.

~~~algorithmica
on explicit opening → bind one lease, epoch, invoking panel and release signal
  read root targets by Gloss and production relation roles, including unsaved and unattached
  index exact IDs, endpoints, incoming/outgoing sets and distinct predicate suggestions in RAM
  Register demand → read optional Type and ordered Text via inspectGloss
    search by literal substring of Type or individual Text, no invented aliases
    defer full wording reads until a search or row requests them
  one selected Gloss ID, independent root, filters, focus and expansion keys per tab
  follow → select exact adjacent ID, no passage action, no implicit new root
  Structure → expand one adjacent page per path, key by root and ordered edge/step IDs
    retain authored arrow, distinct repeated edges and paths, terminal if already on this path
  Graph → seed focus from selection on first entry, re-root on explicit choice only
    use one-hop or bounded Document slice as specified in presentation.stx
  explicit Passages → resolve headers(gloss.use) for this ID, list each current part
    choose authored Property ID and exact Segment ID in this Open
    re-resolve handleForAuthoredId and current property, require target, part and range
    reveal only this block and current [start,end) via Edition surfaceFor and restore
    if hoist needed use focusBlock then resolve surface and recheck before restoring
    unavailable, stale or unpresentable → explain, never search by excerpt or change the edge
~~~

[Edition Standoff navigation](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/extensions/edition-standoff.mts#L15-L34) is Entity-specific. Reuse [exact surface access](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/extensions/edition.mts#L144-L170) and [live Property resolution](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/application/lease.mts#L194-L211). For a source inside another Gloss open that exact native occurrence via the existing editor before resolving its Text. No fabricated reading placement. The panel’s source choice never resolves through a sibling Open.

~~~algorithmica
after coherent install or replay
  subscribeStructure(root) → filter affected roles, combine release/mount for same revision
    diff changed role IDs against existing map, attach or remove only affected subscriptions
  subscribeBlockProperties(edge) → replace old and new incident entries for that ID
  demanded caption/search → watch its type, owned child sequences and local editor text splices
    invalidate that thought only, never trigger a topology rebuild from wording
  invalidate only paths crossing changed steps, discard stale diagram token mappings
  stale selection → explain disappearance, discard invalid paths, never substitute a namesake
  revision alone → at most constant invalidation of open proof or displayed passage status
    no relation enumeration, label reads, layout, snapshot or write
  explicit passage refresh or reveal → resolve current extents, including after rebasing
  close, replace Open, lose scope or withdraw → release listeners, tickets, queued work,
    paths, cursors and drawing, preserve existing independent Gloss draft lifetime
~~~

Reuse [role events](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/sdk/records.ts#L99-L121), [descriptor subscriptions](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/application/lease.mts#L578-L585) and [local deltas](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/sdk/editing.ts#L62-L80). Coalesce after publication and recheck panel generation before applying a pending update. Draw only while Graph is visible. No owner-wide redraw. On reader failure withdraw the affected projection and offer explicit refresh.

**Cost.** For G Glosses, E edges and P predicate bytes, first demand and adjacency residency cost O(G + E + P) plus demanded text and subscriptions. No caption corpus copy required. Full search visits requested Gloss content. Role changes can reread the affected sibling array. Duplicate checks scan E records and compared strings per preview/confirmation. A changed descriptor retains two value images. [Structural staging](https://github.com/argimenes/mutable-os/blob/a6d3e94fa74cba8f9d08e65376f189b5e4681845/metamorphosis/chrysalis-i/core/structure.ts#L101-L201) copies touched role sequences, so membership history can retain O(E) references per change. R builds a temporary reverse map over declared local references and reads relevant uses and subtree. Repeated removals can incur quadratic sibling splices. None runs on unrelated typing. Graph painting and path rows are capped separately from input enumeration. Manual Save keeps existing full-file cost. No network transport or new persistence.

## Scope carried forward

[Earlier C1–2 and C3–5](../gloss-mode-local-references-i/decisions.md#L80-L81) retain exact edits, endpoint diagnostics, shared navigation and readable text. This commission narrows the B dependency to one Register. No import recovery. [Historical limits](../gloss-mode-local-references-i/README.md#L34) inform explicit omissions. Document view includes isolated nodes. Use native text selection and browser copy. The approved initial budgets and single-hop neighbourhood keep this first diagram small.

[DW-078](../../semantica/deferred.md#dw-078-satellite-follow-on) is satisfied for C and its carrier only. [DW-079](../../semantica/deferred.md#dw-079-native-draft-admission) and [IMP-I-034](../../semantica/implementation-register.xml#IMP-I-034) retain their existing scope. [DW-080](../../semantica/deferred.md#dw-080-gloss-interface) stays deferred under the [roadmap](../../specifications/chrysalis-i/roadmap.md#conceptual-recovery-i), including [nested passage return](acceptance.md#nested-passage-return).

## Glossary

[Block](../../ontology/glossary.md#concept-block) identifies a constituent. [Role](../../ontology/glossary.md#term-role) constrains its peer. [Epoch](../../ontology/glossary.md#term-epoch) identifies one live Open. A [grant](../../ontology/glossary.md#term-grant) permits an action. A [Segment](../../ontology/glossary.md#term-segment) uses half-open [scalar gaps](../../ontology/glossary.md#term-text-gap) from the start of its Text Block.
