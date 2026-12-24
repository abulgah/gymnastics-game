# Builds the gym's equipment in detail, seam by seam and bolt by bolt, and saves it as client/models/equipment.glb.
#   blender -b --factory-startup -P tools/equipment.py -- client/models/equipment.glb [report.txt]
# Everything is in the game's metres, y up. Shapes that stay put are placed in the room; apparatus that comes and goes is built round its own middle.
# Meshes are named group|finish. client/kit.js makes the finishes. A group ending in ~ is small hardware that isn't in the baked light.
# Every point carries how used it is there: a worn edge, chalk, dirt, and how boxed in it is.
import bpy, json, math, os, struct, sys, time, traceback
import numpy as np
from mathutils.bvhtree import BVHTree
A = sys.argv[sys.argv.index('--') + 1:]; OUT = A[0]; LOG = A[1] if len(A) > 1 else None; T0 = time.time(); SAY = []
R = np.random.default_rng(11); PI = math.pi; G = {}; NOW = ['']; XF = [np.eye(4)]
V = lambda *a: np.array(a, np.float64)

# ---- placing things
def rot(ax, a):
    c, s = math.cos(a), math.sin(a); m = np.eye(4); i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[ax]; m[i, i] = m[j, j] = c; m[i, j] = -s; m[j, i] = s; return m
def move(x=0, y=0, z=0): m = np.eye(4); m[:3, 3] = (x, y, z); return m
class at:
    def __init__(s, x=0, y=0, z=0, ry=0, rx=0, rz=0, m=None): s.m = (m if m is not None else np.eye(4)) @ np.eye(4); s.m = move(x, y, z) @ rot('y', ry) @ rot('z', rz) @ rot('x', rx) @ s.m
    def __enter__(s): XF.append(XF[-1] @ s.m)
    def __exit__(s, *a): XF.pop()
class group:
    def __init__(s, n): s.n = n
    def __enter__(s): s.was = NOW[0]; NOW[0] = s.n
    def __exit__(s, *a): NOW[0] = s.was
def toward(d):  # a frame whose y points along d
    d = np.asarray(d, float); d = d / np.linalg.norm(d); a = V(1, 0, 0) if abs(d[0]) < .9 else V(0, 0, 1); x = np.cross(a, d); x /= np.linalg.norm(x); z = np.cross(x, d); m = np.eye(4); m[:3, 0] = x; m[:3, 1] = d; m[:3, 2] = z; return m
def put(mat, P, N, UV, W, T, small=False):
    P, N, UV, W, T = (np.asarray(a) for a in (P, N, UV, W, T)); P = P.reshape(-1, 3); N = N.reshape(-1, 3); UV = UV.reshape(-1, 2); W = W.reshape(-1, 3); X = XF[-1]; P = P @ X[:3, :3].T + X[:3, 3]; N = N @ X[:3, :3].T; N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); ok = np.linalg.norm(f, axis=1) > 1e-12; T = T[ok]; f = f[ok]; bad = (f * N[T].sum(1)).sum(1) < 0; T = T.copy(); T[bad] = T[bad][:, ::-1]
    g = NOW[0]; g = g + '~' if small and not g.endswith('~') else g; G.setdefault((g, mat), []).append((P, N, UV, np.clip(W, 0, 1), T))
def quads(a, b): i, j = np.meshgrid(np.arange(a - 1), np.arange(b - 1), indexing='ij'); k = (i * b + j).ravel(); return np.vstack([np.stack([k, k + b, k + b + 1], 1), np.stack([k, k + b + 1, k + 1], 1)])
def smooth(P, T):
    u, inv = np.unique(np.round(P, 6), axis=0, return_inverse=True); inv = inv.reshape(-1); f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); n = np.zeros((len(u), 3)); [np.add.at(n, inv[T[:, k]], f) for k in range(3)]; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); return n[inv]
PH = R.uniform(0, 9, (6, 3)); FR = R.normal(0, 1, (6, 3))
def wave(P, s=1.): return sum(np.sin((P * FR[i] * s * (1 + .5 * i)).sum(-1) * 2.2 + PH[i].sum()) for i in range(6)) / 6  # a slow, random ripple
call = lambda f, P, N: f(P, N) if callable(f) else np.full(len(P), float(f))

# ---- shapes
def line(L, r, seg, n):
    a = L / 2 - r; c = a + np.tan(np.linspace(0, PI / 4, seg + 1)) * r; near = min(2.4 * r, a * .5); mid = np.linspace(-(a - near), a - near, n + 1); q = np.concatenate([-c[::-1], mid if n > 1 or r > .012 else [], c]); q = np.sort(q); return q[np.concatenate([[True], np.diff(q) > 1e-6])]
def rbox(mat, w, h, d, r=.004, seg=2, n=(1, 1, 1), puff=None, edge=1., chalk=0, dirt=0, small=False):
    seg = 1 if small else seg
    H = V(w, h, d) / 2; r = min(r, *(H * .96)); L = [line(2 * H[i], r, seg, n[i]) for i in range(3)]; off = R.uniform(0, 1, 3); P, N, UV, E, T = [], [], [], [], []; k = 0
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3; a, b = np.meshgrid(L[u], L[v], indexing='ij')
        for s in (-1, 1):
            p = np.zeros((a.size, 3)); p[:, ax] = s * H[ax]; p[:, u] = a.ravel(); p[:, v] = b.ravel(); q = np.clip(p, -(H - r), H - r); m = p - q; m /= np.linalg.norm(m, axis=1, keepdims=True); p = q + m * r
            t = quads(len(L[u]), len(L[v])); P.append(p); N.append(m); UV.append({0: p[:, [2, 1]], 1: p[:, [0, 2]], 2: p[:, [0, 1]]}[ax] + off[:2]); E.append(np.clip((1 - np.abs(m).max(1)) / .25, 0, 1) * edge); T.append(t + k if s > 0 else t[:, ::-1] + k); k += len(p)
    P, N, UV, E, T = np.vstack(P), np.vstack(N), np.vstack(UV), np.concatenate(E), np.vstack(T); W = np.stack([E, call(chalk, P, N), call(dirt, P, N)], 1)
    if puff is not None: P = P + N * puff(P, N)[:, None]; N = smooth(P, T)
    put(mat, P, N, UV, W, T, small)
def frames(p, closed):
    t = np.roll(p, -1, 0) - np.roll(p, 1, 0) if closed else np.gradient(p, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-12); a = V(0, 1, 0) if abs(t[0][1]) < .9 else V(1, 0, 0); n = np.zeros_like(p); q = a - t[0] * (a @ t[0]); n[0] = q / np.linalg.norm(q)
    for i in range(1, len(p)): q = n[i - 1] - t[i] * (n[i - 1] @ t[i]); n[i] = q / np.linalg.norm(q)
    return t, n, np.cross(t, n)
def tube(mat, pts, r, n=12, closed=False, caps=True, chalk=0, dirt=0, edge=0, small=False):
    p = np.asarray(pts, float); t, a, b = frames(p, closed); r = np.broadcast_to(np.asarray(r, float), (len(p),))
    if closed: p, a, b, r = (np.concatenate([q, q[:1]]) for q in (p, a, b, r))
    th = np.linspace(0, 2 * PI, n + 1); N = a[:, None] * np.cos(th)[None, :, None] + b[:, None] * np.sin(th)[None, :, None]; P = p[:, None] + N * r[:, None, None]; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); UV = np.stack(np.broadcast_arrays(s[:, None], th[None] * float(r.max())), -1) + R.uniform(0, 1, 2); q = P.reshape(-1, 3); m = N.reshape(-1, 3)
    put(mat, q, m, UV, np.stack([np.full(len(q), float(edge)), call(chalk, q, m), call(dirt, q, m)], 1), quads(len(p), n + 1), small)
    if caps and not closed:
        for i, s in ((0, -1), (-1, 1)): c = np.vstack([p[i][None], P[i]]); put(mat, c, np.tile(t[i] * s, (len(c), 1)), c[:, :2], np.tile([.4, 0, 0], (len(c), 1)), np.array([[0, k, k + 1] for k in range(1, n + 1)]), small)
def bar(mat, a, b, r, n=14, **k): a, b = V(*a), V(*b); tube(mat, a + (b - a) * np.linspace(0, 1, k.pop('cut', 2))[:, None], r, n, **k)
def lathe(mat, prof, n=24, crisp=35, small=False, chalk=0, dirt=0, edge=1., flat=False):  # (radius, height) from the bottom up
    p = np.asarray(prof, float); d = np.diff(p, axis=0); keep = np.linalg.norm(d, axis=1) > 1e-9; p = np.vstack([p[:1], p[1:][keep]]); d = np.diff(p, axis=0); m = np.stack([d[:, 1], -d[:, 0]], 1); m /= np.linalg.norm(m, axis=1, keepdims=True); pts, nor, wear, seg = [], [], [], []; K = len(d)
    for i in range(K):
        a = m[i]; b = m[i]; wa = wb = 0
        if i: k = m[i - 1] @ m[i]; a = m[i] + m[i - 1] if k > math.cos(math.radians(crisp)) else m[i]; wa = float(k < .95 and np.cross(m[i - 1], m[i]) > 0)
        if i < K - 1: k = m[i + 1] @ m[i]; b = m[i] + m[i + 1] if k > math.cos(math.radians(crisp)) else m[i]; wb = float(k < .95 and np.cross(m[i], m[i + 1]) > 0)
        pts += [p[i], p[i + 1]]; nor += [a / np.linalg.norm(a), b / np.linalg.norm(b)]; wear += [wa, wb]
    pts, nor, wear = np.array(pts), np.array(nor), np.array(wear) * edge; th = np.linspace(0, 2 * PI, n + 1); half = PI / n if flat else 0; rows = []
    s = np.repeat(np.cumsum(np.concatenate([[0], np.linalg.norm(d, axis=1)])), 2)[1:-1]; big = p[:, 0].max(); off = R.uniform(0, 1, 2)
    for f in (range(n) if flat else [None]):
        a = th[[f, f + 1]] if flat else th; an = np.full(2, th[f] + half) if flat else th
        P = np.stack([pts[:, :1] * np.cos(a), np.repeat(pts[:, 1:], len(a), 1), pts[:, :1] * np.sin(a)], -1); N = np.stack([nor[:, :1] * np.cos(an), np.repeat(nor[:, 1:], len(a), 1), nor[:, :1] * np.sin(an)], -1); UV = np.stack(np.broadcast_arrays(a[None] * big, s[:, None]), -1) + off
        q = np.arange(len(a) - 1); T = np.vstack([np.vstack([np.stack([2 * i * len(a) + q, (2 * i + 1) * len(a) + q, (2 * i + 1) * len(a) + q + 1], 1), np.stack([2 * i * len(a) + q, (2 * i + 1) * len(a) + q + 1, 2 * i * len(a) + q + 1], 1)]) for i in range(K)]); P = P.reshape(-1, 3); N = N.reshape(-1, 3)
        put(mat, P, N, UV, np.stack([np.repeat(wear, len(a)), call(chalk, P, N), call(dirt, P, N)], 1), T, small)
def cyl(mat, r, h, n=24, b=.003, r2=None, **k):  # with bevelled rims
    r2 = r if r2 is None else r2; b = min(b, h * .3, r * .5, r2 * .5)
    if k.get('small'): return lathe(mat, [(r, 0), (r2, h - b), (r2 - b, h), (0, h)], min(n, 14), **k)
    lathe(mat, [(0, 0), (r - 4 * b if r > 5 * b else r * .4, 0), (r - b, 0), (r, b), (r + (r2 - r) * min(.3, 4 * b / h), min(5 * b, h * .4)), (r2 + (r - r2) * min(.3, 4 * b / h), max(h - 5 * b, h * .6)), (r2, h - b), (r2 - b, h), (r2 - 4 * b if r2 > 5 * b else r2 * .4, h), (0, h)], n, **k)
def ring(mat, r, w, n=32, m=8, axis=(0, 1, 0), c=(0, 0, 0), **k): t = np.linspace(0, 2 * PI, n, endpoint=False); X = toward(axis); tube(mat, (X[:3, 0] * np.cos(t)[:, None] + X[:3, 2] * np.sin(t)[:, None]) * r + V(*c), w, m, closed=True, **k)
def ribbon(mat, row, pts, nrm, width=.04, lift=.0012, closed=False, use=1., both=False, chalk=0, dirt=0, small=False):  # one strip of the trim picture, laid along a line
    p = np.asarray(pts, float); n = np.broadcast_to(np.asarray(nrm, float), p.shape).copy(); n /= np.linalg.norm(n, axis=1, keepdims=True)
    if closed: p = np.vstack([p, p[:1]]); n = np.vstack([n, n[:1]])
    t = np.gradient(p, axis=0)
    if closed: t[0] = t[-1] = p[1] - p[-2]
    t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-12); s = np.cross(n, t); s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-12); a = V(-.5, -.46, .46, .5); up = V(.0, 1, 1, .0) * lift; P = p[:, None] + s[:, None] * (a * width)[None, :, None] + n[:, None] * (up + .0002)[None, :, None]
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]) + R.uniform(0, .32); UV = np.stack(np.broadcast_arrays(L[:, None] / .32, (row + .5 + a[None] * use * .97) / 8), -1); N = np.repeat(n[:, None], 4, 1); q = P.reshape(-1, 3); m = N.reshape(-1, 3); W = np.stack([np.zeros(len(q)), call(chalk, q, m), call(dirt, q, m)], 1); put(mat, q, m, UV, W, quads(len(p), 4), small)
    if both: put(mat, q - m * .0016, -m, UV, W, quads(len(p), 4), small)
def strip(mat, pts, nrm, width, lift=.0015, closed=False, **k):  # a flat band, patterned in metres
    p = np.asarray(pts, float); n = np.broadcast_to(np.asarray(nrm, float), p.shape); t = np.gradient(p, axis=0)
    if closed: p = np.vstack([p, p[:1]]); n = np.vstack([n, n[:1]]); t = np.vstack([t, t[:1]]); t[0] = t[-1] = p[1] - p[-2]
    s = np.cross(n, t); s /= np.linalg.norm(s, axis=1, keepdims=True); a = V(-.5, -.49, .49, .5); P = p[:, None] + s[:, None] * (a * width)[None, :, None] + n[:, None] * (V(0, 1, 1, 0) * lift + .0002)[None, :, None]; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); UV = np.stack(np.broadcast_arrays(L[:, None], a[None] * width), -1) + R.uniform(0, 1, 2); q = P.reshape(-1, 3); m = np.repeat(n[:, None], 4, 1).reshape(-1, 3); put(mat, q, m, UV, np.stack([np.zeros(len(q)), call(k.get('chalk', 0), q, m), call(k.get('dirt', 0), q, m)], 1), quads(len(p), 4), k.get('small', False))
def slab(mat, poly, thick, small=False, edge=.7):  # a convex plate standing in x and y
    p = np.asarray(poly, float); c = p.mean(0); K = len(p); a = (np.roll(p, -1, 0) - p); area = (p[:, 0] * np.roll(p, -1, 0)[:, 1] - p[:, 1] * np.roll(p, -1, 0)[:, 0]).sum(); o = np.stack([a[:, 1], -a[:, 0]], 1) * (1 if area > 0 else -1)
    for s in (-1, 1): P = np.array([[*c, s * thick / 2]] + [[*q, s * thick / 2] for q in p]); put(mat, P, np.tile([0, 0, s], (K + 1, 1)), P[:, :2], np.stack([np.r_[0, np.full(K, edge)], np.zeros(K + 1), np.zeros(K + 1)], 1), np.array([[0, i + 1, (i + 1) % K + 1] for i in range(K)]), small)
    for i in range(K): q, w = p[i], p[(i + 1) % K]; P = np.array([[*q, -thick / 2], [*w, -thick / 2], [*w, thick / 2], [*q, thick / 2]]); put(mat, P, np.tile([*o[i], 0], (4, 1)), P[:, [0, 2]], np.tile([edge, 0, 0], (4, 1)), np.array([[0, 1, 2], [0, 2, 3]]), small)
def helix(mat, a, b, r, wire, turns, n=12, m=6, cone=1., small=True): a, b = V(*a), V(*b); X = toward(b - a); L = np.linalg.norm(b - a); k = int(turns * n) + 1; t = np.linspace(0, 1, k); th = t * turns * 2 * PI; rr = r * (1 + (cone - 1) * t); tube(mat, a + np.stack([rr * np.cos(th), t * L, rr * np.sin(th)], 1) @ X[:3, :3].T, wire, m, small=small)
def bolt(p, axis=(0, 1, 0), s=.009, mat='steel', washer=True):
    with at(*p, m=toward(axis)):
        if washer: lathe('steel', [(s * 1.75, 0), (s * 1.75, .0022), (0, .0022)], 12, small=True)
        lathe(mat, [(s, .002), (s, .002 + s * .62), (s * .86, .002 + s * .75), (0, .002 + s * .75)], 6, small=True, flat=True)
def loop(w, d, r, n=6, step=.22):  # round a rounded oblong lying flat: points and which way is out
    P, O = [], []; c = [(w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 1), (-w / 2 + r, -d / 2 + r, 2), (w / 2 - r, -d / 2 + r, 3)]
    for i, (x, z, k) in enumerate(c):
        for a in np.linspace(0, PI / 2, n): a += k * PI / 2; O.append([math.cos(a), 0, math.sin(a)]); P.append([x + r * math.cos(a), 0, z + r * math.sin(a)])
        q = c[(i + 1) % 4]; a = (k + 1) * PI / 2; o = V(math.cos(a), 0, math.sin(a)); p0 = V(x, 0, z) + r * o; p1 = V(q[0], 0, q[1]) + r * o; m = int(np.linalg.norm(p1 - p0) / step)
        for j in range(1, m): P.append(p0 + (p1 - p0) * j / m); O.append(o)
    return np.array(P), np.array(O)
def spot(x, z, rx, rz, k=1.): return lambda P, N: k * np.exp(-((P[:, 0] - x) / rx) ** 2 - ((P[:, 2] - z) / rz) ** 2) * (N[:, 1] > .3)
def low(y0, y1, k=1.): return lambda P, N: k * np.clip((y1 - P[:, 1]) / (y1 - y0), 0, 1)

# ---- sewn things
def handle(p, out, along=(1, 0, 0), span=.26, mat='trim_black'):
    p, o, a = V(*p), V(*out), V(*along); t = np.linspace(0, 1, 13); bulge = np.sin(t * PI) ** .7 * .032 + .002; ribbon(mat, 2, p + a * ((t - .5) * span)[:, None] + o * bulge[:, None] - V(0, 1, 0) * (np.sin(t * PI) * .012)[:, None], np.tile(o, (13, 1)), .034, .001, both=True, small=True)
    for s in (-1, 1): ribbon(mat, 2, p + a * (s * (span / 2 + V(-.012, .045)))[:, None], np.tile(o, (2, 1)), .036, .002, small=True)
def pad(col, w, h, d, r=.035, seams=(), white=0., handles=(), chalk=0, dirt=0, trim=None, puff=.0035, lay=.24, strips=True):
    """A covered foam mat, its underside at y = 0: puffed cover, piping round the top, stitched folds, white safety strips, carry handles."""
    trim = trim or col; n = (max(1, round(w / lay)), 1, max(1, round(d / lay))); ph = R.uniform(0, 50, 3)
    def give(P, N):
        k = wave(P + ph, 2.2) * puff - puff
        for s in seams: k = k - .007 * np.exp(-((P[:, 0] - s) / .05) ** 2) * (N[:, 1] > .5)
        return np.where(N[:, 1] < -.5, 0, np.where(N[:, 1] > .5, k, k * .3 + .004 * np.cos(P[:, 1] / h * PI)))
    seat = (lambda P, N: call(dirt, P, N) + .55 * np.clip((.03 - P[:, 1] - h / 2) / .06, 0, 1) * (np.abs(N[:, 1]) < .6))
    with at(0, h / 2, 0): rbox('vin_' + col, w, h, d, r, 3, n, give, .8, chalk, seat)
    q = r * .7071; p, o = loop(w - 2 * (r - q), d - 2 * (r - q), r); y = h - (r - q) - puff * .8; tube('vin_' + trim, p + V(0, y, 0), .0042, 6, closed=True, edge=.5, small=True)
    i, o2 = loop(w - 2 * r - .03, d - 2 * r - .03, .03); ribbon('trim_' + trim, 0, i + V(0, h - puff * 1.1, 0), V(0, 1, 0), .034, .0012, closed=True, chalk=chalk)
    for sx in (-1, 1):
        for sz in (-1, 1): a = V(sx, 0, sz) / math.sqrt(2); c = V(sx * (w / 2 - r), 0, sz * (d / 2 - r)) + a * r; ribbon('trim_' + trim, 0, np.array([c + V(0, .012, 0), c + V(0, h - r * 1.1, 0)]), a, .026, .001, use=.7)
    for s in seams:
        z = np.linspace(-d / 2 + r, d / 2 - r, 9); ribbon('trim_' + trim, 1, np.stack([np.full(9, s), np.full(9, h - .0085), z], 1), V(0, 1, 0), .04, .004, chalk=chalk)
        for sz in (-1, 1): ribbon('trim_' + trim, 1, np.array([[s, .01, sz * d / 2], [s, h - r * .8, sz * d / 2]]), V(0, 0, sz), .04, .003)
    if white:
        for sz in (-1, 1): x = np.linspace(-w / 2 + r, w / 2 - r, n[0] + 1); z = sz * (d / 2 - r - .035 - white / 2); strip('vin_white', np.stack([x, np.full_like(x, h - puff), np.full_like(x, z)], 1), V(0, 1, 0), white, .0016, chalk=chalk, dirt=.35); [ribbon('trim_white', 0, np.stack([x, np.full_like(x, h - puff + .0012), np.full_like(x, z + e * (white / 2 - .009))], 1), V(0, 1, 0), .016, .0008, use=.4) for e in (-1, 1)]
    for x, sz in handles: handle((x, h * .5, sz * (d / 2 + .004)), (0, 0, sz))

# ---- the vault: table, springboard, landing mat (the board is x = 0; the table's rules are in shared/vault.js)
def bez(*p): t = np.linspace(0, 1, 26)[:, None]; k = len(p) - 1; return sum(math.comb(k, i) * (1 - t) ** (k - i) * t ** i * V(*q) for i, q in enumerate(p))
def table():
    s = np.vstack([bez((-.5, -.3), (-.62, -.18), (-.62, 0), (-.44, .03)), bez((-.44, .03), (-.1, .1), (.4, .13), (.56, .12)), bez((.56, .12), (.66, .11), (.64, 0)), bez((.64, 0), (.6, -.12)), bez((.6, -.12), (-.3, -.16)), bez((-.3, -.16), (-.5, -.3))]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(s, axis=0), axis=1))]); K = 132; u = np.linspace(0, L[-1], K, endpoint=False); s = np.stack([np.interp(u, L, s[:, i]) for i in (0, 1)], 1)
    t = np.roll(s, -1, 0) - np.roll(s, 1, 0); n = np.stack([-t[:, 1], t[:, 0]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True); n *= np.sign(((s - s.mean(0)) * n).sum()); [n.__iadd__(0) for _ in ()]
    for _ in range(3): n = n + .5 * (np.roll(n, 1, 0) + np.roll(n, -1, 0)); n /= np.linalg.norm(n, axis=1, keepdims=True)
    a = np.linspace(-PI / 2, 0, 6); z = np.concatenate([-.39 + .07 * np.sin(a), np.linspace(-.39, .39, 13)[1:-1], .39 + .07 * np.sin(-a[::-1])]); o = np.concatenate([.05 * np.cos(a), np.full(11, .05), .05 * np.cos(a[::-1])]); s1, n1, u1 = np.vstack([s, s[:1]]), np.vstack([n, n[:1]]), np.r_[u, L[-1]]
    P = np.zeros((K + 1, len(z), 3)); P[..., :2] = s1[:, None] + n1[:, None] * o[None, :, None]; P[..., 2] = z; UV = np.stack(np.broadcast_arrays(u1[:, None], z[None]), -1); q = P.reshape(-1, 3); T = quads(K + 1, len(z)); f = np.cross(q[T[:, 1]] - q[T[:, 0]], q[T[:, 2]] - q[T[:, 0]]); m = np.repeat(np.concatenate([n1, np.zeros((K + 1, 1))], 1)[:, None], len(z), 1).reshape(-1, 3)
    if (f * m[T[:, 0]]).sum() < 0: T = T[:, ::-1]
    sag = (wave(q * 1., 3.) * .0025 - .002 - .006 * np.exp(-((q[:, 0] + .3) / .22) ** 2 - (q[:, 2] / .3) ** 2)) * (np.abs(q[:, 2]) < .42) * (m[:, 1] > .2); q = q + m * sag[:, None]; N = smooth(q, T); hands = .95 * np.exp(-((q[:, 0] + .28) / .27) ** 2 - (q[:, 2] / .27) ** 2) * (N[:, 1] > .3); W = np.stack([np.exp(-((np.abs(q[:, 2]) - .44) / .014) ** 2) * .8, hands, .3 * (N[:, 1] < -.2)], 1); put('vin_red', q, N, UV, W, T)
    for e in (-1, 1):  # the sides
        c = s.mean(0); g = np.linspace(0, 1, 7); P = np.zeros((7, K + 1, 3)); P[..., :2] = c + (s1 - c)[None] * g[:, None, None]; P[..., 2] = e * (.46 + .006 * (1 - g ** 2))[:, None]; q = P.reshape(-1, 3); T = quads(7, K + 1); N = np.tile([0, 0, e], (len(q), 1)).astype(float); put('vin_red', q, N, q[:, :2], np.zeros((len(q), 3)) + [0, .05, .1], T)
        w3 = np.concatenate([s + n * .0365, np.full((K, 1), e * .4395)], 1); tube('vin_white', w3, .0045, 6, closed=True, edge=.4, small=True); ribbon('trim_red', 0, np.concatenate([s + n * .0505, np.full((K, 1), e * .372)], 1), np.concatenate([n, np.zeros((K, 1))], 1), .034, .001, closed=True, chalk=lambda P, N: .7 * np.exp(-((P[:, 0] + .28) / .27) ** 2) * (N[:, 1] > .3))
    k = np.argmin(np.abs(s[:, 0] - .2) + 9 * (n[:, 1] < 0)); zz = np.linspace(-.36, .36, 7); ribbon('trim_red', 0, np.stack([np.full(7, s[k, 0]), np.full(7, s[k, 1] + .0495), zz], 1), V(*n[k], 0), .034, .001)
def vault():
    X, Y = 1.25, 1.25; F = X + .36
    with group('vault'):
        with at(X + .3, Y - .13, 0): table()
        for e in (-1, 1):
            with at(F, .062, e * .37): rbox('paint_navy', 1.16, .06, .08, .006, dirt=.5)
            for x in (-1, 1):
                with at(F + x * .5, 0, e * .37): cyl('rubber', .036, .02, 20, .004); cyl('steel', .011, .05, 10, .001, small=True)
                bolt((F + x * .47, .092, e * .37), s=.008);
        for x in (-.3, .3):
            with at(F + x, .062, 0): rbox('paint_navy', .08, .058, .68, .006, dirt=.5)
        with at(F, .1, 0): rbox('paint_navy', .46, .018, .46, .004, dirt=.3); [bolt((x * .19, .009, z * .19), s=.011) for x in (-1, 1) for z in (-1, 1)]
        for x in (-1, 1):  # transport wheels
            with at(F + .62, .05, x * .28, rx=PI / 2): cyl('rubber', .042, .03, 24, .006, small=True); cyl('steel', .016, .034, 12, .002, small=True)
        with at(F, .1, 0):
            cyl('paint_navy', .105, .56, 36, .004); ring('paint_navy', .107, .007, 36, 6, c=(0, .012, 0))
            for a in range(4):
                with at(ry=a * PI / 2 + PI / 4): slab('paint_navy', [(.1, .01), (.2, .01), (.2, .03), (.115, .17), (.1, .17)], .009)
            prof = [(.112, .1), (.140, .1), (.150, .112), (.154, .16), (.150, .215), (.146, .235), (.150, .255), (.154, .31), (.150, .365), (.146, .385), (.150, .405), (.154, .455), (.150, .505), (.140, .518), (.112, .518)]; lathe('vin_blue', prof, 40, 80, dirt=low(.1, .3, .5)); [ring('trim_blue', .147, .003, 40, 5, c=(0, y, 0)) for y in (.235, .385)]
            a = 2.2; o = V(math.cos(a), 0, math.sin(a)); ribbon('trim_navy', 3, np.array([o * .1545 + V(0, y, 0) for y in np.linspace(.105, .512, 7)]), o, .045, .003)
        with at(F, .655, 0):
            lathe('steel', [(.078, 0), (.128, 0), (.132, .004), (.132, .02), (.132, .038), (.128, .042), (.078, .042)], 36); [bolt((.13 * math.cos(a), .021, .13 * math.sin(a)), (math.cos(a), 0, math.sin(a)), .008) for a in (0, PI)]
            with at(.1, .02, .1, ry=-PI / 4): bar('steel', (0, 0, 0), (.1, .012, 0), .007, 10, small=True); bar('steel', (.1, .012, 0), (.17, -.05, 0), .006, 10, small=True)
            with at(.17, -.032, .17): lathe('paint_red', [(0, -.021), (.012, -.018), (.02, -.006), (.02, .006), (.012, .018), (0, .021)], 16, 90, small=True)
        with at(F, .69, 0): lathe('chrome', [(.074, 0), (.074, .06), (.074, .2), (.074, .27)], 36)
        for e in (-1, 1): [cyl_at('rubber', (F, .715 + i * .032, e * .0735), (0, 0, e), .0065, .0015) for i in range(7)]
        with at(F - .02, Y - .31, 0): rbox('paint_navy', .52, .03, .52, .006); lathe('paint_navy', [(.074, -.05), (.1, -.05), (.104, -.046), (.12, -.014), (.074, -.014)], 32); [bolt((x * .2, -.015, z * .2), (0, -1, 0), .009) for x in (-1, 1) for z in (-1, 1)]
    with group('landing'):
        with at(5.9, 0, 0):
            pad('blue', 6.4, .2, 2.6, .045, (-1.07, 1.07), .2, [(x, z) for x in (-2.55, -.0, 2.55) for z in (-1, 1)], chalk=spot(-1.1, 0, 1.0, .5, .75), dirt=spot(-.9, 0, 1.6, .7, .5), trim='navy')
            for sx in (-1, 1): ribbon('trim_navy', 3, np.array([[sx * 3.2, .06, z] for z in np.linspace(-1.1, 1.1, 5)]), V(sx, 0, 0), .06, .004)
            for x in (-3., -1.9, 1.9, 3.):  # vents
                for e in (-1, 1):
                    with at(x, .1, e * 1.3, rx=e * PI / 2): lathe('steel', [(.009, .002), (.013, .005), (.017, .004), (.018, 0)], 18, 80, small=True)
def cyl_at(mat, p, axis, r, h, n=12, **k):
    with at(*p, m=toward(axis)): cyl(mat, r, h, n, min(.002, h * .3), small=True, **k)
def edged(mat, w, h, d, edge='trim_ply'):  # a sheet of ply with its layers showing
    rbox(mat, w, h, d, .002, 1, (2, 1, 1), dirt=.25)
    for e in (-1, 1): ribbon(edge, 5, np.array([[-w / 2 + .002, 0, e * d / 2], [w / 2 - .002, 0, e * d / 2]]), V(0, 0, e), h * .9, .0002); ribbon(edge, 5, np.array([[e * w / 2, 0, -d / 2 + .002], [e * w / 2, 0, d / 2 - .002]]), V(e, 0, 0), h * .9, .0002)
COILS = [(x, z) for x in (.1, .3, .49) for z in (-.21, 0, .21)]
def board(simple=False):
    with group('board_top'):
        with at(rz=.13):
            rbox('carpet_blue', 1.2, .042, .62, .016, 3, (8, 1, 4), chalk=spot(.28, 0, .3, .2, .7), dirt=spot(.2, 0, .6, .3, .4)); p, o = loop(1.2, .62, .03); ribbon('trim_navy', 6, p + V(0, -.004, 0), o, .034, .001, closed=True, use=.95)
            i, _ = loop(1.14, .56, .03); ribbon('trim_navy', 0, i + V(0, .021, 0), V(0, 1, 0), .022, .0008, closed=True, use=.55)
    with group('board_ply'):
        with at(rz=.13): edged('ply', 1.22, .024, .64); [bolt((x, -.012, z), (0, -1, 0), .008) for x, z in COILS]
    with group('board_base'):
        with at(0, .036, 0): edged('ply', 1.14, .024, .6); [bolt((x, .012, z * 1.25), s=.007) for x in (-.4, 0, .4) for z in (-.21, .21)]
        with at(-.5, .058, 0, rz=.1): rbox('ply', .09, .026, .58, .004)
        for x in (-.5, 0, .5):
            with at(x, .012, 0): rbox('rubber', .05, .024, .58, .005)
    with group('board_coils'):
        for x, z in COILS: h = .1 + x * .131 - .0135 - .048; helix('steel', (x, .004, z), (x, h, z), .036, .0042, 4.5, 14, 7, .84); cyl_at('steel', (x, 0, z), (0, 1, 0), .043, .005, 22); cyl_at('steel', (x, h, z), (0, 1, 0), .036, .003, 22)

# ---- the beam: 5 m of suede, and what holds it up
def trestle(x, sign, top):
    rail = lambda a, b: bar('paint_navy', a, b, .02)
    with at(x, 0, 0):
        with at(0, .052, 0): rbox('paint_navy', .115, .066, 1.24, .008, 2, (1, 1, 4), dirt=.55)
        with at(0, .075, 0): cyl('paint_navy', .057, .55, 32, .003); ring('paint_navy', .06, .008, 32, 6, c=(0, .012, 0))
        with at(0, .58, 0): lathe('rubber', [(.04, 0), (.064, 0), (.066, .004), (.066, .046), (.062, .05), (.04, .05)], 32)
        with at(0, .63, 0): lathe('chrome', [(.038, 0), (.038, .1), (.038, .3), (.038, top - .29 - .63)], 32)
        for i in range(8): cyl_at('rubber', (sign * .0374, .68 + .045 * i, 0), (sign, 0, 0), .0065, .0012)
        with at(0, top - .265, 0): rbox('paint_navy', .19, .05, .15, .008)
        with at(0, top - .23, 0): rbox('rubber', .172, .026, .13, .005)
        for e in (-1, 1):
            with at(0, .016, e * .55): rbox('rubber', .15, .032, .18, .009, dirt=.5)
            with at(0, .052, e * .626): rbox('rubber', .128, .08, .022, .006)
            a, b = V(0, .5, e * .03), V(0, .085, e * .48); m = toward(b - a)
            with at(*((a + b) / 2), m=m): rbox('paint_navy', .05, float(np.linalg.norm(b - a)), .038, .005)
            for x2 in (-.035, .035): bolt((x2, .085, e * .55), s=.009)
            bolt((0, .537, e * .058), (0, 0, e), .013); lathe_at('paint_red', (0, .537, e * .083), (0, 0, e), [(0, 0), (.029, 0), (.032, .004), (.032, .016), (.028, .02), (0, .02)]); bar('paint_red', (0, .537, e * .093), (.09 * sign, .49, e * .093), .011, 12, small=True); lathe_at('rubber', (.09 * sign, .49, e * .093), (sign, -.5, 0), [(.0115, -.03), (.0135, -.028), (.0135, .012), (.011, .017), (0, .018)])
            for j in (-1, 1): bolt((j * .06, top - .262, e * .075), (0, 0, e), .01)
def lathe_at(mat, p, axis, prof, n=20):
    with at(*p, m=toward(axis)): lathe(mat, prof, n, small=True)
def suede(L, h, w, r=.009, chalk=.7):  # the top of the wood is y = 0
    used = lambda P, N: chalk * (N[:, 1] > .25) * (.62 + .38 * np.cos(P[:, 0] * 2.3 + 1)) + .28 * (np.abs(N[:, 2]) > .5) * np.clip(1 + P[:, 1] / (h * .5) , 0, 1)
    with at(0, -h / 2, 0): rbox('suede', L, h, w, r, 3, (40, 3, 2), lambda P, N: np.where(np.abs(N[:, 2]) > .4, .006 * np.cos(P[:, 1] / h * PI) * np.abs(N[:, 2]), -.0006), .6, used, lambda P, N: .5 * np.clip(-P[:, 1] / h, 0, 1) + .12)
    for e in (-1, 1): x = np.linspace(-L / 2 + .01, L / 2 - .01, 26); ribbon('trim_suede', 0, np.stack([x, np.full(26, -h + .014), np.full(26, e * (w / 2 + .0026))], 1), V(0, -.12, e), .02, .001, use=.5)
def beam():
    P0, TOP = .1, 1.25
    with group('beam_rail'):
        suede(5., .13, .1)
        with at(0, -.147, 0): rbox('alu', 4.98, .034, .106, .003, 1, (6, 1, 1))
        for y, w in ((-.171, .114), (-.133, .1)):
            with at(0, y, 0): rbox('alu', 4.98, .012, w, .002, 1, (6, 1, 1))
        for e in (-1, 1):
            with at(e * 2.508, -.086, 0): rbox('vin_navy', .034, .176, .118, .012, 3, (1, 2, 2), lambda P, N: .003 * (np.abs(N[:, 0]) > .5) * np.cos(P[:, 1] * 17) * np.cos(P[:, 2] * 25)); p, o = loop(.17, .108, .014)
            ribbon('trim_navy', 1, np.stack([np.full(len(p), e * 2.5225), p[:, 0] - .086, p[:, 2]], 1), V(e, 0, 0), .02, .002, closed=True, use=.8)
            for z in (-.03, .03): bolt((e * 2.526, -.15, z), (e, 0, 0), .006)
    with group('beam_fixed'):
        for w, x in ((4.2, -2.1), (4.2, 2.1)):
            with at(x, 0, 0): pad('blue', w, P0, 2.6, .028, (-1.05, 0, 1.05), .06, [(e * 1.6, z) for e in (-1, 1) for z in (-1, 1)], chalk=lambda P, N: .5 * np.exp(-(P[:, 2] / .5) ** 2) * (N[:, 1] > .3), dirt=.12, trim='navy', puff=.002)
        for x in (-5.4, 5.4):
            with at(x, 0, 0): pad('blue', 2.4, P0, 2.6, .028, (0,), .06, [(0, 1), (0, -1)], chalk=.12, dirt=.15, trim='navy', puff=.002)
        for x in (-4.2, 0, 4.2): ribbon('trim_navy', 3, np.array([[x, P0 - .001, z] for z in np.linspace(-1.24, 1.24, 9)]), V(0, 1, 0), .075, .003, chalk=.2)
        with at(0, P0, 0): [trestle(s * 1.75, s, TOP) for s in (-1, 1)]

# ---- uneven bars (sizes in shared/bars.js)
def cable(a, b, r=.0032):
    a, b = V(*a), V(*b); d = b - a; L = np.linalg.norm(d); d /= L; q = lambda s: a + d * s; bar('wire', q(.05), q(L - .5), r, 6, small=True); m = toward(d)
    with at(*q(L - .5), m=m): lathe('steel', [(0, 0), (.0062, .001), (.0062, .05), (.0045, .052)], 10, small=True)
    bar('steel', q(L - .45), q(L - .38), .0045, 8, small=True); bar('steel', q(L - .18), q(L - .075), .0045, 8, small=True)
    with at(*q(L - .38), m=m):  # the turnbuckle: an open body with a rod screwed into each end
        for e in (-1, 1):
            with at(e * .0115, .1, 0): rbox('steel', .006, .2, .015, .0025, small=True)
        for y in (0, .2):
            with at(0, y, 0): rbox('steel', .03, .024, .018, .005, small=True)
    ring('steel', .016, .004, 16, 6, axis=np.cross(d, V(0, 1, 0)), c=q(L - .058), small=True); ring('steel', .02, .0045, 16, 6, axis=(d[2], 0, -d[0]), c=b + V(0, .018, 0), small=True)
    with at(b[0], 0, b[2]): cyl('steel', .052, .007, 28, .002, small=True, dirt=.3); [bolt((.036 * math.cos(k), .006, .036 * math.sin(k)), s=.005, washer=False) for k in (.8, 2.9, 5)]
def bars():
    P0 = .1; B = {'low': (-.85, 1.7), 'high': (.85, 2.5)}
    for k in B:
        with group('bars_' + k):  # the rail lies along z, its middle at 0
            z = np.linspace(-1.15, 1.15, 56); grip = lambda P, N: .22 + .8 * np.exp(-((np.abs(P[:, 2]) - .22) / .42) ** 4) * (.75 + .25 * np.sin(P[:, 2] * 19)); tube('rail', np.stack([z * 0, z * 0, z], 1), .02, 24, chalk=grip, caps=False)
            for e in (-1, 1): lathe_at('chrome', (0, 0, e * 1.13), (0, 0, e), [(.0202, 0), (.0225, .002), (.0232, .02), (.0232, .05), (.0215, .055), (.019, .06), (.019, .09), (0, .09)], 24)
    with group('bars_fixed'):
        for w, x in ((4, -2), (4, 2)):
            with at(x, 0, 0): pad('blue', w, P0, 3.2, .028, (-1, 0, 1), .06, [(e * 1.5, z) for e in (-1, 1) for z in (-1, 1)], chalk=lambda P, N, x=x: .62 * np.exp(-((P[:, 0] + x) / 1.5) ** 2 - (P[:, 2] / .7) ** 2) * (N[:, 1] > .3), dirt=.12, trim='navy', puff=.002)
        for x in (-5.2, 5.2):
            with at(x, 0, 0): pad('blue', 2.4, P0, 3.2, .028, (0,), .06, [(0, 1), (0, -1)], chalk=.1, dirt=.15, trim='navy', puff=.002)
        for x in (-4, 0, 4): ribbon('trim_navy', 3, np.array([[x, P0 - .001, z] for z in np.linspace(-1.54, 1.54, 9)]), V(0, 1, 0), .075, .003, chalk=.2)
        for k, (x, y) in B.items():
            y += P0
            for s in (-1, 1):
                z = s * 1.24; o = np.sign(x)
                with at(x, 0, z):
                    with at(0, P0 + .008, 0): rbox('paint_navy', .42, .014, .17, .004, dirt=.4); [bolt((a * .175, .007, b * .055), s=.009) for a in (-1, 1) for b in (-1, 1)]
                    for a in (0, PI):
                        with at(0, P0 + .014, 0, ry=a): slab('paint_navy', [(.034, 0), (.16, 0), (.16, .012), (.045, .15), (.034, .15)], .008)
                    with at(0, P0 + .012, 0): lathe('paint_navy', [(.046, 0), (.046, .03), (.0375, .04), (.036, .1), (.035, .3), (.034, y - .8 - P0 - .1), (.034, y - .8 - P0)], 28, 60, dirt=low(0, .5, .4))
                    with at(0, y - .86, 0): lathe('steel', [(.026, 0), (.044, 0), (.047, .003), (.047, .02), (.047, .057), (.044, .06), (.026, .06)], 28)
                    lathe_at('steel', (o * .04, y - .83, 0), (o, 0, 0), [(.011, 0), (.011, .03), (.007, .032), (.007, .045)]); lathe_at('paint_red', (o * .083, y - .83, 0), (o, 0, 0), [(0, 0), (.02, 0), (.024, .004), (.024, .014), (.02, .018), (0, .019)], 10)
                    with at(0, y - .82, 0): lathe('chrome', [(.0235, 0), (.0235, .1), (.0235, .6), (.0235, .775)], 28)
                    for i in range(13): cyl_at('rubber', (0, y - .74 + i * .05, s * .0229), (0, 0, s), .0055, .0012, 10)
                    with at(0, y, 0):  # the cast head that holds the rail
                        rbox('steel', .058, .078, .046, .012, 3); lathe_at('steel', (0, 0, -s * .02), (0, 0, -s), [(.036, 0), (.036, .012), (.03, .02), (.0236, .022)], 28); bolt((0, 0, s * .023), (0, 0, s), .013); lathe('steel', [(.03, -.075), (.031, -.072), (.031, -.04), (.026, -.035)], 24); bolt((0, .039, 0), s=.007)
                        ring('steel', .013, .0035, 14, 6, axis=(0, 0, 1), c=(o * .036, .012, s * .012), small=True)
                cable((x, y, z), (o * 2.7, P0, s * 1.95)); cable((x, y, z), (o * 2.7, P0, s * 1.35))
        for s in (-1, 1):
            bar('chrome', (-.85, .55, s * 1.24), (.85, .55, s * 1.24), .019, 18); bar('paint_navy', (-.85, P0 + .05, s * 1.24), (.85, P0 + .05, s * 1.24), .02, 16, dirt=.4)
            for x in (-.85, .85):
                with at(x, .515, s * 1.24): lathe('steel', [(.0355, 0), (.046, 0), (.048, .003), (.048, .067), (.046, .07), (.0355, .07)], 24)
                bolt((x, .55, s * (1.24 + .047)), (0, 0, s), .009)

# ---- trampolines
def tramp(name, W, L, y):
    with group(name):
        p, o = loop(W - .08, L - .08, .12, 7, .4); tube('paint_navy', p + V(0, y - .04, 0), .03, 14, closed=True, edge=.12)
        for s in (-1, 1):  # frame pads: foam in vinyl, a length at a time, strapped underneath
            for along, span, cross in ((0, W, L), (1, L - .72, W)):
                k = max(1, round(span / 1.15)); w = span / k
                for i in range(k):
                    c = -span / 2 + w * (i + .5)
                    with (at(c, y + .03, s * (cross / 2 - .18)) if not along else at(s * (cross / 2 - .18), y + .03, c, ry=PI / 2)):
                        ph = R.uniform(0, 30, 3); rbox('vin_blue', w - .006, .066, .36, .028, 3, (5, 1, 3), lambda P, N: np.where(N[:, 1] > .3, .008 * np.cos(P[:, 0] / w * PI) ** .5 + .003 * wave(P + ph, 5), .003 * wave(P + ph, 5)), .8, .06, .15); q, _ = loop(w - .02, .345, .026, 5, .2); tube('vin_navy', q + V(0, .021, 0), .0036, 6, closed=True, edge=.4)
                        for e in (-1, 1): ribbon('trim_blue', 0, np.array([[e * (w / 2 - .045), .036, z] for z in np.linspace(-.13, .13, 5)]), V(0, 1, 0), .024, .001, use=.6)
                        for e in (-.3, .3): t = np.linspace(0, 1, 9); ribbon('trim_black', 2, np.stack([np.full(9, e * w), -.03 - .06 * np.sin(t * PI), -.12 + .27 * t], 1), V(0, -1, 0), .025, .0008, both=True, small=True)
        hx, hz = (W - .62) / 2, (L - .62) / 2; q, o = loop(2 * hx, 2 * hz, .02, 2, .3); ribbon('trim_white', 2, q + V(0, y + .001, 0) - o * .018, V(0, 1, 0), .036, .001, closed=True, both=True)
        def spring(a, b): d = b - a; helix('steel', a + d * .14, b - d * .14, .0095, .0023, 6, 5, 3); bar('steel', a, a + d * .15, .002, 4, small=True); bar('steel', b - d * .15, b, .002, 4, small=True)
        n = int(2 * hx / .15); [spring(V(x, y, s * hz), V(x, y - .03, s * (L / 2 - .07))) for s in (-1, 1) for x in np.linspace(-hx + .06, hx - .06, n)]; n = int(2 * hz / .15); [spring(V(s * hx, y, z), V(s * (W / 2 - .07), y - .03, z)) for s in (-1, 1) for z in np.linspace(-hz + .06, hz - .06, n)]
        for x in (-1, 1):
            X = x * (W / 2 - .45); top = x * (W / 2 - .1)
            for s in (-1, 1):
                z = s * (L / 2 - .06); bar('paint_navy', (top, y - .05, z), (X, .06, z), .024, 14, dirt=.2); bar('chrome', (X - x * .55, y - .05, z), (X + x * .06, .33, z), .013, 12)
                with at(top, y - .055, z): rbox('steel', .1, .07, .075, .01); bolt((0, 0, s * .038), (0, 0, s), .01)
                with at(X, .025, z): rbox('rubber', .2, .05, .09, .014, 3, dirt=.5)
                bolt((X - x * .55, y - .05, z + s * .014), (0, 0, s), .008); bolt((X + x * .06, .33, z + s * .014), (0, 0, s), .008)
            bar('paint_navy', (X, .07, -L / 2 + .06), (X, .07, L / 2 - .06), .022, 14, dirt=.4); bar('paint_navy', (X + (top - X) * .55, .06 + (y - .11) * .55, -L / 2 + .06), (X + (top - X) * .55, .06 + (y - .11) * .55, L / 2 - .06), .014, 12)

# ---- the foam pit's padded walls (its middle at 0, 9.2 by 5.2 m)
def pit():
    with group('pit'):
        for along, span, c in ((0, 9.6, 2.7), (1, 5.2, 4.7)):
            k = round(span / 1.2); w = span / k
            for s in (-1, 1):
                for i in range(k):
                    u = -span / 2 + w * (i + .5)
                    with (at(u, .39, s * c, ry=0 if s > 0 else PI) if not along else at(s * c, .39, u, ry=s * PI / 2)):
                        ph = R.uniform(0, 30, 3); rbox('vin_blue', w - .004, .78, .2, .05, 2, (4, 3, 1), lambda P, N: .007 * np.cos(P[:, 0] / w * PI) * np.cos(P[:, 1] / .78 * PI) * (np.abs(N[:, 2]) > .5) + .003 * wave(P + ph, 4), .8, lambda P, N: .3 * (N[:, 1] > .5), low(-.39, -.1, .7))
                        ribbon('trim_navy', 0, np.array([[x, .33, .1035] for x in np.linspace(-w / 2 + .05, w / 2 - .05, 5)]), V(0, 0, 1), .034, .001); ribbon('trim_navy', 0, np.array([[x, -.31, .1035] for x in np.linspace(-w / 2 + .05, w / 2 - .05, 5)]), V(0, 0, 1), .034, .001)
                        ribbon('trim_navy', 3, np.array([[w / 2 - .001, y, .102] for y in np.linspace(-.33, .33, 5)]), V(0, 0, 1), .07, .004)

# ---- the room
def walls():
    def one(w, h, d):
        ph = R.uniform(0, 60, 3); rbox('vin_navy', w, h, d, .034, 2, (4, 4, 1), lambda P, N: (.007 * np.cos(P[:, 0] / w * PI) ** .5 * np.cos(P[:, 1] / h * PI) ** .5 + .0025 * wave(P + ph, 3)) * (N[:, 2] > .4), .7, 0, lambda P, N: .85 * np.clip((-h / 2 + .45 - P[:, 1]) / .4, 0, 1))
        for y in (h / 2 - .05, -h / 2 + .05): ribbon('trim_navy', 0, np.stack([np.linspace(-w / 2 + .05, w / 2 - .05, 7), np.full(7, y), np.full(7, d / 2 + .001)], 1), V(0, 0, 1), .034, .0012)
        for e in (-1, 1): ribbon('trim_navy', 0, np.stack([np.full(7, e * (w / 2 - .05)), np.linspace(-h / 2 + .05, h / 2 - .05, 7), np.full(7, d / 2 + .001)], 1), V(0, 0, 1), .034, .0012)
    with group('walls'):
        x = -30.
        while x < 19:
            with at(x, .98, -18.44): one(1.995, 1.9, .1)
            x += 2.02
        for i in range(18):
            with at(18.905, .98, -17.75 + 1.5 * i, ry=-PI / 2): one(1.485, 1.9, .105)
def drills():  # the two practice beams by the big one
    with group('drills'):
        for z, h in ((-8, .42), (-10.6, .8)):
            with at(-9.3, .12, z):
                pad('blue', 6.6, .06, 1.7, .02, (-1.65, 0, 1.65), .05, [(e * 2.4, s) for e in (-1, 1) for s in (-1, 1)], chalk=lambda P, N: .4 * np.exp(-(P[:, 2] / .3) ** 2) * (N[:, 1] > .3), dirt=.15, trim='navy', puff=.0015)
                with at(0, h + .065, 0): suede(5., .13, .11, .02, .5)
                for x in (-1.7, 1.7):
                    with at(x, .06, 0):
                        with at(0, .03, 0): rbox('paint_navy', .1, .05, .9, .008, dirt=.5)
                        for s in (-1, 1):
                            with at(0, .012, s * .4): rbox('rubber', .13, .024, .12, .006)
                            a, b = V(0, .06, s * .36), V(0, h - .16, s * .045); m = toward(b - a); L = float(np.linalg.norm(b - a))
                            with at(*((a + b) / 2), m=m): rbox('paint_navy', .045, L, .035, .005)
                            bolt((0, .056, s * .42), s=.008)
                        with at(0, (h - .13) / 2 + .02, 0): rbox('paint_navy', .06, h - .15, .06, .006)
                        with at(0, h - .085, 0): rbox('steel', .16, .012, .13, .003); [bolt((e * .06, -.006, s * .05), (0, -1, 0), .006) for e in (-1, 1) for s in (-1, 1)]
def stacks():
    with group('stacks'):
        for i in range(4):
            with at(13.4 + R.normal(0, .025), .002 + i * .252, -2 + R.normal(0, .03), ry=R.normal(0, .022)): pad('red' if i % 2 else 'blue', 2.6, .245, 1.3, .045, (0,), 0, [(e * .75, s) for e in (-1, 1) for s in (-1, 1)], chalk=.12, dirt=.2, trim='navy' if i % 2 == 0 else 'red', puff=.006, lay=.2)
        # Folding panel mats, closed up like a book.
        with at(-9.3, 0, 8.0):
            y = 0
            for c in ('blue', 'red', 'blue'):
                with at(R.normal(0, .02), y, R.normal(0, .015), ry=R.normal(0, .02)):
                    for i in range(4):
                        with at(0, i * .052, 0): pad(c, 1.25, .05, .6, .012, (), 0, [], dirt=.2, puff=.0025, lay=.18)
                    for e in (-1, 1): ribbon('trim_white', 3, np.array([[x, .104, e * .301] for x in (-.55, .55)]), V(0, 0, e), .05, .003)
                    handle((0, .1, -.31), (0, 0, -1))
                y += .211
        # A wedge, and a barrel to roll over.
        with at(16.6, 0, -12.6, ry=.25):
            w, d, h0, h1 = 1.7, 1.25, .06, .56; n = 14; X = np.linspace(-w / 2, w / 2, n); H = h0 + (h1 - h0) * (X + w / 2) / w; z = np.linspace(-d / 2, d / 2, 8); P = np.zeros((n, 8, 3)); P[..., 0] = X[:, None]; P[..., 2] = z; P[..., 1] = H[:, None] - .012 * (1 - np.cos(X / w * PI) * np.cos(z[None] / d * PI).T).squeeze() * .5 if False else H[:, None]; q = P.reshape(-1, 3); T = quads(n, 8); q[:, 1] += .006 * wave(q, 4) - .004; N = np.tile(V(-(h1 - h0), w, 0), (len(q), 1)); put('vin_blue', q, N, q[:, [0, 2]], np.zeros((len(q), 3)) + [0, .2, .15], T)
            for e in (-1, 1): a = np.array([[-w / 2, 0, e * d / 2], [w / 2, 0, e * d / 2], [w / 2, h1, e * d / 2], [-w / 2, h0, e * d / 2]]); put('vin_blue', a, np.tile([0, 0, e], (4, 1)), a[:, :2], np.tile([0, 0, .3], (4, 1)), np.array([[0, 1, 2], [0, 2, 3]])); tube('vin_navy', np.stack([X, H - .003, np.full(n, e * (d / 2 - .002))], 1), .006, 8); ribbon('trim_navy', 0, np.stack([X, H + .001, np.full(n, e * (d / 2 - .035))], 1), V(-(h1 - h0), w, 0), .03, .001); handle((.3, .2, e * (d / 2 + .003)), (0, 0, e))
            for x, h in ((w / 2, h1), (-w / 2, h0)): s = np.sign(x); a = np.array([[x, 0, -d / 2], [x, 0, d / 2], [x, h, d / 2], [x, h, -d / 2]]); put('vin_blue', a, np.tile([s, 0, 0], (4, 1)), a[:, [2, 1]], np.tile([0, 0, .3], (4, 1)), np.array([[0, 1, 2], [0, 2, 3]])); bar('vin_navy', (x - s * .003, h - .003, -d / 2), (x - s * .003, h - .003, d / 2), .006, 8)
        with at(17.2, .38, -9.1, ry=1.35):
            with at(m=rot('x', PI / 2)): lathe('vin_red', [(0, -.45), (.2, -.452), (.34, -.45), (.368, -.44), (.38, -.41), (.383, -.2), (.383, 0), (.383, .2), (.38, .41), (.368, .44), (.34, .45), (.2, .452), (0, .45)], 48, 80, dirt=.2, chalk=.1)
            for e in (-1, 1): ring('vin_navy', .369, .006, 48, 6, axis=(0, 0, 1), c=(0, 0, e * .441)); ring('trim_white', .25, .002, 40, 5, axis=(0, 0, 1), c=(0, 0, e * .452))
            t = np.linspace(0, 2 * PI, 48, endpoint=False); [strip('vin_white', np.stack([.384 * np.cos(t), .384 * np.sin(t), np.full(48, z)], 1), np.stack([np.cos(t), np.sin(t), t * 0], 1), .05, .0015, closed=True) for z in (-.25, .25)]
        # A pair of small bars for handstands, and a low floor beam against the wall.
        for z in (-15.4, -14.9):
            with at(12.7, 0, z, ry=.12):
                bar('rail', (-.3, .3, 0), (.3, .3, 0), .02, 20, chalk=.8, cut=8)
                for e in (-1, 1): bar('paint_navy', (e * .27, .3, 0), (e * .27, .03, 0), .016, 14); bar('paint_navy', (e * .27, .02, -.17), (e * .27, .02, .17), .016, 14, dirt=.5); [lathe_at('rubber', (e * .27, .02, s * .165), (0, 0, s), [(.0165, -.03), (.021, -.028), (.021, .01), (.017, .014), (0, .014)]) for s in (-1, 1)]
def chalk():
    with group('chalk'):
        with at(-23.4, 0, 2.6):
            cyl('paint_navy', .24, .03, 40, .006, dirt=.6, chalk=lambda P, N: .85 * (N[:, 1] > .5)); lathe('paint_navy', [(.13, .03), (.07, .055), (.05, .1), (.046, .3), (.046, .5), (.06, .56), (.1, .59)], 32, 60, chalk=low(.03, .6, .55)); lathe('paint_white', [(0, .585), (.1, .587), (.22, .6), (.262, .63), (.275, .68), (.282, .745), (.29, .752), (.288, .76), (.274, .758), (.264, .69), (.25, .65), (.2, .625), (0, .62)], 48, 60, chalk=.9)
            a = np.linspace(0, 2 * PI, 41); r = np.linspace(0, 1, 13); th, rr = np.meshgrid(a, r, indexing='ij'); X = np.stack([.255 * rr * np.cos(th), 0 * rr, .255 * rr * np.sin(th)], -1).reshape(-1, 3); q = X.copy(); edge = 1 - np.linalg.norm(X, axis=1) / .255; X[:, 1] = .655 + (.055 * np.clip(edge * 2, 0, 1) ** .7 * (1 + .5 * wave(q * 14, 1.5)) + .012 * wave(q * 45, 1.6)) * np.clip(edge * 6, 0, 1); T = quads(41, 13); put('chalk', X, smooth(X, T) * np.sign(smooth(X, T)[:, 1:2] + 1e-9), X[:, [0, 2]], np.zeros((len(X), 3)), T)
            for i in range(9):
                a, d, s = R.uniform(0, 6.3), R.uniform(.02, .19), R.uniform(.022, .05)
                with at(d * math.cos(a), .70 + R.uniform(0, .02), d * math.sin(a), ry=R.uniform(0, 3), rx=R.normal(0, .3), rz=R.normal(0, .3)): ph = R.uniform(0, 9, 3); rbox('chalk', s * 1.5, s * .8, s, .005, 2, (3, 2, 2), lambda P, N: .004 * wave(P * 60 + ph, 1.), small=True)
            with at(.215, .765, .19, ry=.7, rz=-.1): rbox('ply', .13, .018, .035, .006, small=True);
def cubbies():  # shelves for shoes and bags, on the front wall
    with group('cubbies'):
        with at(1.6, 0, 8.17):
            W, H, D = 2.4, 1.3, .38; t = .02
            for y in (.1, .5, .9, H):
                with at(0, y, 0): edged('ply', W - 2 * t, t, D) if y < H else edged('ply', W, t, D + .02)
            for x in np.linspace(-W / 2 + t / 2, W / 2 - t / 2, 6):
                with at(x, (H - .01) / 2, 0, rz=PI / 2): edged('ply', H - .01, t, D)
            with at(0, .7, .185): rbox('ply', W - .01, 1.2, .008, .002)
            with at(0, .05, 0): rbox('rubber', W - .04, .1, D - .06, .004)
            cx = lambda i: -W / 2 + t / 2 + (W - t) / 5 * (i + .5); ys = (.11, .51, .91); cols = ['navy', 'red', 'teal', 'black', 'purple']
            for n, (i, j) in enumerate([(0, 1), (1, 2), (3, 0), (4, 2), (2, 1)]):  # bags
                with at(cx(i), ys[j] + .13, -.01, ry=R.normal(0, .05)):
                    ph = R.uniform(0, 40, 3); rbox('cloth_' + cols[n], .39, .25, .29, .09, 3, (3, 1, 2), lambda P, N: .014 * wave(P * 5 + ph, 2.4) - .012 * (N[:, 1] > .5), .3, 0, .2); x = np.linspace(-.17, .17, 7); ribbon('trim_black', 4, np.stack([x, .108 + .004 * np.cos(x * 9), np.full(7, -.02)], 1), V(0, 1, 0), .032, .003); u = np.linspace(0, 1, 15); [ribbon('trim_black', 2, np.stack([(-.09 + .18 * u), .05 + .13 * np.sin(u * PI) ** .8, np.full(15, -.15 + .02 * e)], 1), V(0, .1, -1), .028, .001, both=True, small=True) for e in (0, 1)]
            for n, (i, j) in enumerate([(0, 0), (1, 0), (2, 0), (4, 0), (0, 2), (2, 2), (3, 1), (1, 1)]):  # slides, in pairs
                for s in (-1, 1):
                    with at(cx(i) + s * .065 + R.normal(0, .012), ys[j] + .001, -.03 + R.normal(0, .02), ry=s * .08 + R.normal(0, .12)):
                        c = cols[(n * 2 + 1) % 5]; rbox('foam_' + c, .092, .028, .245, .0138, 2, (1, 1, 4), lambda P, N: np.where(N[:, 1] > .3, .006 * (P[:, 2] / .12) ** 2, 0) - .008 * np.exp(-((P[:, 2] - .02) / .05) ** 2) * (np.abs(N[:, 0]) > .5)); u = np.linspace(0, PI, 13); ribbon('trim_' + ('white' if n % 2 else 'black'), 6, np.stack([.047 * np.cos(u), .026 + .046 * np.sin(u), np.full(13, -.045)], 1), np.stack([np.cos(u), np.sin(u), u * 0], 1), .075, .004, both=True)
            for i, (x, c) in enumerate(((-.95, 'teal'), (-.84, 'red'), (.62, 'navy'), (.98, 'purple'))): bottle(x, H + .011, .02 * (-1) ** i, c)
def bottle(x, y, z, c):
    with at(x, y, z): lathe('plastic_' + c, [(0, .002), (.03, 0), (.0345, .004), (.036, .02), (.036, .09), (.033, .1), (.033, .115), (.036, .125), (.036, .175), (.031, .195), (.024, .203)], 28, 50); lathe('plastic_black', [(.0245, .2), (.028, .201), (.028, .222), (.026, .226), (.012, .228), (.0095, .234), (.0095, .25), (.011, .252), (.011, .262), (.0085, .266), (0, .266)], 24)
def overhead():  # what hangs from any gym's roof
    with group('overhead'):
        for z in (-13.6, -2.6):  # sprinkler lines
            bar('paint_red', (-30.8, 6.78, z), (18.8, 6.78, z), .03, 10, cut=40)
            for x in np.arange(-28, 18.6, 5.5):
                ring('steel', .036, .005, 14, 5, axis=(1, 0, 0), c=(x + .35, 6.78, z)); bar('steel', (x + .35, 6.81, z), (x + .35, 7.9, z), .005, 6); bar('paint_red', (x + 2.6, 6.78, z), (x + 2.6, 6.66, z), .012, 8)
                with at(x + 2.6, 6.6, z): lathe('steel', [(0, 0), (.032, .001), (.033, .004), (.006, .006), (.006, .03), (.014, .034), (.014, .06)], 14)
        for z in (-9.9, .9):  # cable tray
            for e in (-1, 1):
                with at(-6, 6.88, z + e * .11): rbox('steel', 49.4, .05, .006, .002, 1, (10, 1, 1))
            for x in np.arange(-30.4, 18.6, .8):
                with at(x, 6.86, z): rbox('steel', .025, .006, .22, .002, small=True)
            for i, (o, r) in enumerate(((-.06, .013), (-.01, .016), (.05, .014))): x = np.linspace(-30.4, 18.4, 44); tube('rubber', np.stack([x, 6.865 + r + .006 * np.sin(x * 2.1 + i), z + o + .008 * np.sin(x * .9 + i * 2)], 1), r, 5)
        for x, z, a in ((-17, -17.7, .0), (7, -17.7, .0), (-17, 7.7, PI), (9.6, 7.7, PI)):  # loudspeakers, aimed at the floor
            with at(x, 5.35 if z < 0 else 4.7, z, ry=a, rx=.42):
                rbox('plastic_black', .42, .66, .36, .025, 3);
                with at(0, 0, .182): rbox('rubber', .38, .62, .012, .01, 2);
                for y, r in ((-.12, .15), (.2, .07)): ring('steel', r, .005, 36, 6, axis=(0, 0, 1), c=(0, y, .19))
            for e in (-1, 1): bar('steel', (x + e * .225, 5.45 if z < 0 else 4.8, z), (x + e * .225, 5.45 if z < 0 else 4.8, z + (-.62 if z < 0 else .6)), .012, 8)
        with at(-28.6, 0, 5.8): s = np.linspace(.42, 7.9, 170); th = s * 26; [tube('rope', np.stack([.0105 * np.cos(th + k * 2 * PI / 3), s, .0105 * np.sin(th + k * 2 * PI / 3)], 1), .0115, 5, dirt=low(.4, 2.6, .5), chalk=low(.8, 3, .3)) for k in range(3)]; lathe('rubber', [(0, .3), (.026, .303), (.029, .32), (.029, .42), (.024, .44)], 16); lathe('steel', [(.03, 7.7), (.045, 7.72), (.045, 7.9), (0, 7.9)], 16)

def hang(a, b, r=.0032, n=5): bar('wire', a, b, r, n, small=True, cut=6)
def plinth(levels, L=1.35, W=.62, h=.27):  # wooden vaulting boxes, one on another, with a padded lid
    for i in range(levels):
        with at(R.normal(0, .004), i * (h + .006), R.normal(0, .004), ry=R.normal(0, .006)):
            for e in (-1, 1):
                with at(0, h / 2, e * (W / 2 - .011)): edged('ply', L, h, .022)
                with at(e * (L / 2 - .011), h / 2, 0): rbox('ply', .022, h - .002, W - .046, .002, 1, dirt=.2)
                for x in np.linspace(-L / 2 + .15, L / 2 - .15, 7):
                    for y in (.085, h - .085): lathe_at('rubber', (x, y, e * (W / 2 + .0004)), (0, 0, e), [(0, .0002), (.0205, .0004)], 12)
                lathe_at('rubber', (e * (L / 2 + .0004), h / 2, 0), (e, 0, 0), [(0, 0), (.032, 0), (.035, .0004)], 18)
                for x in (-1, 1): bolt((x * (L / 2 - .035), h / 2 - .06, e * (W / 2)), (0, 0, e), .006); bolt((x * (L / 2 - .035), h / 2 + .06, e * (W / 2)), (0, 0, e), .006)
    with at(0, levels * (h + .006), 0): rbox('vin_tan', L + .02, .075, W + .02, .03, 3, (6, 1, 3), lambda P, N: .006 * (N[:, 1] > .5) * np.cos(P[:, 0] / L * PI) + .002 * wave(P, 5), .8, spot(0, 0, .4, .3, .35), .1); p, _ = loop(L - .01, W - .01, .02); ribbon('trim_tan', 0, p + V(0, .031, 0), V(0, 1, 0), .03, .001, closed=True)
def pbars(x, z):  # parallel bars
    with at(x, 0, z):
        for w, c in ((2.3, -1.15), (2.3, 1.15)):
            with at(c, 0, 0): pad('blue', w, .06, 2.3, .02, (0,), .05, [(0, 1), (0, -1)], chalk=spot(-c, 0, 1.4, .5, .5), dirt=.12, trim='navy', puff=.002)
        with at(0, .06, 0):
            for s in (-1, 1): z2 = s * .235; t = np.linspace(-1.72, 1.72, 26); tube('rail', np.stack([t, np.full(26, 1.76), np.full(26, z2)], 1), .026, 18, chalk=lambda P, N: .25 + .6 * np.exp(-(P[:, 0] / .9) ** 2))
            for a in (-1, 1):
                X = a * 1.02
                for s in (-1, 1):
                    with at(X, 0, s * .4): rbox_at((0, .035, 0), 'paint_red', .14, .07, .3, .012); lathe('paint_red', [(.045, .06), (.045, .1), (.036, .11), (.036, .95), (.041, .955), (.041, 1.02), (.026, 1.022)], 24, 50); lathe('chrome', [(.024, 1.0), (.024, 1.2), (.024, 1.5), (.024, 1.62)], 22); lathe_at('paint_red', (0, .985, .041), (0, 0, 1), [(.008, 0), (.008, .02), (.02, .022), (.02, .038), (0, .04)], 10); [cyl_at('rubber', (0, 1.1 + i * .06, .0235), (0, 0, 1), .0055, .001, 10) for i in range(8)]
                    bar('chrome', (X, 1.6, s * .4), (X, 1.66, s * .3), .021, 16, cut=3); bar('chrome', (X, 1.66, s * .3), (X, 1.735, s * .236), .021, 16, cut=3)
                    with at(X, 1.735, s * .235): rbox('steel', .09, .03, .046, .008); bolt((0, -.015, 0), (0, -1, 0), .008)
                    with at(X, .016, s * .68): rbox('rubber', .16, .032, .1, .01, dirt=.4)
                with at(X, .05, 0): rbox('paint_navy', .11, .06, 1.42, .01, 2, (1, 1, 5), dirt=.45)
            for s in (-1, 1): bar('paint_navy', (-1.02, .05, s * .62), (1.02, .05, s * .62), .024, 14, cut=8, dirt=.4)
def rbox_at(p, *a, **k):
    with at(*p): rbox(*a, **k)
def rings(x, z):  # a still rings tower: a red steel frame, guy wires, straps and two wooden rings
    with at(x, 0, z):
        for c in (-1.05, 1.05):
            with at(0, 0, c): pad('blue', 2.5, .12, 2.08, .03, (), .06, [(e * .7, np.sign(c)) for e in (-1, 1)], chalk=spot(0, -c, .8, .5, .5), dirt=.12, trim='navy', puff=.003)
        for s in (-1, 1):
            q = np.vstack([np.linspace((0, .1, s * 1.62), (0, 3.4, s * 1.62), 9), np.linspace((0, 3.6, s * 1.6), (0, 5.55, s * .82), 7), [(0, 5.66, s * .7)]]); tube('paint_red', q, .042, 16)
            with at(0, .02, s * 1.62): rbox('paint_red', 1.5, .05, .1, .01, 2, (5, 1, 1), dirt=.4); [rbox_at((e * .72, -.004, 0), 'rubber', .12, .03, .13, .008) for e in (-1, 1)]
            for e in (-1, 1): bar('paint_red', (e * .5, .04, s * 1.62), (0, .75, s * 1.62), .02, 12, cut=3); cable((0, 5.5, s * .84), (e * 1.7, 0, s * 1.95))
            with at(0, 3.5, s * 1.615): lathe('steel', [(.043, -.07), (.05, -.068), (.05, .068), (.043, .07)], 18)
            y = 5.62; hang((0, y, s * .25), (0, 3.22, s * .25), .004); lathe_at('steel', (0, y - .02, s * .25), (0, -1, 0), [(.012, -.03), (.02, -.02), (.02, .05), (.008, .07)], 14); lathe_at('steel', (0, 3.27, s * .25), (0, -1, 0), [(.004, 0), (.012, .01), (.012, .05), (.004, .06)], 12)
            for e in (-1, 1): t = np.linspace(3.2, 2.76, 5); ribbon('trim_white', 2, np.stack([np.full(5, e * .0125), t, np.full(5, s * .25)], 1), V(e, 0, 0), .038, .0015, both=True)
            ring('rail', .104, .014, 36, 12, axis=(1, 0, 0), c=(0, 2.66, s * .25), chalk=.6)
        t = np.linspace(-.72, .72, 9); tube('paint_red', np.stack([t * 0, np.full(9, 5.66), t], 1), .046, 16)
def annex():  # the busy half of the room: strength and apparatus corners, between the walkways and clear of every camera
    with group('annex'):
        pbars(13.1, 3.35); rings(16.9, 2.35)
        with at(-9.5, 0, 5.0, ry=.04): plinth(4)
        with at(-15.9, 0, 4.9, ry=-.1): plinth(2)
        with at(-15.75, 0, 3.95, ry=.12): plinth(1)
        for i, x in enumerate((-13.9, -11.7)):  # a soft landing in front of the boxes
            with at(x, 0, 4.75, ry=R.normal(0, .008)): pad('sky' if i else 'blue', 2.1, .2, 1.45, .05, (0,), 0, [(e * .6, s) for e in (-1, 1) for s in (-1, 1)], chalk=.12, dirt=.15, trim='navy', puff=.006, lay=.2)
        with at(-11.72, .202, 4.72, ry=.05): pad('red', 1.9, .1, 1.2, .035, (), 0, [(e * .5, 1) for e in (-1, 1)], chalk=.1, dirt=.12, trim='red', puff=.005, lay=.2)
        with at(-17.0, 0, 5.1):  # a mushroom for circles
            lathe('vin_tan', [(0, 0), (.27, 0), (.285, .012), (.285, .3), (.29, .33), (.3, .355), (.3, .4), (.285, .45), (.235, .487), (.14, .505), (0, .51)], 40, 60, chalk=low(.2, .6, .1)); ring('trim_tan', .3, .003, 40, 5, c=(0, .37, 0)); ring('rubber', .28, .01, 40, 6, c=(0, .01, 0))
        with at(-12.8, 0, 3.55): suede_low()
        # Crash mats stood up against the back corner, and a stack beside the wedge.
        for i, c in enumerate(('red', 'blue', 'sky')):
            with at(14.6 + i * .06, .02, -18.18 + i * .24, rx=PI / 2 - .10 - i * .012): 
                with at(0, 0, -1.02): pad(c, 2.5, .2, 2.0, .05, (0,), 0, [(e * .7, 1) for e in (-1, 1)], dirt=.15, trim='navy' if c != 'red' else 'red', puff=.007, lay=.2)
        for i in range(3):
            with at(14.1 + R.normal(0, .02), i * .205, -12.3 + R.normal(0, .02), ry=.06 + R.normal(0, .02)): pad(('blue', 'sky', 'red')[i], 1.9, .2, 1.25, .045, (0,), 0, [(e * .5, s) for e in (-1, 1) for s in (-1, 1)], chalk=.1, dirt=.15, trim='navy', puff=.006, lay=.2)
def suede_low():  # a floor beam
    with at(0, .19, 0): suede(3.2, .12, .1, .02, .5)
    for x in (-1.3, 0, 1.3):
        with at(x, .035, 0): rbox('ply', .07, .07, .42, .008)
        for s in (-1, 1): bolt((x, .07, s * .16), s=.006)
def trusses():  # three red chords and the bars between them, as deep as the old ones
    with group('overhead'):
        for x in np.arange(-28, 19, 5.5):
            top = [(x - .3, 7.62), (x + .3, 7.62)]; bottom = (x, 7.0)
            for a, b in top + [bottom]: bar('paint_red', (a, b, -18.42), (a, b, 8.36), .042, 10, cut=24)
            z = np.linspace(-18.3, 8.24, 25)
            for a, b in top: [bar('paint_red', (a, b, z[i]) if i % 2 else (*bottom, z[i]), (*bottom, z[i + 1]) if i % 2 else (a, b, z[i + 1]), .02, 7, cut=3, caps=False) for i in range(24)]
            for i in range(1, 24, 2): bar('paint_red', (x - .3, 7.62, z[i]), (x + .3, 7.62, z[i]), .018, 7)
            for e in (-1, 1): rbox_at((x, 7.3, -5.03 + e * 13.4), 'paint_red', .7, .76, .02, .003)
        for z in (-6.4, -1.6):  # the frames of the skylights
            for x in np.arange(-25.25, 16, 5.5):
                for e in (-1, 1): rbox_at((x + e * 1.66, 8.08, z), 'paint_white', .07, .24, 1.7, .006, 1, (1, 1, 2)); rbox_at((x, 8.08, z + e * .82), 'paint_white', 3.3, .24, .07, .006, 1, (3, 1, 1))
                for q in (-.55, .55): rbox_at((x + q, 8.12, z), 'paint_white', .045, .08, 1.6, .004, 1, (1, 1, 2))
                rbox_at((x, 8.125, z), 'paint_white', 3.26, .06, .035, .004, 1, (3, 1, 1))

# ---- saving
def boxed(P, N, groups):  # how much of the sky each point can see, nearby
    v = np.vstack([p[0] for g in groups for p in g]); k = 0; t = []
    for g in groups:
        for p in g: t.append(p[4] + k); k += len(p[0])
    tree = BVHTree.FromPolygons(v.tolist(), np.vstack(t).tolist()); u, first, inv = np.unique(np.round(np.hstack([P, N * .5]), 3), axis=0, return_index=True, return_inverse=True); D = R.normal(0, 1, (14, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); o = np.zeros(len(first)); ray = tree.ray_cast
    for i, f in enumerate(first): d = D + N[f] * 1.02; d /= np.linalg.norm(d, axis=1, keepdims=True); q = (P[f] + N[f] * .0025).tolist(); s = 0.; [s := s + (1 - h / .45) for h in (ray(q, e, .45)[3] for e in d.tolist()) if h is not None]; o[i] = 1 - s / 14
    return o[inv.reshape(-1)]
# ---- what hangs on the walls: lettering that stands off its board, door plates, a clock, the skill board's frame, window bars, vents
FONT = []
def text(mat, s, size, deep, x=0, y=0, z=0, wide=None, bevel=.0025, res=5, small=False):  # facing +z, its middle at x and y, its back at z
    if not FONT: FONT.append(bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'client', 'assets', 'fonts', 'barlow-condensed-latin-900-italic.woff2')))
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.font = FONT[0]; c.size = size; c.extrude = deep / 2 - bevel; c.bevel_depth = bevel; c.offset = -bevel; c.bevel_resolution = 0 if small else 1; c.resolution_u = res; c.space_character = 1.06; o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update()
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles(); P = np.array([v.co[:] for v in me.vertices]); T = np.array([t.vertices[:] for t in me.loop_triangles]); F = np.array([t.normal[:] for t in me.loop_triangles]); o.to_mesh_clear(); bpy.data.objects.remove(o)
    lo, hi = P.min(0), P.max(0); k = min(1, wide / (hi[0] - lo[0])) if wide else 1; P = (P - (lo + hi) / 2) * [k, k, 1] + V(x, y, z + deep / 2); Q = P[T].reshape(-1, 3); W = np.zeros((len(Q), 3)); W[:, 0] = np.repeat((np.abs(F[:, 2]) < .97) & (np.abs(F[:, 2]) > .1), 3) * .6
    front = np.repeat(F[:, 2] > .97, 3) if wide and wide > 3 else np.zeros(len(Q), bool)  # the flat faces of big letters go in the light picture; their edges are lit point by point
    for k in (front, ~front):
        if k.any(): put(mat, Q[k], np.repeat(F, 3, 0)[k], Q[k][:, :2], W[k], np.arange(k.sum()).reshape(-1, 3), small)
def stripes(h, x, y, z, deep):  # three slanted bars
    for i in range(3): w = h * .27; a = x + i * h * .4; k = h * .33; slab_at('sign_gold', [(a, y - h / 2), (a + w, y - h / 2), (a + w + k, y + h / 2), (a + k, y + h / 2)], deep, z)
def slab_at(mat, poly, deep, z):
    with at(0, 0, z + deep / 2): slab(mat, [V(*q) for q in poly], deep)
def B(mat, x, y, z, w, h, d, r=.004, **k):
    with at(x, y, z): rbox(mat, w, h, d, r, **k)
def signs():
    with group('signs'):
        for s, w, h, x, y, z, a in (('AIKEN GYMNASTICS', 11.9, 1.65, 3, 3.5, -18.4, 0), ('CONDITIONING', 4.6, .64, -30.88, 3.22, 3, PI / 2), ('AIKEN / SC', 7.6, 1.18, 18.93, 3.48, -10.2, -PI / 2)):
            with at(x, y, z, ry=a):
                B('sign_sign', 0, 0, .025, w, h, .05, .008); B('alu', 0, h / 2 - .012, .052, w - .02, .014, .014, .003, small=True); B('alu', 0, -h / 2 + .012, .052, w - .02, .014, .014, .003, small=True); e = h * .055 + .012; t = h * .5
                text('sign_white', s, h * .74, e, w * .06, 0, .062, w * .78, bevel=.004); stripes(t, -w * .47, 0, .062, e)
        for s, a, b in (('LOCKER ROOM', -27.3, -25.7), ('COACH DANI', -20, -18.4), ('TROPHIES', -6.6, -.4), ('LEOTARDS', 6.8, 11.2)):
            with at((a + b) / 2, 2.8, 8.38, ry=PI):
                w = min(4.2, len(s) * .2 + .3); B('sign_sign', 0, 0, .042, w, .4, .024, .006); text('sign_white', s, .29, .016, 0, 0, .054, w * .9, bevel=.0012)
                for u in (-1, 1):
                    for v in (-1, 1): cyl_at('chrome', (u * (w / 2 - .04), v * .16, .03), (0, 0, 1), .009, .034, 12)
        with at(-10, 3.15, 8.38, ry=PI):  # the clock
            lathe_at('sign_black', (0, 0, 0), (0, 0, 1), [(0, 0), (.255, 0), (.268, .012), (.268, .05), (.262, .062), (.248, .066), (.236, .06), (.233, .022), (0, .022)], 56); lathe_at('sign_white', (0, 0, .0225), (0, 0, 1), [(.232, 0), (.2, .00006), (.15, .00012), (.1, .00018), (.06, .00024), (.03, .0003), (.016, .00036), (0, .0004)], 56)
            for i in range(60):
                q = i * PI / 30; five = i % 5 == 0; m = move(math.sin(q) * .214, math.cos(q) * .214, .0242) @ rot('z', -q)
                with at(m=m): rbox('sign_black', .009 if five else .0028, .024 if five else .011, .002, .0008, small=True)
            for i in range(1, 13): text('sign_black', str(i), .062, .003, math.sin(i * PI / 6) * .168, math.cos(i * PI / 6) * .168, .023, bevel=.0004, res=3, small=True)
            for q, l, w, z, m in ((4.85 * PI / 6, .115, .013, .031, 'sign_black'), (51 * PI / 30, .175, .009, .036, 'sign_black'), (14 * PI / 30, .19, .0028, .041, 'sign_red')):
                with at(m=move(0, 0, z) @ rot('z', -q) @ move(0, l / 2 - .02, 0)): rbox(m, w, l + .04, .0022, .0008, small=True)
            lathe_at('sign_black', (0, 0, .026), (0, 0, 1), [(.011, 0), (.011, .018), (0, .019)], 16)
        with at(-13.5, 1.6, 8.38, ry=PI):  # the skill board: frame, corners, a tray with pens, notes under magnets
            for y in (-1, 1): B('alu', 0, y * .725, .028, 2.5, .045, .056, .006); 
            for x in (-1, 1): B('alu', x * 1.225, 0, .028, .045, 1.42, .056, .006)
            for x in (-1, 1):
                for y in (-1, 1): B('sign_black', x * 1.225, y * .725, .03, .062, .062, .064, .01, small=True)
            B('alu', 0, -.757, .075, 1.6, .012, .1, .004); B('alu', 0, -.745, .123, 1.6, .024, .008, .003); B('sign_navy', .42, -.733, .075, .13, .036, .05, .008); B('foam_black', .42, -.746, .075, .128, .014, .049, .004)
            for x, c in ((-.3, 'red'), (-.12, 'blue'), (.05, 'black')): cyl_at('plastic_' + c, (x, -.742, .07), (1, .1, 0), .0085, .135, 14); cyl_at('plastic_white', (x + .02, -.742, .07), (1, .1, 0), .0089, .07, 14)
            for x, y, a, c in ((.98, -.42, .05, 'white'), (.72, -.5, -.07, 'gold'), (-1.02, -.02, .04, 'white')):
                with at(m=move(x, y, .0365) @ rot('z', a)): rbox('foam_' + c, .19, .24, .0015, .0005, small=True); cyl_at('plastic_red', (0, .095, .004), (0, 0, 1), .014, .007, 16)
        for i in range(5):  # a rail for every banner
            x = -13 + i * 1.7; bar('chrome', (x - .62, 4.475, -18.335), (x + .62, 4.475, -18.335), .011, 12, small=True)
            for s in (-1, 1): lathe_at('chrome', (x + s * .62, 4.475, -18.335), (s, 0, 0), [(.011, 0), (.02, .008), (.02, .02), (0, .032)], 14); B('chrome', x + s * .56, 4.475, -18.39, .018, .03, .1, .003, small=True)
        for k in range(8):  # window bars and surrounds, thick enough to throw a shadow
            x = -27 + k * 6
            for dx in (-.54, .54): B('sign_black', x + dx, 6, -18.37, .05, 1.2, .1, .006)
            B('sign_black', x, 6.28, -18.38, 3.3, .032, .07, .005); B('sign_black', x, 6.68, -18.33, 3.68, .075, .3, .008)
            for dx in (-1.08, 0, 1.08): B('alu', x + dx, 5.5, -18.37, .09, .018, .05, .004, small=True)
        for x, y in ((-24.6, 5.6), (-9, 5.6), (1.9, 5.6), (13.6, 4.9)):  # air grilles in the block
            with at(x, y, 8.38, ry=PI):
                for s in (-1, 1): B('paint_white', 0, s * .33, .02, 1.02, .06, .04, .006); B('paint_white', s * .48, 0, .02, .06, .6, .04, .006)
                B('sign_black', 0, 0, .003, .92, .62, .006, .001)
                for j in range(11):
                    with at(0, -.27 + j * .054, .02, rx=.7): rbox('paint_white', .92, .045, .003, .001, small=True)
        for x in (-16.3, 4.2):  # fire alarms
            with at(x, 2.55, 8.38, ry=PI): B('plastic_red', 0, 0, .022, .12, .13, .044, .01); B('plastic_white', 0, .028, .05, .07, .032, .02, .006); [B('sign_black', 0, -.02 - j * .011, .0445, .07, .004, .002, .0008, small=True) for j in range(4)]

LIVE = {'beam', 'bars', 'trampbig', 'trampsmall', 'pit', 'board'}; home = lambda g: g.rstrip('~').split('_')[0]
def gather():  # what never moves is sorted by finish, not by thing: 'room' lies in the light picture, 'roomN~' (by area) is lit point by point
    size = {}
    for (g, mat), parts in G.items(): size[g + '|' + mat] = sum(len(p[4]) for p in parts)
    SAY.append('  '.join('%s %d' % q for q in sorted(size.items(), key=lambda q: -q[1])[:40]))
    for (g, mat), parts in list(G.items()):
        if home(g) in LIVE: continue
        del G[(g, mat)]; big = not g.endswith('~') and (mat.startswith('vin_') or mat in ('ply', 'sign_sign')) and home(g) not in ('overhead', 'cubbies')
        for p in parts: face = mat == 'sign_white' and np.ptp(p[1], 0).max() < .02 and max(np.ptp(p[0][:, 0]), np.ptp(p[0][:, 2])) > 1.5; G.setdefault(('room' if big or face else 'room%d~' % int((p[0][:, 0].mean() + 31) // 17), mat), []).append(p)
def save():
    J = {'asset': {'version': '2.0', 'generator': 'tools/equipment.py'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [], 'materials': []}; B = bytearray(); mats = {}
    def view(a, comp, kind, target, stride=None, norm=False, mm=False):
        b = a.tobytes(); J['bufferViews'].append({'buffer': 0, 'byteOffset': len(B), 'byteLength': len(b), 'target': target, **({'byteStride': stride} if stride else {})}); B.extend(b); B.extend(b'\0' * (-len(B) % 4)); J['accessors'].append({'bufferView': len(J['bufferViews']) - 1, 'componentType': comp, 'count': len(a), 'type': kind, **({'normalized': True} if norm else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})}); return len(J['accessors']) - 1
    live = LIVE; count = {}
    for (g, mat), parts in G.items():
        P, N, UV, W = (np.vstack([p[i] for p in parts]) for i in range(4)); k = 0; T = []
        for p in parts: T.append(p[4] + k); k += len(p[0])
        T = np.vstack(T).astype(np.uint32); near = [q for (h, _), q in G.items() if (h if home(g) == 'board' else home(h)) == (g if home(g) == 'board' else home(g))]; ao = boxed(P, N, near) if home(g) in live else np.ones(len(P))
        n4 = np.zeros((len(P), 4), np.int8); n4[:, :3] = np.round(N * 127); w4 = np.round(np.hstack([W, ao[:, None]]) * 255).astype(np.uint8); full = np.hstack([P.astype(np.float32).view(np.uint32).reshape(-1, 3), UV.astype(np.float32).view(np.uint32).reshape(-1, 2), n4.view(np.uint32), w4.view(np.uint32)]); _, first, inv = np.unique(full, axis=0, return_index=True, return_inverse=True); P, UV, n4, w4, T = P[first], UV[first], n4[first], w4[first], inv.reshape(-1).astype(np.uint32)[T]
        if mat not in mats: mats[mat] = len(mats); J['materials'].append({'name': mat})
        prim = {'attributes': {'POSITION': view(P.astype(np.float32), 5126, 'VEC3', 34962, mm=True), 'NORMAL': view(n4, 5120, 'VEC3', 34962, 4, True), 'TEXCOORD_0': view(UV.astype(np.float32), 5126, 'VEC2', 34962), '_WEAR': view(w4, 5121, 'VEC4', 34962, 4, True)}, 'indices': view(T.ravel().astype(np.uint16 if len(P) < 65535 else np.uint32), 5123 if len(P) < 65535 else 5125, 'SCALAR', 34963), 'material': mats[mat]}
        J['meshes'].append({'name': g + '|' + mat, 'primitives': [prim]}); J['nodes'].append({'mesh': len(J['meshes']) - 1, 'name': g + '|' + mat}); J['scenes'][0]['nodes'].append(len(J['nodes']) - 1); c = count.setdefault(g, [0, 0]); c[0] += len(T); c[1] += len(P)
    J['buffers'] = [{'byteLength': len(B)}]; h = json.dumps(J, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
    with open(OUT, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(h) + len(B)) + struct.pack('<II', len(h), 0x4E4F534A) + h + struct.pack('<II', len(B), 0x004E4942) + bytes(B))
    SAY.extend('%-14s %7d triangles %7d points' % (g, *c) for g, c in count.items()); SAY.append('%d triangles, %d KB, %d meshes, %.0f s' % (sum(c[0] for c in count.values()), os.path.getsize(OUT) // 1024, len(J['meshes']), time.time() - T0))

try:
    vault(); board(); beam(); bars(); tramp('trampbig', 4.6, 2.7, .92); tramp('trampsmall', 2, 2, .86); pit(); walls(); drills(); stacks(); chalk(); cubbies(); overhead(); trusses(); annex(); signs(); gather(); save()
except Exception: SAY.append(traceback.format_exc()); SAY.append('FAILED')
if LOG: open(LOG, 'w').write('\n'.join(SAY) + '\nend')
