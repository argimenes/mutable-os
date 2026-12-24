# ELW Cabinet search correction

The Human Architect reported “Search unavailable” for Andrea and Leonardo, then directed “Fix it and update Semantica documentation/mapping.” This is a local repair of accepted behaviour at integration e9d08378dd179f31d607216e0a8ea6a9e1132caa. No presentation, grant, schema, identity, ranking or persistence change.

## Semantic reconciliation

[IMP-I-005](../../semantica/implementation-register.xml#IMP-I-005) at 789d49368701e4295caacfe6b00901c1f23b0b11 governs nested canonical order. [IMP-I-006](../../semantica/implementation-register.xml#IMP-I-006) at a5b00d536db69236374485a010660a068ec90d45 requires independent canonical resolution of saved linked wording. [IMP-I-011](../../semantica/implementation-register.xml#IMP-I-011) at 4e135a871b631f18d9b6eb37848f4252502dbf96 adds separate catalogue controls. Their accepted meanings are preserved. Earlier witnesses retain their original pins.

The guard introduced in 0b3733df1a089ec5fe42c56a1adfc14b8fae18cb read two block-local bindings before initialisation. Even a valid query failed before canonical SQL. A successful CARDex catalogue read or a direct SQL helper check bypasses this failure. The [shared Cabinet reader](../../chrysalis-i/host/cabinet-knowledge.mjs) now checks the outer options, then binds the nested order and direction under distinct local names. No extra queries, retained state, input work or broadened authority. The existing two-argument search entry, 100-member rank bound, exact target qualification, observation checks and mixed-option refusal remain in place.

## Focused evidence

- [Regression](../../chrysalis-i/test/cardex-entity-nexus.test.mjs) at 7f2c14aac001d3abfa00a22392e288151233954d reproduced the [ReferenceError](before.tap) on the unchanged owner.
- At 7b163a0e7da811a6eb781a5504628757e35ba7db the test reads Andrea by Name, ranks two matched targets in descending order without summaries and rejects mixed catalogue options. [Nine checks passed](after.tap) with Node 22.12.0. [Concurrent fixture creation](concurrent-setup.tap) contended for the establishment lock. Run the files serially from metamorphosis/chrysalis-i with `node --experimental-strip-types --test --test-concurrency=1 test/cardex-entity-nexus.test.mjs test/semantic-invalidation.test.mjs`.
- [Mounted Chrome observation](browser.json) on that executable used the unchanged stock browser bundle and a distinct disposable Florentine correspondence Cabinet. After saved indexing, open Florentine notes.ink in Flint, select Andrea and choose Link to Entity. With Cabinet and Contains, search Andrea and Leonardo under Linked Text and Name. Each returned its single expected Entity. This observation covers settled retrieval only. No new link, Save or broad qualification was needed.

Codex retains ../mutable-elw-cabinet-search-fix for isolated review and play while the original host stays live. It reuses three dependency links and a copy of the unchanged browser distribution. Preserve the temporary Cabinet and checkout until explicit disposition. Human Approval III and consolidation remain pending.

## Glossary

[Cabinet](../../ontology/glossary.md#concept-cabinet) owns the local store. ELW is the Entity Linking Window. A rank key orders one qualified [Entity](../../ontology/glossary.md#concept-entity) without loading its display summary.
