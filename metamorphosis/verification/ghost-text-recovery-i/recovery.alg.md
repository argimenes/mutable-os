# Ghost Text Recovery I · DW-007 · Design I

[Human Approval I](../satellite-block-contextual-note-creation-i/approval-iii-and-ghost-text-recovery-i.smp#Ghost-Text-Recovery-I) authorises design. [Programme](../../specifications/chrysalis-i/roadmap.md#dw-018-accepted) · [DW-007 accepted in scope](acceptance.md) · [Separate DW-008](../../semantica/deferred.md#L14) · [Semantex](presentation.stx) · [Proposed witnesses](qualification.md). Source baseline is published integration `fe7693e4ea615c9640668785de6693a0e2a6bdf8`. A–E approved for construction with [R1](construction.smp#R1) and [R2](construction.smp#R2).

## Evidence and semantic delta

[VincentGhostRetention](../../semantica/revisions/repertoire-recovery-ii-vincent-price.xml#VincentGhostRetention) and [the saved instance](../semantic-excavation-i/evidence.xml#SEI.VincentPrice) establish a separately owned passage. The point on Block `f05fa895-964c-4437-8d2d-99055373a27e` at historical Cell 337 targets `cca46eb4-3110-4d05-8ec9-edf6541946e0`. The [vocabulary survey’s Ghost / echo](../../../docs/development/DCP_CANONICAL_VOCABULARY.md#L1315-L1322) is formatting. The [Block register](../../atlas/block-recovery.md#L7-L14) distinguishes evidence from recovered capability. No Cell number becomes a native gap by assumption.

[Historical selection UI](https://github.com/argimenes/mutable-os/blob/3a6e3a7f3cb9d3f13da5476737db5930755f35ba/src/features/ghosts/presentation.ts#L92-L125) and [writer](https://github.com/argimenes/mutable-os/blob/3a6e3a7f3cb9d3f13da5476737db5930755f35ba/src/features/ghosts/commands.ts#L49-L311) support one Unwrite, explicit same-Document copy and deliberate retirement. V1 clipped properties, recorded per-mark origins, handled nested points, checked loaded references and used deletion metadata. Those are separate choices. [Vincent adoption](../repertoire-recovery-ii-vincent-price/review.smp#Vincent-WriterHold) and [fixture comparison](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/test/vincent-repertoire.test.mjs#L18-L69) cover preservation only.

[Ink](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/extensions/ink-repertoire.mts#L185-L216) already provides `ink/retained-fragments@1` G, `ink/retained-text@1` F and `ink/retained-point@1` P. [Conversion](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/media/convert.mjs#L89-L195) preserves source metadata in `data.legacyTextMetadata.ghost` and imported mark details including `meta.authored.ghostOrigin`. The [group mapping](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/media/convert.mjs#L306-L352) appends G to root content with `legacyOwnershipRole=mutable:ghosts` and checks targets during conversion. P’s native type alone accepts any nonempty string. [Disclosure](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/extensions/ink-rich-views.mts#L135-L142) mounts read-only Text. [◇](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/extensions/ink-rich-views.mts#L227-L232) paints a label. [Ordinary delete](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/extensions/ink-repertoire-commands.mts#L87-L95) holds both types.

**Current counterexample.** [Three publications](../repertoire-recovery-ii-vincent-price/baseline.md#L6-L14) describe `299f33c` only. On this integration [Gloss](../editor-root-independence-i/acceptance.md) and [Note](../satellite-block-contextual-note-creation-i/acceptance.md) can seed a staged member and active use. Neither shortens S. For `A🌱BC` at scalar [1,3), [truncate](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/document.ts#L763-L812) at 1 removes C too. [Graph](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/graph.ts#L621-L689) rejects truncate plus authored seeds. [Joint point proof](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/local-references.ts#L474-L565) admits its nominated placement, with no splice. [Replace and annotate](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/document.ts#L977-L1023) needs a nonempty source and replacement, refuses lost extents and creates one range. It covers neither deletion nor caret insertion. [Fixed roles](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/structure.ts#L143-L202) also prevent append and detach in live G. A separate edit before final denial could strand AC. This conclusion follows from the available commands. No new runtime test has run.

## A · Capture one invocation and inventory

~~~algorithmica
Flint → registered Ink command → issuing lease L → owning writer D
  capture before menu focus moves, retain directed anchor/head and exact hit
  bind L itself, actor through L, owner, root, epoch, revision, registration,
       active pane, occurrence, port, editor and ownership path
  source S or receiver T = editable core/text@1 directly in D.content
    or direct Page.content on an all-content path to D, no notes, G or binding
  require one local selection, visible live surface outside IME
    Unwrite → keyboard range or hit inside saved range, a=min, b=max, a<b
    Restore → explicit collapsed caret c at invocation, no replacement selection
  round-trip each gap scalar → character → identical scalar on that editor
  refuse missing, snapped, expired, cross-occurrence or changed capture
  keep only this invocation until action, cancellation or withdrawal

Travel(text, [a,b))
  query intersecting segments plus exact boundary points, resolve complete Properties
  refuse any point in [a,b], including Ghost and Note, or any crossing/enclosing extent
  for each positive intersection in authored precedence order
    require one range [u,v) on this Block, owned by it, a≤u<v≤b
    require true, empty metadata, exact registered Bold or Italic, whole characters
    emit same key and value at [u−a,v−a), retaining relative order and overlaps
  refuse every other touched record, including shared or Document ownership,
    semantic links, old provenance, opaque payload and multi-segment marks
  retain disjoint records and Block settings in place with native coordinate images
~~~

Use [Flint hit rules](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/mutable/providers/flint-context-menu.mts#L166-L191), [invocation](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/application/invocation.mts#L32-L80) and [character addressing](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/sdk/character-standoff.ts#L101-L179). [Stock menu](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/mutable/providers/flint-context-menu.mts#L31-L65) writes `mutable/bold@1` and `mutable/italics@1`. Include these and [foundation](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/extensions/foundation.ts#L125-L142) `core/bold@1` and `core/italic@1` only. Preserve the spelling. [Draft translation](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/extensions/composition-emphasis.mts#L65-L90) covers only the latter pair. No clipping or inferred provider equivalence.

## B · Unwrite and inspect

~~~algorithmica
Unwrite(A)
  read S[a,b) exactly under D’s revision guard, require nonempty well-formed scalars
  plan #planTextReplacement(S,a,b,""), verify removed image and Travel
  verify whole characters at the post-cut seam a and all transferred endpoints
  refuse if joining text invalidates any affected surviving character anchor
  resolve direct retained groups in D.content
    zero → create G at end of D.content with empty settings
    one → verify actual G, empty settings or exact converted role, append at child count
    multiple → refuse ambiguous destination
  seed fresh F under G.content with exact removed text, no Block properties
    legacyTextMetadata.ghost = {sourceDocumentId:D.owner, sourceBlockId:S.id,
      sourcePageId only for actual Page, retiredAt:one UTC ISO instant}
  retire exactly transferred source styles, seed their images on F with fresh IDs
  create one S-owned P, value F.id, empty meta, one point at a with affinity before
  verify prospective lengths, membership and identities, commit E, focus S at a

Inspect(P or F)
  resolve actual owner and D.content → G.content → F by typed identity
  from marker require current Block-owned segment and matching exact value
  mount F only for the open read-only peek, anchored to that glyph or secondary opener
  on contextual request show saved origin and actual association if present
  on withdrawal release projection and position work, preserve outside focus
  distinguish unavailable or mismatched link, never fall back to similarly worded text
  preserve imported settings, mark payloads, positions and affinities verbatim
  no writer, history, focus-based mutation or Save
~~~

[Native point images](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/ranges.ts#L35-L60) keep P before text inserted at a. Inserting X into AC there yields A◇XC with P at 1. Earlier insertions translate it. A cut covering P carries it to the left seam. P is the live former location. Source IDs and time describe the retirement event and never relocate P. New marks use fresh identities because ownership changes. Preserve the exact originals for Undo. Use passage-level provenance only for new copies. No inferred property lineage or new legacy role spelling on new G.
## C · Restore a copy

~~~algorithmica
ResolveForWrite(D,F)
  repeat Inspect path under live revision, require recognized G and nonempty F
  require B settings on F, G empty settings or exact converted role, no extra Block properties
  prove historical D.owner, recorded source ID, optional Page ID and retirement instant
  resolve current retained points by F.id independently of those historical IDs
    zero → detached, no source read or grant
    one → require exact local principal Text owner, valid gap, preserve either affinity
    otherwise → refuse unsupported associations
  require A’s inventory over all F and no extra properties, settings or attachments
  refuse foreign, multiple, nested, mismatched or opaque evidence
  imported material outside this profile stays readable and saveable

Restore(A,T,c,F)
  ResolveForWrite(D,F), read current F and Travel(F,[0,n)) where n = scalar length
  reject any enclosing range or coincident point at c except F’s own P
  allow touching ranges only with registered exclusion of the insertion at that edge
  plan exact insertion at c, check both resulting seams and all translated endpoints
  refuse any changed surviving character boundary at the insertion seams
  stage fresh T-owned copies in order, shifting local gaps by c
  add one T-owned ink/restored-from@1 range [c,c+n), value F.id, empty meta
  verify F and any current P survive, never recreate a missing point, commit E, focus T at c+n
~~~

Use a registered Ink range with a nonempty string value, excluded edges and ordinary [range transformation](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/ranges.ts#L47-L88). It identifies the origin of an editable passage. Later interior typing belongs to the passage, exterior typing stays outside, and deletion of its last extent ends the attribution. Show the origin via an exact range hit and resolve in D. A second restore copies current F again. S can have changed since Unwrite. Resolve any current P and never require old wording, frozen offsets or an edit grant on an unchanged S. Copy leaves F and any current P available. R1 records derivation even when F later becomes unavailable.

## D · Remove one Ghost and any current point

~~~algorithmica
Remove(exact F)
  preview ResolveForWrite(D,F) and consequences at r
  require no other declared live dependency, exclude restored-from historical attribution
  check incident relationships, declared incoming descriptor roles and direct local bindings
  if coverage or meaning is uncertain → explain and refuse
  show exact F, origin and current P or detached status, require explicit confirmation at r
  repeat proof inside E, stage removal of P’s exact Property if present and retirement of F only
  retain G even empty, all siblings, source wording and unrelated anchors
  commit E, focus safe current S at former P or surviving opener, Undo restores exact participants
~~~

Use [type traversal](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/standoff.ts#L297-L329), [structural constraints](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/structure.ts#L192-L221) and [retirement checks](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/graph.ts#L489-L510). [Descriptor protection](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/local-references.ts#L647-L663) only sees registered roles on its parent. F has no automatic incoming-use proof. Inspect stock root [binding addresses](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/extensions/block-binding.mts#L17-L44) for matching owner and Block, refusing possible local matches. Other Documents’ independent external addresses retain ordinary unavailable-source behaviour. Disclose that limit before confirmation. No reachability claim across Cabinets, scan of closed files or rewriting of external records.

~~~algorithmica
InspectOrigin(recorded F.id) · R1
  resolve exact live readable F → Inspect(F)
  absent → show original no longer available and exact ID
  keep independent editable copies, extent and attribution through removal and replay
  never redirect by wording or create an archive, tombstone or repair write
~~~

## E · One installation under existing authority

~~~algorithmica
Ink provider → command admission → actor lease → revision guard → one native Edit
  detach exact plan once, transfer private intent by identity, consume only on issuing L
  bind operation, D, epoch, r = current revision, registration, capture, participant IDs, paths and slots,
       exact text and annotation images, point and confirmation where applicable
  reject substitutions, extra effects, reuse, mixed truncate or foreign protected plans
  under guard repeat the relevant record checks from A–D before installation
    B → ownership patch + prepared deletion + one semantic patch for lost styles,
         F styles and P on prospective S, including the plain-text case
    C → prepared insertion + one semantic patch for translated styles and provenance
    D → detach/retire F through native lifetime + remove only a present P in that edit
  coalesce by Text, rebase old anchors once, install new anchors in final coordinates
  require semantic authoring for B, C even plain and D only when P exists, registered providers and types
  validate final-segment rules, IDs, role/cardinality and affected grants
    B → structure D, edit D for authored seeds, edit S for splice and point
    C → edit T for splice and every new extent, read F and any current point owner under L
    D → structure D for F retirement, edit actual S only for P removal
  after external grants recheck lease, registration, participant image and invocation
  install once as a separate non-typing history unit with origin and before/after focus, ordinary dirty checkpoint and history
  publish one coherent owner change, return actual receipt even if the view then closes
  Undo/Redo → same native images in reverse/forward, identical IDs, order and timestamp
  preflight refusal → discard staged state, preserve content, history including Redo,
    revision, dirty and publications, allow ordinary unused allocator gaps
  internal installer fault → existing fail-closed owner rule, no compensating second edit
~~~

**Approved Core and command contract.** Ink owns labels, eligibility, provenance, inventory and consequences. Register through stock Ink alongside [the Note extension](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/extensions/ink-note-composition.mts#L112-L152). Limit changes to these additions.

* B and D use existing structure commands. Apply the [private intent transfer precedent](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/local-references.ts#L318-L396), [graph staging](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/graph.ts#L620-L689) and fixed-role admission for the proven append or detach in G only. Keep `movableRoles` unchanged. No arbitrary active seeds or generic retirement exception. F’s own styles become inactive with F and return on replay. No direct F edit. If independent semantic loss is needed, refuse.
* C needs one dedicated edit preparation for an exact retained copy in [command contracts](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/application/command-contracts.mts#L134-L164), [dispatch](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/application/commands.mts#L358-L457) and [lease](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/application/lease.mts#L361-L412). Bind the same private issuer and full detached image through the last [participant check](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/application/lease.mts#L166-L190). No public SDK splice builder, new grant family, cross-Application dispatch or generic caller-provided admission flag.
* Add guarded preparation in [DocumentWriter](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/document.ts#L937-L974) and [StandoffCatalogue](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/standoff.ts#L502-L637). Combine the splice’s membership losses and typed creations explicitly. [Installation](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/core/document.ts#L1052-L1118) otherwise skips local membership preparation when semantics already exist. The first-placement witness reads every `after.id` and cannot represent retirements. Use the ordinary receipt and command liveness here, with no first-placement witness. Keep existing Note, Gloss and split rules intact.
* Register the one new range in Ink, validate target identity during the scoped operations and keep the native wire shape. Existing Save and independent Open require that registration. No migration or retroactive cold rejection. [Asset relocation](https://github.com/argimenes/mutable-os/blob/fe7693e4ea615c9640668785de6693a0e2a6bdf8/metamorphosis/chrysalis-i/media/asset-references.mjs#L123-L142) has a separate closed vocabulary. Leave unknown-type refusal there. No new Adoption, copy-provider or generic integrity guarantees.

**Residence and cost.** Invocation holds one capture and selected evidence through dispatch. Read affected Text only, allowing whole participating Text for character seam validation. Reuse range indexes, actual owner paths, root child list and G’s touched role array. Explicit resolution may traverse D’s typed P headers, Remove also relevant reference roles. No global index. Stage selected text, local marks and inverse images in memory. History owns inactive nodes until ordinary release. Persist surviving native records on manual Save only. No new transport, per-keystroke discovery, polling, snapshots or second editor service. [Scope of qualification](qualification.md) includes checking these paths.

[Construction timeline and correspondence](evidence.md#writer-timeline) · [R1 and R2 evidence](evidence.md#checks)

## Glossary

[Document](../../ontology/glossary.md#concept-document) owns the edit. [Text gaps](../../ontology/glossary.md#term-text-gap) here count Unicode scalars from zero in one Text at a captured revision. Ranges exclude the end. [MI-001](../../semantica/misunderstandings.xml#MI-001) distinguishes character boundaries. A [Segment](../../ontology/glossary.md#term-segment) anchors one extent. A [grant](../../ontology/glossary.md#term-grant) authorises a primitive action.
