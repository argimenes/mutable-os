# Spatial Scry II · IMP-I-028 · Human Approval III requested

[Commission](spatial-scry-ii.smp#Construct-Spatial-Scry-II) `f02179411e9f1f48eb0b67d744045c0016f76809` · [Published base](spatial-scry-i-closure.md) `712604b4a0ae4f77a0e58ec5f312e3bf0b50c662` · [Design](../../semanticon/applications/folio/native-spatial.alg.md) and [Semantex](../../semanticon/applications/folio/presentation.stx) amended at `6d19e492686b6508a338a163a3cfd7645a0830c2`. Tested implementation and final oracles at `c4d8a7babf46dd94998cbc772f20a91f5c53b933`.

## One observed journey

~~~algorithmica
Open Letter.ink in Flint G and independently in Folio F
F, second page → select Landucc backwards from UTF-16 offset 13 to 6
  Expand by Character → query follows Landucci
  type Luca → Compress → quote Landucc, query Luca
  Expand by Word → quote Landucci, query Luca
  Reset → query Landucci, following restored
  move start to frame origin → further Word motion refuses crossing, quote retained
  return five Characters → Landucci, directed Block gaps 56 → 48
Name → nominate Luca → review → pinned second checked
Enter in Mention text → Find, two unchecked additions
  Reveal third → mounted highlight, quote remains
  Reveal first → excerpt only, page stays at native gap 43
Check first → confirm two → hold Graph consent response
  exchange first for third → release → refusal despite count two, editor still clean
Toggle suppression → no inherited checks
Check second and first → confirm two → local Undo → Redo → manual Save once
  F shows second italic Link, third remains untouched, turn to first → Link
  fresh Flint H receives identical authored pair and paints Entity ink
  earlier Flint G retains original text without Entity ink
~~~

[Chrome evidence](evidence/reviewed-journey.json) records p3/s3 at [0,8) and p2/s2 at [48,56), both for the same qualified Luca. All other Standoff and Block data matched the input. The native delivery, owner and disk digest were compared before checking Flint's rendered ink. No Graph write or pre-Save file replacement. One final “ Landucci.” was appended to the disposable text to distinguish unchecked membership. The [prepared input](../folio-spatial-fidelity-i/evidence/initial.ink) and PDF archive were untouched.

## Actual caller, lifetime and cost

| Boundary | Decision and discriminating observation |
| --- | --- |
| [Folio](../../chrysalis-i/mutable/providers/folio.mjs) → [spatialPublisher](../../chrysalis-i/mutable/providers/folio-scry.mjs) | Verified stored client lends the installed vocabulary. A1/A2 one-use issuer ticket, host source lifetime, native owner, epoch, revision and view survive every query. Only the adjusted extent may change. Replacing the page destroys its signal even at identical spelling. |
| [moveEdge](../../chrysalis-i/mutable/providers/scry-workstation.mts) → [adjustScryPassage](../../chrysalis-i/mutable/providers/scry-source.mts) → [mountedRange](../../chrysalis-i/mutable/providers/folio-spread.mjs) | Word motion uses the existing Block text segmentation on demand. Character motion uses the editor grapheme view. Convert scalar gaps to UTF-16 and walk only intersecting paper runs. Check clipping and fit before replacing the quote. No TextSurface on read-only paper. Native CSS Highlights borrow DOM Ranges without changing runs or measuring a second overlay. Unsupported highlights leave the quote and excerpt usable. |
| [openMentionReview](../../chrysalis-i/mutable/providers/flint-reviewed-mentions.mts) → [walkOwnedEditionBlocks](../../chrysalis-i/extensions/edition.mts#L198) | Explicit Find alone walks registered owned roles, reading eligible text and excluding the pinned range. Work follows visited Blocks and text plus matches, yielding every 64 visits or hits. Identity includes the Find object and its exact hit objects at this owner revision. Wording is resolved under that revision. No frame traversal defines Find. |
| [mountMentionReview](../../chrysalis-i/mutable/providers/scry-reviewed-mentions.mts) → [wholeReferences](../../chrysalis-i/mutable/providers/folio-link.mjs) | One generation retains hits, checks, and lazily resolved whole-reference keys. Full eligible selection visits the result set, including other pages. Unreadable coverage blocks it. Render the original plus at most 20 additions. Reveal visits the mounted page's frames only. No off-page geometry or inferred page number. A changed policy or nominee clears checks, preserving eligible results for reconsideration. |
| [linkTarget](../../chrysalis-i/mutable/providers/scry-workstation.mts) → [confirmScryMention](../../chrysalis-i/mutable/providers/scry-operations.mts) → review.link | Hold exact gesture, target, observation, generation, policy and checks across suspension. Recheck each selected hit and whole duplicate at the original revision before batch admission. A partial match and a larger multi-Segment Property cannot veto a valid selection. Back, cancellation and supersession release the relevant demand. |
| [Lease](../../chrysalis-i/application/lease.mts#L254) → [native writer](../../chrysalis-i/core/document.ts#L345) → [range staging](../../chrysalis-i/core/standoff.ts#L581) | One prepared owner edit with independent Properties, final grants per participant and lifetime check. No per-hit installation loop. An uncertain result withdraws the session with a diagnostic. No retry. Existing A4 clips changed ranges to mounted slices. Only explicit Save submits the full native image. |

## Focused checks and review

At `9bb994310c683fa443228828a03c20857cf291d8` the original executable lacked Expand and returned no bulk choice for overlapping hits. The final browser oracle returns across the prefix by five Characters because Word motion stops at word ends including the gap before a separator. [Four passing guards](evidence/reviewed-guards.tap) cover denial, last-participant failure, expiry, stale revision and replaced generation, duplicate and indeterminate comparison, overlap, unreadable coverage, atomic history and policy. Two Finds caused two walks and one installation. Reclassification and admission did not repeat traversal.

From metamorphosis/chrysalis-i on Node 22.12.0 with Chrome installed, these passed.

~~~sh
npm run check
npm run build:mutable
node --experimental-transform-types --test --test-name-pattern='Spatial review|last placement|verified partial|Only current Folio' test/reviewed-mentions.test.mjs test/folio-spatial-scry.test.mjs
node --experimental-strip-types qualification/folio-c/browser.mjs --review
~~~

Add `--play` to start an isolated specimen. Local II processes 85671/85672 use port 62148 and temporary folio-c-06LMWL/Cabinet. The private launch URL is delivered locally. Retain while in use. The [I specimen](spatial-scry-i-closure.md) remains separate.

**Semantic delta and legibility.** Read-only comparison from published base to tested executable, scoped to the ten changed Chrysalis files. Preserved the existing Flint overlap rule, input provider, writer, manual Save, live and saved inquiry and independent Open. Realised adjusted capture and exact reviewed Link. Presentation detail uses browser highlights for non-editor paper. No new public grant, Core edit, schema, service or Probability behaviour. The source closure owns the lease. Only bounded private operations reach the panel. Sampled mountedRange against its caller and backwards supplementary-character example. No new signature above six parameters. Source withdrawal, registration lifetime and generation checks are explicit failure breakpoints. No blocking discrepancy found in this implementer review. Independent review and Human Approval III remain pending.

**Limits.** One fixture and mounted route, with the third spelling added solely to the disposable image. No new import, full Scry or paging matrix, broad timing, saved index convergence, mounted permission revocation, uncertain-effect injection, broader compatibility or Probability qualification. [I evidence](spatial-scry-review.md) supplies the prior three-field and direct-link observations. Creation, admission of a creator and recovery of uncertain original requests remain later work.

## Glossary

[Text gaps](../../ontology/glossary.md#term-text-gap) are zero-based scalar boundaries relative to the named Block. [Segments](../../ontology/glossary.md#term-segment) carry half-open ranges. [Qualification](../../ontology/glossary.md#term-qualification) here is evidence for the specified implementation.
