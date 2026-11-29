"""Generate the timed Studio audio from script.md using the series voice and mix."""
import argparse
import re
import sys
from pathlib import Path
import numpy as np
from kokoro_onnx import Kokoro

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / '003-beyond-the-hierarchy'))
from narrate import trim_silence, encode_studio_audio

p = argparse.ArgumentParser()
p.add_argument('models', type=Path)
p.add_argument('--ffmpeg', default='ffmpeg')
args = p.parse_args()
engine = Kokoro(str(args.models/'kokoro-v1.0.onnx'), str(args.models/'voices-v1.0.bin'))
rows = [(float(start), words) for start, words in re.findall(r'^- ([\d.]+) \| .*? \| (.+)$', (here/'script.md').read_text(), re.M)]
rate = 24000
track = np.zeros(180 * rate, np.float32)
for index, (start, words) in enumerate(rows):
    end = rows[index+1][0] if index+1 < len(rows) else 180
    speed = 1.04
    for attempt in range(4):
        audio, sr = engine.create(words, voice='bf_emma', lang='en-gb', speed=speed)
        assert rate == sr
        audio = trim_silence(audio, rate)
        length = len(audio)/rate
        if length < end-start-.20: break
        speed *= length/(end-start-.40)
    else: raise ValueError(words)
    offset = round(start*rate)
    track[offset:offset+len(audio)] = audio
    print(f'{start:.2f}–{start+length:.2f} speed {speed:.2f}', flush=True)
for start in [15,33,54,75,96,113,142,163]:
    for delta, hz in [(0,690),(.065,520)]:
        at = round((start+delta)*rate)
        n = int(.045*rate)
        if np.max(np.abs(track[at:at+n])) > .001: continue
        t = np.arange(n)/rate
        track[at:at+n] += .030*np.sin(2*np.pi*hz*t)*np.exp(-t*110)
encode_studio_audio(track,rate,here.parent.parent/'public/015-the-shape-of-thought.m4a',args.ffmpeg)
