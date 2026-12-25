# Workspace Reclamation I · 25 December 2026

[Pivot II acceptance](acceptance.md) and the [standing rule](../../../AGENTS.md#historical-milestones-and-branch-economy) were published together at `2282ba116e69f84fe83a291a5f3d52fb0daadd4c` on `semantica-chrysalis`, tagged `pivot-ii-four-perspectives`. [N1–N4 and R1–R3](approval-iii-and-workspace-reclamation-i.smp) govern this laptop return.

## Space and outcome

On the Data volume, `df -k` reported 2,181,908 KiB free at inventory, 2,181,312 immediately before removal and 6,923,728 immediately afterwards. **2.08 → 6.60 GiB free, up 4.52 GiB** during removal. The ten checkout estimates totalled 4,691,800 KiB (4.47 GiB) using `du -sk` without dereferencing links. APFS allocation, snapshots and concurrent writes can change the observed difference. Capacity still read 97% used.

Git registrations fell from 28 to 18. All ten ordinary worktree removals and nine safe local branch deletions succeeded. One checkout was detached. Twelve idle servers stopped, including two static previews. No forced removals, remote deletions, history rewrites or product runs. All 25 published heads were checked again, with only the accepted integration advanced since inventory.

## Retired agent checkouts

Paths are relative to `~/Documents/GitHub/`. Each named branch remains on `origin` at the exact tip shown. All ten tips also belong to the published integration history above, including the detached revision. The last column identifies the acceptance record under `metamorphosis/verification/`.

| Removed path | MiB | Remote recovery branch | Exact tip | Acceptance |
| --- | ---: | --- | --- | --- |
| `mutable-pivot-articulation-i` | 460.3 | `review/pivot-articulation-i` | `f14db354188a97ef32187b58d3b90ff91a45ea08` | [pivot-i](../pivot-i/acceptance.md) |
| `mutable-pivot-i` | 459.6 | `review/pivot-i` | `ab73bce530578f503fe1d386fe33299d08aa844a` | [pivot-i](../pivot-i/acceptance.md) |
| `mutable-elw-refinement-a-qualified` | 447.8 | `semantica-chrysalis (detached)` | `b1349e6f7f7e54e254acbd8632e3c0cd5e00d581` | [elw-refinement-a-integration-i](../elw-refinement-a-integration-i/acceptance.md) |
| `mutable-semantic-invalidation-i` | 457.5 | `review/semantic-invalidation-i` | `126c97f4cf0a260839d801c6f33814f7c7753f45` | [semantic-invalidation-i](../semantic-invalidation-i/acceptance.md) |
| `mutable-scry-phase-iv` | 459.1 | `review/scry-phase-iv-reviewed-mentions` | `7dd5b67d14f2f83b7f58505f17d1734fde3999ba` | [scry-phase-iv-reviewed-mentions](../scry-phase-iv-reviewed-mentions/acceptance.md) |
| `mutable-annotation-dial-i-consolidation` | 466.4 | `review/elw-refinement-b` | `35c963bf67accc17f9d241da9db6b392fdf69c0a` | [elw-refinement-b](../elw-refinement-b/acceptance.md) |
| `mutable-cardex-library-card-nexus` | 458.6 | `review/cardex-library-card-nexus` | `e9d08378dd179f31d607216e0a8ea6a9e1132caa` | [cardex-mature-recovery-i](../cardex-mature-recovery-i/consolidation.smp) |
| `mutable-elw-cabinet-search-fix` | 458.6 | `fix/elw-cabinet-search` | `ae8e5c94e4b752ecf5df1bfe7a976a74a68c03af` | [elw-cabinet-search-fix](../elw-cabinet-search-fix/acceptance.md) |
| `mutable-iel-i-integration-baseline` | 458.2 | `review/cardex-mature-recovery-i-requirements` | `d4634c11374ede8db813d4e4c6365179952e8e0f` | [cardex-mature-recovery-i](../cardex-mature-recovery-i/consolidation.smp) |
| `mutable-inline-entity-linking-i-design` | 455.6 | `review/inline-entity-linking-i-requirements` | `18dbc010ea567250b1e179eee4eb54f846121974` | [semantic-invalidation-i](../semantic-invalidation-i/acceptance.md) |

The CARDex pair also share acceptance commit `e9d08378dd179f31d607216e0a8ea6a9e1132caa`. The checks covered local and remote tips, published ancestry, qualification history, upstream dependencies, open reviews, operations, locks, worktree configuration, staged and unstaged changes, untracked and ignored content, dependency links and process ownership. Scry's worktree configuration only disabled sparse options. Disposed ignored material comprised generated distributions, two Finder metadata files and links to the retained canonical dependency installations. No physical dependency donor was removed.

## Superseded servers and fixtures

For each server, the process, project path, listener and absence of clients were checked before termination. The Pivot I static response also matched its tracked HTML byte for byte. Local ports identify former listeners only. Paths in this table are under `$TMPDIR/`. All figures are pre-removal KiB. Reconsider retained fixtures only after the owner resolves the later writes. No inspection of real Cabinet contents was needed.

| Checkout | PID / port | Temporary path | KiB | Disposition |
| --- | --- | --- | ---: | --- |
| mutable-pivot-articulation-i | 37183 / 60306 | `pivot-i-FA63hu` | 1368 | Removed unchanged generated fixture |
| mutable-pivot-i | 35084 / 52949 | `pivot-i-OeXRcs` | 1308 | Removed unchanged generated fixture |
| mutable-accepted-integration | 32443 / 64428 | `—` | — | Stopped static illustration |
| mutable-semantic-invalidation-i | 64726 / 65431 | `inline-entity-authorial-WmZ41h` | 872 | Removed unchanged generated fixture |
| mutable-scry-phase-iv | 31223 / 64154 | `scry-reviewed-QIXgdT` | 1156 | Retained after scope and SQLite sidecar writes |
| mutable-scry-phase-iv | 27899 / 55135 | `—` | — | Stopped static illustration |
| mutable-annotation-dial-i-consolidation | 53085 / 61031 | `cabinet-linked-authorial-jV4WSC` | 1244 | Retained after audit and SQLite activity |
| mutable-cardex-library-card-nexus | 84933 / 56983 | `cardex-library-authorial-gY0GA9` | 940 | Retained after database or audit activity |
| mutable-cardex-library-card-nexus | 25406 / 51616 | `cardex-integrated-play-CqW1IX` | 1104 | Retained after database or audit activity |
| mutable-elw-cabinet-search-fix | 26241 / 52779 | `elw-search-review-vy7yQF` | 1096 | Retained after Document and workspace changes |
| mutable-iel-i-integration-baseline | 81995 / 56626 | `cardex-nexus-authorial-QQyoUD` | 1044 | Retained after scope and SQLite sidecar writes |
| mutable-inline-entity-linking-i-design | 59935 / 65001 | `inline-entity-authorial-69l8ts` | 964 | Retained after scope and SQLite sidecar writes |

The three removed fixtures matched their generators, had only initial writes and retained identical file identities, sizes and timestamps through shutdown. The eight staging PNGs in `/tmp/piv2-evidence` (1,572 KiB) matched the [published evidence](evidence/) byte for byte at `3223db601b9195c29001fd1d34e76e20b19faf0d`. Only the staging copies were removed.

## Retained registrations

Inventory sizes are estimates. The integration row reflects the accepted checkpoint. The [older independent holds](../confluence-i/final-documentary/workspace-dispositions.tsv) retain their own reasons.

| Path | MiB | Branch or detached HEAD | Tip at disposition | Reason and reconsideration |
| --- | ---: | --- | --- | --- |
| `speedy-ts-reactive` | 8526.5 | `review/native-document-loading-i-design` | `69b1f19f0fccaf4b5c6743d9817ea45d5e09f00a` | Canonical object and dependency donor, local modifications and ignored assets. Permanent protection. |
| `mutable-accepted-integration` | 458.1 | `semantica-chrysalis` | `2282ba116e69f84fe83a291a5f3d52fb0daadd4c` | Clean accepted integration checkout. Standing protection. |
| `mutable-audit` | 349.9 | `detached` | `083d72d17a093c6d55eadc866f629d03f70e6ca7` | Independent audit. Requires owner release. |
| `mutable-builder` | 349.9 | `renaissance-builder` | `083d72d17a093c6d55eadc866f629d03f70e6ca7` | Independent Renaissance Builder. Requires owner release. |
| `mutable-elw-ii-a` | 448.4 | `experiment/semanticon-elw-ii-a` | `f6296b33b1aef3e37370aa6045ffe470d7407b41` | Unmerged ELW work. Await consolidation or separate authorial decision. |
| `mutable-elw-refinement-a-integration-i` | 465.5 | `review/cabinet-linked-text-i` | `35982d14edb7c12d93a95eeb0260155ce2127caa` | Current VS Code and agent workspace with changed Cabinet fixture. Recheck when released. |
| `mutable-elw-refinement-a-keyboard` | 448.4 | `review/elw-refinement-a-keyboard` | `84ac856aa362c72c2f170b4713973ea757b60ec2` | Unmerged ELW work. Await consolidation or separate authorial decision. |
| `mutable-facta-ii-checkpoint-i` | 458.8 | `spike/facta-ii-checkpoint-i` | `99ac950b30eae0b324245669950f0dd8321a50f5` | Independent unmerged Facta experiment and server. Requires separate authority. |
| `mutable-facta-ii-economy-i` | 457.3 | `spike/facta-ii-economy-i` | `64908c564fa4bf55828315c49f6c89f20f831f90` | Independent unmerged Facta experiment and server. Requires separate authority. |
| `mutable-facta-ii-economy-ii` | 462.5 | `spike/facta-ii-economy-ii` | `00892b3b5acc7a686b4040768b67377e3631400d` | Independent unmerged Facta experiment and server. Requires separate authority. |
| `mutable-facta-ii-native-admission-i` | 461.1 | `spike/facta-ii-native-admission-i` | `8ab3cb361ab51d4248b55565ac625c1131d2d430` | Independent unmerged Facta experiment and server. Requires separate authority. |
| `mutable-facta-ii-reconsideration-i` | 462.7 | `spike/facta-ii-reconsideration-i` | `b7f020f77acae1a4f0fee34dd5353f973b505802` | Independent unmerged Facta experiment and server. Requires separate authority. |
| `mutable-facta-ii-sexpression-graph` | 455.8 | `spike/facta-ii-sexpression-graph` | `801795979af1ab6076f57a4608ce218ed3b5b385` | Independent unmerged Facta experiment and server. Requires separate authority. |
| `mutable-pivot-ii` | 462.1 | `review/pivot-ii` | `7b4c7143b85b8babaf9bfee7d2aceb0187c8a05e` | Current Pivot II authorial play and illustration. Recheck upon supersession. |
| `mutable-qa` | 349.9 | `renaissance-qa` | `083d72d17a093c6d55eadc866f629d03f70e6ca7` | Independent Renaissance QA. Requires owner release. |
| `mutable-renaissance` | 349.9 | `renaissance` | `12214ec59c4f703323ae566b28ecec1244b93034` | Independent unmerged Renaissance. Requires separate disposition. |
| `speedy-semantex-consolidation` | 425.6 | `review/semantex-ii-c` | `14835abe5c067633d3a5f1df9430ca47e6a899df` | Retained vaults. Resolve data custody before any retirement. |
| `speedy-semantex-i` | 427.1 | `review/semantex-convergence-i` | `f698da86d981ab13443b1f9669a622ade1ce7504` | Retained vaults. Resolve data custody before any retirement. |

- Pivot II keeps parent 40272, host 40278 on port 50341, illustration 38404 on 63269, `$TMPDIR/pivot-i-OYII0w` (2,244 KiB) and `/tmp/pivot-design.Mr3eq4` (3,276 KiB, design capture and isolated profile). Recheck when current play ends and capture custody is settled.
- The attached workspace keeps Cabinet Linked Text host 45613 on 58640 and `$TMPDIR/cabinet-linked-authorial-4EtByn` (1,264 KiB). Resolve later authored changes and release the workspace first.
- The [independent bare stores](../confluence-i/archive-restore-proof.json) `mutable-cleanup.git` (253 MiB) and `mutable-verify.git` (253 MiB) previously had two unmatched tips each. Require separate proof of recovery and authority. Unmerged refs without checkouts remain untouched.
- Under `$TMPDIR/`, unresolved ELW fixtures `elw-a-authorial-4ABr51`, `elw-a-authorial-YOJsXE` (2,204 KiB combined) and `elw-ii-a-` with suffixes `4eFVJL`, `EeAuDz`, `WvlE3A`, `ic28iv`, `wz6XfZ` (5,260 KiB combined) await ownership and experiment disposition. `cardex-preview-diagnostic-3ctsio0q` (140 KiB) may hold unique diagnostic evidence. Seven empty `cardex-nexus-` folders (`5uru6r`, `9JlCVz`, `UD5g82`, `VxCEyl`, `dsGDcT`, `hp86d4`, `uaG0zU`) have no measured allocation or independently verified ownership. Revisit only with provenance.

Facta servers and fixtures retained under the independent experiment hold.

| PID / port | Path | KiB |
| --- | --- | ---: |
| 94817 / 57384 | `/tmp/facta-ii-authorial-SXRcYx` | 344 |
| 3409 / 55699 | `/tmp/facta-ii-checkpoint-i-authorial-TzYFCy` | 812 |
| 97862 / 62259 | `/tmp/facta-ii-economy-i-authorial-A0WdGY` | 804 |
| 14076 / 59915 | `/tmp/facta-ii-economy-ii-authorial-TmrHWD` | 736 |
| 8259 / 59204 | `/tmp/facta-ii-native-admission-i-authorial-z4EDny` | 812 |
| 21580 / 60753 | `/tmp/facta-ii-reconsideration-i-authorial-Ja4KS5` | 544 |

## Glossary

A [Cabinet](../../ontology/glossary.md#concept-cabinet) is a managed local directory. A fixture is an isolated test Cabinet. A worktree is a checkout registered with a Git repository. KiB, MiB and GiB are binary units.
