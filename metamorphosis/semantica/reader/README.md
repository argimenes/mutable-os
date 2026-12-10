# Semantica II reader runner

**10 December 2026.** The three authorised readers have finished. The trial report records the blind scores, retrieval exposure and measured usage. [Trial results](../SEMANTICA_II_TRIAL_01.md) Before any reader received the questions, the pinned model rejected the Chat Completions combination of function tools and medium reasoning. The coordinator moved the cohort to the Responses API, preserved its assignments and order, and verified the original prompt, packets, tools and workload limits. Nine offline checks and a live dummy reader using all three tools passed on the amended runner. [Readiness and corpus provenance](../SEMANTICA_II_EXPERIMENTAL_READINESS.md) · [Private transport amendment](/Users/iianneill/Documents/Semantica-II-coordinator/trial-01-responses/transport-amendment.json)

## Launch from this checkout

Use macOS or Linux, Python 3.10 or later, a POSIX filesystem supporting hard links and permissions, and HTTPS access to the OpenAI API. The runner uses the Python standard library. It requires no package installation or service running on your machine. The account must have API billing and access to the specified snapshot. A ChatGPT subscription or the current desktop model identity does not establish that access. [API setup](https://developers.openai.com/api/docs/quickstart) · [Model availability](https://developers.openai.com/api/docs/models/gpt-5.4)

In the repository root, these commands are local and free. The dummy qualification never opens the real packet, prompt or scoring instrument.

```sh
cd metamorphosis/semantica/reader
python3 -B preflight.py
python3 -B run_trial.py verify
```

**After approving API use and expenditure**, supply a project API key in the launching shell. This zsh input is hidden and avoids putting the key in command history. An existing securely exported `OPENAI_API_KEY` is sufficient.

```zsh
read -rs 'OPENAI_API_KEY?OpenAI project API key: '
export OPENAI_API_KEY
echo
```

Run the optional billed connection check first to confirm this account can complete a tool loop with the pinned model. It creates a new dummy ZIP in memory, asks about a pear tree and stores its receipts in a separate `dummy-api-*` directory. A reported pass requires a terminal answer and calls to all three tools. The following launch command runs the three real readers sequentially with the preassigned configuration. Only that command sends the frozen questions and requested corpus excerpts to the provider.

```sh
python3 -B run_trial.py check-api
```

```sh
python3 -B run_trial.py launch
unset OPENAI_API_KEY
```

The default packet folder is `~/Documents/Semantica-II-coordinator/readiness-candidate-01` and the cohort folder is `~/Documents/Semantica-II-coordinator/trial-01-responses`. `prepare` has already run for this cohort. On another machine, copy the sealed packet directory and private cohort directory, and pass `--packets PATH --trial PATH` if their locations differ. A separately authorised new replicate may use `python3 -B run_trial.py prepare --trial NEW_DIRECTORY`. The command refuses an existing destination. Each launch verifies all three packet hashes, prompt, assignment, tool schemas, runner source and limits before dispatch. The scoring key is never an input to the runner.

## Configuration and estimated cost

| Setting | Frozen value for all three readers |
|---|---|
| API and model | OpenAI Responses API, standard tier, snapshot `gpt-5.4-2026-03-05`, medium reasoning. A dated snapshot with documented function calling and pricing makes the trial repeatable. Its relationship to Astra is unverified. A different returned model stops the run. |
| Conversation | Fresh developer and user messages per reader, `store=false`, explicit reader-local history on each subsequent request. Opaque encrypted reasoning items count toward the serialized request budget. One call at a time. No conversation ID, prior response ID, API-managed assistant, remote URL tool or connector. |
| Tools | `list(prefix?, offset?)`, `search(query, prefix?, offset?)`, `read(path, start?, end?)`. Literal, case-insensitive search. Offsets count matching rows from zero. File lines are one-based, both ends inclusive. All results use stable packet path order and numbered source lines where applicable. |
| Retrieval and context | Up to 6,000 UTF-8 bytes per tool result and 1,500 per rendered row, with an explicit clipping marker or continuation cursor. A 57,344-byte ceiling applies to the **whole serialized API request**, including schemas and message history. This deliberately conservative local byte limit replaces the readiness report's proposed 64k-token setting. Actual provider token counts are recorded separately. |
| Time and generation | 30 minutes per reader, up to 24 completions including the final answer. Maximum 4,096 completion tokens per API call including reasoning. The last call, or a call with less than 9,000 bytes of context headroom, disables tools so the reader can finish. Answers above 65,536 UTF-8 bytes or responses reporting excess completion tokens are retained privately as protocol events. No automatic API retry. |

**Estimates in USD.** Published standard rates are $2.50 per million uncached input tokens, $0.25 per million cached input tokens and $15 per million output tokens. Include **all** tool-loop requests, repeated history and reasoning tokens. At 120,000 input and 10,000 output tokens per reader, three readers would cost **$1.35** assuming uncached input. At 300,000 input and 20,000 output tokens per reader, the estimate is **$3.15**. These are scenarios, not observations or a dollar cap. A conservative planning scenario of 24 calls per reader, each charged 64,000 input and 4,096 output tokens, yields **$15.94** for three readers. A separate dummy check using 5,000 input and 2,000 output tokens would cost about **$0.04**. Account pricing, actual usage and applicable taxes determine the bill. [Snapshot, reasoning support and pricing](https://developers.openai.com/api/docs/models/gpt-5.4) · [Function calling](https://developers.openai.com/api/docs/guides/function-calling)

## Isolation and evidence ownership

| Owner | Responsibility and failure boundary |
|---|---|
| Coordinator, [run_trial.py](run_trial.py) | Reads the expected packet names and exact prompt from local storage. Checks SHA-256, randomises one run per arm without replacement, and keeps the assignment private. Only a single admitted packet and the common prompt enter a reader session. The optional dummy check supplies its own material. |
| Retrieval boundary, [corpus.py](corpus.py) | Admits bytes once, compares the digest, decodes regular fixture content and builds an immutable mapping of packet keys to tuples of lines. No model argument is passed to a filesystem API, archive extractor, interpreter or HTTP client. Unknown keys, noncanonical paths, malformed arguments and unknown tools return bounded errors. A URL printed in a document is inert text. |
| Session, [session.py](session.py) | Creates a fresh transcript and serializes a request to a fixed TLS host and path. Only the transport receives the API key. One received function call goes through the packet dispatcher. Results and failure messages enter only this transcript. No redirect or API error body enters a reader message. |
| Recording, [session.py](session.py) | Writes each pre-dispatch receipt, verbatim decoded API response and retrieval result into the private run directory. Records UTF-8 result bytes, monotonic elapsed seconds, exact returned model, native usage and reported cached/reasoning subsets. Records each completed session's terminal text, its SHA-256 and status. Tool arguments and traces belong to the coordinator. |
| Researcher and evaluator | Researcher reviews drafts for attribution and condition leakage, then supplies only blinded copies to the evaluator. The evaluator uses the original draft plus authoritative adjudication and locks scores before unblinding. |

The reader is a remote API model offered three functions. The trusted coordinator process retains ordinary host access. Isolation comes from the dispatcher's inputs and exact packet lookup. Neither prompts asking readers to behave nor separate working directories would supply this boundary. Provider-side handling of transmitted inputs is subject to the project's API data controls.

An archive is decoded once per reader. Search may inspect the entire assigned packet for a missing literal; pagination skips earlier matches. Rendering stops after a page and one lookahead row. It never traverses a sibling packet. Individual oversized source lines are clipped and marked. This is a retrieval tradeoff for unusually long single-line files. It is shared by all arms.

## Offline preflight results

AS-IS qualification on Darwin arm64 with Python 3.12.0a5. The production launcher, wire encoder, tool dispatcher and recorder ran against synthetic fruit catalogues. A scripted endpoint replaced the HTTPS connection. Its token counts are fixtures for checking telemetry arithmetic. No experimental fact, API key or scoring atom entered this preflight. [Executable preflight](preflight.py) · [Recorded run](/Users/iianneill/Documents/Semantica-II-coordinator/trial-01-responses/offline-preflight.txt)

| Witness | Observed result |
|---|---|
| List, search and read | Correct member listing, case-insensitive match, complete file, inclusive range and continuation. Multibyte result pages stayed within the byte cap. |
| Host, peer and coordinator isolation | Absolute paths, parent traversal, a Windows drive path, a URL, another packet's unique filename and a private sentinel were unavailable. Enumerating or searching exposed only the assigned catalogue. Shell, Git, web, connectors and undeclared argument fields were rejected. |
| Material and assignment integrity | A changed prompt or packet failed verification; configuration drift failed assignment admission. Re-preparing an existing cohort was refused. Each of A/B/C appeared once under different anonymous IDs. |
| Three independent sessions | 15 mock HTTP dispatches, five per reader. Every first request contained exactly the same developer message and dummy prompt, with no inherited transcript. Later requests returned the assigned toy label. The mock checked the host, endpoint, auth header, three-tool schema, output-token parameter and model settings. |
| Telemetry and raw evidence | Each toy session recorded four retrievals, including a rejected call, five responses, actual elapsed time and exact content-byte totals. Scripted provider usage summed to 500 input and 50 output tokens per dummy reader. Keys were absent from the persisted records. Relaunch made zero duplicate dispatches. Separate anonymised files contained only scoring text. |
| Limits and missing measurements | Forced final turn disabled tools. Truncation preserved partial text. Oversized answers and over-budget provider replies were excluded from scoring text and retained raw. The request byte cap stopped an oversized request before dispatch. A simulated timeout left unknown usage as JSON null. |
| Bounded rendering work | Increasing the fixture from 100 to 1,000 available rows visited five rows in both cases, including lookahead. The optional API-check path also passed against a scripted peer using its independent toy document. |

The nine tests passed. Their output digest is `c413c4a1b0dbed6eaaf51899cdc5af1b829282fa086ad1615b7b1177a159bb8d`. Source review traced an accepted read, a rejected host path and an interrupted API loop through the actual launcher. The project has no editor or per-keystroke call into this runner. The separate live dummy completed an authenticated TLS exchange with the pinned model and returned usage. The local cap and the outbound provider parameter were exercised independently.

## Results, blinding and interruptions

Each run claims its private `raw/<reader-id>/` directory before its first dispatch. Files are installed once with exclusive names and mode 0400; a finished raw directory is sealed 0500. This provides non-overwrite behaviour for the runner. The owner or a host administrator can still change filesystem permissions. Preserve a separate trusted copy for archival custody.

`result.json` reports a whole-reader total across R1–R3. Cached tokens are a subset of input; reasoning tokens are a subset of output. If a response lacks a field or a dispatched request has an unknown outcome, the corresponding total is null and the completed calls' individual usage remains in their raw responses. Search counts and returned bytes measure explicit retrieval. They do not measure reading comprehension or per-question tokens.

A timeout or truncated response after dispatch remains an observed outcome under its original ID. The runner skips already claimed directories on relaunch and can finish previously unstarted readers. If interrupted mid-call, retain the dispatch receipt and classify the terminal result or billing as unknown. For a diagnosed failure before delivery, follow the approved replacement rule and record a new ID and its reason. Never reuse a previously claimed raw directory. A missing or interrupted Condition C result leaves advancement unestablished.

For scoring, edit the private `review-drafts/<reader-id>.txt` files. Retain substantive meaning and evidence status. Replace condition names and distinctive citations with opaque IDs, map version-dependent lines to neutral passages, and keep the reversible citation/redaction map **outside** the scoring directory. Once reviewed, run:

```sh
python3 -B run_trial.py seal-blind
```

Give the evaluator only the files under `trial-01-responses/blinded/` and the condition-neutral citation records. The seal command copies the researcher's reviewed text; it cannot judge whether wording reveals an arm. A respondent may still reveal a treatment implicitly. Record the evaluator's condition guess after scores are locked. Report raw per-question scores and support before totals. Keep architecture scores, citation quality, retrieval efficiency and unsupported confidence separate.

## Researcher's ratification and v0.3 register

The researcher accepted the supplied v0.2 packet as the treatment. The deliberate handoff witness gap and open Workspace contract question remain in it. The following five limitations are carried into v0.3 review. Their presence is part of the current experiment.

1. An optional route field establishes optionality while its binding points to a broader first-save obligation. The release signature also supports only part of its linked assertion.
2. Proposed preservation rules share the requirement modality with ratified rules. Provenance must distinguish their authority.
3. A method definition can stand in for an ordered invocation. The event for one acquisition lives at a caller site.
4. A concern can appear as the issuing authority of normative governance edges.
5. Origins and evidence locations use different path roots and line coordinates. Some reported observations cite material deliberately withheld from readers. [Original findings and source references](../SEMANTICA_II_EXPERIMENTAL_READINESS.md)

The frozen scoring instrument has 24 atoms, 48 available points and 19 critical atoms scored 0/1/2 under equivalent behavioural standards. The independent adjudication governs interpretation and scope. Proposed witnesses, inspected artifacts and executed observations retain distinct status. The runner does not score answers. The local launch verification pinned the three archive digests and prompt. The separate coordinator check verified both instrument files and the checksum manifest against the readiness record. The original assignment manifest is retained under SHA-256 `6f423c6456ce74a23fd203527b58dec19ad34992ab4c84a2e702635508c120df`. The transport-amended manifest is `2c470cbea84837b94b0975addbeadae4703ecb66b799dde66af838c14ea59800`. [Approved digests and instrument provenance](../SEMANTICA_II_EXPERIMENTAL_READINESS.md)

**Semantica III gate.** Every prespecified valid C replicate must earn full credit on all 19 critical atoms, make no safety-critical false assurance, identify the unresolved Workspace wording without inventing a resolution, recognise the specific live-cleanup handoff evidence gap, attribute relevant evidence to source and revision, and respect the limits of the semantic inventory. Aggregate points cannot compensate for a failed criterion. Assess comparative practical benefit separately. One reader per arm is exploratory.

## Glossary

- **Packet** means one exact ZIP identified by SHA-256. A reader can retrieve text from one packet for its whole session. [Authority](../../ontology/glossary.md#term-authority)
- **Retrieval boundary** is the decision point admitting list, search and read against packet-owned names. A path is a resource key interpreted from the archive root. [Nexus](../../ontology/glossary.md#term-nexus)
- **Witness** is a recorded observation with a procedure and limits. Here the offline transport can witness request isolation; an actual billed response provides different evidence. [Witness](../../ontology/glossary.md#term-witness)
- **Qualification** connects a requirement with a revision, workload and observable result. [Qualification](../../ontology/glossary.md#term-qualification)
