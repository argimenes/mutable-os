# Metamorphosis file changelog

Project scope runs from the parent of the first Atlas commit (`ef01e355`) through the Dialectic study (`5fb9eabb`) and the Folio investigation on 7 December 2026. Historical entries describe repository changes, including the local viewer and reference archives. Paths are relative to the repository root.

## Folio investigation · 7 December 2026

| Change | Files |
|---|---|
| Added | `metamorphosis/CHANGELOG.md`, `metamorphosis/specifications/folio-source-correspondence.md` |
| Updated | `README.md`, `archaeology/witnesses.md`, `constitution/design-intents.md`, `ontology/entity-catalogue.md`, `progress/entity-coverage.md`, `progress/investigation-programme.md`, `progress/open-questions.md`, `progress/specification-matrix.md`, `specifications/INDEX.md`, `specifications/resource-addressability.md` (all under `metamorphosis/`) |
| Removed or deleted | None. |

## Earlier Metamorphosis work · 6–7 December 2026

115 added paths remained at the end of the Dialectic study. The directory and filename columns together give the full path.

| Directory | Added files |
|---|---|
| `.` | `codex.netcore-master.zip`, `metamorphosis 2.zip`, `metamorphosis.zip` |
| `atlas-viewer` | `README.md`, `build.mjs`, `catalogue.mjs`, `index.html`, `package-lock.json`, `package.json`, `server.mjs` |
| `atlas-viewer/src` | `Board.jsx`, `Entities.jsx`, `Network.jsx`, `Overlays.jsx`, `Reader.jsx`, `Views.jsx`, `highlight.js`, `main.jsx`, `model.js`, `style.css` |
| `atlas-viewer/test` | `browser.mjs`, `catalogue.test.mjs` |
| `metamorphosis` | `AGENTS.md`, `README.md` |
| `metamorphosis/archaeology` | `INDEX.md`, `academic-admin-slices.md`, `academic-codex-sources.md`, `academic-speedy.md`, `feature-inventory.md`, `historical-lessons.md`, `knowledge-persistence.md`, `source-inventory.md`, `witnesses.md` |
| `metamorphosis/archaeology/reference-anchors` | `INDEX.md` |
| `metamorphosis/atlas` | `INDEX.md`, `desktop-anatomy.md`, `dossier.zip`, `interaction-workflows.md`, `modelling.md`, `mutability.md` |
| `metamorphosis/atlas/dossier` | `atlas-witness.md`, `authoring.md`, `compositions.md`, `decomposition.md`, `instruments.md` |
| `metamorphosis/atlas/dossier/captures` | `01-overview.png`, `02-library.png`, `03-hierarchy.png`, `04-graph.png`, `05-maturity.png`, `06-board.png`, `07-search.png`, `08-preview.png`, `09-split-source.png`, `index.html` |
| `metamorphosis/atlas/ecosystem` | `context.md` |
| `metamorphosis/atlas/knowledge` | `INDEX.md`, `interactions.md`, `research-instruments.md` |
| `metamorphosis/atlas/macroarchitecture` | `desktop.md`, `input.md`, `objects.md` |
| `metamorphosis/atlas/microarchitecture` | `mutation.md`, `operations.md`, `rendering.md`, `text.md` |
| `metamorphosis/constitution` | `design-intents.md`, `dossier-directive.md`, `engineering-requirements.md`, `foundational-directive.md`, `phase-ii-directive.md`, `phase-iii-directive.md`, `phase-iiib-directive.md`, `phase-iiib-viewers-addendum.md`, `phase-iv-directive.md`, `principles.md` |
| `metamorphosis/decisions` | `register.md` |
| `metamorphosis/ontology` | `entity-catalogue.md`, `glossary.md`, `identity-lifecycle.md`, `resource-model.md`, `runtime-passports.md`, `runtime-relationships.md`, `semantic-knowledge.md` |
| `metamorphosis/progress` | `entity-coverage.md`, `investigation-programme.md`, `open-questions.md`, `specification-matrix.md` |
| `metamorphosis/progress/phase-reports` | `DOSSIER_AUTHORABLE_RESEARCH_ENVIRONMENTS_REPORT.md`, `PHASE_01_ARCHITECTURAL_ARCHAEOLOGY_REPORT.md`, `PHASE_02_IDENTITY_OWNERSHIP_AND_ONTOLOGY_REPORT.md`, `PHASE_03B_ACADEMIC_CODEX_ARCHAEOLOGY_REPORT.md`, `PHASE_03_KNOWLEDGE_ONTOLOGY_AND_UX_REPORT.md`, `PHASE_04_DESKTOP_RUNTIME_AND_INTERACTION_REPORT.md` |
| `metamorphosis/specifications` | `INDEX.md`, `block-sovereignty.md`, `block-synchronisation.md`, `cardex-workbench.md`, `desktop-runtime.md`, `dialectic-collaboration.md`, `dossier.md`, `interaction-runtime.md`, `material-grammar.md`, `resource-addressability.md`, `semantic-operations.md`, `shared-graph-presentation.md`, `shared-infrastructure.md`, `text-graph-authority.md`, `text-materialisation.md`, `workspace-exchange.md` |
| `metamorphosis/verification` | `desktop-workloads.md`, `dossier-scenarios.md`, `evidence-plan.md`, `knowledge-workloads.md`, `runtime-traces.md` |

**Removed and restored.** The root archive `metamorphosis.zip` was added in `ef01e355`, deleted in `3faaa352`, and restored in `18ec3c7e`. It is included once in the inventory. Git records no other deletion or rename in this project interval.

**Existing repository file updated.** `.gitignore` gained the `codex.netcore-master/` exclusion in `18ec3c7e`. Subsequent revisions to project files are visible in the phase history below.

| Milestone | Git commits |
|---|---|
| Initial Atlas and identity | `ef01e355`, `3faaa352` |
| Knowledge graph and desktop | `3141057c`, `ca2fd430`, `18ec3c7e` |
| Academic Codex, local viewer and Dossier | `10567350`, `1ba76d3c`, `60c390d5` |
| Dialectic and shared graph presentation | `5fb9eabb` |
