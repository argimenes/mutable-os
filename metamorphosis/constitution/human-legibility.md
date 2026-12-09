# Human Legibility and Preservation of Rationale

Mutable source communicates a working theory to the next developer. A qualified implementation preserves the mechanism, the reason for choosing it, the assumptions that make it correct and the guarantees its callers depend on. A developer with the repository and a debugger must be able to understand, maintain and extend it independently. Prefer clarity to brevity subject to demonstrated runtime requirements. This standard applies from Chrysalis through Mutable, including experimental hosts and qualification code.

## Writing a change

- Give each substantial module an owner and a caller. Identify which state is authoritative, which identities survive an edit and who releases subscriptions, caches and acquired resources.
- Name positions in the units used at their boundary. A scalar gap, a UTF-16 DOM selection and a page-local array index can all be numbers in the same operation. Explain where conversion rejects an invalid position.
- Make preparation, installation and first external observation visible in the source. Explain why intermediate state is safe and where failure is still reversible. Put meaningful transitions on separate debugger lines.
- Document expensive reads. Say what a cold read allocates, what a hit reuses, what invalidates it and what the worst case traverses. Use workload evidence for performance claims.
- For a surprising threshold, name its unit and classification. Record evidence for the choice or acknowledge the missing calibration. Share a policy only when both callers must preserve the same decision.
- For an extension, explain registration, authority, success and refusal, withdrawal and the lifetime of supplied handles. For a test, name the scenario and the failure its oracle distinguishes. Keep historical oracles independent.
- Scale the explanation to the decision. A clear accessor may need only its type. A comment describing a loop line by line provides little help in diagnosing a broken invariant.

## Review exercise

“Copy left and right” leaves a maintainer guessing which objects can be recreated. “Transfer materialised Cells from the surviving prefix and suffix so references held by a reader stay valid. Leave inserted slots empty until requested” supplies a falsifiable guarantee. A test can hold a Cell on either side, splice between them, compare references and count allocations.

“Use 1024 for performance” mixes two decisions. Text leaf capacity counts UTF-16 units and limits local coordinate work. The directory spread cutoff counts entries passed as arguments and bounds a JavaScript call. A reviewer should be able to change one policy without changing the other.

At qualification, ask a fresh reader to trace an ordinary edit, an exceptional path and a release using repository evidence. Record their breakpoint, observed guarantee and remaining questions. Run the affected oracle and bounded-work checks, and compare like-for-like workloads when changing performance-sensitive code. Approval requires both the trace and the evidence.

## Cumulative Engineering Intelligence

Every implementation should improve the conditions under which subsequent implementations are developed. Preserve the purpose, constraints and rationale of each significant decision in source so successive human and artificial developers inherit a working understanding. When an invariant changes, update the explanation and its executable witness together.

## Source and acceptance requirements

Begin each substantive module with its architectural role, collaborators and ownership. Describe the lifetime, representation and invariants of nontrivial structures before presenting their maintenance algorithms. Give significant functions, including local callbacks, a contract visible before their bodies. State what the inputs measure, what the result means, what may change or fail, who may observe the change and what work it can require. Use an example where coordinate conversion, branching semantics or ownership would otherwise require mental simulation.

Express a substantial algorithm in inspectable stages. Name both sides of a conversion or transfer. Separate intermediate computation from authoritative writes when they need different breakpoints. Document policy units, evidence and uncertainty at the decision site. Preserve independent test oracles and proportion the explanation to the engineering decision.

For qualification, give a fresh reader the name, signature, documentation and immediate context before showing the body. Ask them to predict purpose, inputs, result, effects, assumptions and guarantees. Compare their prediction with the body and an executable example. Record affected functions and source references, including a random inspection. Return a failed file for revision, then repeat the reading. A trivial-file exception requires a specific reason and independent agreement.

Include a Glossary in each human-maintained file. Define specialised terms locally or link their stable identifiers in the [project glossary](../ontology/glossary.md). Explain the coordinate unit, origin and lifetime wherever a term has several meanings. Keep schema-valid documentation in configuration files and preserve generated artifacts as evidence. Check glossary references alongside function contracts.

A significant function’s name must identify its action and the object or unit it acts on. Test the name and signature before reading the comment. For example, getOrMaterialiseCell signals a possible allocation, and remapCellsAfterTextReplacement identifies a projection update after a committed edit. Keep established SDK entry points compatible and give their internal implementations descriptive names.

## Glossary

[Correctness oracle](../ontology/glossary.md#term-oracle) · [Text leaf](../ontology/glossary.md#term-leaf) · [Qualification](../ontology/glossary.md#term-qualification) · [UTF-16 code unit](../ontology/glossary.md#term-utf16-unit) · [Mutable](../ontology/glossary.md#term-mutable) · [Text gap](../ontology/glossary.md#term-text-gap) · [Astra Assembly](../ontology/glossary.md#term-astra-assembly) · [Cumulative Engineering Intelligence](../ontology/glossary.md#term-cumulative-engineering-intelligence)
