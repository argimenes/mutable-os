# Concept 015 · The Shape of Thought

A reader follows a drawing student’s claim that practice steadies the hand. Look for the teacher’s question in the early sequence. By 00:40 it sits beside the same sentence. By 01:06 that sentence can be turned over to inspect two dated studies. At 02:09 the original exercises and the annotated lesson face one another. This is the distinction the episode teaches between the material a document contains and the arrangements through which a reader can understand it.

## Editorial and implementation notes

The notebook, teacher’s remarks and ink-bottle studies are original illustrations. The Latin motto and its two English readings come from the brief. The timed script adapts the supplied narration to this single example. The nine scene boundaries follow the brief. The episode number follows the subsequent direction to use 015. The opening recalls Concept 002 with a single shaped sentence and two ranges whose ends follow measured glyphs. The ending uses the series mark and the requested closing line.

| Moment | What the picture represents |
| --- | --- |
| Sequence and margin | A native text block can own marginal content on either side. The two illustrated notes belong to the passage and the study’s caption respectively. [Compound authoring](../../../src/block-tree/compound-authoring.ts) |
| Turn | Mutable calls the reversible object a Surface. Its two authored sides contain the claim and its evidence. The turn changes which side the reader sees. [Surface rendering](../../../src/rendering/reversible-surface.tsx) |
| Tabs and pages | The three readings are separately authored alternatives in an inline tab row. Page I encloses the assembled lesson. Page II holds the source notes. [Tab and page construction](../../../src/block-tree/compound-authoring.ts) |
| Facing leaves | A spread provides two leaves, a gutter and independent collapse and reveal controls. Optional navigation bindings connect page selection or page progress. The violet thread depicting a shared entity is an architectural possibility. The film labels it “Proposed entity link” and uses conditional narration. [Spread rendering and bindings](../../../src/rendering/spread-block.tsx) |

## Play and reproduce

1. Play `renders/015-the-shape-of-thought.mp4` from the animation workspace. The silent rough animatic preserves the early decisions about timing and block movement. The PNG scene sheet samples the finished encode.
2. Use Node 22.12.0. From `animated-explainers`, run `npm ci`, then `npm run preview` and select `015-the-shape-of-thought`. The recorded Studio soundtrack is included. All picture elements are editable SVG and React.
3. Edit the timed storyboard in `script.md`. Its rows pair absolute seconds, visible actions and the exact spoken lines. To alter where the teacher’s note lands, change the destination of `MarginNote` in `primitives.tsx`. Scrub through 00:34–00:41. The card should travel from the reading column to the passage while the evidence closes the gap. The main scene controls the camera, facing leaf, glyph assembly and captions.
4. For a voice change, install Python 3.11 with `kokoro-onnx==0.6.1`, NumPy and SoundFile, plus FFmpeg with AAC and loudnorm. Place the Kokoro v1.0 model and voice bank in one directory. Run the first command below. The generator uses the series review voice, British English Emma, at speed 1.04. All 19 cues fit at that rate. [Kokoro model and voice bank](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0)
5. Render with the commands below. The verification command needs NumPy, FFmpeg and FFprobe. It decodes picture and sound, checks every speech window, measures loudness and writes the matching WAV. For an updated rough animatic install librsvg and run the optional last command.

```sh
python episodes/015-the-shape-of-thought/voice.py /path/to/kokoro-models
npm run typecheck
npm run render -- 015-the-shape-of-thought renders/015-the-shape-of-thought.mp4 --audio-bitrate=192k
python episodes/015-the-shape-of-thought/verify.py
python episodes/015-the-shape-of-thought/animatic.py renders/015-the-shape-of-thought-animatic.mp4
```

The editable Studio entry seeks directly to any frame. For visual checks, use 00:04 for the adapting ranges, 01:05 for the edge of the turning surface, 01:31 for the interpretive reading, 02:09 for the proposed entity link, 02:17 for the collapsed leaf and 02:57 for the closing mark.

## Finished-film checks

The review file decoded through all 5,400 frames at 1080 × 1080 and 30 fps. Its default 48 kHz stereo AAC measured −16.20 LUFS integrated and −4.79 dBTP. All 19 narration windows matched the Studio track’s amplitude envelope. An independent speech transcription recovered the spoken lines, including the conditional wording of the proposed entity link. The 24-bit WAV was decoded from the review file. The frame sheet samples the finished film at phone size, including the turn, tab selection and leaf collapse.
