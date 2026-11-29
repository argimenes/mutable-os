"""Decode the review movie, check the cues and key operations, and export the WAV and scene sheet."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import tempfile

import numpy as np

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--ffmpeg', default='ffmpeg')
parser.add_argument('--ffprobe', default='ffprobe')
args = parser.parse_args()
here = Path(__file__).resolve().parent
studio = here.parent.parent
meta = json.loads((here / 'metadata.json').read_text())
duration = meta['durationSeconds']
renders = studio / 'renders'
movie = renders / (meta['id'] + '.mp4')
sound = studio / 'public' / (meta['id'] + '.m4a')
wav = renders / '016-narration.wav'

def ff(*args_in):
    return subprocess.run([args.ffmpeg, '-hide_banner', '-nostdin', '-y', *args_in],
                          capture_output=True, check=True)

streams = json.loads(subprocess.check_output([args.ffprobe, '-v', 'error', '-show_format',
                                              '-show_streams', '-of', 'json', movie]))
video, audio = streams['streams']
assert video['codec_name'] == 'h264' and video['width'] == video['height'] == 1080
assert video['avg_frame_rate'] == '30/1' and int(video['nb_frames']) == 30 * duration
assert abs(float(streams['format']['duration']) - duration) < .04
assert audio['codec_name'] == 'aac' and audio['disposition']['default'] == 1
assert audio['sample_rate'] == '48000'
ff('-v', 'error', '-xerror', '-i', movie, '-map', '0:v', '-map', '0:a', '-f', 'null', '-')
levels = ff('-i', movie, '-vn', '-af', 'loudnorm=I=-16:LRA=9:TP=-2:print_format=json', '-f', 'null', '-').stderr.decode()
loudness = json.JSONDecoder().raw_decode(levels[levels.rindex('{'):])[0]
assert -17 < float(loudness['input_i']) < -15 and float(loudness['input_tp']) <= -1.5
ff('-i', movie, '-map', '0:a:0', '-t', str(duration), '-c:a', 'pcm_s24le', wav)

def envelope(path):
    pcm = ff('-v', 'error', '-i', path, '-vn', '-ar', '16000', '-ac', '1', '-f', 'f32le', '-').stdout
    samples = np.frombuffer(pcm, dtype='<f4')[:duration * 16000]
    assert len(samples) == duration * 16000
    return np.sqrt(np.mean(samples.reshape(-1, 160)**2, axis=1))

ref, final = envelope(sound), envelope(wav)
script = (here / 'script.md').read_text()
rows = re.findall(r'^- ([\d.]+) \| .*? \| (.+)$', script, re.M)
supplied = (here / 'brief.md').read_text().split('## 8. Complete narration script')[1].split('---')[0].strip()
assert '\n\n'.join(line for _, line in rows) == supplied
starts = [round(float(at)*100) for at, _ in rows]
matches = []
for a, b in zip(starts, starts[1:] + [duration * 100]):
    corr = np.corrcoef(ref[a:b], final[a:b])[0, 1]
    assert corr > .975 and np.sum(final[a:b] > .003) > 35, (a, b, corr)
    matches.append(corr)

def picture(sec):
    raw = ff('-v', 'error', '-ss', str(sec), '-i', movie, '-frames:v', '1', '-pix_fmt',
             'rgb24', '-f', 'rawvideo', '-').stdout
    return np.frombuffer(raw, dtype=np.uint8).reshape(1080, 1080, 3).astype(np.int16)

# Both tinted year fields must change on the correction frame.
before, after = picture(121.7), picture(121.8)
for x, y in [(386, 756), (866, 458)]:
    patch = np.s_[y:y+32, x:x+78]
    assert np.abs(before[patch]-after[patch]).mean() > 12, (x,y)
# Check the five leaves, the essay, their on-paper notes and the connections.
bench = np.s_[310:875, 65:1016]
saved, folded, restored = [picture(at)[bench] for at in [188.8, 192.5, 197.4]]
assert np.abs(saved-restored).mean() < 1.5
assert np.abs(saved-folded).mean() > 15

times = [4, 21, 37.5, 44.2, 69.8, 96, 108.4, 122.5, 131, 153, 167, 178.5, 190.3, 192.5, 197.4, 207.6]
with tempfile.TemporaryDirectory() as tmp:
    for i, sec in enumerate(times):
        ff('-v', 'error', '-ss', str(sec), '-i', movie, '-frames:v', '1', '-vf',
           'scale=340:340', Path(tmp) / f'{i:02d}.png')
    ff('-v', 'error', '-i', Path(tmp) / '%02d.png', '-vf', 'tile=4x4:padding=7:margin=7:color=0x50605d',
       '-frames:v', '1', renders / '016-stages.png')

print(f"{video['nb_frames']} frames, {duration} s. {len(rows)} narration cues, minimum envelope correlation {min(matches):.5f}.")
print(f"{loudness['input_i']} LUFS integrated, {loudness['input_tp']} dBTP. Matching 24-bit PCM WAV exported.")
print('Both year fields change. The five-Portal comparison returns to its saved geometry.')
