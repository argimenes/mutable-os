# I-B Application Sovereignty correction

**10 December 2026 · submitted for human architectural acceptance.** The corrected Desktop runs with an empty catalogue. An independently authored Application can register, open multiple instances, receive keyboard input, save its own state and return after removal. Flint, LER, Scry, Minimap and Cardex use the same public host. The independent reviewer recommends the candidate for acceptance. Emergence I-C remains suspended. [Independent review](independent-review.md)

## What changed

At the rejected revision `f02886b3`, one Desktop module owned the active Flint, its tabs, the instrument dispatch table and the layout codec. The I2 registry served callers that needed a resource and presentation. The original acceptance journeys always installed the same bundled Applications. They verified the product workflow while leaving host independence untested. The corrective implementation retains the I2 registry beneath the resource service and introduces a separate instance host that also supports zero-resource and headless participants. [Pre-implementation findings](investigation.md) · [Application Sovereignty principle](../../constitution/application-sovereignty.md) · [Corrected specification](../../specifications/desktop-runtime.md) · [Responsibility and dependency map](architecture.md)

The composition root selects the catalogue and default launcher. Flint owns its tabs, browser tree, Occurrences, commands and state codec. The edition port contracts allow three instruments to borrow operations from an alternative Document presentation. Cardex can administer knowledge records with an empty Document catalogue. The host owns instance identity, command scopes, focus, revocation, placement and opaque state retention. A provider may veto closure, and a change to its discard decision during asynchronous publication preserves the live instance. [Typed host SDK](../../chrysalis-i/desktop/contracts.mts) · [Composition](../../chrysalis-i/mutable/app.mjs) · [Resource SDK](../../chrysalis-i/mutable/resource-contracts.mts) · [Edition ports](../../chrysalis-i/extensions/edition-ports.mts)

## Acceptance witnesses

| Witness | Observed outcome | Evidence |
| --- | --- | --- |
| A · Empty Desktop | Chrome opened the ordinary shell with zero launchers, zero Windows and zero unexpected requests. | [Empty installation](evidence/gate/sovereignty/edition-browser.json) |
| B · Desktop without Flint | Cardex created and retrieved a knowledge record. Explicit Document inspection reported that no Document was open. | [Cardex-only installation](evidence/gate/sovereignty/edition-browser.json) |
| C · Independent Application | Two collation tallies independently reached 2 through keyboard input. After one closed, its sibling reached 3. Headless checks restored separate counts under the original IDs. | [Independent author’s report](../../chrysalis-i/qualification/sovereignty/independent-author.md) · [Chrome results](evidence/gate/sovereignty/independent-browser.json) |
| D · Alternative Document Application | A continuous, twelve-paragraph reading desk supplied two passages to Scry. LER navigated the resulting reference and Minimap drew two shapes and scrolled the source. Read-only mode offered search and preview with zero authoring actions. | [Reading desk source](../../chrysalis-i/qualification/sovereignty/single-document.mts) · [Browser results](evidence/gate/sovereignty/edition-browser.json) |
| E · Headless and non-Document | The headless tally operated with no Document, Window, Cabinet or presentation adapter. A separate headless proofreader acquired a real Document and participated in Cabinet closure. | [SDK tests](../../chrysalis-i/test/sovereignty-host.test.mjs) · [Cabinet witness](evidence/gate/sovereignty/independent-browser.json) |
| F · Extension and contraction | A real Cabinet retained a withdrawn provider’s instance and route across Save. Reinstallation recovered its identity and text. Cold migration recovered both canonical Documents from an I-B arrangement that listed only one. | [Restoration witness](evidence/gate/sovereignty/arrangement-review.json) · [Independent Cabinet witness](evidence/gate/sovereignty/independent-browser.json) |
| G · Lifecycle integrity | Revocation, failure during startup, reopening an ID, veto during Save, source replacement, new unsaved resources, Cabinet exchange and shutdown have direct controls. The foreground participant takes priority when different commands declare the same gesture. | [Independent failure probes](../../chrysalis-i/test/sovereignty-lifecycle-review.test.mjs) · [Architecture results](evidence/gate/sovereignty/architecture.tap) |

## Enforcement and functional qualification

The dependency gate inspects the shipped package graph, including aliases, re-exports and literal dynamic imports. Negative controls exercise prohibited dependencies, concrete identifiers, private state access and first-party SDK bypass. Applied to the old composition it reported 94 findings. The ordinary milestone pipeline now runs the static checks, the live substitute installations, the stale-layout recovery and the inherited user journeys. Each failing command exits the gate. [Auditor and controls](../../chrysalis-i/test/sovereignty-boundaries.test.mjs) · [Rejected baseline](evidence/dependency-baseline.json) · [Milestone pipeline](../i5c/qualify.sh)

The ten previous Desktop journeys include native input, dirty-close veto, Undo/Redo, selected-file Adoption, conflicts, Window manipulation and restart. A separate scholarly reading run verifies collective Undo/Redo, a Cardex rename reaching LER, independent wrapping in two views, 259 retained paths and zero native range reads during hover. Its typing probe observed zero unrelated row mutations and zero file requests. Source inspection followed the edition ports to the existing selection, geometry and transaction owners. The core editor and Frame Coordinator retain their previous implementations. [Desktop results](evidence/gate/sovereignty/independent-desktop-result.json) · [Reading results](evidence/gate/sovereignty/reading.json) · [Reading recording](evidence/gate/sovereignty/scholarly-reading.webm)

All 279 Node regressions passed, including 36 focused architectural tests. The inherited suite includes strict compilation, independent package consumers, the I1–I4 and feature-off browser journeys, the geometry oracle, dense-operation controls and the real Flint browser benchmark. The Frame Coordinator combined 256 submissions into 32 reactions on one host frame. The gesture probe observed zero unrelated applicability checks and captures at populations of 1 and 128. Headless browser timings are machine-specific. [Measurement details](qualification.md) · [Regression output](evidence/gate/runtime.tap) · [Source contracts](evidence/source-contracts.json)

## Running the candidate

Use the package commands from the repository root. The demo uses disposable copies of the existing scholarly specimens. The terminal prints its local launch URL and Cabinet directory. The standalone qualification needs the local Chrome channel, Playwright video encoder and repository dependencies.

```sh
npm --prefix metamorphosis/chrysalis-i run demo:mutable
npm --prefix metamorphosis/chrysalis-i run test:mutable
```

Document Save remains explicit. The Workspace and arrangement use separate conditional writes. Recovery has a real-filesystem witness for the interval between them. Current qualification covers a local host, cooperating in-process extensions and the tested browser. Hostile-code isolation and perceived latency on other devices are outside that measured scope. [Reproduction and controls](qualification.md) · [Review gate](../../specifications/chrysalis-i/roadmap.md)

## Glossary

- [Application](../../ontology/glossary.md#concept-application) — a runtime participant instantiated from an installed definition.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — a mounted presentation with local geometry and selection.
- [Cabinet](../../ontology/glossary.md#concept-cabinet) — the selected filesystem home for a Workspace and its resources.
