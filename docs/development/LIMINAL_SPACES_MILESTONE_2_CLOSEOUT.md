# Liminal Spaces — Milestone 2 close-out

**Accepted for current use on 29 November 2026.** The acceptance covers the authored workflows and architectural contracts below. The existing stress measurements remain the basis for performance follow-up. [Qualification report and browser evidence](LIMINAL_SPACES_REFINEMENT_AND_QUALIFICATION_REPORT.md)

On 30 November 2026 the Page-only authoring interface and inline superscript references superseded the milestone’s paragraph-end marker decision. The current requirements cover placement, numbering and passage navigation. [Liminal Spaces architecture](../architecture/OVERVIEW.md#liminal-spaces)

## Accepted and demonstrated

- A Document or Page owns each note space. A note retains its identity across edits and edge moves. Several standoff segments can target one note. Authors can associate existing notes, navigate by segment, remove one referent, and delete a note with its incoming associations. Authored operations participate in canonical Undo/Redo.
- Each occurrence manages its panels, focus and selected referent. Folding releases supplementary editing mounts and preserves the principal mount. Paragraph-end markers reveal the corresponding note and segment. The qualification prototype overlapped the next glyph at all 21 sampled boundaries, supporting the current placement.
- Eligible folded content participates in search, semantic extraction and saved retrieval. A supplementary span carries its resource, Page where applicable, owner, space and note identity. Native saves and package round trips preserve authored content. [Authoring instructions](../../README.md#using-liminal-spaces-in-flint)

## Housekeeping and material finding

**Corrected a direct-deletion integrity issue.** When only a note subtree was projected, deletion treated a missing Document-wide reverse index as an empty list of incoming anchors. It could leave principal text pointing to the deleted note. The normal indexed path remains in place. For an explicit deletion without that index, the command checks principal Blocks under the owning Page or Document and includes matching anchors in the same transaction. This fallback runs only on direct note deletion.

The feature tests now exercise the default-on `liminalSpaces` configuration. With an explicit opt-out they also check that the note index, markers and authoring actions are absent while existing content survives native save/reopen. Existing bounded-work tests protect the principal mount, canonical history, and zero snapshots, projection rebuilds, reference rebuilds and unrelated payload reads in the tested editing path.

The optional observer instrumentation is confined to Flint runs that request it. The browser harnesses, regression fixtures, reviewed evidence and offline retrieval-expansion demonstrator remain available. The production changes contain no temporary logging or profiling hooks from this milestone. [Architectural overview](../architecture/OVERVIEW.md#liminal-spaces)

## Close-out verification

| Check | Result |
|---|---|
| Focused Vitest suites | **115/115 passed** across Liminal Spaces (14), saved semantic and SQLite projection (16), clipboard (73) and structural performance (12). The new deletion cases verify Undo for both owners and zero reads of a sibling Page’s text payload during Page-owned cleanup. |
| Retrieval service | **13/13 passed** in isolation. During a concurrent run the worker-interruption test observed zero receipts after its fixed 50 ms wait. The Liminal provenance test passed on both runs. |
| Compact Flint browser check | Passed in Chrome 158. Covered IME composition, clipboard routing, cross-focus Undo/Redo, keyboard disclosure and referent navigation, simulated touch resizing, and six fold/reopen cycles. |
| TypeScript | `npm run typecheck` passed for the reactive client and server projects. |

### Established baseline failures

The two baseline suites were run separately. Eleven tests passed and the same three failures reproduced. Milestone 1 had already reproduced them on the pre-feature checkout.

1. Page conversion from a nested Block expects Undo to restore a DTO without focus metadata.
2. Page conversion from the Document itself makes the same DTO assertion.
3. The type-extension suite expects an empty property registry during normal assembly, which registers `tei/semantic`.

## Deferred investigations

| Area | Follow-up |
|---|---|
| Correctness and input | Qualify enclosing-space deletion and incoming association cleanup, malformed imported anchors and invalid ranges, and repeated listener/observer lifecycles at larger scales. Extend accessibility, physical-touch and platform-specific IME testing. |
| Performance | Investigate cold and stress frame-latency tails with representative long Documents. Evaluate viewport-based mounting, lightweight inactive supplementary editors, and how Near passages geometry work scales with visible ranges. |
| Future capabilities | Investigate dedicated annotation lanes for anchor-local markers, multiple named spaces per edge, additional referent kinds and identity-preserving promotion/demotion. The one-hop association-driven retrieval experiment remains a candidate for production integration. |

## Contracts for subsequent work

Preserve three distinct relationships. Liminal Spaces **own authored content**. Floating PortalBlocks and named Portal clusters would **project existing content**. Semantic Drawers would **derive or query information**. Scrollspace can build on these distinctions. A second implementation should demonstrate which presentation contracts warrant sharing. Any future transformation between principal and supplementary content needs an explicit policy for stable IDs, incoming references and Undo.
