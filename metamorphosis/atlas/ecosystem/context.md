# Mutable in context

### Map 1 · Follow an author's work across authority boundaries

**AS-IS · informational and operational · L0.** Scope is a browser workspace, its local services and durable resources. Boxes outside OS are people, files or service boundaries. Evidence includes the [existing architecture overview](../../../docs/architecture/OVERVIEW.md), [native Save](../../archaeology/reference-anchors/INDEX.md#a24) and [semantic authority](../../archaeology/reference-anchors/INDEX.md#a26). Offline recovery guarantees remain open.

```mermaid
flowchart TD
    Author -->|opens a tool| OS["OS · Mutable workspace"]
    OS -->|opens or edits| DOC["DOC · live Document"]
    OS -->|arranges occurrences| MAT["MAT · composition"]
    DOC -->|explicit Save| STORE["STORE · persistence"]
    MAT -->|explicit Space Save| STORE
    STORE <--> Files["Vault resources"]
    Files -->|saved source evidence| Facts["Derived search and mention facts"]
    OS -->|queries and authored operations| SEM["SEM · knowledge domain"]
    SEM -->|scoped reads| Facts
    SEM <--> Ledger["Vault semantic records"]
```

The two Save arrows can end at different files. The Document contains the words. A Space remembers how the author arranged access to them. A graph query can combine authored facts about an Entity with evidence extracted from saved resources. A result must retain enough provenance to identify which source a reader can open. [Object map](../macroarchitecture/objects.md) · [Application lifecycle investigation](../../../MUTABLE_APPLICATION_INDEPENDENCE_AND_LIFECYCLE_REPORT.md)

### Map 2 · Find the domain responsible for a change

**TO-BE · structural and extensibility · L0–L2.** This is a decomposition by responsibility. Lines mean “investigate under”. A domain can serve several siblings. Inputs are the [source inventory](../../archaeology/source-inventory.md) and [passports](../../ontology/entity-catalogue.md). Whether applications share a single hosting contract is open.

```mermaid
flowchart TD
    OS["OS · Mutable"] --> SHELL["SHELL · desktop"]
    OS --> DOC["DOC · documents"]
    OS --> SEM["SEM · knowledge"]
    OS --> MAT["MAT · composition"]
    OS --> STORE["STORE · persistence"]
    OS --> EXT["EXT · contributions"]
    SHELL --> INPUT["INPUT · routing and focus"]
    DOC --> TEXT["TEXT · text editing"]
    TEXT --> PROP["PROP · standoff properties"]
    DOC --> VIEW["VIEW · occurrence projections"]
    VIEW --> GEOM["GEOM · layout geometry"]
```

Transactions and verification cross the branches. The source of truth for an authoring operation belongs with the object it edits. Use the [desktop map](../macroarchitecture/desktop.md) for the entry point, [input map](../macroarchitecture/input.md) for command ownership and [mutation map](../microarchitecture/mutation.md) for the commit.

**Passports** · [OS](../../ontology/entity-catalogue.md#os) · [DOC](../../ontology/entity-catalogue.md#doc) · [STORE](../../ontology/entity-catalogue.md#store)

## Glossary

[Mutable](../../ontology/glossary.md#term-mutable) · [Vault / Cavern / Space](../../ontology/glossary.md#concept-vault) · [Passport](../../ontology/glossary.md#term-passport) · [Document](../../ontology/glossary.md#concept-document) · [Entity / Mention](../../ontology/glossary.md#concept-entity) · [Transaction](../../ontology/glossary.md#concept-transaction) · [Model status](../../ontology/glossary.md#term-model-status)
