# Facta II · independent local retirement · 25 December 2026

[Human authority N1–N3 and R1–R2](commission.smp) supersedes the six physical holds in the [prior inventory](../pivot-ii/workspace-reclamation.md). Asked whether any in-memory edits were needed before shutdown, the Human Architect replied “No, retire all six disposable specimens”. This closes local housekeeping only. Each experiment retains its independent history. SQLite remains the sole structured datastore. [Format 5 acceptance](https://github.com/argimenes/mutable-os/blob/b7f020f77acae1a4f0fee34dd5353f973b505802/metamorphosis/verification/facta-ii-reconsideration-i/acceptance.smp) remains experimental and [DW-066](https://github.com/argimenes/mutable-os/blob/b7f020f77acae1a4f0fee34dd5353f973b505802/metamorphosis/semantica/deferred.md#dw-066-facta-ii-economic-and-coverage-review) remains open.

**Free space** on the Data volume immediately before and after removal (`df -k`) rose from 6,915,072 to 9,738,652 KiB, **6.59 → 9.29 GiB (+2.69 GiB)**. Estimated checkout allocation was 2,824,508 KiB (2.69 GiB) including generated bundles, plus 4,052 KiB in fixtures. Estimates use `du -sk` without following links. APFS sharing and concurrent writes affect observed space.

## Six completed dispositions

Astra stopped each listed idle server, removed its worktree beneath `~/Documents/GitHub/`, safely deleted only its matching local branch and removed the listed temporary fixture. All six remote branches remain at the exact verified tips. The linked returns pin the complete histories of qualification and evidence.

| ID | Removed checkout | KiB | Remote recovery branch | Exact published tip and return |
| --- | --- | ---: | --- | --- |
| F1 | `mutable-facta-ii-checkpoint-i` | 469,848 | `origin/spike/facta-ii-checkpoint-i` | [`99ac950b30eae0b324245669950f0dd8321a50f5`](https://github.com/argimenes/mutable-os/blob/99ac950b30eae0b324245669950f0dd8321a50f5/metamorphosis/verification/facta-ii-checkpoint-i/return.smp) |
| F2 | `mutable-facta-ii-economy-i` | 468,316 | `origin/spike/facta-ii-economy-i` | [`64908c564fa4bf55828315c49f6c89f20f831f90`](https://github.com/argimenes/mutable-os/blob/64908c564fa4bf55828315c49f6c89f20f831f90/metamorphosis/verification/facta-ii-economy-i/return.smp) |
| F3 | `mutable-facta-ii-economy-ii` | 473,644 | `origin/spike/facta-ii-economy-ii` | [`00892b3b5acc7a686b4040768b67377e3631400d`](https://github.com/argimenes/mutable-os/blob/00892b3b5acc7a686b4040768b67377e3631400d/metamorphosis/verification/facta-ii-economy-ii/return.smp) |
| F4 | `mutable-facta-ii-native-admission-i` | 472,124 | `origin/spike/facta-ii-native-admission-i` | [`8ab3cb361ab51d4248b55565ac625c1131d2d430`](https://github.com/argimenes/mutable-os/blob/8ab3cb361ab51d4248b55565ac625c1131d2d430/metamorphosis/verification/facta-ii-native-admission-i/return.smp) |
| F5 | `mutable-facta-ii-reconsideration-i` | 473,792 | `origin/spike/facta-ii-reconsideration-i` | [`b7f020f77acae1a4f0fee34dd5353f973b505802`](https://github.com/argimenes/mutable-os/blob/b7f020f77acae1a4f0fee34dd5353f973b505802/metamorphosis/verification/facta-ii-reconsideration-i/return.smp) |
| F6 | `mutable-facta-ii-sexpression-graph` | 466,784 | `origin/spike/facta-ii-sexpression-graph` | [`801795979af1ab6076f57a4608ce218ed3b5b385`](https://github.com/argimenes/mutable-os/blob/801795979af1ab6076f57a4608ce218ed3b5b385/metamorphosis/verification/facta-ii/return.smp) |

| ID | PID / port | Removed fixture | KiB | Tested and evidence pins in return order |
| --- | --- | --- | ---: | --- |
| F1 | 3409 / 55699 | `/tmp/facta-ii-checkpoint-i-authorial-TzYFCy` | 812 | `373d7a3a369ae0ee39b412e36c11d9d569b51434` · `9a64a5373671c257a52bb7c962834ebc91b99a78` · `82ec13618ac5fb200a95291fb5b4401028ec89d0` |
| F2 | 97862 / 62259 | `/tmp/facta-ii-economy-i-authorial-A0WdGY` | 804 | `5bae66a1b5d972bf3b411d911083d6bdd561ac30` · `bb1b590919fbe9c9c6220573d6aaf75e24948762` · `3028748e4c622e0dc31af9e867b66598cbac5135` · `f6a554eb73124645770bd4b6e1073939b31665d5` |
| F3 | 14076 / 59915 | `/tmp/facta-ii-economy-ii-authorial-TmrHWD` | 736 | `2cb9b4854937b4c857a743bdf5d141d71e090047` · `6f8fc29dc51cdae1c1fe4c5dd4b6be517c980a7d` · `b9592b1661b8c8dba92cba3cce0fc964b60e4566` |
| F4 | 8259 / 59204 | `/tmp/facta-ii-native-admission-i-authorial-z4EDny` | 812 | `5b2d64c5da7421647f45193b6213bf50ba2451ea` · `f2e489f5460174f417b6244dcbcb1b4b3b9bc1d5` · `4047c71f7e009ec7729194ba136a25227c7a0a01` |
| F5 | 21580 / 60753 | `/tmp/facta-ii-reconsideration-i-authorial-Ja4KS5` | 544 | `684094e2797ff16863c450077b5a758712b4002e` · `a5a543a5736c448fdd1ee289f3d3d6db1cd63ef9` · `152ec5bbc6635913e92f406887b3ef61fc1e41f5` · `a670e74f6c916a8f039e0fcc4024d31fe28c263b` |
| F6 | 94817 / 57384 | `/tmp/facta-ii-authorial-SXRcYx` | 344 | `ea3d3e0109aa1f4354aa54a1be9c5b060c26c1b7` · `59595e60ba8514f74d6eed58fa1ac3a137c13931` · `1427efa4a0de41d11dce78148e2252ac3cbc9e53` |

Each branch matched the commission, actual upstream and remote. No open review, dependent local branch, extra local commit, operation, lock, pending changes, unique build or benchmark output was found. Git warned correctly that each tip was merged to its upstream only. Normal `git worktree remove` and `git branch -d` succeeded without override. No integration, rebase, remote deletion or tag change.

Only the generated `dist/facta-ii/browser.js` under Chrysalis (488 KiB per checkout, identical bytes), links to the retained `speedy-ts-reactive` dependency installations and Finder metadata in F2 and F6 were ignored. No donor or unique artifact was removed. The prior server records matched process, owning directory, command, exact disposable database, loopback port and absence of connected clients or matching Chrome tabs. The seeded databases held 21 records each at revision zero with only SQLite sidecars. F6 had reopened the same fixture. The checks included the post-shutdown state. No retained Facta exceptions, rebuild or product run.

The [standing rule](../../../AGENTS.md#historical-milestones-and-branch-economy) leaves all other holds intact, including active Pivot II play. The documentary successor to `e53e0e45ea521f3e98a5beb2c61411af1884915b` changes only this packet and AGENTS.md.

## Glossary

A [Cabinet](../../ontology/glossary.md#concept-cabinet) here is an isolated generated specimen. An upstream is the tracked remote branch Git checks for safe deletion. KiB and GiB are binary units.
