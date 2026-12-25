# Folio Recovery I · Human Approval III review

**IMP-I-024 · submitted for independent review.** [Requirements](../../semanticon/applications/folio/intent.md) · [Semantex](../../semanticon/applications/folio/presentation.stx) · [Algorithmica and source map](../../semanticon/applications/folio/behaviour.alg.md) · [Decision ledger](design.md) · [Repertoire](repertoire.md)

| Checkpoint | Revision |
| --- | --- |
| Accepted integration | `3826dfc1e935c47c8b9bb0caf135391a9b95795c` |
| Independently reviewed design | `11c42dca3309ab83b900598824200c8074ace889` |
| [Approval II and Q1](approval-ii.smp) | `16aca712e78d57dd0ae9594a95c2e4fc0c1fc840` |
| [Separate host decision and provisional ceilings](host.smp) | `67a9d9f947aed6342608248c6541831b10bb05ae` |
| [Baseline discriminator](evidence/baseline.log) | `83dbe103cd08762e698caf546256191ae7156600` |
| A · native Open and continuous reading | `379250cf8e2579dfdf1e67e54bcc5f424f8eac21` |
| B · tested executable including the [journey](../../chrysalis-i/qualification/folio-recovery-i/browser.mjs) | `b452b528c2da1f6c034a2e8bdba3770bb02dd0eb` |

## What to try

1. In the separate disposable Desktop launch **Folio**. **Open Folio Document** lists the Cabinet. Ordinary.ink has a PDF reference and should be refused. Prepared.ink is an independent reader example.
2. Choose **Import PDF → Workshop.pdf**. Compare the two Leaves, try independent zoom or page steps, then turn on **Link pages**. Review the automatic preview. Choose **Save** and accept Workshop.ink once, or choose a fresh unused .ink filename. Close Folio and open that file again.
3. Go to page two. Select Landucci on the right, fold and reveal the original, then **Edit in Flint**. Reselect the second Landucci there. Use the context menu **Link to Entity…**, choose **Name** and double-click Luca Landucci. The fresh Cabinet has no saved linked wording for that name.
4. Add a few words at the end of the second passage and inspect Folio. Return to Flint, Undo the correction and manually Save the link. The disposable session has separate identities from the captured evidence. Keep the launch credential local.

## What Q1 established

[Mounted spread](evidence/spread.png) · [Edited reading](evidence/edited.png) · [Observations](evidence/mounted.jsonl) · [Saved Document](evidence/Workshop.ink) · [Retained PDF](evidence/Folio-bcfe1581-44e0-4087-8e4f-fb61d766286c/original.pdf)

The source-identical baseline failed at the missing launcher. The combined journey ran against the stock Desktop in Chrome 159.0.8154.113 with a fresh Cabinet. The ordinary Document was refused. The actual selected local PDF produced an unsaved candidate with no new Cabinet entry. First Save installed a separate 9,756-byte PDF matching the input byte for byte. Close and Open recovered the preview's owner, Spread and both Leaf IDs. The prepared example supplied no import evidence.

The [invented letter](../../chrysalis-i/qualification/folio-recovery-i/letter.mjs) supplies the expected wording. The parser grouped a heading and a body per page. The ordered four frames, native texts and visible continuous flows matched. No cross-page paragraph evidence was supplied. The two bodies remain separate. Each frame covers one whole live Block. The result establishes no precise PDF-to-passage alignment.

| Address | Observed result |
| --- | --- |
| Document | `bcfe1581-44e0-4087-8e4f-fb61d766286c` |
| Second body | `b98b8b6e-b177-4af9-832e-bbd098499ef2` |
| Second body frame | `bea3918e-6a61-4d4d-9397-67cc3805c827` |
| Expected and selected Landucci | Scalar gaps [18,26) in that Block. The preceding 𐌰 puts the DOM start at UTF-16 gap 19. |
| Live and saved reference | Pivot exposed Property p1 and Segment handle 1. The [codec](../../chrysalis-i/application/standoff-codec.mts) persisted p1 and s1. |
| Qualified Luca Landucci | Cabinet `405d20ba-8c62-495d-ad24-55bf2ba460b5`, mutable/cabinet-knowledge@1, entities, `db0f7e02-b67c-4b27-a337-baf35ac76a16` |
| First body | `5c28ef25-11af-47cc-9016-926c8bee7a5d` remained unbound. The only saved Segment addresses the second body. The cold first-name query was empty. |

Fold and reveal issued one original read, zero Knowledge requests and no file change. After explicit Scry binding, appending “ Both were dated.” changed one mounted Folio text node. Its current scalar end advanced, the same frame and original remained available and the dirty file on disk remained unchanged. No Desktop POST was observed during that correction. Undo restored the original end and wording. Manual Flint Save wrote the native file. After both clients closed, a fresh resolver admitted the saved bytes and confirmed the reference and original. This checks native persistence. Derived index completion was not measured.

## Reconciliation and limits

- **Preserved meaning.** One native owner, ordinary Resource leases, Flint history and Scry consent remain authoritative. SQLite remains the structured store. The filesystem holds the source and any admitted figures. No Core, SDK, schema, install or general import gateway change.
- **Realised obligations.** D1–D5 and D9 add the checked profile and Window, page comparison and a private selected-file job using existing Cabinet adoption. The preflight distinguishes the ordinary letter from the Folio composition. D3 supersedes join confirmation. D6 supersedes fingerprint invalidation. A correct label on the wrong Landucci would fail the exact identity and range check. A correction that discarded the page would fail the frame check.
- **Materialisation observations.** The [reader](../../chrysalis-i/mutable/providers/folio-spread.mjs) uses normal vertical flow with approximate insets and grows for readable overflow. It flags structural coverage problems and leaves unplaced text accessible in Flint. There is no geometric displacement classifier, hard editorial threshold or automatic pagination. The observed correction fitted. No forced overflow, significant layout failure or single-Block continuation across pages was exercised.
- **Human legibility and bounded work.** Reviewed the actual call path from launcher through grant, reader, child parser, candidate ticket, publication and continuous handoff. The Window owns negotiation and withdrawal. The Spread owns page subscriptions, source rendering and DOM-to-scalar conversion. The host owns filesystem effects. Text subscriptions read one changed mounted passage. No whole-publication hash, traversal or persistence is introduced on that typing path. Q1 observed DOM and POST work, without measuring global processor cost. The [source map](../../semanticon/applications/folio/behaviour.alg.md) records repeated native checks per requested asset, JSON transport and parser residency limits.
- **Corrections during Q1.** Resolved a build-time PDF module lookup and a missing harness import. LiteParse normalised mathematical italic x to plain x and grouped lines. Switched the authored non-BMP discriminator to Gothic 𐌰, accounted for the actual grouping from the original lines and added a visible normalisation warning. No parser output was patched. The journey now selects Name in the empty linked-text scope and reactivates Flint after capturing Folio. Only the final pinned execution is reported as passing.
- **Remaining decisions.** No blocking architectural conflict found in the reviewed path. No proposed innovation adopted. [DW-067 through DW-070](../../semantica/deferred.md#dw-067-folio-pagination) preserve pagination, spatial Instruments including Threads, marginal topology, remote intake and scholarly fidelity. Generic relocation remains outside this typed publication path. Q1 does not qualify figures, other files or fonts, malformed input, denial, cancellation, interrupted publication, alternate layouts, resource ceilings, OCR, III-era migration or concurrent authors. A child process supplies cancellation and isolation of parser work, without a new OS sandbox. No independent safety or corpus programme was run.

## Reproduction and workspace

From metamorphosis/chrysalis-i at the tested pin with the existing root and workspace dependencies, Chrome and the two macOS fonts named in letter.mjs, run [the ordinary checks](evidence/checks.log) and the authorised journey. An optional FOLIO_EVIDENCE directory receives the pair of images and linked files. Append --serve for a separate fresh play Cabinet.

```sh
npm run check
npm run build:mutable
node --experimental-strip-types qualification/folio-recovery-i/browser.mjs
```

Pivot III remains accepted at the integration pin. Its reported 483 MiB retirement stands. The old Pivot II and six Facta specimens received no further action. The [temporary checkout](host.smp) isolates the live build from the prior Pivot III and design servers and reuses shared dependencies. Preserve the specimen, donor, main and historical pins. Reassess temporary files and the checkout after explicit consolidation and safe release.

## Glossary

A [Spread](../../ontology/glossary.md#term-spread) composes the two identified [Leaves](../../ontology/glossary.md#term-folio-leaf). A [scalar gap](../../ontology/glossary.md#term-text-gap) counts Unicode scalars from the beginning of the current Block. A [Segment](../../ontology/glossary.md#term-segment) locates a Property extent. A [witness](../../ontology/glossary.md#term-witness) establishes only the observed scope.
