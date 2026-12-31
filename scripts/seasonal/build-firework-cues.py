#!/usr/bin/env python3
"""Build short seasonal interaction cues from the owner-supplied SFX.

Usage: python scripts/seasonal/build-firework-cues.py SOURCE_DIRECTORY
Requires numpy, scipy, ffmpeg with the rubberband and libmp3lame filters.
The source recordings are not copied to the repository.
"""
from pathlib import Path
import subprocess
import sys
import numpy as np
from scipy.signal import butter, sosfiltfilt

SR = 48000
ROOT = Path(__file__).resolve().parents[2]
SOURCE = Path(sys.argv[1]).resolve()
OUT = ROOT / "public" / "audio" / "new-year"
OUT.mkdir(parents=True, exist_ok=True)

def read(name):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(SOURCE / name),
        "-f", "f32le", "-ar", str(SR), "-ac", "2", "-"])
    return np.frombuffer(raw, "<f4").reshape(-1, 2).astype(np.float64)

def cut(x, start, end):
    return x[round(start * SR):round(end * SR)].copy()

def stretch(x, duration, semitones=0):
    tempo = len(x) / (duration * SR)
    pitch = 2 ** (semitones / 12)
    filt = f"rubberband=tempo={tempo}:pitch={pitch}:transients=mixed:channels=together"
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR),
        "-ac", "2", "-i", "-", "-af", filt, "-f", "f32le", "-"], input=x.astype("<f4").tobytes())
    return np.frombuffer(raw, "<f4").reshape(-1, 2).astype(np.float64)

def finish(x, duration, peak_db, fade_in, fade_out, path):
    n = round(duration * SR)
    x = x[:n]
    if len(x) < n:
        x = np.pad(x, ((0, n-len(x)), (0, 0)))
    # Remove DC and subsonic energy before encoding.
    x = sosfiltfilt(butter(2, 32, btype="highpass", fs=SR, output="sos"), x, axis=0)
    for seconds, reverse in [(fade_in, False), (fade_out, True)]:
        m = min(n, round(seconds * SR))
        ramp = np.sin(np.linspace(0, np.pi/2, m)) ** 2
        if reverse:
            x[-m:] *= ramp[::-1, None]
        else:
            x[:m] *= ramp[:, None]
    x *= 10**(peak_db/20) / max(np.max(np.abs(x)), 1e-8)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR),
        "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-b:a", "96k",
        "-ar", "44100", "-ac", "1", str(OUT / path)],
        input=x.astype("<f4").tobytes(), check=True)

launch = read("minecraft-firework-launch.mp3")
whistle = read("firework-whistle-3-times.mp3")
big = read("big-fireworks.mp3")
shatter = read("fireworks_shatter01.mp3")
finish(cut(launch, 0, 1.1), .90, -5.5, .003, .16, "launch-1.mp3")
for i, (a,b,shift) in enumerate([(0,2.15,-2), (2.25,5.12,2), (5.67,8.35,-1)], 2):
    x = stretch(cut(whistle,a,b), .94, shift)
    finish(x, .90, -5.5, .015, .12, f"launch-{i}.mp3")
finish(cut(shatter,0,1.35), 1.28, -4.8, .001, .22, "burst-1.mp3")
for i,(a,b,shift) in enumerate([(.55,2.2,-2),(3.96,5.7,1),(6.0,7.85,-1),(9.92,11.8,2)],2):
    x=stretch(cut(big,a,b), 1.75, shift)
    finish(x,1.70,-4.8,.002,.30,f"burst-{i}.mp3")
