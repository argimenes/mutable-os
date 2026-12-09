---
id: DOSSIER-COMPOSITIONS
model: TO-BE
status: illustrative
entities: [DOSSIER, DNAV, DINSTR, SQUERY, SRESULT, SPROJECTION, REF]
operations: [DO01, DO02, DO03, DO04, DO05, DO06]
verification: [DV01, DV02, DV03, DV04, DV08]
---
# Three research environments built from the same roles

The examples use descriptive YAML to make proposed relationships inspectable. Identifiers below are local to each specimen. They specify neither a storage schema nor MutaQL syntax. All three use a Dossier resource, independently identifiable targets, authored navigation, bindings and compatible viewers. Their differences concern the scholarly question, evidence, roles and measurement grain.

<a id="architecture"></a>
### A · Metamorphosis Architecture Atlas

**Activity.** A reviewer starts with the overview, selects a domain that needs experimental validation, follows a requirement to a witness and compares the cited source with the architecture document. A curator can build the overview from a text Block, collection cards, metrics and a linked report series. The status decisions remain in the matrix or a declared successor authority. A tree of passport constituents and a graph of document citations require different relationship meanings.

```yaml
dossier: metamorphosis
entry: overview
authored:
  - {page: overview, layout: [introduction, collection_cards, recent_reports, map]}
  - {page: review_notes, content: curator_commentary}
  - {page: comparison_board, space: pinned_evidence_space, arrangement: curator_default}
resource_inputs:
  - {id: pinned_evidence_space, kind: ScrollSpace, ownership: referenced}
  - {id: introduction, kind: TextBlock, ownership: owned}
host_actions: [search_within_scope, open_tab, preview_reference, open_beside, restore_position]
collections:
  - {id: reports, policy: curated, order: programme_order}
  - {id: sources, scope: [mutable_checkout, academic_codex_extract]}
navigation:
  - {id: design, children: [library, entity_hierarchy, review_matrix]}
  - {id: evidence, children: [reports, sources, comparison_board, review_notes]}
instruments:
  - {id: library, question: documents_in_scope, projection: list}
  - {id: map, question: document_citations, projections: [graph, table]}
  - {id: entity_hierarchy, question: named_constituents, projection: hierarchy}
  - {id: review_matrix, question: recorded_maturity_cells, projection: matrix}
  - {id: collection_cards, question: documents_by_collection, projection: cards}
  - {id: recent_reports, collection: reports, projection: list}
```

**Author and inspect.** Scope the documentary collection and choose what counts as a distinct Document. Define matrix rows by domain and columns by review dimension. Attach the source matrix revision and evidence per recorded judgement. Filtering for X retains matching domains and shows other cells for context. Clicking the witness can open Academic Codex beside the spec, with repository, path, cited range and proof status. The same Dossier in Flint can offer a linear list of domains. Scroll can place the matrix and source in separate occurrences. A missing graph capability leaves the citation table useful. Opening an archived report must not rerun today's query and silently relabel it as the original. [Observed maturity workflow](atlas-witness.md#maturity) · [Source trace](atlas-witness.md#source)

```text
Authored route          Bound instrument                 Selected evidence
Review / Domain     →   Row = domain, column = dimension → Witness / source owner
                        Cell = recorded judgement          Citation + version proof
                        Filter = any selected status       Open beside / Return
```

**Domain-specific requirement.** The passport vocabulary, meanings of RX relationships, maturity legend and human approval authority are architectural conventions. The list, matrix, filtering, evidence reference and split presentation are reusable.

<a id="sistine"></a>
### B · Michelangelo’s Sistine Chapel ceiling

**Activity.** Begin with an object Dossier for the ceiling. Pin a labelled image and a curator's description. As the investigation grows, add correspondence, iconographic readings, a patronage question and a chronological comparison of the sources for two competing attributions. The specimen proposes research actions. It assigns no historical conclusion, letter date, patronage role or location to a particular person.

```yaml
dossier: ceiling_study
subject: artwork_reference
pages:
  - {id: looking, compose: [artwork_image, region_annotations, close_reading]}
  - {id: patronage, compose: [research_question, rival_claims, source_passages]}
routes:
  - {id: by_motif, entries: [looking, interpretation_notes, patronage]}
  - {id: by_source, entries: [correspondence, chronology, patronage]}
instruments:
  - {id: rival_claims, question: assertions_with_sources, bind: {subject: artwork_reference}, projections: [role_table, relationship_graph]}
  - {id: chronology, question: attested_dates, projections: [timeline, evidence_table]}
  - {id: places, question: locations_in_letters, bind: {role: stated_place_of_writing}, projections: [map, evidence_table]}
capture:
  - {id: review_edition, from: chronology, include: [bound_question, evaluated_rows, uncertainty, permitted_evidence]}
```

A curator links the same letter under **Correspondence** and as evidence for a Claim. One Claim may identify a speaker, an asserted patronage role, an artwork and uncertain Time; a rival reading retains its own Claim and provenance. Folio can host the source publication or Spread, while a Dossier page brings an image reference, observation and cited passage together. A selected image region needs the asset identity and region coordinates at the cited version. A place named in a letter, the location of its correspondent and its stated place of writing answer different questions. A letter with no attested place of writing remains visible in the evidence table with the reason it was excluded from the map.

```text
By motif / scene     Image occurrence + selected region     Close reading
By source / letter   Letter occurrence + cited passage      Competing Claims
Chronology           Uncertain date or interval          →  Source and speaker
```

Extend the same Dossier ID with a correspondence series or a nested study. Capture one review edition, then revise the chronology. The original capture, both Claim identities and the linked letter remain available according to their own retention policies. The historical *Michelangelo / Letters* percentage query illustrates a real corpus instrument. It does not establish a corpus for this particular ceiling study. [Corpus query precedent](../knowledge/research-instruments.md#queries) · [Claim and Time passports](../../ontology/semantic-knowledge.md#statement)

**Domain-specific requirement.** Artwork regions, iconographic vocabulary, scholarly attributions, uncertainty and the role of a place are curatorial or provider knowledge. Reuse the same query-reference, projection and verified-reveal contracts as scenario A.

<a id="diary"></a>
### C · Landucci’s Diary

**Activity.** Compare how a place is mentioned across diary entries and editions. A source register identifies each Document, edition, entry and any editorial apparatus. Scry or another discovery tool proposes an Entity for selected wording. Only an explicit source-authoring operation binds the Mention. Linguistic analysis carries the edition, tokenisation, model/version and range convention on which its annotations depend. Mutable's historical migration inventory includes Landucci Diary examples of Claim references and DataPoints. Use these as leads for examining sources; they supply no numerical result for the proposed query. [Migration inventory, lines 228–243](../../../docs/development/STANDOFF_PROPERTY_MIGRATION.md)

```yaml
dossier: landucci_diary_study
scope: selected_diary_edition
pages:
  - {id: sources, compose: [edition_register, entry_documents, editorial_notes]}
  - {id: places, compose: [question, occurrence_table, mention_map]}
  - {id: readings, compose: [passage, linguistic_layers, commentary]}
routes:
  - {id: by_entry, derive: dated_entries, target: source_document}
  - {id: by_place, derive: bound_place_mentions, target: identified_occurrence}
instruments:
  - {id: place_hits, question: bound_place_mentions, bind: {edition: selected_diary_edition, location_role: referent_location}, grain: mention_incidence}
  - {id: occurrence_table, consumes: place_hits, projection: table}
  - {id: mention_map, consumes: place_hits, projection: weighted_coordinates}
  - {id: dated_entries, question: entry_dates, projection: timeline}
  - {id: linguistic_layers, question: tokens_overlapping_selected_mention, bind: {layer: reviewed_analysis}, projection: source_overlay}
```

From a map mark inspect the contributing Mention identities and the original wording in the diary. Switch to the POS layer and inspect which tokens overlap that Mention and which relation the query used. A token contained *within* a Mention and a Mention contained *within* a syntactic scope can yield different answers. A new tokenizer can invalidate the old analysis although the Entity binding still resolves. Keep an attributed capture for the cited reading, allow a rerun for the new layer, and leave the scholar's commentary attached to the version discussed. The timeline here is entry chronology. An asserted event date would require a different question and source proof. [Historical query and layer traces](../knowledge/research-instruments.md#language) · [Explainable weighted map](instruments.md)

```text
Edition / entry → source wording → authored Mention → identified place
                       ↕ select analysis layer          ↕ inspect group members
                   token spans and provenance        map / table of one evaluation
```

**Domain-specific requirement.** Edition identity, passage coordinates, entry dating, linguistic containment and geographical role determine the meaning. The placement, source navigation, result sharing, optional layer visibility and snapshot mechanisms are common to all three scenarios.

## Glossary

- [Dossier](../../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Projection](../../ontology/glossary.md#concept-projection) — A representation derived from a specified source for a view or other consumer. A saved fact projection also records the evidence behind the derivation.
- [Claim / Claim Qualifier](../../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Entity / Mention](../../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Annotation or analysis layer](../../ontology/glossary.md#term-analysis-layer) — A separately identifiable group of annotations or analyses that a view can expose, hide or compare.
- [Witness](../../ontology/glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
