# Mutable Motion

Mutable Concepts is a series of code-authored films for Mutable OS. Episode 001 follows four annotations as they lift off one sentence and return as overlapping underlines. Episode 002 repeats one edit to show the difference between fixed positions and references to character Cells.

## Preview and render

Use the repository’s Node 22.12.0 and run these commands from the repository root.

```sh
cd animated-explainers
npm ci
npm run preview
```

Open the episode in the Studio sidebar, or use its direct route on the port printed by Studio. Press Space to play. Drag the playhead or press G and enter a frame number to inspect a cue. [Episode 001 on the default Studio port](http://localhost:3000/001-standoff-properties)

```sh
npm run typecheck
npm run render -- 001-standoff-properties renders/001-standoff-properties.mp4
```

The Episode 001 render command produces 1,050 frames of silent H.264 video at 1080 × 1080 and 30 fps. Append `--scale=0.5` for a 540-square proof. The first render downloads the matching headless browser. The CLI includes its encoder. Each episode uses this installation, and Mutable’s application build uses its own package manifest and lockfile.

## Producing another episode

Copy the episode directory, edit its metadata and storyboard, and register its scene as a composition in `index.tsx`. Its composition ID selects it in Studio and on the render command line.

| Location | Contents |
| --- | --- |
| `episodes/001-standoff-properties/` | Storyboard, delivery metadata and the scene’s range definitions, captions and timing |
| `episodes/002-when-text-changes/` | Storyboard, metadata, character model and the nine scenes |
| `shared/CellSequence.tsx` | Stable character objects, shaped opening text, Cell outlines and suffix index tables |
| `shared/TextRun.tsx` | A shaped SVG sentence and half-open character ranges measured after fonts load |
| `shared/AnnotationLayer.tsx` | A translucent plane, keyed range strokes and endpoint guides shared between the raised and flat poses |
| `shared/SeriesPlate.tsx` | Font readiness, series masthead, caption and engraved title/end card |
| `shared/motion.ts` | Frame-derived easing and caption holds |
| `theme/` and `assets/branding/` | Colour, typography and the series mark |
| `renders/` | Local videos and review frames, ignored by Git |

## Choice of tools

| Candidate | Fit for this series |
| --- | --- |
| Motion Canvas | TypeScript/JSX scene graphs, precise generator timing and a scrubbable editor suit vector diagrams. Its documented FFmpeg export runs from the editor. The Vite plugin declares Vite 4/5 support. The latest stable core package evaluated was 3.17.2 (December 2024). [Editor](https://motioncanvas.io/docs/) · [FFmpeg exporter](https://motioncanvas.io/docs/rendering/video/) |
| Remotion | Selected for its existing Studio, indexed compositions and frame-addressable CLI for H.264 and stills on macOS. React/SVG gives the preview and renderer the same shaped glyphs and vector geometry. The workspace pins the engine and CLI to the same release, 4.0.546 (November 2026). Its free and company licenses have different eligibility requirements. [Studio](https://www.remotion.dev/docs/cli/studio) · [Rendering](https://www.remotion.dev/docs/render) · [License](https://www.remotion.dev/license) |
| Standalone browser SVG | Provides the same typography and range measurements with few dependencies. A separate frame capture, encoding and preview workflow would be needed. |

The series uses the repository’s IBM Plex Mono WOFF2 and its accompanying SIL Open Font License. Source Serif 4 and IBM Plex Sans come from pinned Fontsource packages with their OFL licenses. All fonts are bundled locally. The layered mark is a vector interpretation of the supplied sheet and the wordmark is typeset. The existing repository artwork located during production represented Solid, Codex and individual Mutable applications.

## Episode 001 delivery

The local delivery includes the [master MP4](renders/001-standoff-properties.mp4), [eight-frame review sheet](renders/001-stages.png) and [full-size review frames](renders/001-stills/). A fresh checkout can regenerate the movie with the command above. To export a single full-resolution still directly from the composition, run the following command from this workspace.

```sh
npx remotion still index.tsx 001-standoff-properties renders/exploded.png --frame=660
```

The encoded master contains one H.264 video stream, 1,050 frames and a duration of 35.000 seconds. The review sheet was decoded from the MP4 and inspected at a 360-pixel frame width. On macOS, Studio was scrubbed from the exploded pose to the final underlines, back to separation and forward again. All four pairs of endpoints matched the corresponding shaped characters. The sentence retained the same baseline at all three poses. The [storyboard](episodes/001-standoff-properties/storyboard.md) records the editorial choices.

## Episode 002 delivery

From this workspace, use the same Studio and render commands. Choose `002-when-text-changes` in the sidebar. [Episode 002 on the default Studio port](http://localhost:3000/002-when-text-changes)

```sh
npm run preview
npm run render -- 002-when-text-changes renders/002-when-text-changes.mp4
```

The revised master runs for 60 seconds (1,800 frames at 1080 × 1080 and 30 fps). Start at 12 seconds for the stale numerical boundaries, 32 seconds for the same insertion with Cell references, 41 seconds for the reindexing sweep, or 47 seconds for the insertion inside “fox”. [Master MP4](renders/002-when-text-changes.mp4) · [Review sheet](renders/002-stages.png) · [Storyboard and concept notes](episodes/002-when-text-changes/storyboard.md)

The episode uses the Concept 001 fonts, palette, range strokes, captions, series plate and engraved end card. Both illustrated properties share their starting Cell. Their quotes, connectors and numerical readouts follow the episode’s character model.

## Episode 003 delivery

*Beyond the Hierarchy* follows one two-line poem from nested enclosures to crossing tracks, independent ontologies and two readings of “the sleeping sea”. Open `003-beyond-the-hierarchy` in Studio. The 75-second narrated master plays with English speech in Studio. The silent picture master, standalone narration and three signature stills are in `renders/`.

```sh
npm run render -- 003-beyond-the-hierarchy renders/003-beyond-the-hierarchy.mp4
```

[Narrated film](renders/003-beyond-the-hierarchy.mp4) · [Narration WAV](renders/003-narration.wav) · [Silent film](renders/003-beyond-the-hierarchy-silent.mp4) · [Signature stills](renders/003-stills/) · [Timed storyboard](episodes/003-beyond-the-hierarchy/storyboard.md) · [Editable scene manifest](episodes/003-beyond-the-hierarchy/scenes.json) · [Implementation and reproduction](episodes/003-beyond-the-hierarchy/implementation.md)

## Episode 004 delivery

*When characters disappear* follows one typographic annotation as text is deleted around it, inside it and at each boundary. Open `004-when-characters-disappear` in Studio. The 56-second composition includes its English narration.

```sh
npm run render -- 004-when-characters-disappear renders/004-when-characters-disappear.mp4 --audio-bitrate=192k
```

[Film](renders/004-when-characters-disappear.mp4) · [Review sheet](renders/004-stages.png) · [Storyboard and script](episodes/004-when-characters-disappear/storyboard.md) · [Implementation report](episodes/004-when-characters-disappear/implementation.md)

## Episode 005 delivery

*Beyond the contiguous range* follows the two parts of “pick up”, then a quotation that crosses a block boundary. Open `005-beyond-the-contiguous-range` in Studio. The 64-second composition includes its narration.

```sh
npm run render -- 005-beyond-the-contiguous-range renders/005-beyond-the-contiguous-range.mp4 --audio-bitrate=192k
```

[Narrated film](renders/005-beyond-the-contiguous-range.mp4) · [Review sheet](renders/005-stages.png) · [Storyboard and script](episodes/005-beyond-the-contiguous-range/storyboard.md) · [Production report](episodes/005-beyond-the-contiguous-range/implementation.md)

## Episode 006 delivery

*Where text meets the graph* opens Volume II — From Text to Knowledge. The same words, “The Emperor”, lead to Napoleon Bonaparte in one document and Augustus in another. Select `006-where-text-meets-the-graph` in Studio for the 75-second narrated composition.

```sh
npm run render -- 006-where-text-meets-the-graph renders/006-where-text-meets-the-graph.mp4 --audio-bitrate=192k
```

[Narrated film](renders/006-where-text-meets-the-graph.mp4) · [Stage sheet](renders/006-stages.png) · [Storyboard and script](episodes/006-where-text-meets-the-graph/storyboard.md) · [Production report](episodes/006-where-text-meets-the-graph/implementation.md)

## Episode 007 delivery

*Finding things through words* compares a search of entity properties with a search of annotated passages. Open `007-finding-things-through-words` in Studio for the 80-second narrated film.

```sh
npm run render -- 007-finding-things-through-words renders/007-finding-things-through-words.mp4 --audio-bitrate=192k
```

[Narrated film](renders/007-finding-things-through-words.mp4) · [Stage sheet](renders/007-stages.png) · [Storyboard and corpus](episodes/007-finding-things-through-words/storyboard.md) · [Production report](episodes/007-finding-things-through-words/implementation.md)

## Episode 008 delivery

*When annotations become queries* follows an interval test from one sentence to a five-document corpus. Choose `008-when-annotations-become-queries` in Studio for the 100-second narrated film.

```sh
npm run render -- 008-when-annotations-become-queries renders/008-when-annotations-become-queries.mp4 --audio-bitrate=192k
```

[Narrated film](renders/008-when-annotations-become-queries.mp4) · [Stage sheet](renders/008-stages.png) · [Storyboard and corpus](episodes/008-when-annotations-become-queries/storyboard.md) · [Production report](episodes/008-when-annotations-become-queries/implementation.md)

## Volume III — The Architecture of Meaning

*When a relationship is not enough* opens the volume with two illustrative sendings. The 90-second film follows each participant from the sentence into the graph and back to its source. Choose `009-when-a-relationship-is-not-enough` in Studio.

```sh
npm run render -- 009-when-a-relationship-is-not-enough renders/009-when-a-relationship-is-not-enough.mp4 --audio-bitrate=192k
```

[Narrated film](renders/009-when-a-relationship-is-not-enough.mp4) · [Stage sheet](renders/009-stages.png) · [Storyboard and narration](episodes/009-when-a-relationship-is-not-enough/storyboard.md) · [Production report](episodes/009-when-a-relationship-is-not-enough/implementation.md)

### Concept 010 · The language of characterisation

The same passage in Luca Landucci’s *Florentine Diary* can lead into a history of the Venetians, a history of Landucci’s observations, or a history of a descriptive concept. Choose `010-the-language-of-characterisation` in Studio for the 103-second narrated film.

```sh
npm run render -- 010-the-language-of-characterisation renders/010-the-language-of-characterisation.mp4 --audio-bitrate=192k
```

[Narrated film](renders/010-the-language-of-characterisation.mp4) · [Stage sheet](renders/010-stages.png) · [Storyboard and script](episodes/010-the-language-of-characterisation/storyboard.md) · [Production report](episodes/010-the-language-of-characterisation/implementation.md)

## Volume IV — From Text to Intelligence

*RAGs to Riches* follows six fictional passages from derived chunks to a question about Napoleon’s leadership. Select `011-rags-to-riches` in Studio to preview the 132-second narrated film.

```sh
npm run render -- 011-rags-to-riches renders/011-rags-to-riches.mp4 --audio-bitrate=192k
```

[Narrated film](renders/011-rags-to-riches.mp4) · [Stage sheet](renders/011-stages.png) · [Storyboard and narration](episodes/011-rags-to-riches/storyboard.md) · [Production report](episodes/011-rags-to-riches/implementation.md)

### Concept 012 · What's in a Name?

The 218-second film follows references to Lewis Carroll through a name lookup, a stationary text selection, a four-paragraph review and two inline authoring gestures. Choose `012-whats-in-a-name` in Studio.

```sh
npm run render -- 012-whats-in-a-name renders/012-whats-in-a-name.mp4 --audio-bitrate=192k
```

[Narrated film](renders/012-whats-in-a-name.mp4) · [Stage sheet](renders/012-stages.png) · [Storyboard and narration](episodes/012-whats-in-a-name/storyboard.md) · [Production report](episodes/012-whats-in-a-name/implementation.md)

### Concept 013 · A Document in Concert

The 222-second film follows one Lewis Carroll sketch through a semantic inventory, temporary illumination and three reversible passage folds. Choose `013-a-document-in-concert` in Studio.

```sh
npm run render -- 013-a-document-in-concert renders/013-a-document-in-concert.mp4 --audio-bitrate=192k
```

[Narrated film](renders/013-a-document-in-concert.mp4) · [Scene sheet](renders/013-stages.png) · [Storyboard and narration](episodes/013-a-document-in-concert/storyboard.md) · [Production notes](episodes/013-a-document-in-concert/implementation.md)

### Concept 014 · Mutability

A 1902 photograph of Brooklyn Bridge passes between a field notebook, an essay, a conversation and a short lecture. On the reverse of the lecture, its transcript becomes the starting point for another study. Select `014-mutability` in Studio for the 9:29 narrated film.

```sh
npm run render -- 014-mutability renders/014-mutability.mp4 --audio-bitrate=192k
```

[Narrated film](renders/014-mutability.mp4) · [Review package](renders/014-mutability.zip) · [Scene sheet](renders/014-stages.png) · [Timed storyboard](episodes/014-mutability/storyboard.md) · [Production and verification](episodes/014-mutability/production.md)

### Concept 015 · The Shape of Thought

One drawing notebook moves from a vertical sequence into facing pages. Follow the teacher’s question into the margin and turn the student’s claim over to compare two dated drawings. Select `015-the-shape-of-thought` in Studio.

[Narrated film](renders/015-the-shape-of-thought.mp4) · [Review package](renders/015-the-shape-of-thought.zip) · [Timed storyboard](episodes/015-the-shape-of-thought/script.md) · [Production notes](episodes/015-the-shape-of-thought/production.md)

### Concept 016 · Speculative Instruments

A reader folds two passages together, opens the evidence around Aristotle, and brings five live sources alongside an essay. At 02:38 three reading notes come into alignment. Select `016-speculative-instruments` in Studio for the 3:30 narrated film.

[Narrated film](renders/016-speculative-instruments.mp4) · [Review package](renders/016-speculative-instruments.zip) · [Scene sheet](renders/016-stages.png) · [Timed script](episodes/016-speculative-instruments/script.md) · [Production notes](episodes/016-speculative-instruments/production.md)

### Concept 017 · The Thread of Meaning

*Semantica: a language for thinking architecturally*

A background export finishes after its successor starts. Follow the gold thread from the cancellation request to the controller that accepts results and the worker that releases its resources. Open `017-semantica` in Studio for the 1:44 narrated film.

[Narrated film](renders/017-semantica.mp4) · [Captions](renders/017-semantica.srt) · [Title card](renders/017-title.png) · [Review package](renders/017-semantica.zip) · [Script](episodes/017-semantica/script.md) · [Production and sources](episodes/017-semantica/production.md)

### Concept 018 · The Shape of Meaning

*Semantica: Architectural stand-off in practice*

Follow the gold strand from architectural planning into source, tests and evidence. Two recorded defects show why the receiver's lifetime and the current focus owner matter when independent components work together. Select `018-the-shape-of-meaning` in Studio.

[Narrated film](renders/018-the-shape-of-meaning.mp4) · [Captions](renders/018-the-shape-of-meaning.srt) · [Title card](renders/018-title.png) · [Review package](renders/018-the-shape-of-meaning.zip) · [Storyboard](episodes/018-the-shape-of-meaning/storyboard.md) · [Production and sources](episodes/018-the-shape-of-meaning/production.md)

## Glossary

A [witness](../metamorphosis/ontology/glossary.md#term-witness) is an observation with a stated scope. In episode 017, each tick marks one outcome of the illustrated overlap between two exports.
