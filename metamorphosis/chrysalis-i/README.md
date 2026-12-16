# Chrysalis I

[Chrysalis representation-flow map](../atlas/representation-flow/README.md) traces these source families from caller and authority to the representation each operation delivers. It includes accepted-source links, alternate entry points and the scoped work evidence.

**Current milestone · Human Legibility and Design Assurance.** The trial increments below are available for inspection. Feature work is frozen until independent review and explicit human acceptance of the design assurance milestone. [Report and verification](../verification/design-assurance/report.md)

**I4 · Input Modalities and Command Infrastructure.** Open **Interaction Laboratory** for nested List authoring, slash commands, the Context Menu and the source-bound semantic tool. [Launch, contracts and qualification](I4.md)

**I3 · Block Capabilities and Topology.** Launch the existing desktop and choose **Block Topology Laboratory** to evaluate nested composition, scoped navigation and reversible moves. [Laboratory and review guide](I3.md)

**I2 · Usable Application and Persistence.** Start the offline Workspace, open two Windows on a Document, save and restart. [Launch instructions, acceptance journey and source guide](I2.md)

## I1 trial

**Working trial for source review.** Open the editor, select “marginal note”, replace it with “Z” and press Undo. Red follows the replacement. Blue stays with its surviving text. The two ranges are Document records and the native highlighted runs are their presentation. The opening fixture creates both ranges through ordinary undoable SDK commands. Reload starts a fresh in-memory session. [Open the trial in Atlas](html/i1.html) · [Source audit and results](REVIEW.md)

**I1-D is ready for independent review.** Read the revised public Delta contract, five mutation walkthroughs, targeted results and reproduction commands. [I1-D delivery](DELTA-AND-ANCHORAGE.md)

**I1-C foundation.** The trial now uses bounded text chunks and optional Cell pages. Try typing in the SolidJS host, close the editor, append punctuation, and reopen it. [Open the SolidJS host in Atlas](html/i1-solid.html) · [Consolidation report, measurements and reproduction commands](CONSOLIDATION.md)

## Run

Use Node 22.12 or later and the repository and Atlas dependencies. From the repository root on a fresh checkout, run the first two commands once. The trial has no separate runtime dependencies.

```sh
npm ci
npm --prefix atlas-viewer ci
cd metamorphosis/chrysalis-i
npm start
```

Open [the local trial editor](http://127.0.0.1:4317/prototypes/i1.html). The existing Atlas launcher also builds this entry. The trial is enabled by default. Append `?i1=0` to open the page with construction disabled.

| Command from this directory | Result |
|---|---|
| `npm run build` | Build the Atlas and the trial browser bundle. |
| `npm run check` | Strict TypeScript check. |
| `npm test` | Node tests of transactions, relationship and range oracles, locality, renderer independence and package boundaries. |
| `npm run test:browser` | Build, launch a private local server and installed Google Chrome, exercise input, compare two views and print browser measurements. |
| `npm run bench` | Run the Node benchmark with explicit GC and print the full fixture series as JSON. |

## Use the same engine headlessly

From this package, Node's TypeScript stripping flag runs the same modules that the browser build bundles. An extension can register its own compatible Block or annotation type through the same registry used below.

```ts
import { createRegistry, createRuntime } from '@metamorphosis/chrysalis-i1';
import { installFoundation, trialGraph, refs, types } from '@metamorphosis/chrysalis-i1/foundation';

const registry = createRegistry();
installFoundation(registry);
const trial = createRuntime(registry, trialGraph('abcde'));
const text = trial.editor(refs.text);
text.dispatch({ kind: 'annotate', start: 1, end: 3, type: types.red }, text.revision);
text.dispatch({ kind: 'replace', start: 1, end: 3, text: 'Z' }, text.revision);
text.read();  // aZde
text.marks(); // Red retains its identity at [1, 2)
trial.dispose();
```

The source audit follows that replace from the public command to the sole writer and the mounted subscriber. It also records which behaviours remain assigned to later increments. [Review guide](REVIEW.md)

## Foundation consolidation review

Root-owned Document history, reversible graph membership, actor-scoped editor ports and synchronous publication have an integrated qualification package. Start with the owner diagram to trace an ordinary or mixed edit. Use the SDK guide to choose the right extension contract. [Consolidation report](../verification/foundational-design-consolidation/report.md) · [SDK guide](SDK-GUIDE.md)

## Glossary

- [Command](../ontology/glossary.md#term-command) — A request to perform an operation.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Filesystem directory](../ontology/glossary.md#term-folder) — A folder containing named filesystem entries.
- [Qualification](../ontology/glossary.md#term-qualification) — Checks and evidence used to judge whether the stated requirements were met.
- [Correctness oracle](../ontology/glossary.md#term-oracle) — An independent way to compute an expected result, such as applying scalar edits to a plain array.
- [Position / Range](../ontology/glossary.md#concept-position) — A boundary or extent whose unit, origin and endpoint rules must be specified.
