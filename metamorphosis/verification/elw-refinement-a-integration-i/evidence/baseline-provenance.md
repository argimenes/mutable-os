# Baseline provenance

- Source: clean isolated review checkout built from accepted integration revision 1b50cea3401fd99d38d89cec07e7754276cfe559. Typecheck and build passed.
- Node v22.12.0, browser version 159.0.8154.113, SQLite 3.50.4.
- Browser: `SCRY_EXECUTABLE=1b50cea3401fd99d38d89cec07e7754276cfe559 SCRY_ARTIFACTS=/tmp/elw-ai-baseline-toolbar node --experimental-strip-types metamorphosis/chrysalis-i/qualification/scry-recovery-ii/browser.mjs toolbar`.
- Bundle SHA-256 app.js `faaa9d81b7f433538c9ed9db6abab5dab166a3b1f5aef9d4105fa7f6a3ae4f01`, style.css `29e34588af586eec7a4709e6fb9bd57564f4b43699861cac76f6a4308edcb622`.
- [Actual screenshot](baseline-toolbar.png) SHA-256 `7c921cd39d3f1f5beefe36ef82c52b213d852f58933bc3996793efd3c0b599d9`. [Browser observations](baseline-toolbar.json) SHA-256 `147cd765133cbf602404020af73cc99331537191a412c0707c35c1d675c701a0`.
- [Design SQL probe output](design-sql-probe.json) SHA-256 `1996996f2136ec919b34a42f2b6b5cf50f93237eeade2b571c9f63b3d0d4c86f`. Execute [probe](design-sql-probe.mjs) using Node v22.12.0. Uses in-memory SQLite and current product canonical reader, with separately stated candidate expression. These are design observations.
- Historical comparison: Git revision 2abe7143651b99b37710ca9fe900a4de4db6d9bc, path `metamorphosis/semanticon/instruments/scry-window/specimens/elw-ii-a/evidence/candidate/`, images `01-defaults.png`, `04-comparison.png`, `05-actual-link-text.png`, `11-compact.png` and `provenance.json`. Historical evidence remains at its pinned revision. The historical specimen and current integration instance both returned HTTP 200 after baseline retrieval.

## Glossary

- [Revision](../../../ontology/glossary.md#term-revision) — exact source state.
- [Qualification](../../../ontology/glossary.md#term-qualification) — evidence for accepted outcome; this record establishes baseline observation.
