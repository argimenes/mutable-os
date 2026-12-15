# Loom · Acceptance and repository housekeeping

The Human Architect replied “Confirmed” on 15 December 2026, accepting Agent Access I and approving a read-only branch and preservation audit. Merge `eaa00b03be271e5ecd96873fdcc169fc299e63fc` has the exact tree of reviewed evidence `cc2f74169de6202c2c0aa5da61d27ba4bc6172f4`. The executable at `9345344e55c5cddfdcdf388961655d226ea02772` is unchanged. The accepted integration baseline and annotated `agent-access-i` target are `a0b3ec136c8098334150af2d0e4d5f1f05acf98a`. The housekeeping report is a documentary increment above that baseline. The accepted scope and preserved evidence are recorded with the milestone. [Commission](commission.smp) · [Agent Access I acceptance](../agent-access-i/acceptance.md) · [Semanticate response](review.smp)

The commissioned Loom sequence is complete within the accepted slices. DW-023 through DW-029 retain their recorded dispositions. Ovid I and Palette I await their own requirements, visual design and qualification decisions. [Loom roadmap](../../specifications/chrysalis-i/roadmap.md#loom-presentation-waypoints) · [Deferred Work Register](../../semantica/deferred.md) · [Interface roadmap](../../specifications/metamorphic-interface/roadmap.md#iii-ovid-i--the-language-of-change)

## Independent branch work

### Annotation Editing I and The Shape of Meaning

`annotation-editing-i` resolves to `c783945ce630c2f31b6ebafc1d2d18eb48fd1ebc` on main. Merge `3950e7d60898e354948efb71759bdc7394f82b74` matches reviewed tree `56fefa6a309cc80875471501307e3bb058f6d149`. The review head's changes to the files shared with executable `13a4ef3ca701dbafc3f9510d3ec647cb952f6aae` are comments and glossary links, as confirmed by source diff. The unique branch commit `f24a73fefe0dfdea4c8efab2a09aaa3da40ee5d2` changes 19 paths, all under `animated-explainers`. It adds the episode and mastered M4A and updates the series index and README. Neither the episode source nor the M4A is in main or another published branch or tag. [Annotation Editing I acceptance](../annotation-editing-i/acceptance.md) · [Production commit](https://github.com/argimenes/mutable-os/commit/f24a73fefe0dfdea4c8efab2a09aaa3da40ee5d2)

The rendered MP4, narration WAV, captions, title card, scene sheet and review ZIP are present in this workspace's ignored `animated-explainers/renders/` directory. The ZIP passed its integrity check and contains the delivered media and episode source. Its SHA-256 is `ff7f2972bd11eecf844a0239237e7bcbf62a265706d4a55e3abe3e1`. The MP4 SHA-256 is `8a53567f0db6f59b561d0a2ae1b465a6dc1fd5cc5e1d6ba81b4393da2a756d03`. The remote branch preserves the tracked production source and M4A. The rendered assets have a verified local copy only within this audit. **Keep the branch.** A separate disposition can archive the commit and the verified media package, or integrate the production changes independently and archive the renders. [Production record](https://github.com/argimenes/mutable-os/blob/f24a73fefe0dfdea4c8efab2a09aaa3da40ee5d2/animated-explainers/episodes/018-the-shape-of-meaning/production.md)

### Context Menu I and unlinked note retirement

[PR #24](https://github.com/argimenes/mutable-os/pull/24) merged at `58c5834a2888b086e8a9089ca92ef5552e536770` and is preserved by `context-menu-i`. It replaces [PR #23](https://github.com/argimenes/mutable-os/pull/23)'s stock Flint and CARDex menu behaviour with independently owned presenters and exact command-registration binding. It extends the accepted slice with formatting, URL and existing-note controls, Grid and Tab assembly. PR #23's resident provider, external `instruments/context-menu` export and composition API were earlier design choices outside PR #24's acceptance. Save As was intentionally deferred by Context Menu I and later accepted within Identity Realignment II's saved-native scope. [Context Menu I reconciliation](../context-menu-i-construction/reconciliation.md) · [Context Menu I acceptance](../context-menu-i-construction/acceptance.md) · [Save As acceptance](../identity-realignment-ii/acceptance.md)

**Unlink-then-retire remains unintegrated.** In PR #23, `requireUnlinkedNote` walks to the containing note, checks the typed live note-anchor headers, and refuses retirement when a source point still references that note. Its reported browser witness then explicitly unlinked the source point, deleted the note and exercised Undo, Redo, manual Save and reopen with the peer note and source text intact. Current Flint can still explicitly unlink, but the stock `Delete Ink Block` command refuses retirement inside a note edge even after unlink. That is the discriminating case. Coupled note retirement with surviving source points, Page or edge retirement, and combined note creation and linking retain their separate dispositions under the existing scope and DW-008 or DW-018 where applicable. [Archived guard](https://github.com/argimenes/mutable-os/blob/75a0d397d624beed43b1321e807c3f0816aefaaa/metamorphosis/chrysalis-i/extensions/ink-repertoire-commands.mts#L96-L110) · [Archived witness](https://github.com/argimenes/mutable-os/blob/08ab3c948a69fd7108399d3ce69f210d08956c27/metamorphosis/verification/context-menu-i/report.md) · [Accepted Delete guard](../../chrysalis-i/extensions/ink-repertoire-commands.mts#L194) · [Current unlink](../../chrysalis-i/mutable/providers/flint-ink-authoring.mts#L247)

**Keep the branch pending disposition.** The annotated `archive/context-menu-i-pr-23` already preserves exact head `08ab3c948a69fd7108399d3ce69f210d08956c27`, including executable `75a0d397d624beed43b1321e807c3f0816aefaaa` and its evidence. Both commits are outside main and lack patch-equivalent commits there. The focused choice is whether to commission recovery of the unlinked path against the accepted writer. The closed PR remains the source of evidence. [Prior preservation decision](../context-menu-i-construction/acceptance.md#deferred-work-and-pr-23-preservation)

## Current inventory and proposed remote prune list

The post-acceptance snapshot found **37 remote heads**, including 34 non-main tips contained in main and the two independent tips above. The remote has **56 tags**, 28 annotated and 28 lightweight. GitHub lists **0 open PRs**, **15 merged PRs** and **7 closed, unmerged PRs**. PRs #5, #6, #7 and #10 are contained in `consolidation-i` via the Semantex history. PR #9 is preserved by `archive/consolidation-i/review/emergence-iii-d2`. PR #23 is preserved as above. Fork PR #3 concerns Phext and remains identifiable at `refs/pull/3/head` (`e65d5a94c441e5e60b904aa532da16570943cabe`), outside the repository branch-cleanup list.

Checks compared exact remote refs, Git ancestry, named milestone coverage, open PR head and base refs, this checkout's linked worktrees, tracked branch URLs, GitHub branch rules, releases, Actions and deployment references. No proposed branch was checked out in the inspected worktrees. GitHub had no releases, Actions workflows or Pages site. Its 1,075 recorded deployments used commit SHAs, and the five GitHub environments declared no deployment branch policy. Deployment aliases or dependencies configured outside GitHub and other clones were outside this visibility. Confirm those before approving deletion of any listed remote ref.

### Proposed for pruning after exact-list approval

The 26 tips below are each ancestors of both the accepted main baseline and the named remote annotated tag. The table proposes remote branch refs only. The listed branch name, tip, dependencies and preservation ref need rechecking when the decision is executed.

| Remote branch | Exact reviewed tip | Additional preservation |
| --- | --- | --- |
| `docs/capabilities-i-discovery` | `5b01be3b22d2b28761bf32dd25fead2386a8b0aa` | `capabilities-i` |
| `docs/cell-semantics-i` | `3e0a1ecaf3058fa411e37557801d93201086210a` | `cell-semantics-ii` |
| `docs/context-menu-i-design` | `67589997f18a08c62c8b2ceda0e66a7f69632ec2` | `context-menu-i` |
| `docs/ontogenesis-i-discovery` | `e155963cf1a1f8a781929bcfb7d91f01efd926ce` | `ontogenesis-i-discovery` |
| `docs/semantic-excavation-i` | `141dc9386a9117e2b9c838a7f24236807cebad4d` | `semantic-excavation-i` |
| `docs/semanticate-iv` | `d2478644a0643e648b58ece5485f787bff3b7162` | `semanticate-iv` |
| `feature/capabilities-ii-typology-discovery` | `0349541caeaa61571a18f7fa6c645e5b9506edcb` | `capabilities-ii` |
| `feature/cardex-standoff-i` | `fe7f1172909672b0c754e63405e29c3451140eb1` | `cardex-standoff-i` |
| `feature/cell-semantics-ii` | `164a568112332d01486fd10590f61577393204e4` | `cell-semantics-ii` |
| `feature/context-menu-i-construction` | `c5b19e27bdba9b1154ce67c879d12f87a0ac6505` | `context-menu-i` |
| `feature/mutable-classic-i` | `61cf3e91de6e6e3fa119d21e4293378f52a8d264` | `mutable-classic-i` |
| `feature/persistent-inquiry-i` | `e3f97214ec1b6bb1a9d330c46d5b102782e2fab2` | `persistent-inquiry-i` |
| `feature/repertoire-recovery-i-masque` | `13ad74aa97401c3ddcefcd1099e342db865ba043` | `repertoire-recovery-i` |
| `feature/repertoire-recovery-ii-vincent-price` | `80a125b5318b63bb79508fe2ca72ec2287765125` | `repertoire-recovery-ii` |
| `realignment/semantic-realignment-i` | `62a4f2a572d65464a4e0c5a1da1c6acb9d1a001f` | `semantic-realignment-i` |
| `review/agent-access-i-read-side` | `cc2f74169de6202c2c0aa5da61d27ba4bc6172f4` | `agent-access-i` |
| `review/identity-realignment-i-discovery` | `a4707829889b6d270c3ff7e72e9358f28f550cab` | `identity-realignment-i` |
| `review/identity-realignment-ii` | `8f0789a7fadc14227e9ea15b60e2ac1380bfb6a4` | `identity-realignment-ii` |
| `review/loom-i-ontogenic-gateway` | `2f4829ab74b000c097dfa2b4dd093ae3eff67494` | `loom-i` |
| `review/ontogenesis-ii-independent-block` | `1e7f09f5a2700c171ab23f6cb2c5e622b4adf334` | `ontogenesis-ii` |
| `review/semantic-audit-i-a` | `51b0eeb5e6311eaacb3777bddc387c4fbfb66d39` | `semantic-realignment-i` |
| `review/split-view-i-independent-panes` | `367e19bd487b9c54940fcd6a4ac86e98901d58a7` | `split-view-i` |
| `review/transclusion-i-resident-echo` | `f49df9d47254a5e17bcb2dd8e18570dc36205e06` | `transclusion-i` |
| `review/transclusion-ii-saved-discovery` | `f3a319e129299a5777ec30402242d73482f00f6e` | `transclusion-ii` |
| `review/transclusion-iii-mounted-echo` | `7b7050c3f05a1e1b696a31454a2adb55b631455f` | `transclusion-iii` |
| `review/viewport-i-whole-block` | `f9eba376a23378f815f424de34148f275c2e5b3c` | `viewport-i` |

### Retain or investigate

| Ref | Exact observed tip | Reason |
| --- | --- | --- |
| `main` | `a0b3ec136c8098334150af2d0e4d5f1f05acf98a` at the audit baseline | Authoritative protected trunk. |
| `feature/annotation-editing-i` | `f24a73fefe0dfdea4c8efab2a09aaa3da40ee5d2` | Unique tracked episode and media source. Keep pending a separate production disposition. |
| `feature/context-menu-i` | `08ab3c948a69fd7108399d3ce69f210d08956c27` | Archived outside main. Keep while the independently qualified note path awaits disposition. |
| `docs/annotation-editing-i-design` | `541cddca6d5d80dab1711f0373c76cab90421e20` | Contained in `annotation-editing-i`. The Cell Semantics II acceptance links by branch name. Pin that link before reconsidering. [Existing link](../cell-semantics-ii/acceptance.md#character-view-acquisition-and-drawer-readiness) |
| `docs/semantic-triangulation` | `3943aac7b36c312a21c275ca4d8cc22b442d8cba` | Retained by the earlier archival decision. |
| `review/semantex-convergence-i` | `f698da86d981ab13443b1f9669a622ade1ce7504` | Retained experimental history. Checked out in a linked worktree. |
| `review/semantex-ia` | `2abaf03a817078ba6b9f6182c6bfde151d5848b6` | Retained experimental history. |
| `review/semantex-ii-c` | `14835abe5c067633d3a5f1df9430ca47e6a899df` | Retained experimental history. Checked out in a linked worktree. |
| `review/semantex-iia` | `d176c10adc70ae84229d00a853ff0134dabdc2f6` | Retained experimental history. |
| `review/semantex-iib` | `0093852b6363d75b1b380d885a9a5dbd722a1c81` | Retained experimental history. |
| `semantex-i` | `5d39be416bf41290f224ec490d708e2f8f307546` | Retained experimental history. |

The seven prior retention decisions above remain recorded under `consolidation-i`. Local-only branches and worktrees are outside the prune proposal. All historical refs and the production files were left in place. [Earlier branch archival review](../consolidation-i/acceptance.md#branch-archival-review)

## Glossary

- [Source revision](../../ontology/glossary.md#term-source-revision) — A fixed checkpoint for a finding or acceptance.
- [Qualification](../../ontology/glossary.md#term-qualification) — Evidence gathered under an approved scope to judge an obligation.
- [Standoff Property](../../ontology/glossary.md#concept-standoff-property) — An independently held mark. An Ink note association uses a point whose value identifies the note.
