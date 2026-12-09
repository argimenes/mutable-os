# How to read and extend a map

**AS-IS** describes a traced implementation path at the archaeology baseline. **TO-BE** is a proposal, including when it draws on working code. **TRANSITION** identifies an outcome to preserve, a mechanism to reconsider, or a pattern to retire. A test documents a checked contract in source. A prior run is historical measurement. A diagram is an interpretation with a declared scope.

| Dimension | Question to ask | First example |
|---|---|---|
| Structural | What owns the parts? | Desktop, host and Window |
| Behavioural | What may change? | Replacement consumes a range |
| Interactional | Who may accept or decline? | CodeMirror delegates Save |
| Informational | Which representation carries authority? | Compact text and numeric wire ranges |
| Presentational | How can the same content appear? | Character SPANs and SVG fragments |
| Extensibility | What can a contribution provide or revoke? | Scoped command or annotation renderer |
| Operational | How is work scheduled, cancelled and released? | Window generation and geometry invalidation |
| Temporal | What survives an edit, transfer or reopen? | Ghost provenance and history |
| Mutability | Which transformation preserves identity, changes composition, or requires a new identity and lineage? | [Passport questions and twelve transformation families](mutability.md) |
| Performance | Which input size determines cost? | Visible occurrences of the edited paragraph |

Use accessibility as a distinct review lens wherever native selection, keyboard alternatives, IME or a material gesture can exclude an author. Use verification across all dimensions. Study security at authority boundaries (untrusted interchange, vault scope, command permissions) and deployment where browser, server, worker or offline availability changes a contract. Phase I has insufficient evidence to make deployment or security independent top-level domains.

### Magnification

| Level | Example along one reading path |
|---|---|
| L0 | OS in its environment |
| L1 | Document and editing domain |
| L2 | TEXT and PROP, the standoff editor |
| L3 | RANGE, the coordinate and transformation module |
| L4 | Endpoint mapping for an edit |
| L5 | Replace a selection at an annotation edge |
| L6 | Resolve a point at the cut by affinity and property type |

Levels describe the detail of a view. An entity keeps its ID at each zoom. The worked L5–L6 example is in the [mutation map](microarchitecture/mutation.md). For other domains the [matrix](../progress/specification-matrix.md) records the current depth.

### Notation and revisions

Uppercase identifiers are stable Atlas names. Boxes without identifiers denote external actors, representations, or intermediate steps. An arrow has the verb on its label, or denotes the next step in a sequence. Containment, lifetime ownership, reference and a call are different relations. In sequence diagrams the participants carry the same IDs and arrows show messages in time order. A table can serve as a map when the reader needs to look up a cell.

Each map records purpose, dimension, level, perspective, entities, evidence and a remaining question. Keep source anchors revision-pinned by catalogue baseline and symbol. Give a split entity new IDs and record its predecessor. Retain old IDs as redirects if terminology changes. Human review records the decision, date, scope, rationale, alternatives and evidence before the matrix changes to Approved.

### Phase II navigation convention

Enter at an [entity in the hierarchy](INDEX.md), select a child or an operation, then switch dimension or perspective while retaining its ID. The [passports](../ontology/entity-catalogue.md) connect parent, constituents, evidence, intent, decisions and review witnesses. VIEW retains its original links and denotes the projection family. OCC names the occurrence role previously described inside VIEW. A decomposition edge is a reading route and carries no implication of class inheritance, storage or resource ownership. DIRs explain why a capability should exist. ADRs record what the architect decided.

### Phase IV formal modelling conventions

Use a class view for typed roles and named relationship ends, a state machine for legal transitions, a sequence for ordering and failure, and a component view for dependency boundaries. Use a concrete object configuration to test multiplicities and a visual anatomy diagram to identify input-sensitive regions. Class notation specifies responsibilities; implementations may use functions, values or modules. In Mermaid class diagrams a solid line is association, a directed line is navigability, a dashed dependency is use, and a filled diamond is composition with lifetime ownership. An open diamond denotes aggregation only where independent parts actually exist. Use generalisation or interface realisation only when substitutability or a provided contract is demonstrable. Label every view with perspective and scope. A draft multiplicity or proposed operation is not a human decision.

A formal passport gives stable ID, category, zoom level, parent/constituents, owner, identity, lifetime, state, typed values and responsibilities as applicable. State what it may read and change, what must be owned elsewhere, its provided and required capabilities, admitted inputs, outputs, pre/postconditions, invariants, failure/recovery, mutability and cost. Link stable relationship IDs, source witnesses, maturity, decisions and a falsifying case. Omit meaningless fields and mark unresolved policy explicitly. Add an abstract signature only where it clarifies a boundary. Relationship entries give both ends, semantic kind, directional multiplicity when established, lifecycle effects and status. [Passports](../ontology/runtime-passports.md) · [Typed relationships](../ontology/runtime-relationships.md) · [Witness conventions](../archaeology/witnesses.md) · [Trace index](../verification/runtime-traces.md)

### Foundational data structure design

Record the nexus operation before choosing its representation. For an annotated passage, the seven architectural questions have different answers.

| Architectural distinction | Example |
|---|---|
| Ontological entity | A Property occurrence has identity and can survive a change of presentation. |
| Logical resource model | A Block carries ordered text and a Property extent at a particular revision. |
| Resident data structure | A live Property can hold direct references to the first and last covered Cells. |
| Durable representation | Save recoverable bounds in the declared coordinate convention with type, identity and affinity. |
| Algorithm | Compare the target Cell’s index with the two endpoint indexes to answer containment. |
| Execution scheduling | An admitted splice establishes new indexes before current-state readers run. A later frame handles geometry. |
| Derived or cached information | A UTF-16 start or a measured line fragment has an owner, validity conditions and a way to reconstruct it. |

To extend the catalogue, link a stable structure ID to its Entity and Nexus Point Passports. Specify the consumer and the computation eliminated; the simplest arrangement, access path and alternatives; who creates, validates, changes and releases it; the fact a reader can trust, its scope, the operation that first establishes it, and what invalidates or re-establishes it; costs and invalidations across its lifetime; what crosses a serialisation boundary; and a source witness and discriminating workload. Record provisional choices and empirical questions separately from approved constraints. An entity can have zero or several resident representations, and one structure can serve several entities. Ordinary values and direct references can fulfil these roles. [Data Structure Passports](data-structure-passports.md) · [Pre-implementation review](../verification/foundational-data-structure-review.md)

## Glossary

- [Nexus](../ontology/glossary.md#term-nexus) — An operation whose simplicity, correctness or cost disproportionately affects surrounding code.
- [Passport](../ontology/glossary.md#term-passport) — An architectural record of one concept or structure, naming its identity, authority, lifetime, collaborators and outstanding decisions.
- [Endpoint affinity](../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
- [Entity / Mention](../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Relationship](../ontology/glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
