# Human Legibility and Preservation of Rationale

Mutable source communicates a working theory to the next developer. A qualified implementation preserves the mechanism, the reason for choosing it, the assumptions that make it correct and the guarantees its callers depend on. A developer with the repository and a debugger must be able to understand, maintain and extend it independently. Prefer clarity to brevity subject to demonstrated runtime requirements. This standard applies from Chrysalis through Mutable, including experimental hosts and qualification code.

## Writing a change

- Give each substantial module an owner and a caller. Identify which state is authoritative, which identities survive an edit and who releases subscriptions, caches and acquired resources.
- Name positions in the units used at their boundary. A scalar gap, a UTF-16 DOM selection and a page-local array index can all be numbers in the same operation. Explain where conversion rejects an invalid position.
- Make preparation, installation and first external observation visible in the source. Explain why intermediate state is safe and where failure is still reversible. Put meaningful transitions on separate debugger lines.
- Document expensive reads. Say what a cold read allocates, what a hit reuses, what invalidates it and what the worst case traverses. Use workload evidence for performance claims.
- For a surprising threshold, name its unit and classification. Record evidence for the choice or acknowledge the missing calibration. Share a policy only when both callers must preserve the same decision.
- For an extension, explain registration, authority, success and refusal, withdrawal and the lifetime of supplied handles. For a test, name the scenario and the failure its oracle distinguishes. Keep historical oracles independent.
- Scale the explanation to the decision. A clear accessor may need only its type. A comment describing a loop line by line provides little help in diagnosing a broken invariant.

## Review exercise

“Copy left and right” leaves a maintainer guessing which objects can be recreated. “Transfer materialised Cells from the surviving prefix and suffix so references held by a reader stay valid. Leave inserted slots empty until requested” supplies a falsifiable guarantee. A test can hold a Cell on either side, splice between them, compare references and count allocations.

“Use 1024 for performance” mixes two decisions. Text leaf capacity counts UTF-16 units and limits local coordinate work. The directory spread cutoff counts entries passed as arguments and bounds a JavaScript call. A reviewer should be able to change one policy without changing the other.

At qualification, ask a fresh reader to trace an ordinary edit, an exceptional path and a release using repository evidence. Record their breakpoint, observed guarantee and remaining questions. Run the affected oracle and bounded-work checks, and compare like-for-like workloads when changing performance-sensitive code. Approval requires both the trace and the evidence.
