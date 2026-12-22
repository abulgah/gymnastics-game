# Builds the gymnast from MakeHuman's CC0 body: blender -b -P tools/gymnast.py -- <makehuman checkout> <out.glb>
# She is always built dressed: the skin that the leotard and leggings cover is never made.
import bpy, json, sys, numpy as np
from mathutils import Vector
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
def target(name, w):
    for l in open(D + 'targets/macrodetails/' + name + '.target'):
        if l[0] == '#' or not l.strip(): continue
        i, x, y, z = l.split(); V[int(i)] += w * np.array([float(x), float(y), float(z)])
AGE = {'child': .52, 'young': .48}   # a teenager
for a, wa in AGE.items():
    for r, wr in (('caucasian', .55), ('african', .2), ('asian', .25)): target(f'{r}-female-{a}', wa * wr)
    for m, wm in (('average', .45), ('max', .55)):
        for k, wk in (('average', .6), ('min', .4)): target(f'universal-female-{a}-{m}muscle-{k}weight', wa * wm * wk)
W = json.load(open(D + 'rigs/default_weights.mhw'))['weights']; SK = json.load(open(D + 'rigs/default.mhskel'))
def part(b):
    s = b[-1] if b[-2:] in ('.L', '.R') else ''; n = b[:-2] if s else b
    for k, v in (('clavicle', 'shoulder'), ('shoulder01', 'shoulder'), ('upperarm', 'arm'), ('lowerarm', 'fore'), ('wrist', 'hand'), ('metacarpal', 'hand'), ('finger1', 'thumb'), ('finger', 'fingers'), ('upperleg', 'leg'), ('lowerleg', 'shin'), ('foot', 'foot'), ('toe', 'toes')):
        if n.startswith(k): return v + s
    if n.startswith(('root', 'pelvis', 'spine05')): return 'hips'
    if n in ('spine04', 'spine03'): return 'spine'
    if n in ('spine02', 'spine01', 'breast'): return 'chest'
    return 'neck' if n.startswith('neck') else 'head'
N = len(V); names = ['hips', 'spine', 'chest', 'neck', 'head'] + [p + s for s in 'LR' for p in ('shoulder', 'arm', 'fore', 'hand', 'fingers', 'thumb', 'leg', 'shin', 'foot', 'toes')]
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
W_ = lambda i, *n: sum(M[i, B[k]] for k in n)
bare = lambda i: W_(i, 'handL', 'fingersL', 'thumbL', 'handR', 'fingersR', 'thumbR') > .35 or W_(i, 'footL', 'toesL', 'footR', 'toesR') > .3 or W_(i, 'head') > .02 or P[i, 2] > neck[2] - .06 and W_(i, 'neck', 'head') > .1
import bmesh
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
    for p in me.polygons: p.use_smooth = True
    return o, ids
pick = lambda grp, ok: ([f for f, k in zip(F, G) if k == grp and ok(f)], [t for f, t, k in zip(F, FT, G) if k == grp and ok(f)])
f, t = pick('body', lambda f: all(bare(i) for i in f)); skin, _ = mesh('skin', f, t)
# The suit: MakeHuman's smooth tights layer, eased out a little and relaxed so it reads as cloth.
f, t = pick('helper-tights', lambda f: all(P[i, 2] > ankle['L'][2] * .9 for i in f) and not any(W_(i, 'fingersL', 'fingersR', 'thumbL', 'thumbR') > .3 or W_(i, 'handL', 'handR') > .75 for i in f)); suit, sids = mesh('suit', f, t)
bm = bmesh.new(); bm.from_mesh(suit.data)
for _ in range(9): bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if not v.is_boundary], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bm.normal_update()
for v in bm.verts: v.co += v.normal * (.0045 if not v.is_boundary else .0015)
bm.to_mesh(suit.data); bm.free()
for s in 'LR': f, t = pick('helper-' + s.lower() + '-eye', lambda f: True); o, ids = mesh('eye' + s, f); c = P[ids].mean(0); r = np.linalg.norm(P[ids] - c, axis=1).max(); uv = o.data.uv_layers.new(name='UVMap'); k = 0; [setattr(uv.data[l.index], 'uv', (.5 + (o.data.vertices[l.vertex_index].co.x - c[0]) / r / 2, .5 + (o.data.vertices[l.vertex_index].co.z - c[2]) / r / 2) if o.data.vertices[l.vertex_index].co.y < c[1] else (0, 0)) for l in o.data.loops]
# Hair scraped back into a bun, the way it is at every meet.
crown = np.array([0, head[1] + .075, top - .035])
def line(p):   # above 0: hair. The hairline runs over the forehead, round the ears and down to the nape.
    back = (p[1] - face[1]) / .2; return (p[2] - face[2]) - (.049 - .158 * np.clip(back * 1.15 - .12, 0, 1)) + .010 * abs(p[0]) / .07
f, t = pick('body', lambda f: all(W_(i, 'head') > .5 and line(P[i]) > -.03 for i in f)); Q = P.copy(); cen = np.array([0, head[1] + .01, face[2] + .02])
for i in {i for x in f for i in x}: d = P[i] - cen; Q[i] = P[i] + d / np.linalg.norm(d) * (.0008 + .0085 * np.clip((line(P[i]) + .006) / .04, 0, 1))
hair, _ = mesh('hair', f, None, Q)
def lump(name, make, bone='head'):
    make(); o = bpy.context.object; o.name = name; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); vg = o.vertex_groups.new(name=bone); vg.add(range(len(o.data.vertices)), 1, 'REPLACE')
    for p in o.data.polygons: p.use_smooth = True
    return o
d = Vector((0, .62, .78)); rot = d.to_track_quat('Z', 'Y').to_euler(); at = Vector(crown)
bun = lump('bun', lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=18, radius=.034, location=at + d * .026, rotation=rot, scale=(1, 1, .74)))
tie = lump('tie', lambda: bpy.ops.mesh.primitive_torus_add(major_segments=40, minor_segments=10, major_radius=.028, minor_radius=.0075, location=at + d * .006, rotation=rot))
for k, v in enumerate(tie.data.vertices): v.co += (v.co - at).normalized() * .003 * np.sin((k // 10) * 1.9)
# Bones.
bpy.ops.object.armature_add(); arm = bpy.context.object; arm.name = 'rig'; bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones; eb.remove(eb[0])
def bone(n, a, b, parent=None): x = eb.new(n); x.head = Vector(conv(a)); x.tail = Vector(conv(b)); x.roll = 0; x.parent = eb[parent] if parent else None
hipc = (H('upperleg01.L') + H('upperleg01.R')) / 2
bone('hips', hipc, H('spine04')); bone('spine', H('spine04'), H('spine02'), 'hips'); bone('chest', H('spine02'), H('neck01'), 'spine'); bone('neck', H('neck01'), H('head'), 'chest'); bone('head', H('head'), E('head'), 'neck')
for s in 'LR':
    k = '.' + s; bone('shoulder' + s, H('clavicle' + k), H('upperarm01' + k), 'chest'); bone('arm' + s, H('upperarm01' + k), H('lowerarm01' + k), 'shoulder' + s); bone('fore' + s, H('lowerarm01' + k), H('wrist' + k), 'arm' + s); bone('hand' + s, H('wrist' + k), H('finger3-1' + k), 'fore' + s); bone('fingers' + s, H('finger3-1' + k), E('finger3-3' + k), 'hand' + s); bone('thumb' + s, H('finger1-1' + k), E('finger1-3' + k), 'hand' + s)
    bone('leg' + s, H('upperleg01' + k), H('lowerleg01' + k), 'hips'); bone('shin' + s, H('lowerleg01' + k), H('foot' + k), 'leg' + s); bone('foot' + s, H('foot' + k), H('toe2-1' + k), 'shin' + s); bone('toes' + s, H('toe2-1' + k), E('toe2-3' + k), 'foot' + s)
bpy.ops.object.mode_set(mode='OBJECT')
COL = {'skin': (.72, .49, .38), 'suit': (.10, .16, .42), 'eyeL': (.9, .9, .9), 'eyeR': (.9, .9, .9), 'hair': (.10, .055, .03), 'bun': (.10, .055, .03), 'tie': (.75, .1, .3)}
for o in [x for x in bpy.data.objects if x.type == 'MESH' and x.name in COL]:
    m = bpy.data.materials.new(o.name); m.use_nodes = True; bs = m.node_tree.nodes['Principled BSDF']; bs.inputs['Base Color'].default_value = (*COL[o.name], 1); bs.inputs['Roughness'].default_value = .5; o.data.materials.clear(); o.data.materials.append(m)
    o.parent = arm; md = o.modifiers.new('rig', 'ARMATURE'); md.object = arm
    if o.name in ('skin', 'suit', 'hair'): sub = o.modifiers.new('sub', 'SUBSURF'); sub.levels = sub.render_levels = 1; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_move_to_index(modifier='sub', index=0); bpy.ops.object.modifier_apply(modifier='sub')
for o in list(bpy.data.objects):
    if o is not arm and o.parent is not arm: bpy.data.objects.remove(o)
json.dump({'eyeL': list(eye['L']), 'eyeR': list(eye['R']), 'top': float(top), 'crown': list(map(float, crown)), 'head': list(map(float, head)), 'neck': list(map(float, neck)), 'mouth': list(map(float, np.mean([conv(H(b)) for b in ('oris01', 'oris05')], 0))), 'wrist': list(wrist['L']), 'ankle': list(ankle['L'])}, open(OUT.replace('.glb', '.json'), 'w'), indent=1)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_skins=True, export_materials='EXPORT'); print('TRIS', sum(len(o.data.polygons) * 2 for o in bpy.data.objects if o.type == 'MESH'))
