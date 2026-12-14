"""Master the storyboard narration and write captions on its measured clock.

The episode owns its storyboard, cue sheet and delivery names. The mixer is
shared with Concept 003. All cue positions are seconds from the first frame.
Glossary: ../../../metamorphosis/ontology/glossary.md#concept-position
"""
import argparse
import json
import re
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
from kokoro_onnx import Kokoro

HERE = Path(__file__).resolve().parent
WORKSPACE = HERE.parent.parent
sys.path.insert(0, str(HERE.parent / '003-beyond-the-hierarchy'))
from narrate import encode_studio_audio, trim_silence

RATE = 24000
FPS = 30


def read_storyboard_phrases():
    """Yield the approved text as scene IDs and caption-length phrases.

    Prefer punctuation and clause boundaries when the two-line caption budget
    demands a cut. The words and punctuation remain in manuscript order.
    """
    sections = re.split(r'^#### (S\d\dA?) · .+$', (HERE / 'storyboard.md').read_text(),
                        flags=re.M)
    for scene, section in zip(sections[1::2], sections[2::2], strict=True):
        phrases = []
        for paragraph in re.findall(r'^> (.+)$', section, re.M):
            for sentence in re.split(r'(?<=[.!?])\s+', paragraph):
                while len(sentence) > 102:
                    breaks = [m.end() for m in re.finditer(r'[,;:]\s+', sentence[:103])
                              if m.end() >= 51]
                    if not breaks:
                        breaks = [m.start() for m in re.finditer(r'\s+(?=(and|while|where|which|when|without|rather|including|even|or|with)\b)', sentence)
                                  if 55 <= m.start() <= 101]
                    cut = breaks[-1] if breaks else sentence.rindex(' ', 0, 102)
                    phrases.append(sentence[:cut].strip())
                    sentence = sentence[cut:].strip()
                phrases.append(sentence)
        yield scene, phrases


def format_subtitle_time(seconds):
    """Convert elapsed seconds to an SRT timestamp rounded to milliseconds."""
    minutes, ms = divmod(round(seconds * 1000), 60000)
    return f'{minutes // 60:02}:{minutes % 60:02}:{ms // 1000:02},{ms % 1000:03}'


def render_episode_voice(engine, ffmpeg):
    """Write frame-aligned scenes, measured subtitle spans and the Studio mix.

    Finer clip placement uses mono PCM samples. Stops between clauses are
    shorter than sentence stops. Invalid or silent synthesis halts delivery.
    """
    timeline, tracks, subtitles = [], [], []
    total_frames = 0
    for scene, phrases in read_storyboard_phrases():
        placements, cues = [], []
        offset = round(RATE * (0.85 if scene == 'S01' else 0.52))
        for phrase in phrases:
            samples, rate = engine.create(phrase, voice='bf_emma', lang='en-gb', speed=1.0)
            if rate != RATE:
                raise ValueError(f'Unexpected sample rate {rate}')
            clip = trim_silence(samples, rate)
            start = total_frames / FPS + offset / RATE
            end = start + len(clip) / RATE
            cues.append(dict(text=phrase, start=round(start, 5), end=round(end, 5)))
            subtitles.append(f'{len(subtitles) + 1}\n{format_subtitle_time(start)} --> {format_subtitle_time(end)}\n{phrase}\n')
            placements.append((offset, clip))
            pause = 0.25 if phrase.endswith(('.', '?', '!')) else 0.08
            offset += len(clip) + round(pause * RATE)
        tail = 5.2 if scene == 'S17' else (3.0 if scene == 'S10A' else 1.7)
        frames = int(np.ceil((offset / RATE + tail) * FPS))
        track = np.zeros(frames * (RATE // FPS), dtype=np.float32)
        for position, clip in placements:
            track[position:position + len(clip)] = clip
        tracks.append(track)
        timeline.append(dict(id=scene, firstFrame=total_frames, frames=frames, cues=cues))
        total_frames += frames
        print(f'{scene}: {frames / FPS:.2f} s', flush=True)
    encode_studio_audio(np.concatenate(tracks), RATE,
                        WORKSPACE / 'public/018-the-shape-of-meaning.m4a', ffmpeg)
    (HERE / 'timeline.json').write_text(json.dumps(timeline, indent=2, ensure_ascii=False) + '\n')
    renders = WORKSPACE / 'renders'
    renders.mkdir(exist_ok=True)
    (renders / '018-the-shape-of-meaning.srt').write_text('\n'.join(subtitles))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('models', type=Path)
    parser.add_argument('--ffmpeg', default='ffmpeg')
    parser.add_argument('--threads', type=int, default=3,
                        help='CPU workers used by the speech model')
    args = parser.parse_args()
    # Keep CPU workers available for proofs and other workspace tasks.
    options = ort.SessionOptions()
    options.intra_op_num_threads = args.threads
    session = ort.InferenceSession(str(args.models / 'kokoro-v1.0.onnx'), options,
                                   providers=['CPUExecutionProvider'])
    voice = Kokoro.from_session(session, str(args.models / 'voices-v1.0.bin'))
    render_episode_voice(voice, args.ffmpeg)
