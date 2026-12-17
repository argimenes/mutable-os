# Annotation Dial I · Detached Cell Runs and proportional sizing

OVID-I-004-A-R1 authorises this follow-on at the published Annotation Dial I milestone. The semantic delta adds an explicit mounted read for linguistic runs and replaces the Dial's initial fixed preference with a word-responsive choice. The exact captured selection, original authority, stock writer and interaction lifetime still govern the Dial. The annex supplies one focused stock witness for independent review. [Accepted milestone](../acceptance.md) · [ContextMenuInvocationIdentity](../../../semantica/revisions/context-menu-i.xml#ContextMenuInvocationIdentity) · [CellCharacterAbstraction](../../../semantica/revisions/cell-semantics-ii.xml#CellCharacterAbstraction)

## Consumer contract

Use `PresentationInspection.readCellRuns(request, revision)` inside a Measure reaction on the exact live occurrence's frame. Capture the owner revision before scheduling. The mounted bridge admits text, native projection and geometry together at that revision. A result is exact at that reaction, or unavailable with an occurrence or linguistic-boundary reason. A caller may hold the returned plain values as an observation. A current decision after a subsequent frame needs a fresh eligible observation. [Presentation inspection](../../../chrysalis-i/html/text-view.ts) · [Coherence Cadences](../../../constitution/coherence-cadences.md)

```ts
type CellRun = {
  readonly text: string;
  readonly cells: readonly {
    readonly value: string;
    readonly utf16Length: number;
    readonly geometry: { x: number; y: number; width: number; height: number };
  }[];
};
```

Each value is one default extended grapheme cluster in source order. UTF-16 length is `value.length`. Coordinates use unscaled CSS pixels from the invoking occurrence's SVG origin. When a logical character spans native rectangles, the returned box truthfully encloses them. A real zero-width rectangle is retained. An ineligible native layout or missing Cell rectangle declines the image. The enclosing result carries the checked revision. The occurrence identity comes from the inspection on which the caller invokes it. [Detached run types](../../../chrysalis-i/html/cell-runs.ts) · [Representation guidance](../../../ontology/representation-flow.md#detached-values-and-live-capabilities)

- **Words.** An explicit Block inventory returns ordered word-like segments from `Intl.Segmenter` using its default locale resolution with `und`. Separators and non-word-like punctuation are omitted. Punctuation within a word-like segment remains in the run.
- **Sentences.** An explicit Block inventory retains the complete segment text including any spaces and punctuation supplied by the segmenter. Both inventories read the invoking Block once, pair the linguistic spans with its logical-character stream, and measure the admitted Cells.
- **Word at a gap.** The Block-local scalar gap and chosen side identify the contextual word. A bounded source slice up to 128 scalars on either side supplies local context. A truncated side needs an ASCII whitespace separator between the word and the cut edge. The Block edge itself is sufficient when reached. A non-word segment, unavailable boundary, unsupported segmentation or missing physical image yields the accepted Dial fallback. This policy is intentionally conservative on long unbroken text and script-dependent segmentation.

## Caller, cadence and work

Flint retains the original directed selection when opening its stock child. The captured head and selected side come from that selection. The existing occurrence demand resolves the head. In the first eligible Measure reaction the Dial checks concentric clearance, then requests one word and projects its rectangles with the same current viewport transform as the head. The farthest corner determines the desired aperture with an 8 px clearance and a 40 px control band. The Dial bounds radius to 72–144 px and fits within the actual pane, Window and viewport. A source without a trustworthy word follows the accepted 288/144 px placement sequence. A head which cannot fit 72 px retains the stock Context Menu. [Flint capture](../../../chrysalis-i/mutable/providers/flint-context-menu.mts) · [Dial placement](../../../chrysalis-i/mutable/providers/annotation-dial.mts)

The existing geometry owner opens one native read per run request and shares its transform, style reads and scratch Range across Cells. Each Cell still needs a native rectangle read per covered Text node. The adapter bypasses the logical-edge probes used by annotation fragments, leaves ordinary demand storage alone and discards scratch state with the reaction. The word request issues one bounded source read and measures only the admitted graphemes. Whole-Block requests scale with the requested text and Cells and run on explicit demand. Normal editing, mounting, saving and an already open Dial's exploration issue no Cell Run calls. The sizing read adds no observers, retained geometry or live Cell collection. [Logical character policy](../../../chrysalis-i/sdk/character-standoff.ts) · [Renderer read owner](../../../chrysalis-i/html/occurrence-geometry.ts) · [Native rectangle adapter](../../../chrysalis-i/html/browser-range-geometry.ts) · [EffectivePresentationEconomy](../../../semantica/revisions/emergence-ic2-final.xml#EffectivePresentationEconomy)

The word data retires with Measure. The first Paint revalidates the source and installs one dimension record for the aperture, footprint, button orbit and pointer envelope. A later eligible settled placement uses the same size. Existing invalidation and withdrawal retire unsafe placement. Only ordinary confirmation enters the native writer. Inspect captured side and revision, the first Measure clearance, Cell admission and native rectangle, then the installed dimensions at Paint. These are the useful breakpoints for diagnosing segmentation refusal, stale geometry and unexpected fit. [ContextMenuScopedLifetime](../../../semantica/revisions/context-menu-i.xml#ContextMenuScopedLifetime)

## Glossary

- [Logical character](../../../ontology/domain-foundations.md#cell-and-character-positions) is one default extended grapheme cluster in this detached view.
- [Occurrence](../../../ontology/glossary.md#term-occurrence) is the specific mounted Text and its layout scope.
- [Coherence cadence](../../../ontology/glossary.md#term-coherence) is the named frame stage in which the admitted measurements agree with the current occurrence.
- [Text gap](../../../ontology/glossary.md#term-text-gap) is a zero-based Block scalar boundary. The native Range adapter takes projected UTF-16 gaps.
