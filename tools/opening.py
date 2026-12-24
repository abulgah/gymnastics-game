"""Cuts the opening film together: client/assets/opening.mp4.

The shots are made offline with two free models (see CREDITS.md): Z-Image Turbo draws the first picture of each one and Wan 2.2 5B sets it moving.
The gymnast in it is invented. The music and the room are written here, note by note, so there's nothing to license.

    python tools/opening.py CLIPS OUT      CLIPS holds one folder of numbered pictures per shot (s_street, s_hall, ...).
Needs numpy, pillow and av.
"""
import glob, os, sys
import av, numpy as np
from PIL import Image
FPS, RATE, W, H = 24, 48000, 1280, 704
# shot, frames to skip at the start, frames to use, frames it melts in over
CUT = [('street', 2, 95, 0), ('hall', 0, 87, 14), ('beam', 2, 68, 8), ('feet', 2, 68, 0), ('chalk', 2, 70, 0), ('face', 0, 97, 8), ('back', 0, 97, 10)]
TAIL = 34    # the last picture goes on, sinking to black, under the title


def shots(root):
    out, at = [], 0
    for name, skip, use, melt in CUT:
        files = sorted(glob.glob(os.path.join(root, 's_' + name, '*.png')))[skip:skip + use]
        if not files: print('no shot', name); continue
        at -= melt if out else 0; out.append((name, at, files, melt)); at += len(files)
    return out, at


def film(plan, n):
    rng = np.random.default_rng(7); grain = [rng.normal(0, 1, (H, W)).astype(np.float32) for _ in range(6)]
    y, x = np.mgrid[-1:1:H * 1j, -1:1:W * 1j]; dark = (1 - 0.2 * np.clip((x * x * 0.8 + y * y * 0.6) - 0.25, 0, 1))[..., None].astype(np.float32)
    last = None
    for f in range(n + TAIL):
        pic = None
        for name, at, files, melt in plan:
            i = f - at
            if 0 <= i < len(files):
                p = np.asarray(Image.open(files[i]).convert('RGB'), np.float32) / 255
                if pic is None: pic = p
                else: k = (i + 1) / (melt + 1); k = k * k * (3 - 2 * k); pic = pic * (1 - k) + p * k
        if pic is None: pic = last
        else: last = pic
        k = min(1, (f + 1) / 30) * (1 - max(0, (f - n + 8) / (TAIL + 8 - 6))) ; k = float(np.clip(k, 0, 1))
        light = pic.mean(-1, keepdims=True); out = pic * dark * k * k * (3 - 2 * k)
        g = grain[f % 6]; g = np.roll(g, (f * 137 % H, f * 211 % W), (0, 1))[..., None]
        yield (np.clip(out + g * 0.011 * (0.35 + light) * k, 0, 1) * 255 + 0.5).astype(np.uint8)


# --- the music: three slow chords, a few piano notes, and the room round them
def hz(m): return 440 * 2 ** ((m - 69) / 12)


def score(secs, marks):
    n = int(secs * RATE); t = np.arange(n) / RATE; rng = np.random.default_rng(3); L, R = np.zeros(n), np.zeros(n)
    def add(at, s, gain=1.0, pan=0.0):
        i = int(at * RATE)
        if i >= n: return
        s = s[:n - i]; L[i:i + len(s)] += s * gain * np.sqrt(0.5 - pan / 2); R[i:i + len(s)] += s * gain * np.sqrt(0.5 + pan / 2)
    def noise(size, lo, hi):
        F = np.fft.rfft(rng.normal(0, 1, size)); q = np.fft.rfftfreq(size, 1 / RATE); F *= 1 / (1 + (q / hi) ** 4) * (q / lo) ** 2 / (1 + (q / lo) ** 2); s = np.fft.irfft(F, size); return s / np.abs(s).max()
    def pad(m, long, rise=2.2, fall=2.6):
        u = np.arange(int(long * RATE)) / RATE; f = hz(m); s = sum(np.sin(2 * np.pi * f * d * h * u + rng.uniform(0, 6.3)) * a for d in (0.9975, 1, 1.0028) for h, a in ((1, 1), (2, 0.28), (3, 0.09)))
        return s * np.clip(u / rise, 0, 1) ** 1.5 * np.clip((long - u) / fall, 0, 1) ** 1.5 / 3
    def piano(m, hard=1.0):
        u = np.arange(int(5 * RATE)) / RATE; f = hz(m); s = sum(np.sin(2 * np.pi * f * h * np.sqrt(1 + 0.0004 * h * h) * u) * hard ** (h * 0.4) / h ** 1.7 * np.exp(-u * (0.55 + 0.42 * h) * (f / 260) ** 0.4) for h in range(1, 9))
        return s * np.clip(u / 0.006, 0, 1) * np.clip((5 - u) / 1, 0, 1)
    quiet, inside, title, end = marks['street'], marks['hall'], marks['back'], secs
    # Outside: rain that has nearly stopped. Inside: air, and it closes behind her.
    fade = np.clip((inside + 0.9 - t) / 1.6, 0, 1); rain = noise(n, 900, 5200); L += rain * fade * 0.05; R += np.roll(rain, 971) * fade * 0.05
    air = noise(n, 60, 380); L += air * (1 - fade) * 0.035; R += np.roll(air, 3011) * (1 - fade) * 0.035
    chords = [(0.2, [38, 50, 57, 62, 65]), (inside, [34, 46, 53, 62, 65]), (marks['beam'], [41, 48, 57, 60, 64]), (marks['chalk'], [36, 48, 55, 62, 64]), (marks['face'], [38, 50, 57, 65, 69]), (title, [34, 46, 58, 62, 65, 69, 74])]
    for i, (at, ch) in enumerate(chords):
        to = chords[i + 1][0] if i + 1 < len(chords) else end + 0.6; swell = 0.045 + 0.009 * i
        for j, m in enumerate(ch): add(at, pad(m, to - at + 1.7), swell * (0.75 if j == 0 else 1), (j % 3 - 1) * 0.5)
    tune = [(1.6, 74), (2.4, 69), (inside + 0.5, 77), (inside + 1.5, 74), (inside + 2.5, 72), (marks['beam'] + 0.4, 72), (marks['beam'] + 1.4, 76), (marks['feet'] + 0.3, 79), (marks['feet'] + 1.3, 76), (marks['face'] + 0.3, 81), (marks['face'] + 1.7, 77), (marks['face'] + 2.6, 79), (title + 0.12, 81), (title + 1.4, 77), (title + 2.2, 74)]
    for at, m in tune: add(at, piano(m, 0.85), 0.12, 0.12)
    for at, m in ((marks['face'], 38), (title, 34)): add(at, piano(m), 0.3); u = np.arange(int(2.4 * RATE)) / RATE; add(at, np.sin(2 * np.pi * (44 * u + 9 * (1 - np.exp(-u * 9)))) * np.exp(-u * 2.3), 0.3)
    # The things in the shots: a palm along the beam, two soft steps, one clap of chalk.
    s = noise(int(1.6 * RATE), 500, 2600); u = np.linspace(0, 1, len(s)); add(marks['beam'] + 0.5, s * np.sin(np.pi * u) ** 2, 0.05)
    for at in (0.6, 1.9):
        s = noise(int(0.3 * RATE), 60, 700); add(marks['feet'] + at, s * np.exp(-np.linspace(0, 9, len(s))), 0.16)
    # A big empty hall: a long, soft tail, a little different on each side.
    out = []
    for dry, seed in ((L, 1), (R, 2)):
        r = np.random.default_rng(seed); k = int(3.2 * RATE); ir = r.normal(0, 1, k) * np.exp(-np.linspace(0, 6.5, k)); ir = np.convolve(ir, np.ones(9) / 9, 'same'); ir /= np.sqrt((ir ** 2).sum()); N = 1 << int(np.ceil(np.log2(n + k))); wet = np.fft.irfft(np.fft.rfft(dry, N) * np.fft.rfft(ir, N), N)[:n]; out.append(dry * 0.8 + wet * 0.5)
    s = np.stack(out); s *= np.clip(t / 0.8, 0, 1) * np.clip((end - t) / 1.6, 0, 1); return np.tanh(s / np.abs(s).max() * 1.15) * 0.72


def main(root, to):
    plan, n = shots(root); marks = {name: at / FPS for name, at, _, _ in plan}; total = n + TAIL; secs = total / FPS; print({k: round(v, 2) for k, v in marks.items()}, 'length', round(secs, 2))
    full = dict(marks); keys = [c[0] for c in CUT]
    for i, k in enumerate(keys): full.setdefault(k, full.get(keys[i - 1], 0) if i else 0)
    with av.open(to, 'w', options={'movflags': '+faststart'}) as box:
        v = box.add_stream('libx264', rate=FPS, options={'crf': '21', 'preset': 'slow', 'profile': 'high', 'tune': 'film'}); v.width, v.height, v.pix_fmt = W, H, 'yuv420p'; v.bit_rate = 0
        a = box.add_stream('aac', rate=RATE, layout='stereo'); a.bit_rate = 160000
        sound = score(secs, full).astype(np.float32)
        for i, p in enumerate(film(plan, n)):
            fr = av.VideoFrame.from_ndarray(p, format='rgb24'); fr.pts = i
            for q in v.encode(fr): box.mux(q)
        for q in v.encode(): box.mux(q)
        for i in range(0, sound.shape[1], 1024):
            fr = av.AudioFrame.from_ndarray(np.ascontiguousarray(sound[:, i:i + 1024]), format='fltp', layout='stereo'); fr.sample_rate = RATE; fr.pts = i
            for q in a.encode(fr): box.mux(q)
        for q in a.encode(): box.mux(q)
    print(to, round(os.path.getsize(to) / 1e6, 2), 'MB')


if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
