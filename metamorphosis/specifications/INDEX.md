# Specification entry points

[Chrysalis I requirements and contract specification](chrysalis-i/README.md) · Revised A–J package, [contract dispositions and traceability](chrysalis-i/refinement.md).

**Phase V review paths.** [Cells, coordinates and standoff policies](core-editor.md) · [Operation contracts](core-editor-operations.md) · [Input, occurrences and geometry](core-editor-occurrences.md).

**Phase III-B review paths.** [CARDex matrix, workbench and interface responsibilities](cardex-workbench.md) · [Query, result and projection contracts](../atlas/knowledge/research-instruments.md#projection).

**Phase IV review paths.** [Desktop, Windows and application runtime](desktop-runtime.md) · [Input, commands and notifications](interaction-runtime.md) · [Resource addressability](resource-addressability.md).

**Phase III review paths.** [Semantic operations](semantic-operations.md) · [Text–graph authority and ten lifecycle witnesses](text-graph-authority.md) · [Workspace packages, reconciliation and optional co-editing](workspace-exchange.md).

**Phase II review paths:** [Block-level synchronisation and five scenarios](block-synchronisation.md) · [Cell materialisation, coordinates and endpoint examples](text-materialisation.md) · [Block Sovereignty and host support](block-sovereignty.md) · [resource and representation lifecycles](../ontology/identity-lifecycle.md).

The current drafts identify contracts that future specifications must settle. Each entry links to an observed path, its proposed boundary or a witness for later verification.

| Domain | First contract to review |
|---|---|
| Desktop and applications | [Open, Switch, minimise and release](../atlas/macroarchitecture/desktop.md) · [launch evidence by application](../archaeology/feature-inventory.md) |
| Input | [Engaged owner, delegation and native fallback](../atlas/macroarchitecture/input.md) |
| Documents and semantics | [Identity, placement, mention and Claim](../atlas/macroarchitecture/objects.md) |
| Text and standoff | [Coordinate specimen](../atlas/microarchitecture/text.md) · [replacement and retirement cases](../atlas/microarchitecture/mutation.md) |
| Rendering | [Occurrence-local geometry contract](../atlas/microarchitecture/rendering.md) |
| Persistence, history and infrastructure | [Shared authority and local policy](shared-infrastructure.md) |
| Folio and source fidelity | [Capture, editable counterparts, durable correspondence and re-extraction](folio-source-correspondence.md) |
| Collaboration and graph authoring | [DCP contribution, context and acceptance](dialectic-collaboration.md) · [Graph projections, editing and layout](shared-graph-presentation.md) |
| Composition | [Material Grammar comparisons](material-grammar.md) |
| Verification | [Witnesses and future experiments](../verification/evidence-plan.md) |

The specification matrix records investigation depth and explicitly deferred work. [Coverage](../progress/specification-matrix.md)

**Dossier supplement.** [Formal passport, ownership, cardinality, lifecycle and hosting](dossier.md) · [Authorable navigation](../atlas/dossier/authoring.md) · [Candidate primitives](../atlas/dossier/decomposition.md).

## Glossary

- [Standoff](../ontology/glossary.md#term-standoff) — Storing an annotation separately from its source text and tying it to a range or point.
- [Placement / occurrence](../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Projection](../ontology/glossary.md#concept-projection) — A representation derived from a specified source for a view or other consumer. A saved fact projection also records the evidence behind the derivation.
- [Folio](../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
