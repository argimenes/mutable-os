# Semantication: Ontogenesis I — Architectural Discovery

```xml
<semanticate:commission
    xmlns:semanticate="urn:mutable:semanticate:1"
    id="ONTOGENESIS-I-001"
    phase="discovery">

  <semanticate:title>
    Ontogenesis I — Architectural Discovery
  </semanticate:title>

  <semanticate:mandate>
    Investigate the existing architecture of Block and BlockGraph
    ontogenesis, identification, typology resolution and composition
    within Mutable.

    Determine whether these responsibilities would benefit from
    consolidation within a proposed ontogenic Gateway named the Loom.

    This commission authorises architectural discovery and semantic
    analysis only. It does not authorise runtime implementation.
  </semanticate:mandate>

  <semanticate:context>
    The architect proposes the Loom as a Gateway capable of
    instantiating an unhoisted BlockGraph from JSON serialisation,
    including the degenerate case of a single Block.

    The proposed Loom would coordinate typology resolution,
    identity establishment, invocation of registered Block Creator
    handlers and BlockGraph assembly.

    The Loom is a candidate architectural nexus, not an approved
    implementation design.
  </semanticate:context>

</semanticate:commission>
```

## 1. Architectural intent

Discover whether Mutable already possesses an implicit ontogenic architecture distributed across multiple components.

The central hypothesis is that Block creation, currently undertaken through potentially disparate pathways, represents a recurring architectural concern that could benefit from a shared, extension-first Gateway.

This hypothesis must be tested against the source.

The investigation must not assume that introducing a new component is preferable to evolving an existing one.

## 2. Semantic vocabulary

The following meanings are approved as the conceptual basis of the investigation. Reconcile them with the existing ontology and glossary rather than introducing duplicate concepts.

| Concept | Meaning |
|---|---|
| Ontogenesis | Bringing a runtime individual into existence. |
| Typology | Classification determining structural and behavioural capabilities. |
| Identification | Establishment of an individual's identity. |
| Identity qualification | Qualification of local identity by its ownership context. |
| Composition | Assembly of constituent individuals into a coherent structure. |
| Reconstitution | Bringing a previously serialised individual into runtime existence. |
| Derivation | Creation of a new individual from an existing individual. |
| Hoisting | Admission of an existing individual into an appropriate host. |
| Presentation | Realisation of a perceptible form. |
| Loom | Proposed Gateway coordinating BlockGraph ontogenesis. |
| Weaving | Proposed name for an invocation of the Loom. |

Ontogenesis, identification, ownership, residency, activation, hoisting and presentation are distinct semantic concerns.

Their practical relationships must be discovered rather than presumed.

## 3. Discovery obligations

```xml
<semanticate:obligation id="OI-DISC-01">
  <semanticate:subject>Ontogenic pathways</semanticate:subject>
  <semanticate:requirement>
    Identify the significant source pathways through which Blocks
    and BlockGraphs currently come into runtime existence.

    Distinguish direct construction, delegated construction,
    deserialisation, reconstruction and derivation where applicable.
  </semanticate:requirement>
</semanticate:obligation>

<semanticate:obligation id="OI-DISC-02">
  <semanticate:subject>Identity establishment</semanticate:subject>
  <semanticate:requirement>
    Identify where GUIDs are generated, preserved, assigned,
    qualified, remapped and interpreted.

    Establish the current relationship between Block.GUID,
    Block.OwnerGUID, local identity and qualified identity.

    Distinguish implemented behaviour from approved but not yet
    implemented architectural policy.
  </semanticate:requirement>
</semanticate:obligation>

<semanticate:obligation id="OI-DISC-03">
  <semanticate:subject>Typology resolution</semanticate:subject>
  <semanticate:requirement>
    Identify Block type registries, factories, constructors,
    extension registrations and creation handlers.

    Determine how responsibility for type-specific instantiation
    is distributed between core and extensions.
  </semanticate:requirement>
</semanticate:obligation>

<semanticate:obligation id="OI-DISC-04">
  <semanticate:subject>BlockGraph composition</semanticate:subject>
  <semanticate:requirement>
    Determine where constituent Blocks are assembled, related
    and made available as a coherent BlockGraph.

    Investigate the treatment of internal references,
    external references, ownership and structural relationships.
  </semanticate:requirement>
</semanticate:obligation>

<semanticate:obligation id="OI-DISC-05">
  <semanticate:subject>Unhoisted existence</semanticate:subject>
  <semanticate:requirement>
    Establish whether a BlockGraph can currently exist independently
    of an Application, Document, Workspace and presentation.

    Identify any prerequisites, dependencies or side effects that
    constrain such existence.

    Do not conflate ownership with hoisting.
  </semanticate:requirement>
</semanticate:obligation>

<semanticate:obligation id="OI-DISC-06">
  <semanticate:subject>Architectural recurrence</semanticate:subject>
  <semanticate:requirement>
    Determine whether multiple components independently implement
    semantically equivalent ontogenic responsibilities.

    Distinguish genuine architectural duplication from legitimate
    differences in identity, typology or lifecycle semantics.
  </semanticate:requirement>
</semanticate:obligation>

<semanticate:obligation id="OI-DISC-07">
  <semanticate:subject>Semantic Residue</semanticate:subject>
  <semanticate:requirement>
    Consult the available Semantic Residue of previous versions
    of Codex OS and Mutable.

    Recover historically significant approaches to Block creation,
    identity, reconstruction, composition and registration.

    Identify valuable architectural properties that may have
    survived, fragmented or disappeared during Metamorphosis.
  </semanticate:requirement>
</semanticate:obligation>
```

## 4. Candidate ontogenic pathways

Investigate the following pathways where they exist in the current architecture:

- Creation of new Blocks.
- Document loading and reopening.
- Clipboard ingestion and paste.
- Block and BlockGraph duplication.
- Document derivation.
- Template instantiation.
- Import and migration.
- Undo/Redo reconstruction.
- Transclusion resolution.
- Semantex instantiation.
- Headless Block processing.
- AI-authored Block creation.
- Application-specific Block creation.

This is a discovery checklist, not an assertion that all these capabilities currently exist or employ independent creation mechanisms.

Record absent, deferred or hypothetical pathways as such. Discover additional pathways where the source warrants their inclusion.

## 5. Identity semantics

Identity must receive particular attention because ontogenesis does not necessarily imply the creation of a new durable identity.

```xml
<semanticate:constraint id="OI-ID-01">
  Ontogenesis and identity generation are not synonymous.
</semanticate:constraint>

<semanticate:constraint id="OI-ID-02">
  Reconstitution and independent derivation must not be treated
  as semantically equivalent operations merely because they
  consume equivalent serialisations.
</semanticate:constraint>

<semanticate:constraint id="OI-ID-03">
  Hoisting does not intrinsically imply identity generation
  or ownership reassignment.
</semanticate:constraint>

<semanticate:constraint id="OI-ID-04">
  Unhoisted existence does not intrinsically imply the absence
  of an OwnerGUID.
</semanticate:constraint>

<semanticate:constraint id="OI-ID-05">
  Identity and derivation policies must be reconciled with
  the latest approved architectural decisions, including local
  and qualified Block identity and derivedFrom provenance.
</semanticate:constraint>
```

Investigate whether an explicit identity policy supplied to the Loom would be sufficient to accommodate the discovered pathways.

Do not implement or prematurely standardise such a policy.

Where existing identity semantics are ambiguous, document the ambiguity and its practical consequences. Do not silently resolve it on behalf of the architect.

## 6. Candidate responsibility boundaries

Evaluate the following proposed allocation of responsibilities.

| Component | Candidate responsibility |
|---|---|
| Loom | Coordination of BlockGraph ontogenesis |
| Block Creators | Typology-specific instantiation |
| Document Service | Document retrieval, caching and persistence |
| Graph Gateway | Access to Graph Knowledge |
| Applications | Sovereign use of Blocks |
| Host mechanisms | Admission and hoisting |
| Presentation mechanisms | Perceptible realisation and Cell materialisation |

The allocation is a hypothesis for investigation, not an architectural mandate to redistribute existing code.

In particular, determine whether the Loom could operate without knowledge of specific Applications, presentation technologies or concrete Block typologies.

## 7. Constitutional constraints

```xml
<semanticate:constraint id="OI-CONST-01">
  Preserve Extension-First Architecture.
  Core ontogenic coordination must not require knowledge of
  concrete extension-owned Block typologies.
</semanticate:constraint>

<semanticate:constraint id="OI-CONST-02">
  Preserve Application Sovereignty.
  The proposed Loom must not become an Application Manager
  or determine how Applications use their Blocks.
</semanticate:constraint>

<semanticate:constraint id="OI-CONST-03">
  Preserve Platform Independence.
  Investigate whether ontogenesis can occur independently
  of browser, desktop, TUI and other presentation environments.
</semanticate:constraint>

<semanticate:constraint id="OI-CONST-04">
  Preserve the distinction between Blocks and ephemeral Cells.
  Do not presume that Block ontogenesis requires Cell materialisation.
</semanticate:constraint>

<semanticate:constraint id="OI-CONST-05">
  Do not presume that ontogenesis requires global registration,
  persistence, residency, activation or presentation.
</semanticate:constraint>

<semanticate:constraint id="OI-CONST-06">
  The proposed Loom should reduce architectural complexity,
  not merely introduce another layer of indirection.
</semanticate:constraint>
```

Flag any discovered constitutional violations prominently.

Distinguish confirmed violations from suspected violations and unresolved semantic questions.

Likewise, identify exemplary existing implementations and successful behaviours worth preserving.

## 8. Semantica methodology

Use the current repository-native Semantica and Semanticate conventions.

The XML identifiers and structures in this commission communicate semantic intent. Reconcile their representation with the current supported schemas rather than extending those schemas merely to accommodate this commission.

### As-is before to-be

Map the existing architecture before formalising any proposed architecture.

Distinguish:

- Observed source behaviour.
- Existing architectural assertions.
- Approved but unrealised policy.
- Historical Semantic Residue.
- Architectural inference.
- Candidate future design.

Do not promote an inference or hypothesis into an established architectural assertion without sufficient evidence.

### Semantic triangulation

Where relevant, reconcile architectural documentation, executable source and existing evidence.

Identify disagreements between these sources explicitly.

### Architectural generics

Investigate whether Ontogenesis is a genuine architectural generic recurring beyond Block creation.

Record compelling examples where discovered, but do not broaden the implementation scope of the Loom.

### Misunderstandings Register

Where the investigation reveals a material misunderstanding by the architect, commissioning assistant or implementing agent, record it with appropriate provenance under the established convention.

The purpose is semantic clarification and institutional learning, not attribution of blame.

## 9. Migration assessment

Produce a proportionate assessment of what introducing the Loom would involve.

For each significant existing ontogenic pathway, identify:

| Field | Description |
|---|---|
| Source | Relevant source location |
| Current responsibility | What the component actually does |
| Identity semantics | How identity is established or preserved |
| Dependencies | Required services, registries or hosts |
| Side effects | Observable consequences of creation |
| Candidate disposition | Retain, delegate, migrate, consolidate or retire |
| Migration difficulty | Qualitative assessment with rationale |
| Semantic uncertainty | Questions requiring architectural judgement |

Consider incremental migration where appropriate.

Identify existing components that might already constitute a suitable foundation for the Loom.

Give particular attention to opportunities for removing duplicated responsibilities, unnecessary indirection and core-to-extension coupling.

Do not estimate implementation effort with unsupported precision.

## 10. Questions reserved for architectural judgement

The following questions are explicitly unresolved:

1. Should a Block Creator be permitted to expand one serialised Block description into a larger BlockGraph?
2. Should identity policy be supplied explicitly to every Loom invocation?
3. What guarantees must a returned unhoisted BlockGraph possess?
4. How should unavailable or unrecognised Block typologies be handled?
5. Should the Loom be a new Gateway or an evolution of an existing component?
6. Which existing creation pathways should remain outside the Loom?
7. Is Ontogenesis a sufficiently general architectural concept to warrant adoption beyond Blocks?

Investigate these questions where source evidence is informative.

Do not silently convert them into implementation decisions.

## 11. Deliverables

Produce a concise, source-grounded architectural discovery report containing:

- An as-is architectural map.
- An ontogenic pathway register.
- An account of existing identity semantics.
- A responsibility and migration matrix.
- Relevant findings from Semantic Residue.
- Constitutional red flags and green flags.
- Semantic ambiguities and candidate architectural generics.
- A recommendation concerning the introduction of the Loom.

Maintain relevant Semantica registers in accordance with established project conventions.

Provide a Semanticate response relating the findings to the obligations in this commission.

## 12. Proportionality and scope

```xml
<semanticate:scope id="OI-SCOPE-01">
  <semanticate:authorised>
    Source inspection.
    Architectural analysis.
    Semantic mapping.
    Historical investigation.
    Relevant documentation and register updates.
    Proportionate migration assessment.
  </semanticate:authorised>

  <semanticate:excluded>
    Runtime implementation of the Loom.
    Migration of existing creation pathways.
    Changes to identity behaviour.
    Speculative architectural infrastructure.
    New runtime qualification suites.
    Unauthorised expansion of Semantica or Semanticate schemas.
  </semanticate:excluded>
</semanticate:scope>
```

Existing tests and evidence may be consulted where informative.

Do not construct elaborate qualification infrastructure to prove hypothetical defects.

The scale of the discovery artefacts should remain proportionate to the architectural questions being investigated.

## 13. Completion and acceptance

```xml
<semanticate:completion id="OI-COMPLETE">
  <semanticate:condition>
    The architect can understand how Blocks currently come into
    existence, how their identities are established, how their
    typologies are resolved and how they become composed and hoisted.
  </semanticate:condition>

  <semanticate:condition>
    The proposed Loom can be evaluated against source-grounded
    architectural evidence rather than conceptual appeal alone.
  </semanticate:condition>

  <semanticate:condition>
    Significant migration opportunities, risks, uncertainties
    and potential simplifications are visible.
  </semanticate:condition>

  <semanticate:condition>
    Runtime behaviour remains unchanged.
  </semanticate:condition>

  <semanticate:gate>
    Return findings for independent architectural review.
    Do not proceed to architectural realignment or implementation
    without explicit authorisation.
  </semanticate:gate>
</semanticate:completion>
```

## Closing architectural principle

The purpose of Ontogenesis I is not to justify the Loom.

It is to discover whether the Loom is the natural architectural expression of a responsibility Mutable already possesses.

Prefer the discovery of a genuine architectural nexus over the invention of an unnecessary abstraction.
