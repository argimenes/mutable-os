# Capabilities II · Block typology discovery

**Submitted for independent acceptance · 15 December 2026.** The Human Architect’s “Approved! Let's go.” and adoption of `CAPABILITIES-II-001` authorise the requirements and bounded qualification. Accepted Capabilities I is consolidated on `main` at `97a152311d3d088c291e282ce77e56f477d5f161` and tagged `capabilities-i`. The tested executable and fixture are at `c3a3d84cb1c792114d38c363f2908beb3831663e`. The evidence head adds this review and the observed results. [Commission](commission.smp) · [Capabilities I acceptance](../capabilities-i/acceptance.md) · [Semanticate response](review.smp)

## Semantic delta and SDK contract

| Disposition | Finding |
|---|---|
| **Introduced · pre-admission enumeration** | The integrated baseline offered exact-key `block(key)` but no detached Block typology enumeration. The Application catalogue and Document command descriptions independently derive metadata from installed definitions. Registry-owned `describeBlockTypes` applies that approach to the existing Block definitions without combining the three catalogues. [Discovery evidence](../capabilities-i/README.md#as-is-map-and-capability-inventory) · [Application catalogue](../../chrysalis-i/desktop/catalogue.mts#L99) · [Command discovery](../../chrysalis-i/application/commands.mts#L263) |
| **Preserved · relationship meaning and admission** | Each description carries the exact versioned key, ordered capability labels and ordered declared endpoints. Each endpoint carries name, direction, kind, peer capability, minimum and maximum. JSON `null` means an unbounded maximum. A finite maximum remains an integer, and exact runtime lookup retains the original `Infinity` convention. A registered type can advertise a required peer even when the proposed graph omits that peer. Type discovery cannot establish that the proposed graph will be admitted. [SDK contract](../../chrysalis-i/sdk/registration.ts#L93) · [Baseline role validation](../../chrysalis-i/core/registry.ts#L55) · [Graph validation](../../chrysalis-i/core/graph.ts#L99) |
| **Preserved · independent authority** | Composition lends only the detached-result reader. The executable installed type lookup, registry installation, live provider acquisition and granted authoring remain separately owned. The metadata carries no callbacks, resources or availability flag. [SDK reader](../../chrysalis-i/sdk/registration.ts#L113) · [Decision site](../../chrysalis-i/core/registry.ts#L321) |

The fixture is an independent SDK consumer. It passes no Registry or writer to a tool that receives the public callable.

```ts
const { describeBlockTypes } = registry;
const before = describeBlockTypes();
```

This is the actual acquisition from [the public package fixture](../../chrysalis-i/test/external.test.mjs#L161) at `c3a3d84c`. The public type alias from the same revision describes the entire read interface.

```ts
export type BlockTypologyReader = () => readonly BlockTypologyDescription[];
```

The alias is exported from the existing [semantic SDK](../../chrysalis-i/sdk/registration.ts#L113). Existing lookups stay separately typed. A metadata-only caller needs neither the broader `InstalledVocabulary` contract nor the registry.

## Registry ownership and work

The authoritative `blocks` map receives only successfully validated declarations. The normal installation path still captures all provider inputs, checks the batch and publishes the installed definitions. The reader closes over that map and borrows none of the callbacks. It sorts a list of installed Block definitions by code-unit key order and allocates frozen copies of each visible row, capability list and role. A prior snapshot retains the contents of its read and needs no release. The snapshot is neither retained by the registry nor refreshed during installation. There is no new index or cache. [Installed definition map](../../chrysalis-i/core/registry.ts#L149) · [Batch publication](../../chrysalis-i/core/registry.ts#L294) · [Reader](../../chrysalis-i/core/registry.ts#L321)

The caller can locate registration failure at the last duplicate-key check, before any type in the batch is published. The breakpoint for disclosure is the explicit field projection in the reader. The public method has no arguments and closes over one map. Call-site inspection found only the new test invoking it. Work follows the number of installed Block definitions and their disclosed labels and roles. It does not depend on graph size, document text or the number of mounts. The witness installs validator and navigation callbacks that fail if called during discovery. Diff inspection confirmed no editor, graph admission, writer, persistence or presentation path changed. [Source site and fingerprint](../../semantica/locations.xml) · [Independent package test](../../chrysalis-i/test/external.test.mjs#L161)

## Bounded qualification

| Approved concern | Result |
|---|---|
| An independently registered extension is discoverable through the ordinary path | Passed. Stock Text and an extension appear through one public method. The extension’s exact key and both declared endpoint shapes survive JSON round-trip. A retained earlier image stays unchanged and the refused batch contributes nothing. |
| Retrieval has no instance, presentation or authoring prerequisite | Passed by the same fixture. It installs providers but constructs no Block or presenter. The standalone reader exposes neither installation nor grants. Validator and navigation callbacks were unused. Deep-copy, freeze and exact-lookup controls verified the projected values and preserved the installed unbounded maximum. |
| Existing registry, exact lookup and admission checks | Five selected checks passed. They cover atomic key reservation, malformed JavaScript declarations and unknown type refusal, and three pre-existing headless owner/admission cases. The package’s TypeScript check and Semantica generated-register and reference checks passed. |

The new test on the accepted baseline reached the public lookup and failed on the absent `describeBlockTypes` method. [Baseline TAP](baseline.tap) · [Candidate TAP](candidate.tap) · [Assertion and scenario](../../semantica/revisions/capabilities-ii.xml)

Reproduce on Node 22.12.0 from the repository root.

```sh
npm --prefix metamorphosis/chrysalis-i run check
node --experimental-strip-types --disable-warning=ExperimentalWarning --test \
  --test-name-pattern='independent extension typologies|atomic registration|JavaScript providers|admission rejects ill-formed candidates|cold admission checks|a root with no text' \
  metamorphosis/chrysalis-i/test/{external,document-graph}.test.mjs
python3 metamorphosis/semantica/generate_pilot.py --check
python3 metamorphosis/semantica/validate_pilot.py
```

The witness is limited to SDK metadata and existing local admission controls. Browser, benchmark, optional re-acquisition and external transport qualifications remain outside this commission. DW-020 retains the shared catalogue question. Save As stays in DW-015, and future Consumers keep their own authority. Independent architectural and source legibility review is pending. [Deferred Work Register](../../semantica/deferred.md)

## Glossary

- [Typology](../../ontology/glossary.md#term-typology) — Versioned classification declaring a Block type’s semantic capabilities and structural roles.
- [Cardinality](../../ontology/glossary.md#term-cardinality) — Minimum and maximum count of matching relationships at one declared endpoint.
- [Registry](../../ontology/glossary.md#term-registry) — The owner of installed provider definitions used by exact lookup, metadata discovery and admission.
- [Grant](../../ontology/glossary.md#term-grant) — Permission to exercise an operation under the appropriate owner’s authority.
