# Reclamation I · decision at published integration

30 December 2026 AEDT · [Authority](approval-iii-and-consolidation-i.smp#Manifest) · [Approved sequence](stage-c-consolidation.alg.md) · [N1–N4](../pivot-ii/approval-iii-and-workspace-reclamation-i.smp#Retention-Policy) · [Accepted scope](acceptance.md)

**Proposed reply** — Approve L1 and L2, except any IDs I name. Keep all remote refs. Optional separate rider in the same reply — also approve R32–R34, except any IDs I name. Nothing else is released. No main promotion proposed. All actions are pending.

## Local batch L · 6,632 KiB allocated

Retire **only** the following superseded Semantex preview outputs. Each row joins to the full checkout, branch and exact tip below. Both are integrated, unused in the observed jobs and separate from retained data. No owner release for any other path follows from this decision.

| ID | Tree · branch | KiB | SHA-256 of sorted file checksums |
|---|---|---:|---|
| L1 | W21 · B43 | 3,360 | `20e27554d017ab883babda9b2627a62c6991a67751ed21765c415cefff2d7ae6` |
| L2 | W22 · B42 | 3,272 | `85700b1638ebdb827edf499b19faf505335508276fb30dbd654d38e5c9a4d9e2` |

Each exact directory is `metamorphosis/chrysalis-i/dist/mutable` under the named tree. Seven ordinary ignored outputs only — app.js, index.html, style.css, browse.png, cardex.png, flint.png, search.png. The pinned `metamorphosis/chrysalis-i/mutable/build.mjs` produces the bundle and copies the other six, each compared byte for byte with source. Recovery is the retained tree’s `npm run build:mutable` from Chrysalis using shared dependencies. Exact future bundle bytes are unguaranteed. No tracked output, symlink inside the directory, open file or working process found. Retain both checkouts, Git refs, vaults, root dist, all dependency links and targets. No safe whole checkout, local branch, live process or Cabinet release identified.

~~~sh
# Read-only identity check from each worktree root, after checking the literal file set and path components
find metamorphosis/chrysalis-i/dist -type f | sort | xargs shasum -a 256 | shasum -a 256
~~~

## Separate remote exceptions

Default KEEP. If explicitly included, **R32, R33 and R34** each request deletion of only the origin head in the corresponding B row. Those three completed Codex Pivot reviews have no local branch, checkout, upstream consumer or open PR. Their retired specimens are documented in [Workspace Reclamation](../pivot-ii/workspace-reclamation.md) and [Pivot III closure](../pivot-iii/closure.md). Review names in historical play, approval and retirement records describe past work. No operative branch URL or runtime dependency found. Removing the names would close redundant review entry points and break any external branch bookmarks. Exact history and evidence survive via B45 and published tags `pivot-i-cardex-source-navigation-i` (B32/B33, a96e4a727f04fae4949608009b6cfd29c9d124ae) and `pivot-ii-four-perspectives` (B34, 2282ba116e69f84fe83a291a5f3d52fb0daadd4c). No transfer needed. No storage saving attributed. All other preliminary remote candidates stay published. No independent owner’s ref is in R.

## Measurements and protection

`df -k` on /dev/disk3s5 at 19:04:20 gave **7,766,512 KiB available**. Rolling `du -sk` observations during consolidation, in KiB without following links, sum to 17,047,876 across checkouts, W01 8,729,552 and remaining 21 paths 8,318,324. W01 includes common Git (~559,628, objects ~536,836) and shared root, Chrysalis and atlas-viewer installations (1,832,656 / 84,568 / 248,888). Dist and L are subsets. Separate C builds total 35,728 and listed live Cabinet directories 3,876. Filesystem sharing, compression, concurrent writes, object retention and provider packs preclude a physical savings estimate. Zero allocation can coexist with data. No reclamation was executed.

[Design inventory](stage-c-inventory.md#other-refs) refreshed against published B45. All 182 previous archive, pull and tag rows still match, including 53 local Confluence pins, 22 provider pull heads and local-only renaissance-reference. 107 shared tags now include editor-root-independence-i (object e11fe83abb0bed22ba7e126d219b812e01c60b45). 68 reflogs observed. LFS filters configured, client unavailable, no local LFS directory, storage override or tracked attributes found at integration. Any LFS uncertainty stays held. No reflog expiry, archive, pack, provider, maintenance or LFS action.

## Branch ledger

43 origin heads (31 review), 43 matching tracking tips plus origin/HEAD → main, 23 local heads. GitHub open PR search returned none. O means origin, L local, OL equal with same-name origin upstream. Local-only upstream absent except B39 tracks B38 four behind and B52 has a gone origin upstream. Outside counts commits absent from **B45 at acceptance**. Zero proves full ancestral recovery. Later handback documentation advances B45 and W11 only. Links count tracked text files containing the scoped branch name / full tip across Markdown, Semanticate, XML, Semantex, ALG, text and YAML at acceptance excluding the design inventory. Unqualified common names omitted. Counts aid discovery only. Refs have shared object costs, no exclusive size assigned. Disposition covers refs only.

| ID | Exact branch | Side | Expected tip | Outside | Links | Disposition |
|---|---|---|---|---:|---|---|
| B01 | experiment/semanticon-elw-ii-a | OL | `f6296b33b1aef3e37370aa6045ffe470d7407b41` | 23 | 8/21 | Incorporate first |
| B02 | feature/annotation-editing-i | OL | `f24a73fefe0dfdea4c8efab2a09aaa3da40ee5d2` | 1 | 5/5 | Hold |
| B03 | fix/elw-cabinet-search | O | `ae8e5c94e4b752ecf5df1bfe7a976a74a68c03af` | 0 | 1/6 | Keep |
| B04 | main | OL | `f2700039c2488bc857170316647d97ec886b97ee` | 0 | –/49 | Keep |
| B05 | pr/3 | L | `7b0e143d01d6568cb429a5a47f390f7bd57bbd42` | 4 | 1/0 | Hold |
| B06 | recovery/confluence-i/elw-baseline-comparison | L | `1b2e19ba9a030baf4bd774112e35d86c23b097cc` | 7 | 1/2 | Hold |
| B07 | recovery/confluence-i/sqlite-build-repair | L | `30e1e7f4b044b9d73aa13ce7fe5966414052a7de` | 1 | 1/2 | Hold |
| B08 | renaissance | L | `12214ec59c4f703323ae566b28ecec1244b93034` | 1 | –/2 | Hold |
| B09 | renaissance-builder | L | `083d72d17a093c6d55eadc866f629d03f70e6ca7` | 0 | –/7 | Hold |
| B10 | renaissance-qa | L | `083d72d17a093c6d55eadc866f629d03f70e6ca7` | 0 | –/7 | Hold |
| B11 | research/gloss-genealogy-i | OL | `64047835eb7b82699787c783569f836b2b0e4dde` | 2 | 0/3 | Incorporate first |
| B12 | review/algorithmica-balance-gate-i | O | `c3aa4373976b6f21f9af5a482dd18b87428f93d8` | 0 | 1/4 | Keep |
| B13 | review/cabinet-linked-text-i | OL | `35982d14edb7c12d93a95eeb0260155ce2127caa` | 0 | 8/19 | Keep |
| B14 | review/cardex-library-card-nexus | O | `e9d08378dd179f31d607216e0a8ea6a9e1132caa` | 0 | 3/7 | Keep |
| B15 | review/cardex-mature-recovery-i-requirements | O | `d4634c11374ede8db813d4e4c6365179952e8e0f` | 0 | 2/8 | Keep |
| B16 | review/document-instantiation-and-authorial-authority-i | OL | `34420308a1b513623f8d29d25b6a7829ccc0bace` | 2 | 1/5 | Incorporate first |
| B17 | review/document-instantiation-ii | OL | `bd22cccf294fb485ed98641c331a46cbf2fb86d8` | 0 | 2/5 | Keep |
| B18 | review/editor-root-independence-i | OL | `19ae23f18fb2618ea1c3e5a75e878ab90fbb4734` | 0 | 21/3 | Keep |
| B19 | review/elw-refinement-a-keyboard | OL | `84ac856aa362c72c2f170b4713973ea757b60ec2` | 25 | 5/6 | Incorporate first |
| B20 | review/elw-refinement-b | O | `35c963bf67accc17f9d241da9db6b392fdf69c0a` | 0 | 2/5 | Keep |
| B21 | review/folio-c-native-spatial-semantics | O | `49d9d6d7b3c4566022eb32aabac62093b7f5c28c` | 0 | 3/13 | Keep |
| B22 | review/folio-c-spatial-scry-amended | O | `aa2bb8e5b5d9172e0d97645e0f967bc4cf437146` | 0 | 5/4 | Keep |
| B23 | review/folio-c-spatial-scry-ii | O | `90c3e5a8404de9e84a885d140b220bed911df29c` | 0 | 4/5 | Keep |
| B24 | review/folio-c-spatial-scry-iii | O | `62f859c303cf8f3f6a68742f5237e3cf95b9dad0` | 0 | 4/3 | Keep |
| B25 | review/folio-distribution-and-threads-i | O | `96b20c7f2946b85b0ed3b8866d84bdb512d132cf` | 0 | 3/4 | Keep |
| B26 | review/folio-recovery-i | O | `d75ca93380ee3caa4918a85818f52a0fc8744ab3` | 0 | 7/11 | Keep |
| B27 | review/folio-references-i | O | `89ac7487bb35e432f6b75d6a2fe7cb82f9f93937` | 0 | 4/7 | Keep |
| B28 | review/folio-spatial-fidelity-i | O | `d19411ce01f041ff3a241382a35a8e348620b921` | 0 | 7/5 | Keep |
| B29 | review/gloss-mode-local-references-i | OL | `9e9411a4197ecafdfc6d28cb9b827dc9ee6098c0` | 4 | 32/29 | Incorporate first |
| B30 | review/inline-entity-linking-i-requirements | O | `18dbc010ea567250b1e179eee4eb54f846121974` | 0 | 2/7 | Keep |
| B31 | review/native-document-loading-i-design | OL | `69b1f19f0fccaf4b5c6743d9817ea45d5e09f00a` | 0 | 9/21 | Keep |
| B32 | review/pivot-articulation-i | O | `f14db354188a97ef32187b58d3b90ff91a45ea08` | 0 | 4/5 | R32 |
| B33 | review/pivot-i | O | `ab73bce530578f503fe1d386fe33299d08aa844a` | 0 | 4/9 | R33 |
| B34 | review/pivot-ii | O | `7b4c7143b85b8babaf9bfee7d2aceb0187c8a05e` | 0 | 4/6 | R34 |
| B35 | review/pivot-iii | O | `bf43907f02baa1befe3d3e36bab3a0c329f85e1a` | 0 | 6/5 | Keep |
| B36 | review/probability-semantics-ii | O | `5d14bbde34cf3ae292239b677750b15aa3f37151` | 0 | 4/5 | Keep |
| B37 | review/probability-semantics-iii | O | `bcff31bbc799cd058d6b0bbe7ebbc3839f94b4b8` | 0 | 4/5 | Keep |
| B38 | review/satellite-block-reconsideration-i | O | `060d1ce3aaa5f4ce6e383fcb8ae7ee6852831230` | 0 | 27/20 | Keep |
| B39 | review/satellite-block-reconsideration-i | L | `a70020b2fe9a68d9807b459b5679e3ad47cb6b38` | 0 | 27/3 | Keep |
| B40 | review/satellite-independence-build-i | L | `060d1ce3aaa5f4ce6e383fcb8ae7ee6852831230` | 0 | 1/20 | Keep |
| B41 | review/scry-phase-iv-reviewed-mentions | O | `7dd5b67d14f2f83b7f58505f17d1734fde3999ba` | 0 | 1/6 | Keep |
| B42 | review/semantex-convergence-i | OL | `f698da86d981ab13443b1f9669a622ade1ce7504` | 0 | 4/6 | Hold |
| B43 | review/semantex-ii-c | OL | `14835abe5c067633d3a5f1df9430ca47e6a899df` | 0 | 5/6 | Hold |
| B44 | review/semantic-invalidation-i | O | `126c97f4cf0a260839d801c6f33814f7c7753f45` | 0 | 2/4 | Keep |
| B45 | semantica-chrysalis | OL | `10b73b260f47b61efcd712460eae32a8e2989f09` | 0 | –/0 | Keep |
| B46 | spike/facta-ii-checkpoint-i | O | `99ac950b30eae0b324245669950f0dd8321a50f5` | 22 | 3/3 | Hold |
| B47 | spike/facta-ii-economy-i | O | `64908c564fa4bf55828315c49f6c89f20f831f90` | 11 | 3/3 | Hold |
| B48 | spike/facta-ii-economy-ii | O | `00892b3b5acc7a686b4040768b67377e3631400d` | 44 | 3/3 | Hold |
| B49 | spike/facta-ii-native-admission-i | O | `8ab3cb361ab51d4248b55565ac625c1131d2d430` | 35 | 3/3 | Hold |
| B50 | spike/facta-ii-reconsideration-i | O | `b7f020f77acae1a4f0fee34dd5353f973b505802` | 55 | 3/4 | Hold |
| B51 | spike/facta-ii-sexpression-graph | O | `801795979af1ab6076f57a4608ce218ed3b5b385` | 5 | 3/3 | Hold |
| B52 | symbolic-attributes | L | `22afddf3e42ff35c34bfe40c8346f5aa0560a80e` | 2 | 4/0 | Hold |

## Worktrees

Root `/Users/iianneill/Documents/GitHub/`. B rows supply exact HEAD and branch. Detached HEADs below are reachable through B45. S/U/?/I are staged, unstaged, untracked and ignored porcelain entries with normal directory collapsing. No worktree lock, index lock, merge, rebase, cherry-pick, revert, sequencer or bisect marker observed. Suffix * marks sparse checkout configuration only. W01 holds the canonical unstaged `scripts/build-sqlite-foundation.mjs` edit and private ignored material. All other trees with dependencies link root, Chrysalis and atlas-viewer node_modules to W01. Four ignored entries mean those links and Chrysalis dist. W07 adds root dist and verification metadata. W21/W22 add root dist and vaults. A clean index says nothing about volatile state.

| Tree | Path | Branch ID or detached pin | S/U/?/I | KiB | Dist subset | Disposition · owner |
|---|---|---|---|---:|---:|---|
| W01 | speedy-ts-reactive | B31 | 0/1/0/193 | 8,729,552 | 5,368 | Keep · canonical |
| W02 | mutable-accepted-integration | `bcff31bbc799cd058d6b0bbe7ebbc3839f94b4b8` | 0/0/0/4 | 478,780 | 6,864 | Hold · authorial play |
| W03 | mutable-audit | `083d72d17a093c6d55eadc866f629d03f70e6ca7` | 0/0/0/0 | 358,260 | 0 | Hold · Renaissance audit |
| W04 | mutable-builder | B09 | 0/0/0/0 | 358,260 | 0 | Hold · Builder |
| W05 | mutable-editor-root-independence-i | B18* | 0/0/0/4 | 197,548 | 6,972 | Keep · Flint dependencies |
| W06 | mutable-elw-ii-a | B01 | 0/0/0/4 | 459,112 | 3,816 | Hold · ELW original |
| W07 | mutable-elw-refinement-a-integration-i | B13 | 0/0/0/6 | 476,680 | 3,852 | Hold · authorial play |
| W08 | mutable-elw-refinement-a-keyboard | B19 | 0/0/0/4 | 459,196 | 3,820 | Hold · ELW correction |
| W09 | mutable-folio-c-spatial-scry-iii | `62f859c303cf8f3f6a68742f5237e3cf95b9dad0` | 0/0/0/4 | 478,512 | 6,832 | Hold · authorial play |
| W10 | mutable-folio-distribution-i | `f2700039c2488bc857170316647d97ec886b97ee` | 0/0/0/4 | 479,108 | 6,912 | Hold · authorial play |
| W11 | mutable-folio-recovery-i | B45 | 0/0/0/4 | 481,364 | 6,828 | Keep · integration |
| W12 | mutable-folio-references-i | `89ac7487bb35e432f6b75d6a2fe7cb82f9f93937` | 0/0/0/4 | 478,784 | 6,876 | Hold · authorial play |
| W13 | mutable-folio-spatial-fidelity-i | B17* | 0/0/0/4 | 194,056 | 6,812 | Keep · active VS Code |
| W14 | mutable-folio-spatial-scry-ii | `90c3e5a8404de9e84a885d140b220bed911df29c` | 0/0/0/4 | 478,472 | 6,832 | Hold · authorial play |
| W15 | mutable-gloss-a | B29 | 0/0/0/4 | 479,728 | 6,948 | Hold · authorial play |
| W16 | mutable-probability-semantics-ii | `5d14bbde34cf3ae292239b677750b15aa3f37151` | 0/0/0/4 | 478,568 | 6,848 | Hold · authorial play |
| W17 | mutable-qa | B10 | 0/0/0/0 | 358,260 | 0 | Hold · QA |
| W18 | mutable-renaissance | B08 | 0/0/0/0 | 358,272 | 0 | Hold · Renaissance |
| W19 | mutable-satellite-block-reconsideration-i | B39* | 0/0/0/4 | 195,976 | 6,956 | Hold · authorial play |
| W20 | mutable-satellite-independence-i | B40* | 0/0/0/4 | 196,156 | 6,964 | Hold · authorial play |
| W21 | speedy-semantex-consolidation | B43 | 0/0/0/6 | 435,848 | 3,360 | Hold · vaults except L1 build |
| W22 | speedy-semantex-i | B42 | 0/0/0/6 | 437,384 | 3,272 | Hold · vaults except L2 build |

## Play, builds and data

All 18 agent-hosted Node listeners kept. Each port identifies a session. HOLD shutdown and data pending specific author release and verified recovery of any volatile work. KEEP corrected Flint 65188 for current authorial play. Parent is observed PPID, never implicit shutdown authority. W rows locate the running tree, whose HEAD may have moved since launch. C hosts use `/private/tmp/<build ID>/build`, respectively 17,856 KiB at c194942d and 17,872 at 8776fc33, both depending through W05 on W01. Cabinet paths relative to `/var/folders/q0/2ktlxrj54ygdjxkg2vx_b30r0000gn/T/`. Dash means no Cabinet argument observed. No page reload or user-content inspection.

| Port | PID / parent | Tree or build ID | Cabinet | KiB |
|---|---|---|---|---:|
| 58304 | 30675 / 30673 | W15 | gloss-a-khxo7t/Cabinet | 4 |
| 50631 | 42840 / 42831 | W19 | satellite-a-f5sS9r/Cabinet | 960 |
| 58640 | 45613 / 1 | W07 | cabinet-linked-authorial-4EtByn/Cabinet | 0 |
| 58920 | 58688 / 58687 | W20 | satellite-a-Z8H5Bi/Cabinet | 960 |
| 49991 | 64835 / 65131 | W05 | — | — |
| 49990 | 64836 / 64835 | W05 | satellite-a-YRIo1p/Cabinet | 4 |
| 50476 | 67174 / 65131 | W05 | — | — |
| 53605 | 71089 / 65131 | W05 | — | — |
| 49290 | 76125 / 76124 | W13 | document-instantiation-ii-nrpPoz/Cabinet | 0 |
| 56920 | 82614 / 82613 | W11 | folio-c-PVF7VD/Cabinet | 0 |
| 62148 | 85672 / 85671 | W14 | folio-c-06LMWL/Cabinet | 0 |
| 64970 | 88597 / 88596 | W09 | folio-c-mMzTG8/Cabinet | 0 |
| 50565 | 89955 / 89954 | W16 | folio-c-LbdGE4/Cabinet | 0 |
| 52666 | 93381 / 93380 | W02 | folio-c-WBlbkU/Cabinet | 0 |
| 52667 | 93383 / 93382 | W12 | folio-c-B6QJBL/Cabinet | 0 |
| 63219 | 95148 / 95145 | eri-construct-w15vggFq | satellite-a-thlo5l/Cabinet | 972 |
| 57349 | 97193 / 97191 | W10 | folio-c-LUAln8/Cabinet | 4 |
| 65188 | 97545 / 97525 | eri-correct-RvskTXUL | satellite-a-sfy9uT/Cabinet | 972 |

Keep W05 esbuild helpers 64837, 67175 and 71090 and W13 Code helpers 65256 and 65346. Lsof showed no established Node connection at the observation. This cannot settle unsaved state. Preserve the earlier changed W07 fixture. Also HOLD prior temporary roots under the same parent (each 0 KiB observed) — elw-a-authorial-4ABr51, elw-a-authorial-YOJsXE, elw-ii-a-4eFVJL, elw-ii-a-EeAuDz, elw-ii-a-WvlE3A, elw-ii-a-ic28iv, elw-ii-a-wz6XfZ, cardex-preview-diagnostic-3ctsio0q and pivot-iii-3hI0Oo until experiment, diagnostic or authorial custody is settled. All real Cabinets stay protected.

## Incorporate first · separate future disposition

Keep these lineages and their evidence. The following transfers are prerequisites only if later retirement is sought. None is needed for L or R. Preserve pinned witness excerpts and authorial origin before changing links. Never import a rejected implementation as a requirement.

- **B29 · rejected Gloss.** [Original controls](https://github.com/argimenes/mutable-os/blob/9e9411a4197ecafdfc6d28cb9b827dc9ee6098c0/metamorphosis/verification/gloss-mode-local-references-i/stage-a.md) at 7167ff5c failed on an unknown create command. The [textarea and colon interpretation](https://github.com/argimenes/mutable-os/blob/db46656a96ee091d6b0fc68a513dc21412c1956e/metamorphosis/chrysalis-i/mutable/providers/flint-gloss.mts#L243-L263) and 31def7f4 evidence did not establish native draft independence. Carry that counterexample and failed controls into [Gloss history](../gloss-mode-local-references-i/README.md) with the [intermediate fallback](../satellite-block-reconsideration-i/draft-gate.md) and [accepted native correction](acceptance.md). Literal colons and independent optional Type now have distinct roles. Preserve W15 and the four excluded commits.
- **B11 · three records.** The [two chronologies](https://github.com/argimenes/mutable-os/blob/64047835eb7b82699787c783569f836b2b0e4dde/metamorphosis/verification/gloss-genealogy-i/README.md#L3-L22) distinguish reported dates and repository evidence. [Canonical correction](../gloss-mode-local-references-i/README.md#correction-to-gloss-genealogy-i) recovers free writing and local vocabulary. Preserve the study’s chronology, commission and returned uncertainty alongside it. Live SHA links depend on recoverable originals.
- **B16 · eight files.** [Original decisions](https://github.com/argimenes/mutable-os/blob/34420308a1b513623f8d29d25b6a7829ccc0bace/metamorphosis/verification/document-instantiation-and-authorial-authority-i/README.md#L9-L13) distinguish independent opens and shared views. [II](../document-instantiation-ii/commission.smp#Approved-Disposition) retains separate journals, sole-human last explicit Save and future separate AI edit/Save grants. Preserve the earlier correspondence, proposed meaning, presentation, Folio binding rationale and return as historical material with [II](../document-instantiation-ii/acceptance.md). No expansion of IMP-I-027.
- **B01/B19 · ELW.** Keyboard adds 66f75208 and 84ac856a to B01. [Witness](https://github.com/argimenes/mutable-os/blob/84ac856aa362c72c2f170b4713973ea757b60ec2/metamorphosis/semanticon/instruments/scry-window/specimens/elw-ii-a/keyboard-correction.md#L7-L16) exposed a pointer-filter focus failure masked by harness refocus. Retain original failure, bundle pin, corrected focus and radio navigation and the 27 observations in [integration correspondence](../elw-refinement-a-integration-i/design-review.md). [Accepted mapping](../elw-refinement-a-integration-i/acceptance.md) has its own witnesses. No whole-branch equivalence assumed. W06/W08 remain under [specimen retention](../elw-refinement-a-integration-i/approval-iii.smp) pending separate owner disposition.

## Other holds

- **B46–51** preserve the [six Facta experiment recoveries](../facta-ii-workspace-reclamation/retirement.md). Their owner authorised local retirement only. Maintain exact executable, evidence and adoption distinctions pending separate remote disposition.
- **B06/B07** retain the [Confluence](../confluence-i/final-consolidation-report.md) ELW comparison and SQLite repair until the recovery owner reconciles those patches. A shared filename does not establish equivalence to the live W01 change.
- **B08–10, W03/W04/W17/W18** retain Renaissance architecture discussions in `renaissance/docs/ARCHITECTURE.md`, working roles and audit reference until their independent owners release them. The shared ancestor and renaissance-reference tag alone cannot release sessions.
- **B02** retains the unique Shape of Meaning episode and audio for its author. **B05** contains four outside commits including PATCHES.md, distinct from origin pull 3 head e65d5a94c441e5e60b904aa532da16570943cabe. **B52** has prototype qualification and timing work with missing upstream. Await owner confirmation of preservation and intended recovery in each case. **B42/B43** retain two 88 KiB vault directories pending data custody decisions.

## Execution only after exact approval

~~~algorithmica
pin approval to this manifest and exclusions → verify published B45 ancestry, tag and approved evidence
measure same-volume free space before → recheck current PRs, refs, locks, owners, paths and dependencies
for each approved L → verify exact HEAD, release, idle status, all seven hashes and no new or linked content
  remove only seven named files and empty mutable output directory, never follow links
for each separately approved R → confirm expected head, recovery tag, no consumers and exclusive safe deletion
  ordinary exact remote deletion only if tip protection is assured, no force or rewrite
changed, missing or ambiguous proof → hold that row, continue others
verify protected refs, evidence, active jobs, data and dependencies → measure same volume after
report effects, partial failures, retained items and triggers separately from physical free-space change
~~~

No stop, Cabinet removal, worktree or local ref deletion, maintenance or other transfer requested. Any wider release requires its own disposition. After this batch return, commission conceptual relationship and Graph/Structure recovery. Later SatelliteBlocks and DW-080 remain separate.

## Glossary

A [Cabinet](../../ontology/glossary.md#concept-cabinet) holds local data. A worktree is one registered checkout. KiB means 1,024 bytes. An [occurrence](../../ontology/glossary.md#term-occurrence) can hold live presentation state invisible to Git.
