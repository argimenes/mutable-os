# Semantica-Driven Development · Architectural Code and realisation

Status: working method approved by Iian; this expression is Sophia's proposed
documentary consolidation. The existing [authoring conventions](../conventions.md)
and Human Approval gates still govern. The method is deliberately lightweight.

## Four domains, one evolving system

| Domain | Meaning |
|---|---|
| Architectural Code | Semanticese in Semanticon: concept and contract declarations, design intent, Algorithmica, Semantex, source correspondence and scenarios. May include rigorous expressions, tentative formulations and questions. |
| Source Code | Realisation in a concrete implementation language: production source or deliberately provisional specimen source. |
| Object Code | The generated/translated/built representation appropriate to the technology (e.g. a browser bundle). With interpreted code, a separate build artifact might not exist. |
| Executing Code | A particular admitted execution in an identified environment. Its actual observations belong to that execution, not automatically to every artifact made from the same source. |

Standoff maps join these domains in **both directions**. Code informs Architectural
Code; Architectural Code guides code. Neither a source locator nor a successful
prototype observation changes an architectural requirement by itself. Keep existing
adopted Semantica mappings and evidence; use provisional correspondence while
exploring, then reconcile actual production correspondence at adoption.

## Working cadence

~~~algorithmica
repeat as useful:
  Iian + Sophia + Astra refine ArchitecturalCode in Semanticon
    articulate intent, semantic constraints, behaviour, UX, questions
    reconcile with established owners and adopted obligations
    resolve authorial ambiguity before treating proposed meaning as approved

  choose with HumanArchitect:
    DirectRealisation:
      review production design; obtain construction authority
      realise the approved ArchitecturalCode in production SourceCode
      qualify within a separately approved budget; review and consolidate

    ExploratoryRealisation:
      choose a narrow question and minimum meaningful environment
      build a provisional independently runnable specimen
      Iian plays with the executing specimen
      record observations and limitations against exact revisions
      refine ArchitecturalCode and/or specimen; iterate or discard
      // no implied production adoption, qualification or permission to merge

    ContinueAuthoring:
      refine without implementing

  retain exact provenance for approved architectural and executable outcomes
~~~

Architectural Code should carry the durable detail. A Semantication should primarily
name its revision, authorial dispositions, requested delta, questions and authority.
Astra's reconciliation can update the architectural files in place; questions and
answers have homes in the enduring capability. Preserve original meaning and history.
Use a formal verification tool (e.g. AEL) only where a specific obligation is amenable
and the cost justified; no compiler, new grammar or universal proof gate is required.

## Provisional specimens

SPECIMEN [Convention] Place the brief and observation entry at the nearest enduring
capability in Semanticon. Keep source independently runnable and clearly designated
as experimental, either in a portable specimen folder/package or on a disposable
repository branch/worktree. A branch-based specimen can assemble existing code;
a standalone HTML/JS one can answer a local browser question. Prefer reuse when it
tests the real contract economically. A Notebook/Atlas-like experience combining the
question, Architectural Code, playable specimen and observations is welcome, not
mandatory. No prerequisite to build a specimen platform.

A specimen entry should tell us, in ordinary prose:

- the architectural revision and precise question, the capability reused and what is
  substituted or omitted;
- the source revision/path and actual runnable artifact (or reproducible build/run
  instructions, if no independently packaged artifact is practical);
- how to play with it in a browser; any dependencies, environment or fixture data;
- what was observed, what is simulated, and what remains untested;
- the architectural questions/deltas that result. Dispose of its runtime when no
  longer needed; keep the useful observation and its provenance.

### Algorithmica — provisional correspondence

~~~algorithmica
ArchitecturalObligation ── intends ──> capability / behaviour

SpecimenSource ── explores(ArchitecturalObligation, expressly scoped) ──> question
SpecimenArtifact ── builtFrom ──> SpecimenSource@revision
ObservedExecution ── runs ──> SpecimenArtifact@identity
Observation ── bearsOn ──> question
// This does NOT entail that production SourceCode realises the obligation.

ProductionSource ── actualCorrespondence ──> adopted ArchitecturalObligation
QualifiedExecution ── boundedEvidence ──> realised production contract
~~~

The words above describe relations, not new registered relation IDs or a file
format. Reuse existing Semantica [locations](../../semantica/locations.xml) and
[evidence](../../semantica/evidence.xml) when a realisation is established and adopted.
Respect `ExplicitProvisionalRealisationAuthority` in the current assertions.
For a disposable experiment a small pinned Markdown record suffices.

## Contextual redeployability

PROPOSE [Diagnostic] For any purportedly independent capability, can we assemble a
meaningfully minimal environment that uses it without starting an entire surrounding
Application? What dependencies are genuinely needed by its meaning, owner, grants
and lifetime? Which are accidental to a particular mounting or composition?

This is a practical diagnostic of the existing [Capability Independence](../../constitution/capability-independence.md)
and [Application Sovereignty](../../constitution/application-sovereignty.md) meanings;
it does not mandate isolation for every feature, flatten authority or justify a
speculative extraction. Do not register a new canonical generic unless a residual
meaning is established. A failed cheap composition is an architectural finding,
not permission to launch a broad refactor.

The first application is the [Ephemeral Cells specimen](../editor/ephemeral-text-stream/specimens/ephemeral-cells-i/brief.md).

## Redeploy real capabilities where earned · exemplar II

Prefer a prototype as a different composition of real, reusable system
capabilities rather than a miniature reimplementation. Where economical, assemble
existing owner/SDK/renderer capabilities in a disposable context. A truthful
surrogate is still useful for an isolated browser question; a failed cheap
composition is a finding. Do not require independent packaging of every component
or launch a speculative prototype framework. A future Semantex specimen declaration
may become a useful composition surface through practice; no new dialect/compiler
is commissioned. [Ephemeral Cells II](../editor/ephemeral-text-stream/specimens/ephemeral-cells-ii/brief.md)
is the first effort to bring the exploratory mechanism into the actual editor's
smallest meaningful environment.
