# Builds the gymnast from MakeHuman's CC0 body: blender -b -P tools/gymnast.py -- <makehuman checkout> <out.glb> <makehuman-data folder>
# She is always built dressed: the skin that the leotard and leggings cover is never made.
import bpy, json, sys, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
MH, OUT, ART = sys.argv[sys.argv.index('--') + 1:][:3]; D = MH + '/makehuman/data/'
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
# A grown athlete of about twenty, head to toe: strong shoulders and back, narrow waist, lean.
for r, wr in (('caucasian', .55), ('african', .2), ('asian', .25)): target(f'{r}-female-young', wr)
for m, wm in (('average', .25), ('max', .75)):
    for k, wk in (('average', .6), ('min', .4)): target(f'universal-female-young-{m}muscle-{k}weight', wm * wk)
lr = lambda n, w: {n % 'l': w, n % 'r': w}
for n, w in {'torso/torso-vshape-incr': .45, 'torso/torso-muscle-dorsi-incr': .5, 'torso/torso-scale-horiz-incr': .12, **lr('armslegs/%s-upperarm-shoulder-muscle-incr', .55), **lr('armslegs/%s-upperarm-muscle-incr', .3), **lr('armslegs/%s-lowerarm-muscle-incr', .2), **lr('armslegs/%s-upperleg-muscle-incr', .3), **lr('armslegs/%s-lowerleg-muscle-incr', .3)}.items(): V += w * moved(n)
# Her own face, on top of the average one.
both = lambda n, w: {n % 'l': w, n % 'r': w}
for n, w in {'mouth/mouth-cupidsbow-incr': .3, 'mouth/mouth-angles-up': .25, 'mouth/mouth-upperlip-volume-incr': .15, 'nose/nose-scale-horiz-decr': .3, 'nose/nose-width3-decr': .35, 'nose/nose-volume-decr': .3, 'nose/nose-point-up': .2, 'head/head-oval': .5, 'head/head-fat-decr': .3, 'forehead/forehead-scale-vert-decr': .55, 'forehead/forehead-temple-decr': .15, 'chin/chin-width-decr': .3, 'chin/chin-triangle': .1, 'chin/chin-jaw-drop-decr': .3, 'eyebrows/eyebrows-trans-up': .25, 'eyebrows/eyebrows-angle-up': .2, **both('eyes/%s-eye-scale-incr', .45), **both('eyes/%s-eye-height2-incr', .3), **both('eyes/%s-eye-corner2-up', .35), **both('eyes/%s-eye-bag-decr', .6), **both('cheek/%s-cheek-bones-incr', .35)}.items(): V += w * moved(n)
U = lambda **k: sum(w * moved('expression/units/caucasian/' + n.replace('_', '-')) for n, w in k.items()); both = lambda n, w: {n % 'left': w, n % 'right': w}
FACES = {'blink': U(**both('eye_%s_closure', 1.17)), 'smile': U(mouth_corner_puller=.9, **both('eye_%s_slit', .3)), 'grin': U(mouth_corner_puller=.8, mouth_elevation=.30, mouth_part_later=.10, **both('eye_%s_slit', .45), **both('nose_%s_elevation', .08)), 'open': U(mouth_open=.55), 'sad': U(mouth_depression=.7, mouth_protusion=.15, **both('eyebrows_%s_inner_up', .8)), 'up': U(**both('eyebrows_%s_up', .8), **both('eye_%s_opened_up', .5)), 'focus': U(mouth_compression=.6, **both('eyebrows_%s_down', .7), **both('eye_%s_slit', .3))}
# What a player can change about her face. Each works both ways: more of it, or less.
def shape(*n): return sum(moved(x) for x in n)
two = lambda n: (n % 'l', n % 'r')
FACES |= {'eyes': .8 * shape(*two('eyes/%s-eye-scale-incr')), 'tilt': .8 * shape(*two('eyes/%s-eye-corner2-up')), 'nose': -.8 * shape('nose/nose-scale-horiz-decr') - .5 * shape('nose/nose-width3-decr'), 'tip': .8 * shape('nose/nose-point-up'), 'lips': .7 * shape('mouth/mouth-upperlip-volume-incr', 'mouth/mouth-lowerlip-volume-incr'), 'jaw': .6 * shape('chin/chin-width-incr') + .5 * shape('head/head-round'), 'cheeks': .7 * shape(*two('cheek/%s-cheek-volume-incr')), 'chin': .6 * shape('chin/chin-height-incr')}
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
feet = V[body][:, 1].min(); S = 1.42 / (V[body][:, 1].max() - feet); conv = lambda p: np.array([p[0] * S, -p[2] * S, (p[1] - feet) * S]); P = np.array([conv(p) for p in V])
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
f, t = pick('body', lambda f: all(bare(i) for i in f) and not isface(f)); skin, _ = mesh('skin', f, t)
f, t = pick('body', lambda f: all(bare(i) for i in f) and isface(f)); facem, _ = mesh('face', f, t); halves(facem); F0 = at_(facem); MOVE = {}
for k, d in DF.items(): o, _ = mesh('x', f, None, P + d); halves(o); MOVE[k] = at_(o) - F0; bpy.data.objects.remove(o)
def shapes(o, D_):
    o.shape_key_add(name='Basis'); C = at_(o)
    for k, d in D_.items():
        if np.abs(d).max() > 1e-5: o.shape_key_add(name=k).data.foreach_set('co', (C + np.where(np.abs(d) > 1e-5, d, 0)).ravel())
shapes(facem, MOVE); near = KDTree(len(F0)); [near.insert(c, i) for i, c in enumerate(F0)]; near.balance(); onface = BVHTree.FromPolygons([Vector(c) for c in F0], [tuple(p.vertices) for p in facem.data.polygons])
def ride(o):   # brows and the like go wherever the skin under them goes
    N_ = [near.find_n(c, 3) for c in at_(o)]; shapes(o, {k: np.array([np.average([d[i] for _, i, _ in n], axis=0, weights=[1 / (x[2] + 1e-4) for x in n]) for n in N_]) for k, d in MOVE.items()})
# MakeHuman's own hair, brows and lashes: cards with real strands on them. Every point hangs from three points of the body, so they fit whoever she is.
def hung(path, V_):
    sc, L, on = np.ones(3), [], False
    for l in open(ART + '/' + path + '.mhclo'):
        q = l.split()
        if not q or q[0][0] == '#': continue
        if q[0] in ('x_scale', 'y_scale', 'z_scale'): a = 'xyz'.index(q[0][0]); sc[a] = abs(V_[int(q[1])][a] - V_[int(q[2])][a]) / float(q[3])
        elif q[0] == 'verts': on = True
        elif on and q[0].isdigit(): L.append(V_[int(q[0])] if len(q) == 1 else sum(float(q[3 + k]) * V_[int(q[k])] for k in range(3)) + np.array([float(x) for x in q[6:9]]) * sc)
        elif on and L: break
    return np.array(L)
def card(name, path, parts=None, bend=None, weights=None, morph=False, lift=0):
    z = np.load(ART + '/' + path + '.npz'); C = np.array([conv(p) for p in hung(path, V)]); f, fu, uv = z['fvert'].astype(int), z['fuvs'].astype(int), z['texco']
    if parts is not None: k = parts(C, f); f, fu = f[k], fu[k]
    ids = np.unique(f); m = np.full(len(C), -1); m[ids] = np.arange(len(ids)); f = m[f]; D_ = {}
    if morph: D_ = {k: np.array([conv(p) for p in hung(path, V + d)])[ids] - C[ids] for k, d in FACES.items()}
    C = C[ids]; keep = [[*dict.fromkeys(x)] for x in f.tolist()]; ok = [i for i, x in enumerate(keep) if len(x) > 2]
    tex = np.zeros((len(C), 2)); tex[f.ravel()] = uv[fu.ravel()]
    if bend: C = bend(C, tex)
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(c) for c in C], [], [keep[i] for i in ok]); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); u = me.uv_layers.new(name='UVMap'); k = 0
    for i in ok:
        for a in keep[i]: u.data[k].uv = uv[fu[i][list(f[i]).index(a)]]; k += 1
    c = me.color_attributes.new(name='mask', type='FLOAT_COLOR', domain='POINT'); c.data.foreach_set('color', [.5, .5, .5, 1] * len(C))
    for p in me.polygons: p.use_smooth = True
    for i, p in enumerate(C):
        for b, x in (weights(p) if weights else (('head', 1),)): (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([i], x, 'REPLACE')
    if D_: shapes(o, D_)
    return o, C, tex
# Ribbons: the bun and the braid. Each is a line of points, the way out from her at each point, and a width.
rng = np.random.default_rng(7)
STRIP = [(.024, .052), (.040, .070), (.055, .083), (.482, .497), (.488, .508), (.495, .515)]   # clean runs of strands in the hair picture
def ribbons(name, L, weights=None, bone='head', tilt=.6):
    ve, fa, no, co, we = [], [], [], [], []
    U_ = []
    for pts, out, wide, tone in L:
        u0, u1 = STRIP[int(tone * 7919) % len(STRIP)]; u0, u1 = (u0, u1) if int(tone * 104729) % 2 else (u1, u0)
        pts = np.asarray(pts); n = len(pts); d = np.gradient(pts, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; out = np.asarray(out) / (np.linalg.norm(out, axis=1, keepdims=True) + 1e-9); s = np.cross(d, out); s /= np.linalg.norm(s, axis=1, keepdims=True) + 1e-9; b = len(ve); w = np.broadcast_to(wide, n)
        for k in range(n):
            for q in (-1, 1): ve.append(pts[k] + s[k] * q * w[k] / 2); no.append((lambda v: v / np.linalg.norm(v))(out[k] + s[k] * q * tilt)); co.append((tone, k / (n - 1), q * .5 + .5, 1)); we.append(weights(pts[k]) if weights else ((bone, 1),)); U_.append((u0 + (u1 - u0) * (q * .5 + .5), .40 - .30 * k / (n - 1)))
            if k: fa.append((b + 2 * k - 2, b + 2 * k - 1, b + 2 * k + 1, b + 2 * k))
    me = bpy.data.meshes.new(name); me.from_pydata(ve, [], fa); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); c = me.color_attributes.new(name='mask', type='FLOAT_COLOR', domain='POINT'); c.data.foreach_set('color', np.array(co).ravel()); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.array([U_[l.vertex_index] for l in me.loops]).ravel())
    for p in me.polygons: p.use_smooth = True
    if hasattr(me, 'use_auto_smooth'): me.use_auto_smooth = True
    me.normals_split_custom_set_from_vertices([tuple(x) for x in no])
    for i, w in enumerate(we):
        for b, x in w: (o.vertex_groups.get(b) or o.vertex_groups.new(name=b)).add([i], x, 'REPLACE')
    return o
brows, _, _ = card('brows', 'eyebrows/eyebrow001/eyebrow001', morph=True)
lashes, _, _ = card('lashes', 'eyelashes/eyelashes01/eyelashes01', morph=True)
f, t = pick('helper-upper-teeth', lambda f: True); teeth, tid = mesh('teeth', f, t); shapes(teeth, {k: DF[k][tid] for k in DF})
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
for s in 'LR': f, t = pick('helper-' + s.lower() + '-eye', lambda f: True); o, ids = mesh('eye' + s, f); c = P[ids].mean(0); r = np.linalg.norm(P[ids] - c, axis=1).max(); uv = o.data.uv_layers.new(name='UVMap'); k = 0; [setattr(uv.data[l.index], 'uv', (.5 + (o.data.vertices[l.vertex_index].co.x - c[0]) / r / 2, .5 + (o.data.vertices[l.vertex_index].co.z - c[2]) / r / 2) if o.data.vertices[l.vertex_index].co.y < c[1] else (0, 0)) for l in o.data.loops]; EY = (o, ids) if s == 'L' else EY; shapes(o, {k: DF[k][ids] for k in ('eyes', 'tilt')})
# Hair scraped back, the way it is at every meet. The cap is the first part of MakeHuman's ponytail; the tail hangs from bones of its own.
unit = lambda v: v / np.linalg.norm(v); mid = np.array([0, head[1] + .012, face[2] + .02]); HAIR = 'hair/ponytail01/ponytail01'
def ontop(C, f):   # the biggest piece that reaches the front of her head: the rest are loose strands
    par = np.arange(len(C))
    def fd(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for q in f:
        for a in q[1:]: par[fd(a)] = fd(q[0])
    r = np.array([fd(q[0]) for q in f]); front = [k for k in np.unique(r) if C[np.unique(f[r == k])][:, 1].min() < head[1]]; return r == max(front, key=lambda k: (r == k).sum())
capo, CC, CT = card('cap', HAIR, ontop)
# Bring the hairline forward and down a little: the front of the cap slides over her head, staying just clear of it.
from mathutils.bvhtree import BVHTree
fm = bpy.data.objects['face'].data; tree = BVHTree.FromPolygons([v.co[:] for v in fm.vertices], [list(q.vertices) for q in fm.polygons]); mv = 0
for v in capo.data.vertices:
    p = np.array(v.co); w = np.clip((mid[1] + .02 - p[1]) / .07, 0, 1) * np.clip((p[2] - face[2] - .015) / .03, 0, 1); w = w * w * (3 - 2 * w)
    if w <= 0: continue
    n0 = tree.find_nearest(Vector(p)); gap = np.clip((Vector(p) - n0[0]).dot(n0[1]), .0012, .006); th = np.radians(7.5) * w; r_ = p - mid; q = mid + np.array([r_[0], r_[1] * np.cos(th) + r_[2] * np.sin(th) * -1, r_[1] * np.sin(th) * 1 + r_[2] * np.cos(th)]); n1 = tree.find_nearest(Vector(q)); v.co = n1[0] + n1[1] * float(gap); mv += 1
CC = at_(capo) if 'at_' in globals() else np.array([v.co for v in capo.data.vertices]); print('LINE moved', mv)
crown = np.array([0, np.sort(CC[:, 1])[-12:].mean() - .019, 0]); crown[2] = CC[CC[:, 1] > crown[1] - .012][:, 2].mean(); up_ = np.array([0, .74, .67]); hit_ = tree.ray_cast(Vector(mid + up_ * .3), Vector(-up_))[0]; crown = np.array(hit_) + up_ * .001; d = Vector((0, .80, .60)).normalized(); rot = d.to_track_quat('Z', 'Y').to_euler(); at = Vector(crown); print('CROWN', crown, 'HEAD', head)
# Where her hair starts all the way round, read off the picture: the skin under it is shaded to match.
import array
al = bpy.data.images.load(__import__('os').path.abspath('client/assets/girl/hair_a.png')); aw, ah = al.size; AL = np.array(al.pixels[:]).reshape(ah, aw, -1)[..., 0]; pts = []
for p in capo.data.polygons:
    l = list(p.loop_indices); X_ = np.array([capo.data.vertices[capo.data.loops[i].vertex_index].co for i in l]); Y_ = np.array([capo.data.uv_layers[0].data[i].uv for i in l])
    for a in np.linspace(.05, .95, 6):
        for b in np.linspace(.05, .95, 6):
            w = np.array([(1 - a) * (1 - b), a * (1 - b), a * b, (1 - a) * b])[:len(l)]; w /= w.sum(); u, v = w @ Y_
            if AL[min(ah - 1, int(v * ah)), min(aw - 1, int(u * aw))] > .6: pts.append(w @ X_)
pts = np.array(pts); ang = np.arctan2(np.abs(pts[:, 0]), -(pts[:, 1] - mid[1])); HL = []
for a in (0, .15, .3, .45, .6, .75, .9, 1.05, 1.2, 1.35, 1.5, 1.65, 1.8, 2.0, 2.3, 2.7, 3.14):
    k = np.abs(ang - a) < .09; HL.append((a, float(np.percentile(pts[k][:, 2], 3) - face[2]) if k.any() else HL[-1][1]))
front_ = lambda a: np.interp(a, [0, .15, .3, .5, .65, .8, .95, 1.1, 1.25], [.0475, .0485, .0500, .0485, .0440, .0340, .0190, .0040, -.004]); HL = [(a, float(front_(a)) if a < 1.25 else h) for a, h in HL]   # a grown woman's hairline: rounded, a little higher over the temples, down past the ear
print('LINE', [(a, round(b, 3)) for a, b in HL])
# Every lock runs from the hairline up over her scalp into the bun. Built from the bun outwards, so the loose, frayed end is the one at her forehead.
LOCK, OFF = [], []; bpy.data.objects.remove(capo); line_at = lambda a: np.interp(a, [x for x, _ in HL], [y for _, y in HL]) + face[2]
def scalp(p, gap): h, n, _, _ = tree.find_nearest(Vector(p)); return np.array(h) + np.array(n) * gap, np.array(n)
def comb(a, drop, gap, n=15, wob=0., reach=1.):
    # find the hairline in this direction, then walk a smooth arc from there to the bun, laying it on the scalp as it goes
    z = line_at(abs(a)) - drop; r0 = np.array([np.sin(a), -np.cos(a), 0]); q = np.array([mid[0], mid[1], z]) + r0 * .16; h = tree.ray_cast(Vector(q), Vector(-r0))[0]
    if h is None: return None
    s0, s1 = np.array(h) - mid, crown - mid; l0, l1 = np.linalg.norm(s0), np.linalg.norm(s1); u0, u1 = s0 / l0, s1 / l1; om = np.arccos(np.clip(u0 @ u1, -1, 1)); side = np.cross(u0, u1); side /= np.linalg.norm(side) + 1e-9; P_, O_ = [], []
    for t in np.linspace(1, 1 - reach, n):
        v = (np.sin((1 - t) * om) * u0 + np.sin(t * om) * u1) / max(np.sin(om), 1e-6) + side * wob * np.sin(t * np.pi); c, nn = scalp(mid + v * (l0 + (l1 - l0) * t), gap * (.35 + .65 * min(1, (t) * 5)) + .004 * max(0, t - .8) * 5 * .6); P_.append(c); O_.append(nn)
    return P_, O_
hairline = lambda a: -.003 + .003 * np.cos(a * 5) * (abs(a) < 1.2) + .0016 * np.sin(a * 23) + .0010 * np.sin(a * 51 + 1)     # nobody's is a ruled line
for k in range(1500):
    a = (rng.random() * 2 - 1) * 3.1; layer = rng.random(); c = comb(a, hairline(a) - rng.random() ** 2 * .016, .0010 + .0032 * layer, wob=rng.normal(0, .035))
    if c: LOCK.append((*c, (.0034 + .0050 * rng.random()) * np.interp(np.linspace(0, 1, 15), [0, .5, .8, 1], [1.2, 1, .6, .10]), rng.random()))
# The first centimetre is fine single hairs, and a few of them get away.
for k in range(1500):
    a = (rng.random() * 2 - 1) * 2.6; c = comb(a, hairline(a) + rng.normal(.001, .0022), .0009, wob=rng.normal(0, .07))
    if c: LOCK.append((*c, .0011 * np.interp(np.linspace(0, 1, 15), [0, .6, 1], [0, 1, .5]), rng.random()))
for k in range(130):
    a = rng.normal(0, 1.0) if k % 3 else rng.choice([-1, 1]) * rng.uniform(1.2, 2.9); c = comb(a, hairline(a) + rng.uniform(-.004, .005), .003, wob=rng.normal(0, .09))
    if c: P_, O_ = c; lift = np.linspace(0, 1, 15) ** 5 * rng.uniform(0, .008); P_ = [p + o * l for p, o, l in zip(P_, O_, lift)]; LOCK.append((P_, O_, .0008, rng.random()))
cap = ribbons('cap', LOCK, tilt=.35)
def lump(name, make, bone='head'):
    make(); o = bpy.context.object; o.name = name; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); vg = o.vertex_groups.new(name=bone); vg.add(range(len(o.data.vertices)), 1, 'REPLACE'); c = o.data.color_attributes.new(name='mask', type='FLOAT_COLOR', domain='POINT'); c.data.foreach_set('color', [.3, .5, .5, 1] * len(o.data.vertices))
    for p in o.data.polygons: p.use_smooth = True
    return o
# The bun: a twist of hair wound round itself.
dv = np.array(d); ex = np.array([1., 0, 0]); ey = np.cross(dv, ex); base = np.array(at) + dv * .027; L = []
bun0 = lump('bun', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=.034, location=base, rotation=rot, scale=(1, 1, .72)))
for k in range(170):
    a0 = rng.random() * 6.283; turns = rng.uniform(1.5, 2.6); s0, s1 = sorted(rng.uniform(-.55, 1.45, 2)); s1 = max(s1, s0 + .55); fat = .0368 + .0022 * rng.random(); pts, out = [], []
    for t in np.linspace(0, 1, 16): e = s0 + (s1 - s0) * t; e = min(e, 1.5); a = a0 + turns * t * 1.6; rib = 1 + .055 * np.sin(3 * a - 5 * e); v = np.cos(e) * (np.cos(a) * ex + np.sin(a) * ey) + np.sin(e) * dv * .76; pts.append(base + v * fat * rib); out.append(np.cos(e) * (np.cos(a) * ex + np.sin(a) * ey) + np.sin(e) * dv * 1.3)
    L.append((pts, out, .0088 * np.sin(np.linspace(.25, 2.9, 16)) ** .6, rng.random()))
wind = ribbons('wind', L)
tie = lump('tie', lambda: bpy.ops.mesh.primitive_torus_add(major_segments=56, minor_segments=10, major_radius=.0245, minor_radius=.0072, location=at + d * .010, rotation=rot))
for k, v in enumerate(tie.data.vertices): v.co += (v.co - (at + d * .010)).normalized() * .0032 * np.sin((k // 10) * 1.9)
band = lump('band', lambda: bpy.ops.mesh.primitive_torus_add(major_segments=44, minor_segments=10, major_radius=.0135, minor_radius=.0062, location=at + d * .006, rotation=rot))
for k, v in enumerate(band.data.vertices): v.co += (v.co - (at + d * .006)).normalized() * .0022 * np.sin((k // 10) * 1.9)
# A ponytail and a braid, straight out behind in the file; the game lets them hang and swing.
TAIL, LONG = 7, .270; tb = [np.array(at) + dv * (.012 + LONG * k / TAIL) for k in range(TAIL + 1)]
def along(p): x = np.clip((np.asarray(p) - np.array(at)) @ dv / LONG - .012 / LONG, 0, .999) * TAIL - .5; i = int(np.floor(x)); w = x - i; return tuple((f'tail{min(max(q, 0), TAIL - 1)}', z) for q, z in ((i, 1 - w), (i + 1, w)) if z > .01 and not (i < 0 and q == i)) if i >= 0 else (('tail0', 1),)
L = []
for k in range(190):
    a = rng.random() * 6.283; q = np.sqrt(rng.uniform(.30, 1)); ln = rng.uniform(.78, 1); tw = rng.normal(0, .30); w0 = rng.random() * 6; pts, out = [], []
    for t in np.linspace(0, 1, 17): s_ = t * ln; R_ = q * (.0105 + .0150 * np.sin(min(1, s_ * 2.4) * 1.57)) * (1 - .78 * max(0, s_ - .30) / .70); b = a + tw * t; v = np.cos(b) * ex + np.sin(b) * ey; pts.append(np.array(at) + dv * (-.004 + (LONG + .014) * s_) + v * (R_ + .0012 * np.sin(s_ * 9 + w0))); out.append(v)
    L.append((pts, out, .0115 * np.clip(np.linspace(1.5, .30, 17), 0, 1), rng.random()))
pony = ribbons('pony', L, weights=along)
L = []
for st in range(3):
    for k in range(40):
        a = k / 40 * 6.283; pts, out = [], []; ln = rng.uniform(.93, 1); r_ = .0072
        for t in np.linspace(0, 1, 46): s_ = t * ln * .9; w = s_ * 27 + st * 2.094; thin = 1 - .5 * s_; c = np.array(at) + dv * (.012 + LONG * s_) + ex * np.sin(w) * .0098 * thin + ey * np.sin(2 * w) * .0052 * thin; g_ = dv * LONG + ex * np.cos(w) * 27 * .0098 + ey * np.cos(2 * w) * 54 * .0052; g_ = unit(g_); u1 = unit(np.cross(g_, ey)); u2 = np.cross(g_, u1); v = np.cos(a + s_ * 3) * u1 + np.sin(a + s_ * 3) * u2; pts.append(c + v * r_ * thin * (1 + .1 * rng.random() * 0)); out.append(v)
        L.append((pts, out, .0040, rng.random()))
for k in range(60):
    a = rng.random() * 6.283; v = np.cos(a) * ex + np.sin(a) * ey; q = rng.random(); L.append(([np.array(at) + dv * (.012 + LONG * (.9 + .13 * t)) + v * .008 * q * np.sin(min(1, t * 1.4) * 2) for t in np.linspace(0, 1, 6)], [v] * 6, .003 * np.linspace(1, .2, 6), rng.random()))
braid = ribbons('braid', L, weights=along)
end = lump('tie2', lambda: bpy.ops.mesh.primitive_torus_add(major_segments=20, minor_segments=8, major_radius=.0062, minor_radius=.0030, location=Vector(at) + d * (.012 + LONG * .9), rotation=rot), 'tail6')
# Crystals: real little cut stones set all over the leotard. Which ones she's wearing depends on the pattern, and the game folds the others away.
def gems(n=2400, r=.0016):
    me = suit.data; me.calc_loop_triangles(); co = at_(suit); tr = np.array([t.vertices for t in me.loop_triangles]); A_ = co[tr]; c_ = A_.mean(1); nn = np.cross(A_[:, 1] - A_[:, 0], A_[:, 2] - A_[:, 0]); ar = np.linalg.norm(nn, axis=1) / 2; ok = (c_[:, 2] > hipz + .03) ; ar = ar * ok; cum = np.cumsum(ar) / ar.sum(); ve, fa, col, src, kept = [], [], [], [], KDTree(n * 8); pts = []; wv = [[(g.group, g.weight) for g in v.groups] for v in me.vertices]
    grid = {}
    for _ in range(n * 7):
        if len(pts) >= n: break
        t = np.searchsorted(cum, rng.random()); a, b = rng.random(2); a, b = (1 - a, 1 - b) if a + b > 1 else (a, b); p = A_[t][0] * (1 - a - b) + A_[t][1] * a + A_[t][2] * b; key = tuple((p / .0062).astype(int)); near_ = [q for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) for q in grid.get((key[0] + x, key[1] + y, key[2] + z), ())]
        if any(np.linalg.norm(p - q) < .0060 for q in near_): continue
        grid.setdefault(key, []).append(p); pts.append(p); nrm = nn[t] / (np.linalg.norm(nn[t]) + 1e-12); e1 = unit(np.cross(nrm, (.31, .2, .93))); e2 = np.cross(nrm, e1); R0 = r * rng.choice([.75, 1, 1, 1.35]); b0 = len(ve); q = rng.random(); sp = rng.random() * 1.05
        for rad, hi in ((1, .0), (.62, .55)):
            for k in range(6): an = k * 1.0472 + sp + (.52 if hi else 0); ve.append(p + (e1 * np.cos(an) + e2 * np.sin(an)) * R0 * rad + nrm * (R0 * hi + .0002)); col.append(((p[0] + .8) / 1.6, p[2] / 1.8, (.3 - p[1]) / .6, q)); src.append(tr[t][np.argmin(np.linalg.norm(A_[t] - p, axis=1))])
        for k in range(6): j = (k + 1) % 6; fa += [(b0 + k, b0 + j, b0 + 6 + k), (b0 + j, b0 + 6 + j, b0 + 6 + k)]
        fa += [(b0 + 6, b0 + 7, b0 + 8, b0 + 9), (b0 + 6, b0 + 9, b0 + 10, b0 + 11)]
    m2 = bpy.data.meshes.new('gems'); m2.from_pydata([tuple(x) for x in ve], [], fa); o = bpy.data.objects.new('gems', m2); bpy.context.collection.objects.link(o); c = m2.color_attributes.new(name='mask', type='FLOAT_COLOR', domain='POINT'); c.data.foreach_set('color', np.array(col).ravel()); [o.vertex_groups.new(name=g.name) for g in suit.vertex_groups]
    for i, v in enumerate(src):
        for g_, w in wv[v]: o.vertex_groups[g_].add([i], w, 'REPLACE')
    for p in m2.polygons: p.use_smooth = True
    print('GEMS', len(pts)); return o
hipz = conv((H('upperleg01.L') + H('upperleg01.R')) / 2)[2]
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
KIND = {'skin': 'skin', 'face': 'skin', 'suit': 'suit', 'eyeL': 'eye', 'eyeR': 'eye', 'gems': 'gems', 'cap': 'hair', 'bun': 'hair', 'wind': 'hair', 'pony': 'hair', 'braid': 'hair', 'brows': 'hair', 'lashes': 'lash', 'teeth': 'teeth', 'tie': 'tie', 'band': 'tie', 'tie2': 'tie'}; halves(bpy.data.objects['suit']); gems()
for o in [x for x in bpy.data.objects if x.type == 'MESH' and x.name in KIND]:
    k = KIND[o.name]; m = bpy.data.materials.get(k) or bpy.data.materials.new(k); o.data.materials.clear(); o.data.materials.append(m); o.parent = arm; md = o.modifiers.new('rig', 'ARMATURE'); md.object = arm
for o in list(bpy.data.objects):
    if o is not arm and o.parent is not arm: bpy.data.objects.remove(o)
json.dump({'eyeL': list(eye['L']), 'eyeR': list(eye['R']), 'top': float(top), 'crown': list(map(float, crown)), 'head': list(map(float, head)), 'neck': list(map(float, neck)), 'mouth': list(map(float, np.mean([conv(H(b)) for b in ('oris01', 'oris05')], 0))), 'wrist': list(wrist['L']), 'elbow': list(elbow['L']), 'mid': list(map(float, mid)), 'line': [list(x) for x in HL], 'ankle': list(ankle['L'])}, open(OUT.replace('.glb', '.json'), 'w'), indent=1)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_skins=True, export_materials='EXPORT', export_try_sparse_sk=True, export_morph_normal=True, export_all_influences=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False); print('TRIS', sum(len(o.data.polygons) * 2 for o in bpy.data.objects if o.type == 'MESH'))
