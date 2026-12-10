"""Produce the speech, cue sheet and subtitles used by the episode's Studio scene.

All positions start at the beginning of the film. The mixer works in mono PCM
samples until export. The generated JSON carries seconds for the SVG timeline.
Glossary: qualification means checking an obligation against scoped evidence.
See ../../../metamorphosis/ontology/glossary.md#term-qualification.
"""
import argparse
import json
import re
import sys
from pathlib import Path

import numpy as np
from kokoro_onnx import Kokoro

HERE = Path(__file__).resolve().parent
WORKSPACE = HERE.parent.parent
sys.path.insert(0, str(HERE.parent / '003-beyond-the-hierarchy'))
from narrate import encode_studio_audio, trim_silence

# Preferred durations and quiet leads, in seconds. Reading time belongs mainly
# after the last cue so the viewer can finish inspecting each demonstration.
TARGETS = [8, 13, 16, 13, 16, 18, 12, 8]
LEADS = [0.75, 0.50, 0.42, 0.35, 0.45, 0.45, 0.45, 0.55]
RATE = 24000


def subtitle_time(seconds):
    """Format a measured position as an SRT timestamp, rounded to milliseconds."""
    mins, ms = divmod(round(seconds * 1000), 60000)
    hrs, mins = divmod(mins, 60)
    return f'{hrs:02}:{mins:02}:{ms // 1000:02},{ms % 1000:03}'


def render_episode_voice(engine, ffmpeg):
    """Synthesize each script cue once and place the measured clips on a common clock.

    Keep the natural rate. Extend a beat if its speech and minimum tail need
    more time. Quantise beat ends to video frames for exact Studio registration.
    """
    sections = re.split(r'^## \d+\. .*$', (HERE / 'script.md').read_text(), flags=re.M)[1:]
    timeline, tracks, subtitles = [], [], []
    start = 0
    for section, target, lead in zip(sections, TARGETS, LEADS, strict=True):
        phrases = re.findall(r'^- (.+)$', section, flags=re.M)
        clips = []
        for phrase in phrases:
            samples, rate = engine.create(phrase, voice='bf_emma', lang='en-gb', speed=1.0)
            if rate != RATE:
                raise ValueError(f'Unexpected sample rate {rate}')
            clips.append(trim_silence(samples, rate))
        speech = sum(map(len, clips))
        # Spend a small share of the spare reading time between phrases. An upper
        # limit keeps parts of a single sentence close enough to hear as a unit.
        remaining = target - lead - speech / RATE - 1
        gap = min(0.72, max(0.18, remaining / len(clips)))
        previous_phrase = ''
        offset = round(lead * RATE)
        cues = []
        placements = []
        for phrase, clip in zip(phrases, clips):
            if previous_phrase:
                pause = 0.16 if previous_phrase.endswith((',', ':', ';')) else gap
                offset += round(pause * RATE)
            begin = start + offset / RATE
            placements.append((offset, clip))
            offset += len(clip)
            end = start + offset / RATE
            cues.append(dict(text=phrase, start=round(begin, 5), end=round(end, 5)))
            subtitles.append(f'{len(subtitles)+1}\n{subtitle_time(begin)} --> {subtitle_time(end)}\n{phrase}\n')
            previous_phrase = phrase
        frames = int(np.ceil(max(target, offset / RATE + 0.75) * 30))
        track = np.zeros(frames * (RATE // 30), dtype=np.float32)
        for position, clip in placements:
            track[position:position+len(clip)] = clip
        tracks.append(track)
        timeline.append(dict(start=round(start, 5), frames=frames, cues=cues))
        start += frames / 30
    encode_studio_audio(np.concatenate(tracks), RATE, WORKSPACE / 'public/017-semantica.m4a', ffmpeg)
    (HERE / 'timeline.json').write_text(json.dumps(timeline, indent=2) + '\n')
    output = WORKSPACE / 'renders/017-semantica.srt'
    output.parent.mkdir(exist_ok=True)
    output.write_text('\n'.join(subtitles))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('models', type=Path)
    parser.add_argument('--ffmpeg', default='ffmpeg')
    options = parser.parse_args()
    render_episode_voice(Kokoro(str(options.models / 'kokoro-v1.0.onnx'),
                                str(options.models / 'voices-v1.0.bin')), options.ffmpeg)
