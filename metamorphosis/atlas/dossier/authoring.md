---
id: DOSSIER-AUTHORING
model: TO-BE
status: proposed-for-review
entities: [DOSSIER, DNAV, TEMPLATE, PROPOSAL, REF]
operations:
  - {id: DO06, intent: instantiate-template, writes: accepted-local-resources, records: template-origin}
  - {id: DO07, intent: accept-composition-proposal, writes: approved-subset, requires: current-owner-authority}
  - {id: DO08, intent: import-declarative-atlas, writes: reviewed-mappings, records: source-and-omissions}
decisions: [ADR-002, ADR-003, ADR-005]
verification: [DV01, DV05, DV07, DV08]
---
# Authoring routes, templates and research environments

### Author a route through shared material

A curator gives the Dossier two entry points, **By source** and **By question**. Under By source, a letter appears once in a manually ordered series. Under By question, two distinct entries lead to different passages in the same letter. Each entry carries its own ID, label, parent, target and optional passage proof. Moving the file changes its binding. Moving a navigation entry changes the researcher's argument about where it belongs. A resource can also appear in a second Dossier with an independent curator and reading order. [Headless Dossier and DR01–03](../../specifications/dossier.md)

| Authoring action | Required operation and validation | What the reader experiences |
|---|---|---|
| Create a section or nest an existing entry | Create or move an identified DNAV entry under an identified parent in one route. Check parent scope, current revision, order and ancestral cycles. | Stable internal links survive a rename or regrouping. Explicitly removed entries resolve as removed even when their target survives. |
| Link a Document, semantic record, instrument, Scroll Space, Trail or nested Dossier | Store the typed target, local display label and optional requested view. A Dossier route can point to another route's entry. Do not recursively adopt the target or its permissions. | Open in place, beside, or through a compatible specialist. Return restores the entry path and reading occurrence that initiated the visit. |
| Add a query-derived section | Bind the definition, parameters, scope, ordering and row identity. The curator owns those choices. A manual pin can retain one returned resource with a note recording where it came from. | Newly matching resources can appear. An item that stops matching drops out of the live set while its explicit pin and historical capture remain. |
| Publish an alternative route | Stage a second tree or Trail over the same references. Choose the default entry and define the display order independently per route. | A chronological and an iconographic route can traverse the same painting. Folders can be reorganised without requiring either route to change if references resolve. |
| Follow a cyclic external reference | Local owned tree edits reject structural cycles. Two independently meaningful Dossiers may cite one another. Track the current expansion path and stop automatic descent when an ID repeats. | Show the link and an explicit open action; preserve a finite navigation history. Folder mirroring or traversal of every reachable resource is unnecessary. |

### Declarative research templates

A candidate TEMPLATE is an attributable, revisioned recipe. It can declare optional vocabulary, suggested relations, initial Documents, research questions, reference slots, required evidence, reusable query references, compatible projections, navigation, overview composition and presentation conventions. A small template can be a single reusable definition. Independent identity becomes valuable when a template is shared, revised or cited. The local Dossier owns the accepted instantiation. An author's later changes to the template are a new proposal for existing Dossiers.

| Starting point | Useful defaults | What must stay a researcher's decision |
|---|---|---|
| Software architecture | Entity passport, relationship, witness, decision and verification roles; an overview, evidence route and maturity table | Whether a judgement is approved, what an edge means and which source revision supports it |
| Art history / historical research | Artwork, passage, actor, uncertain time, place role; evidence-first chronology and comparison pages | Attribution, patronage, contested identifications and which references support each reading |
| Literary studies / philosophy | Edition or argument source, passage comparison, question or Proposition, optional linguistic layer or argument map | Tokenisation profile, interpretive categories and whether a scholarly inference is asserted |
| Scientific research | Observations, units, method, DataSet and a reproducible capture | Comparability, exclusions, uncertainty and permission to share observations |
| Biography / genealogy | Person, event, testimony, relationship, chronology and an unresolved-identity list | Identity reconciliation, privacy, contested kinship and conflicting dates |

At instantiation, resolve each slot against local resources, distinguish “create owned draft” from “refer to existing”, preview name collisions and unresolved optional capabilities, then save only the accepted choices. Removing the initial chronology, renaming a category or replacing a map with a table is an ordinary Dossier revision. Record derivation from the template revision without perpetual coupling. [Three instantiated examples](compositions.md)

### AI-assisted composition under local authority

Suppose the scholar asks for a study of places named in a diary. An assistant can propose a methodology, a source register, questions, concepts, a Mention-geography query, a comparison table, a map, a nested investigation, a Scroll board and a Trail through disputed passages. The proposal contains declarative roles, scoped references, intended operations and the permissions each mutation would require. It carries the request, proposed author or agent, source context and template origin where available. No generated application or executable script is needed to express those relationships.

```mermaid
sequenceDiagram
 actor H as Researcher
 participant A as Assistant
 participant D as Dossier draft
 participant O as Local resource owners
 H->>A: Supply intention and authorised source scope
 A-->>H: Propose pages, routes, questions and viewer bindings
 H->>D: Keep table, revise place role, defer map
 D->>O: Resolve targets and validate expected revisions
 alt Current and authorised
 O-->>D: Accept chosen operations with attributable receipts
 D-->>H: Show resulting revision and unresolved slots
 else Permission or source changed
 O-->>H: Explain affected choice and retain draft
 end
```

Proposal and acceptance have different authors and identities. Inspect the proposed query's meaning, dependencies, source disclosure and unavailable providers. A preview grant for a passage cannot author a Claim. For several owners, preview the acceptance boundary per owner; record successful operations, preserve failed or deferred choices and use receipts for a safe retry. A scholar can reject the entire proposal with no writes. A revision of the Dossier cannot independently revert an accepted external semantic mutation. Compensation belongs to the semantic owner. [Operations and authority](../../specifications/semantic-operations.md) · [AI and embedded authoring review](../../progress/open-questions.md#q28)

### Import the architectural corpus as a native Dossier

**Representative transition, unimplemented.** Use the files and their declarative metadata as inputs. The viewer's tabs, rendered HTML, cached indexes, browser board state and React components provide no prerequisite. A curator may separately elect to turn a personal board into an authored Space. That choice creates a new scoped composition.

1. Inventory Markdown, front matter, explicit anchors, relative links, images and original Mermaid source under a named corpus/revision. Preserve source location and digest. Treat a repository path as an import locator; mint or reconcile a scoped resource ID using recorded mappings.
2. Interpret declared roles, typed relations, operations, witnesses, decisions and verification cases. An untyped paragraph remains readable prose. Keep an unknown field as uninterpreted metadata and flag conflicting IDs. A Markdown link alone proves a citation, not a stronger ownership or domain relationship.
3. Preview mappings to Documents and Blocks, local anchors, external source references, Dossier memberships and proposed routes. Map source-line citations with repository/revision evidence. Preserve raw diagram declarations when a compatible renderer is absent. Readable labels must survive an absent academic archive.
4. Reconcile by identity, source revision and locally edited state. A repeated import of identical material should recover the previous mapping. If both the Markdown and local research commentary changed, compare, fork or defer. No automatic overwrite of dirty Documents.
5. Verify two routes to the same passport, a Claim-source line with an unavailable archive, a maturity row with its evidence, and a captured diagram after export. Compare declared counts and unresolved references; never promote an inferred status to an approval. Record what was omitted by permission or lack of support. [Interchange and scope](../../specifications/workspace-exchange.md) · [Verification](../../verification/dossier-scenarios.md#dv08)

The YAML front matter in this investigation is an example of portable metadata. Each record has a stable ID and explicit scope. Named cross-references connect authoring operations, AV witnesses, DR relationships, review questions and DV cases. The Markdown explains their qualifications. An importer should surface discrepancies between declaration and prose. Existing documents remain valid without front matter.

## Glossary

- [Dossier](../../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Waypoint / Trail](../../ontology/glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Relationship](../../ontology/glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Capability / permission](../../ontology/glossary.md#concept-capability) — A capability makes an operation available for a target. Permission determines whether the current caller may invoke it.
- [Document](../../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Passport](../../ontology/glossary.md#term-passport) — An architectural record of one concept or structure, naming its identity, authority, lifetime, collaborators and outstanding decisions.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
