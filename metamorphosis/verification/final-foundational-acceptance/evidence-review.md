# Independent candidate and evidence check

## Historical manifest

I compared every entry of `sourcesAndDrivers` in the archived manifest with `git ls-tree -r` on each of two revisions. All 164 paths match the manifest’s declared `reviewedTree`, `17eacfa4ac95ee6b91abd7d81972fc59c464e37e`. At the packaged revision `1a4752b666029bdc3db980f44159d23cf961153f`, 163 paths match. The sole difference is the consolidation’s `regression.md`, recorded as blob `bbafd9445778e498eec26ce5e1c0e3a11f5b0751` and packaged as `18fa3e8d3a1867760da6ef6c0a393a97ed4449f3`. [Historical manifest](../foundational-design-consolidation/evidence/release-manifest.json)

The Git diff from the reviewed tree to the packaged revision contains two paths. The packaging commit added the manifest, then delivered a regression report with a link to that manifest and the measured dispatch times. This accounts for the mismatch against the distributed archive. The historical files preserve both versions through Git. A later packaging commit can refer back to an immutable candidate tree and enumerate its blobs without placing its own manifest among its inputs.

## Independent execution

On 9 December 2026 I ran the following checks against the revised trial in the shared checkout. The comparison base was `1a4752b6`. The eight changed implementation, SDK and test files at this reading had Git diff blob `78cece06b715371f59d069e78227bdda3b582c82`, produced by piping `git diff 1a4752b6 -- metamorphosis/chrysalis-i` to `git hash-object --stdin` before subsequent documentation edits. The package and root dependencies were installed locally.

| Working directory | Command | Observed result |
|---|---|---|
| Trial package | `npm run check` | Strict TypeScript compilation passed, including the application implementation and the NodeNext consumer fixture. |
| Trial package | `npm test` | 124 passed, zero failed, skipped or cancelled. |
| Repository root | `node --experimental-strip-types metamorphosis/verification/foundational-design-consolidation/check-graph-retention.mjs` | 360 transitions with a five-entry history. The oracle counted 131 creations, 78 retirements, 56 moves, 77 undos, 18 redos and 131 editors closed exactly once. |
| Trial package | `npm run test:i2:browser` | The built desktop passed the installed Chrome journey and real-folder cold restart, including peer Undo, the Save race and moved-file repair. |

The first package-shell attempt selected Node 16.14.0. It could not start the test runner or Playwright. I repeated all three npm commands with Node 22.12.0 first on PATH and checked their exit status. The package’s other browser routes and historical workloads are reported in the implementer’s qualification record.

## Glossary

- [Correctness oracle](../../ontology/glossary.md#term-oracle) — A separately computed model that predicts graph state and retained editor lifetimes for comparison with the runtime.
- [Qualification](../../ontology/glossary.md#term-qualification) — Execution and evidence used to judge a stated guarantee.
