"""Writes the soundtrack of the demo video. Every sound is made here, so there are no rights to clear.
96 beats a minute, so one bar is 2.5 s and the cuts in film.html fall on the beat.   python music.py <out.wav>"""
import sys, wave
import numpy as np

SR, BPM, BARS = 48000, 96, 22
BEAT = 60 / BPM; BAR = 4 * BEAT; N = int((BARS * BAR + 2) * SR)
rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda s: np.arange(int(s * SR)) / SR
bus = {k: np.zeros((N, 2)) for k in ('pad', 'keys', 'bass', 'drum', 'fx')}

def put(name, x, at, gain=1., pan=0.):
    i = int(at * SR)
    if i >= N: return
    x = x[:N - i]
    if x.ndim == 1: x = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.414
    bus[name][i:i + len(x)] += x * gain
def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR); X = np.fft.rfft(x, axis=0)
    g = 1 / (1 + (f / hi) ** 4) * (1 if lo <= 0 else (f / lo) ** 4 / (1 + (f / lo) ** 4))
    return np.fft.irfft(X * (g if x.ndim == 1 else g[:, None]), len(x), axis=0)
def env(n, a, r):
    e = np.ones(n); a, r = int(a * SR), int(r * SR); e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2; e[n - r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2; return e

# D major: Dadd9, Bm7, Gmaj7, A(add4). The voices move as little as they can.
CHORDS = [(38, (62, 66, 69, 76)), (35, (62, 66, 69, 74)), (31, (62, 66, 67, 74)), (33, (61, 64, 69, 74))]
chord = lambda bar: CHORDS[bar % 4]

def pad(notes, dur, bright):
    t = T(dur); out = np.zeros((len(t), 2))
    for m in notes:
        for cents, p in ((-7, -.8), (0, 0), (6, .8)):
            f = hz(m) * 2 ** (cents / 1200); ph = rng.random() * 6.28
            v = sum(np.sin(2 * np.pi * f * k * t + ph * k + .3 * np.sin(2 * np.pi * .13 * t + ph)) / k ** (2.1 - bright) for k in range(1, 9) if f * k < 9000)
            out += np.stack([v * (1 - p) / 2, v * (1 + p) / 2], 1)
    return out / (len(notes) * 3)
def key(m, dur=2.6, hard=.6):
    t = T(dur); f = hz(m)
    x = sum(a * np.sin(2 * np.pi * f * k * np.sqrt(1 + .0004 * k * k) * t) * np.exp(-t * (1.5 + .9 * k)) for k, a in ((1, 1), (2, .5 * hard), (3, .28 * hard), (4, .16 * hard), (5, .08 * hard), (7, .04 * hard)))
    return x * np.minimum(1, t / .004) + band(rng.normal(0, 1, len(t)), 500, 2600) * np.exp(-t * 90) * .05
def kick():
    t = T(.42); return np.sin(2 * np.pi * (46 * t + 9.5 * (1 - np.exp(-t * 26)))) * np.exp(-t * 8.5) + rng.normal(0, 1, len(t)) * np.exp(-t * 400) * .12
def hat(d=45): t = T(.16); return band(rng.normal(0, 1, len(t)), 7500, 15000) * np.exp(-t * d)
def clap():
    t = T(.34); n = band(rng.normal(0, 1, len(t)), 900, 5200); return n * (np.exp(-t * 17) + sum(np.exp(-np.maximum(t - d, 0) * 130) * (t >= d) for d in (.0, .011, .022)) * .6)
def whoosh(dur=.9, peak=.62):
    t = T(dur); e = np.where(t < dur * peak, (t / (dur * peak)) ** 2.4, np.exp(-(t - dur * peak) * 9)); lo, hi = band(rng.normal(0, 1, len(t)), 220, 900), band(rng.normal(0, 1, len(t)), 1400, 6500)
    x = (lo * (1 - e) + hi * e) * e; p = np.linspace(-.7, .7, len(t)); return np.stack([x * (1 - p), x * (1 + p)], 1) * .5
def riser(dur):
    t = T(dur); u = t / dur; return band(rng.normal(0, 1, len(t)), 900, 7000) * u ** 3 * .5 + np.sin(2 * np.pi * np.cumsum(220 * 2 ** (u * 2)) / SR) * u ** 3 * .1
def boom():
    t = T(2.6); return np.sin(2 * np.pi * (36 * t + 4 * (1 - np.exp(-t * 9)))) * np.exp(-t * 1.9) + band(rng.normal(0, 1, len(t)), 30, 260) * np.exp(-t * 3.5) * .8
def click(): t = T(.05); return (np.sin(2 * np.pi * 2300 * t) * np.exp(-t * 190) + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 140) * .6)

# Sections in bars: 0-1 dark, 2-3 reveal, 4-9 features, 10-13 themes, 14-15 settings, 16-17 quiet, 18-21 ending
for b in range(BARS):
    at = b * BAR; root, notes = chord(b)
    lift = .15 if b < 2 else .4 if b < 10 else .6 if b < 14 else .45 if b < 16 else .2 if b < 18 else .55
    p = pad(notes, BAR + 1.1, lift); put('pad', p * env(len(p), .55, 1.0)[:, None], at, .2 if b < 2 else .34)
    if b >= 2 and not 16 <= b < 18:
        for beat, d in ((0, 1.6), (1.75, .6), (2.5, 1.3)) if b < 20 else ((0, 3.6),):
            t = T(d * BEAT); f = hz(root); x = np.tanh((np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) + .1 * np.sin(6 * np.pi * f * t)) * 1.3); put('bass', x * env(len(t), .008, .09), at + beat * BEAT, .19)
    # A small melody that answers itself every two bars
    tones = [n + 12 for n in notes]
    steps = [(0, 0), (1.5, 2), (3, 1)] if b < 2 else [(0, 0), (.5, 2), (1, 3), (1.5, 1), (2, 2), (2.5, 3), (3, 1), (3.5, 2)] if 4 <= b < 16 else [(0, 3), (1, 2), (2, 1), (3, 2)]
    if b >= 20: steps = [(0, 0), (.25, 1), (.5, 2), (.75, 3)] if b == 20 else []
    for i, (beat, n) in enumerate(steps):
        swing = rng.normal(0, .004); put('keys', key(tones[n] - (12 if b < 2 else 0), hard=.35 if b < 4 or 16 <= b < 18 else .75), max(0, at + beat * BEAT + swing), (.34 if i % 4 == 0 else .22) * (.8 if b < 2 else 1), pan=(-.35, .3, -.1, .45)[i % 4])
    if 4 <= b < 16 or 18 <= b < 20:
        full = b >= 10
        for beat in ((0, 2) if not full else (0, 1, 2, 3)): put('drum', kick(), at + beat * BEAT, .46)
        for beat in (1, 3): put('drum', clap(), at + beat * BEAT, .2 if full else .12)
        for h in range(16 if full else 8):
            step = .25 if full else .5; put('drum', hat(28 if h % 4 == 2 else 60), at + h * step * BEAT, (.11 if h % 2 else .07) * (1 if full else .8), pan=.25)
    if b in (10, 14, 18): put('drum', hat(6), at, .3)
for at in (2, 10, 18): put('fx', boom(), at * BAR, .5)
for end, d in ((2, 2.4), (10, 2.4), (18, 2.4)): put('fx', riser(d), end * BAR - d, .22)
for b in (4, 5.5, 7, 8.5, 14, 16): put('fx', whoosh(), b * BAR - .56, .2)
for i in range(16): put('fx', whoosh(.28, .5), 10 * BAR + i * BEAT - .14, .1) if i < 14 else None
for c in (14.6, 15.0, 15.4, 15.8): put('fx', click(), c * BAR, .16)

# Pads and bass make room for the kick
duck = np.ones(N)
for b in range(BARS):
    if 4 <= b < 16 or 18 <= b < 20:
        for beat in ((0, 2) if b < 10 else (0, 1, 2, 3)):
            i = int((b * BAR + beat * BEAT) * SR); t = T(.34); duck[i:i + len(t)] = np.minimum(duck[i:i + len(t)], 1 - .5 * np.exp(-t * 9))
bus['pad'] *= duck[:, None]; bus['bass'] *= (1 - (1 - duck) * .7)[:, None]

def reverb(x, secs, damp):
    t = T(secs); ir = np.stack([band(rng.normal(0, 1, len(t)), 180, damp) for _ in range(2)], 1) * np.exp(-t * 6.9 / secs)[:, None]; ir[:int(.018 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir)))); return np.fft.irfft(np.fft.rfft(x, n, axis=0) * np.fft.rfft(ir, n, axis=0), n, axis=0)[:len(x)]
dry = band(bus['pad'], 110, 5200) + bus['keys'] + bus['bass'] + bus['drum'] + bus['fx']
mix = dry + reverb(bus['pad'] * .5 + bus['keys'] * .9 + bus['drum'] * .1 + bus['fx'] * .35, 2.8, 5200) * .5
mix = band(mix, 28, 17500); mix = np.tanh(mix / np.percentile(np.abs(mix), 99.9) * .62)
fade = int(3.2 * SR); mix[-fade:] *= (np.cos(np.linspace(0, np.pi / 2, fade)) ** 1.5)[:, None]
pcm = (mix / np.abs(mix).max() * .82 * 32767).astype('<i2')
with wave.open(sys.argv[1], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print(f'{N / SR:.1f} s')
