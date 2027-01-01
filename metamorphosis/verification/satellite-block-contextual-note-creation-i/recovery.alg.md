# DW-018 · Create and link a Note

[Accepted IMP-I-036](acceptance.md) · Design baseline `bb5d9809df2fbd418175472ee1af6d956d858980`. [Interaction](presentation.stx) · [Proposed checks](qualification.md)

**Purpose.** At this exact point in the passage, compose a Note, choose its place and give it its first referent in one reversible edit. Two Notes can have identical wording in the same group. Unlink one and both remain editable. Undo the original joint edit and only its own additions disappear.

[Construction correspondence and evidence](evidence.md) · Source observations below are pinned to the pre-construction integration.

## A · What exists

[Roadmap](../../specifications/chrysalis-i/roadmap.md#conceptual-recovery-i) · [DW-008 and DW-018](../../semantica/deferred.md#L14-L24) · [held action](../context-menu-i-design/design.md#contextual-authoring-specimens) · [qualified link](../context-menu-i-construction/review.md#L11-L22) · [five distinctions and historical evidence](../satellite-block-reconsideration-i/ontology.alg.md#five-whats) · [approved siblings](../satellite-block-reconsideration-i/construction.smp#L14-L17)

| Concern | Accepted stock contract and limit |
| --- | --- |
| Individual | [Ink authoring](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/mutable/providers/flint-ink-authoring.mts#L335) dispatches [inkAddNote](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/extensions/ink-repertoire-commands.mts#L183-L199) on a Page. [seedBlock](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/extensions/ink-repertoire-commands.mts#L55-L80) gives a new edge one empty `core/text@1` child or appends one Text to an existing edge. The child has the target ID and native editor. Supplementary use requires no new Note class, Gloss wrapper or conversion. |
| Placement | [Ink definitions](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/extensions/ink-repertoire.mts#L161-L185) and [owned](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/extensions/topology.ts#L29-L36) admit zero to many `ink/note-edge@1` groups per Page role, at most one owning parent per child. The group owns ordered `content` with `document.content` capability. [Role keys](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/extensions/ink-repertoire.mts#L55-L64) distinguish north, south, west and east. A group ID cannot distinguish siblings. |
| Eligibility | [inkNotePage and mayAssociateInkNote](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/mutable/annotation-drawer/providers.mts#L16-L32) walk to the nearest Page and exclude a source immediately owned by a notes group. [Discovery](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/mutable/annotation-drawer/providers.mts#L106-L128) visits those four roles and direct Text or Ink list-item children of their groups. A caption is only a preview. Keep both target types for Link existing. |
| Use | [Link existing](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/mutable/providers/flint-context-menu.mts#L358-L380) writes one source-Block-owned `ink/note-anchor@1` Property with individual ID as value and one point Segment. [Drawer](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/mutable/annotation-drawer/controller.mts#L380-L410) retains point affinity. [Ink policy](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/extensions/ink-repertoire.mts#L210-L216) checks point and nonempty string. That alone admits a namesake or group ID. [Conversion checks](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/media/convert.mjs#L336-L352) cannot prove a pending native edit. |

Preserve [composition](../../semanticon/blocks/typology-and-composition/behaviour.alg.md), [Standoff](../../semanticon/editor/standoff/behaviour.alg.md), [history](../../semanticon/editor/authoring-and-history/behaviour.alg.md) and [occurrence lifetime](../../semanticon/presentation/occurrences-and-projection/behaviour.alg.md). [IMP-I-034](../editor-root-independence-i/acceptance.md) supplies native draft incorporation. [IMP-I-035](../conceptual-relationship-and-graph-structure-recovery-i/acceptance.md) supplies an issuer-binding precedent. Neither makes an Ink point a protected Gloss range.

## B · Capture and compose

Flint adds one explicit child panel in [the point branch](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/mutable/providers/flint-context-menu.mts#L358-L380) after [gesture capture](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/mutable/providers/flint-context-menu.mts#L148-L191), independent of existing picker count. Reuse [captureInvocation](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/application/invocation.mts#L32-L80), [character placement](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/mutable/providers/flint-ink-authoring.mts#L33-L39) and its [whole-character check](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/sdk/character-standoff.ts#L101-L179).

~~~algorithmica
on visible active Flint Text occurrence with live registration, outside IME
  retain the menu's capture before focus moves
    pointer → actual surface.hit with the existing secondary-selection bookmark rules
    keyboard → actual selection.head
    missing hit or menu classifies as range → no action here
  bind lease L, actor through L, owner D, epoch E, revision r, occurrence, port and Text S
  require editable standoff.text surface, nearest Page P and eligible immediate parent per A
  round-trip hit h through character gap to identical scalar gap on S at r
    include start and end, reject interior of character, never snap
  offer the four registered roles on P and both affinities
  on choice record role R, first group G or absence and exact append slot i
    present → check G type, actual parent P and role R, i = count(G.content)
    absent → plan G at P.R[0], i = 0
    unknown, mismatched or unavailable → block Commit
  bind the displayed choice and affinity to this nomination

on opening for the first time
  createCompositionHolder with root T = {id: fresh draft ID, type: core/text@1, text: ""}
    owner null, no edges, no additional nodes, no descriptors or nonempty settings
  lend T through views.mountComposition with initial focus false and foundation emphasis
  apply native text edits, local Bold, Italic and draft Undo/Redo to T only
  no structure tools, foreign marks, imported descriptors or second text value

on explicit Commit outside composition
  exclude reentry, pin draft revision g and require the entire nomination still current
  check the same registered definitions through the provider and receiving registry
  capture(g) once, validate the complete native inventory before translation
    exactly T with well-formed literal text, no trimming, no interpretation
    each native Property once in authored precedence, document null, Block owner T
      core/bold@1 or core/italic@1, true, empty meta
      exactly one distinct Segment on T with nonempty in-bounds scalar range [start,end)
      preserve overlap, range and Segment order
    reject any unsupported field, missing or leftover mark, duplicate or external endpoint
  allocate fresh receiving N for T and fresh G only for absence
  translate every mark owner and Segment block T → N in seed order
  form one Assembly and protected first use as in C
~~~

[Mount at the designated root](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/html/views.ts#L327-L363) with the menu in charge of focus. [Holder admission](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/core/independent-graph.ts#L99-L122) accepts Text itself. Use [capture](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/core/independent-graph.ts#L392-L470), [strict command capture and style translation](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/extensions/gloss-composition.mts#L56-L151) and the [foundation presenter](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/extensions/foundation-html.ts#L100-L112) as in [Flint's draft mount](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/mutable/providers/flint-gloss-draft.mts#L157-L166). Share compatible helpers only. A Gloss root selector, Type and structural commands would admit material outside this profile.

## C · One protected submission

**Gap.** [Assembly](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/core/graph.ts#L621-L689) already combines detached seeds with an active source in [one semantic patch](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/core/standoff.ts#L600-L637). Ordinary seeds resolve new Text only. [proveJointPlacement](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/core/local-references.ts#L378-L444) requires a registered independent member, its Document role and a Document-owned first range. A new Text below an existing group with a Block-owned point fails that proof. Dispatching two public commands can strand a Note when the last source grant fails.

**Accepted delta.** Register a contextual `structure` command targeting `standoff.text` alongside [stock Ink](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/media/convert.mjs#L527-L544) used by [Mutable](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/mutable/app.mjs#L46). In the Ink extension use the [one-use submission pattern](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/extensions/gloss-composition.mts#L231-L248). Only the ticket is a command argument. The provider owns exact immutable expected data, the actual registered Block, role and annotation definitions and the capture. Flint dispatches through L with the captured target, input, E and r and the final `current` callback as in [Gloss Commit](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/extensions/gloss-composition.mts#L367-L418). A signal alone cannot check g. The [required ticket](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/mutable/providers/context-menu.mts#L88-L101) keeps automatic discovery from exposing a second action.

~~~algorithmica
prepare once for exact S, r and installed vocabulary
  consume ticket, require live holder, current occurrence and unchanged choice
  create = optional new bare group G then N with T's exact text and empty native defaults
  place  = optional (P,R,0,G) then (G,content,i,N)
  standoff = translated styles, explicitly [] for plain authored seed
  first = ink/note-anchor@1, owner Block S, value N.id, meta {}
          one Segment (block S, order 0, point at h, chosen affinity)
  attach private point intent, issuer binding and observeFirstInstallation to this plan

at command detachment and lease admission
  transfer witness and detached intent once, keep exact lease identity out of cloned data
  require issuing L by identity, E and r on actual dispatch, consume private binding
  under D's writer revision guard capture once, consume stage, require joint witness
  in proveAssemblyReferences for this intent only
    compare every plan and first-use field to the detached private image, no other intent, truncate,
      retirement, replacement, extra member, seed, move or redirected focus
    resolve active S under D and its nearest P by actual ownership, repeat A and B
    prove current P.R head or absence, G and i, exact new N type and fresh IDs
    prove planned path P → G → N and the unique point S → N with the exact policy
      no prior live lookup of N, no substitution of G, sibling or other Page
    set stage.first to proved point and stage.changed to {S}
  stage detached nodes and ordered memberships with existing endpoint, count,
    unique ownership, movable-role and freshness checks
  require semantic authoring even for first alone
  stage styles against new N and point against active S, validate all anchors and values
    allocate fresh receiver headers in precedence then first, and native Segment handles
    preserve native handle conventions within their identity domains
  final grants through L for actual actor
    edit on S for the point, edit on D root for authored admission even without marks
    structure on D root for assemble, also checked before preparation
  after external callbacks require current ticket execution, command generation, scope,
    active visible issuing occurrence, same port, E, r, g, choice and exact character point
  install once only after all checks, clear ticket and transient proof on every exit
~~~

**[Approved Core delta](construction.smp#Approved-Core-Delta).** Add just this private joint case in [local-references](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/core/local-references.ts#L307-L366) and [reference proof](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/core/local-references.ts#L445-L494), passing actual issuer and revision from [lease assembly](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/application/lease.mts#L361-L412) following [existing issuer binding](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/core/local-references.ts#L178-L211). Supply type keys through trusted Ink registration. No caller-supplied permission, new vocabulary in Core or broadening of Gloss admission. For the new path explicitly guard first-only semantic authoring at [Document preparation](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/core/document.ts#L727-L745), where the mixed path currently checks seed count. When semantic authoring is disabled, refuse if drafts are present or the proved first use has a Block owner. Existing Gloss first uses are Document-owned. Preserve [command revalidation](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/application/commands.mts#L358-L457), [seed grants](../editor-root-independence-i/stage-c-commit.alg.md#L54), [relationship staging](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/core/structure.ts#L101-L201) and writer primitives. No grant on a draft, unchanged neighbour, group or Page. No change to public SDK, wire, ID allocation, replay protocol or grant families. Unmarked assemblies retain their existing independent authority and cannot install the private first patch.

<a id="first-only-admission"></a>

### R1 · Approved first-only admission

~~~algorithmica
consume once at actual issuer L, E, r
  distinct lease even at identical owner, epoch and revision → refuse before staging
  semantic authoring disabled and (styles present or proved Block-owned first use)
    → refuse before installation even for []
  either refusal → unchanged membership, styles, point, revision, history, dirty and publication
~~~

The same resident may serve two actors. A plain Note still authors the point. N2 distinguishes each refusal with real leases, immediate comparisons and preserved Redo. [Authority](construction.smp#R1)

## D · Effect and recovery

~~~algorithmica
prepared only → refusal, release staging, retain draft for explicit review
  no receiving membership, link, revision, history, dirty transition or publication
  stale even after inverse or equal replacement → require explicit fresh nomination
installing without completion → hold image and draft, seal against retry and discard
  inspect original writer and identify attempted N and revision, report unresolved fault
installed at r+1 → one history entry, ordinary dirty and coherent publication
  even on thrown delivery check witness before interpreting failure
  compare at exact L,E,r+1 by actual IDs, membership roles and slots, wording, defaults,
    ordered issued handles, exact marks, point owner, target, gap and affinity
  verified with unchanged g → release draft and return to eligible source at h
  mismatch, changed g or unavailable readback → retain for inspection, forbid resubmission
  contradictory evidence → unresolved, never infer rollback from absence
Undo → remove first and new styles, N and its placement, G and its placement iff created
Redo → restore the same identities, ranks, content, placements and point
later unlink → remove only the use, keep the editable Note and group
manual Save → native owned relations, text and Standoff, address again by durable IDs on Open
~~~

Reuse [installation before delivery](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/core/document.ts#L1054-L1092), [receipt checks](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/extensions/gloss-composition.mts#L154-L225) adapted to point and placement, [manual capture](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/application/document.mts#L200-L254) and [wire ID lookup](https://github.com/argimenes/mutable-os/blob/bb5d9809df2fbd418175472ee1af6d956d858980/metamorphosis/chrysalis-i/application/lease.mts#L195-L209). No compensation, implicit Save, draft serialization or second authoritative copy.

## E · Approved decisions

1. **Stock profile.** One ordinary Text, including intentionally empty text on explicit Commit as stock creation allows. No default edge. Explicit role selects the stock first group and displays its identity if several exist. Reject changed destinations. Arbitrary group selection and list-item creation would extend the stock command. Start at After insertion as Link existing does. Keep Before insertion available.
2. **Continuity.** Any receiving revision change expires this menu nomination, even an unrelated edit. This conservative rule matches contextual capture and costs an explicit reselection. Expiry of an unpublished nomination gives no authority to detach an installed use ([MI-010](../../semantica/misunderstandings.xml#MI-010)). Keep one volatile Note draft per Flint Window separate from Gloss, bound to the issuing Open. Cancel or withdrawal ends the invocation. Preserve authored work for review, require explicit discard or new nomination in the same Open. [Semantex](presentation.stx) specifies closure and recovery.
3. **Admission.** C’s private proof and explicit semantic-authoring check received separate approval. No change to independent creation or generic point admission. A stricter universal Note policy would invalidate the independently created unlinked Note in A.

**Work and release.** Menu opening uses the ancestor chain, four role lists, selected sibling sequence and character table for S, which can read the whole source Block. Existing Link discovery still visits Page notes. Never repeat it for drafting. Typing touches only draft text, affected annotations, local history and mounted view. Capture and translate once per attempt in proportion to T and marks including native ordering. Commit revisits the source and affected lists, copies touched role arrays once and checks issued handles. No new Document enumeration, polling, index or transport. Keep only normal receiver history after verified success. Full native capture belongs to manual Save. Release borrowed views, listeners and preview on withdrawal, holder and history on verified success or explicit disposal. [DW-078–080](../../semantica/deferred.md#dw-078-satellite-follow-on) retain their dispositions.

## Glossary

[Block](../../ontology/glossary.md#concept-block) identifies a constituent. [Role](../../ontology/glossary.md#term-role) names an ordered ownership relationship here. [Gap](../../ontology/glossary.md#term-text-gap) counts Unicode scalars from this Text's start at one revision. A [Segment](../../ontology/glossary.md#term-segment) places one Property extent. A [grant](../../ontology/glossary.md#term-grant) permits a primitive action.
