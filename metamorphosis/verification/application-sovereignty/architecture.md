# Responsibility and dependency map

**AS-IS for the I-B correction.** The production entry composes the Cabinet picker, Flint and four instruments. The browser shell and headless host accept the same definition type. Only the composition chooses the initial Application. Resource and knowledge services are injected at composition. [Production entry](../../chrysalis-i/mutable/app.mjs) · [Public host contract](../../chrysalis-i/desktop/contracts.mts)

| Owner | State and lifetime | Operations and limits |
| --- | --- | --- |
| Desktop / Application host | Installed definitions, live instance generations, focus, selected publisher, dormant records | Discover, launch, offer resources, route gestures, coordinate shutdown and restore. A registration release affects only the generation that issued it. |
| Definition | Provider key, resource categories, context requirements and starter until withdrawal | Declares its commands and policies through public APIs. Registering it allocates no Window or Document. |
| Instance | Stable ID, fresh lifetime per launch, versioned provider state | May allocate one primary Window and any private components. Owns guards and cleanup. Can operate headless. Failed startup releases acquired work. |
| Window | Bounds in CSS pixels from the Desktop origin, stacking depth, active surface | Physical activation reports focus. Restoring depth never simulates pointer input. Releasing the surface detaches its listeners. |
| Flint / private components | A tab set, active reading pane, tree and per-tab scroll for one instance | Acquires leases, mounts edition Occurrences, selects tabs, registers Save and publishes the selected Occurrence's ports. Supplies discard decisions. |
| Resource session / lease | Per-client admission to the shared resident Document | The existing resource-presentation registry creates the session and optional mounts. The resolver coordinates shared edits, Undo/Redo, conflict detection and explicit Save. |
| Document / Block | Authored owner, revision, ordered content and identified Blocks | The existing writer alone admits mutations. The Desktop never enumerates Blocks on input. |
| Occurrence | Mounted projection, directed selection, temporary highlights and geometry | An edition offers reader, passage, overview and summary ports independently. Layout coordinates and scrolling remain local to the mounted presentation. |
| Context publisher / borrower | One explicit publication, or one pinned borrow scoped to an instance | Scoped port factories receive host-owned signals. Optional discovery resolves the current source on request. Replacement expires retained operations before the source is reused. |
| LER / Scry / Minimap | Own Window and interaction on a captured source | Consume mention navigation, passage selection and optional authoring, or geometry/navigation respectively. Focusing an instrument keeps the captured source. |
| Cardex / Knowledge Service | Cardex owns its controls. The injected service owns records and subscriptions for the session. | Cardex runs without a Document. It looks up an optional summary on explicit inspection. |
| Cabinet / Workspace | Selected filesystem root and its canonical resource placements | Generic services grant access, coordinate Adoption and publish the route index and Desktop arrangement. Canonical references also survive an unavailable provider. |

## Persistence and failure boundaries

The host captures opaque provider state only at a lifecycle or publication boundary. It stages startup before committing source or focus. Withdrawal asks the dependant group to close and retains its persistent members. A veto leaves the group live. A pinned borrower with guarded work survives source replacement with its source signal expired. An Application that can change while already dirty supplies a close revision so intervening edits invalidate a discard decision. [Host implementation](../../chrysalis-i/desktop/host.mts)

The Workspace write precedes the conditional arrangement write. A crash or conflict between the writes leaves a recoverable mismatch. On the next open the host assigns each still-valid, unclaimed canonical route to a recoverable instance of its definition. Provider state is opaque throughout reconciliation. The I-B migration adapter understands the historical pane format and hands opaque groups to their provider. A failed or missing starter leaves a detached record available to explicit retry or a later launch. No cross-file atomic commit is assumed. [Reconciliation](../../chrysalis-i/desktop/arrangement.mts) · [Legacy adapter](../../chrysalis-i/mutable/providers/ib-migration.mjs) · [Disk-backed witness](evidence/arrangement-review.json)

## Computational cadence

Keyboard routing looks up the focused scope and the current source, followed by definitions registered for the gesture. It does not traverse the resident catalogue. Startup, source changes, catalogue updates, full closure and explicit persistence may visit multiple participants. The independently authored tally checks command entry and zero unrelated availability or snapshot calls with 1 and 128 background instances. Broader edition, storage, geometry and input costs have separate measured witnesses. [SDK witnesses](../../chrysalis-i/test/sovereignty-host.test.mjs)

## Glossary

- [Application](../../ontology/glossary.md#concept-application) — participant with its own running lifetime and optional Window.
- [Workspace](../../ontology/glossary.md#term-workspace-layout) — persistent hosting arrangement and resource placements.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — one resource presentation.
