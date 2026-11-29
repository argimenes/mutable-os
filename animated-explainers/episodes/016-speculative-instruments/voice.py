"""Place the spoken text from script.md on the episode timeline."""
import argparse
import json
import re
import sys
from pathlib import Path

import numpy as np
from kokoro_onnx import Kokoro

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / '003-beyond-the-hierarchy'))
from narrate import trim_silence, encode_studio_audio

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('models', type=Path)
parser.add_argument('--ffmpeg', default='ffmpeg')
args = parser.parse_args()
engine = Kokoro(str(args.models / 'kokoro-v1.0.onnx'), str(args.models / 'voices-v1.0.bin'))
meta = json.loads((here / 'metadata.json').read_text())
track = np.zeros(meta['durationSeconds'] * 24000, dtype=np.float32)
rows = [(float(at), words) for at, words in re.findall(r'^- ([\d.]+) \| .*? \| (.+)$', (here / 'script.md').read_text(), re.M)]
for (at, words), end in zip(rows, [row[0] for row in rows[1:]] + [meta['durationSeconds']]):
    speed = 1.0
    for attempt in range(4):
        speech, rate = engine.create(words, voice='bf_emma', lang='en-gb', speed=speed)
        assert rate == 24000
        speech = trim_silence(speech, rate)
        length = len(speech) / rate
        if length < end - at - .12:
            break
        speed *= length / (end - at - .22)
    else:
        raise ValueError(words)
    pos = round(at * rate)
    track[pos:pos + len(speech)] = speech
    print(f'{at:.2f}–{at+length:.2f}  speed {speed:.2f}  {words}', flush=True)
encode_studio_audio(track, rate, here.parent.parent / 'public' / (meta['id'] + '.m4a'), args.ffmpeg)
