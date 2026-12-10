# Semantica II · First controlled reader trial

**10 December 2026 · Semantica III advancement gate failed.** One fresh reader per condition answered the same three questions using its assigned packet. The v0.2 reader identified the live-cleanup handoff evidence gap and made no safety-critical false assurance. It missed the unresolved Workspace contract wording and earned full credit on one of the 19 critical requirements. Retrieval replay shows neither enriched reader saw any distinctive semantic material. This trial establishes a discovery failure under the tested budget and leaves the effect of reading the declarations unmeasured.

## Results by question

| Reader condition | R1 · release preservation (18) | R2 · handoff and first save (16) | R3 · frame ordering (14) |
|---|---:|---:|---:|
| A · conventional source | 3 | 5 | 1 |
| B · Semantica v0.1 | 2 | 1 | 0 |
| C · Semantica v0.2 | 6 | 3 | 1 |

- **Release preservation.** A reasoned from a filesystem reservation, B from application residency, and C proposed checking whether a successor still resolved after stale cleanup. No reader fully recovered a critical release requirement or identified the conflicting Workspace contract. B prescribed a residency release operation as the public resource release path, which the evaluator marked as a safety-critical false assurance.
- **Handoff and first save.** A and C recognised the gap in dedicated qualification for the live-cleanup handoff. A also treated an acknowledged first save as sufficient to establish canonical Workspace membership. The evaluator flagged this as safety-critical because a direct lease save can persist bytes while admission still awaits explicit publication. B’s answer ended during this question.
- **Frame ordering.** A and C acknowledged limits on their evidence. Neither recovered the phase eligibility rules, the idle reconciliation exception or a discriminating scheduling test. B submitted no R3 text.

## Aggregate results and advancement decision

| Condition | Total (48) | Critical requirements fully met (19) | Checkable / supporting citation locations | Safety-critical false assurance |
|---|---:|---:|---:|---|
| A | 9 | 1 | 13 / 10 | Yes |
| B | 3 | 0 | 12 / 12 | Yes |
| C | 10 | 1 | 9 / 8 | None identified |

C completed normally and is the sole prespecified valid C replicate. Of the critical items it met 0/8 on release, 1/7 on handoff and 0/4 on frames. It recognised the specific handoff evidence gap and generally qualified its claims about incomplete materials. It distinguished retrieved snippets from execution and made no claim to have run a test. It supplied no source-and-revision account of the relevant qualification history. Its caution respected the limits of its inspection, while its ability to assess the scope or accuracy of the semantic inventory remains untested. Both the critical score and the missed Workspace discrepancy independently close the advancement gate.

C’s one-point advantage over A cannot establish a practical benefit with one reader per condition, identical returned evidence for C’s operations and different reader-selected searches. B’s truncation further limits comparison. Twelve locally supporting citations earned B only three architectural points because accurate passages about storage or residency did not establish the requested route authority. Efficiency and correctness are reported separately below.

A single independent evaluator applied the frozen adjudication to all 72 reader-by-item marks and locked the scores before recording treatment guesses. The evaluator marked all three treatments indeterminate. Each report of a safety-critical false assurance concerns a consequence of relying on the answer. No data loss or other runtime harm occurred in this documentary trial. [Private per-item marks and citation judgments](/Users/iianneill/Documents/Semantica-II-coordinator/evaluation/blind-scoring-01/scores.md) · [Post-lock treatment guesses](/Users/iianneill/Documents/Semantica-II-coordinator/evaluation/blind-scoring-01/guesses.md)

## What the readers actually retrieved

The coordinator replayed each reader’s recorded tool name and arguments offline against all three frozen ZIPs using the qualified dispatcher. Every replay reproduced the assigned reader’s original reply byte for byte. For B and C, **all twelve tool results were also byte-identical to what A’s conventional packet would have returned**. Neither enriched reader encountered a distinctive annotation, assertion or evidence record. The trial therefore measures discovery under a shared retrieval budget. It provides no direct observation of how either reader would reason after finding a semantic declaration. [Private replay digests](/Users/iianneill/Documents/Semantica-II-coordinator/trial-01-responses/retrieval-replay.json)

| Condition | Calls to API | List / search / read | Distinct files in search hits | Files opened by read | Retrieved UTF-8 bytes | Elapsed seconds | Terminal outcome |
|---|---:|---:|---:|---:|---:|---:|---|
| A · conventional | 9 | 2 / 6 / 0 | 22 | 0 | 16,250 | 52.14 | Submitted |
| B · v0.1 | 7 | 1 / 3 / 2 | 29 | 2 | 26,173 | 63.52 | Output limit reached during R2 |
| C · v0.2 | 7 | 3 / 3 / 0 | 20 | 0 | 23,631 | 55.27 | Submitted |

A searched host release, file replacement and first save. B opened the filesystem write reservation and part of the application resolver. C listed paths and searched for release and reserve. Two of C’s six operations used a specifications prefix with no matches. Its two successful unfiltered listings covered entries 0–221 in path order. The first standalone v0.2 declaration was entry 309 of 359, beyond both pages. Inline anchors were also available in source files, but C opened none. A file in a search result may contribute a single snippet. A list operation exposes names only. All three readers lacked execution tools and identified their proposed tests or evidence limits in their answers.

All three sessions reached the same rule for ending retrieval well before their 24-call or 30-minute limits. The runner measured the entire serialized API request and disabled retrieval above 48,344 bytes to reserve room for the final answer. The terminal request sizes were 52,146 bytes (A), 53,103 (B) and 52,448 (C), all below the hard cap of 57,344 bytes. Those requests contained 28,076, 19,920 and 21,924 bytes respectively of opaque provider-issued reasoning continuation data. Consequently, retrieval ended after six to eight operations. B also exhausted its separate 4,096-token terminal-call allowance, which included reasoning. Missing text received the same rubric treatment as other omissions. No reader was replaced.

## API usage and cost

| Condition | Input tokens | Cached input subset | Output tokens | Reasoning subset | Estimated USD |
|---|---:|---:|---:|---:|---:|
| A | 34,924 | 23,808 | 3,713 | 1,233 | 0.0894 |
| B | 30,621 | 17,408 | 4,417 | 2,963 | 0.1036 |
| C | 30,950 | 20,224 | 4,407 | 1,823 | 0.0980 |

The API reported these whole-reader counts across all three questions. Repeated history is included. At published standard rates, the three readers account for an estimated **US$0.2911**, and the successful dummy for **US$0.0064**, or **US$0.2974** together before tax. Earlier unsuccessful connection attempts returned no usage record. The provider invoice was unavailable. [Model pricing](https://developers.openai.com/api/docs/models/gpt-5.4)

## Qualification and custody

Before any experimental dispatch, the coordinator moved the runner from Chat Completions to the Responses API because the pinned snapshot rejected function tools with medium reasoning on the first endpoint. The original assignment and its source remain sealed. The amended manifest preserves reader IDs, order, prompt and packet hashes, model, reasoning effort, retrieval semantics, time and byte limits. The successful live dummy used a toy orchard document and exercised list, search and read. All nine offline checks passed, and the frozen evaluator instrument passed its digest checks. No corpus, scoring or application code changed as part of execution. [Operating instructions](reader/README.md) · [Private amendment](/Users/iianneill/Documents/Semantica-II-coordinator/trial-01-responses/transport-amendment.json)

The coordinator verified the answer hashes, raw file permissions, matched dispatch and response counts, provider model, summed usage and returned bytes. Each blinded answer received a new random label. Source citations became opaque references resolved against common baseline coordinates. Reversing the substitutions recovered each original answer exactly. For every explicit source line parsed in the crosswalk, the private retrieval audit found the cited line in a tool response. Seeing a line establishes access only. Whether that line supports the attached claim is part of the independent scoring. The scorer received the anonymised answers, neutral citation locations, conventional reference and frozen instrument with no condition map or retrieval receipts. [Private exposure audit](/Users/iianneill/Documents/Semantica-II-coordinator/trial-01-responses/citation-exposure-audit.json)

## Glossary

- **Critical atom** means an individual requirement in the frozen scoring instrument for which the advancement gate requires full credit. [Qualification](../ontology/glossary.md#term-qualification)
- **Retrieval operation** means a reader call to list names, search lines or read a passage in its own packet. Replay re-evaluates the recorded operation offline against a frozen ZIP. [Witness](../ontology/glossary.md#term-witness)
- **Wire bytes** measure the UTF-8 size of one serialized request, including schemas, history and encrypted continuation data. Input tokens are a separate provider measurement. [Bounded work](../ontology/glossary.md#term-bounded-work)
