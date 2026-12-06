# Investigation programme after Phase I review

**Historical Phase I proposal.** Phase II has since investigated identity, coordinates, synchronisation and hosting. The current proposed sequence follows the [Phase II report](phase-reports/PHASE_02_IDENTITY_OWNERSHIP_AND_ONTOLOGY_REPORT.md#phase-iii).

Each step is a proposed specification pass, subject to human direction. The outputs are contracts and reviewable examples. A benchmark proposal requires its own later authorisation to execute.

| Order | Investigation | Reviewable output and exit condition |
|---|---|---|
| 1 | Identity, ownership and persistence vocabulary | One fixture traced from Document and shared Block through two placements, two apps, save, reopen, clone and unresolved reference. Mark every owner, durable ID, location hint and lost session value. Resolve Q1 or list bounded exceptions. |
| 2 | Character, position and property semantics | Side-by-side wire, logical, SDK and DOM coordinates; replacement, deletion, split, merge, move, paste, undo, multi-range and Ghost examples. Include unknown, linked and cross-block properties. Confirm rules for Q4–Q5 before proposing storage. |
| 3 | Desktop, application and input ownership | State diagrams for launch/close/restore and handoff, precedence table and sequence traces for native, CodeMirror, Quill, modal and pointer input. Document browser and accessibility gaps for Q2–Q3. |
| 4 | Geometry, rendering and scheduling | An occurrence validity contract and read/write schedule, with counterexamples for reflow and bidi. Specify metrics for passive/hidden/read-only projections and memory. Submit Q6 and experiment designs for review. |
| 5 | Authored knowledge, interchange and recovery | Trace live versus saved mentions, Claim evidence, stale save, missing resource, copy/export and history restore. Specify failure outcomes and authority at each boundary for Q7–Q8. |
| 6 | Material Grammar and extension | Test candidate operations on a spread, Stack, Ghost, Portal, Envelope and Dossier. Derive the smallest earned contribution ports from two callers each. Review Q9–Q10 and application-specific exceptions. |
| 7 | Verification and architectural approval | Fill missing deployment, security and accessibility lenses. Review source compatibility, bounded-work criteria, failure scenarios and remaining experimental questions. Record human decisions per contract before any implementation plan. |

**Recommended next phase for review:** step 1 with the coordinate specimen from step 2 as a dependency probe. It can answer which identities must survive before anyone chooses a storage engine, editor framework or universal gateway. [Open questions](open-questions.md) · [Matrix](specification-matrix.md)
