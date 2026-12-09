# Document authority and observation boundaries

## AS-IS at 4db9aa6f

```mermaid
flowchart LR
  OCC["OCC · mounted client"] --> LEASE["Actor lease"]
  LEASE --> HEAD["First editable Block"]
  HEAD --> DOC["DOC · writer created during text binding"]
  STRUCT["Graph planner"] --> ANY["Any active TextState"]
  ANY --> DOC
  DOC --> DS07["DS07 · reversible stacks and gauges"]
  DOC --> DS03["DS03 · text and relationship installation"]
  DS03 --> EARLY["NP03 · Block subscribers"]
  EARLY --> STAMP["Stamp relationship revisions during graph delivery"]
  EARLY --> TRACK["Parallel text revision subscriptions"]
  TRACK --> STORE["STORE · save capture"]
```

A text listener could inspect a new edge before its revision stamp existed. The sample writer was also the route to history and file capture. Undoing the last creation removed an editor from the disposal set while replay still retained its buffer and subscriptions. [Controlled reproduction](graph.md)

## TO-BE implemented in the review candidate

```mermaid
flowchart LR
  EXT["EXT · command / navigation provider"] --> SDK["Public SDK"]
  OCC["OCC · selection, IME and geometry"] --> LEASE["Actor lease"]
  SDK --> LEASE
  STORE["STORE · binding and save pin"] --> DOC["DOC · root-owned authority"]
  LEASE --> DOC
  LEASE --> BLOCK["BLOCK · optional text port"]
  BLOCK --> DOC
  DOC --> PREP["NP01 / NP11 · prepare local content or membership images"]
  PREP --> COHERE["CC01 / CC08 · install and stamp touched records"]
  COHERE --> JOURNAL["DS07 · record entry or transfer stacks"]
  JOURNAL --> REV["DS08 / DS09 · content identity, revision, dirty"]
  REV --> PUB["NP03 · eligible Block → relationships → owner"]
  PUB --> RELEASE["Expire detail and release discarded replay claims"]
```

Headless structural edits enter the same guard as ordinary replacements. A move contributes a relationship edit, a replacement contributes a Block edit, and a split contributes both. Undo prepares an inverse of the recorded components. An unchanged simple move sends no event. An explicit same-slot assembly preserves its release/mount sequence. A manual Save takes a checkpoint of the current content identity. A later edit can advance the revision while storage writes those captured bytes. [Writer](../../chrysalis-i/core/document.ts) · [History journal](../../chrysalis-i/core/history-journal.ts)

## State topology and failure boundaries

| Owner and lifetime | Canonical, borrowed or derived state | Mutation, inspection and cost |
|---|---|---|
| DOC, from validated admission to runtime closure | Root owns the transaction port, session revision, saved token and save sequences. It borrows the journal's current token. | Acknowledgement advances the newest confirmed capture and wakes dirty subscribers only on a transition. Dirty reads compare two scalar identities. |
| DS03 TextState, from binding through terminal retirement | Buffer and Properties own installed text and indexed intervals. One state holds its last distinct content stamp. The active graph owns membership. | Installation stamps the affected state before notification. Creation alone stamps membership. Replay changes session revision and changes the content stamp only when text or Properties change. |
| NP11, for one accepted structural command | A node's ordered role lists are installed state. Its reciprocal parent membership and role incident counts support traversal and cardinality. The planner stages touched images. | Admission rejects invalid endpoint roles, roots, cycles and fixed boundaries. Rejection releases its proposed images. Replay reinstalls the original node and Ref. The runtime reserves admitted local IDs through owner lifetime, even after it releases a node’s editor and payload. See the [graph decisions](graph.md). |
| DS07, from commit to eviction, divergence or teardown | Stacks own original entries. Redo gauges measure its share of retained payload. Activation-changing entries acquire specific graph holds. | Moving an entry between stacks preserves its holds. Replacing a branch visits its structural release obligations. Unrelated text payloads require no application-level scan. Finite history uses arrays, so evicting the oldest entry can shift remaining stack slots. |
| NP03, synchronous publication | Writer exposes one target delta and lazily builds its exceptional-Property lookup. The event snapshot may be retained by a caller. | A retained event remains a value. The owner finaliser expires access to `detail` after its last ordinary subscriber, before terminal callbacks. Throwing recipients are removed, counted and isolated by Channel. |
| DS01 / OCC, per projection or mount | A Cell directory borrows an Editor. An occurrence owns selection and native layout. Each projection owns the identity of the materialised scalar objects it returns. | Temporary inactivity refuses projection reads. Reactivation restores surviving identities. Terminal release empties the projection. Provisional input and geometry updates stay outside the journal. |
| STORE / actor lease, from acquisition to release | A binding owns its storage token. A resolver owns resident state and counts leases and operation pins. Each lease borrows a restricted view. | Closing a presentation releases only its lease. A pending Save holds its own pin. Exact-byte read-back can acknowledge an interrupted response. A competing file produces a conflict. |

Admission is the last retryable refusal boundary. Accessors, provider decisions and expected revisions must be resolved before installation. Replay prepares its local buffer replacement against the current text. Installation runs internal operations synchronously. An unexpected internal failure seals that Document and retains the original cause for diagnosis. Disposal remains available and other Documents keep their own authorities. A completed commit is irrevocable when publication starts. Reentrant reads observe the coherent revision, and a reentrant mutation fails under the owner guard. Runtime teardown seals all owners before any terminal callback runs. [Failure injection and observation tests](../../chrysalis-i/test/owner-transaction.test.mjs)

## Glossary

- [State topology](../../ontology/glossary.md#term-state-topology) — Related fields, their owners and the transitions that keep them coherent.
- [Publication](../../ontology/glossary.md#term-publication) — Synchronous observation of an accepted local change.
- [Nexus](../../ontology/glossary.md#term-nexus) — An operation whose guarantees or cost affect several consumers.
