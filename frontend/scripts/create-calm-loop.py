"""Render the original Kicimondo lullaby to a small, quiet mono MP3."""

from array import array
from math import cos, exp, pi, sin, tau
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
import wave

RATE = 22050
PULSE = 0.4
BAR = 6

# The bass, upper chord and melody are written in MIDI notes.
SCORE = (
    (48, (60, 67, 64), ((0, 72, 2), (2, 71, 1), (3, 67, 2))),
    (47, (59, 67, 62), ((0, 69, 3), (3, 67, 2))),
    (45, (60, 64, 67), ((0, 64, 2), (2, 67, 1), (3, 69, 2))),
    (41, (57, 60, 64), ((0, 65, 3), (4, 64, 2))),
    (40, (55, 60, 64), ((0, 67, 2), (2, 69, 1), (3, 72, 2))),
    (38, (57, 60, 65), ((0, 74, 2), (2, 72, 1), (3, 69, 2))),
    (43, (55, 62, 65), ((0, 67, 3), (3, 71, 2))),
    (48, (60, 64, 67), ((0, 72, 3), (3, 64, 2))),
)

signal = [0.0] * round(len(SCORE) * BAR * PULSE * RATE)


def voice(start, note, length, level, upper):
    offset = round(start * PULSE * RATE)
    duration = length * PULSE + 0.32
    attack = 0.045 if upper else 0.085
    angular = tau * 440 * 2 ** ((note - 69) / 12) / RATE
    for index in range(round(duration * RATE)):
        time = index / RATE
        ramp = 0.5 - 0.5 * cos(pi * min(time / attack, 1))
        release = min((duration - time) / 0.32, 1)
        amplitude = level * ramp * exp(-1.5 * time) * release ** 2
        phase = angular * index
        tone = sin(phase) + (0.15 if upper else 0.055) * sin(3 * phase)
        signal[(offset + index) % len(signal)] += amplitude * tone


for bar, (bass, chord, melody) in enumerate(SCORE):
    start = bar * BAR
    voice(start, bass, 4, 0.30, False)
    for beat, note in enumerate(chord):
        voice(start + beat * 2, note, 2, 0.18, False)
    for beat, note, length in melody:
        voice(start + beat, note, length, 0.40, True)

peak = max(map(abs, signal))
pcm = array('h', (round(sample / peak * 0.12 * 32767) for sample in signal))
destination = Path(__file__).resolve().parent.parent / 'src' / 'platform' / 'calm-loop.mp3'
with TemporaryDirectory() as directory:
    original = Path(directory) / 'lullaby.wav'
    with wave.open(str(original), 'wb') as output:
        output.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        output.writeframes(pcm.tobytes())
    run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', str(original), '-map_metadata', '-1',
         '-codec:a', 'libmp3lame', '-b:a', '32k', str(destination)], check=True)
