"""Check Godot's 30 fps movie and stereo mix, using only Python and FFmpeg."""
import array
import json
import math
from pathlib import Path
import subprocess
import sys
import wave

folder = Path(sys.argv[1])
views = []
for angle in (0, 90, 180, 270):
    pixels = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', str(folder / f'view-{angle:03}.png'),
        '-vf', 'crop=iw*0.7:ih*0.5,scale=96:60', '-pix_fmt', 'gray',
        '-f', 'rawvideo', '-'])
    if len(pixels) != 5760 or max(pixels)-min(pixels) < 20:
        sys.exit(f'Blank view at {angle}')
    for prior in views:
        if sum(abs(x-y) for x,y in zip(pixels,prior))/len(pixels) < 3:
            sys.exit(f'Duplicate view at {angle}')
    views.append(pixels)
print('Four distinct gameplay views verified.')
marks = json.loads((folder/'frames.json').read_text())
if len(marks) != 12:
    sys.exit('Incomplete test sequence')
with wave.open(str(folder/'mix.wav')) as audio:
    if audio.getsampwidth()!=2 or audio.getnchannels()!=2:
        sys.exit('Expected stereo PCM16')
    rate=audio.getframerate()
    print('\n| Scene | Start (s) | Peak (dBFS) | RMS (dBFS) |')
    print('|---|---:|---:|---:|')
    for label,start,end in [['music',3,55]]+marks:
        audio.setpos(start*rate//30)
        data = array.array('h', audio.readframes((end-start)*rate//30))
        peak = max(map(abs,data), default=0)
        if peak < 32 or len(data)<2*rate*(end-start-3)/30:
            sys.exit(f'Missing or truncated audio in {label}')
        rms = math.sqrt(sum(x*x for x in data)/len(data))
        print(f'| {label} | {start/30:.2f} | {20*math.log10(peak/32768):.1f} | {20*math.log10(rms/32768):.1f} |')
        if peak>=32767:
            print(f'::warning::Full scale in {label}')
