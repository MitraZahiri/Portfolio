"""Makes Pofi's voice out of nothing: a throat (pulses), a mouth (resonances) and breath (noise).

python tools/sounds.py        writes public/sound/*.mp3 (needs ffmpeg)
To use a real recording, put it in public/sound under the same name.
"""
import os
import subprocess

import numpy as np

RATE = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'sound')
rng = np.random.default_rng(7)


def curve(points, n):
    t, v = zip(*points)
    return np.interp(np.linspace(0, 1, n), t, v)


def throat(pitch, rough):
    """Sharp pulses at a pitch that moves and trembles"""
    n = len(pitch)
    shake = np.convolve(rng.standard_normal(n), np.ones(260) / 260, 'same')
    f = pitch * (1 + shake / (np.std(shake) + 1e-9) * 0.022 * (1 + rough * 2))
    phase = np.cumsum(f) / RATE
    p = phase % 1
    glottis = np.where(p < 0.55, np.sin(np.pi * p / 0.55) ** 2, 0)
    # a hoarse bark also beats at half its pitch
    return np.diff(glottis, prepend=0) * 14 * (1 + rough * 0.7 * np.sin(np.pi * phase))


def mouth(x, formants):
    """formants: (Hz, width, strength), each a curve or a number. Overlapping short windows"""
    size, hop = 1024, 256
    win = np.hanning(size)
    out = np.zeros(len(x) + size)
    pad = np.concatenate([x, np.zeros(size)])
    freq = np.fft.rfftfreq(size, 1 / RATE)
    for i in range(0, len(x), hop):
        t = i / len(x)
        gain = np.full(len(freq), 0.015)
        for f, w, a in formants:
            c = np.interp(t, (0, 0.35, 1), f) if isinstance(f, tuple) else f
            gain += a / (1 + ((freq - c) / w) ** 2)
        out[i:i + size] += np.fft.irfft(np.fft.rfft(pad[i:i + size] * win) * gain) * win / 1.5
    return out[:len(x)]


def bark(high, long, rough=0.5):
    n = int(long * RATE)
    pitch = curve(((0, high * 0.62), (0.16, high), (0.45, high * 0.93), (1, high * 0.5)), n)
    loud = curve(((0, 0), (0.05, 0.75), (0.2, 1), (0.5, 0.72), (0.8, 0.2), (1, 0)), n)
    breath = rng.standard_normal(n) * curve(((0, 0.5), (0.1, 0.16), (0.6, 0.12), (1, 0.3)), n)
    # the jaw opens and shuts: w-OO-f
    return mouth(throat(pitch, rough) + breath, (((620, 1250, 700), 190, 1.0), ((1300, 2300, 1500), 260, 0.6), (3500, 420, 0.28), (5200, 700, 0.1))) * loud


def whine(long, low, high):
    n = int(long * RATE)
    pitch = curve(((0, low), (0.3, high), (0.55, high * 0.95), (0.8, high * 1.05), (1, low * 0.9)), n) * (1 + 0.018 * np.sin(2 * np.pi * 6.5 * np.arange(n) / RATE))
    phase = 2 * np.pi * np.cumsum(pitch) / RATE
    tone = np.sin(phase) + 0.32 * np.sin(2 * phase) + 0.1 * np.sin(3 * phase)
    return (tone + rng.standard_normal(n) * 0.05) * curve(((0, 0), (0.15, 0.7), (0.5, 1), (0.85, 0.5), (1, 0)), n) * 0.5


def pant(times):
    out = []
    for k in range(times):
        n = int(RATE * (0.13 if k % 2 else 0.15))
        puff = mouth(rng.standard_normal(n) * np.sin(np.linspace(0, np.pi, n)) ** 1.5, ((1500 if k % 2 else 1050, 500, 1.0), (2900, 700, 0.5)))
        out += [puff, np.zeros(int(RATE * 0.045))]
    return np.concatenate(out)


gap = lambda s: np.zeros(int(s * RATE))
sounds = {
    'bark-1': np.concatenate([bark(690, 0.17), gap(0.16), bark(735, 0.19)]),
    'bark-2': bark(650, 0.21, 0.8),
    'bark-3': np.concatenate([bark(700, 0.15), gap(0.11), bark(760, 0.15), gap(0.13), bark(720, 0.2)]),
    'whine': np.concatenate([whine(0.62, 720, 1080), gap(0.12), whine(0.4, 800, 1180)]),
    'pant': pant(12),
}
os.makedirs(OUT, exist_ok=True)
for name, x in sounds.items():
    x = np.concatenate([gap(0.01), x, gap(0.05)])
    # a little of the walls of the garden
    for late, much in ((0.031, 0.16), (0.053, 0.1), (0.089, 0.06)):
        d = int(late * RATE)
        x = np.concatenate([x, np.zeros(d)]) + np.concatenate([np.zeros(d), x]) * much
    x = np.tanh(x / np.abs(x).max() * 1.5) / np.tanh(1.5) * (0.45 if name in ('whine', 'pant') else 0.92)
    raw = (x * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '96k', os.path.join(OUT, f'{name}.mp3')], input=raw, check=True)
    spec = np.abs(np.fft.rfft(x))
    print(name, f'{len(x) / RATE:.2f}s, strongest at', int(np.fft.rfftfreq(len(x), 1 / RATE)[spec.argmax()]), 'Hz')
