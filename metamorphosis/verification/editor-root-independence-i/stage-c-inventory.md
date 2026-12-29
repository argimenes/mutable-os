# Stage C · repository inventory at design preflight

Read-only snapshot on 30 December 2026, 08:00–08:01 AEDT, before writing the design. [Decision rules and scope](stage-c-consolidation.alg.md). Every row is a proposal. No retirement authority.

## Branches

Exact origin and local branch tips from ls-remote and for-each-ref. A is accepted integration f2700039, B the proposed lineage at 32c1aa97. Each pair gives counts unique to the comparison base / unique to this tip. The Paths column counts files changed since the merge base with A, then files under Chrysalis. A zero right count proves ancestry alone. The Pins column gives literal occurrences of the tip, then the number of distinct commits outside A with a full hash in the sampled accepted Semantica and Semanticon files or verification Markdown and SMP files at A. This is a dependency screen. Abbreviated links and external references need separate review. Tip subjects identify work to inspect. Checkout identifies the attached local branch even where origin differs, or a detached checkout at the exact tip where no branch is attached. See the worktree table for all dependencies. GitHub open PR search returned none, private review and session state can remain unresolved.

| Branch | Origin and local tip | Local upstream | A · B | Paths | Pins | Tip subject | Checkout | Proposed disposition and trigger |
|---|---|---|---|---|---|---|---|---|
| experiment/semanticon-elw-ii-a | both `f6296b33b1aef3e37370aa6045ffe470d7407b41` | origin/experiment/semanticon-elw-ii-a | 384/23 · 420/23 | 107 / 15 | 28 / 6 | Return Refinement A in Semanticate for authorial disposition and promotion entry review | mutable-elw-ii-a | Document first · reconcile ELW A and two keyboard commits against accepted ELW and qualification |
| feature/annotation-editing-i | both `f24a73fefe0dfdea4c8efab2a09aaa3da40ee5d2` | origin/feature/annotation-editing-i | 522/1 · 558/1 | 19 / 0 | 7 / 1 | The Shape of Meaning | — | Hold · unique episode and authorial assets require owner review |
| fix/elw-cabinet-search | origin `ae8e5c94e4b752ecf5df1bfe7a976a74a68c03af` | — | 168/0 · 204/0 | 0 / 0 | 6 / 0 | Link the scoped correction to IMP-I-011 and Cabinet saved wording evidence | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| main | both `f2700039c2488bc857170316647d97ec886b97ee` | origin/main | 0/0 · 36/0 | 0 / 0 | 0 / 0 | Record published IMP-I-033 milestone, DW-077 and verified play retention in the reciprocal return | mutable-folio-distribution-i | Protect canonical ref and checkout |
| pr/3 | local `7b0e143d01d6568cb429a5a47f390f7bd57bbd42` | — | 1023/4 · 1059/4 | 154 / 0 | 0 / 0 | docs: PATCHES.md — record rebase onto upstream db3ed30 | — | Hold · unique local work, verify intended upstream and owner |
| recovery/confluence-i/elw-baseline-comparison | local `1b2e19ba9a030baf4bd774112e35d86c23b097cc` | — | 384/7 · 420/7 | 39 / 2 | 2 / 2 | Preserve elw-baseline-comparison under Confluence I recovery | — | Hold · local Confluence recovery, prove replacement and owner release |
| recovery/confluence-i/sqlite-build-repair | local `30e1e7f4b044b9d73aa13ce7fe5966414052a7de` | — | 428/1 · 464/1 | 1 / 0 | 2 / 1 | Preserve sqlite-build-repair under Confluence I recovery | — | Hold · local Confluence recovery, prove replacement and owner release |
| renaissance | local `12214ec59c4f703323ae566b28ecec1244b93034` | — | 886/1 · 922/1 | 1 / 0 | 2 / 1 | Record Renaissance architecture discussions and entity relationships | mutable-renaissance | Hold · separate working session and Renaissance reference, verify owner and retirement gate |
| renaissance-builder | local `083d72d17a093c6d55eadc866f629d03f70e6ca7` | — | 886/0 · 922/0 | 0 / 0 | 8 / 0 | investigation | mutable-builder | Hold · separate working session and Renaissance reference, verify owner and retirement gate |
| renaissance-qa | local `083d72d17a093c6d55eadc866f629d03f70e6ca7` | — | 886/0 · 922/0 | 0 / 0 | 8 / 0 | investigation | mutable-qa | Hold · separate working session and Renaissance reference, verify owner and retirement gate |
| research/gloss-genealogy-i | both `64047835eb7b82699787c783569f836b2b0e4dde` | origin/research/gloss-genealogy-i | 0/2 · 36/2 | 3 / 0 | 0 / 0 | Return Gloss Genealogy I for joint authorial discussion | — | Document first · preserve three research records with provenance |
| review/algorithmica-balance-gate-i | origin `c3aa4373976b6f21f9af5a482dd18b87428f93d8` | — | 78/0 · 114/0 | 0 / 0 | 4 / 0 | Return the pinned Algorithmica balance assessment for independent and human review | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| review/cabinet-linked-text-i | both `35982d14edb7c12d93a95eeb0260155ce2127caa` | origin/review/cabinet-linked-text-i | 225/0 · 261/0 | 0 / 0 | 37 / 0 | Accept Cabinet Linked Text I and close IMP-I-006 within reviewed scope | mutable-elw-refinement-a-integration-i | Hold · checkout, verify session, ignored files and owner release |
| review/cardex-library-card-nexus | origin `e9d08378dd179f31d607216e0a8ea6a9e1132caa` | — | 173/0 · 209/0 | 0 / 0 | 16 / 0 | Accept and complete IMP-I-011 and IMP-I-012 at their respective qualified revisions | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| review/cardex-mature-recovery-i-requirements | origin `d4634c11374ede8db813d4e4c6365179952e8e0f` | — | 179/0 · 215/0 | 0 / 0 | 10 / 0 | Submit CARDex Entity Nexus for Human Approval III | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| review/document-instantiation-and-authorial-authority-i | both `34420308a1b513623f8d29d25b6a7829ccc0bace` | origin/review/document-instantiation-and-authorial-authority-i | 80/2 · 116/2 | 8 / 0 | 6 / 1 | Return the scoped Document instantiation review for authorial disposition | — | Document first · compare eight review files to accepted II, preserve unmatched decisions |
| review/document-instantiation-ii | both `bd22cccf294fb485ed98641c331a46cbf2fb86d8` | origin/review/document-instantiation-ii | 74/0 · 110/0 | 0 / 0 | 6 / 0 | Submit Document Instantiation II evidence and reciprocal Semanticate for Human Approval III | mutable-folio-spatial-fidelity-i | Retain active · play and data disposition before retirement |
| review/editor-root-independence-i | both `32c1aa975a83ef33d03d0f94687a58f2392145c4` | origin/review/editor-root-independence-i | 0/36 · 0/0 | 175 / 63 | 0 / 0 | Return Stage B Construction I for independent review and authorial play | mutable-editor-root-independence-i | Retain active · C review and four servers. Integrate only after gates |
| review/elw-refinement-a-keyboard | both `84ac856aa362c72c2f170b4713973ea757b60ec2` | origin/review/elw-refinement-a-keyboard | 384/25 · 420/25 | 111 / 15 | 9 / 8 | Record browser qualification of mature ELW keyboard correction | mutable-elw-refinement-a-keyboard | Document first · reconcile ELW A and two keyboard commits against accepted ELW and qualification |
| review/elw-refinement-b | origin `35c963bf67accc17f9d241da9db6b392fdf69c0a` | — | 214/0 · 250/0 | 0 / 0 | 7 / 0 | Submit Refinement B IMP-I-007 for independent review and Human Approval III | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| review/folio-c-native-spatial-semantics | origin `49d9d6d7b3c4566022eb32aabac62093b7f5c28c` | — | 77/0 · 113/0 | 0 / 0 | 20 / 0 | Register IMP-I-026 at the design gate and return Fidelity closure and Folio C decisions | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| review/folio-c-spatial-scry-amended | origin `aa2bb8e5b5d9172e0d97645e0f967bc4cf437146` | — | 55/0 · 91/0 | 0 / 0 | 10 / 0 | Submit IMP-I-026 direct Link for Human Approval III and DW-073 for separate disposition | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| review/folio-c-spatial-scry-ii | origin `90c3e5a8404de9e84a885d140b220bed911df29c` | — | 41/0 · 77/0 | 0 / 0 | 7 / 0 | Accept corrected IMP-I-028 and record NOMINATED independent of certainty and MI-006 order | mutable-folio-spatial-scry-ii | Retain active · play and data disposition before retirement |
| review/folio-c-spatial-scry-iii | origin `62f859c303cf8f3f6a68742f5237e3cf95b9dad0` | — | 35/0 · 71/0 | 0 / 0 | 3 / 0 | Return conditional II closure and independent III and Probability decisions | mutable-folio-c-spatial-scry-iii | Retain active · play and data disposition before retirement |
| review/folio-distribution-and-threads-i | origin `96b20c7f2946b85b0ed3b8866d84bdb512d132cf` | — | 3/0 · 39/0 | 0 / 0 | 6 / 0 | Return corrected approvals, joint publication and IMP-I-033 for independent review | — | Retain active · 57349 at integrated f2700039, verify play disposition |
| review/folio-recovery-i | origin `d75ca93380ee3caa4918a85818f52a0fc8744ab3` | — | 101/0 · 137/0 | 0 / 0 | 30 / 0 | Submit IMP-I-024 for Human Approval III with exact executable, authority and evidence pins | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| review/folio-references-i | origin `89ac7487bb35e432f6b75d6a2fe7cb82f9f93937` | — | 21/0 · 57/0 | 0 / 0 | 12 / 0 | Submit IMP-I-032 source correspondence and qualification for separate Human Approval III | mutable-folio-references-i | Retain active · play and data disposition before retirement |
| review/folio-spatial-fidelity-i | origin `d19411ce01f041ff3a241382a35a8e348620b921` | — | 82/0 · 118/0 | 0 / 0 | 16 / 0 | Return IMP-I-025 for Human Approval III with the same-byte F1 result and prior F2 scope | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| review/gloss-mode-local-references-i | both `9e9411a4197ecafdfc6d28cb9b827dc9ee6098c0` | origin/review/gloss-mode-local-references-i | 0/12 · 28/4 | 51 / 21 | 0 / 0 | Return Gloss Recovery Stage A for independent review and Human Approval III | mutable-gloss-a | Document first · four commits outside B, compare rejected product and surviving findings, retain live play |
| review/inline-entity-linking-i-requirements | origin `18dbc010ea567250b1e179eee4eb54f846121974` | — | 203/0 · 239/0 | 0 / 0 | 8 / 0 | Submit IEL I scoped implementation and qualification for independent review | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| review/native-document-loading-i-design | both `69b1f19f0fccaf4b5c6743d9817ea45d5e09f00a` | origin/review/native-document-loading-i-design | 428/0 · 464/0 | 0 / 0 | 27 / 0 | Assess Workspace restore timing on matched native loading revisions | speedy-ts-reactive | Hold · canonical dirty checkout and shared installs |
| review/pivot-articulation-i | origin `f14db354188a97ef32187b58d3b90ff91a45ea08` | — | 135/0 · 171/0 | 0 / 0 | 7 / 0 | Return Pivot for renewed Approval III with separate CARDex disposition and pinned evidence | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| review/pivot-i | origin `ab73bce530578f503fe1d386fe33299d08aa844a` | — | 141/0 · 177/0 | 0 / 0 | 12 / 0 | Submit IMP-I-020 and IMP-I-021 with pinned authority and focused evidence for Approval III | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| review/pivot-ii | origin `7b4c7143b85b8babaf9bfee7d2aceb0187c8a05e` | — | 127/0 · 163/0 | 0 / 0 | 8 / 0 | Submit IMP-I-022 for Human Approval III with exact evidence and qualification pins | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| review/pivot-iii | origin `bf43907f02baa1befe3d3e36bab3a0c329f85e1a` | — | 113/0 · 149/0 | 0 / 0 | 12 / 0 | Submit IMP-I-023 for independent Human Approval III with separate Q1 and executable pins | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| review/probability-semantics-ii | origin `5d14bbde34cf3ae292239b677750b15aa3f37151` | — | 35/0 · 71/0 | 0 / 0 | 8 / 0 | Submit IMP-I-030 single-Property decisions and reserve bulk for disposition | mutable-probability-semantics-ii | Retain active · play and data disposition before retirement |
| review/probability-semantics-iii | origin `bcff31bbc799cd058d6b0bbe7ebbc3839f94b4b8` | — | 19/0 · 55/0 | 0 / 0 | 6 / 0 | Return joint acceptance and separate Probability III and Folio References I review pins | mutable-accepted-integration | Retain active · play and data disposition before retirement |
| review/satellite-block-reconsideration-i | origin `060d1ce3aaa5f4ce6e383fcb8ae7ee6852831230` | — | 0/19 · 17/0 | 77 / 26 | 0 / 0 | Return the tested Independence Refinement I fallback for independent review | mutable-satellite-block-reconsideration-i | Retain active · in B ancestry, reconcile local build and earlier specimen after integration |
| review/satellite-block-reconsideration-i | local `a70020b2fe9a68d9807b459b5679e3ad47cb6b38` | origin/review/satellite-block-reconsideration-i [behind 4] | 0/15 · 21/0 | 65 / 25 | 0 / 0 | Return SatelliteBlock Stage A for independent review and Human Approval III | mutable-satellite-block-reconsideration-i | Retain active · in B ancestry, reconcile local build and earlier specimen after integration |
| review/satellite-independence-build-i | local `060d1ce3aaa5f4ce6e383fcb8ae7ee6852831230` | — | 0/19 · 17/0 | 77 / 26 | 0 / 0 | Return the tested Independence Refinement I fallback for independent review | mutable-satellite-independence-i | Retain active · in B ancestry, reconcile local build and earlier specimen after integration |
| review/scry-phase-iv-reviewed-mentions | origin `7dd5b67d14f2f83b7f58505f17d1734fde3999ba` | — | 156/0 · 192/0 | 0 / 0 | 10 / 0 | Submit IMP-I-019 for Human Approval III with pinned executable and qualification | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| review/semantex-convergence-i | both `f698da86d981ab13443b1f9669a622ade1ce7504` | origin/review/semantex-convergence-i | 600/0 · 636/0 | 0 / 0 | 5 / 0 | Preserve the completed generated Research replay | speedy-semantex-i | Hold · checkout, verify session, ignored files and owner release |
| review/semantex-ii-c | both `14835abe5c067633d3a5f1df9430ca47e6a899df` | origin/review/semantex-ii-c | 612/0 · 648/0 | 0 / 0 | 5 / 0 | Submit Semantex II-C Gate A architectural qualification | speedy-semantex-consolidation | Hold · checkout, verify session, ignored files and owner release |
| review/semantic-invalidation-i | origin `126c97f4cf0a260839d801c6f33814f7c7753f45` | — | 196/0 · 232/0 | 0 / 0 | 8 / 0 | Submit corrected IEL I and semantic invalidation qualification for independent review | — | Retire candidate · accepted ancestry, no attached branch checkout or open PR found, verify pins and owner |
| semantica-chrysalis | both `f2700039c2488bc857170316647d97ec886b97ee` | origin/semantica-chrysalis | 0/0 · 36/0 | 0 / 0 | 0 / 0 | Record published IMP-I-033 milestone, DW-077 and verified play retention in the reciprocal return | mutable-folio-recovery-i | Protect canonical ref and checkout |
| spike/facta-ii-checkpoint-i | origin `99ac950b30eae0b324245669950f0dd8321a50f5` | — | 175/22 · 211/22 | 114 / 34 | 4 / 13 | Submit IMP-I-015 and retain DW-066 for independent review | — | Hold · independent Facta evidence, prior local-only disposition, require exact recovery decision |
| spike/facta-ii-economy-i | origin `64908c564fa4bf55828315c49f6c89f20f831f90` | — | 175/11 · 211/11 | 76 / 21 | 4 / 9 | Submit Economy I experimental implementation disposition for independent review | — | Hold · independent Facta evidence, prior local-only disposition, require exact recovery decision |
| spike/facta-ii-economy-ii | origin `00892b3b5acc7a686b4040768b67377e3631400d` | — | 175/44 · 211/44 | 200 / 40 | 4 / 21 | Submit IMP-I-017 for review while preserving the unresolved DW-066 decisions | — | Hold · independent Facta evidence, prior local-only disposition, require exact recovery decision |
| spike/facta-ii-native-admission-i | origin `8ab3cb361ab51d4248b55565ac625c1131d2d430` | — | 175/35 · 211/35 | 150 / 37 | 4 / 17 | Submit IMP-I-016 for independent review and preserve DW-066 limitations | — | Hold · independent Facta evidence, prior local-only disposition, require exact recovery decision |
| spike/facta-ii-reconsideration-i | origin `b7f020f77acae1a4f0fee34dd5353f973b505802` | — | 175/55 · 211/55 | 219 / 42 | 7 / 26 | Record RI-Human-Review acceptance of IMP-I-018 within the isolated SQLite experiment | — | Hold · independent Facta evidence, prior local-only disposition, require exact recovery decision |
| spike/facta-ii-sexpression-graph | origin `801795979af1ab6076f57a4608ce218ed3b5b385` | — | 175/5 · 211/5 | 32 / 16 | 4 / 4 | Submit Facta II experimental disposition for independent authorial review | — | Hold · independent Facta evidence, prior local-only disposition, require exact recovery decision |
| symbolic-attributes | local `22afddf3e42ff35c34bfe40c8346f5aa0560a80e` | origin/symbolic-attributes [gone] | 1023/2 · 1059/2 | 26 / 0 | 0 / 0 | The prototype is implemented, but final validation, clean timing comparisons, and the qualification report are unfinished. No Stage 2 work has begun. | — | Hold · unique local work, verify intended upstream and owner |

## Worktrees

All paths below /Users/iianneill/Documents/GitHub. S, M, U and I count staged, unstaged, untracked and ignored porcelain entries with ignored=matching. Sizes are allocated bytes by du -sk × 1024 without following symlinks. Total includes subordinate columns and the canonical common Git directory where present. Dependencies list Chrysalis, repository root and atlas-viewer node_modules. A link is shared or indirect. A dash means path absent.

| Path | Branch or detached | HEAD | S/M/U/I | Total | Chrysalis dist | Dependencies | Listener ports |
|---|---|---|---|---:|---:|---|---|
| speedy-ts-reactive | review/native-document-loading-i-design | `69b1f19f0fccaf4b5c6743d9817ea45d5e09f00a` | 0/1/0/194 | 8937664512 | 5496832 | 86597632 / 1876639744 / 254861312 | unknown |
| mutable-accepted-integration | detached | `bcff31bbc799cd058d6b0bbe7ebbc3839f94b4b8` | 0/0/0/4 | 490270720 | 7028736 | link / link / link | 52666 |
| mutable-audit | detached | `083d72d17a093c6d55eadc866f629d03f70e6ca7` | 0/0/0/0 | 366858240 | - | - / - / - | unknown |
| mutable-builder | renaissance-builder | `083d72d17a093c6d55eadc866f629d03f70e6ca7` | 0/0/0/0 | 366858240 | - | - / - / - | unknown |
| mutable-editor-root-independence-i | review/editor-root-independence-i | `32c1aa975a83ef33d03d0f94687a58f2392145c4` | 0/0/0/4 | 201719808 | 7139328 | link / link / link | 49991, 49990, 50476, 53605 |
| mutable-elw-ii-a | experiment/semanticon-elw-ii-a | `f6296b33b1aef3e37370aa6045ffe470d7407b41` | 0/0/0/4 | 470130688 | 3907584 | link / link / link | unknown |
| mutable-elw-refinement-a-integration-i | review/cabinet-linked-text-i | `35982d14edb7c12d93a95eeb0260155ce2127caa` | 0/0/0/6 | 488120320 | 3944448 | link / link / link | unknown |
| mutable-elw-refinement-a-keyboard | review/elw-refinement-a-keyboard | `84ac856aa362c72c2f170b4713973ea757b60ec2` | 0/0/0/4 | 470216704 | 3911680 | link / link / link | unknown |
| mutable-folio-c-spatial-scry-iii | detached | `62f859c303cf8f3f6a68742f5237e3cf95b9dad0` | 0/0/0/4 | 489996288 | 6995968 | link / link / link | 64970 |
| mutable-folio-distribution-i | detached | `f2700039c2488bc857170316647d97ec886b97ee` | 0/0/0/4 | 490606592 | 7077888 | link / link / link | 57349 |
| mutable-folio-recovery-i | semantica-chrysalis | `f2700039c2488bc857170316647d97ec886b97ee` | 0/0/0/4 | 490520576 | 6991872 | link / link / link | 56920 |
| mutable-folio-references-i | detached | `89ac7487bb35e432f6b75d6a2fe7cb82f9f93937` | 0/0/0/4 | 490274816 | 7041024 | link / link / link | 52667 |
| mutable-folio-spatial-fidelity-i | review/document-instantiation-ii | `bd22cccf294fb485ed98641c331a46cbf2fb86d8` | 0/0/0/4 | 198713344 | 6975488 | link / link / link | 49290 |
| mutable-folio-spatial-scry-ii | detached | `90c3e5a8404de9e84a885d140b220bed911df29c` | 0/0/0/4 | 489955328 | 6995968 | link / link / link | 62148 |
| mutable-gloss-a | review/gloss-mode-local-references-i | `9e9411a4197ecafdfc6d28cb9b827dc9ee6098c0` | 0/0/0/4 | 491241472 | 7114752 | link / link / link | 58304 |
| mutable-probability-semantics-ii | detached | `5d14bbde34cf3ae292239b677750b15aa3f37151` | 0/0/0/4 | 490053632 | 7012352 | link / link / link | 50565 |
| mutable-qa | renaissance-qa | `083d72d17a093c6d55eadc866f629d03f70e6ca7` | 0/0/0/0 | 366858240 | - | - / - / - | unknown |
| mutable-renaissance | renaissance | `12214ec59c4f703323ae566b28ecec1244b93034` | 0/0/0/0 | 366870528 | - | - / - / - | unknown |
| mutable-satellite-block-reconsideration-i | review/satellite-block-reconsideration-i | `a70020b2fe9a68d9807b459b5679e3ad47cb6b38` | 0/0/0/4 | 200679424 | 7122944 | link / link / link | 50631 |
| mutable-satellite-independence-i | review/satellite-independence-build-i | `060d1ce3aaa5f4ce6e383fcb8ae7ee6852831230` | 0/0/0/4 | 200863744 | 7131136 | link / link / link | 58920 |
| speedy-semantex-consolidation | review/semantex-ii-c | `14835abe5c067633d3a5f1df9430ca47e6a899df` | 0/0/0/6 | 446308352 | 3440640 | link / link / link | unknown |
| speedy-semantex-i | review/semantex-convergence-i | `f698da86d981ab13443b1f9669a622ade1ce7504` | 0/0/0/6 | 447881216 | 3350528 | link / link / link | unknown |

No lock or merge, rebase, cherry-pick, revert, bisect or sequencer marker observed. The canonical checkout has one unstaged scripts/build-sqlite-foundation.mjs edit. Preserve it and ignored material. Hold each detached checkout for owner review. Keep all play checkouts active. Absence of a Node listener cannot establish idleness.

## Play and Cabinet roots

Node listeners via lsof, PID, cwd and command line. No HTTP request to a play route. Cabinet paths relative to /var/folders/q0/2ktlxrj54ygdjxkg2vx_b30r0000gn/T. No Cabinet argument means in-memory or host state unknown. Every row is keep, export only if authorised, discard only after specific confirmation. A zero allocation can coexist with files. No authored content inspected.

| Port | PID | Working tree | Cabinet | Allocated bytes |
|---|---|---|---|---:|
| 58304 | 30675 | mutable-gloss-a | gloss-a-khxo7t/Cabinet | 4096 |
| 50631 | 42840 | mutable-satellite-block-reconsideration-i | satellite-a-f5sS9r/Cabinet | 983040 |
| 58640 | 45613 | mutable-elw-refinement-a-integration-i | cabinet-linked-authorial-4EtByn/Cabinet | 0 |
| 58920 | 58688 | mutable-satellite-independence-i | satellite-a-Z8H5Bi/Cabinet | 983040 |
| 49991 | 64835 | mutable-editor-root-independence-i | — | - |
| 49990 | 64836 | mutable-editor-root-independence-i | satellite-a-YRIo1p/Cabinet | 4096 |
| 50476 | 67174 | mutable-editor-root-independence-i | — | - |
| 53605 | 71089 | mutable-editor-root-independence-i | — | - |
| 49290 | 76125 | mutable-folio-spatial-fidelity-i | document-instantiation-ii-nrpPoz/Cabinet | 0 |
| 56920 | 82614 | mutable-folio-recovery-i | folio-c-PVF7VD/Cabinet | 0 |
| 62148 | 85672 | mutable-folio-spatial-scry-ii | folio-c-06LMWL/Cabinet | 0 |
| 64970 | 88597 | mutable-folio-c-spatial-scry-iii | folio-c-mMzTG8/Cabinet | 0 |
| 50565 | 89955 | mutable-probability-semantics-ii | folio-c-LbdGE4/Cabinet | 0 |
| 52666 | 93381 | mutable-accepted-integration | folio-c-WBlbkU/Cabinet | 0 |
| 52667 | 93383 | mutable-folio-references-i | folio-c-B6QJBL/Cabinet | 0 |
| 57349 | 97193 | mutable-folio-distribution-i | folio-c-LUAln8/Cabinet | 4096 |

## Other refs

All 43 remote-tracking branch tips matched origin at inventory. origin/HEAD points at origin/main. The following are direct object IDs, including annotated tag objects. Preserve all tags and local archive refs under existing rules. Provider pull refs are observations only. These refs may independently retain history. No additional archives proposed.

~~~text
local refs/archive/confluence-i/unique/04b943e6126c11aec5987696371d8387fb4e13ee 04b943e6126c11aec5987696371d8387fb4e13ee
local refs/archive/confluence-i/unique/08ab3c948a69fd7108399d3ce69f210d08956c27 08ab3c948a69fd7108399d3ce69f210d08956c27
local refs/archive/confluence-i/unique/0e56b651579edaa4beebd44efdc594f8827788cc 0e56b651579edaa4beebd44efdc594f8827788cc
local refs/archive/confluence-i/unique/12214ec59c4f703323ae566b28ecec1244b93034 12214ec59c4f703323ae566b28ecec1244b93034
local refs/archive/confluence-i/unique/1605ab6428e7845aad1a8bf50e2a8e9fb32fcb7d 1605ab6428e7845aad1a8bf50e2a8e9fb32fcb7d
local refs/archive/confluence-i/unique/17adf17930937199088f6a8eebf1ecd6fa9912d5 17adf17930937199088f6a8eebf1ecd6fa9912d5
local refs/archive/confluence-i/unique/22afddf3e42ff35c34bfe40c8346f5aa0560a80e 22afddf3e42ff35c34bfe40c8346f5aa0560a80e
local refs/archive/confluence-i/unique/24d1f5832b5bbfac8d563c520cc7a4e39e45993a 24d1f5832b5bbfac8d563c520cc7a4e39e45993a
local refs/archive/confluence-i/unique/345410a91da67182234eaaaf89ff67ab6e26a2be 345410a91da67182234eaaaf89ff67ab6e26a2be
local refs/archive/confluence-i/unique/458884d6ae76ab476d12545fb5526087758d1d42 458884d6ae76ab476d12545fb5526087758d1d42
local refs/archive/confluence-i/unique/560835b662db88b44734d60e7eeaabbe0bb3d041 560835b662db88b44734d60e7eeaabbe0bb3d041
local refs/archive/confluence-i/unique/61dc6f8142ee45e15a782161df40ec13f9aa21e0 61dc6f8142ee45e15a782161df40ec13f9aa21e0
local refs/archive/confluence-i/unique/6906d0739c0f8141917aadb5c92b62c1f802fbbb 6906d0739c0f8141917aadb5c92b62c1f802fbbb
local refs/archive/confluence-i/unique/7b0e143d01d6568cb429a5a47f390f7bd57bbd42 7b0e143d01d6568cb429a5a47f390f7bd57bbd42
local refs/archive/confluence-i/unique/7d60354a4af87d8f0dc4bb68e50568e25dbd215e 7d60354a4af87d8f0dc4bb68e50568e25dbd215e
local refs/archive/confluence-i/unique/83c551558f6cdf9d36dfa5bd10687330af50ad41 83c551558f6cdf9d36dfa5bd10687330af50ad41
local refs/archive/confluence-i/unique/8acf042886e084da93187bf5b1dc76f4664b1813 8acf042886e084da93187bf5b1dc76f4664b1813
local refs/archive/confluence-i/unique/8fbb64ef7dcbdc827546d0dad19b68c92baf222d 8fbb64ef7dcbdc827546d0dad19b68c92baf222d
local refs/archive/confluence-i/unique/9391cd7f23f05443bfd9854261b01bcae7798499 9391cd7f23f05443bfd9854261b01bcae7798499
local refs/archive/confluence-i/unique/998b5dfd3a94d0947cab5fc0e66ebf8592acaff9 998b5dfd3a94d0947cab5fc0e66ebf8592acaff9
local refs/archive/confluence-i/unique/aab55af5e1bb7df94d1b5310fa6168bc4379500b aab55af5e1bb7df94d1b5310fa6168bc4379500b
local refs/archive/confluence-i/unique/acb5da0909e3dcdbd35f005a362bc2b7de464099 acb5da0909e3dcdbd35f005a362bc2b7de464099
local refs/archive/confluence-i/unique/ad76d57233cad568d4d65599dc9f881356775dae ad76d57233cad568d4d65599dc9f881356775dae
local refs/archive/confluence-i/unique/b6c91bbedc67e78c640a51fc1198580dccd457b9 b6c91bbedc67e78c640a51fc1198580dccd457b9
local refs/archive/confluence-i/unique/c2b84499ef1790a992a568fbe98cab9f23383a49 c2b84499ef1790a992a568fbe98cab9f23383a49
local refs/archive/confluence-i/unique/efb16167ec9e16ae7682b400adba56cf400cd07f efb16167ec9e16ae7682b400adba56cf400cd07f
local refs/archive/confluence-i/unique/f24a73fefe0dfdea4c8efab2a09aaa3da40ee5d2 f24a73fefe0dfdea4c8efab2a09aaa3da40ee5d2
local refs/archive/confluence-i/unique/f6296b33b1aef3e37370aa6045ffe470d7407b41 f6296b33b1aef3e37370aa6045ffe470d7407b41
local refs/archive/confluence-i/unreachable/1414849f8fbbdd5fca5d3c4fee94ffc83be7cc75 1414849f8fbbdd5fca5d3c4fee94ffc83be7cc75
local refs/archive/confluence-i/unreachable/254ee25d66d78a3d492bcc25c8d1b3d155da24c1 254ee25d66d78a3d492bcc25c8d1b3d155da24c1
local refs/archive/confluence-i/unreachable/29bb403ba1e9d8979c046e3be537f1ddc1c2e669 29bb403ba1e9d8979c046e3be537f1ddc1c2e669
local refs/archive/confluence-i/unreachable/343bf047af569ad95906425efef739f31e365011 343bf047af569ad95906425efef739f31e365011
local refs/archive/confluence-i/unreachable/4dbeeaf4ed232b0bc13d2470ed4d347318f71cf1 4dbeeaf4ed232b0bc13d2470ed4d347318f71cf1
local refs/archive/confluence-i/unreachable/52d66990dcd80f6c84d9d9d17a6a2587341a8c1f 52d66990dcd80f6c84d9d9d17a6a2587341a8c1f
local refs/archive/confluence-i/unreachable/5aa75f3168ace13892c9b8b320889417b2784465 5aa75f3168ace13892c9b8b320889417b2784465
local refs/archive/confluence-i/unreachable/6503d8663e9cae642b8e4874d3887780b7a178e9 6503d8663e9cae642b8e4874d3887780b7a178e9
local refs/archive/confluence-i/unreachable/76821c673220b2655a8ece6f6b48bc1f772702a5 76821c673220b2655a8ece6f6b48bc1f772702a5
local refs/archive/confluence-i/unreachable/8ea6346b563430975716f12b4c20faa08c1d2f00 8ea6346b563430975716f12b4c20faa08c1d2f00
local refs/archive/confluence-i/unreachable/c2d9b1a109b25b73e6c4d829c3e042755d02e3b6 c2d9b1a109b25b73e6c4d829c3e042755d02e3b6
local refs/archive/confluence-i/worktree/075b3b88832c13ca5d8032f57955adebf2e1fda3 075b3b88832c13ca5d8032f57955adebf2e1fda3
local refs/archive/confluence-i/worktree/083d72d17a093c6d55eadc866f629d03f70e6ca7 083d72d17a093c6d55eadc866f629d03f70e6ca7
local refs/archive/confluence-i/worktree/0e56b651579edaa4beebd44efdc594f8827788cc 0e56b651579edaa4beebd44efdc594f8827788cc
local refs/archive/confluence-i/worktree/298b8f9e44cad0fe184c1cf6148b1f311359f369 298b8f9e44cad0fe184c1cf6148b1f311359f369
local refs/archive/confluence-i/worktree/3bf7e26778a4b7c1ecda5e267e8de3b4a4329232 3bf7e26778a4b7c1ecda5e267e8de3b4a4329232
local refs/archive/confluence-i/worktree/4d437f707a867576494dd815cfb1177c1c779965 4d437f707a867576494dd815cfb1177c1c779965
local refs/archive/confluence-i/worktree/5613cff91a39534545c60eeeef02db4536e1fe2a 5613cff91a39534545c60eeeef02db4536e1fe2a
local refs/archive/confluence-i/worktree/6c5db672cf0ac91c0d554bc622f11b6c5f28107f 6c5db672cf0ac91c0d554bc622f11b6c5f28107f
local refs/archive/confluence-i/worktree/71af356301699538b813a08d7e8bd7e049f4e4f6 71af356301699538b813a08d7e8bd7e049f4e4f6
local refs/archive/confluence-i/worktree/a08eeb83f0b8febca35356c031dcbcbbea598852 a08eeb83f0b8febca35356c031dcbcbbea598852
local refs/archive/confluence-i/worktree/a1a1d63959495fc0996549399dc0fc99b44b2b87 a1a1d63959495fc0996549399dc0fc99b44b2b87
local refs/archive/confluence-i/worktree/b57342535e7424911b9f2e5289c729cbc744a135 b57342535e7424911b9f2e5289c729cbc744a135
local refs/archive/confluence-i/worktree/bba498dd1b08b49f3e79faf73358e2f9aec00779 bba498dd1b08b49f3e79faf73358e2f9aec00779
local refs/archive/confluence-i/worktree/c4b73b8e30991715c81b989bb8ab9aebfbceed1b c4b73b8e30991715c81b989bb8ab9aebfbceed1b
origin refs/pull/10/head 0093852b6363d75b1b380d885a9a5dbd722a1c81
origin refs/pull/11/head 3d427c13377d1cdabe1fd67ebda3c5c8e06f204b
origin refs/pull/12/head 14835abe5c067633d3a5f1df9430ca47e6a899df
origin refs/pull/13/head f698da86d981ab13443b1f9669a622ade1ce7504
origin refs/pull/14/head 96020cbcff3d4b3f7fad92b30181fed0c8968781
origin refs/pull/15/head 51b0eeb5e6311eaacb3777bddc387c4fbfb66d39
origin refs/pull/16/head 62a4f2a572d65464a4e0c5a1da1c6acb9d1a001f
origin refs/pull/17/head fe7f1172909672b0c754e63405e29c3451140eb1
origin refs/pull/18/head d2478644a0643e648b58ece5485f787bff3b7162
origin refs/pull/19/head e3f97214ec1b6bb1a9d330c46d5b102782e2fab2
origin refs/pull/20/head 141dc9386a9117e2b9c838a7f24236807cebad4d
origin refs/pull/21/head 13ad74aa97401c3ddcefcd1099e342db865ba043
origin refs/pull/22/head 80a125b5318b63bb79508fe2ca72ec2287765125
origin refs/pull/23/head 08ab3c948a69fd7108399d3ce69f210d08956c27
origin refs/pull/24/head c5b19e27bdba9b1154ce67c879d12f87a0ac6505
origin refs/pull/3/head e65d5a94c441e5e60b904aa532da16570943cabe
origin refs/pull/4/head ab95b63f8deed89e65f9e98e2b8e74b2f9f90865
origin refs/pull/5/head 5d39be416bf41290f224ec490d708e2f8f307546
origin refs/pull/6/head 2abaf03a817078ba6b9f6182c6bfde151d5848b6
origin refs/pull/7/head d176c10adc70ae84229d00a853ff0134dabdc2f6
origin refs/pull/8/head a3b21f7feec826c730803fdcf84e7695443c8a8d
origin refs/pull/9/head 252898348b1e6f12ecdecf8da81e588daa4227b6
both refs/tags/agent-access-i 7a429e7db309fb0079e42355a725a2b904d488ee
both refs/tags/algorithmica-refinement-i-documentary-consolidation 6d22adbcc1ca9e334dcc0a4ac93f0a1a50861059
both refs/tags/anamnesis-i-documentary-consolidation 31b66e687b66d562af319a163c366b3c2999fb08
both refs/tags/anamnesis-ii-documentary-consolidation 68cce9b25506ba616208342683c7f036fa7da8fc
both refs/tags/anamnesis-iii-documentary-consolidation c2b07647e553e518cfb18c3d312691c868df5898
both refs/tags/anamnesis-iv-documentary-consolidation 83e22ba8bae95f6a347782847aa7bc3b4add13a5
both refs/tags/annotation-dial-i 3b804a1838ed06b9292c4a8d8c9f315d75b0ccdd
both refs/tags/annotation-editing-i 92bfb733d96a202674656909859e248ffbb70462
both refs/tags/archive/confluence-i-002/audit-progress-investigation e6b4ea34223cdf0627d571a9e84a855397e49486
both refs/tags/archive/confluence-i-002/logos-i-experimental-return f6422805e2fe10b4ca4373028616e474edfee3ce
both refs/tags/archive/confluence-i-002/scry-recovery-iii-requirements 1e66c7b606b4898eac8cf1490a78ffeb47a758c7
both refs/tags/archive/confluence-i-002/semantic-failure-counterfactual e82478a2272e4d43b28c4714e08ee3f058ad73cf
both refs/tags/archive/confluence-i-002/semanticon-review-lineage 920a06ae7a0da774eedf322027a367c3fb20e602
both refs/tags/archive/confluence-i/experiment/semanticon-elw-ii 6bff5f0e265de271cd7aa2f1e711dc6d1883d814
both refs/tags/archive/confluence-i/experiment/semanticon-ii-ephemeral-cells-i 62eb92459a6197b4350b52f70bfe114fc74500de
both refs/tags/archive/confluence-i/experiment/semanticon-ii-ephemeral-cells-ii effdee82e95fa1d435707ea38af1d81bd23885dd
both refs/tags/archive/confluence-i/experiment/semanticon-ii-ephemeral-cells-iii 2bc9fbc14e169fb225500003dffa9494a2973e49
both refs/tags/archive/confluence-i/experiment/semanticon-ii-ephemeral-cells-iv e091f54d7897d610e9132afe850f7869205d7ba2
both refs/tags/archive/confluence-i/experiment/semanticon-ii-ephemeral-cells-v 946221855121cb3c2f191b4de7c53276ba3ad84f
both refs/tags/archive/confluence-i/experiment/semanticon-ii-inline-scry-i 087b9214a581e687abf0929b0fd4fdbbbe1b60e5
both refs/tags/archive/confluence-i/experiment/semanticon-ii-inline-scry-ii f30b0c5081c4019ef6dd53cc3368325d8624f851
both refs/tags/archive/confluence-i/experiment/semanticon-scry-window-i d8afec5062877f333ebe4edb4f8df5487be388b7
both refs/tags/archive/consolidation-i/animated-explainers 25b14e2d841ad0903a9d871b94f8477c6680ca0d
both refs/tags/archive/consolidation-i/cell-editing-enhancements f164fdaf47a8a99a0c426b8aa68313107b53f213
both refs/tags/archive/consolidation-i/code-syntax-highlighter be4e520f3aaa716f569fd92808522c67605aed0b
both refs/tags/archive/consolidation-i/dialectic-app 58732c62a2101f225dbc952cad25092aecb4cbf9
both refs/tags/archive/consolidation-i/feature-flag-public-hosted-version d046665f9ccceb17ef3a3f629f023a4d7b44934b
both refs/tags/archive/consolidation-i/feature/directional-lighting 75399d56adb4c9c190b1799d9197aedbd2c35ec7
both refs/tags/archive/consolidation-i/feature/threejs-flint 75399d56adb4c9c190b1799d9197aedbd2c35ec7
both refs/tags/archive/consolidation-i/folio ff8b1131180edf4e1e4ceca5d62920ad1af6ed6b
both refs/tags/archive/consolidation-i/gate-p 7b3368c45cc28928ad056702c45d5fabab872432
both refs/tags/archive/consolidation-i/ghost-blocks ff9aeb18bd7ed3871b90aa60020d00ccb31bf0b7
both refs/tags/archive/consolidation-i/main-before 5e1f1111cc0d41df0bcda65c84b6bfaff356dd79
both refs/tags/archive/consolidation-i/material-grammar 083d72d17a093c6d55eadc866f629d03f70e6ca7
both refs/tags/archive/consolidation-i/metamorphosis c7b4f0770692786f8909784b4f58038faf00cb4b
both refs/tags/archive/consolidation-i/mootable 3a78d12aed92de38bbffe9e82b365d3d6594de67
both refs/tags/archive/consolidation-i/pdf-ingestion 3a78d12aed92de38bbffe9e82b365d3d6594de67
both refs/tags/archive/consolidation-i/quill 2f65fd9c6571597661ee5f1b757fe53803423bba
both refs/tags/archive/consolidation-i/review/emergence-iii-c ab95b63f8deed89e65f9e98e2b8e74b2f9f90865
both refs/tags/archive/consolidation-i/review/emergence-iii-d1 a3b21f7feec826c730803fdcf84e7695443c8a8d
both refs/tags/archive/consolidation-i/review/emergence-iii-d2 252898348b1e6f12ecdecf8da81e588daa4227b6
both refs/tags/archive/consolidation-i/review/emergence-iii-d2-consolidation 3d427c13377d1cdabe1fd67ebda3c5c8e06f204b
both refs/tags/archive/consolidation-i/scroll-design-work 234616984271bce1892b26fd8ab85aee1507f784
both refs/tags/archive/consolidation-i/scrollspace 15b94c314977a63fc786d7291fefc604b9736996
both refs/tags/archive/consolidation-i/semantica-prototypes 7b3368c45cc28928ad056702c45d5fabab872432
both refs/tags/archive/consolidation-i/semantica/resource-service-cohesion c7b4f0770692786f8909784b4f58038faf00cb4b
both refs/tags/archive/consolidation-i/standoff-code-mirror 1417dde14a704be232060d52352fcf31bcb79bd0
both refs/tags/archive/consolidation-i/symbolic-attributes 22afddf3e42ff35c34bfe40c8346f5aa0560a80e
both refs/tags/archive/consolidation-i/tei-mutable 7cabf8444f73cafd62a27cc062aba062460437f5
both refs/tags/archive/consolidation-i/the-pivot d1a0b27af75741609b0fb0a86d33f1c7122c30b2
both refs/tags/archive/context-menu-i-pr-23 e4d1d046af84b8d470cc9ac52b3f4eaab82a0d31
both refs/tags/cabinet-linked-text-i b1ecc8d11e639cb1d3e4491af013063d51a8697b
both refs/tags/capabilities-i 4a5875f228f611453345e6b6d350c342de506840
both refs/tags/capabilities-ii 4a40f9ceb5b1333a44c8c60c106766cd4ecd5a4f
both refs/tags/cardex-standoff-i 2c9d8b1f8d22cfe1ac67da002f2c22bdd60ba6ec
both refs/tags/cell-semantics-ii ef9749bd52ca1da7e42861aea929434dee8dfb01
both refs/tags/consolidation-i 4e5eb8358046957469b1e4bd01b9e64805d885af
both refs/tags/context-menu-i d42908f414582a8fa869ad2738fb5dd546dcbefa
both refs/tags/document-caching-semantic-prefetch-i 3a32c17780844adec701da10f42484af0b52c803
both refs/tags/document-instantiation-ii d33e5bea8e1fce4594fe94a0d98e240b2bb480e7
both refs/tags/elw-refinement-a-integration-i fe65763929375b3a3cfa6a31ee12fc1760d7bdb6
both refs/tags/elw-refinement-b e8f9b7c16d6cffbdf1dccb90382737ab57953426
both refs/tags/flint-viewport-scroll-i 79572a6b013f54ea98e4c254c24026736b5acdd4
both refs/tags/folio-distribution-and-threads-i 904675ed55f8be7a24574445adf827e72fbcb0ec
both refs/tags/folio-recovery-i 80223f1f7cedcbdcf3975f19c68a13cf3731a17c
both refs/tags/folio-references-i da88a2c4682d0cbcdc463c745484f3f73ae92ca7
both refs/tags/folio-spatial-fidelity-i c985d1e5cccfb096879ec91c1eddcd4d98ac7b3c
both refs/tags/folio-spatial-scry-i bd6c82b7c543eeb5a200a9232ce99ca270abd65d
both refs/tags/folio-spatial-scry-ii 557d99d73bb6f95e5dde0b1c454fee1bdf04027f
both refs/tags/folio-spatial-scry-iii 28e356f1275aabc5fa7da4b4c1b82ce62cc49f5d
both refs/tags/identity-realignment-i 169009df09d584be1f903d7726aec72ed59cbe00
both refs/tags/identity-realignment-ii d1d9e78f3cc114a3625e639be33de8a73e6d0281
both refs/tags/inline-entity-linking-i-semantic-invalidation-i 72b0ae1bea69b38c678f5baaee9ec7ac91185c9a
both refs/tags/ler-recovery-i-live-linked-text 986d1f3cb6dfb462a0ddc8ee34e2fb2ffad56886
both refs/tags/loom-i 1ee3a8950a0f774e1f1f220a18795f4f680779d4
both refs/tags/milestone/semantic-foundations-i c4f19277f6508f6f2a08be9686c54282b611e188
both refs/tags/mutable-classic-i 935e304cbd4a89ae0d25ef128662d1f7bb74c7c5
both refs/tags/native-document-loading-i 76014de5297119fd407dc7ac4eb9e95c2d90fbeb
both refs/tags/native-index-persistence-i f63a7698e0d4fd531fcebed0e8ac657a8e84a44c
both refs/tags/ontogenesis-i-discovery 4e50b3d902485397cb987ce6656a6ec53c98a73f
both refs/tags/ontogenesis-ii 060950f2f042f6415cfeebb08279dfdc91ed36f7
both refs/tags/palette-i de3525c355997db0c20e62e3b6d50608332ac9e0
both refs/tags/persistent-inquiry-i 161762d6e250da8728be009969571bd07fe3f181
both refs/tags/pivot-i-cardex-source-navigation-i d8fa928ece31da3035ac7943c4c87d4b36fed380
both refs/tags/pivot-ii-four-perspectives 11e3811033d81d12a0e72de7e7edc859e6c52d3f
both refs/tags/pivot-iii-traits 4f7c6f788d864525956cbf34a63ef57ccfa7d3ab
both refs/tags/probability-semantics-ii 584675e6e0173034f11130352d9f40d8a713cb51
both refs/tags/probability-semantics-iii 2beb89b04315054063d1204be9c71819838110f7
local refs/tags/renaissance-reference 083d72d17a093c6d55eadc866f629d03f70e6ca7
both refs/tags/repertoire-recovery-i fed75d60e3b5ff5419f17bb0397dea49ba768013
both refs/tags/repertoire-recovery-ii 80bc22a545c6a042662b1e64b3b8e3ceea7deb3a
both refs/tags/scry-phase-iv-reviewed-mentions 2fc0d36ae3a158775c89fb06e58b68520ffd3a1a
both refs/tags/scry-recovery-i dd440fd0ad4dff7c7e48fc78c48dfdb8499ebde7
both refs/tags/scry-recovery-ii 33c29c4408b7842c1ca6fc5400ad7328eb9c6736
both refs/tags/semantic-excavation-i 77a24cfad2e21f5d97e04b49b0aa323120621b87
both refs/tags/semantic-realignment-i 9d85dc1833f8189d943740ed6b88f4a2e7e25f96
both refs/tags/semantica-representation-flow-i 7777e2f3634e0cd94ed09b7e40dad53a94591887
both refs/tags/semantica-temporal-flow-i fe22f57c4796bcd4487ba4564bee9e9b2ac63d14
both refs/tags/semantica-v0.2 02e625b3ce8cac94f94c6aa2666eb9eec1462d6d
both refs/tags/semanticate-iv 13539b57dd3228f3e8887fac656ef129dae8aef5
both refs/tags/semanticon-architectural-recovery-i 7c795c2c25452f7cc0d8f0076bb04ad3bf987412
both refs/tags/split-view-i ce94cd89aedbaffeba8e50b7e42d98d8c0ac2c5c
both refs/tags/standoff-persistence-i d47f53ecbdbb3ce39af6f266fe56790c46d6ee68
both refs/tags/transclusion-i 35a5ee69606f3a1622d8c039c4a5885ee7950992
both refs/tags/transclusion-ii dcfc75d9976a36e6bf5240e7442a2e6dbb72a96a
both refs/tags/transclusion-iii e999310b65e601c8651337e691cc4e4247e62acf
both refs/tags/viewport-i f03be4975b829be6e5d8d7535673df78ac326faf
~~~

## Glossary

[Revision](../../ontology/glossary.md#term-revision) here identifies the observed Git state. [Cabinet](../../ontology/glossary.md#concept-cabinet) is a managed local directory. A tip is the commit named by a branch at observation.
