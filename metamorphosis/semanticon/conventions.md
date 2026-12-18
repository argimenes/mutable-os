# Semanticon authoring conventions · I

A lightweight, experimental convention approved for the first authoring exercise. Refine it by using it, not by writing a grammar specification.

## 1. Organise by enduring capability

Create a directory at the nearest sensible semantic home, not per implementation technology or milestone. For example, an editor mechanism used by several Instruments belongs under `editor/`; its consumer-specific interaction belongs under `instruments/`. Other homes such as `gateways/` and `persistence/` can emerge when there is work to put in them.

| File | Purpose |
| --- | --- |
| `intent.md` | Human-authored meaning, examples, tentative ideas, questions and dispositions; plain language and pseudocode welcome. |
| `contract.xml` | Formalised Semantica candidate or an explicit reference to an adopted contract. Use the existing revision/assertion vocabulary; do not invent a parallel ontology. |
| `behaviour.alg.md` | Algorithmica: procedural, relational, temporal, dataflow, algebraic or other notation that conveys the meaning best. |
| `presentation.stx` | Semantex declaration where UI matters; differentiate documentary component roles from verified catalogue bindings. |
| `scenarios.md` | Discriminating expected behaviours and preservation cases, not a compulsory test suite or an authorisation to run it. |
| `checks/` | Optional selective mechanisation where an executable check contributes actual rigour. No directory until needed. |

Use only the files a capability needs. A simple change can be one edit to an existing file. Link rather than restate. Write detailed Algorithmica in place of repetitive sequential prose; explanatory prose remains valuable for intent, rationale and uncertainty. Candidate IDs remain stable across edits, and an adopted assertion retains its established ID and authority. Use Git history for versions rather than copying files each iteration.

## 2. Mark the intent, not the language

A marker applies to the following paragraph, block or expression. It can have an optional local ID, e.g. `REQUIRE [ET-01]`. Use IDs when other files, questions or decisions depend on a statement. IDs identify records within their capability, not new canonical semantic entities. Names and prose can precede a marker. No line-by-line tagging is necessary.

| Marker | Meaning |
| --- | --- |
| REQUIRE | Desired outcome or restriction the author is asserting. This is not proof of existing behaviour or automatic construction authority. |
| PROPOSE | A candidate representation, algorithm, library choice, UX or design. Alternatives remain possible. |
| ASSUME | A premise not yet established. Identify what would change if false. |
| DELEGATE | A bounded implementation decision left to the named recipient; preserve named constraints. |
| INVESTIGATE | Establish actual source, behaviour, feasibility or evidence before making a decision. |
| QUESTION(Sophia) / QUESTION(Astra) | Address a direct question; mark the point in the source that needs an answer. |
| SCENARIO | Concrete starting conditions, actions and expected outcomes. May illustrate a requirement or pose a tentative case; state which. |
| ANSWER(Sophia) / ANSWER(Astra) | Link the question ID; respond with basis, including uncertainty. |
| DECISION(Iian) | Record the actual human disposition, scope, source and affected IDs. Never infer a decision from an assistant answer. |

A question can be inserted directly at the conceptual seam:

> REQUIRE [example-1] Preserve the author's selected text when linking it.
>
> PROPOSE [example-2] Use the current editor's atomic range annotation operation.
>
> QUESTION(Astra) [example-q] Does that operation admit the current grapheme seam and preserve intersecting annotations?
>
> ANSWER(Astra) [example-q] (pending).

Prose, interfaces, mathematical rules and algorithms can each be REQUIRE or PROPOSE. A precise algorithm can be tentative; an ordinary sentence can be authoritative. If a library is unfamiliar, describe the required *observable effect*, then INVESTIGATE its actual supported interfaces. Do not invent an API to give the appearance of precision. A delegated choice is not a transfer of architectural mandate.

## 3. Provenance, disposition and evidence are separate

At a material change identify who expressed it, whether it is a quotation or transcription, and the relevant decision or source revision. Keep answers with their question; a revised expression may supersede a proposal without deleting the original authorial rationale. Mark unresolved questions openly. An assistant may formalise and suggest, not self-authorise.

Use ordinary status in the file header or affected record: **draft**, **approved intent** (Human Approval I applies only to its identified scope), **reconciled design** (indicate whether approval is pending or granted), **realised** (exact code pin), **qualified** (exact observation/evidence and scope), or **superseded**. These are distinctions of meaning, not a mandatory workflow enum: applicability, approval, implementation and evidence may coexist at different scopes. An observed fact needs a source link or evidence pin, not a REQUIRE marker. A historical witness cannot qualify a current executable.

The formal XML in this pilot is candidate revision source. Its assertion modality expresses intended obligation, not adoption. Do not add it to register-sources.xml until the governing decision and actual canonical correspondence have been reviewed. On adoption keep one maintained formal source, referenced from its authoring home; reuse or move rather than fork an assertion. See [existing lifecycle](../constitution/semantica.md) and [approval gates](../semanticate/README.md#human-approval-gates).

## 4. Working together

1. Iian and Sophia shape intent, including uncertain parts; Iian may compose directly in mixed prose and Algorithmica.
2. Sophia proposes the formalisation beside the original intent, checks it with Iian, and retains open questions and their addresses. Human Approval I determines the actual requirements.
3. A short Semantication points Astra at the exact Semanticon revision, the applicable decisions and accepted baseline. Astra reconciles it against existing architecture, historical repertoire, code and evidence. Return already-satisfied / change-needed / investigate / deferred dispositions and focused amendments, including any conflict or missing capability.
4. Review amended source and proposed design; Human Approval II and explicitly scoped qualification authority precede their corresponding work. Astra constructs, then binds the realised source and qualified evidence at their actual revisions.
5. Human Approval III and consolidation authority remain separate. The Semanticon remains a living, versioned source; do not freeze meaning into an exchange.

Where source is amenable, a selective check (including a framework such as AEL, subject to its actual capability and a later decision) may establish a particular structural or computational property. This is neither a requirement to mechanise every obligation nor a licence to confuse a checked property with full behavioural qualification. Do not start tooling work until a need justifies it.

Prefer one durable source expression and short reference-bearing Semantications over repeating the architectural source in each exchange. Keep records proportionate; this convention itself is experimental and should get smaller where practice permits.

## Architectural Code and specimens · II

Use the [realisation convention](workflow/realisation.md) for architecture-first authoring, direct realisation and provisional browser specimens. Keep one semantic home per enduring capability. The [system overview](architecture/overview.md) connects those homes with existing adopted sources; navigation is not a new catalogue or ownership declaration.
