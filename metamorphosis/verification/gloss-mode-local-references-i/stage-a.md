# Gloss Recovery I · Stage A review

[Construction authority](stage-a.smp) · [Decisions](decisions.md#stage-a-disposition) · [Controls](presentation.stx#FlintStageA) · [Executable](https://github.com/argimenes/mutable-os/commit/db46656a96ee091d6b0fc68a513dc21412c1956e)

**Ready for independent assessment and Human Approval III.** The review branch is `review/gloss-mode-local-references-i`. The accepted branches and roadmap are unchanged.

## Try it in Flint

Open **Play.ink** in the disposable Cabinet supplied with this return. Place the caret in **Verrocchio**, click **Gloss**, write `atelier: workshop`, choose **Type and wording** and press Enter. On **Botticelli**, choose **Gloss → Use existing Gloss** and confirm the same thought. Use **Inspect Gloss** to edit both from either passage or detach one. Erase the last marked word, then open **Unattached Glosses**. Save manually. A visible draft stays outside the file.

For a fresh isolated run from `metamorphosis/chrysalis-i`, build with `npm run build:mutable`, then run `node --experimental-strip-types qualification/gloss-a/browser.mjs --play`. Use the printed local URL. Interrupting the harness removes only its disposable fixture. The launch credential stays out of Git.

## Qualification at db46656a96ee091d6b0fc68a513dc21412c1956e

| Witness | Observed |
|---|---|
| [Before construction](stage-a/baseline.tap) | Both initial cases failed on the unknown create command at `7167ff5c7870a997306502047f0272a5665f2093`. No implementation intervened before capture. |
| [TypeScript and Mutable build](stage-a/build.log) | Both exited successfully on Node 22.12.0. [Browser diagnostics](stage-a/browser.log) contain experimental type-stripping notices. |
| [Mounted journey](../../chrysalis-i/qualification/gloss-a/browser.mjs) and [saved result](stage-a/mounted.json) | Chrome 159.0.8154.113, one Flint journey. Cancel, Shift-Enter, synthetic composition keys, deliberate keyboard suggestion, novel type, focus return, nonzero shared SVG path and plain clipboard on marked text passed. Reversed selection overlapped the word. Enter preserved plain colon prose despite a matching suggestion. |
| Shared and unattached editing | Reuse at the second word, inspect both, edit once, detach one, delete remaining wording, edit the survivor, cancel then confirm deletion, Undo and Redo passed. Stale source refused and the draft remained copyable. Save excluded a draft. Reopen retained plain `motif: literally`, definition `a9b6503f-d0aa-45da-98ae-8345ceccaddd`, use `p2` and part `s2` at [0,10). No page errors. |
| [Eight native cases](../../chrysalis-i/test/gloss-stage-a.test.mjs) within [38 passing checks](stage-a/native.tap) | No failed or skipped cases. For [5,10), two scalars at 5, 10 and 7 yielded [7,12), [5,10) and [5,12). Whole replacement retained identity at [5,8). Pure loss retired the use. Split at 7 yielded two distinct parts. Retiring the left source preserved the right part under denied right edit. Denied left mutation failed intact. Last required Text Block retired with a fresh empty successor, reversible with exact IDs. |
| Incident closure | Two G uses, another H use, G→G, G→H twice, H→G and H→J. Changing incident edges or uses invalidated a preview. Forgery, descriptor removal, invalid attachment, movement, retargeting, structured copy and denied last mutation refused. Confirm removed G, both uses and four distinct edges. H→J, H, J and text survived. Undo compared descriptors, membership and Standoff records. Redo and saved Open matched. |
| Preservation | Stored and live Folio compositions equalled the original. Wrong role, receiver, frame and absent vocabulary refused. Unsupported acquisition preserved original bytes. Restored providers reopened the same image. Independent Opens shared the managed binding only. The second successful Save won. Native Note point, wording edit, unlink and existing retirement hold passed. Focused controls covered character addressing, Edition ink, navigation work, Folio References, Distribution, Scry, owner transactions and split replay. |

Two setup corrections matter for reproduction. The schema 1 Folio sample carries Block-local marks, so its in-memory schema 2 fixture supplies those explicit owners. Independent writers share a resolver through `openIndependentResource`. Separate resolvers correctly reported a conflicting destination. The browser also checks for a restored tab before requesting another Open.

~~~sh
npm run check
npm run build:mutable
node --experimental-transform-types --test test/{gloss-stage-a,character-standoff,edition-ink-observation,flint-navigation-work,folio-distribution,folio-references,folio-spatial-scry,semantic-split,owner-transaction}.test.mjs
node --experimental-strip-types qualification/gloss-a/browser.mjs
~~~

## Economic contrast

[Native counters](stage-a/native.tap) use a fixed 16-scalar source and a two-space schema 2 image of 892 bytes before additions. Each trial adds UUID members, 48 ASCII bytes of raw wording, two single-part uses and one self-link with predicate `supports`. Remove one record group from the captured JSON for the byte difference. Counterfactuals are never installed.

| Definitions | Bytes | Blocks / memberships | Definition first / last | First / additional use | Relation | Definition slots before → after append |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 3,467 | 4 / 3 | 795 / 795 | 472 / 470 | 838 | 1 → 2 |
| 100 | 82,262 | 103 / 102 | 795 / 796 | 472 / 470 | 838 | 100 → 101 |

[II estimates](decisions.md#economic-check-for-ii) match 795, 470 and 838 for the assumed record separators. Opening the empty Standoff array costs two more bytes. Ninety two-digit sibling ranks add 90 bytes. The 232-byte extra-part illustration was not remeasured. [Structural staging](../../chrysalis-i/core/structure.ts#L132-L145) clones the touched sibling sequence once and retains its inverse. Slot counts are observed list lengths, with copying inferred from the writer. Denial can still pay preparation cost.

Each unrelated edit charged two Block lookups, one transaction and zero whole-text reads, mark inventories, segment visits, changed segments or Block listener deliveries. Each denied append changed zero revisions, transactions or deliveries. The owner listener separately saw one successful edit. These are work counters. No elapsed-time target, heap peak, retained heap after withdrawal or native OS IME claim follows. No lightweight fixture isolates those heap lifetimes. Native history and view release have targeted regression controls.

Opening a panel materialises local definitions and attachment headers. Reuse rows and delete previews can be large. Prefix matching scans local labels up to six visible matches. Deletion enumerates eligible uses and relation siblings. Extended stored Folio preflight currently constructs and disposes a detached native runtime per checked image, including repeat asset checks. This is a full-image cost outside typing. [Native indexing](../../chrysalis-i/host/native-index-projection.mjs#L104-L132) retains structural records and limits lexical contribution to text-capable providers. [Edition traversal](../../chrysalis-i/extensions/edition.mts#L201) excludes supplementary members. No new search storage, service or per-key subscription was added. Index behaviour was inspected, without a separate corpus run.

## Semantic reconciliation and Algorithmica balance

Compared the review base `38724bf4784b6acea6800f08088f036a1ef9dba0` with the tested executable against accepted `f2700039c2488bc857170316647d97ec886b97ee`, design `dc2781a70eff1a910420df2c8d5e9d5012642390` and [Stage A](stage-a.smp). No accepted implementation ID for this increment was found. Preserve IMP-I-033 at its governing `288c275f6e798de773062742d445db26d536435f` and MI-010. No register closure. This is the implementer's targeted review.

~~~algorithmica
on composeDocument in extensions/supplementary.mts
  extensions/foundation.ts -> fresh uninstalled batch
  extensions/gloss.mts -> two reciprocal receiver pairs, descriptors and typed attachment
  media/convert.mjs -> install once, require providers before writable acquisition
  core/graph.ts -> validate actual owner, receiver, descriptor and local endpoints
  extensions/folio-profile.mjs -> reject frame nomination in both adapters
  host/folio-source.mjs and mutable/providers/folio.mjs -> principal composition only

on command from mutable/providers/flint-gloss.mts or extensions/ink-repertoire-commands.mts
  application/commands.mts -> detach registered intent with private preparation identity
  application/lease.mts -> bind epoch and final checks to issuing lease
  core/supplementary.ts -> derive exact changes inside writer guard
    create -> fresh independent member plus one current active source
    target -> reprove selected member, all targeting parts and distinct incident IDs
    source -> query retiring Blocks, group actual lost bindings by header
      if sole required text -> include fresh empty sibling in same membership edit
      leave unchanged surviving bindings and intellectual links alone
  core/document.ts and core/standoff.ts -> prepare semantic half before guarded installation
  require root structure and root edit plus changed members, parents and affected sources
  stale, unsupported or denied -> discard both halves
  admitted -> install once, retain exact inverse, publish after both halves
  core/block-publication.ts -> skip retired primary, deliver surviving participants
  existing history -> replay original images under current replay authority
  ordinary edit, reuse and detach -> existing descriptor or Standoff grants
~~~

**Preserved** native word coordinates, manual Save, structural checks, independent writers and point Notes. **Realised** the three approved effects and normal marks. Previously a Document-owned part vetoed retirement. Now only proved loss passes, even when a surviving part is read-only. **Materialisation** uses a private weak association for detached plans, a one-use preview and a temporary popover. These mechanics remain reviewable. No new public transaction primitive or blocking architectural violation was identified in this scope.

| Concept | What it is | What it does | What determines it | Dependencies | Excludes |
|---|---|---|---|---|---|
| Gloss | Independent thought | Carries wording and reading | Owner and definition ID | One required descriptor | Source ownership |
| Type | Chosen prefix | Names a reading | First colon and deliberate choice | Exact raw spelling | Automatic classification |
| Use | Document Property | Associates parts | Property and Segment IDs | Local definition and active text | Copying the thought |
| Incident relation | Directed local Block | Connects peers | Own ID and exact endpoints | Both local members | Triple deduplication |
| Guarded effect | One prepared assembly | Couples structural and semantic changes | Registered intent and actual closure | Live grant, epoch and revision | Arbitrary transactions |
| Compact inventory | Transient local read | Offers reuse and unattached access | Current admitted membership | One live panel | Full Register, lanes or durable index |

[Source Algorithmica](source.alg.md), [recovery](recovery.alg.md), [Standoff](../../semanticon/editor/standoff/behaviour.alg.md), [Folio](../../semanticon/applications/folio/native-spatial.alg.md) and [Flint Semantex](../../semanticon/applications/flint/presentation.stx) carry the decisions. Prose records rationale, observations and limits. Review covered names, callers, coordinate units, authorisation timing, shared geometry, bounded work and glossary targets. Starter spellings, six visible choices, panel position and ochre underline are mechanical choices for play.

**Held** B, F authoring, C, D3, Z1–Z2, join, redirect, individual part moves, special conflicting retirement policies, structured interchange, expanded indexing, conversion and Note extensions. DW-008 and DW-018 remain comparisons. DW-068, DW-069, DW-071 and DW-077 remain open within their existing dispositions. No reactive domain qualification, broad browser matrix, live AI, migration, benchmark suite or production acceptance.

**Workspace** Codex retains `/Users/iianneill/Documents/GitHub/mutable-gloss-a` for independent review and play. Existing specimens were in use or held. Root, atlas-viewer and Chrysalis dependency links use the canonical speedy-ts-reactive installation. Keep generated Mutable output and the temporary `gloss-a-khxo7t/Cabinet` while play remains active. Reconsider after authorised consolidation and release of play. No cleanup of other sessions.

## Glossary

- [Property](../../ontology/glossary.md#term-property) identifies an authored association.
- [Segment](../../ontology/glossary.md#term-segment) identifies one part in a Text Block.
- [Gap](../../ontology/glossary.md#term-text-gap) counts preceding Unicode scalars within that Block.
- [Revision](../../ontology/glossary.md#term-revision) identifies the current writer publication.
