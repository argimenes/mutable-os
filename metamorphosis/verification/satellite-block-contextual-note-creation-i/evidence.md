# DW-018 · Construction I

[Commission and Approval II](construction.smp) · [Algorithmica and R1](recovery.alg.md) · [Semantex](presentation.stx) · [Authorised checks](qualification.md)

| Pin | Revision |
| --- | --- |
| Accepted integration and baseline | `bb5d9809df2fbd418175472ee1af6d956d858980` |
| Approved review | `69ff4219f4f1fc9bb639f26ee3cebed365f5a877` |
| Approval and R1 before construction | `f8260d08a59d6ec673b3d529b1f1c8c5d6171070` |
| Tested product, native group and initial browser driver | `45b9039fdb055a95c894f59e0591791d482f5e31` |
| Served app.js SHA-256 | `3c3653b95e0cddfdb83d88f324f60d87286562cd83115ad6361f8d7ec8366255` |

## What ran

[Baseline](evidence/baseline.log) on the actual integration with stock mediaServices, in-memory resolver and a new Ink Page. Check `commandRegistration('ink/create-linked-note@1')` on the lease, dispatch `inkAddNote` south, then `createProperty` on the source at gap zero After. Registration absent. Stock Text creation advanced one revision with zero uses. Association advanced it again. This establishes a missing entry point and two existing writes. No failing behavioural assertion is claimed for an absent command.

A and C ran the [listed commands](qualification.md) unchanged under Node 22.12.0. [N1–N3](evidence/native.log) passed 3/3. [Gloss R4](evidence/gloss.log) and [Ink ownership](evidence/ink.log) each matched and passed exactly one case with zero skips. [TypeScript](evidence/typescript.log) and [production build](evidence/build.log) exited zero. [Initial pilot validation](evidence/pilot-before-refresh.log) reported changed source fingerprints and line locations. After inspecting the affected sites, `python3 metamorphosis/semantica/generate_pilot.py` refreshed only locations.xml. [Validation](evidence/pilot.log) passed with 3,264 references. Structural agreement alone conveys no acceptance. Terminal colour and trailing whitespace were removed from transcripts.

| [Native group](../../chrysalis-i/test/contextual-note.test.mjs) | Observed |
| --- | --- |
| N1 | North absent with plain Text, south present with an equal-worded sibling and incoming Bold [0,3), Italic [1,4). Scalar 4 at character gap 3, After then Before. Each emitted one complete revision from clean, edited the source and root, then checked root structure. Exact inverse and replay retained the earlier sibling. |
| N2 | Stale even after inverse. Denial of the last root structure grant after seed admission. Real detached placement redirected north to south and rejected by full-image comparison. Each immediate before and after inventory matched. |
| N2 · R1 | Real native runtime, command admission and two createResidentLease clients on one resident. Re-delivery of the original ticket to the sibling at equal owner, epoch and revision failed with “Wrong joint point issuer”. A second native writer configured with semantic authoring disabled rejected the plain first-only point with “Semantic authoring disabled”. No fake permission or test switch. Both fixtures held revision 6 and two prior deliveries, preserved work, membership, dirty state, history and draft, then replayed the pending source insertion. |
| N3 | Manual Save, fresh independent Open and second native capture preserved ordered memberships and wire Standoff including opaque p1–p3 and s1–s3 IDs. Removing the use left the Note editable. |

## Chrome and correction limits

[Driver](../../chrysalis-i/qualification/contextual-note/browser.mjs) · [Initial stop](evidence/browser-first.log) · [Journey with resumed checkpoint](evidence/browser.log) · [After continued editing](evidence/reopened.png)

One stock scenario, one disposable River.ink. Seed with `node --experimental-strip-types qualification/contextual-note/browser.mjs seed "$cabinet"` from Chrysalis. Establish stock Cabinet knowledge with `openCabinetKnowledge(cabinet).close()`. Start `MUTABLE_PORT=0 MUTABLE_SETTINGS_DIR="$settings" node --experimental-strip-types mutable/server.mjs --cabinet "$cabinet"`. The driver exports `journey(page, url, cabinet)` for Chrome via the existing atlas-viewer Playwright installation. Its command entry uses `run "$cabinet" "$url"`.

The first attempt stopped on an immediate computed weight assertion before any receiving edit. Its tab closed. Repeated setup on the same unchanged specimen with a driver wait for the exact **Compare** run to paint. Chrome 159.0.8154.113 verified Shift+F10 at gap 9, first focus on Placement, no selected role, Footnotes, Before insertion, typing, native Bold and draft Undo/Redo. During drafting, V8 precise coverage recorded 32 writer publications, zero receiver nomination invalidations, zero independent full captures and zero manual Save captures. The receiver remained at revision 2 after Cancel and return, with identical stored bytes. This is one bounded observation.

Cancel returned to the opener. Escape restored source focus. Reopening required Use this point and placement choice again. Bold and affinity survived. Commit restored focus at gap 9. The Drawer showed †. Document Undo removed the Footnote and Redo returned it. Bytes remained unchanged until manual Save. Property p2, Segment s2 referenced `14e12599-c491-4e00-a2d1-cfe5dc77a3cb` at 9 Before.

After reload two tabs for the same file were visible and the first Drawer action reported “Place the caret in editable Text first.” Resumed in that same Chrome page by clicking the visible passage before setting the caret. The Drawer showed † and Before insertion. Confirmed the same individual ID and typed an exclamation mark into each Text. Zero page errors. The screenshot retains the earlier status. The returned driver waits briefly for tab restoration and activates the source explicitly. Its combined corrections have not been replayed end to end. Product code was unchanged throughout. No other browser scenario, broad suite or performance benchmark ran.

## Correspondence and targeted reconciliation

Implementing agent's review against the approved review and R1, pending independent assessment. [DW-018](../../semantica/deferred.md#L24) has no dedicated accepted Implementation Register ID at the base. Preserve [IMP-I-034](../../semantica/implementation-register.xml#IMP-I-034) governed by `19ae23f18fb2618ea1c3e5a75e878ab90fbb4734` and [IMP-I-035](../../semantica/implementation-register.xml#IMP-I-035) by `9d65cfbe4b52952663d7c3c4f4a8d8fec13e10fa`. No acceptance or register closure proposed here.

~~~algorithmica
Flint point → current Text, nearest Page, eligible role and actual first slot
  Window lends native T → type and style there, withdrawal releases only occurrence
  Commit → snapshot T once, translate local extents, issue one command
    bind L,E,r and compare entire detached request before structural projection
    under guard prove active source, reciprocal placement, new individual and point
    final grants and live occurrence → one writer installation and existing replay
    receipt → verify issued handles and placements before release
    interrupted → hold draft and identify attempted individual, never retry
~~~

- **Realised obligation.** [Gesture](../../chrysalis-i/mutable/providers/flint-context-menu.mts#L363-L370) and [Window draft](../../chrysalis-i/mutable/providers/flint-notes.mts#L46-L341) implement [Flint Semantex](../../semanticon/applications/flint/presentation.stx). Tabs lend one owner. Ink authoring exposes read-only recovery. Close checks include draft revision and provisional composition. [Scoped form](../../chrysalis-i/mutable/providers/context-menu.mts#L438-L469) keeps native focus and releases its submit lock on refusal. The styling reuses existing menus and flow.
- **Preserved meaning.** [Native emphasis](../../chrysalis-i/extensions/composition-emphasis.mts) factors the Gloss capture and translation checks. The Drawer and [Ink provider](../../chrysalis-i/extensions/ink-note-composition.mts#L18-L109) share Page resolution. Unlinked creation and unlink stay independent. [MI-010](../../semantica/misunderstandings.xml#MI-010) gives no mandate to detach authored uses when an unpublished nomination expires.
- **Approved addition.** [Stock registration](../../chrysalis-i/media/convert.mjs#L542) → [one-shot plan and receipt](../../chrysalis-i/extensions/ink-note-composition.mts#L152-L378) → [lease](../../chrysalis-i/application/lease.mts#L361-L389) → [issuer](../../chrysalis-i/core/local-references.ts#L376-L395) and [guarded placement](../../chrysalis-i/core/local-references.ts#L474-L565) → [first-only guard](../../chrysalis-i/core/document.ts#L727-L740). The discriminating sibling lease fails despite equal resident coordinates. [History](../../semanticon/editor/authoring-and-history/behaviour.alg.md) and [Standoff](../../semanticon/editor/standoff/behaviour.alg.md) record the scoped delta. No new public contract, vocabulary in Core, store, coupled retirement or identified architectural violation.
- **Work and legibility.** Reviewed actual callers, contracts, Glossaries, effect order and refusal boundaries. No new signature over six arguments. The menu closure holds occurrence guards only for the interaction. The one Window holder owns the graph and a short recognition excerpt. Explicit character validation reads the source Text. Preparation and private comparison follow draft content and marks plus affected siblings and ancestors. No added per-keystroke receiver traversal. Existing writer history owns replay. No new durable caches. Retained and unresolved installation branches were inspected using [existing correction evidence](../editor-root-independence-i/stage-c-correction-i.md), without new fault injection.

## Play and custody

Open **River.ink** using the private launch link. In **The river bends below the old bridge.** place the caret after **river** and press Shift+F10 or right-click at the gap. Choose **Create and link Note…**, **Footnotes**, **Before insertion**. Compose and Commit. Try Undo, Redo and manual Save. Cancel keeps authored work available for explicit resumption in this Open.

Codex owns isolated `/Users/iianneill/Documents/GitHub/mutable-dw018` for concurrent review and live play without switching the integration or the user's active checkout. Shared canonical root, Chrysalis and atlas-viewer node_modules links, generated dist/mutable, session `/tmp/note-dw018.KCzqEdOk`, fresh Play Cabinet and Play-settings, loopback listener PID 23282 port 49504. The qualification listener stopped after Chrome closed. Protect live dependencies until authorised consolidation or abandonment, then apply standing retirement checks. All Mutable OS data remains ephemeral. No remote retirement.

## Glossary

[Gap](../../ontology/glossary.md#term-text-gap) counts units before a boundary in one Text. [Occurrence](../../ontology/glossary.md#term-occurrence) is a mounted presentation. [Lease](../../ontology/glossary.md#term-lease) grants scoped access. [Qualification](../../ontology/glossary.md#term-qualification) records bounded checks.
