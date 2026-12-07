---
id: COHERENCE-CADENCE-PASSPORTS
model: TO-BE
status: proposed-for-review
cadences:
  - {id: CC01, title: Accepted text mutation, nexus: [NP01, NP03, NP04], structures: [DS01, DS03, DS04, DS07, DS08, DS09]}
  - {id: CC02, title: Occurrence geometry after reflow, nexus: [NP02, NP05], structures: [DS02, DS10]}
  - {id: CC03, title: Resolve a capability for a host, nexus: [NP01, NP03], structures: [DS03, DS06]}
---
# Coherence Cadence Passports

A researcher replaces one annotated letter in a passage open in two panes. Both panes need the same accepted text and endpoint decisions. Their line widths differ, so each needs its own measurements. The edit supplies the affected interval once. Publication makes the logical result available to both panes. Each pane can then combine that interval with its own pending reflow. These are two occasions with different owners, deadlines and guarantees. [Constitutional doctrine](../constitution/coherence-cadences.md) · [Structure and Nexus Point Passports](data-structure-passports.md)

<a id="cc01"></a>
## CC01 · Accepted text mutation

| Passport field | Proposed contract |
|---|---|
| Trigger and scope | An owner admits a replacement, insertion, deletion or history operation affecting the text layer. Work follows the affected Blocks, displaced suffix and dependent Property boundaries. Reuse the validated splice for each interested occurrence. |
| Preconditions | Resolve the writable owner, expected revision and typed coordinates. While the old Cells are live, capture the removed text and affected endpoints, including any affinity or type policy that governs the edit. |
| Pass and ordering | Stage the affected records from one preimage. Validate the edit and its dependent bounds together. Update the Block’s plain-text field, repair affected links and endpoints, and maintain scalar indexes and encoding offsets in one suffix traversal where needed. Install the inverse, dirty state and new revision before delivering the accepted change. |
| Shared information and work eliminated | The removed slice serves history and the accepted splice description. Old bounds and encoding widths serve index maintenance and selection mapping. Boundary arrays identify endpoint owners directly. A peer can consume the change map without diffing Documents. Check a dependent record again only if the staged facts it depends on changed. |
| Guarantee and trust point | At publication the first reader sees the accepted text, revision and Property bounds together. A live sequence advertised at that revision already has reciprocal links and current indexes. An occurrence still displaying an older revision identifies that revision until reconciliation completes. Rejection exposes the prior state and creates no inverse. |
| Permissible deferral and exclusions | Preserve immediate text, caret and composition feedback in the active editor. Other paints can wait. Manual Save, vault discovery, unrelated subscriber work and geometry reads have no role in establishing this guarantee. |
| Cost and verification | This pass spends input latency directly. Count unique affected records, repeated validations, suffix visits, bytes copied for long strings, notifications and input-handler time. Pause frames, insert a non-BMP scalar, delete an endpoint, Undo and try a stale edit. Check each publication against an independent reference outside the timing path. Vary the number of unrelated Blocks. [Phase VI handoff](../specifications/block-synchronisation.md#presentation-timing) |

<a id="cc02"></a>
## CC02 · Occurrence geometry after reflow

| Passport field | Proposed contract |
|---|---|
| Trigger and scope | An edit changes layout, a font or width changes, or a visible reader needs previously invalid geometry. Scope each pass to one live occurrence, its coordinate space, invalidated fragments and their reflow dependencies. |
| Preconditions | The occurrence has reconciled the text it will measure. Its DOM writes for that revision are complete. Capture the mount and layout generation and establish which consumers need which precision. |
| Pass and ordering | Union compatible pending invalidations for this occurrence. Read the necessary container, line or Cell geometry together. Compare against prior comparable fragments, install a coherent result for the measured region, then write affected decorations. A second mount performs its own layout-dependent work. |
| Shared information and work eliminated | One measured fragment can serve an underline, a preview and a later hit test at that generation. Comparing the full set of affected fragments detects an interior rewrap even when both endpoints stay fixed. Renderers can skip shapes whose fragments are unchanged. A later request can fill missing precision locally. |
| Guarantee and trust point | Consumers may rely on installed geometry for the covered region, generation and coordinate space. Invalidation ends that guarantee for affected boxes. Discard results if the mount was replaced or its inputs changed before installation. Earlier text publication remains independently usable. |
| Permissible deferral and exclusions | Coalesce burst invalidations before paint. A hidden occurrence may wait for reveal. If an immediate action needs an exact target, resolve the minimum current geometry it needs. Preserve a current caret and leave optional decoration work pending when the frame is full. Resource admission, history, saving and unrelated mounts stay outside this pass. |
| Cost and verification | Compare elapsed read, cache and decoration time with the frame interval left after other work on the device. Count forced layouts, unique and repeated reads, unused measurements and missed deadlines. Compare cached answers with fresh reads for a stable layout, interior rewrap, two widths and unmount before callback. [Phase VIII workload](../verification/core-editor-workloads.md#frame-cost) · [Speedy source witness](../archaeology/core-editor-lineage.md#strategic-measurement) |

<a id="cc03"></a>
## CC03 · Resolve a capability for a host

| Passport field | Proposed contract |
|---|---|
| Trigger and scope | Open a consumer, request an exchange description, or change the provider, feature, host or dependency serving that operation. Restrict resolution to the affected category, binding and interested consumers. |
| Preconditions and ordering | Check required type, version, dependencies, host mode and declared precedence. Resolve a usable binding or an explicit unavailable/conflict result. Check target applicability and current authorisation before admitting an action. Activate only the services the requested operation needs. |
| Shared information and work eliminated | The host can reuse stable provider and compatibility facts for opening controls and dispatch. An exchange can share one bounded discovery snapshot. Neither requires per-Cell registry enumeration. |
| Guarantee and trust point | Once resolution completes, a consumer may rely on the selected binding for the inputs it checked. Provider withdrawal, host release or changed prerequisites invalidate that result. Recheck permission when acting. Release listeners and ignore old pending callbacks. |
| Deferral, exclusions, cost and verification | Delay optional specialist startup until requested. Registration does not trigger a document write, save or per-frame poll. Measure lookup count, retained leases and latency at activation and on the typing path. Disable a provider after discovery and replace it during pending work. Verify the action is requalified, unrelated edits stay local and the old provider cannot publish. [Capability contracts and witnesses](capability-independence.md) |

### Reviewing a candidate cadence

Trace the event through its consumers. For each consumer, identify the smallest region it needs, the earliest time its inputs exist and the latest time its answer can arrive. Group operations only where these constraints are compatible. Compare the work eliminated with the extra work advanced, memory retained and delay imposed on the first reader. A single direct operation can satisfy a cadence. Add a passport when the choice of timing or shared work materially changes a guarantee or cost.

A Data Structure Passport should link the cadence that establishes each relevant guarantee. For the Cell sequence, compare arrangements by the joint cost of finding the edit gap, repairing endpoints and updating displaced positions. For geometry, compare the cost of producing a fragment set with its reuse before invalidation. Evaluate both under sparse and dense demand. [Data structure review](../verification/foundational-data-structure-review.md)
