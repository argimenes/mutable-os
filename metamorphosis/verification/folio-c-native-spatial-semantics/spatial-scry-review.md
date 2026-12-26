# Spatial Scry I · IMP-I-026 submission for Human Approval III

[Authority](spatial-scry-i.smp) at `37e9efe9d69df4a0125eb9396bb98ccb3779330f` refines [direct A1–A4](../../semanticon/applications/folio/native-spatial.alg.md). The [provisional proposal](provisional-associations.md) has a separate decision. No acceptance or consolidation here.

| Boundary | Revision |
| --- | --- |
| Accepted integration | `963bc6a6c3ebd7c6bf0f43474ba6cd55077d8762` |
| Historical design | `49d9d6d7b3c4566022eb32aabac62093b7f5c28c` |
| Reviewed design, both ancestors verified, same Chrysalis tree as integration | `e673de5cfa98e202ed66723465c5301818640cae` |
| Amended requirements, presentation and failing witnesses | `f67d0a2ba4d6fe6f52f1f29dcd134a19f7d34317` |
| Tested source, including witness corrections | `2d970e96b075dca1b47896828b43ccdd80cdb39e` |

## Walkthrough and timeline

~~~algorithmica
Open stored → verify owner, token and client → publish private selection port
Select backwards on page 2 → local UTF-16 14 → 6, scalar 13 → 5
  add the native prefix at gap 43 → T, 56 → 48, wording Landucci
Invoke → take once from issuing Folio → admit Graph reader → fit against clipped quote
Search Name → two distinct targets → no nominee
Search Alias for diarist → Enter on Luca nominates → query Enter confirms
  recheck observation, gesture, current editor, range, edit admission and suppression
  dispatch one Property → update italic run and dirty indicator, leave earlier Flint unchanged
Repeat → Opened Document Linked Text finds Luca before Save
  default excludes exact duplicate → uncheck → fresh Link → two independent Properties
Undo → one → Redo → two → Undo → one
Manual Save → acknowledge one replacement → Edit in Flint → fresh native image
~~~

| Step and breakpoint | Authority, work and failure boundary |
| --- | --- |
| A1 · [openPublication](../../chrysalis-i/mutable/providers/folio.mjs), [readSelection](../../chrysalis-i/mutable/providers/folio-spread.mjs) | Stored mount only. Use F2's painted page and nested DOM prefixes. Validate original owners before allowing one interval. Preserve direction, exact wording, view and page lifetime. A multi-frame copy still cannot author. |
| A2 · [spatialPublisher and spatialScryDefinition](../../chrysalis-i/mutable/providers/folio-scry.mjs) | One private launch argument and matching scoped ticket, consumed before investigation. A source ID alone fails. Desktop pins both lifetimes. Recheck Cabinet binding, issuer, editor epoch, revision and exact slice. Page retirement or another owner revision cancels work. The guard exempts only synchronous self-install. Changing the Desktop's selected publisher can independently revoke the borrow. |
| Placement · measureSelection | One retained DOM Range, visible fragments and existing Scry fit. Refit on demand in one animation frame. Recheck clipping before write. No safe lane means refusal. Cancel releases observers and returns eligible Leaf focus. No synthetic TextSurface. |
| A3 · [mountScryPassagePanel](../../chrysalis-i/mutable/providers/scry-workstation.mts) | Share radio choices, canonical query, saved demand, live membership, paging (20 rows), nomination, Details, key routing, double-click and observation recheck. One input installation shared with [contextual Scry](../../chrysalis-i/mutable/providers/scry-context.mts). Only the restricted control set mounts. [Composition](../../chrysalis-i/mutable/app.mjs) lends Graph read only. No creator registration changes. |
| Consent · [requireDirectLink](../../chrysalis-i/mutable/providers/folio-link.mjs) | Before confirmation and at effect, use current edit eligibility and intersect this native range. Resolve whole extents by header handle only for possible duplicates. Multiple Segments disprove equality. Unknown qualification with no proof withholds under suppression. Disabling skips this query. Policy change replaces intent. [confirmScryMention](../../chrysalis-i/mutable/providers/scry-operations.mts) and [writeInkRange](../../chrysalis-i/mutable/providers/flint-context-menu.mts) retain final target and lease checks. |
| A4 · [paintReadingMarks](../../chrysalis-i/mutable/providers/folio-layout.mjs), bindPassages, installHistory | Reuse cuts. Skip disjoint slices before reading native runs. Sort clipped start/end events, count active faces and emit wording once. The count is visual depth, never identity. Replay with the current lease's history commands. Manual Save alone publishes. Existing discovery runs independently. |

The workstation retains its own current request, page and scope-specific observations. Live scope may traverse the opened editor's typed reference headers and rank matching membership. Saved Linked Text uses existing indexed demand. Neither query requires a second corpus traversal or an editor snapshot. The isolated instance holds no permanent candidate cache. The native Property and Segment survive reflow independently of any mounted fragments, preserving later navigation options without building an inventory.

## Qualification and reconciliation

- Baseline on the unchanged design executable failed at “stored continuation needs Scry” with zero commands instead of one. The guard module was absent. During construction the browser exposed a mistaken mock header field. Both comparison and fixture now use native header.id. Opening while Folio stays mounted exercises an actual native delivery rather than the closed-image token shortcut.
- [Chrome journey](evidence/journey.json) on the [prepared image](../folio-spatial-fidelity-i/evidence/initial.ink) and its archived PDF. No new import. The selected run survived query changes. Only the second spelling gained the clipped underline with original italics. One replacement. The fresh Flint response matched the saved SHA-256, Property p2, Segment s2, Block, qualified target and [48,56). Fresh Flint painted the Entity underline. The earlier tab retained the original text and no underline. Authored identities were compared in the delivered native image. DOM handles are local.
- [Focused guard](evidence/guard.tap) controls revision and access at the admission boundary. Five intersection queries for five enabled eligible comparisons, zero on denied, stale or unchecked calls. Unrelated editor revision passed. Exact equality skipped, multi-Segment, partial overlap and different Entity admitted. Unknown identity withheld only with suppression. Browser observed Knowledge inquiries and no knowledge-write.
- Scoped semantic delta review of the above base/head. Realised obligation covers the new direct route, preserved meaning covers independent Opens, read-only original and preview, existing search and writer ownership. Materialisation choices are the ephemeral ticket, DOM Range fit and local run depth. No Core, SDK, host privilege, schema or Flint reviewed-exclusion change. The provisional proposal is a separate innovation. No blocking discrepancy found in the inspected scope.
- Legibility review traced each row from the caller to the decision and release. Sampled requireDirectLink against its name and signature. It checks admission and throws before effects. Only writeDirect installs. No new signature over six parameters. The workstation closure shares existing state, the narrower spatial interface omits review and replacement. The source owns the lease. This is implementer review. External independent assessment and Human Approval III remain pending.
- Limits include no mounted permission revocation or sibling edit race, no full paging, cancellation, IME, placement or keyboard matrix, no direct saved discovery convergence assertion, no import, corpus or general Scry requalification. No provisional execution.

## Reproduction

In `metamorphosis/chrysalis-i` at the tested revision with Node 22.12 and installed Chrome, the following checks passed.

~~~sh
npm run check
npm run build:mutable
node --experimental-strip-types --test test/folio-spatial-scry.test.mjs
node --experimental-strip-types qualification/folio-c/browser.mjs
~~~

Append `--play` to the browser command for a separate disposable Cabinet. Open Letter.ink in Folio, turn Reconstruction to page two, select Landucci and choose Scry. Name finds Luca and Marco. Alias “diarist” finds Luca. After Link, choose Opened Document for unsaved Linked Text. Control-C retires the specimen. Keep its private URL local.

## Glossary

[Text gap](../../ontology/glossary.md#term-text-gap) counts scalars from the indicated origin. [Segment](../../ontology/glossary.md#term-segment) identifies one native extent. [Qualification](../../ontology/glossary.md#term-qualification) covers the stated evidence only.
