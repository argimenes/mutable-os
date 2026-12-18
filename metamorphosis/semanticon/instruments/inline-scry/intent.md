# Inline Scry · intent

Status: joint-review draft, Sophia transcription/formalisation of Iian's conversation. Specific human directions below refine Astra's [Phase III requirements](https://github.com/argimenes/mutable-os/blob/c2b84499ef1790a992a568fbe98cab9f23383a49/metamorphosis/verification/scry-recovery-iii/requirements.md); unmarked implementation decisions are not approved. No runtime construction or test budget is granted.

## Authorial expression

Iian's original Algorithmica (verbatim):

> INJECT-ENTITY-REFERENCE(e: EntityJson): deletes the text typed between the brackets; replaces it with the Entity.Name; turns that e.Name text into an entity-reference annotation linked to e.GUID

The qualified identity and native transaction interpretation are in [behaviour](behaviour.alg.md). The full Scry Workstation and Inline Scry are distinct presentations sharing underlying search, filtering, linking and creation capabilities. They belong to a Document editing session, not uniquely to Flint; Flint can orchestrate multiple sessions.

REQUIRE [IS-01] Recognise active authorial typing of `[[` (and the historical round variant `((`). Never activate by scanning stored text, restoration, paste, history replay or rendering. Before a space or end of the TextBlock, show generated closing markers adjacent to the typed opening pair with caret between. Immediately before a word, wrap that word and use it as the initial query. Inside a word preserve the historical suffix behaviour. A selected eligible range is wrapped without deleting its words. Delimiter Cells are [ephemeral](../../editor/ephemeral-text-stream/intent.md), not part of canonical phrase text.

REQUIRE [IS-02] The user types the query phrase into the Main Stream; the compact candidate Drawer appears beside the invoked text. Provide roughly ten results per page, numbered 1–9 and 0 for the tenth. Register the relevant keyboard and pointer interests with the existing scoped Input Mode orchestration. Up/Down navigate, Escape cancels, Enter confirms, Ctrl+number nominates, Ctrl++ and Ctrl+- page, Ctrl+Shift+8 toggles case sensitivity. Unclaimed ordinary editor input remains native. No bare numeric shortcut may steal characters from the phrase. A keyboard nomination is not a link. Expose pointer nomination and explicit confirmation. Use the existing provider registration lifetime, not per-component duplicate registrations.

REQUIRE [IS-03] Square completion injects the Entity's canonical preferred name, annotated with its qualified Entity reference. Round completion links existing wording unchanged. Both require the deliberately nominated eligible Entity, checked against the actual captured source and existing authority; one authorial History entry for the completion. Escape removes both ephemeral marker runs and preserves Main Stream words. Typing normal text remains normal native authorial editing and ordinary History.

REQUIRE [IS-04] **Literal close.** Typing the matching physical closing pair at the intended right boundary means preserve the whole bracketed text verbatim and close the autocomplete, not link an Entity. Explicitly materialise the opening and closing delimiters as Main Stream punctuation without duplicating the generated glyphs, preserving the intervening words and existing annotations. A typed closer elsewhere remains ordinary input unless the established input context proves this particular closing intention. No implicit link even if a candidate is nominated.

REQUIRE [IS-05] No hidden authorial or Graph effect on dismissal or Save. Independent pending creation receipts follow their established authority and survival rules. A successful creation is not evidence of successful Document linking. Retiring an Instrument does not retire its receiving Application or Document editor.

## Candidate elaborations — for disposition

PROPOSE [IS-06] A locally pending first marker enables matching the second without deleting a selection or polluting ordinary authorial History. Nonmatching or abandoned literal input must not be lost. Exact handling of incomplete opener, incomplete closer, composition, escaped punctuation, source withdrawal and outside-focus transition is to be reconciled with native authority rather than guessed.

PROPOSE [IS-07] Start with a compact Cabinet page (Name-or-alias, Contains, case-insensitive default), honest continuation, actual matched form and enough disambiguation. Optional independent query permits linking “he” to “Leonardo” without editing “he”; the Workstation retains richer controls. Create Entity on explicit demand via the existing narrow creation capability; use explicit Create and Link and retain the independent receipt. Prefer small unobtrusive controls, not a miniature Workstation. Do not steal a bare plus from normal text.

PROPOSE [IS-08] Permit square completion at an empty point after an independently entered query, where the owner can atomically insert the preferred name and annotate it. Round linking needs nonempty source wording. This is a possible scope addition, not a claim that the present native API supports it or that it has been approved.

QUESTION(Astra) [IS-Q1] Establish the fresh committed-input hook and stable capture/renewal path. Recover historical wrap semantics but not the historical all-ephemeral query draft or suspended shared History. How are pending literal symbols safely retained on mismatch, close, Save, IME, withdrawal or outside movement?

QUESTION(Astra) [IS-Q2] Locate the existing native ReplaceAndAnnotate, typed Link, qualified search, exact recheck and receipt paths. Identify only real gaps for empty source insertion and noncontiguous literal punctuation. Can these be solved with current owner operations? See [ET-Q3](../../editor/ephemeral-text-stream/intent.md).

QUESTION(Astra) [IS-Q3] Can the canonical search owner support case-sensitive Name/Alias matching before count/order/page selection? Preserve accurate coverage, not a page-local postfilter. Investigate keyboard mapping for the nominated Ctrl chords and actual platform/IME precedence, not raw global interception.

QUESTION(Sophia) [IS-Q4] Which independent-query/creation affordances, default highlighting behaviour, empty-point completion and incomplete closer policy should Iian confirm for the first compact slice after Astra's source findings? A proposed default highlight must not silently confer nomination.

QUESTION(Astra) [IS-Q5] Establish which common contracts can be reused without dependence on a mounted Workstation or CARDex. If a new caller needs a grant, report it rather than assuming inheritance. Specify the appropriate Document editing session scope and production Flint witness, not a Flint-only capability.

## Semantic delta to the outstanding Phase III requirements review

Preserve the two wording outcomes, explicit confirmation, detached canonical reads, independent creation receipts, native phrase History and edition/authority checks. Refine capture to include historical inside-word suffix and add the explicit reusable ephemeral Cell model and key repertoire. Supersede the proposal to interpret a matching physical closer as Entity confirmation: it is a literal-punctuation action. Do not adopt historical draft text or History suspension. Reconcile remaining proposals/questions before Human Approval I is recorded for the whole slice.

[Candidate contract](contract.xml) · [Algorithmica](behaviour.alg.md) · [Semantex specimen](presentation.stx) · [Scenarios](scenarios.md). Historical repertoire remains governed by Functional Repertoire Continuity; deferred work remains in the existing register.
