# Gives the game's gymnast a sculpted head. Her face keeps its own points, so blinking, smiling and every shape a player can change still work:
# the points are wrapped onto the sculpt, then the sculpt's skin and hair are baked onto them. Body, bones and moves aren't touched.
#   blender -b --factory-startup -P tools/head.py -- <gymnast before>.glb <sculpted head>.glb client/models/gymnast.glb client/assets/girl report.txt [fit|all]
import bpy, json, os, struct, sys, time, traceback
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
A = sys.argv[sys.argv.index('--') + 1:]; BASE, HEAD, OUT, ART, REPORT = A[:5]; STAGE = A[5] if len(A) > 5 else 'all'; T0 = time.time()
def say(*x): open(REPORT, 'a').write('%5ds %s\n' % (time.time() - T0, ' '.join(map(str, x))))
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
up = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1); yup = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)   # the game's axes to Blender's, and back
EYE = np.array([[.0269, -.0984, 1.3193], [-.0269, -.0984, 1.3193]]); BALL = .01445

# ---- the game's file, read and written as it is, so nothing but her head can change
KIND = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
class Glb:
    def __init__(s, path):
        b = open(path, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; s.j = json.loads(b[20:20 + n]); s.raw = b[28 + n:]; s.new = {}
    def view(s, i, off, kind, count):
        v = s.j['bufferViews'][i]; return np.frombuffer(s.raw, kind, count, v.get('byteOffset', 0) + off)
    def get(s, i):
        a = s.j['accessors'][i]; w = WIDE[a['type']]; k = KIND[a['componentType']]
        x = s.view(a['bufferView'], a.get('byteOffset', 0), k, a['count'] * w).reshape(-1, w).copy() if 'bufferView' in a else np.zeros((a['count'], w), k)
        if 'sparse' in a: q = a['sparse']; at = s.view(q['indices']['bufferView'], q['indices'].get('byteOffset', 0), KIND[q['indices']['componentType']], q['count']); x[at] = s.view(q['values']['bufferView'], q['values'].get('byteOffset', 0), k, q['count'] * w).reshape(-1, w)
        return x
    def prim(s, name): nd = next(n for n in s.j['nodes'] if n.get('name') == name and 'mesh' in n); return s.j['meshes'][nd['mesh']]['primitives'][0]
    def names(s, name): nd = next(n for n in s.j['nodes'] if n.get('name') == name and 'mesh' in n); return s.j['meshes'][nd['mesh']].get('extras', {}).get('targetNames', [])
    def put(s, x, sparse=False):
        w = 1 if x.ndim == 1 else x.shape[1]; s.j['accessors'].append({'componentType': next(k for k, v in KIND.items() if v == x.dtype.type), 'count': len(x), 'type': {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}[w]}); i = len(s.j['accessors']) - 1; s.new[i] = (x, sparse); return i
    def save(s, path):
        J = s.j; use = {}   # keep only what is still used
        def keep(i):
            if i not in use: use[i] = len(use)
            return use[i]
        for m in J['meshes']:
            for p in m['primitives']:
                p['attributes'] = {k: keep(v) for k, v in p['attributes'].items()}; p['indices'] = keep(p['indices'])
                if 'targets' in p: p['targets'] = [{k: keep(v) for k, v in t.items()} for t in p['targets']]
        for k in J['skins']: k['inverseBindMatrices'] = keep(k['inverseBindMatrices'])
        out, views, acc = bytearray(), [], []
        def lay(x, target=None):
            while len(out) % 4: out.append(0)
            views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': x.nbytes, **({'target': target} if target else {})}); out.extend(x.tobytes()); return len(views) - 1
        for i in sorted(use, key=use.get):
            a = dict(J['accessors'][i]); x, sparse = s.new[i] if i in s.new else (s.get(i), 'sparse' in a); n = {k: a[k] for k in ('componentType', 'count', 'type')}; y = x.reshape(len(x), -1)
            if a['componentType'] == 5126 and n['type'] == 'VEC3': n['min'], n['max'] = [[float(v) for v in f(0)] for f in (y.min, y.max)]
            if sparse: at = np.nonzero(np.abs(y).max(1) > 1e-6)[0].astype(np.uint16); at = at if len(at) else np.zeros(1, np.uint16); n['sparse'] = {'count': len(at), 'indices': {'bufferView': lay(at), 'componentType': 5123}, 'values': {'bufferView': lay(y[at].copy())}}
            else: n['bufferView'] = lay(x)
            acc.append(n)
        while len(out) % 4: out.append(0)
        J['accessors'], J['bufferViews'], J['buffers'] = acc, views, [{'byteLength': len(out)}]; js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
        open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out))

# ---- where the two faces agree, read off matched pictures: view, sculpt (x, y), game (x, y)
VIEW = {1: ('y', .000105, 1.312), 2: ('y', .000085, 1.262), 3: ('x', .0001, 1.30), 6: ('-x', .0001, 1.30)}
MARK = [(1, 135, 432, 112, 437), (1, 362, 456, 376, 442), (1, 245, 394, 235, 367), (1, 175, 404, 160, 387), (1, 310, 412, 310, 389), (1, 240, 478, 235, 498), (1, 165, 468, 160, 478), (1, 310, 473, 310, 483),
        (1, 500, 665, 500, 680), (1, 367, 700, 399, 715), (1, 500, 440, 500, 440), (1, 500, 560, 500, 565), (2, 500, 238, 500, 274), (2, 385, 236, 395, 270),
        (2, 270, 428, 285, 487), (2, 500, 408, 500, 483), (2, 500, 436, 500, 514), (2, 385, 398, 390, 468), (2, 385, 430, 390, 510), (2, 440, 345, 440, 378), (2, 500, 352, 500, 393), (2, 330, 385, 340, 430), (2, 500, 512, 500, 608), (2, 350, 485, 350, 570), (2, 500, 570, 500, 650), (2, 500, 700, 500, 780), (2, 300, 720, 300, 800),
        (3, 130, 200, 185, 312), (3, 243, 350, 287, 460), (3, 45, 645, 110, 707), (3, 150, 575, 187, 640), (3, 95, 450, 165, 500), (3, 30, 250, 90, 350)]
def seen(tree, view, px, py):
    ax, k, mid = VIEW[view]; u, z = (px - 500) * k, mid - (py - 500) * k; o, d = {'y': ((u, -1, z), (0, 1, 0)), 'x': ((1, u, z), (-1, 0, 0)), '-x': ((-1, -u, z), (1, 0, 0))}[ax]; return tree.ray_cast(Vector(o), Vector(d))[0]
def spline(a, b, soft=2e-4):   # the smoothest bend of space that takes points a to points b
    n = len(a); K = np.linalg.norm(a[:, None] - a[None], axis=2) + np.eye(n) * soft; P = np.hstack([np.ones((n, 1)), a]); M = np.block([[K, P], [P.T, np.zeros((4, 4))]]); w = np.linalg.solve(M, np.vstack([b - a, np.zeros((4, 3))]))
    return lambda p: p + np.linalg.norm(p[:, None] - a[None], axis=2) @ w[:n] + np.hstack([np.ones((len(p), 1)), p]) @ w[n:]

def sculpt():
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=HEAD); o = max((x for x in bpy.data.objects if x.type == 'MESH'), key=lambda x: len(x.data.vertices)); me = o.data
    v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); W = np.array(o.matrix_world); v = v.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; k = .344; v = np.stack([v[:, 1] * k, -v[:, 0] * k - .041, v[:, 2] * k + 1.2912], 1)
    o.matrix_world.identity(); me.vertices.foreach_set('co', v.astype(np.float32).ravel()); me.update(); f = np.empty(len(me.polygons) * 3, np.int32); me.polygons.foreach_get('vertices', f); uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv)
    return o, v, f.reshape(-1, 3), uv.reshape(-1, 2)
def pixels(i): a = np.empty(i.size[0] * i.size[1] * 4, np.float32); i.pixels.foreach_get(a); return a.reshape(i.size[1], i.size[0], 4)
def blur(a, r):   # three box passes, wrapping
    for _ in range(3):
        for ax in (0, 1): c = np.cumsum(np.concatenate([np.take(a, range(-r - 1, 0), ax), a, np.take(a, range(0, r), ax)], ax), ax, dtype=np.float64); n = a.shape[ax]; a = ((np.take(c, range(2 * r + 1, 2 * r + 1 + n), ax) - np.take(c, range(0, n), ax)) / (2 * r + 1)).astype(np.float32)
    return a

def wrap(G, tree, hairy, fn):
    p = G.prim('face'); raw = up(G.get(p['attributes']['POSITION'])).astype(np.float64); idx = G.get(p['indices']).reshape(-1, 3); mask = G.get(p['attributes']['COLOR_0'])
    _, first, back = np.unique(np.round(raw * 1e6).astype(np.int64), axis=0, return_index=True, return_inverse=True); back = back.ravel(); P = raw[first]; F = back[idx]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; inside = mask[first, 2]
    game = BVHTree.FromPolygons([tuple(x) for x in P], F.tolist()); a, b = [], []
    marks = MARK + [(6 if v == 3 else v, 1000 - x, y, 1000 - X, Y) for v, x, y, X, Y in MARK if v == 3 or x != 500]
    for m in marks:
        s, g = seen(tree, *m[:3]), seen(game, m[0], *m[3:])
        if s is None or g is None or (s - g).length > .02: say('mark missed', m, s, g); continue
        a.append(g); b.append(s)
    for g, s in (((0, -.1079, 1.2276), (0, -.104, 1.2346)), ((0, -.0767, 1.2268), (0, -.0793, 1.2333))): a.append(game.find_nearest(Vector(g))[0]); b.append(tree.find_nearest(Vector(s))[0])
    for g in ((0, -.03, 1.4238), (0, .056, 1.35), (.07, -.02, 1.37), (-.07, -.02, 1.37), (0, -.09, 1.39)): g = game.find_nearest(Vector(g))[0]; h = tree.find_nearest(g); a.append(g); b.append(h[0] - h[1] * .003)
    for x in (-.055, 0, .055):
        for y in (-.06, .03):
            for z in (1.13, 1.18): a.append(Vector((x, y, z))); b.append(Vector((x, y, z)))
    a, b = np.array(a), np.array(b); say('marks', len(a), 'moved mm', np.round(np.linalg.norm(b - a, axis=1).mean() * 1000, 1)); W = spline(a, b); E = np.unique(np.sort(np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); n = len(P); deg = np.bincount(E.ravel(), minlength=n)
    near = lambda x: np.stack([np.bincount(E[:, 0], x[E[:, 1], k], n) + np.bincount(E[:, 1], x[E[:, 0], k], n) for k in range(x.shape[1])], 1) / deg[:, None]
    def normals(Q): c = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); return unit(np.stack([sum(np.bincount(F[:, k], c[:, q], n) for k in range(3)) for q in range(3)], 1))
    rise = lambda q: step(1.193, 1.268, q[:, 2]) * (1 - step(.060, .080, np.abs(q[:, 0])) * (1 - step(1.215, 1.245, q[:, 2]))); neck = rise(P); lids = np.minimum(*(np.linalg.norm((P - e) * (.85, 1, 1.1), axis=1) for e in EYE)); seam = np.array([[(x - 500) * .000085, 1.262 - (z - 500) * .000085] for x, z in ((285, 487), (390, 489), (500, 498), (610, 489), (715, 487))]); lip = np.min([np.linalg.norm(P[:, [0, 2]] - (a_ + (c_ - a_) * np.clip(((P[:, [0, 2]] - a_) @ (c_ - a_)) / ((c_ - a_) @ (c_ - a_)), 0, 1)[:, None]), axis=1) for a_, c_ in zip(seam, seam[1:])], 0); lip = np.where(P[:, 1] < -.085, lip, 1)
    free = neck * step(.0165, .024, lids) * (inside < .02) * step(.0022, .0055, lip); side = 1 + 14 * step(-.078, -.062, P[:, 1]); under = np.zeros(n); Q = P + (W(P) - P) * neck[:, None]
    for r, stiff in enumerate((12, 8, 6, 4, 3, 2, 1.2, .8, .5, .35)):
        N = normals(Q); d = np.zeros((n, 3)); w = np.zeros(n); sink = under.copy()
        for i in np.nonzero(free > .01)[0]:
            q, m = Vector(Q[i]), Vector(N[i]); best = None
            for s in (1, -1):
                h, hn, fi, dist = tree.ray_cast(q - m * s * .0005, m * s, .012)
                if h is not None and hn.dot(m) > .35 and (best is None or dist < best[2]): best = (h, hn, dist, fi)
            if best is None:
                h, hn, fi, dist = tree.find_nearest(q, .006)
                if h is None or hn.dot(m) < .5: continue
                best = (h, hn, dist, fi)
            d[i] = np.array(best[0] - q) - N[i] * .0032 * sink[i]; w[i] = free[i]; under[i] = hairy[fn[best[3]]].mean()
        for _ in range(25): under = .3 * under + .7 * near(under[:, None])[:, 0]
        x = d.copy(); st = (stiff * side)[:, None]
        for _ in range(120): x = (w[:, None] * d + st * near(x)) / (w[:, None] + st)
        Q = Q + x * neck[:, None]
    gap = np.array([(lambda h: h[3] if h[0] else 1)(tree.find_nearest(Vector(q))) for q in Q[(free > .9) & (P[:, 1] < -.05)]]); say('fit: mean gap mm %.2f, 95%% %.2f' % (gap.mean() * 1000, np.percentile(gap, 95) * 1000)); extra = Q - (P + (W(P) - P) * neck[:, None])
    def clear(X, m=.0005):   # lids lie on the eyes, never in them
        for e in EYE: v = X - e; r = np.linalg.norm(v, axis=1); k = (r < BALL + m) & (v[:, 1] < .002) & (lids < .019); X = np.where(k[:, None], e + v / r[:, None] * (BALL + m), X)
        return X
    warp = lambda p, by: p + (W(p) - p) * rise(p)[:, None] if len(p) else p
    Q = clear(Q); N = normals(Q); shapes = {}
    for k, t in zip(G.names('face'), p['targets']):
        D = up(G.get(t['POSITION'])).astype(np.float64)[first]; on = np.abs(D).max(1) > 1e-6; X = Q.copy(); X[on] = (warp((P + D)[on], 0) + extra[on]); X = clear(X, .0009 if k == 'blink' else .0005); D2 = X - Q; D2[np.linalg.norm(D2, axis=1) < 2e-6] = 0; shapes[k] = (D2, normals(X) - N)
    return dict(P=P, Q=Q, F=F, N=N, back=back, first=first, shapes=shapes, W=warp, extra=extra, mask=mask, prim=p, idx=idx)

def picture(name, a, q=88, png=False):
    h, w = a.shape[:2]; f = np.ones((h, w, 4), np.float32); f[..., :3] = np.clip(a if a.ndim == 3 else a[..., None], 0, 1); i = bpy.data.images.new(name, w, h, alpha=False); i.colorspace_settings.name = 'Non-Color'; i.pixels.foreach_set(f.ravel()); i.file_format = 'JPEG'; i.filepath_raw = os.path.join(ART, name + '.jpg'); i.save(quality=q); say(name, w, h, os.path.getsize(i.filepath_raw) // 1024, 'KB'); bpy.data.images.remove(i)
def shrink(a): return a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, -1).mean((1, 3))[..., 0]
def lump(name, v, f, uv=None, normals=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in v], [], f.tolist()); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.polygons.foreach_set('use_smooth', [True] * len(f))
    if uv is not None: me.uv_layers.new(name='UVMap').data.foreach_set('uv', uv.astype(np.float32).ravel())
    if normals is not None: me.normals_split_custom_set([tuple(x) for x in normals])
    return o

def main():
    open(REPORT, 'w').close(); G = Glb(BASE); her, v, f, uv = sculpt(); say('sculpt', len(v), 'points', v.min(0).round(3), v.max(0).round(3))
    pic = next(i for i in bpy.data.images if i.name.startswith('Color')); nor = next(i for i in bpy.data.images if i.name.startswith('Normal')); C = pixels(pic)[..., :3]; S = C.shape[0]; C = np.where(C <= .04045, C / 12.92, ((C + .055) / 1.055) ** 2.4)
    at = np.clip((uv * S).astype(int), 0, S - 1); vc = np.zeros((len(v), 3), np.float32); vc[f.ravel()] = C[at[:, 1], at[:, 0]]; L = vc @ np.array([.3, .6, .1])
    cheek = (v[:, 1] < -.075) & (np.abs(v[:, 0]) < .055) & (v[:, 2] > 1.245) & (v[:, 2] < 1.375) & (L > np.median(L[(v[:, 1] < -.09) & (np.abs(v[:, 2] - 1.293) < .012)]) * .8); skin = np.median(vc[cheek], 0); say('skin', skin.round(3), 'lum', round(float(skin @ [.3, .6, .1]), 3))
    # Hair is what's dark, outside the part of her face that has eyes, brows and lips.
    face = (v[:, 1] < -.084) & (v[:, 2] < 1.352) | (v[:, 2] < 1.24); region = 1 - face.astype(np.float32); ls = float(skin @ [.3, .6, .1]); hairy = region * (1 - step(.25, .62, L / ls))
    hc = np.median(vc[hairy > .9], 0); say('hair', hc.round(4), 'share', round(float((hairy > .5).mean()), 3)); tree = BVHTree.FromPolygons([tuple(x) for x in v], f.tolist()); say('tree')
    R = wrap(G, tree, hairy, f)
    p = R['prim']; b = R['back']; pos = R['Q'][b]; nrm = R['N'][b]; p['attributes']['POSITION'] = G.put(yup(pos).astype(np.float32)); p['attributes']['NORMAL'] = G.put(yup(nrm).astype(np.float32)); names = G.names('face')
    for k, t in zip(names, p['targets']): d, dn = R['shapes'][k]; t['POSITION'] = G.put(yup(d[b]).astype(np.float32), True); t['NORMAL'] = G.put(np.where(np.abs(dn[b]).max(1, keepdims=True) > .002, yup(dn[b]), 0).astype(np.float32), True)
    kd = KDTree(len(R['P'])); [kd.insert(x, i) for i, x in enumerate(R['P'])]; kd.balance()
    def ride(name):
        q = G.prim(name); a = q['attributes']; x = up(G.get(a['POSITION'])).astype(np.float64); near = [kd.find_n(c, 3) for c in x]; e = np.array([np.average(R['extra'][[i for _, i, _ in m]], axis=0, weights=[1 / (d + 1e-4) for *_, d in m]) for m in near]); y = R['W'](x, 0) + e
        if name == 'lashes':   # sit just off the lid
            for c in EYE: w = y - c; r = np.linalg.norm(w, axis=1); k = r < BALL + .0012; y = np.where(k[:, None], c + w / r[:, None] * (BALL + .0012), y)
        if name == 'teeth': y = y + (0, -.002, -.005)   # her lip line is lower than the old face's
        a['POSITION'] = G.put(yup(y).astype(np.float32))
        for k, t in zip(G.names(name), q.get('targets', [])):
            D = up(G.get(t['POSITION'])).astype(np.float64); on = np.abs(D).max(1) > 1e-6; z = y.copy(); z[on] = R['W']((x + D)[on], 0) + e[on]
            if name == 'lashes':
                for c in EYE: w = z - c; r = np.linalg.norm(w, axis=1); g = r < BALL + .0014; z = np.where(g[:, None], c + w / r[:, None] * (BALL + .0014), z)
            t['POSITION'] = G.put(yup(z - y).astype(np.float32), True)
    for n in ('lashes', 'teeth', 'brows'): ride(n)
    say('expressions carried over'); np.savez(os.path.join(os.path.dirname(REPORT), 'fit.npz'), Q=R['Q'], F=R['F'])
    if STAGE == 'fit': G.save(OUT); say('done'); return
    # ---- her hair: cut from the sculpt as it is, the bun apart from the rest so it can be swapped for a ponytail or a braid
    top = (v[:, 1] + .0247) * .525 + (v[:, 2] - 1.4166) * .85 > 0; top &= v[:, 1] > -.03; e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); wide = hairy.copy()
    for _ in range(3): g = wide.copy(); np.maximum.at(g, e[:, 0], wide[e[:, 1]]); np.maximum.at(g, e[:, 1], wide[e[:, 0]]); wide = g
    on = (wide[f] > .05).all(1); luv = uv.reshape(-1, 3, 2); bunny = top[f].sum(1) >= 2; made = []
    for name, k, count in (('cap', on & ~bunny, 30000), ('bun', bunny, 12000)):
        ids, m = np.unique(f[k], return_inverse=True); o = lump(name, v[ids], m.reshape(-1, 3), luv[k].reshape(-1, 2)); bpy.context.view_layer.objects.active = o; md = o.modifiers.new('less', 'DECIMATE'); md.ratio = min(1, count / k.sum()); bpy.ops.object.modifier_apply(modifier='less'); made.append(o); say(name, int(k.sum()), 'to', len(o.data.polygons), 'triangles')
    fu = G.get(p['attributes']['TEXCOORD_0']).astype(np.float64); lo, hi = fu.min(0), fu.max(0); fu = .004 + (fu - lo) / (hi - lo) * .992; say('face used', (hi - lo).round(3), 'of the old picture'); p['attributes']['TEXCOORD_0'] = G.put(fu.astype(np.float32)); tri = G.get(p['indices']).reshape(-1, 3).astype(int)
    fo = lump('faceN', pos, tri, np.stack([fu[tri.ravel(), 0], 1 - fu[tri.ravel(), 1]], 1), nrm[tri.ravel()])
    # What the sculpt's colours say, apart from the colour itself: skin and hair are both kept as "how much lighter or darker than usual here", so the game can tint them.
    enc = lambda d: np.sqrt(np.clip(d, 0, 2) / 2); lum = C @ np.array([.3, .6, .1], np.float32); darkness = 1 - step(.25, .62, lum / ls); C = np.where((C[..., 2] > C[..., 0] * 1.05)[..., None], skin, C).astype(np.float32)
    # How dark the hair is hereabouts, worked out across the surface rather than the picture, so patches in the picture don't show.
    _, wf, wb = np.unique(np.round(v * 1e5).astype(np.int64), axis=0, return_index=True, return_inverse=True); wb = wb.ravel(); we = wb[e]; n_w = len(wf); hw = (hairy[wf] + .001); hl = L[wf] * hw; dg = np.bincount(we.ravel(), minlength=n_w) + 1.
    for _ in range(140): hl, hw = ((x + np.bincount(we[:, 0], x[we[:, 1]], n_w) + np.bincount(we[:, 1], x[we[:, 0]], n_w)) / dg for x in (hl, hw))
    local = np.sqrt(np.maximum(hl / hw, .002))[wb]
    def image(name, a): h, w = a.shape[:2]; q = np.ones((h, w, 4), np.float32); q[..., :3] = a if a.ndim == 3 else a[..., None]; i = bpy.data.images.new(name, w, h, alpha=False, float_buffer=False); i.colorspace_settings.name = 'Non-Color'; i.pixels.foreach_set(q.ravel()); i.pack(); return i
    pics = {'skin': image('skin', enc(C / skin)), 'hair': image('hair', np.sqrt(np.clip(lum, 0, 1))), 'dark': image('dark', darkness)}; me = her.data; at_ = me.color_attributes.new(name='region', type='FLOAT_COLOR', domain='POINT'); at_.data.foreach_set('color', np.repeat(region[:, None], 4, 1).astype(np.float32).ravel()); at_ = me.color_attributes.new(name='local', type='FLOAT_COLOR', domain='POINT'); at_.data.foreach_set('color', np.repeat(local[:, None], 4, 1).astype(np.float32).ravel()); say('pictures ready')
    mat = me.materials[0]; nt = mat.node_tree; end = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); surface = end.inputs['Surface'].links[0].from_socket; em = nt.nodes.new('ShaderNodeEmission'); node = {}
    for k, i in pics.items(): node[k] = nt.nodes.new('ShaderNodeTexImage'); node[k].image = i
    vc_ = nt.nodes.new('ShaderNodeVertexColor'); vc_.layer_name = 'region'; mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; nt.links.new(node['dark'].outputs[0], mul.inputs[0]); nt.links.new(vc_.outputs[0], mul.inputs[1]); mix = nt.nodes.new('ShaderNodeMixRGB'); nt.links.new(mul.outputs[0], mix.inputs[0]); nt.links.new(node['skin'].outputs[0], mix.inputs[1]); lc = nt.nodes.new('ShaderNodeVertexColor'); lc.layer_name = 'local'; last = node['hair'].outputs[0]
    for op, by in (('DIVIDE', lc.outputs[0]), ('POWER', .85), ('MULTIPLY', .7071)):
        mn = nt.nodes.new('ShaderNodeMath'); mn.operation = op; nt.links.new(last, mn.inputs[0]); last = mn.outputs[0]
        if isinstance(by, float): mn.inputs[1].default_value = by
        else: nt.links.new(by, mn.inputs[1])
    nt.links.new(last, mix.inputs[2])
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences
    try: pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pr.devices]; sc.cycles.device = 'GPU' if pr.has_active_device() else 'CPU'
    except Exception: sc.cycles.device = 'CPU'
    say('baking on', sc.cycles.device); bk = sc.render.bake; bk.use_selected_to_active = True; bk.margin = 24
    def onto(o, size, what, reach=.006, spp=4):
        t = bpy.data.images.new('t', size, size, alpha=False, float_buffer=True); t.colorspace_settings.name = 'Non-Color'; m = o.data.materials[0] if o.data.materials else bpy.data.materials.new('to'); 
        if not o.data.materials: m.use_nodes = True; o.data.materials.append(m)
        tn = m.node_tree.nodes.get('to') or m.node_tree.nodes.new('ShaderNodeTexImage'); tn.name = 'to'; tn.image = t; m.node_tree.nodes.active = tn
        if what == 'NORMAL': nt.links.new(surface, end.inputs['Surface'])
        else: nt.links.new(what, em.inputs[0]); nt.links.new(em.outputs[0], end.inputs['Surface'])
        for x in bpy.data.objects: x.select_set(x in (o, her)); x.hide_render = x not in (o, her)
        bpy.context.view_layer.objects.active = o; sc.cycles.samples = spp; bk.cage_extrusion = reach; bk.max_ray_distance = reach * 3; bpy.ops.object.bake(type='NORMAL' if what == 'NORMAL' else 'EMIT'); a = pixels(t)[..., :3]; bpy.data.images.remove(t); return a
    skin_d = onto(fo, 4096, mix.outputs[0]); say('skin baked'); hair_m = onto(fo, 1024, mul.outputs[0])[..., 0]; n_ = onto(fo, 2048, 'NORMAL')
    # Her lids are the game's own, so the sculpt's lashes shouldn't leave dents in them.
    lid = np.min([np.linalg.norm((pos - c) * (.85, 1, 1.1), axis=1) for c in EYE], 0); a_ = fo.data.color_attributes.new(name='lid', type='FLOAT_COLOR', domain='POINT'); low = 1 - step(1.218, 1.240, pos[:, 2]); a_.data.foreach_set('color', np.stack([np.maximum(1 - step(.0165, .0215, lid), low), low, 1 - step(.040, .047, np.linalg.norm(pos - (0, -.0018, 1.4026), axis=1)), low * 0 + 1], 1).astype(np.float32).ravel()); m = fo.data.materials[0]; q = m.node_tree; vn = q.nodes.new('ShaderNodeVertexColor'); vn.layer_name = 'lid'; e2 = q.nodes.new('ShaderNodeEmission'); q.links.new(vn.outputs[0], e2.inputs[0]); q.links.new(e2.outputs[0], next(x for x in q.nodes if x.type == 'OUTPUT_MATERIAL').inputs['Surface'])
    bk.use_selected_to_active = False; t = bpy.data.images.new('t2', 2048, 2048, alpha=False, float_buffer=True); t.colorspace_settings.name = 'Non-Color'; q.nodes['to'].image = t; q.nodes.active = q.nodes['to']; [x.select_set(x is fo) for x in bpy.data.objects]; bpy.context.view_layer.objects.active = fo; bpy.ops.object.bake(type='EMIT'); flat = pixels(t)[..., :3]; crown = flat[..., 2:]; low = np.repeat(np.repeat(flat[..., 1:2], 2, 0), 2, 1); flat = flat[..., :1]; nk = (v[:, 2] > 1.222) & (v[:, 2] < 1.245) & (v[:, 1] > -.075) & (hairy < .01) & (L > ls * .6); tone = enc(np.median(vc[nk], 0) / skin); say('neck tone', tone.round(3)); skin_d = skin_d * (1 - low) + tone.astype(np.float32) * low; big = np.repeat(np.repeat(crown, 2, 0), 2, 1); skin_d = skin_d * (1 - big) + .56 * big; hair_m = np.maximum(hair_m, shrink(crown)); bk.use_selected_to_active = True; n_ = n_ * (1 - flat) + np.array([.5, .5, 1]) * flat
    fill = lambda a, v: np.where((a.sum(2) < .01)[..., None], np.array(v, np.float32), a); skin_d = fill(skin_d, [.707] * 3); n_ = fill(n_, [.5, .5, 1])
    picture('face', skin_d, 88); picture('face_hair', hair_m, 88); picture('face_nor', n_, 90)
    joints, weights = (G.get(p['attributes'][k])[R['first']] for k in ('JOINTS_0', 'WEIGHTS_0')); kq = KDTree(len(R['Q'])); [kq.insert(x, i) for i, x in enumerate(R['Q'])]; kq.balance(); head_j = [G.j['nodes'][i].get('name') for i in G.j['skins'][0]['joints']].index('head')
    both = [None, None]
    for o in made:
        me = o.data; vv = np.array([x.co for x in me.vertices]); ll = np.array([l.vertex_index for l in me.loops]); uu = np.empty(len(ll) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uu); uu = uu.reshape(-1, 2); nn = np.array([x.normal for x in me.vertices]); key = np.hstack([ll[:, None], np.round(uu * 65535).astype(int)]); _, a_, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); q = G.prim(o.name); at2 = q['attributes']; w = vv[ll[a_]] + nn[ll[a_]] * .0004
        c = onto(o, 4096, mix.outputs[0], .003)[..., 0]; h = onto(o, 4096, mul.outputs[0], .003)[..., 0]; b_ = onto(o, 2048, 'NORMAL', .003); u_ = np.clip((uu * 2048).astype(int), 0, 2047); own = np.zeros((2048, 2048), bool); own[u_[:, 1], u_[:, 0]] = True; cover = (np.abs(b_ - b_[0, 0]).sum(2) > 1e-4)
        both[0] = np.dstack([c, h, np.zeros_like(c)]) if both[0] is None else np.where((h > both[0][..., 1])[..., None], np.dstack([c, h, np.zeros_like(c)]), both[0]); both[1] = b_ if both[1] is None else np.where((b_.sum(2) > .01)[..., None] & (both[1].sum(2) <= .01)[..., None], b_, both[1])
        nj = [kq.find(x)[1] for x in w] if o.name == 'cap' else None; J_ = joints[nj] if nj else np.tile(np.array([[head_j, 0, 0, 0]], joints.dtype), (len(w), 1)); W_ = weights[nj] if nj else np.tile(np.array([[1, 0, 0, 0]], np.float32), (len(w), 1))
        for k in list(at2): del at2[k]
        at2.update({'POSITION': G.put(yup(w).astype(np.float32)), 'NORMAL': G.put(yup(nn[ll[a_]]).astype(np.float32)), 'TEXCOORD_0': G.put(np.stack([uu[a_, 0], 1 - uu[a_, 1]], 1).astype(np.float32)), 'COLOR_0': G.put(np.tile(np.array([[.5, .5, .5, 1]], np.float32), (len(w), 1))), 'JOINTS_0': G.put(J_), 'WEIGHTS_0': G.put(W_.astype(np.float32))}); q['indices'] = G.put(inv.ravel().astype(np.uint16)); say(o.name, len(w), 'points'); assert len(w) < 65536
    both = [fill(both[0], [.707, 1, 0]), fill(both[1], [.5, .5, 1])]; picture('scalp', both[0], 84); picture('scalp_nor', both[1], 88)
    # The ponytail and the braid grow from where the bun was.
    move = np.array([0, -.0018, 1.4026]) - np.array([0, .0549, 1.3598]); g = yup(move[None])[0]
    for n in ('pony', 'braid', 'band', 'tie2'): a = G.prim(n)['attributes']; a['POSITION'] = G.put((G.get(a['POSITION']) + g).astype(np.float32))
    a = G.prim('tie')['attributes']; t_ = up(G.get(a['POSITION'])).astype(np.float64); old = np.array([0, .0549, 1.3598]) + np.array([0, .86, .51]) * .010; turn = np.array(Vector((0, .86, .51)).rotation_difference(Vector((0, .525, .851))).to_matrix()); q = (t_ - old) @ turn.T; ax = np.array([0, .525, .851]); hi_ = q @ ax; out = q - hi_[:, None] * ax; r = np.linalg.norm(out, axis=1); q = out / r[:, None] * (.0342 + (r - .0245) * .74)[:, None] + (hi_ * .85)[:, None] * ax; a['POSITION'] = G.put(yup(q + (0, .0005, 1.4066)).astype(np.float32)); a['NORMAL'] = G.put(yup(up(G.get(a['NORMAL'])).astype(np.float64) @ turn.T).astype(np.float32))
    sk = G.j['skins'][0]; ibm = G.get(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(np.float64); nm = [G.j['nodes'][i].get('name') for i in sk['joints']]
    for i, n in enumerate(nm):
        if n.startswith('tail'): ibm[i, :3, 3] -= ibm[i, :3, :3] @ g
    nd = G.j['nodes'][sk['joints'][nm.index('tail0')]]; nd['translation'] = [float(x) for x in np.array(nd['translation']) + ibm[head_j][:3, :3] @ g]; sk['inverseBindMatrices'] = G.put(ibm.transpose(0, 2, 1).reshape(-1, 16).astype(np.float32)); G.j['accessors'][sk['inverseBindMatrices']]['type'] = 'MAT4'
    gone = {n['mesh'] for n in G.j['nodes'] if n.get('name') in ('wind', 'brows')}; left = [i for i in range(len(G.j['meshes'])) if i not in gone]
    for n in G.j['nodes']:
        if 'mesh' in n:
            if n['mesh'] in gone: del n['mesh'], n['skin']
            else: n['mesh'] = left.index(n['mesh'])
    G.j['meshes'] = [G.j['meshes'][i] for i in left]; G.save(OUT); say('saved', os.path.getsize(OUT) // 1024, 'KB'); say('done')
try: main()
except Exception: say(traceback.format_exc()); say('FAILED')
