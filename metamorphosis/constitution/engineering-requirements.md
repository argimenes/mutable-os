# Engineering requirements inherited for review

Application hosting must satisfy the [Application Sovereignty principle](application-sovereignty.md) and its extension, contraction and lifecycle gates.

Use the [Semantica development lifecycle and definition of done](semantica.md) for substantive changes to Mutable architecture. Specify scoped outcomes and preservation duties, derive tests before implementation, qualify against adverse cases and enrich the registers. For new features, investigate the public SDK first. Include extension, SDK and core costs in the submission and obtain architectural approval for significant expansion. [Earned Generality](extension-first-directive.md#earned-generality)

Apply the engineering requirements below when the affected path exercises them.

1. **Typing.** Show text immediately and preserve caret direction, selection, composition and history. Gate optional work on the records and fields that actually changed. A mention moving with its text need not rebuild the backlink inventory.
2. **Commit.** Validate committed edits and structural dependencies, maintain Undo/Redo, publish a coherent change and mark the affected Document dirty. Keep provisional characters and mode switches local. Document the invariant behind any broader validation.
3. **Save.** Command-S or Control-S saves the active Document as Mutable JSON to its opened filename. A cheap per-Document dirty signal supports tab feedback. Background Document saves and automatic Markdown sidecars fall outside this contract.
4. **Geometry.** Share valid measurements within the mounted occurrence and coordinate space. Coalesce invalidations, read affected layout before writing shapes, retain enough previous geometry to skip identical output, and release unmounted addresses. Use the existing TextBlock-local temporary SVG range mechanism for previews.
5. **Scale.** Count unrelated payload reads, DOM changes, snapshots, repository planning, service requests and layout reads. Exercise the real Flint entry point when performance is in question. Expose costs that grow with related visible occurrences.
6. **Readability.** Name the input owner, data owner and output consumer. Prefer small cohesive operations, explicit inputs, simple control flow and independently testable boundaries. Review every extra registry, subscription and service for a demonstrated caller and cleanup path.

These are constraints for eventual engineering. The original Speedy geometry pass is a design reference. The current renderer has a different measurement path. [Repository conventions](../../AGENTS.md) · [Geometry investigation](../atlas/microarchitecture/rendering.md)

Apply the [Human Legibility and Design Assurance standard](human-legibility.md) to implementation, extensions, experiments and qualification code. Review responsibility, authority and state relationships before reform. Keep the rationale and failure boundary at the decision site, maintain the matching passport, and qualify behaviour, incremental work and independent comprehension.

## Glossary

- [Document](../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Selection / caret](../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Vault / Cavern / Space](../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [Occurrence](../ontology/glossary.md#term-occurrence) — One appearance of a Block or passage in a particular presentation.
- [Mutable](../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
- [Command](../ontology/glossary.md#term-command) — A request to perform an operation.
