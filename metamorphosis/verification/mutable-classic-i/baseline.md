# Classic I · Qualification controls

The approved executable for the starting point is `13a4ef3ca701dbafc3f9510d3ec647cb952f6aae`. It corresponds to accepted main `c783945ce630c2f31b6ebafc1d2d18eb48fd1ebc`. The baseline Drawer journey passed on that main. [Acceptance correspondence](../annotation-editing-i/acceptance.md)

The extended Classic witness was run against the unchanged accepted main build before translation. The very first assertion observed inherited paper `#fffdf7` where the commissioned stock fallback required `#f8f6f5`. The same driver then reached the rest of the stock journey with the candidate build.

During Classic qualification, a forced viewport change from 1,500 × 960 to 620 × 600 left the mounted Window’s height as it was. A diagnostic screenshot showed the reading but the dock was out of view. The counterfactual kept the Classic build and substituted `placement.mts` from accepted `main`. Chrome found the docked state and timed out after six seconds waiting for the close button to be inside the viewport and hit-testable. Restoring Classic’s placement code passed the same assertion, a real Playwright actionability trial and the scrollport-height comparison.

From the repository root, build and run the existing journey with the optional Classic assertions enabled. The screenshot output and raw JSON accompany the review.

```sh
npm --prefix metamorphosis/chrysalis-i run build:mutable
MUTABLE_CLASSIC=1 AEI_ARTIFACTS="$PWD/metamorphosis/verification/mutable-classic-i" \
  node --experimental-strip-types metamorphosis/chrysalis-i/qualification/annotation-editing-i/browser.mjs
```

## Glossary

- [Witness](../../ontology/glossary.md#term-witness) — A test or observation attached to a scoped claim and a source revision.
- [Viewport](../../ontology/glossary.md#term-viewport) — The visible browser layout rectangle, measured in CSS pixels.
