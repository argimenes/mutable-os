# Annotation Dial I · Word-responsive sizing review

The tested executable is `14906fb9383938df6c6bc134c512ef78a61f6c44`. The accepted milestone and remote `main` were verified at `be2403b5f44435b9122eaee9c4b61ab02d14d3b8`. OVID-I-004-A-R1 authorises this follow-on and one focused stock witness for separate independent review. [Semanticate review and AS-BUILT Algorithmica](review.smp) · [Detached Cell Run contract](contract.md) · [Accepted milestone](../acceptance.md)

## Stock observations

| Selected head and placement | Observed outer diameter |
| --- | --- |
| Start of Wide within the full formatting selection | 186.6 CSS px. [Stock image during Bold reflow](short-word-preview.png) |
| Start of Mannerisms | 288 CSS px. [Stock image](wide-word.png) |
| Interior of the same Mannerisms | 217.6 CSS px |
| Opposite boundary of Mannerisms, with the selected side before the head | 288 CSS px |
| Start of cabinet in limited clearance | 174 CSS px, clamped to 87.86 px of available radius. [Stock image](clamped-word.png) |
| Whitespace with limited or ample clearance | Accepted 144 or 288 CSS px fallback |
| Top-side clearance of 50.56 px | Rectangular Context Menu with Palette. [Stock fallback](rectangular-fallback.png) |

The test independently measured the actual native caret and word rectangles. Offered controls kept 38 px targets and their real hit regions. Bold changed the selected passage from one line to two while the Dial's position and button boxes stayed fixed. Arrows wrapped, deliberate pointer movement changed the active preview, and the aperture cleared it. Escape restored the exact directed selection. Enter applied Bold once and stock Undo restored the prior presentation. The earlier fixed-size baseline returned a 144 px radius where the new oracle expected about 93.33 px. [Raw observations](proportional.json) · [Control and fingerprints](provenance.json)

The public-inspection consumer ran within the same stock browser witness. Both the combined `é` and supplementary `🌿` each consumed two UTF-16 units as one logical Cell. A native Range oracle agreed with the returned occurrence-local boxes. Ordered words and sentences reconstructed the admitted runs. An idle read, a stale revision and hidden or retired mounts returned occurrence-unavailable. The selected whitespace side returned linguistic-boundary unavailable. [Witness driver](../../../chrysalis-i/qualification/annotation-dial-i/word-responsive.mjs) · [Raw Cell images](proportional.json)

## Work and checks

The four-grapheme SDK word cost one shared Measure read phase and seven charged native reads. The thirteen-Cell word inventory cost sixteen reads and the nineteen-Cell sentence inventory cost twenty-two. The bounded source regression held the lookup to one 256-scalar slice and four rectangle requests as unrelated text grew from 400 to 16,000 scalars per side. An unproven truncated word issued zero Cell rectangle reads. The Dial uses its existing exact-head demand and viewport projection in addition to that single Cell Run read on reveal. Closed-Dial typing has no new caller of the package. The source establishes that these paths add no writer, peer or background work. The witness measures native reads rather than latency or heap costs. Browser observations cover the pinned Chrome fixture. [Bounded source control](../../../chrysalis-i/test/cell-runs.test.mjs) · [Local cost and lifetime](contract.md#caller-cadence-and-work)

Stock build, the Chrysalis type check, 40 focused tests and 3,144 Semantica reference checks passed. The review inspected the real Flint caller, exact admission, the one-shot Measure read and the installed dimension record. The meaningful failure boundaries are selection-side ambiguity, stale or unrealised occurrence, missing measurement and unsafe concentric clearance. Earlier acceptance and evidence remain tied to their own revisions. [Focused transcript](focused.tap)

Run the focused witness from the tested worktree with its normal dependencies and Chrome installed.

```bash
npm --prefix metamorphosis/chrysalis-i run build:mutable
DIAL_ARTIFACTS=/tmp/dial-proportional node --experimental-strip-types \
  metamorphosis/chrysalis-i/qualification/annotation-dial-i/browser.mjs
```

## Glossary

- [Logical character](../../../ontology/domain-foundations.md#cell-and-character-positions) is a Unicode extended grapheme cluster in the run.
- [Occurrence](../../../ontology/glossary.md#term-occurrence) is the particular inspected Text mount. Native Cell boxes use local unscaled CSS pixels.
- [Qualification](../../../ontology/glossary.md#term-qualification) is scoped evidence at the pinned executable.
