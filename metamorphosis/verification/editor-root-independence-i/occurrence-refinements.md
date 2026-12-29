# P1 and P2 · independent occurrence qualification

[Commission](stage-b-design-commission.smp) · [Algorithmica](occurrence-refinements.alg.md) · [Actual presentation](stage-a.stx) · [New Text review](http://127.0.0.1:50476/)

## Revisions and scope

| Evidence | Pin |
|---|---|
| Published start | `269a06ab1bc1378aaba2e1c25aa69bf1a26cd201` |
| Prior tested executable and matching starting tree | `187666d0ed40e4860736d56254310d5aaa22c293` · `d5409099bcae8ca82482fcccf15a12d6acbc5ebf` |
| Commission, design rule and red witnesses on unchanged product | `09f5f7c7af71d7e1731aba75c1fcc0d615649e5a` |
| [Corrected executable](occurrence-refinements/executable.txt) and tree | `08251da8bd7b59d84271b017c04fcab6df687d1f` · `b99dda71199ce9ed25efd2a6f4fafaec18c548d2` |

The earlier [101 tests and 11 browser checkpoints](construction-i.md) belong to Construction I. O and R were accepted within that scope. E/Q was a native extended fixture. No changes to O, R, Core, SDK, default vocabulary, managed storage or ordinary mounts. The only product change is [html/views.ts](https://github.com/argimenes/mutable-os/blob/08251da8bd7b59d84271b017c04fcab6df687d1f/metamorphosis/chrysalis-i/html/views.ts#L276-L353).

## P1 · who closes a static view

| Witness | Before | Corrected |
|---|---|---|
| Explicit release, read-only, peer and remount then disposal | Release counts 1,0,0,0 | 1,1,0,1. Second individual remains editable |
| Invalid destination then successful adoption | Both old views remain | Refusal retains both. Success releases each once. Receiver still reads !a |
| Source closes during presenter call | Mount returned success | Refused, late cleanup ran once |
| Provider throws or cleanup throws | Last static sibling leaked on disposal | Failed view removed, sibling still usable, eventual releases 1,1,1 |
| Three edits with twelve unrelated mounts | No manager registration | One registration, three empty deliveries, one initial presenter read. After release no further delivery |

[Baseline](occurrence-refinements/before.tap) · [Five native controls](https://github.com/argimenes/mutable-os/blob/08251da8bd7b59d84271b017c04fcab6df687d1f/metamorphosis/chrysalis-i/test/independent-occurrence.test.mjs) · [Tests 38–42](occurrence-refinements/native.tap)

The former [port](https://github.com/argimenes/mutable-os/blob/08251da8bd7b59d84271b017c04fcab6df687d1f/metamorphosis/chrysalis-i/html/views.ts#L859-L966) connected withdrawal only when a provider subscribed. The manager now registers directly on the actual editor before supplying a port. The returned removal joins the same reverse cleanup stack. [Disposal and sealing](https://github.com/argimenes/mutable-os/blob/08251da8bd7b59d84271b017c04fcab6df687d1f/metamorphosis/chrysalis-i/core/graph.ts#L284-L322) and [adoption](https://github.com/argimenes/mutable-os/blob/08251da8bd7b59d84271b017c04fcab6df687d1f/metamorphosis/chrysalis-i/core/graph.ts#L691-L767) own source retirement. [Writer termination](https://github.com/argimenes/mutable-os/blob/08251da8bd7b59d84271b017c04fcab6df687d1f/metamorphosis/chrysalis-i/core/document.ts#L1155-L1174) closes the Text state. [Channel closure](https://github.com/argimenes/mutable-os/blob/08251da8bd7b59d84271b017c04fcab6df687d1f/metamorphosis/chrysalis-i/shared/publication.ts#L65-L78) captures and clears registrations before invoking callbacks, isolating failures. Thus repeated termination is harmless even when a subscribed renderer closes too. A closing occurrence expires first, attempts all releases, removes its own host and retains both failures if presentation and unwind throw. It never disposes the author’s individual.

No independent runtime.onClose hook exists. Reusing the editor channel costs one registration and one empty call per delivered Text delta per live mount. A new terminal-only API would avoid that call but expand the contract. No second projection, selection work, traversal, snapshot or Save. The forwarding counter observes actual registrations and reads on the tested path. It does not measure heap or timing.

## P2 · actual style eligibility

The normal [root path](https://github.com/argimenes/mutable-os/blob/08251da8bd7b59d84271b017c04fcab6df687d1f/metamorphosis/chrysalis-i/html/views.ts#L840-L847) leases registered component and drawing declarations via [environment](https://github.com/argimenes/mutable-os/blob/08251da8bd7b59d84271b017c04fcab6df687d1f/metamorphosis/chrysalis-i/html/frame-coordinator.ts#L120-L136) and [native scopes](https://github.com/argimenes/mutable-os/blob/08251da8bd7b59d84271b017c04fcab6df687d1f/metamorphosis/chrysalis-i/html/presentation-styles.ts#L30-L88). An independent caller can place two roots and unrelated content in the same surface. Acquire on each removable inner host after append and before invoking its presenter. The existing environment controls installation by browser Document and versioned ID, conflicts, ordering and last-user removal. Work is one acquisition and release per registered sheet per mount, with no per-edit acquisition.

[Chrome witness](https://github.com/argimenes/mutable-os/blob/08251da8bd7b59d84271b017c04fcab6df687d1f/metamorphosis/chrysalis-i/qualification/editor-root/assets.mjs) used a registered custom property on .flow. [Before](occurrence-refinements/before-browser.log) only the owned control computed saffron. [After](occurrence-refinements/browser.log) owned, editable and read-only computed saffron. The sibling and foreign registry returned empty. One sheet survived both earlier releases. Terminal disposal removed it. Provider rejection and a conflicting second declaration unwound fully. Repeated final manual release left no installed sheet. The first draft of the refusal check incorrectly styled the scope root itself. Corrected the witness to use the same descendant as the renderer. Six jsdom CSS parser diagnostics in the native log reflect unsupported @scope syntax. Chrome supplies the computed-style evidence. No separate multi-Window visual test.

## Reproduction and play

At the corrected revision, in an isolated checkout with normal dependencies and the [two historical input files](occurrence-refinements/imports.txt) at their listed paths, run from metamorphosis/chrysalis-i in zsh.

~~~sh
npm run check
npm run build:mutable
node --experimental-transform-types --test test/{independent-occurrence,editor-root,independent-block,block-property-presentation,relative-typography,i3,satellite-a}.test.mjs
node --experimental-strip-types qualification/editor-root/occurrence.mjs
~~~

[TypeScript and build](occurrence-refinements/build.log) passed. [68 native tests](occurrence-refinements/native.tap) passed across seven files. The first run had 65 passes and three missing fixture errors. Repeated the whole set using copies of only the two prescribed Landucci imports from the canonical checkout. Build and native rerun used an archive of the pinned Chrysalis tree in `/tmp/editor-root-b-269a06ab/build` with shared dependencies and links to unchanged source and verification inputs. No prior play Cabinet was used. [Four Chrome checkpoints](occurrence-refinements/browser.log) exercised CSS, native editing, formatting, local histories, remount, read-only and disposal. Synthetic composition only. Physical IME, heap and device latency remain unqualified.

Codex reused `/Users/iianneill/Documents/GitHub/mutable-editor-root-independence-i` on review/editor-root-independence-i. The active 49990 build was left in place and all nine file checksums matched. Ports 50631, 58920, 49990 and 49991 retained. New loopback process 67174 serves a separate in-memory Text page on 50476. Type, select an emoji, Mark Bold, close and reopen, then try Undo, Read only and Dispose. Refresh discards content. Retain while needed for review. No new worktree or dependency installation.

## Targeted reconciliation

Compared the published start with the corrected executable. Accepted integration `f2700039c2488bc857170316647d97ec886b97ee` and review lineage share the [asset contract](../../semanticon/presentation/occurrences-and-projection/contract.xml#ScopedPresentationAssets). ExtensionOwnedPresentationAssets and the [singleton and adoption contract](../../semanticon/blocks/typology-and-composition/contract.xml#IndependentBlockNativeSemantics) retain their meaning. IMP-I-003 at `00624807160fd09835203b1abd1de604d7021d62` and IMP-I-027 at `6fa780cf326c8198b8b8b353987aaf7ccf9b4e7a` are adjacent identity and Document dispositions. Neither commissions a new ownership system.

P1 and P2 realise the approved withdrawal and asset duties. Empty delivery and inner scope are materialisation choices. Reviewed the three-argument mount, captured writer and host, failure boundaries, frame and lease ownership, provider caller, units and glossary. Tests and the browser harness are witnesses only. No blocking violation identified in this diff. Independent assessment remains due. No register adoption.

## Glossary

[Occurrence](../../ontology/glossary.md#term-occurrence) means one presentation. [Registration](../../ontology/glossary.md#term-registration) identifies a removable interest. [Adoption](../../ontology/glossary.md#term-block-adoption) transfers the individual.
