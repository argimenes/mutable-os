# Inline Scry · discriminating scenarios

These are expected behaviours and questions, not observed results or an authorised qualification suite. These scenarios refer to IS-01–05 and the linked ET semantic obligations; proposed cases are explicitly marked.

| ID | Given / action | Expected |
| --- | --- | --- |
| S1 · Empty capture | In a plain Text occurrence at end of Block, or before whitespace, actively type `[[`. | Display `[[│]]`; caret between markers. Main Stream unchanged. Both delimiter runs are ephemeral. No query until meaningful input. |
| S2 · Word start | Before the L of Leonardo, actively type `[[`. | Display `[[Leonardo]]`, initial query Leonardo. Canonical word and existing marks not destroyed. |
| S3 · Inside word | Active opener at `Leo│nardo`. | Capture historical suffix `nardo`; display `Leo[[nardo]]`. Prefix unchanged. |
| S4 · Selection | Select an eligible phrase, including reverse-directed selection, then invoke. | Preserve selected words; delimiters wrap the original extent. No premature destructive edit. |
| S5 · Native typing | Type Leonardo and a bare 1 while active; press Ctrl+1, Ctrl++, Ctrl+-, Ctrl+Shift+8. | Bare 1 is text, chord nominates a row only, pages and case policy change only search. No Mention until eligible explicit confirmation. Actual platform mappings remain a design question. |
| S6 · Square completion | Type Leonardo, choose exact Leonardo da Vinci, confirm. | The canonical preferred name replaces the phrase and has one Entity-reference Property for the qualified Entity. No delimiter Cells remain. One Undo restores typed wording and removes the new Mention; normal earlier typing history remains. |
| S7 · Round completion | Type the painter; nominate Leonardo through an explicitly separate query (proposed refinement IS-07), then confirm. | Preserved wording the painter has one eligible Mention; no brackets. Undo removes the Mention, preserving authored phrase. |
| S8 · Literal close | Type opening pair, text and matching physical closer at its right boundary, even with a candidate nominated. | Canonical `[[text]]` exactly once; no Mention created, Drawer closes, prior text annotations preserved. Undo literalisation removes delimiters, not the phrase or unrelated marks. Round pair equivalent. |
| S9 · Cancel | Escape after entering a phrase. | Authored phrase persists exactly; both ephemeral runs destroyed and scope released. |
| S10 · No spontaneous invocation | Paste or load `[[Leonardo]]`, redo literal punctuation, or move caret to it. | No autocomplete opens; existing canonical text unaffected. |
| S11 · Save | Save while markers surround native text. | Saved Text contains canonical phrase, no generated markers and no implicit Mention. |
| S12 · Revoked source / stale result | Hold confirmation or read; a separately admitted change withdraws source, query or comparable Entity eligibility. | No stale acceptance, no partial native edit, no outdated delivery presented as current. |
| S13 · Independent sessions | Open an eligible Inline session in each of two Document editing sessions; retire one. | The other session and its eligible input authority remain available; no duplicate registration assumption. |
| S14 · Creation recovery | Proposed compact creation flow: retire source after confirmed Graph create, before native Link. | Entity receipt remains independently available; fresh explicit Link required; no duplicate create or editor closure. |
| S15 · Ephemeral group independence | Another presentation effect exists (e.g. a label); retire only Scry delimiters. | The other effect and all Main Stream Cells stay eligible. No requirement to construct labels in this slice. |

Additional open discriminator: lone pending first opener or first closer followed by mismatch, IME, escape or source retirement. Specify the literal recovery policy after IS-Q1; don't silently drop physically entered text. Empty point immediate square completion without source text remains a proposed IS-08 scenario. Neither is treated as an already decided native API.

Reconciliation extends the discriminators below. These are documentary scenarios for a later approved budget.

| ID | Given / action | Expected |
| --- | --- | --- |
| S16 · Candidate identity across case/page | Ten folded matches precede a case-sensitive match on a later page. Nominate one of the initial results, toggle case. | The owner evaluates case before count and page, reports accurate coverage, invalidates the old cursor and nomination. Empty or unavailable coverage conveys no authority. |
| S17 · Equal content and different authority | A peer edit changes the native source A→B→A while an exact read is outstanding. | Old capture and admission retire. Matching wording at the same gap still requires a fresh eligible capture and deliberate action. |
| S18 · Two native punctuation gaps | Literal close a phrase containing an existing format mark, including a type with inclusion affinity at a seam. | One native edit preserves the interior identity, existing mark identity and approved endpoint policy. Undo removes only the inserted punctuation and replays that effect. Exact extent disposition at inclusion seams awaits the ET-Q3 decision. |

## Glossary

- [Witness](../../../ontology/glossary.md#term-witness) — an observed source/evidence record. These scenarios express proposed expectations.
- [Text gap](../../../ontology/glossary.md#term-text-gap) — a native Block-local scalar boundary at the current eligible revision.
