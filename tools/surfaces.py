# Builds the gym's own surfaces from photographs (Poly Haven, CC0): a strip maple floor, painted block and embossed mat vinyl. All of them tile.
#   blender -b --factory-startup -P tools/surfaces.py -- assets-src/surfaces client/assets [report.txt]
import bpy, os, sys, traceback
import numpy as np
A = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT = A[0], A[1]; SAY = []; R = np.random.default_rng(7)

def photo(name):
    i = bpy.data.images.load(os.path.join(SRC, name + '.jpg')); i.colorspace_settings.name = 'Non-Color'; w, h = i.size; a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i); return a.reshape(h, w, 4)[..., :3]
def keep(name, a, q):  # rows run upwards, as Blender and the game's textures both have them
    h, w = a.shape[:2]; f = np.ones((h, w, 4), np.float32); f[..., :3] = np.clip(a if a.ndim == 3 else a[..., None], 0, 1); i = bpy.data.images.new(name, w, h, alpha=False); i.colorspace_settings.name = 'Non-Color'; i.pixels.foreach_set(f.ravel()); i.file_format = 'JPEG'; i.filepath_raw = os.path.join(OUT, name + '.jpg'); i.save(quality=q); bpy.data.images.remove(i); SAY.append('%s %dx%d %d KB' % (name, w, h, os.path.getsize(os.path.join(OUT, name + '.jpg')) // 1024))
def noise(n, cells):  # smooth, tiling, -1 to 1
    g = R.random((cells, cells)) * 2 - 1; t = np.arange(n) * cells / n; i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f); j = (i + 1) % cells; a = g[i] * (1 - f)[:, None] + g[j] * f[:, None]; return (a[:, i] * (1 - f) + a[:, j] * f).astype(np.float32)
def clouds(n, cells, octaves=4): return sum(noise(n, cells * 2 ** k) / 2 ** k for k in range(octaves)) / 1.6
def slope(h, k):  # a height in pixels to a normal picture
    x = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k / 2; y = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k / 2; z = 1 / np.sqrt(x * x + y * y + 1); return np.dstack([x * z, y * z, z]) * .5 + .5
def lean(a, b):  # lay one normal picture's detail over another's
    a = a * 2 - 1; b = b * 2 - 1; c = np.dstack([a[..., 0] + b[..., 0], a[..., 1] + b[..., 1], a[..., 2]]); return c / np.linalg.norm(c, axis=2, keepdims=True) * .5 + .5
def shrink(a, k): h, w = a.shape[:2]; return a.reshape(h // k, k, w // k, k, -1).mean(axis=(1, 3))

def maple(N=4096, strips=56):  # 3.2 m square: 57 mm strips, as gyms are laid
    src = photo('white_maple_veneer_Diffuse'); S = src.shape[0]; src = src / src.mean(axis=(0, 1)); src = 1 + (src - 1) * 1.25; per = N / 3.2; step = S / per
    out = np.zeros((N, N, 3), np.float32); H = np.zeros((N, N), np.float32); edges = np.round(np.arange(strips + 1) * N / strips).astype(int); base = np.array([.862, .690, .490])
    for s in range(strips):
        a, b = edges[s], edges[s + 1]; x0 = int(R.integers(N)); left = N; x = x0
        while left > 0:
            n = min(left, int(R.uniform(.35, 1.15) * per)); n = left if left - n < .25 * per else n; ix = np.arange(n); oy, ox = R.integers(S, size=2); col = (ox + ix * step * R.choice([-1, 1])).astype(int) % S; row = (oy + np.arange(b - a) * step).astype(int) % S
            warm = R.normal(0, 1); tone = base * (1 + R.normal(0, .035)) * np.array([1, 1 - .010 * warm, 1 - .028 * warm]); board = src[np.ix_(row, col)] * tone; at = (x + ix) % N; out[a:b, at] = board
            v = np.minimum(np.arange(b - a), np.arange(b - a)[::-1])[:, None]; e = np.minimum(ix, ix[::-1])[None]; d = np.minimum(v, e).astype(np.float32); out[a:b, at] *= (1 - .38 * np.exp(-(d / .8) ** 2))[..., None]; H[a:b, at] = np.minimum(d, 3) / 3 + R.normal(0, .12); x += n; left -= n
    keep('maple_diff', out, 84); keep('maple_nor', slope(shrink(H[..., None], 2)[..., 0], .32), 86)

def block(N=2048):  # 2 m square: blocks 40 by 20 cm, struck joints, many coats of paint
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N * 2; row = np.floor(y / .2).astype(int); sx = (x + (row % 2) * .2) % 2; col = np.floor(sx / .4).astype(int); u = sx % .4; v = y % .2; d = np.minimum(np.minimum(u, .4 - u), np.minimum(v, .2 - v)) * 1000  # mm from the middle of a joint
    face = 1 / (1 + np.exp(-(d - 5) * 1.3)); tone = R.normal(0, 1, (10, 5))[row, col]; tip = R.normal(0, 1, (2, 10, 5)); pits = np.clip(clouds(N, 160, 3) - .38, 0, 1) * 2.4; rough = clouds(N, 48, 5)
    H = face * (3.2 + .25 * tone + (u / .4 - .5) * tip[0][row, col] * .5 + (v / .2 - .5) * tip[1][row, col] * .4) - pits * face * .7 + rough * (.35 + .25 * (1 - face)); paint = photo('beige_wall_001_nor_gl'); paint = (paint - paint.mean(axis=(0, 1))) * 1.6 + [.5, .5, 1]
    keep('block_nor', lean(slope(H, .75), paint), 88); shade = photo('painted_plaster_wall_Diffuse').mean(axis=2); shade = shade / shade.mean(); wear = clouds(N, 5, 5)
    c = np.array([.868, .848, .795])[None, None] * (1 + (shade - 1) * .3 + .012 * tone + .018 * wear)[..., None] * (.88 + .12 * face)[..., None] * (1 - .045 * np.clip(pits, 0, 1) * face)[..., None]; keep('block_diff', c, 88)
    g = photo('beige_wall_001_Rough').mean(axis=2); keep('block_arm', np.dstack([.72 + .28 * face - .2 * np.clip(pits, 0, 1), np.clip(.5 + (g - g.mean()) * .9 + .06 * wear + .12 * (1 - face), 0, 1), np.zeros_like(g)]), 86)

def vinyl(N=2048):  # 1.2 m square: the leathery emboss of mat covers, and the slow ripples of a cover over foam
    n = np.tile(shrink(photo('leather_white_nor_gl'), 4), (4, 4, 1)); n = (n - n.mean(axis=(0, 1))) * 2.2 + [.5, .5, 1]; H = clouds(N, 4, 2) * 4 + clouds(N, 14, 2) * .5; keep('vinyl_nor', lean(slope(H, .8), n), 88)
    r = np.tile(shrink(photo('leather_white_Rough'), 4), (4, 4, 1)).mean(axis=2); rub = np.clip(clouds(N, 6, 5), -1, 1); keep('vinyl_arm', np.dstack([np.ones_like(r), np.clip(.58 + (r - r.mean()) * .8 + rub * .025, 0, 1), np.zeros_like(r)]), 86)

try: [f() for n, f in (('maple', maple), ('block', block), ('vinyl', vinyl)) if len(A) < 4 or n in A[3:]]
except Exception: SAY.append(traceback.format_exc())
if len(A) > 2: open(A[2], 'w').write('\n'.join(SAY) + '\nend')
