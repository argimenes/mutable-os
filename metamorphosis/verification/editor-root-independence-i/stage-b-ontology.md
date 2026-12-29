# B0 · what an independent composition is

> [Original design at submission](https://github.com/argimenes/mutable-os/blob/f0adb0e69684a6a5b1852bdf18c2768800b474f2/metamorphosis/verification/editor-root-independence-i/stage-b-ontology.md). The proposals below predate [D1–D5 approval](stage-b-approval.md) and [B construction](stage-b-construction-i.md).

**Approved meaning.** A native composition is constituted by its admitted Blocks and relationships. Independence here means the author can compose and edit under a live authority without a DocumentBlock or managed resource. It promises neither persistence nor permission to ignore a peer. [Five Whats](README.md#five-whats) · [Domain foundations](../../ontology/domain-foundations.md) · [Evidence matrix](stage-b-contracts.md)

| What it is | What it does | What determines it | What it depends on | What it excludes |
|---|---|---|---|---|
| Independent composition | Gives native constituents a coherent authoring boundary | Admitted root, members and relationships | Registry, valid participation, actual authority | File requirement, pseudo Document |
| Constituent Block | Carries typed content and properties | Individual in its real graph | Admission, required peers | DOM identity or array position |
| Composition root K | Starts this owned component | Admitted root condition | Actual graph and lawful roles | Implied owner GUID or absolute focus |
| Editor root | Starts one presentation | Chosen eligible Block | Provider and live context | Rerooting the graph or changing history |
| Owned membership | Places a child in a parent role | Directed compatible ends and sibling order | Single parent and acyclic ancestry | Arbitrary reference reachability |
| Document participation | Places an eligible member in a Document | Actual governing container and declared role | Resident admission | Mere visibility in a Document UI |
| Effect authority | Determines whether an operation may install | Issuer, actor, targets and action | Live scope, current revision and permissions | Authority by ID or presentation |
| Native writer | Admits, installs and publishes one coherent effect | Actual authoring jurisdiction | Current records and valid candidate | Inferred Document from class name |
| History | Replays admitted changes across constituents | Writer’s ordered reversible effects | Retained identities, data and inverses | Per-view stacks, audit log |
| Occurrence | Projects a selected root and eligible descendants | One mounted lifetime | Providers, frame, borrowed capabilities | Implicit Open or authored ownership |
| Binding | Associates content with a source or managed resource | Explicit relationship or managed route | Relevant source or storage law | Coincident wording or shared local ID |
| Independent participant | Exists in a valid independent graph | Actual jurisdiction, parent if a child | Applicable internal and inherent peer obligations | Automatic resident membership |
| Resident participant | Belongs to a containing Document | Exact admitted Document relationships | Corresponding owner and membership law | Waiver by calling it a draft |
| Assembly | Describes a proposed compound edit | Receiving context and staged changes | Writer proof, install and inverse | Ongoing graph authority or Editor |

## Discriminator

~~~algorithmica
K.content = [A, B, N]       N.content = [C]
composition(K) = {K,A,B,N,C} with four owned placements
present(N) -> N and C, still subject to K's authority and actual peers
present(C) -> C, its parent still N
select a range in C -> local scalar extent, no change of membership
capture(C) -> separately decide permitted inventory and crossing dependencies
close presentation -> preserve composition
remove C -> changes composition and history if lawfully admitted
~~~

The current [Document](../../ontology/glossary.md#concept-document) has a constituting DocumentBlock even in memory. A singleton has a writer yet supplies no native child staging. A mounted Gloss can be rooted below its actual Document. Together these distinguish source lifetime, semantic membership, presentation and effect jurisdiction. A two-field form can mimic appearance and Undo in each field while failing every cross-child replay. A temporary Document can pass cross-child replay while imposing a foreign root and Document operations. Both fail the approved test.

## Glossary

[Block](../../ontology/glossary.md#concept-block) identifies an individual. [Role](../../ontology/glossary.md#term-role) constrains relationship ends. [Assembly](../../ontology/glossary.md#term-assembly) is one reversible native structural proposal.
