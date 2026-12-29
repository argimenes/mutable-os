# Editor Root Independence · Stage B Construction I

[Play the neutral composition](http://127.0.0.1:53605/) · [Approval and scope](stage-b-approval.md) · [Admission](stage-b-admission.alg.md) · [Timeline](stage-b-composition.alg.md) · [Semantex](stage-b-presentation.stx)

**For independent review and human play.** At revision 8 the author presses Undo in the newly opened A editor. B moves back after A. The emoji and its Bold range in A remain intact. The observer sees the same order. A separate graph can contain another A and keeps its own history.

## Try it

1. Open **Text A** with **Open child view**. Type `a🙂` in that view and `two` in B. Select just 🙂 in the child and choose **Mark Bold**.
2. Choose B in **Block**, **Insert Text**, then choose B again and **Move earlier**. Select A and confirm **Remove**. The A view closes.
3. Use the main **Undo**, reopen A and use its own **Undo**. Check both K and the observer. Another four undos reach the original image. Six redos restore the final image.
4. Select C, set **Destination** to K and **Move to Container**. Undo puts C back in N. Open N and **Close view** on K. Type in C, then **Reopen** K.
5. **Insert Text** in the separate empty graph. **Dispose composition** requires confirmation and leaves this other graph running. Reload discards both graphs. There is no Save. Nonempty Containers must be emptied before removal.

The live loopback server was launched as PID 71089 with `node --experimental-strip-types qualification/neutral/review.mjs --play`. One new page creates two in-memory lifetimes. The server holds the bundled page, never the authored contents. This review route leaves Flint, its Gloss modal and Folio unchanged.

## Provenance

| Boundary | Revision |
|---|---|
| Design and published starting return | `f0adb0e69684a6a5b1852bdf18c2768800b474f2` · `ea9c58243f4b36acf5a1b7a416e6d00140d2fe98` |
| Starting Chrysalis tree, also at corrected A executable `08251da8bd7b59d84271b017c04fcab6df687d1f` | `b99dda71199ce9ed25efd2a6f4fafaec18c548d2` |
| [Received authority](stage-b-construction.smp) and approval record | `e9a515a7a3b0b4ea1c705ce50057c732f10785d5` |
| [Red discriminators](stage-b-construction-i/before.tap) before product changes | `03c012a2ee5236f112a37e188d39727c0b6ab743` |
| Tested executable and Chrysalis tree | `b52991359d0a2384638551818082d178e25c0737` · `d305031354a61dc08630a6d64276276b3e86f416` |

One baseline control passed. The singleton had no role reader, owned admission refused a null owner and string ownership still required an ownership root. Four failures identified absent admission, history, isolation and mount paths. They do not establish corruption in an earlier live graph. A first intermediate graph run still lacked the composition mount. The earlier 101 native and 11 mounted results and corrected 68 and four remain historical at their own pins, including [A correction evidence](occurrence-refinements.md) at `608e9fee4b011c008fcfa78e3c66bb617acabb3d`.

## Algorithmica Balance and semantic reconciliation

The comparison is the starting return through the tested executable on `review/editor-root-independence-i`, 24 changed files under Chrysalis including tests and review hosting. Accepted integration `f2700039c2488bc857170316647d97ec886b97ee` supplies the surrounding law. The [Implementation Register](../../semantica/implementation-register.xml) records adjacent native identity IMP-I-003 at `00624807160fd09835203b1abd1de604d7021d62` and instantiation IMP-I-027 at `6fa780cf326c8198b8b8b353987aaf7ccf9b4e7a`. Neither commissions B. The [exact authority](stage-b-construction.smp) supplies this bounded addition.

- **D1 realise qualification**
  - [entry](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/index.ts) + [public exports](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/sdk.ts) -> [seed, command and borrow](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/sdk/independent-graph.ts)
  - [issuer](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/independent-graph.ts#L41-L140) -> [shared node](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/graph-node.ts) + [cold proof](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/graph.ts#L105-L235)
  - reject resident membership via [existing declaration](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/local-references.ts)
  - counterexample -> identical local ID in another issuer cannot be used here
- **D2 realise shared author authority**
  - [borrow and closure](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/independent-graph.ts#L209-L343) -> [expiring port](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/shared/borrowed-editor.ts)
  - [editor contract](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/sdk/editing.ts#L218-L238) -> [guard](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/document.ts#L641-L657) -> [final admission](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/document.ts#L810-L897)
  - read-only and signal withdrawal refuse replay, eligible child reverses sibling effect
- **D3 realise native structure and Block marks**
  - [staging adapter](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/independent-graph.ts#L142-L207) -> [root and cardinality](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/structure.ts#L131-L232)
  - install retained node -> [fresh Text target](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/document.ts#L562-L584) -> [withdraw then reconcile](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/structure.ts#L274-L316)
  - counterexample -> restored ID does not revive the detached input callback
- **D4 realise native occurrence**
  - [actual topology](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/sdk/runtime.ts) + [address-preserving policy](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/sdk/registration.ts#L38-L83) + [ordered descent](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/extensions/topology.ts)
  - -> [solver](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/navigation.ts#L38-L201) -> [mounted navigation](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/html/navigation.ts)
  - -> [one role reconciler](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/html/views.ts#L121-L184) + [mount and registration](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/html/views.ts#L314-L444)
  - -> [Container](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/extensions/container-html.ts) + [existing Text](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/extensions/foundation-html.ts#L99-L110) + [property inheritance](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/html/block-presentation.ts)
  - counterexample -> static empty observer has no Text subscription and still closes
- **B4 witness**
  - [native](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/test/independent-graph.test.mjs) + [Chrome](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/qualification/neutral/browser.mjs) -> [actual host](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/qualification/neutral/page.mjs)
  - [neutral page](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/qualification/neutral/review.mjs) -> [shared in-memory server](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/qualification/editor-root/review.mjs)
- **D5 approved principle only -> leave all mandatory resident endpoints binding**

**Preserved meaning.** Existing owned root proof, actual Document Opens, manual Save, independent singleton transfer, registered style leases and role-derived order still apply. A graph child cannot enter the singleton adoption table. Reordering input Blocks leaves ABN intact. Swapping the first two edges gives BAN. Text itself can be the designated root. An empty K and a gated domain stop without a caret. The non-Text focus probe resolves its registered target without creating Text.

**Realised obligation and implementation choices.** The additive graph entry uses creation seeds with ordered ownership edges, settings and admitted entity descriptors. No initial restored marks, wire ranks, clocks, relationship payloads or external dependencies. Bold is authored after admission. No arbitrary graph import. A private active map and weak issuer set distinguish identically spelled targets. A fresh activation object preserves the native ID on restoration. A conservative reservation set retains each admitted ID until disposal, even after an abandoned branch releases its buffer. This prevents aliasing at the cost of one retained key per distinct admitted ID. No parallel graph image is retained.

**Authority and failure.** A graph author can edit and replay the whole graph. A read-only borrow has no replay, mutation or capability upgrade. A signal can revoke a borrow. Native staging remains inside the writer guard. A command or origin getter that revokes access cannot install the effect. An installation fault retains the writer’s failure boundary. A throwing observer is isolated after installation. A failed provider releases the partial occurrence. Closing K leaves the graph live. Removal releases just the affected activation. Disposal seals all borrows before callbacks and refuses guarded reentry. The SDK navigation policy now preserves the supplied address type. Installed policies type-check. Third-party policies explicitly narrowed to string owners would need review before using this route.

**Presentation.** Registered Container receives only available services. The Text presenter runs through the existing native editor, input and projection. Each mounted tree has an independent navigation scope, cleanup and registered assets. No observer move button, dummy Document command target, new grant store or second renderer. Child selection never changes permissions. The review picker stores live handles and Container positions, refreshes on structural delivery and consults only the selected role and cached destination choices on selection. Small hosts mount the presented subtree in full.

**Held proposals.** No blocking contradiction found in this scoped review. Keep [DW-079](../../semantica/deferred.md#dw-079-native-draft-admission) open and DW-078 unchanged. The smallest next decision after B review is a separate cold, hot and receiving proof for declared contextual membership of the same Gloss typology. Selecting a resident Gloss never waives its Document edge. Hold C inventory and faithful reproduction including opaque values, reference translation, receiving first use, recoverable refusal and uncertain-outcome handling. A live presentation, independent Open, adoption, bound transclusion, immediate duplicate or detach and a future clipboard snapshot have distinct authority and lifetime. The opaque-field concern remains a resolver risk without observed ordinary Flint copy loss. No new clipboard, capture, Gloss, multipart mark ownership or persistence path.

## Qualification at the tested revision

| Evidence | Observed |
|---|---|
| [Build](stage-b-construction-i/build.log) | Node 22.12.0, macOS arm64. TypeScript and Mutable build both exited 0. |
| [Native TAP](stage-b-construction-i/native.tap) | 99 passed, 0 skipped or failed, including 10 independent graph controls. |
| [Neutral Chrome](stage-b-construction-i/browser.log) | 5 checkpoints in Chrome 159.0.8154.113. Initial native focus, observer, nested and empty graphs, exact history, reparent, arrow entry, disposal. |
| [Occurrence Chrome](stage-b-construction-i/occurrence.log) | 4 checkpoints including scoped computed CSS and synthetic composition. |
| [Preservation Chrome](stage-b-construction-i/preservation.log) | 11 checkpoints including singleton, manual Save exclusion, native Gloss, plain copy, detach, replay and reload. Some singleton paths overlap the occurrence run. |

Run from `metamorphosis/chrysalis-i` in zsh. The build and last command ran inside a fresh archive of the tested Chrysalis subtree with existing dependency, source and verification paths linked. The ordinary checkout’s running build was left intact. All nine original asset checksums matched afterwards. Native fixtures use small in-memory graphs, separate memory storage Opens, JSDOM and the existing temporary test stores. Chrome uses a new page and the preservation run creates a fresh temporary Cabinet. No replacement fixtures, existing Cabinet writes or missing inputs in this selection.

~~~sh
npm run check
npm run build:mutable
node --experimental-transform-types --test test/{independent-graph,independent-occurrence,editor-root,independent-block,block-property-presentation,i3,satellite-a,semantic-realignment-completion,application-authority,flint-navigation-work,standoff-coverage,document-graph}.test.mjs
node --experimental-strip-types qualification/neutral/browser.mjs
node --experimental-strip-types qualification/editor-root/occurrence.mjs
node --experimental-strip-types qualification/satellite-a/browser.mjs --editor-root
~~~

The first Chrome rehearsal assumed End put the caret after “Nested text” on macOS. It inserted “!Nested text”. The fixture now explicitly collapses the selection to the last DOM gap before typing and before the cross-Block ArrowRight. Native input remained unchanged. Synthetic composition is separate from physical IME. No heap, real-device latency, arbitrary typology, complete transfer or Stage C qualification.

## Evidence of work and identity

~~~algorithmica
cold graph K A B N C -> 5 nodes, 4 edges, 3 native Text editors, 1 writer, 1 journal
empty control K2 -> 1 node, 0 edges, 0 editors, 1 separate writer and journal
  add observer and A view -> 0 additional writers, checkpoints exposed or file bindings
  review host installs Text and Container only as Block types
revision 0 ABN, N owns C
1 A = "a🙂" -> 2 B = "two" -> 3 A Bold Property 1 Segment 1 [1,2)
4 ABXN -> 5 BAXN -> 6 BXN
7 BAXN exact A restored -> 8 ABXN from A -> 9 ABN
10 Bold removed -> 11 B empty -> 12 A empty
13..18 replay same six images -> BXN, 18 observer publications overall
19 move C to K -> BXNC, 20 inverse -> BXN and N owns C at slot 0
~~~

Native TAP records the seven complete images compared through Undo and Redo, including C’s surrounding whitespace. Chrome used C “Nested text” and a reversed DOM selection at UTF-16 gaps 3 and 1 in A. It checked the primary and observer orders against native reads. Native controls separately compare both Document Opens, saved bytes, same-ID singletons, stale ports, forged addresses, withdrawal, cold and hot minima and maxima, nonempty removal and branch invalidation. The Save coverage probe reports current → partial with zero rows → current with the exact recovered mark.

| Measured for one Ω insertion with one Text listener | 2 unrelated siblings | 32 unrelated siblings |
|---|---:|---:|
| Block reads through the graph port | 3 | 3 |
| Whole Text reads, mark inventories, segment visits, changed segments | 0 each | 0 each |
| Transactions and Text deliveries | 1 each | 1 each |
| Structural deliveries and listener failures | 0 each | 0 each |

Counts of nodes and writers above follow construction and the fixture. Work counters are measured deltas excluding setup, verification snapshots and DOM. Cold proof visits supplied nodes and edges. Structural staging copies touched sequences and checks affected ancestors. Review picker refresh can walk the small graph more than once after reparenting. Ordinary input uses the local buffer, affected marks and subscribed occurrences. No graph enumeration, serialisation, index, Cabinet, transport, Audit or persistent write is scheduled by typing. These are scoped observations and code inspection, without timing guarantees.

**Legibility check.** Follow the issuing lifetime, active interval, membership store, publication phases, Text target and occurrence cleanup at the linked definitions and callers. Slot zero is the first position after detachment. The editor uses Unicode scalar gaps. Chrome selection uses UTF-16. The existing broad structural commit signature remains shared, with the graph supplying its preparation and final authority check. The small review host owns only presentation choices and lifetime handles. No acceptance or consolidation is recorded.

## Glossary

[Block](../../ontology/glossary.md#concept-block) is a native individual. [Occurrence](../../ontology/glossary.md#term-occurrence) is a mounted presentation. [Placement](../../ontology/glossary.md#term-placement) specifies a position in an ordered role. [Text gap](../../ontology/glossary.md#term-text-gap) counts preceding scalars. [Standoff](../../ontology/glossary.md#term-standoff) attaches marks separately from text. [Publication](../../ontology/glossary.md#term-publication) delivers an installed effect.
