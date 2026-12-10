# Developing Mutable with Semantica

Use Semantica when a change affects who may decide, who owns state, what a caller can rely on, or when a guarantee becomes true. This includes SDK capabilities, identity and lifecycle, mutation and coordination, persistence and provenance, computational coherence and significant refactoring. The author of the change traces those obligations from the brief through the implementation to the evidence. A reviewer should be able to follow the same trace.

Scale the record to the decision. Correcting a link needs the link checked. Repairing an isolated defect against an existing assertion can cite that assertion and add a regression witness in the ordinary change record. Moving an implementation site can require a locator update even when behaviour is identical. A change spanning authorities, consumers or several preservation obligations usually warrants a revision program. Reuse the existing brief, test, passport or decision record where it already explains the change. [Accepted revision programs](../semantica/revisions)

## Development lifecycle

1. **Resolve.** Start with the affected concepts and assertions. Follow their relationships to the authorities, contracts and consumers, then follow the implementation anchors to the decisions they locate. Read the scope, exceptions and revision of the available evidence. Inspect real callers, writers, failure paths and unannotated sites. If the sources disagree, record the discrepancy and investigate the governing contract. Escalate an unresolved architectural decision when the choice affects safe translation. [Catalogue](../semantica/entities.xml) · [Assertions](../semantica/assertions.xml) · [Relationships and coverage](../semantica/relationships.xml) · [Locators](../semantica/locations.xml) · [Evidence](../semantica/evidence.xml)
2. **Specify.** Use stable identities to state what the change introduces, amends, preserves, retires or excludes. Give each affected obligation an owner, scope and observable outcome, including permitted failures or exceptional exits. Identify real differences between providers and consumers. Where the experimental grammar leaves a choice open, record the interpretation that will govern the implementation.
3. **Translate.** Use the simplest realisation that preserves the stated meaning in the target language. Start at the existing extension or SDK boundary. Keep each decision with its authority and expose only the capabilities its collaborators need. Check independent consumers when a contract changes. Keep rationale at the decision site. [Extension-first directive](extension-first-directive.md) · [Standing principles](principles.md#cohesion-and-variability) · [Design assurance](human-legibility.md)
4. **Qualify.** Choose a witness that would fail if the scoped obligation were broken. Exercise the normal entry point and a relevant refusal, stale lifetime, independent provider or adverse control. For a performance-sensitive change, hold the affected work constant while increasing unrelated material and count what the operation touches. Use the real Flint journey when typing cost is in question. Record the workload, environment and qualified source revision. [Engineering requirements](engineering-requirements.md)
5. **Enrich.** Preserve each identity whose meaning survives. When a decision moves, rebind its anchor, inspect the new site and then update its locator and fingerprint. If meaning changes, describe the revised scope or replacement and review which evidence still applies. Add only the entities, relationships or assertions needed to explain or preserve the discovery. Keep historical observations and test results at their original revisions. Link new results to the actual executable revision exercised. An untested working-tree change cannot inherit the evidence of its parent commit.

Distinguish a declared architectural relationship from a dependency inferred by inspecting code. For example, a consumer calling an SDK capability depends directly on the contract. Naming a particular provider as a direct dependency requires separate evidence. Say which intermediate contract or capability connects the participants. Record gaps, competing readings and unrepresented relationships where they affect a decision. An unresolved question carries no normative force.

## Review and definition of done

Raise a **blocking architectural violation** prominently when the change breaches Application Sovereignty, extension-first construction, platform independence, capability boundaries or canonical authority. Identify the principle, the decision site and the consequence even if the tests pass. Classify other findings by what they require of the author. An implementation defect has a known contract to restore. An unresolved architectural decision needs an owner and a choice. A maintainability concern should identify the future change or diagnosis it makes harder. A stylistic preference carries no architectural gate. Record a **green flag** when a specific, evidenced design decision deserves reuse. [Application Sovereignty](application-sovereignty.md) · [Translation III review](../semantica/RESOURCE_SERVICE_COHESION.md)

A substantive change is ready when a reviewer can trace:

- The applicable constitutional guarantees to the authorities, responsibilities and coordination points that preserve them, with a requirement for each new variation.
- Its new and preserved obligations to evidence of the appropriate kind. **Behavioural evidence** records an observed result on a workload. **Structural verification** checks declared references and bindings. **Source observation** identifies what an inspected path does at a revision. **Architectural judgement** explains why a placement or trade-off suits the requirement.
- Performance-sensitive paths to checks for the work performed, and significant discoveries to the current catalogue, code and locators. State the remaining limitations, unresolved decisions and coverage gaps.

Run `python3 metamorphosis/semantica/validate_pilot.py` from the repository root after changing the model or an anchored source. The validator checks the declared inventory, typed references, edges, locators and fingerprints. Runtime obligations need their own witnesses. [Vocabulary](../semantica/vocabulary.xml) · [Validator](../semantica/validate_pilot.py)

## Language independence and research scope

| Layer | What belongs here | Example |
|---|---|---|
| Universal semantic vocabulary | Ways to express concepts, authority, responsibility, contracts, invariants, identity, lifetime and evidence | A responsibility has a bearer. Several responsibilities may share one implementation site. |
| Reusable engineering knowledge | Principles and abstractions expressible across projects and languages | Semantic Cohesion, Justified Variability, Nexus-Oriented Engineering and LifetimeScopedObservation. An observer's eligibility is checked at callback entry. Each use must specify the lifetime, event and delivery policy. |
| Mutable architecture | Project entities, their particular contracts and links to implementation and qualification | Applications, Blocks, Cabinets, Documents, Occurrences and Routes. TypeScript callbacks and microtasks realise this instance of admission observation. |

For a proposed reusable construct, ask what another language or execution environment would have to preserve and which choices its implementation could make independently. Keep target-language syntax, scheduling primitives and source locators in the implementation binding. Translation II supplies a worked instance. Cross-language reuse remains a research question. [Translation II](../semantica/ROUTE_ADMISSION_OBSERVATION.md)

The three accepted translations demonstrate feasibility in their qualified Mutable scenarios. Comparative advantage over conventional prompting, universal effectiveness and formal behavioural equivalence remain unestablished. The controlled reader trial recorded a discovery failure. The pilot guide and trial instructions describe their historical experiments. [Pilot guide](../semantica/README_V02.md) · [Reader trial](../semantica/SEMANTICA_II_TRIAL_01.md) · [Adoption decision](../decisions/register.md)

On the next substantive change, record which declarations informed a decision, which needed correction and which updates merely duplicated an existing record. Use that experience to simplify maintenance. Apply Semantic Cohesion and Justified Variability to Semantica itself. Pursue specialisation, explicit bindings, graph traversal or deterministic translation when a recurring engineering need justifies them and an independent witness can qualify the result.

## Glossary

- [Nexus](../ontology/glossary.md#term-nexus) — An operation whose correctness or cost has disproportionate consequences for its callers.
- [Qualification](../ontology/glossary.md#term-qualification) — Evidence used to judge a scoped requirement at an identified revision.
- [Lifetime-scoped observation](../ontology/glossary.md#concept-lifetime-scoped-observation) — A provider accepts revocable registrations and rechecks eligibility before entering each callback.
