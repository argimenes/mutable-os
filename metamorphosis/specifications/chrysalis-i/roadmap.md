---
id: CHR-I-J
model: TO-BE
status: proposed-for-review
---
# J · Implementation roadmap and review gates

Each increment ends with an independently reproducible use case and a failure test. The first authorisation sought is agreement on the contracts and experiments. Construction would require a separate human decision. If hosted in existing Mutable, a major new feature should use the repository's default-enabled feature flag with an off-path comparison. The host integration decision does not change any existing feature default.

| Increment and dependency | Working result and tests | Risk, evidence and gate |
|---|---|---|
| I0 · refinement review | Review the approved dispositions and remaining policy choices. Fix IDs, coordinates, command admission, explicit delta shape and storage-port capability reporting before construction. | Gate on the [disposition report](refinement.md). Representation trials stay open where the outcome contract already holds. |
| I1 · first visible slice (I0) | Register Workspace, Window, Application, Document and Text. As soon as a minimal Document accepts a headless replace, mount the same owner in a simple visible Window and type a character. Start with the local linear segment algorithm, single writer, cheap dirty token and timing counters. | One action through a real Window and the same action without Cells or DOM. Demonstrate immediate feedback and complete the [source code audit](#i1-source-audit). F01/F02/F06, N01. |
| I2 · usable editor and restart (I1) | Complete navigation, clipboard, IME, Document history independent of mounts, local-folder Save/reopen and Workspace restore. Implement drag and **basic resize** here. Define geometry validity and the viewport demand contract now. | F03–F09/F14/F16/F18/F19/F29/R03, N03/N04. Destroy origin, Undo, save with concurrent edit, resize one of two layouts and reopen from disk. |
| I3 · Document-owned annotations (I2) | Implement Property headers, multi-Block segments and local buckets, typed points and queries. Register the four styles and five Block Properties, shared geometry, lane layout and explicit reversible delta fan-out. | F10–F13/F15/F17/F21–F23. Create three segments across two Blocks, change one header, correct or delete text, remove one overlapping annotation, save and reopen. CX02/CX04/CX07. |
| I4 · demand-driven presentation (I3) | Implement Document Block windowing then intra-Block DOM windows with full local Cells as the initial candidate. Add placeholders, footprints retained by the enclosing presentation, logical selection, viewport pins, clipped renderer resources, and the visual-line API. Trial sparse Cells later. | F27/F28/R03, N02/N07. Scroll, resize, IME, offscreen Select-all/copy/edit/Undo and jump to a logical gap in the single-Block million-character fixture; repeat with many Blocks. CX03/CX05/CX10/CX11. |
| I5 · extension and ephemeral experiments (I3 plus I4 viewport/line port) | Qualify three independent behaviours, bracket drawing and one gateway mode. Add session/client layers, bulk search, durable-ID highlighting, stale result rejection and a cached-line effect. | F20/F24/F25/F28, N06/N08. Disable and restore the module across a restart, compare authored bytes/IDs, count live handles and subscriptions. CX08/CX12/CX14. |
| I6 · batch and integrated qualification (I3; I4/I5 for end-to-end review) | Share the headless engine in Node and browser; implement collective literal replacement, first over one Block then a Document. Integrate resident authority routing. Compare against the sequential reference and run the complete scale/locality matrix. | F02/F15/F16/F26/F29, N01–N08. Fail a final precondition, compare visible and offscreen edits/inverses, destroy the origin and resume, test manual Save and second client convergence. CX06/CX09/CX13. |
| Optional usability after the relevant gates | Second-view product affordance, cross-Block caret navigation, Container, local Image and eligible context menu each get an independent acceptance case. | R01/R02/R04 and O01/O02. Full transfer, general projections, distributed editing and cloud persistence remain deferred. |

A contract's first caller determines when it must exist. I1 needs a replace port and a real mount; it needs neither a full viewport planner nor a custom renderer. The I2 demand signature permits a simple initial host. I4 qualifies both levels of windowing and I6 qualifies the maximum workload. One owner object can provide command, query and history responsibilities. Prefer plain functions for splicing, boundary decisions and geometry comparison.

<a id="i1-source-audit"></a>
## I1 source code audit

At the audited revision, identify each built-in extension in I1 and its third-party entry point. Inspect actual imports and the resolved dependency graph, including re-exports and shared helpers. Follow function calls across subsystem boundaries. For each mutation path, trace the extension's request through admission to the code that writes the owned state. Record the caller, public contract and owning writer by source symbol. Include the visible and headless replacement paths.

Where practicable, automate import and dependency checks and exercise the same operation through built-in and third-party callers. Include a rejected mutation and verify that both paths leave the owner's state intact. Record any bypass or missing capability against the contract. Direct calls from the owner's admitted edit to its private splice and range-maintenance functions satisfy the boundary. [Governing principle](../../constitution/principles.md#extensibility-boundary-integrity)

The authorised I1 trial records its implemented source paths, conformance tests and measured limitations in the [source audit](../../chrysalis-i/REVIEW.md). Further increments retain their own authorisation gate.

## Completion evidence for an implemented incarnation

- **Product.** A reviewer enters a Workspace, writes and annotates a multiline passage, formats a heading, moves and resizes its Window, explicitly saves the Document and Workspace, quits and reopens. Compare authored ranges, visible placement, heading, bounds, colour and text. Repeat with a missing file and recover its original reference.
- **Architecture.** Reproduce the same replacement and inverse headlessly and through two differently sized clients. Show editor state at the commit boundary and geometry at the frame boundary. Report memory at release, locality counters and tail latency including the slowest labelled case.
- **Extensions.** Show bracket paths, a line tint and successful bulk search teardown. Present the independent module, its registration declarations and a diff showing that ordinary extension construction used only SDK surfaces. Show before/absent/restored files and an operation that was safely refused. Demonstrate both Property categories independently of the Block extension.

At each gate record the tested revision, fixtures, machine, observations and exceptions beside the relevant CI, CX, DS and CC records. A failed invariant reopens the contract before enlarging scope. Keep dated historical reports intact. The [review entry](README.md) lists the architectural recommendations awaiting disposition.

**Deferred contract CI-F30.** Managed Text Ranges and Text Layers have an SDK and mutation contract for review. Full construction, a durable binding format and a general projection engine are outside the current increments. [Acceptance trace and persistence choice](text-layers.md)

**CI-F31/F32 · contract extension only.** The four future SDK witnesses are an illuminated initial, an SVG symbol, language token colouring and an independent diagnostic layer. Full implementation, Initialo integration and CX15/CX16 qualification are deferred. None is a prerequisite for Chrysalis I.1 construction authorisation. [Future qualification](experiments.md)

**CI-F33 · deferred.** The compact Text editor, standalone demonstration and twenty-field qualification are future work. I.1 can proceed with its Window mount and shared semantic engine. [SemanticInput](semantic-input.md) · [CX17](experiments.md#cx17)

**I1-D · submitted for independent review.** I1-C qualified text chunks, Cell pages and the SolidJS host. I1-D qualifies compact positional publication, indexed gap anchors, exact replay and a paginated inspector. Final I1 acceptance and I2 authorisation remain with the human architect. [Delivery and review guide](../../chrysalis-i/DELTA-AND-ANCHORAGE.md)
