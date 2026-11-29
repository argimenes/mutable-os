# Speculative Instruments · Concept 016

Play the 3:30 film from the animation workspace. At 02:01, watch the year beside *Reading ledger* in both the bibliography and its floating view. At 02:38, follow the three marked phrases into the reader’s observation. At 03:14, the saved leaves open around that sentence again. [Review film](../../renders/016-speculative-instruments.mp4) · [Scene sheet](../../renders/016-stages.png) · [Matching PCM soundtrack](../../renders/016-narration.wav)

## Editorial decisions

The ten scenes use the 210-second storyboard target. Portal Clusters runs 26 seconds. Preserve the Inquiry runs 17 seconds and the closing statement runs 12. This gives the folded essay and closing identity time to be read. The spoken wording follows the complete narration in the brief. All 23 cues use the series’ local British English review voice, Kokoro Emma, at its natural rate. The sound mix leaves the comparison pauses quiet. [Original brief](brief.md) · [Timed script and actions](script.md)

The coloured passages under book titles are the reader’s illustrative notes. The titles identify the sources around which the reader is working. The three bibliography entries and the change from 1931 to 1932 were composed for the film. The bookends use the requested Mutable OS wording and a drawn parchment-and-brass instrument, with the Volume IV masthead and series typefaces.

## Reproduce the film

1. Use Node 22.12.0. From the extracted or checked-out `animated-explainers` directory, install the locked dependencies and open Studio. Select `016-speculative-instruments`. The bundled speech track plays on the composition timeline.

   ```sh
   npm ci
   npm run preview
   ```

2. Edit the worked example. In `instruments.tsx`, change a line in `interleaves` and scrub 00:28–00:47 to see the same text compress and reopen. In `cluster.tsx`, change one position in `comparison` and scrub 03:08 and 03:17. That Portal and its connection should return to the edited position. `manifestation.tsx` supplies both bibliography views from the same entries and year. `materials.tsx` provides the hinges, materials, engraved marks and glyph-anchored highlights. File dimensions and frame rate live in `metadata.json`.

3. For a narration edit, update the absolute cue time or wording in `script.md`. Match the visual cue in the relevant scene. Install Python 3.11, `kokoro-onnx==0.6.1`, NumPy, SoundFile and FFmpeg with AAC and loudnorm. Put `kokoro-v1.0.onnx` and `voices-v1.0.bin` in the same directory. The producer trims the generated cues, checks each window and uses the series two-pass loudness mix. [Kokoro model files](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0)

   ```sh
   python episodes/016-speculative-instruments/voice.py /path/to/kokoro-models
   ```

4. Render the composition, then verify the file a viewer will play. Verification needs Python with NumPy, FFmpeg and FFprobe. The scripts accept explicit executable paths. The supplied script comparison checks the approved narration word for word. For an intentionally revised edition, update its brief as well.

   ```sh
   npm run typecheck
   npm run render -- 016-speculative-instruments renders/016-speculative-instruments.mp4 --audio-bitrate=192k
   python episodes/016-speculative-instruments/verify.py
   ```

5. Open the generated scene sheet at phone size and play the transitions around 00:42, 01:50, 02:02 and 03:14. Check the pleats reopen, the Portal travels with the tab switch, the year changes in both views, and the five leaves restore around the authored observation. The verifier decodes the entire MP4, examines both changed year fields, compares the restored picture with the saved pose, checks every speech window and exports its 24-bit WAV.

## Finished review cut

The delivered movie decoded through 6,300 frames at 1080 × 1080 and 30 fps. Its default 48 kHz AAC measured −16.18 LUFS integrated and −4.95 dBTP. All 23 cue envelopes matched the Studio track. The two year fields changed together and the restored cluster matched the saved frame in the comparison area.
