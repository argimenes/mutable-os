# Mutable OS / Concepts — Semantica

## What if code could remember why?

**Production brief for Astra · 10 December 2026**  
**Format:** code-driven animated concept explainer; approximately 90 seconds, 1080 × 1080, 30 fps.  
**Episode:** use the next available Concepts number after inspecting the existing explainer catalogue.  
**Audience:** curious developers, technical collaborators and viewers unfamiliar with Semantica.  
**Objective:** make architecture-oriented programming intuitively understandable through one concrete engineering change, then reveal how the project accumulates architectural knowledge.

The video must be a concept explainer, not a product demo. Use the established Concepts visual identity and production pipeline. Keep Mutable OS attribution in the series header and understated end card; neither the narration nor the central diagrams should depend on familiarity with Mutable, its UI or a particular coding agent. Semantica is the subject, not an application interface.

## Central visual metaphor

**One changing implementation; an enduring architectural graph.**

Use a persistent lower plane of monospaced code and a lighter upper plane of named semantic objects. The upper plane is not merely a visualisation of the source: it includes intent, independently named obligations, ownership and evidence. Thin connectors bind a concept to its code realisation. When the code changes, the semantic identities remain in place; the anchors travel to their new realisations. New concepts and evidence appear only after the relevant change is introduced and checked.

Treat this as a single continuous visual argument. Avoid unrelated montage, robot imagery, generic AI imagery, dashboards and screenshots.

## Storyboard

The timings are editorial targets. Render the narration first and adjust holds and transitions to the actual audio waveform. Use no speed changes that make the narration unnatural.

### 01 · The question (00:00–00:08)

**Narration:** “We can read what software does. But where does it remember why it was built that way?”

**Visual:** The established Concepts title card dissolves into a few lines of ordinary code on a dark field. The line `claim.release(false)` comes into focus. The surrounding code falls back in contrast. A subtle question mark appears beside `false`.

**Screen text:** `What if code could remember why?`  
**Motion:** Slow push-in; a single amber accent draws attention to the Boolean. Do not suggest that source code is inherently unreadable; the point is that the wider architectural intent is not explicitly addressable here.

### 02 · Reveal the architecture (00:08–00:21)

**Narration:** “Imagine giving that knowledge an identity. A responsibility. An authority. A guarantee. Each can be named, linked to code, and examined independently.”

**Visual:** Lift a translucent semantic plane from the code. Build four typographic nodes, `Acquisition retirement`, `Route ownership`, `Stale release isolation`, and `Current release cleanup`. Link the first to the operation and the others to relevant guard and cleanup sites. The viewer should see why the graph is more than a source map: obligations are named even when they cross functions.

**Screen text:** `Responsibility · Authority · Guarantee`  
**Motion:** An exploded-layer transition, fine connecting strokes, staged reveals in synchrony with narration. Keep at most four active concepts on screen.

### 03 · Specify a change (00:21–00:34)

**Narration:** “Now describe a change in architectural terms: replace an ambiguous Boolean with explicit retirement choices. Preserve the guarantees that protect existing work.”

**Visual:** A compact Semantica fragment unfolds beside the graph. Highlight the value `RetirementDisposition`, its two alternatives, and the preservation references. Dim everything else. The graph resolves the concepts via thin traces toward the code.

**Screen text:** `Introduce. Amend. Preserve.`  
**Fragment (abridged from Translation I; label as an extract):**

```xml
<concept id="RetirementDisposition" kind="value">
  <alternative id="RetainMembership"/>
  <alternative id="RemoveMembership"/>
</concept>
<preserve refs="assertion:StaleReleaseIsolation
                assertion:CurrentReleaseCleanup"/>
```

Do not imply this extract is a complete executable program or that every preservation condition is shown.

### 04 · Translate and qualify (00:34–00:48)

**Narration:** “An AI coding agent realises the change in ordinary source code. Tests check the obligations. An obsolete acquisition must never remove its successor's reservation.”

**Visual:** `claim.release(false)` morphs into `claim.release('RetainMembership')`. The public Boolean-to-disposition mapping remains visible briefly as a separate adapter. Move the camera to an abstract route: acquisition A retires while B takes occupation; an obsolete removal request from A meets the generation guard. B's token remains in place. A new evidence card appears beside `Stale release isolation` only after the test scenario succeeds.

**Screen text:** `Translate → qualify` then `Stale release isolation`  
**Motion:** One controlled morph; coral for the rejected obsolete operation; teal for the surviving current reservation. Distinguish an attempted removal from an authorised effect. A passing test supports a scoped obligation; it does not prove every possible execution.

### 05 · Improve the architecture (00:48–01:01)

**Narration:** “The same approach can guide new features, or improve the organisation of existing ones. Keep what must work together; separate what has no reason to remain together.”

**Visual:** Pull back to reveal an acquisition component which also contains observer registration, cancellation and delivery. The three related observation nodes glow as a cluster, then move into a compact private component. A narrow line labelled `eligibility + route ID` remains. The canonical admission point does not move. A small unnecessary feature switch fades out. This abstracts Translation III without requiring viewers to know the Resource Service.

**Screen text:** `Semantic Cohesion` / `Justified Variability`  
**Motion:** Do not split the code into arbitrary equal boxes. Preserve the shared admission nexus and show why the observation cluster belongs together.

### 06 · Let knowledge accumulate (01:01–01:14)

**Narration:** “Every change can leave behind more than code. It can enrich a versioned knowledge base of concepts, relationships, obligations and evidence.”

**Visual:** Three restrained commit pulses travel along the code plane; after each, the semantic graph retains its existing nodes and adds a small number of meaningful ones. Existing links rebind rather than vanish. The evidence cards carry revision markers. A new agent arrives as a neutral cursor, not an avatar, and follows a named concept to the relevant code.

**Screen text:** `Code + architectural knowledge`  
**Motion:** The accumulated graph should look composed, not like an exploding neural network. Distinguish a requirement node from an evidence card using shape and typography, not colour alone.

### 07 · A language above languages (01:14–01:24)

**Narration:** “Semantica is an experiment in programming against architecture, rather than against a particular implementation language.”

**Visual:** The same two-alternative value node remains fixed while three small code samples change underneath: TypeScript union, Rust enum, C# enum. The upper plane does not move. Label this a portability illustration, not completed experimental evidence. Reveal `SEMANTICA` in the established serif typography.

**Screen text:** `One architectural intent. Many possible realisations.`  
**Motion:** Use short cross-fades, with the upper graph persistent. The actual Semantica pilot has targeted TypeScript; the other representations are conceptual illustrations. Do not depict Semantica as a fully automatic or formally verified compiler.

### 08 · End card (01:24–01:30)

**Narration:** “Software that evolves. Engineering knowledge that endures.”

**Visual:** Collapse the two planes into a quiet typographic end card. Understated attribution: `Mutable OS / Concepts` and `mutable.ink`. Optional small footer: `Semantica · experimental v0.2`. Hold the card for readability; source links belong in the post description rather than a tiny on-screen URL.

## Narration and production

- Follow the existing narration skill and voice pipeline. Use the established British-English narrator and consistent mastering; if the inherited voice is `bf_emma` at speed 1.0, keep it. Render the actual narration first, build scene durations from word/phrase cues, and provide an SRT or WebVTT file with accurate punctuation and timing. Target approximately 48 kHz final audio, AAC 192 kbps and −16 LUFS if those match the existing pipeline. Keep music absent or unobtrusive; no sound should compete with speech.
- Reuse the existing typographic palette, fine borders, muted pastel accents, code styling and transition primitives. Prefer cream/mint text, IBM Plex Mono or inherited mono type, teal for stable meaning, amber for change and coral for a rejected attempt. Maintain contrast and avoid relying on colour alone. Keep minimum safe margins and reserve a separate caption band so captions never obscure code or graph labels.
- Build the animation in the existing code-driven explainer framework (SVG/Canvas or its established motion library). Scene state must be seekable and deterministic for frame rendering. Use the existing export process; avoid introducing a new video framework, dependency or speculative motion system for this episode.
- Use a single visual grammar: concept = labelled node, assertion = labelled obligation, source site = anchored code, evidence = revision-marked card. Reuse objects across transitions instead of rebuilding unrelated diagrams. Limit each scene to one visual proposition.

## Qualification and acceptance

1. Inspect the historical Concepts repository before choosing the episode number, assets, voice and render commands. Preserve its visual conventions unless a demonstrated readability issue requires a small change.
2. Verify the example against the accepted Git tag `semantica-v0.2`, including the actual public/private retirement mapping and the stale-release test. The line `claim.release(false)` in the earlier implementation occurred in failed-acquisition cleanup; show the corresponding retention mapping, not removal. The XML is an abridged revision extract; title it accordingly.
3. Review the entire animation at its intended size and playback rate. Check code legibility, caption collision, line/graph continuity, timings, audio peaks, accessible colour contrast and end-card readability. Verify no UI screenshots or product feature rollcall.
4. Do not claim that Semantica has proved behavioural equivalence, defeated conventional prompting, or been successfully ported to another language. The three accepted translations establish bounded practical feasibility; the controlled reader trial failed at semantic discovery. The narration should present a research direction, not a commercial performance claim.
5. Deliver the normal project artifacts: scene source, rendered MP4, narration audio, caption file and thumbnail/title card (using the existing naming and directory conventions). Report actual duration, render settings, source links and any departures from the brief. Do not modify the Semantica implementation to produce the video.

## Source references for Astra

- [Frozen Semantica v0.2 catalogue and revision programs](https://github.com/argimenes/mutable-os/tree/semantica-v0.2/metamorphosis/semantica)
- [Translation I: explicit retirement disposition](https://github.com/argimenes/mutable-os/blob/semantica-v0.2/metamorphosis/semantica/EXPLICIT_RETIREMENT_TRANSLATION.md)
- [Translation III: semantic cohesion](https://github.com/argimenes/mutable-os/blob/semantica-v0.2/metamorphosis/semantica/RESOURCE_SERVICE_COHESION.md)
- [Controlled reader trial and its discovery limitation](https://github.com/argimenes/mutable-os/blob/semantica-v0.2/metamorphosis/semantica/SEMANTICA_II_TRIAL_01.md)

**The intended intellectual revelation:** Source code need not be the only place a project's meaning lives. An independently addressable architectural layer can survive implementation changes and become a growing resource for the next developer or coding agent.
