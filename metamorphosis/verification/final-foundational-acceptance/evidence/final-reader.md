# Independent check of the committed candidate

On 9 December 2026 I extracted the trial package from Git commit `c64c472f60e104fa613360e9fe9a8880f328c4b5` using `git archive`. I ran the following commands inside that copy with Node 22.12.0 and the locally installed dependencies.

| Command | Observed result |
|---|---|
| `npm run check` | Exit 0. The strict TypeScript project includes the application implementation and its NodeNext SDK consumer fixture. |
| `npm test` | Exit 0. All 125 tests passed, with zero failures, cancellations, skips or todos. |

I traced `captureInvocation().invoke` through command admission and the lease grant. Capturing the invocation supplies a platform signal that follows both the occurrence and any supplied preparation. After the host grants authority, the lease checks that it is still live. The catalogue then reads the captured lifetime, owner version and registered command identity before dispatch. A legacy caller-supplied check retains its documented pre-grant timing. The reentrant-grant regression passed for lease release, command withdrawal and a separate peer edit. The captured command made no change on refusal. In the peer-edit case the peer’s single revision and text change survived. The sibling regression passed for interaction cancellation, preparation cancellation and a still-live invocation. [Admission](../../../chrysalis-i/application/commands.mts) · [Lease](../../../chrysalis-i/application/lease.mts) · [Tests](../../../chrysalis-i/test/i4.test.mjs)

I also followed the settings-only SDK callback to detached-node admission. The graph clones and freezes settings, checks the reserved text key on text-bearing Blocks, and requires a literal true when a validator is supplied. The provider regression passed for refusal, creation, editing to empty, Undo, Redo, manual save and cold reconstruction. Its call counter verified the editing sequence performed no provider validation. [Provider SDK](../../../chrysalis-i/sdk/registration.ts) · [Graph](../../../chrysalis-i/core/graph.ts) · [Tests](../../../chrysalis-i/test/i2.test.mjs)

Independent reader disposition: the committed source and the exercised guarantees agree. The earlier independent browser and retention results identify their own tested source. [Earlier independent run](../evidence-review.md)

## Glossary

- [Revision](../../../ontology/glossary.md#term-revision) — Count of accepted changes by the Document owner, including replay.
- [Qualification](../../../ontology/glossary.md#term-qualification) — Evidence from checks against a specified candidate.
