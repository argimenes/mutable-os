# Constitutional principles

**01 · Mutability. Same Thing. Many Forms.** A researcher may rename a person, rearrange a publication or reinterpret a passage while retaining what still identifies it. A quotation, an exchanged contribution or a preserved historical state can owe its meaning to being immutable. The choice of what survives each transformation belongs in the resource's passport. [Phase III directive](phase-iii-directive.md) · [Transformation witnesses](../atlas/mutability.md)

| Order and principle | Consequence that a reviewer can inspect |
|---|---|
| **Philosophical** | |
| 01 · Mutability | State what changes, what survives, the effect on references and how a person can trace or reverse the change. |
| 02 · Semantic Independence | Hide a style or replace its renderer. The authored meaning and endpoints survive. |
| 03 · Resource Independence | A second host opens the same resource and declares its own available workflows. |
| 04 · Provenance | A reader can distinguish the source's author, the person making an assertion and the person accepting an import. Record consequential transformations. |
| **Architectural** | |
| 05 · Block Sovereignty | A compatible host can use a Spread's intrinsic rendering and behaviour. Specialised editorial tools may belong to an application. |
| 06 · Representational Independence | Different occurrences may maintain different editing machinery and agree on resource identity and revision. |
| 07 · Composability | Rearrange constituent Leaves or Waypoints while preserving their meaningful targets. Share composition rules where the constituents have the same invariants. |
| 08 · Local Authority | The workspace validates and orders accepted local changes. Ordinary use works offline. People primarily collaborate by deliberately exchanging material. |
| 09 · Knowledge Graph Coherence | Follow an assertion to its source across storage boundaries. Identify the authority and freshness of each hop. |
| **Engineering** | |
| 10 · Locality | Hold the edit and its dependencies fixed, increase unrelated material and count the work. |
| 11 · Latent Complexity | An inactive capability must justify its ongoing cost. When active consumers need the same geometry, one coordinated upfront measurement can cost less than several independent reads. |
| 12 · Architectural Economy | Name the caller and invariant for each dependency. Compare the simplest design satisfying both with the proposed mechanism. |
| 13 · Human Legibility | A developer can follow a mutation, its dependencies and its release path through concise, cohesive code without AI mediation. |
| 14 · Local-first Responsiveness | Compare matched everyday tasks with Obsidian on the same device and content. Measure the additional costs of invoked Mutable capabilities separately. |
| 15 · Capability Independence | Withdraw an optional provider, reopen the resource and inspect its identity, authored material, references and provenance. Record the operations still available and the condition for restoring the others. [Constitutional directive](capability-independence.md) · [Contraction evidence](../atlas/capability-independence.md#contraction) |
| 16 · Interaction Mutability | Enter a child interaction, keep its enclosing source and operation, then confirm or cancel. Check who interprets the input, which intentions coexist and which owner admits an authored change. [Directive](interaction-mutability.md) · [Interaction cases](../atlas/interaction-mutability.md) |

The original mandate, Phase II records and new review witnesses give the reasoning behind these commitments. Implementation choices and unresolved policies remain in the decision register. [Mandate](foundational-directive.md) · [Design Intent Records](design-intents.md) · [Decisions](../decisions/register.md)

### Nexus-Oriented Engineering in the editor

Property containment is a nexus point. A caller can ask whether a Cell lies between two endpoints using three current indexes. The splice that changes Cell order owns the work of repairing endpoint references and updating displaced indexes. Once it publishes the revision, a reader can trust those values. [The architect’s coding praxis](nexus-oriented-engineering.md) · [Containment contract](../specifications/core-editor.md#containment)

Geometry has a different point of coherence. A text revision can be ready for reading while its new line boxes are still pending. The mount measures the affected lines and publishes a complete layout generation for the underline, preview and hit test to share. Phase VI specifies what a reader may trust at publication. Phase VIII compares the measurement saved against the work and memory spent maintaining the cache. [Publication boundary](../specifications/block-synchronisation.md#presentation-timing) · [Phase VIII comparison](../verification/core-editor-workloads.md#frame-cost)

<a id="speedy-strengths"></a>
### Four engineering strengths to preserve from Speedy

1. **Simplicity.** Start with the Block’s master Property collection, direct endpoint references and an understandable Cell index sweep. [Containment baseline](../specifications/core-editor.md#containment)
2. **Strategic timing.** Admit input and show edited text promptly. Schedule layout-dependent presentation work at a point where the DOM reflects the edit. [Phase VI publication boundary](../specifications/block-synchronisation.md#presentation-timing)
3. **Strategic measurement.** Measure necessary Cell, line and container geometry together for the active occurrence. The first visible underline and subsequent navigation can use the same layout result. [Frame contract](../specifications/core-editor-occurrences.md#frame-pass)
4. **Strategic metadata caching.** Retain direct addresses, current text positions, and previous/current geometry for their respective lifetimes. Give each cache an owner, validity rule and release point. [Historical evidence](../archaeology/core-editor-lineage.md#strategic-measurement)

Latent Complexity asks whether work has a justified consumer. Once several consumers need the same result, measure the total cost of preparing it once and reusing it across the interaction. [Phase VIII comparison](../verification/core-editor-workloads.md#frame-cost)

The architect establishes [foundational data structure design](foundational-data-structure-design.md) as the discipline that applies this praxis to resident and durable representations. [Operation-oriented passports](../atlas/data-structure-passports.md)

### The Principle of Temporal Leverage

At an edit boundary the old text, affected endpoints and owning revision are available together. Use that occasion to maintain structural integrity and prepare the accepted change. At the next usable layout, an occurrence can measure once for several readers. Choose each occasion by the earliest point its inputs are coherent, the deadline of its consumers and the amount of work they can actually share. [Architect’s doctrine](coherence-cadences.md) · [Cadence passports](../atlas/coherence-cadence-passports.md)
