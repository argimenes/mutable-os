# Native expression · AS-IS evidence and TO-BE candidates

[Mandate](commission.smp#NativeCarrier) · [Approved meaning](ontology.alg.md) · [Label boundary](labels.alg.md). Source links pin accepted `f2700039` or experimental `db46656a`. [Restart](restart.md) establishes product identity at `38724bf4`. The paper models below retain the preconstruction reasoning. [Stage A correspondence](#stage-a-correspondence) supersedes their open choices for this experiment.

## Capability map

| Requested outcome | Existing contract | Disposition |
|---|---|---|
| Independent container and native body | [Block declarations](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/registration.ts#L88-L108), [content membership](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/extensions/topology.ts#L27-L47), [Text](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/extensions/foundation.ts#L94-L115), [Assembly](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/records.ts#L134-L156) | Direct child composition and ordinary text editing. Extension owns its concrete type, child policy, commands and view. New root membership needs pre-install composition. |
| Optional Gloss Type | [Descriptor](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/block-properties.ts#L25-L50), [set/remove](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/records.ts#L186-L200), [validation](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/block-properties.ts#L158-L193), [lease](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/lease.mts#L60-L80), [replay](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/graph.ts#L518-L535) | Direct entity scope means this Block. No Cabinet Entity. A descriptor on a new member uses the authored seed path. |
| Independent use | [Header and segments](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/standoff.ts#L28-L83), [dispatch](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L365-L381), [wire identity](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/standoff-codec.mts#L55-L108) | Existing range and point coordinates and native dispatch. A validated string alone cannot prove local target type, survival or authority. |
| Authored intellectual relation | [Wire edge](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/wire.mts#L39-L52), [decode](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/document.mts#L107-L128), [graph admission](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/graph.ts#L132-L155) | Cold directed references exist. Runtime receives from, to and role. Independent payload, hot reference creation, mutation and removal are separate gaps. |
| History and manual Save | [Relationship inverse](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document-edit.ts#L33-L50), [publication](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L1011-L1079), [capture](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/document.mts#L202-L260) | Reuse one writer, checkpoint and native image. Existing references are carried forward. A new arbitrary reference plan cannot be inferred from that fact. |

## Smallest proposed specimens

~~~algorithmica
D := Document with legal principal content
D --gloss/items@1--> G : gloss/container@1
G --content--> T : core/text@1  text = " workshop"
G properties = [local ID p, gloss/type@1, value "atelier"]
D --gloss/items@1--> U : gloss/container@1
U --content--> V : core/text@1  text = "atelier: workshop"
U properties = []
D --notes/items@1--> N : notes/container@1
N --content--> W : core/text@1  text = "Check folio 8"
D --plates/items@1--> I : plates/container@1
I --content--> J : admitted illustration Block
D owns use A, part a at X[5,10), target G
D owns use B, part b at Y[0,4), target G
~~~

Names are illustrative. All IDs are local to D. N is a proposed ordinary Note specimen, separate from existing Page notes. I needs neither prose nor an association. Start with one Text child for quick creation. Admit future children through existing bilateral roles. A stable G survives replacing T and adding an image. A feature that assumes one flat string must switch to ordinary child editing for richer content.

~~~algorithmica
on deliberate compact preview of initial wording r
  require first literal colon and nonblank exact prefix
  preview unchanged prefix and exact suffix including leading spaces and later colons
  prior type present -> require explicit replacement choice
  keep fields -> no change
  accept current preview -> fill the two fields, no writer dispatch
  edit either field -> withdraw proposal
  never parse later content edits, paste, Save or reopen
~~~

Use one exclusive, non-inherited, string-only descriptor on G. Omission means untyped. Remove by descriptor ID. Reject null and empty labels as stored types. Reject whitespace-only choices. Allow a colon in a deliberately edited type. For an externally authored type `A:B`, display separate exact fields rather than reparsing `A:B:C`. No alias import or creation in this slice. An unsupported legacy carrier requires its original reader. An uncommitted draft is local. For a combined body and type revision either offer separate explicit native edits or approve a joint descriptor/text effect before promising a single Commit.

**Record costs.** A new untyped G adds two Blocks and two owned edges. Typed adds one descriptor. A one-part use adds one header and one Segment each time. A candidate link adds one Block, membership and descriptor. [Prior measurements](https://github.com/argimenes/mutable-os/blob/31def7f4835ad87dfb11745f1da3a5b5da5e13e2/metamorphosis/verification/gloss-mode-local-references-i/stage-a.md#economic-contrast) were 795 bytes per first definition, 472/470 for uses, 838 per edge under the old fixture. The extra child and membership add record overhead even if the old descriptor disappears. Stage A reports measured wire costs separately. No isolated heap measurement.

## Two independent contributions

~~~algorithmica
before installation, for each enabled trusted contribution
  require unique namespaced role after wire decoding, no existing end shadow
  add D subject end for that role, owned, 0..many, peer concrete receiver capability
  pair receiver object end, same role and kind, 1..1, peer document
  receiver supplies own capability, composition.host and appropriate presentation
    owned content subject admits document.content, sequence navigation and editable roles
  expose root movement only within admitted authoring policy
  validate whole batch and actual receiver type, scope, cardinality and connected ownership
  preserve stock root, content minimum and navigation, install once or withhold
~~~

[Role constraints](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/registration.ts#L16-L29), [registry capture and duplicate checks](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/registry.ts#L199-L245), [batch admission](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/registry.ts#L306-L328), [actual peers](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/graph-node.ts#L98-L132) and [connected ownership](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/profile.mts#L134-L172) supply most of this. The [stock installer](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/media/convert.mjs#L526-L541) installs [Foundation's fixed root](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/extensions/foundation.ts#L94-L117) before a new extension can contribute its subject end. Installing the receiver later leaves an unmatched role. Content is a principal slot and a Page edge is Page-specific.

**Recommend** fresh base declarations assembled by the host with independent extension pairs before ordinary registration. Keep an alternative single generic slot open only if its receiver constraints, ordering, role protection and principal participation can be independently specified. It would otherwise introduce a shared policy and a mixed sibling list. No later registry patch or class hierarchy. A further compatible contribution should require declarations only.

**Blocking architectural violation for reuse.** [Experimental Core](https://github.com/argimenes/mutable-os/blob/db46656a96ee091d6b0fc68a513dc21412c1956e/metamorphosis/chrysalis-i/core/supplementary.ts#L15-L35) binds one family with mandatory descriptor, relationship and attachment names. [Composition](https://github.com/argimenes/mutable-os/blob/db46656a96ee091d6b0fc68a513dc21412c1956e/metamorphosis/chrysalis-i/extensions/supplementary.mts#L15-L52) builds two member kinds. [Validation](https://github.com/argimenes/mutable-os/blob/db46656a96ee091d6b0fc68a513dc21412c1956e/metamorphosis/chrysalis-i/core/supplementary.ts#L81-L118) understands their exact payload shape. Gloss-only tests can pass while N needs fictitious companion records or a second family binding fails. Instead admit G and N together and N alone, even without Gloss rendering. Reject I on G's role and any undeclared role. [Extension First](../../constitution/extension-first-directive.md#earned-generality) makes the second declaration the discriminator.

## Reference and lifetime

~~~algorithmica
on explicit new use of an existing satellite
  prove same Open, current D, local admitted root and source extent, actual permission
  allocate a distinct Property, one identified part initially, target the root
  activation -> resolve exact current root and permitted occurrence or explain absence
  Gloss policy -> range, exclude both edges, coverReplacement, removeSegment, retireProperty
  existing Note policy -> retain its own point, affinity and same-Page eligibility

on deliberate local intellectual link
  admit only eligible roots in D, allow Gloss self-links and cycles
  predicate := authored value, formal shortcut optional
  exact duplicate by default -> withhold, permit explicit override
  preserve every distinct admitted ID, never infer a Claim or new grant
  proposed E := extension Block with one descriptor {source:G, predicate:"cites", target:H}
  require exact local endpoint integrity on admission and all affected writes
  projections read E, changing a source quotation leaves E intact
~~~

A [wire role](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/profile.mts#L141-L155) has declared ends, identity and sibling order. It has no free predicate field. A role per word would conflate user vocabulary with software admission. [Structural assembly](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/records.ts#L134-L156) places owned children and [retirement](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/structure.ts#L181-L202) rejects residual relationships. A separately admitted edge Block can therefore carry identity and payload through existing membership and descriptor history without teaching Core an endpoint schema. Its extension must prove endpoint validity and complete deletion effects even on generic paths. A loose JSON bag is insufficient. G cites N is representable in this model and survives source loss. Cross-typology eligibility, exact comparison, conflict policy and editing remain open. No foreign Document references or relationship UI.

## Minimal guarded changes for review

[Clean seed](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L714-L726) accepts new retained editors only. [Graph](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/graph.ts#L461-L480) refuses retirement while Document-owned parts remain. [Structural commit](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L742-L786) can already combine a prepared semantic edit and topology. Reuse [SemanticPlan](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L597-L616) and [part removal](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L810-L856). The missing capability is tightly limited staging against active sources and exact removals, coupled with mandatory target proof across all relevant entry points.

~~~algorithmica
on authorised intent in one Open
  outside guard capture actual selection, text, owner, epoch, revision and lifetime
  Create -> stage G, T, ownership, optional descriptor and first use on existing X
  Delete Gloss R -> preview exact G subtree, all targeting uses and parts,
    incoming and outgoing link IDs once including self and parallel links
    include any lost sources inside subtree, unaffected peers and surviving wording
    cancel -> no effect, confirm -> bind exact closure
  Retire source -> use actual owned scope and native hits, group lost parts by Property
    keep surviving parts and headers, retire empty Gloss uses, preserve targets and links
    legal remaining content -> no placeholder
    sole required Text child lost -> fresh empty sibling, new ID, no inherited marks
    conflicting rules or an owned satellite inside retiring scope -> seek precise disposition
  inside existing guard rederive actual closure and final typed image, verify same intent
    require installed interpretation, valid inverse, current grants and lifetime
    stale, incomplete, withdrawn or denied -> discard before write or delivery
  install once without callbacks, publish coherent deltas, one history entry
    preserve fatal installation handling, no retry for observer failure
  Undo and Redo -> current replay authority, exact identities, ranks, slots and extents
~~~

Propose immutable extension declarations identifying eligible reference fields, target capabilities and applicable integrity checks. The common writer should verify actual changed records and affected references on restoration, ordinary descriptor edits, Standoff creation/update/batches, moves, seeds and removal. Prevent bypass through untyped references, direct target removal or caller-supplied proof. Keep author policy in the extension. If closed declarations cannot prove closure with the accepted ports, return the exact missing check before coding. No public arbitrary transaction, family registry or extension callbacks during installation.

### Blocking permission regression

[Ink Delete](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/extensions/ink-repertoire-commands.mts#L194-L215) emits place and retire under structure. [Command admission](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/commands.mts#L415-L453) rechecks the action. [Lease](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/lease.mts#L357-L404) routes structure to the root, adds source edit for truncation and root edit for a present Standoff seed. A legal unannotated deletion among two siblings with root structure allowed and edit denied **passes** those clean checks. No seed, even an empty array, is needed.

[Experimental Delete](https://github.com/argimenes/mutable-os/blob/db46656a96ee091d6b0fc68a513dc21412c1956e/metamorphosis/chrysalis-i/extensions/ink-repertoire-commands.mts#L213-L227) always takes the compound route. [Core](https://github.com/argimenes/mutable-os/blob/db46656a96ee091d6b0fc68a513dc21412c1956e/metamorphosis/chrysalis-i/core/supplementary.ts#L151-L189) includes root, retired IDs and parents. [Lease](https://github.com/argimenes/mutable-os/blob/db46656a96ee091d6b0fc68a513dc21412c1956e/metamorphosis/chrysalis-i/application/lease.mts#L361-L375) edit-checks them. The same operation now **fails** even with no Gloss. This contradicts [authority discipline](commission.smp#AtomicityAndPermissions). Existing annotation successes do not exercise this actor.

~~~algorithmica
ordinary unannotated retirement -> retain exact structure-only route and cost
existing authored seed or truncation -> preserve its existing grant checks
actual semantic changes -> edit on affected source participants under native dispatch
  remove X part while Y survives unchanged -> internal proof consumes no Y grant
descriptor or text revision -> existing edit grant on actual changed owner
new first association -> structure on Document, receiving seed edit and changed source edit
deny last actual mutation -> no installation, history, dirty transition or publication
~~~

[Participant admission](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/lease.mts#L165-L192) follows [changed text records](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L365-L381). Creation with direct descriptors already has [seed restrictions](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/graph.ts#L190-L217). Do not weaken these or infer an edit grant on every prospective child. The fresh empty replacement is limited to the approved case. Foundation requires one content member, never a universal text minimum. R applies to Gloss alone. [Ink collection](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/extensions/ink-repertoire-commands.mts#L84-L98) walks known Ink roles and holds Note edges and Ghost Text. A new subtree proof must follow actual admitted ownership, including non-content roles, without relaxing those holds.

## Principal view and costs

[Stored Folio](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/host/folio-source.mjs#L16-L32) currently [requires core content on owned edges](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/extensions/folio-profile.mjs#L119-L132). [Live Folio](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/mutable/providers/folio.mjs#L235-L245) asks for content after admission. [Edition](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/extensions/edition.mts#L198-L211) walks all owned roles. Neither skipping unknown edges nor silently dropping children proves eligibility.

~~~algorithmica
on cold admission or relevant membership change
  validate actual bilateral roles, type, descriptors, targets and principal participation
  preserve full membership for manual Save, project only eligible reading children
  require sole Spread, both Leaves, source, reconstruction order and valid frames
  reject supplementary frame nomination and principal substitution in both paths
  if provider missing -> preserve original, explain recovery, withhold unsafe writable access
  keep ordinary text copy, refuse unsupported structured closure
  explicit Save -> write committed D only, exclude draft, keep secondary coverage independent
  independent Open -> latest successful managed image, fresh handles, no live mirroring
~~~

Share the interpretation at the verified image boundary. Compare [experimental detached admission](https://github.com/argimenes/mutable-os/blob/db46656a96ee091d6b0fc68a513dc21412c1956e/metamorphosis/chrysalis-i/extensions/folio-profile.mjs#L120-L148) per extended stored read. Prefer a checked wire pass or reuse exact generation evidence where available. Do not weaken proof for speed. Preserve References, Probability, Threads, margins and [existing native index semantics](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/host/native-index-projection.mjs#L103-L139). No new persistent index. Charge explicit demand and R to relevant local populations, structural edits to touched sibling lists and history, source loss to retiring scope and affected parts. Ordinary typing and unrelated deletion must avoid new full scans, grants and I/O.

## Stage A correspondence

[Construction decisions](construction.smp#NativeRepresentation) govern this review. [Provider](../../chrysalis-i/extensions/gloss.mts) and [composition](../../chrysalis-i/extensions/document-members.mts) supply concrete declarations. [Internal rules](../../chrysalis-i/core/local-references.ts) attach to captured native definitions. No public transaction or SDK type was added.

~~~algorithmica
composeDocument before exposing the host registry
  for each contribution require a distinct qualified role and independent concrete receiver
  retain Foundation navigation, principal minimum and native registry validation
  install owner subject and one required receiver object end together
  bind immutable membership, optional use and reference field declarations to installed objects
  absence of both optional contracts -> valid independent member
  unknown receiver, shadow or incompatible placement -> refuse

on explicit Commit
  blank input -> omit descriptor
  whitespace only -> retain draft and ask for correction
  nonblank -> preserve exact spelling, including colons
  T.text = entire current wording, never infer classification
  never persist an interpretation flag or a second copy of T.text

registered Gloss command -> detached Assembly -> current lease -> guarded owner
  create G under D.gloss/items@1, T under G.content and one active Document use of G
  bind hidden intent to this plan once, validate actual receiver, placement and preimage
  use existing seed rules for initial descriptors and receiving root edit
  admit edit on each actual changed source and revalidate structure before installation
  cancellation, stale revision, revoked lifetime or denial -> discard staging
  publish once and retain native inverse

previewRemoval in one Open at one revision
  enumerate G subtree, all targeting uses and parts, other departing source parts
  E = gloss/link@1 under gloss/links@1 with required gloss/local-link@1
  require E.source and E.target resolve to G typology in D on cold admission
  retain predicate verbatim and identity by E, even for equal triples
  include each incoming, outgoing or self E once, retain unrelated peers
  refuse generic invalid descriptor edits, direct retirement, unsupported seeds and retargeting
  confirmRemoval -> consume exact preview ticket, recompute under guard, reject mismatch
  one native inverse restores membership slots, IDs, text, values and extents
  no C authoring, final relationship representation remains open
~~~

[Standoff effect](../../semanticon/editor/standoff/behaviour.alg.md#stage-a-local-associations) · [Folio admission](../../semanticon/applications/folio/native-spatial.alg.md#stage-a-supplementary-members) · [Flint controls](stage-a.stx). The former requirement to read an unchanged survivor is superseded by the explicit distinction between internal validation and disclosure. A live lease supplies permitted inspection. The authorisation callback has no separate read operation.

## Independence Refinement I

[Mandate](refinement.smp#Independence) · [composition](../../chrysalis-i/extensions/document-members.mts) · [use proof](../../chrysalis-i/core/local-references.ts) · [provider](../../chrysalis-i/extensions/gloss.mts) · [ordinary mutation](../../chrysalis-i/core/standoff.ts).

~~~algorithmica
install contribution
  membership -> actual bilateral subject, receiver, cardinality and movable roles
  reference -> optional installed use and target type or exact descriptor fields
  authoring -> freeze only the explicitly requested guards on those native definitions
  Gloss requests firstRange, wholeUse, confirmedClosure
  E requests restoreOnly, installed only for incident qualification
  neutral P requests none, has its own positive-range annotation

on generic structural creation
  validate actual receiver, payload, owned composition, fields and seed grants
  ordinary P with zero uses -> admit, irrespective of sibling count or presence of Text
  firstRange -> require trusted compound intent and exact guarded first placement
  restoreOnly -> refuse creation and ordinary descriptor change
on ordinary mutation
  local reference -> require current owner and actual eligible target
  retarget -> reprove old and new targets, charge actual source edits
  extent changes -> obey native annotation policy and existing grants
  wholeUse -> one new part initially, no manual rewrite, redirect or part surgery
  automatic rebasing and split -> preserve native path
on retirement
  confirmedClosure -> require confirmed R
  ordinary P -> refuse surviving references, allow unreferenced retirement
  new descriptor or seeded use cannot name a simultaneously retiring target
  retiring source -> keep surviving constituents and only remove actual lost parts
~~~

[Draft gate](draft-gate.md) and [Flint interaction](stage-a.stx) distinguish temporary capture from native content. [Flint provider](../../chrysalis-i/mutable/providers/flint-gloss.mts) mounts the same G through the Edition. [Ink insert](../../chrysalis-i/extensions/ink-repertoire-commands.mts) accepts Text under the opted-in root. Existing formatting controls apply to selected native text. The media host has no global move registration. A provider command prepares one ordinary adjacent placement under G with its current structure grant. Other parents and the global command catalogue retain their prior operations.

## Glossary

[Role](../../ontology/glossary.md#term-role) declares an endpoint. [Capability](../../ontology/glossary.md#term-capability) describes eligible participation. [Block Property](../../ontology/glossary.md#term-block-property) is a descriptor. [Segment](../../ontology/glossary.md#term-segment) identifies one anchored part of a use.
