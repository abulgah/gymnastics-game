# Builds the gymnast from MakeHuman's CC0 body: blender -b -P tools/gymnast.py -- <makehuman checkout> <out.glb>
# She is always built dressed: the skin that the leotard and leggings cover is never made.
import bpy, json, sys, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
MH, OUT = sys.argv[sys.argv.index('--') + 1:][:2]; D = MH + '/makehuman/data/'
V, T, F, FT, G, g = [], [], [], [], [], ''
for l in open(D + '3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'vt': T.append([float(x) for x in p[1:3]])
    elif p[0] == 'g': g = p[1]
    elif p[0] == 'f': q = [x.split('/') for x in p[1:]]; F.append([int(x[0]) - 1 for x in q]); FT.append([int(x[1]) - 1 for x in q]); G.append(g)
V = np.array(V)
def moved(name):   # how far a MakeHuman shape moves every point
    o = np.zeros_like(V)
    for l in open(D + 'targets/' + name + '.target'):
        if l[0] == '#' or not l.strip(): continue
        i, x, y, z = l.split(); o[int(i)] = float(x), float(y), float(z)
    return o
def target(name, w): V[:] += w * moved('macrodetails/' + name)
AGE = {'child': .52, 'young': .48}   # a teenager
for a, wa in AGE.items():
    for r, wr in (('caucasian', .55), ('african', .2), ('asian', .25)): target(f'{r}-female-{a}', wa * wr)
    for m, wm in (('average', .45), ('max', .55)):
        for k, wk in (('average', .6), ('min', .4)): target(f'universal-female-{a}-{m}muscle-{k}weight', wa * wm * wk)
# Her own face, on top of the average one.
for n, w in {'mouth/mouth-cupidsbow-incr': .3, 'mouth/mouth-angles-up': .4, 'mouth/mouth-scale-horiz-decr': .15, 'nose/nose-scale-horiz-decr': .35, 'nose/nose-width3-decr': .25, 'nose/nose-point-up': .3, 'head/head-oval': .5, 'chin/chin-width-decr': .25, 'eyes/l-eye-scale-incr': .4, 'eyes/r-eye-scale-incr': .4, 'eyes/l-eye-height2-incr': .3, 'eyes/r-eye-height2-incr': .3, 'eyes/l-eye-corner2-up': .3, 'eyes/r-eye-corner2-up': .3, 'cheek/l-cheek-volume-incr': .25, 'cheek/r-cheek-volume-incr': .25}.items(): V += w * moved(n)
U = lambda **k: sum(w * moved('expression/units/caucasian/' + n.replace('_', '-')) for n, w in k.items()); both = lambda n, w: {n % 'left': w, n % 'right': w}
FACES = {'blink': U(**both('eye_%s_closure', 1)), 'smile': U(mouth_corner_puller=.9, **both('eye_%s_slit', .3)), 'grin': U(mouth_corner_puller=.8, mouth_elevation=.28, mouth_part_later=.18, **both('eye_%s_slit', .45), **both('nose_%s_elevation', .08)), 'open': U(mouth_open=.55), 'sad': U(mouth_depression=.7, mouth_protusion=.15, **both('eyebrows_%s_inner_up', .8)), 'up': U(**both('eyebrows_%s_up', .8), **both('eye_%s_opened_up', .5)), 'focus': U(mouth_compression=.6, **both('eyebrows_%s_down', .7), **both('eye_%s_slit', .3))}
size = lambda *n: np.clip(sum(np.linalg.norm(moved(x), axis=1) / np.linalg.norm(moved(x), axis=1).max() for x in n), 0, 1)
LIPS = size('mouth/mouth-upperlip-volume-incr', 'mouth/mouth-lowerlip-volume-incr'); LID = size('eyes/l-eye-eyefold-up', 'eyes/r-eye-eyefold-up') if __import__('os').path.exists(D + 'targets/eyes/l-eye-eyefold-up.target') else LIPS * 0; EAR = size('ears/l-ear-scale-incr', 'ears/r-ear-scale-incr') > .3
W = json.load(open(D + 'rigs/default_weights.mhw'))['weights']; SK = json.load(open(D + 'rigs/default.mhskel'))
def part(b):
    s = b[-1] if b[-2:] in ('.L', '.R') else ''; n = b[:-2] if s else b
    if n.startswith('finger1'): return ('thumb' if n[-1] == '1' else 'tip1') + s
    if n.startswith('finger'): return ('base' if n[-1] == '1' else 'tip') + n[6] + s
    if n == 'lowerarm02': return 'twist' + s
    for k, v in (('clavicle', 'shoulder'), ('shoulder01', 'shoulder'), ('upperarm', 'arm'), ('lowerarm', 'fore'), ('wrist', 'hand'), ('metacarpal', 'hand'), ('upperleg', 'leg'), ('lowerleg', 'shin'), ('foot', 'foot'), ('toe', 'toes')):
        if n.startswith(k): return v + s
    if n.startswith(('root', 'pelvis', 'spine05')): return 'hips'
    if n in ('spine04', 'spine03'): return 'spine'
    if n in ('spine02', 'spine01', 'breast'): return 'chest'
    return 'neck' if n.startswith('neck') else 'head'
N = len(V); names = ['hips', 'spine', 'chest', 'neck', 'head'] + [p + s for s in 'LR' for p in ('cap', 'seat', 'shoulder', 'arm', 'fore', 'twist', 'hand', 'thumb', 'tip1', 'base2', 'tip2', 'base3', 'tip3', 'base4', 'tip4', 'base5', 'tip5', 'leg', 'shin', 'foot', 'toes')]
B = {n: i for i, n in enumerate(names)}; M = np.zeros((N, len(names)))
for b, l in W.items():
    for i, w in l: M[i, B[part(b)]] += w
J = {k: V[v].mean(0) for k, v in SK['joints'].items()}; H = lambda b: J[SK['bones'][b]['head']]; E = lambda b: J[SK['bones'][b]['tail']]
body = sorted({i for f, k in zip(F, G) if k == 'body' for i in f}); kd = KDTree(len(body))
for i in body: kd.insert(V[i], i)
kd.balance()
for i in range(N):
    if M[i].sum() < .5:
        for co, j, d in kd.find_n(V[i], 4): M[i] += M[j] / (d + .01)
M /= np.maximum(M.sum(1, keepdims=True), 1e-9)
# Metres, feet on the floor, Blender axes (z up, facing -y).
feet = V[body][:, 1].min(); S = .1; conv = lambda p: np.array([p[0] * S, -p[2] * S, (p[1] - feet) * S]); P = np.array([conv(p) for p in V])
print('HEIGHT', round(P[body][:, 2].max(), 3))
wrist = {s: conv(H('wrist.' + s)) for s in 'LR'}; ankle = {s: conv(H('foot.' + s)) for s in 'LR'}; neck = conv(H('neck01')); head = conv(H('head')); eye = {s: conv(H('eye.' + s)) for s in 'LR'}
top = P[body][:, 2].max(); face = (eye['L'] + eye['R']) / 2
HAND = [n for n in names if n[:-1] in ('hand', 'thumb') or n[:3] == 'tip' or n[:4] == 'base']; DIGIT = [n for n in HAND if n[:-1] != 'hand']; DF = {k: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) * S for k, v in FACES.items()}
W_ = lambda i, *n: sum(M[i, B[k]] for k in n)
bare = lambda i: W_(i, *HAND) > .3 or W_(i, 'footL', 'toesL', 'footR', 'toesR') > .3 or W_(i, 'head') > .02 or P[i, 2] > neck[2] - .078 and (W_(i, 'neck', 'head') > .1 or abs(P[i, 0]) < .115)
import bmesh
lips = conv((H('oris01') + H('oris05')) / 2); inside = lambda i: np.linalg.norm((P[i] - lips - (0, .030, 0)) * (1.35, .9, 1.3)) < .021 and P[i, 1] > lips[1] + .014
print('MOUTH', lips, 'EYE', eye['L'])
# Joints that swing a long way share the bend with a bone turned half as far, so shoulders and hips keep their roundness.
for s in 'LR':
    for half, limb, trunk in (('cap', 'arm', ('chest', 'shoulder', 'spine')), ('seat', 'leg', ('hips', 'spine'))):
        a = M[:, B[limb + s]].copy(); t = sum(M[:, B[n if n != 'shoulder' else n + s]] for n in trunk); k = np.minimum(a, t) * .8
        M[:, B[half + s]] = 2 * k; M[:, B[limb + s]] -= k
        for n in trunk: M[:, B[n if n != 'shoulder' else n + s]] *= 1 - k / np.maximum(t, 1e-9)
def mesh(name, fs, fts=None, move=None):
    ids = sorted({i for f in fs for i in f}); m = {i: k for k, i in enumerate(ids)}; Q = P if move is None else move
    me = bpy.data.meshes.new(name); me.from_pydata([Q[i] for i in ids], [], [[m[i] for i in f] for f in fs]); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if fts:
        uv = me.uv_layers.new(name='UVMap'); k = 0
        for f in fts:
            for t in f: uv.data[k].uv = T[t]; k += 1
    for n in names: o.vertex_groups.new(name=n)
    for i in ids:
        w = M[i].copy(); w[np.argsort(w)[:-4]] = 0; w /= w.sum()
        for b in np.nonzero(w > .004)[0]: o.vertex_groups[int(b)].add([m[i]], float(w[b]), 'REPLACE')
    c = me.color_attributes.new(name='mask', type='FLOAT_COLOR', domain='POINT')
    for k, i in enumerate(ids): c.data[k].color = (LIPS[i], LID[i], float(inside(i)), 1)
    for p in me.polygons: p.use_smooth = True
    return o, ids
pick = lambda grp, ok: ([f for f, k in zip(F, G) if k == grp and ok(f)], [t for f, t, k in zip(F, FT, G) if k == grp and ok(f)])
isface = lambda f: any(W_(i, 'head', 'neck') > .05 or P[i, 2] > neck[2] - .1 and abs(P[i, 0]) < .15 for i in f)
def halves(o):   # one round of smoothing, straight into the mesh
    m = o.modifiers.new('sub', 'SUBSURF'); m.levels = m.render_levels = 1; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='sub')
at_ = lambda o: np.array([v.co for v in o.data.vertices])
f, t = pick('body', lambda f: all(bare(i) for i in f) and not isface(f)); skin, _ = mesh('skin', f, t); halves(skin)
f, t = pick('body', lambda f: all(bare(i) for i in f) and isface(f)); facem, _ = mesh('face', f, t); halves(facem); F0 = at_(facem); MOVE = {}
for k, d in DF.items(): o, _ = mesh('x', f, None, P + d); halves(o); MOVE[k] = at_(o) - F0; bpy.data.objects.remove(o)
def shapes(o, D_):
    o.shape_key_add(name='Basis'); C = at_(o)
    for k, d in D_.items():
        if np.abs(d).max() > 1e-5: o.shape_key_add(name=k).data.foreach_set('co', (C + np.where(np.abs(d) > 1e-5, d, 0)).ravel())
shapes(facem, MOVE); near = KDTree(len(F0)); [near.insert(c, i) for i, c in enumerate(F0)]; near.balance(); onface = BVHTree.FromPolygons([Vector(c) for c in F0], [tuple(p.vertices) for p in facem.data.polygons])
def ride(o):   # brows and the like go wherever the skin under them goes
    N_ = [near.find_n(c, 3) for c in at_(o)]; shapes(o, {k: np.array([np.average([d[i] for _, i, _ in n], axis=0, weights=[1 / (x[2] + 1e-4) for x in n]) for n in N_]) for k, d in MOVE.items()})
# Ribbons: hair, brows and lashes are all this. Each is a line of points, the way out from her at each point, and a width.
rng = np.random.default_rng(7)
def ribbons(name, L, weights=None, bone='head', tilt=.6):
    ve, fa, no, co, we = [], [], [], [], []
    for pts, out, wide, tone in L:
        pts = np.asarray(pts); n = len(pts); d = np.gradient(pts, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; out = np.asarray(out) / (np.linalg.norm(out, axis=1, keepdims=True) + 1e-9); s = np.cross(d, out); s /= np.linalg.norm(s, axis=1, keepdims=True) + 1e-9; b = len(ve); w = np.broadcast_to(wide, n)
        for k in range(n):
            for q in (-1, 1): ve.append(pts[k] + s[k] * q * w[k] / 2); no.append((lambda v: v / np.linalg.norm(v))(out[k] + s[k] * q * tilt)); co.append((tone, k / (n - 1), q * .5 + .5, 1)); we.append(weights(pts[k]) if weights else ((bone, 1),))
            if k: fa.append((b + 2 * k - 2, b + 2 * k - 1, b + 2 * k + 1, b + 2 * k))
    me = bpy.data.meshes.new(name); me.from_pydata(ve, [], fa); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); c = me.color_attributes.new(name='mask', type='FLOAT_COLOR', domain='POINT'); c.data.foreach_set('color', np.array(co).ravel())
    for p in me.polygons: p.use_smooth = True
    me.use_auto_smooth = True; me.normals_split_custom_set_from_vertices([tuple(x) for x in no])
    for i, w in enumerate(we):
        for b, x in w: (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([i], x, 'REPLACE')
    return o
def onto(x, z, up=.0005): h, n, _, _ = onface.ray_cast(Vector((x, face[1] - .1, z)), Vector((0, 1, 0))); return (np.array(h) + np.array(n) * up, np.array(n)) if h else None
L = []
for sx in (-1, 1):
    for k in range(84):
        u = (k + rng.random()) / 84; row = rng.normal(0, .0009) * (1 - .55 * u); x = .0095 + .034 * u; z = eye['L'][2] + .0140 + .0044 * np.sin(min(u / .66, 1) * 1.57) - .0052 * max(0, (u - .66) / .34) ** 1.4 + row; a = np.radians(74 - 66 * min(1, u * 1.7) - 14 * max(0, u - .6) / .4 + rng.normal(0, 7)); ln = (.0052 + .002 * u) * (1 - .35 * max(0, u - .8) / .2) * rng.uniform(.8, 1.1); q = [onto(sx * (x + np.cos(a) * ln * t), z + np.sin(a) * ln * t - .0009 * t * t, .0004 + .0003 * t) for t in (0, .35, .7, 1)]
        if all(q): L.append(([c for c, _ in q], [n for _, n in q], np.array([.00036, .00040, .00030, .0001]), rng.random()))
brows = ribbons('brows', L); ride(brows)
# Upper lashes curl out from the rim of the lid; the lower ones are short and few.
f1 = {s: sorted({i for f, k in zip(F, G) if k == f'helper-{s}-eyelashes-2' for i in f}) for s in 'lr'}; f0 = {s: sorted({i for f, k in zip(F, G) if k == f'helper-{s}-eyelashes-1' for i in f}) for s in 'lr'}; L = []; DL = {k: [] for k in DF}
for s in 'lr':
    for ids, n, ln, rise in ((f1[s], 46, .0072, .75), (f0[s], 26, .0036, -.55)):
        c = eye[s.upper()]; A = P[ids]; r = np.linalg.norm(A - c, axis=1); xs = A[:, 0]; lo, hi = xs.min(), xs.max()
        for k in range(n):
            x = lo + (hi - lo) * (.04 + .92 * (k + .5 * rng.random()) / n); m = np.abs(xs - x) < .0022; j = [q for q in np.nonzero(m)[0]]
            if not j: continue
            j = min(j, key=lambda q: r[q]); i = ids[j]; root = A[j].copy(); root[0] = x; o_ = root - c; o_ /= np.linalg.norm(o_); fan = (x - c[0]) / .015; d = np.array([fan * .55, -1, .1 * rise]); d /= np.linalg.norm(d); l = ln * (1 - .35 * abs(fan)) * rng.uniform(.85, 1.1); pts = [root + d * l * t + np.array([0, 0, rise * l * .75 * t * t]) for t in (0, .35, .7, 1)]
            L.append((pts, [np.array([0, -.3, 1.]) if rise > 0 else np.array([0, -.3, -1.])] * 4, np.array([.00042, .00036, .00024, .00008]), .3)); [DL[q].extend([DF[q][i]] * 8) for q in DL]
lashes = ribbons('lashes', L); shapes(lashes, {k: np.array(v) for k, v in DL.items()})
f, t = pick('helper-upper-teeth', lambda f: True); f2, t2 = pick('helper-lower-teeth', lambda f: True); teeth, tid = mesh('teeth', f + f2, t + t2); shapes(teeth, {k: DF[k][tid] for k in DF})
elbow = {s: conv(H('lowerarm01.' + s)) for s in 'LR'}; down_ = {s: (wrist[s] - elbow[s]) / np.linalg.norm(wrist[s] - elbow[s]) for s in 'LR'}
# The suit: MakeHuman's smooth tights layer, eased out a little and relaxed so it reads as cloth.
f, t = pick('helper-tights', lambda f: all(P[i, 2] > ankle['L'][2] * .9 for i in f) and not any(W_(i, *DIGIT) > .2 or (P[i] - wrist['L' if P[i, 0] > 0 else 'R']) @ down_['L' if P[i, 0] > 0 else 'R'] > .022 for i in f if abs(P[i, 0]) > .2)); suit, sids = mesh('suit', f, t)
bm = bmesh.new(); bm.from_mesh(suit.data)
for _ in range(9): bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if not v.is_boundary], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bm.normal_update()
for v in bm.verts: v.co += v.normal * (.0045 if not v.is_boundary else .0015)
for v in bm.verts:   # snug at the collar, so it lies on her neck
    k = np.clip((v.co.z - neck[2] + .062) / .03, 0, 1) * np.clip((.115 - abs(v.co.x)) / .025, 0, 1); h, n, _, dist = onface.find_nearest(v.co)
    if k > 0 and dist < .03: v.co = v.co.lerp(h + n * .0022, float(k * k * (3 - 2 * k)))
bm.to_mesh(suit.data); bm.free()
for s in 'LR': f, t = pick('helper-' + s.lower() + '-eye', lambda f: True); o, ids = mesh('eye' + s, f); c = P[ids].mean(0); r = np.linalg.norm(P[ids] - c, axis=1).max(); uv = o.data.uv_layers.new(name='UVMap'); k = 0; [setattr(uv.data[l.index], 'uv', (.5 + (o.data.vertices[l.vertex_index].co.x - c[0]) / r / 2, .5 + (o.data.vertices[l.vertex_index].co.z - c[2]) / r / 2) if o.data.vertices[l.vertex_index].co.y < c[1] else (0, 0)) for l in o.data.loops]
# Hair scraped back into a bun, the way it is at every meet.
crown = np.array([0, head[1] + .075, top - .035])
HL = [(0, .0585), (.3, .0575), (.6, .050), (.85, .038), (1.05, .018), (1.22, .000), (1.34, -.006), (1.5, .010), (1.72, .002), (1.95, -.028), (2.4, -.050), (3.15, -.056)]; mid = np.array([0, head[1] + .012, face[2] + .02])
def line(p): a = np.arctan2(abs(p[0]), -(p[1] - mid[1])); return (p[2] - face[2]) - np.interp(a, *zip(*HL))   # above 0 is hair: over the forehead, in at the temples, down before the ears, round to the nape
f, t = pick('body', lambda f: all(W_(i, 'head') > .5 and line(P[i]) > -.012 for i in f) and not any(EAR[i] for i in f)); Q = P.copy(); cen = mid
for i in {i for x in f for i in x}: d = P[i] - cen; Q[i] = P[i] + d / np.linalg.norm(d) * (-.0012 + .0070 * np.clip((line(P[i]) + .004) / .060, 0, 1) ** .7)
cap, _ = mesh('cap', f, None, Q); halves(cap); K = BVHTree.FromPolygons([v.co.copy() for v in cap.data.vertices], [tuple(p.vertices) for p in cap.data.polygons])
def shell(d, up):
    h, n, _, far = K.ray_cast(Vector(cen + d * .3), Vector(-d)); f_, m, _, g_ = onface.ray_cast(Vector(cen + d * .3), Vector(-d))
    if not h or f_ and g_ < far - .004: h, n = f_, m   # past the edge of the cap: her own skin
    return (np.array(h) + d * up, np.array(n)) if h else None
unit = lambda v: v / np.linalg.norm(v); d = Vector((0, .62, .78)); rot = d.to_track_quat('Z', 'Y').to_euler(); at = Vector(crown); goal = unit(np.array(at) + np.array(d) * .004 - cen); L = []
def root(a, e):   # which way from the middle of her head the hairline is, on this side of it
    was = None
    for b in np.linspace(-1.1, 1.3, 34):
        v = np.array([np.sin(a) * np.cos(b), -np.cos(a) * np.cos(b), np.sin(b)]); q = shell(v, 0)
        if not q: was = None; continue
        x = line(q[0]) - e
        if was and was[0] < 0 <= x: return unit(was[1] + (v - was[1]) * (-was[0] / (x - was[0])))
        was = (x, v)
def comb(a, e, w, up, short=1, tone=None):   # one lock from the hairline (or above it) to the crown
    lo = root(a, e)
    if lo is None: return
    ang = np.arccos(np.clip(lo @ goal, -1, 1)); wob = rng.normal(0, .010); ph = rng.random() * 6; side = unit(np.cross(lo, goal) + 1e-6); pts, out = [], []
    for t in np.linspace(0, short, 15):
        v = (np.sin((1 - t) * ang) * lo + np.sin(t * ang) * goal) / max(np.sin(ang), 1e-3); v = unit(v + side * wob * np.sin(t * 5 + ph) * np.sin(t * np.pi)); q = shell(v, up * min(1, t * 6 + .15) * (1 + .8 * np.sin(t * 9 + ph) * .3))
        if not q: return
        pts.append(q[0]); out.append(q[1] * .6 + v * .4)
    L.append((pts, out, w * np.clip(np.linspace(.35, 5, 15), 0, 1) * np.linspace(1, .55, 15), rng.random() if tone is None else tone))
for k in range(620): comb((k + rng.random()) / 620 * 2 * np.pi - np.pi, rng.normal(.0005, .0016), .0042, .0007 + .0009 * rng.random())
for k in range(420): comb(rng.uniform(-np.pi, np.pi), rng.uniform(.006, .05), .0032, .0010 + .0010 * rng.random())
for k in range(70): comb(rng.uniform(-2.9, 2.9), rng.normal(-.001, .002), .0006, .0020 + .0012 * rng.random(), rng.uniform(.5, 1))   # flyaways
locks = ribbons('locks', L)
# Short soft hairs along the hairline.
L = []
for k in range(260):
    a = rng.uniform(-1.25, 1.25); v = root(a, -.0015 + rng.normal(0, .0015))
    if v is None: continue
    h, n, _, _ = onface.ray_cast(Vector(cen + v * .3), Vector(-v))
    if not h: continue
    n = np.array(n); up = unit(goal - v * (goal @ v) + rng.normal(0, .16, 3)); ln = rng.uniform(.005, .012); L.append(([np.array(h) + n * (.0002 + .0006 * t * t) + up * ln * t for t in (0, .4, .75, 1)], [n] * 4, np.array([.00045, .0004, .0003, .0001]), rng.random()))
wisps = ribbons('wisps', L)
def lump(name, make, bone='head'):
    make(); o = bpy.context.object; o.name = name; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); vg = o.vertex_groups.new(name=bone); vg.add(range(len(o.data.vertices)), 1, 'REPLACE'); c = o.data.color_attributes.new(name='mask', type='FLOAT_COLOR', domain='POINT'); c.data.foreach_set('color', [.3, .5, .5, 1] * len(o.data.vertices))
    for p in o.data.polygons: p.use_smooth = True
    return o
# The bun: a twist of hair wound round itself.
dv = np.array(d); ex = np.array([1., 0, 0]); ey = np.cross(dv, ex); base = np.array(at) + dv * .027; L = []
bun0 = lump('bun', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=.030, location=base, rotation=rot, scale=(1, 1, .72)))
for k in range(230):
    a0 = rng.random() * 6.283; turns = rng.uniform(1.5, 2.6); s0, s1 = sorted(rng.uniform(-.55, 1.45, 2)); s1 = max(s1, s0 + .55); fat = .0325 + .0022 * rng.random(); pts, out = [], []
    for t in np.linspace(0, 1, 16): e = s0 + (s1 - s0) * t; e = min(e, 1.5); a = a0 + turns * t * 1.6; rib = 1 + .055 * np.sin(3 * a - 5 * e); v = np.cos(e) * (np.cos(a) * ex + np.sin(a) * ey) + np.sin(e) * dv * .76; pts.append(base + v * fat * rib); out.append(np.cos(e) * (np.cos(a) * ex + np.sin(a) * ey) + np.sin(e) * dv * 1.3)
    L.append((pts, out, .0046 * np.sin(np.linspace(.25, 2.9, 16)), rng.random()))
wind = ribbons('wind', L)
tie = lump('tie', lambda: bpy.ops.mesh.primitive_torus_add(major_segments=56, minor_segments=10, major_radius=.0245, minor_radius=.0072, location=at + d * .010, rotation=rot))
for k, v in enumerate(tie.data.vertices): v.co += (v.co - (at + d * .010)).normalized() * .0032 * np.sin((k // 10) * 1.9)
# A ponytail and a braid, straight out behind in the file; the game lets them hang and swing.
TAIL, LONG = 7, .235; tb = [np.array(at) + dv * (.012 + LONG * k / TAIL) for k in range(TAIL + 1)]
def along(p): x = np.clip((np.asarray(p) - np.array(at)) @ dv / LONG - .012 / LONG, 0, .999) * TAIL - .5; i = int(np.floor(x)); w = x - i; return tuple((f'tail{min(max(q, 0), TAIL - 1)}', z) for q, z in ((i, 1 - w), (i + 1, w)) if z > .01 and not (i < 0 and q == i)) if i >= 0 else (('tail0', 1),)
L = []
for k in range(300):
    a = rng.random() * 6.283; q = np.sqrt(rng.uniform(.25, 1)); ln = rng.uniform(.80, 1); tw = rng.normal(0, .35); w0 = rng.random() * 6; pts, out = [], []
    for t in np.linspace(0, 1, 15): s_ = t * ln; R_ = q * (.010 + .0135 * np.sin(min(1, s_ * 2.1) * 1.57)) * (1 - .80 * max(0, s_ - .35) / .65); b = a + tw * t; v = np.cos(b) * ex + np.sin(b) * ey; pts.append(np.array(at) + dv * (.010 + LONG * s_) + v * (R_ + .0012 * np.sin(s_ * 11 + w0))); out.append(v)
    L.append((pts, out, .0052 * np.clip(np.linspace(1.6, .1, 15), 0, 1), rng.random()))
    L[-1] = (*L[-1], ln)
pony = ribbons('pony', [x[:4] for x in L], weights=along)
L = []
for st in range(3):
    for k in range(40):
        a = k / 40 * 6.283; pts, out = [], []; ln = rng.uniform(.93, 1); r_ = .0072
        for t in np.linspace(0, 1, 46): s_ = t * ln * .9; w = s_ * 27 + st * 2.094; thin = 1 - .5 * s_; c = np.array(at) + dv * (.012 + LONG * s_) + ex * np.sin(w) * .0098 * thin + ey * np.sin(2 * w) * .0052 * thin; g_ = dv * LONG + ex * np.cos(w) * 27 * .0098 + ey * np.cos(2 * w) * 54 * .0052; g_ = unit(g_); u1 = unit(np.cross(g_, ey)); u2 = np.cross(g_, u1); v = np.cos(a + s_ * 3) * u1 + np.sin(a + s_ * 3) * u2; pts.append(c + v * r_ * thin * (1 + .1 * rng.random() * 0)); out.append(v)
        L.append((pts, out, .0022, rng.random()))
for k in range(60):
    a = rng.random() * 6.283; v = np.cos(a) * ex + np.sin(a) * ey; q = rng.random(); L.append(([np.array(at) + dv * (.012 + LONG * (.9 + .13 * t)) + v * .008 * q * np.sin(min(1, t * 1.4) * 2) for t in np.linspace(0, 1, 6)], [v] * 6, .003 * np.linspace(1, .2, 6), rng.random()))
braid = ribbons('braid', L, weights=along)
end = lump('tie2', lambda: bpy.ops.mesh.primitive_torus_add(major_segments=20, minor_segments=8, major_radius=.0062, minor_radius=.0030, location=Vector(at) + d * (.012 + LONG * .9), rotation=rot), 'tail6')
# Bones.
bpy.ops.object.armature_add(); arm = bpy.context.object; arm.name = 'rig'; bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones; eb.remove(eb[0])
def bone(n, a, b, parent=None): x = eb.new(n); x.head = Vector(conv(a)); x.tail = Vector(conv(b)); x.roll = 0; x.parent = eb[parent] if parent else None
hipc = (H('upperleg01.L') + H('upperleg01.R')) / 2
bone('hips', hipc, H('spine04')); bone('spine', H('spine04'), H('spine02'), 'hips'); bone('chest', H('spine02'), H('neck01'), 'spine'); bone('neck', H('neck01'), H('head'), 'chest'); bone('head', H('head'), E('head'), 'neck')
for s in 'LR':
    k = '.' + s; bone('shoulder' + s, H('clavicle' + k), H('upperarm01' + k), 'chest'); bone('arm' + s, H('upperarm01' + k), H('lowerarm01' + k), 'shoulder' + s); bone('cap' + s, H('upperarm01' + k), H('lowerarm01' + k), 'shoulder' + s); bone('fore' + s, H('lowerarm01' + k), H('wrist' + k), 'arm' + s); bone('hand' + s, H('wrist' + k), H('finger3-1' + k), 'fore' + s); bone('twist' + s, H('lowerarm02' + k), H('wrist' + k), 'fore' + s); bone('thumb' + s, H('finger1-1' + k), H('finger1-2' + k), 'hand' + s); bone('tip1' + s, H('finger1-2' + k), E('finger1-3' + k), 'thumb' + s)
    for q in '2345': bone('base' + q + s, H(f'finger{q}-1' + k), H(f'finger{q}-2' + k), 'hand' + s); bone('tip' + q + s, H(f'finger{q}-2' + k), E(f'finger{q}-3' + k), 'base' + q + s)
    x = eb.new('look' + s); x.head = Vector(eye[s]); x.tail = Vector(eye[s]) + Vector((0, -.02, 0)); x.parent = eb['head']
    bone('leg' + s, H('upperleg01' + k), H('lowerleg01' + k), 'hips'); bone('seat' + s, H('upperleg01' + k), H('lowerleg01' + k), 'hips'); bone('shin' + s, H('lowerleg01' + k), H('foot' + k), 'leg' + s); bone('foot' + s, H('foot' + k), H('toe2-1' + k), 'shin' + s); bone('toes' + s, H('toe2-1' + k), E('toe2-3' + k), 'foot' + s)
for k in range(TAIL): x = eb.new(f'tail{k}'); x.head = Vector(tb[k]); x.tail = Vector(tb[k + 1]); x.parent = eb[f'tail{k - 1}' if k else 'head']
bpy.ops.object.mode_set(mode='OBJECT')
for s in 'LR': o = bpy.data.objects['eye' + s]; o.vertex_groups.clear(); o.vertex_groups.new(name='look' + s).add(range(len(o.data.vertices)), 1, 'REPLACE')
KIND = {'skin': 'skin', 'face': 'skin', 'suit': 'suit', 'eyeL': 'eye', 'eyeR': 'eye', 'cap': 'hair', 'locks': 'hair', 'wisps': 'hair', 'bun': 'hair', 'wind': 'hair', 'pony': 'hair', 'braid': 'hair', 'brows': 'hair', 'lashes': 'lash', 'teeth': 'teeth', 'tie': 'tie', 'tie2': 'tie'}; halves(bpy.data.objects['suit'])
for o in [x for x in bpy.data.objects if x.type == 'MESH' and x.name in KIND]:
    k = KIND[o.name]; m = bpy.data.materials.get(k) or bpy.data.materials.new(k); o.data.materials.clear(); o.data.materials.append(m); o.parent = arm; md = o.modifiers.new('rig', 'ARMATURE'); md.object = arm
for o in list(bpy.data.objects):
    if o is not arm and o.parent is not arm: bpy.data.objects.remove(o)
json.dump({'eyeL': list(eye['L']), 'eyeR': list(eye['R']), 'top': float(top), 'crown': list(map(float, crown)), 'head': list(map(float, head)), 'neck': list(map(float, neck)), 'mouth': list(map(float, np.mean([conv(H(b)) for b in ('oris01', 'oris05')], 0))), 'wrist': list(wrist['L']), 'elbow': list(elbow['L']), 'mid': list(map(float, mid)), 'line': [list(x) for x in HL], 'ankle': list(ankle['L'])}, open(OUT.replace('.glb', '.json'), 'w'), indent=1)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_skins=True, export_materials='EXPORT', export_try_sparse_sk=True, export_morph_normal=True, export_all_influences=False); print('TRIS', sum(len(o.data.polygons) * 2 for o in bpy.data.objects if o.type == 'MESH'))
