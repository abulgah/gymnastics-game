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
    src = photo('white_maple_veneer_Diffuse'); S = src.shape[0]; src = src / src.mean(axis=(0, 1)); src = 1 + (src - 1) * 1.8; per = N / 3.2; step = S / per
    out = np.zeros((N, N, 3), np.float32); H = np.zeros((N, N), np.float32); edges = np.round(np.arange(strips + 1) * N / strips).astype(int); base = np.array([.760, .565, .365])
    for s in range(strips):
        a, b = edges[s], edges[s + 1]; x0 = int(R.integers(N)); left = N; x = x0
        while left > 0:
            n = min(left, int(R.uniform(.35, 1.15) * per)); n = left if left - n < .25 * per else n; ix = np.arange(n); oy, ox = R.integers(S, size=2); col = (ox + ix * step * R.choice([-1, 1])).astype(int) % S; row = (oy + np.arange(b - a) * step).astype(int) % S
            warm = R.normal(0, 1); tone = base * (1 + R.normal(0, .062)) * np.array([1, 1 - .016 * warm, 1 - .045 * warm]); board = src[np.ix_(row, col)] * tone; at = (x + ix) % N; out[a:b, at] = board
            v = np.minimum(np.arange(b - a), np.arange(b - a)[::-1])[:, None]; e = np.minimum(ix, ix[::-1])[None]; d = np.minimum(v, e).astype(np.float32); out[a:b, at] *= (1 - .55 * np.exp(-(d / 1.0) ** 2))[..., None]; H[a:b, at] = np.minimum(d, 3) / 3 + R.normal(0, .12); x += n; left -= n
    keep('maple_diff', out, 84); keep('maple_nor', slope(shrink(H[..., None], 2)[..., 0], .32), 86)

def block(N=2048):  # 2 m square: blocks 40 by 20 cm, struck joints, many coats of paint
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N * 2; row = np.floor(y / .2).astype(int); sx = (x + (row % 2) * .2) % 2; col = np.floor(sx / .4).astype(int); u = sx % .4; v = y % .2; d = np.minimum(np.minimum(u, .4 - u), np.minimum(v, .2 - v)) * 1000  # mm from the middle of a joint
    face = 1 / (1 + np.exp(-(d - 6.5) * .85)); tone = R.normal(0, 1, (10, 5))[row, col]; tip = R.normal(0, 1, (2, 10, 5)); pits = np.clip(clouds(N, 160, 3) - .38, 0, 1) * 2.4; rough = clouds(N, 48, 5)
    rough = rough + clouds(N, 220, 2) * .55; H = face * (6 + .45 * tone + (u / .4 - .5) * tip[0][row, col] * 1.1 + (v / .2 - .5) * tip[1][row, col] * .9) - pits * face * 1.5 + rough * (.5 + .25 * (1 - face)); paint = photo('beige_wall_001_nor_gl'); paint = (paint - paint.mean(axis=(0, 1))) * 1.6 + [.5, .5, 1]
    keep('block_nor', lean(slope(H, 1.2), paint), 88); shade = photo('painted_plaster_wall_Diffuse').mean(axis=2); shade = shade / shade.mean(); wear = clouds(N, 5, 5)
    c = np.array([.868, .848, .795])[None, None] * (1 + (shade - 1) * .3 + .045 * tone + .03 * wear)[..., None] * (.80 + .20 * face)[..., None] * (1 - .16 * np.exp(-((v * 1000 - 5) / 4) ** 2) + .07 * np.exp(-(((.2 - v) * 1000 - 11) / 4) ** 2))[..., None] * (1 - .06 * np.clip(pits, 0, 1) * face)[..., None]; keep('block_diff', c, 88)
    g = photo('beige_wall_001_Rough').mean(axis=2); keep('block_arm', np.dstack([.42 + .58 * face - .25 * np.clip(pits, 0, 1), np.clip(.5 + (g - g.mean()) * .9 + .06 * wear + .12 * (1 - face), 0, 1), np.clip(H / 7, 0, 1)]), 90)

def vinyl(N=2048):  # 1.2 m square: the leathery emboss of mat covers, and the slow ripples of a cover over foam
    n = np.tile(shrink(photo('leather_white_nor_gl'), 4), (4, 4, 1)); n = (n - n.mean(axis=(0, 1))) * 2.2 + [.5, .5, 1]; H = clouds(N, 4, 2) * 4 + clouds(N, 14, 2) * .5; keep('vinyl_nor', lean(slope(H, .8), n), 88)
    r = np.tile(shrink(photo('leather_white_Rough'), 4), (4, 4, 1)).mean(axis=2); rub = np.clip(clouds(N, 6, 5), -1, 1); keep('vinyl_arm', np.dstack([np.ones_like(r), np.clip(.58 + (r - r.mean()) * .8 + rub * .025, 0, 1), np.zeros_like(r)]), 86)

def stitches(x, y, at, tall=1.6, long=16, gap=4):  # a row of thread along x (pixels), and the pucker each one pulls
    k = (x % long) / (long - gap); on = np.clip(np.sin(np.clip(k, 0, 1) * np.pi), 0, 1) ** .45 * np.exp(-((y - at) / tall) ** 2); hole = np.exp(-(((x % long) - (long - gap / 2)) / 2.2) ** 2 - ((y - at) / 2.2) ** 2); return on, hole
def trim():  # 32 cm long, eight strips 4 cm wide: what runs along the edges of sewn and laminated things. Greys, tinted by the material.
    W, B = 1024, 128; x, y = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(B, dtype=np.float32)); H = np.zeros((B * 8, W), np.float32); C = np.ones((B * 8, W, 3), np.float32); Q = np.full((B * 8, W), .62, np.float32); c = y - 63.5; grain = clouds(1024, 96, 3)
    def row(i, h, col, rough): s = slice(i * B, i * B + B); H[s] = h; C[s] = col if col.ndim == 3 else col[..., None]; Q[s] = rough
    flat = np.ones_like(x); waves = clouds(1024, 6, 3)[:B]
    # 0 a folded seam, stitched down on both sides
    h = 5 / (1 + np.exp(-(c + 1) * 1.1)) * (1 - np.clip((c - 1) / 60, 0, 1)); a1, o1 = stitches(x, c, 12); a2, o2 = stitches(x, c, 30); puck = -1.6 * np.exp(-((c - 12) / 5) ** 2) - 1.4 * np.exp(-((c - 30) / 5) ** 2); row(0, h + puck + 3 * (a1 + a2) - 2.5 * (o1 + o2) + waves * 1.2, (1 - .45 * np.exp(-((c + 1.5) / 2.2) ** 2)) * (1 - .5 * np.clip(o1 + o2, 0, 1)) * (1 + .38 * (a1 + a2)), .62 + .2 * (a1 + a2))
    # 1 piping: a cord wrapped in vinyl, sewn into the edge
    cord = np.sqrt(np.clip(1 - (c / 15) ** 2, 0, 1)) * 14; b1, p1 = stitches(x, np.abs(c), 25); row(1, cord + 2.4 * b1 - 2 * p1 - 2.5 * np.exp(-((np.abs(c) - 18) / 3) ** 2) + waves, (1 - .5 * np.exp(-((np.abs(c) - 17) / 2.5) ** 2)) * (1 + .3 * b1) * (1 - .4 * p1), .58 + .2 * b1)
    # 2 webbing: a herringbone strap
    z = np.abs(((x + 0) % 16) - 8); weave = np.sin((y * 1.0 + z * 1.0) * np.pi / 4); edge = np.clip((54 - np.abs(c)) / 2, 0, 1); b2, p2 = stitches(x, np.abs(c), 45); row(2, edge * (6 + 1.1 * weave) + 2 * b2 - 2 * p2, .9 + .1 * weave + .25 * b2 - .3 * p2 - .3 * (1 - edge), .92 * flat)
    # 3 hook and loop
    fuzz = R.normal(0, 1, x.shape).astype(np.float32); fuzz = (fuzz + np.roll(fuzz, 1, 1) + np.roll(fuzz, 1, 0) + np.roll(fuzz, (1, 1), (0, 1))) / 2; e3 = np.clip((56 - np.abs(c)) / 2, 0, 1); b3, p3 = stitches(x, np.abs(c), 50); row(3, e3 * (5 + fuzz * 1.3 * (np.abs(c) < 44)) + 2 * b3, .86 + .12 * np.clip(fuzz, -1, 1) + .2 * b3 - .3 * (1 - e3), .97 * flat)
    # 4 a zip
    tooth = ((x % 8) < 4.6) * (np.abs(c + 1.5 * np.sign((x % 16) - 8)) < 6); tape = np.clip((40 - np.abs(c)) / 2, 0, 1); b4, _ = stitches(x, np.abs(c), 32); row(4, tape * 2 + 7 * tooth + 2 * b4, np.where(tooth, 1.25, .62 + .1 * np.sin(x * np.pi / 3) * tape + .25 * b4), np.where(tooth, .35, .9))
    # 5 the edge of birch ply, in its own colours
    lay = np.floor(y / 128 * 13).astype(int); g5 = clouds(1024, 48, 4); streak = np.repeat(noise(1024, 256)[:, :1], W, 1)[:B] * 0; end = (lay % 2 == 1); base = np.where(end[..., None], [.50, .31, .16], [.80, .62, .40]); pores = np.clip(R.normal(0, 1, x.shape), -2, 2) * np.where(end, .10, .035); glue = np.exp(-(((y / 128 * 13) % 1) / .1) ** 2); row(5, -2.2 * glue + pores * 4 + g5[:B] * .6, (base * (1 + pores + g5[:B] * .08)[..., None] * (1 - .55 * glue)[..., None]).astype(np.float32), .72 * flat)
    # 6 binding tape folded over an edge, zigzag stitched
    zig = 12 * (np.abs(((x % 32) / 16) - 1) * 2 - 1); d6 = np.abs(c - zig) / 2.2; th = np.exp(-d6 ** 2); rib = np.sin(x * np.pi / 3.2); e6 = np.clip((50 - np.abs(c)) / 4, 0, 1); row(6, e6 * (5 + .7 * rib) + 3.4 * th, .84 + .07 * rib + .3 * th - .35 * (1 - e6), .88 * flat)
    # 7 twisted rope
    s7 = ((x + y * .9) % 40) / 40; twist = np.sin(s7 * np.pi) ** .6; fib = np.sin((x * .9 - y * 1.7) * .9); row(7, twist * 9 + fib * .8, .55 + .45 * twist + .05 * fib, .95 * flat)
    H += grain[:, :] * .35; keep('trim_diff', C * .8, 90); keep('trim_nor', slope(H, .55), 90); keep('trim_arm', np.dstack([np.ones_like(H), np.clip(Q, 0, 1), np.zeros_like(H)]), 86)

def grit(N=1024):  # what years of use look like, 1 m square: red smudges, green scratches and scuffs, blue chalk
    smudge = np.clip(.5 + clouds(N, 5, 6) * .55, 0, 1); S = np.zeros((N, N), np.float32)
    for i in range(520):
        n = int(R.uniform(10, 260)); a = R.normal(0, .5) if i % 3 else R.uniform(0, 3.1); bend = R.normal(0, .004); x0, y0 = R.integers(N, size=2); t = np.arange(n); ang = a + bend * t; px = (x0 + np.cumsum(np.cos(ang))).astype(int) % N; py = (y0 + np.cumsum(np.sin(ang))).astype(int) % N; k = R.uniform(.15, 1) ** 2 * np.sin(np.pi * (t + .5) / n) ** .5; w = 1 if i % 6 else int(R.integers(2, 6))
        for q in range(w): np.maximum.at(S, ((py + q) % N, px), k * (1 if w == 1 else .55))
    fine = R.normal(0, 1, (N, N)).astype(np.float32); fine = (fine + np.roll(fine, 1, 0) + np.roll(fine, 1, 1) + np.roll(fine, (1, 1), (0, 1))) / 4; dust = np.clip(.5 + clouds(N, 11, 5) * .5 + fine * .26 + clouds(N, 90, 2) * .16, 0, 1); keep('grit', np.dstack([smudge, np.clip(S, 0, 1), dust]), 90)
def veneer(): a = shrink(photo('white_maple_veneer_Diffuse'), 2); a = a / a.mean(axis=(0, 1)); keep('veneer_diff', np.array([.80, .66, .47]) * (1 + (a - 1) * 1.7), 86)  # birch ply's face
def slat():  # oak for the wall battens, grain running up the picture, 1.3 m square
    a = shrink(photo('oak_veneer_01_Diffuse'), 2); m = a.mean(axis=(0, 1)); a = m * (1 + (a / m - 1) * 1.35) * np.array([1.06, .98, .88]); keep('slat_diff', a, 86); keep('slat_nor', slope(a.mean(axis=2) * 9, .5), 86)

try: [f() for n, f in (('maple', maple), ('block', block), ('vinyl', vinyl), ('trim', trim), ('grit', grit), ('veneer', veneer), ('slat', slat)) if len(A) < 4 or n in A[3:]]
except Exception: SAY.append(traceback.format_exc())
if len(A) > 2: open(A[2], 'w').write('\n'.join(SAY) + '\nend')
