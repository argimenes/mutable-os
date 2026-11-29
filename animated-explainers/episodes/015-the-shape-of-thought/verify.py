"""Verify the delivered film against Studio audio and extract the review WAV."""
import argparse
import json
from pathlib import Path
import re
import subprocess

import numpy as np

here = Path(__file__).resolve().parent
studio = here.parent.parent
meta = json.loads((here / 'metadata.json').read_text())
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--ffmpeg', default='ffmpeg')
parser.add_argument('--ffprobe', default='ffprobe')
args = parser.parse_args()
movie = studio / 'renders' / (meta['id']+'.mp4')
wav = studio / 'renders' / '015-narration.wav'
duration = meta['durationSeconds']
streams = json.loads(subprocess.check_output([
    args.ffprobe, '-v', 'error', '-show_format', '-show_streams', '-of', 'json', movie]))
video, audio = streams['streams']
assert video['codec_name'] == 'h264' and video['width'] == video['height'] == 1080
assert int(video['nb_frames']) == duration*30 and video['avg_frame_rate'] == '30/1'
assert abs(float(streams['format']['duration']) - duration) < .04
assert audio['codec_name'] == 'aac' and audio['disposition']['default'] == 1
assert audio['sample_rate'] == '48000' and audio['channels'] == 2

def ffmpeg(*params):
    return subprocess.run([args.ffmpeg, '-hide_banner', '-nostdin', '-y', *params], capture_output=True, check=True)

ffmpeg('-v', 'error', '-xerror', '-i', movie, '-map', '0:v', '-map', '0:a', '-f', 'null', '-')
levels = ffmpeg('-i', movie, '-vn', '-af', 'loudnorm=I=-16:TP=-2:LRA=9:print_format=json', '-f', 'null', '-').stderr.decode()
loudness = json.JSONDecoder().raw_decode(levels[levels.rindex('{'):])[0]
assert -17 < float(loudness['input_i']) < -15 and float(loudness['input_tp']) <= -1.5, loudness
ffmpeg('-i', movie, '-map', '0:a:0', '-t', str(duration), '-c:a', 'pcm_s24le', wav)

def samples(path):
    pcm = ffmpeg('-v', 'error', '-i', path, '-map', '0:a:0', '-ar', '16000', '-ac', '1', '-f', 'f32le', '-').stdout
    return np.frombuffer(pcm, dtype='<f4')

source = samples(studio / 'public' / (meta['id']+'.m4a'))
decoded = samples(wav)
assert len(decoded) == 16000*duration
starts = [float(cue) for cue in re.findall(r'^- ([\d.]+) \|', (here / 'script.md').read_text(), re.M)]
assert len(starts) == 19
correlations = []
for start, end in zip(starts, starts[1:] + [duration]):
    a, b = round(start*16000), round(end*16000)
    def envelope(track):
        clip = track[a:b]
        return np.sqrt(np.mean(clip[:len(clip)//160*160].reshape(-1, 160)**2, axis=1))
    reference, delivery = envelope(source), envelope(decoded)
    corr = np.corrcoef(reference, delivery)[0, 1]
    assert corr > .975 and np.sum(delivery > .003) > 100, (start, end, corr)
    correlations.append(corr)
print(f"{video['nb_frames']} H.264 frames decoded at 1080 × 1080, 30 fps, {duration} seconds.")
print(f"Default stereo AAC at 48 kHz. {loudness['input_i']} LUFS integrated, {loudness['input_tp']} dBTP.")
print(f"All {len(starts)} speech windows present. Lowest envelope correlation {min(correlations):.5f}.")
print(f"Decoded 24-bit PCM soundtrack written to {wav.name}.")
