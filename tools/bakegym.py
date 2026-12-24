# Path-traces the gym's light in Cycles. Run it after moving walls, lamps or anything fixed.
#   1. Open the game with ?test&unbaked and send tools/bakegym.mjs the gym's shapes (it says how); it saves them as gym.pack
#   2. blender -b --factory-startup -P tools/bakegym.py -- gym.pack client/assets [size] [samples]
# On an 8-core processor 4096 at 128 samples takes about a quarter of an hour; a graphics card is far quicker.
# Writes gym.baked (the shapes, with their place in the light picture), gym-light.webp (how bright) and gym-tint.webp (what colour).
# Small, busy shapes keep their light at each of their points, in gym.baked. gym.light is the light in the air, for people and anything that moves.
import bpy, json, math, os, struct, sys, time, traceback
import numpy as np
A = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT = A[0], A[1]; SIZE = int(A[2]) if len(A) > 2 else 4096; SPP = int(A[3]) if len(A) > 3 else 256
LOG = os.path.join(os.path.dirname(SRC), 'bake.log'); T0 = time.time()
def say(*a):
    with open(LOG, 'a') as f: f.write('%5ds ' % (time.time() - T0) + ' '.join(map(str, a)) + '\n')

def mesh(name, pos, nor, uv, mat_of, mats, wear=None):
    n = len(pos); me = bpy.data.meshes.new(name); co, inv = np.unique(np.round(pos, 5), axis=0, return_inverse=True); inv = inv.reshape(-1)
    me.vertices.add(len(co)); me.vertices.foreach_set('co', co.astype(np.float32).ravel()); me.loops.add(n); me.loops.foreach_set('vertex_index', inv.astype(np.int32)); me.polygons.add(n // 3)
    me.polygons.foreach_set('loop_start', np.arange(0, n, 3, dtype=np.int32)); me.polygons.foreach_set('material_index', mat_of.astype(np.int32)); me.update(calc_edges=True)
    a = me.attributes.new('n0', 'FLOAT_VECTOR', 'CORNER'); a.data.foreach_set('vector', nor.astype(np.float32).ravel()); u = me.uv_layers.new(name='uv0'); u.data.foreach_set('uv', uv.astype(np.float32).ravel())
    if wear is not None: w = me.attributes.new('wear', 'FLOAT_COLOR', 'CORNER'); w.data.foreach_set('color', wear.astype(np.float32).ravel())
    for m in mats: me.materials.append(m)
    me.normals_split_custom_set(nor.astype(np.float64).tolist())  # the game's own: without them Blender rounds every corner, and flat walls are lit as if they curved
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

# Shapes whose light is wanted at their own points, in the order they came.
def points(name, v, ix, mat_of, mats):
    P = v[ix, :3]; ok = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) > 1e-10; ix, mat_of = ix[ok], mat_of[ok]; me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', v[:, :3].astype(np.float32).ravel())
    me.loops.add(ix.size); me.loops.foreach_set('vertex_index', ix.astype(np.int32).ravel()); me.polygons.add(len(ix)); me.polygons.foreach_set('loop_start', np.arange(0, ix.size, 3, dtype=np.int32)); me.polygons.foreach_set('material_index', mat_of.astype(np.int32)); me.update(calc_edges=True)
    for m in mats: me.materials.append(m)
    me.normals_split_custom_set_from_vertices(v[:, 3:6].astype(np.float64).tolist()); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def bake_points(o, spp):
    me = o.data; a = me.color_attributes.new('light', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = a; bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.context.scene.cycles.samples = spp
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS', use_clear=True); q = np.empty(len(me.vertices) * 4, np.float32); me.color_attributes['light'].data.foreach_get('color', q); return np.maximum(q.reshape(-1, 4)[:, :3], 0)

# The light in the air: at each spot, what a small white card would catch facing each of six ways, boiled down to a level and a lean.
N, LOW, SPAN = (60, 10, 40), (-30.95, .12, -18.4), (49.9, 7.9, 31.8)
def air(spp, white):
    g = np.stack(np.meshgrid(*[LOW[a] + (np.arange(N[a]) + .5) / N[a] * SPAN[a] for a in range(3)], indexing='ij'), -1).transpose(2, 1, 0, 3).reshape(-1, 3); vs, face = [], []
    for a in range(3):
        for s in (1, -1):
            n = np.zeros(3); n[a] = s; b, c = np.roll(n, 1) * s, np.roll(n, 2) * s; r = .002; tri = np.stack([b * r, (-b * .5 + c * .87) * r, (-b * .5 - c * .87) * r]) + n * .004
            vs.append(np.concatenate([(g[:, None] + tri[None]).reshape(-1, 3), np.tile(n, (len(g) * 3, 1))], 1))
    v = np.concatenate(vs); ix = np.arange(len(v)).reshape(-1, 3); flip = np.einsum('ij,ij->i', np.cross(v[ix[:, 1], :3] - v[ix[:, 0], :3], v[ix[:, 2], :3] - v[ix[:, 0], :3]), v[ix[:, 0], 3:]) < 0; ix[flip] = ix[flip][:, ::-1]
    o = points('air', v, ix, np.zeros(len(ix), int), [white]); o.visible_diffuse = o.visible_glossy = o.visible_shadow = False
    e = bake_points(o, spp).reshape(6, len(g), 3, 3).mean(axis=2) * math.pi; bpy.data.objects.remove(o); level = e.mean(axis=0); lean = np.stack([(e[0] - e[1]) / 2, (e[2] - e[3]) / 2, (e[4] - e[5]) / 2], -1)
    # Spots inside a wall or a mat see nothing. They take after their neighbours, or their dark would leak out.
    q = np.concatenate([level[..., None], lean], -1).reshape(N[2], N[1], N[0], 3, 4); lum = level.mean(axis=1).reshape(N[2], N[1], N[0]); live = lum > .06 * np.median(lum); say('air:', len(g), 'spots,', int((~live).sum()), 'of them inside something; mean', level[live.ravel()].mean(axis=0))
    while not live.all():
        s, w = np.zeros_like(q), np.zeros(live.shape)
        for a in range(3):
            for d in (1, -1):
                k = np.roll(live, d, a).copy(); edge = [slice(None)] * 3; edge[a] = 0 if d == 1 else -1; k[tuple(edge)] = False; s += np.roll(q, d, a) * k[..., None, None]; w += k
        new = ~live & (w > 0); q[new] = s[new] / w[new][:, None, None]; live |= new
    with open(os.path.join(OUT, 'gym.light'), 'wb') as f: f.write(np.array([*N, *LOW, *SPAN], np.float32).tobytes()); [f.write(q[..., c, :].astype(np.float16).tobytes()) for c in range(3)]

def nodes(m): m.use_nodes = True; t = m.node_tree; t.nodes.clear(); return t, t.nodes.new('ShaderNodeOutputMaterial')
def paint(i, c):
    m = bpy.data.materials.new('m%d' % i); t, o = nodes(m); d = t.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (*[min(.85, max(0, x)) for x in c], 1); t.links.new(d.outputs[0], o.inputs[0]); return m
def shine(i, c, power):
    m = bpy.data.materials.new('e%d' % i); t, o = nodes(m); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*c, 1); e.inputs[1].default_value = power; t.links.new(e.outputs[0], o.inputs[0]); return m

def main():
    raw = open(SRC, 'rb').read(); hl = struct.unpack_from('<I', raw)[0]; head = json.loads(raw[4:4 + hl]); n = head['verts']
    v = np.frombuffer(raw, np.float32, n * 12, 4 + hl).reshape(n, 12); at = 4 + hl + n * 48; tri = np.frombuffer(raw, np.uint16, n // 3, at).astype(np.int32); at += (n // 3 * 2 + 3) // 4 * 4; loose = []
    for a, b in (head['fine'], head['blocks']): loose.append((np.frombuffer(raw, np.float32, a * 6, at).reshape(a, 6), np.frombuffer(raw, np.uint32, b * 3, at + a * 24).reshape(b, 3), np.frombuffer(raw, np.uint32, b, at + a * 24 + b * 12))); at += a * 24 + b * 16
    say(n // 3, 'triangles', len(head['mats']), 'materials')
    # Drop slivers with no area: they have no place in a light picture.
    P = v[:, :3].reshape(-1, 3, 3); area = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) / 2; ok = area > 1e-9
    lamps = np.array([m['lamp'] for m in head['mats']]); L = lamps[tri]; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    def part(sel): k = np.repeat(sel, 3); q = v[k]; return q[:, :3], q[:, 3:6], q[:, 6:8], tri[sel], q[:, 8:12]
    # The gym stands Y up, as in the game. Nothing here cares which way is up.
    mats = [paint(i, m['color']) for i, m in enumerate(head['mats'])]; sel = ok & ~L; pos, nor, uv, mt, wear = part(sel); gym = mesh('gym', pos, nor, uv, mt, mats, wear); small = points('small', *loose[0], mats); kits = points('kits', *loose[1], mats)
    # Ceiling lamps are small and bright; window panes are big and cool; cove strips are faint.
    def power(m): g = m['glow']; return 52. if m['glow'][0] > 2.6 and m['glow'][2] > 2.0 else 10. if g[2] > g[0] else 7.
    glow = [shine(i, [x / max(max(m['glow']), 1e-3) for x in m['glow']], power(m) if m['lamp'] else 0) for i, m in enumerate(head['mats'])]; pos2, nor2, uv2, mt2, _ = part(ok & L); mesh('lamps', pos2, nor2, uv2, mt2, glow)
    # Evening sun through each high pane: a nearly parallel beam, the way the drawn shafts slant.
    d = np.array([.35, -5.6, 6.6]); d /= np.linalg.norm(d)
    import mathutils
    for k in range(8):
        for i in (-1.08, 0, 1.08):
            a = bpy.data.lights.new('sun', 'AREA'); a.shape = 'RECTANGLE'; a.size = .98; a.size_y = 1.1 * d[2]; a.spread = math.radians(2.2); a.energy = 42; a.color = (1, .84, .62); o = bpy.data.objects.new('sun', a); sc.collection.objects.link(o)
            z = -mathutils.Vector(d); x = mathutils.Vector((1, 0, 0)); y = z.cross(x).normalized(); x = y.cross(z).normalized(); m = mathutils.Matrix((x, y, z)).transposed().to_4x4(); o0 = m.copy(); m.translation = mathutils.Vector((-27 + k * 6 + i, 6, -18.2)); o.matrix_world = m
    # The same sun, higher and whiter, through the skylights. Each beam starts just under its pane.
    for z in (-6.4, -1.6):
        for k in range(8):
            a = bpy.data.lights.new('sky', 'AREA'); a.shape = 'RECTANGLE'; a.size = 3.2; a.size_y = 1.5 * -d[1]; a.spread = math.radians(2.2); a.energy = 140; a.color = (1, .9, .74); o = bpy.data.objects.new('sky', a); sc.collection.objects.link(o); m = o0.copy(); m.translation = mathutils.Vector((-25.25 + 5.5 * k, 7.6, z)); o.matrix_world = m
    # A second set of uvs with no overlaps: one island per flat piece.
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = gym; gym.select_set(True); lm = gym.data.uv_layers.new(name='lm'); gym.data.uv_layers.active = lm; lm.active_render = True
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, area_weight=0, correct_aspect=False, scale_to_bounds=False); say('unwrapped')
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=3 / SIZE, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); say('packed')
    img = bpy.data.images.new('light', SIZE, SIZE, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'
    for m in mats: t = m.node_tree; x = t.nodes.new('ShaderNodeTexImage'); x.image = img; t.nodes.active = x
    sc.render.engine = 'CYCLES'; cy = sc.cycles; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.refresh_devices()
    for q in pr.devices: q.use = q.type == 'OPTIX'
    cy.device = 'GPU'; cy.samples = SPP; cy.use_adaptive_sampling = False; cy.max_bounces = 8; cy.diffuse_bounces = 8; cy.sample_clamp_indirect = 6; cy.use_denoising = False; sc.world = bpy.data.worlds.new('w')
    gpu = pr.has_active_device(); cy.device = 'GPU' if gpu else 'CPU'; say('baking', SIZE, SPP, 'on the', 'graphics card' if gpu else 'processor (Blender 5.3 needs NVIDIA driver 580 or newer)'); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, use_clear=True); say('baked'); dots = bake_points(small, SPP * 4); say('small things:', len(dots), 'points, mean', dots.mean(axis=0)); kits.hide_render = True; air(SPP * 2, mats[0])
    px = np.empty(SIZE * SIZE * 4, np.float32); img.pixels.foreach_get(px); px = clean(img, os.path.dirname(SRC))[..., :3]; np.save(os.path.join(os.path.dirname(SRC), 'light.npy'), px.astype(np.float16))
    save(gym, px, head, dots); say('done')

# Cycles leaves grain in a bake, so the finished picture goes through Open Image Denoise in a scene of its own.
def clean(img, tmp):
    src = os.path.join(tmp, 'raw.exr'); dst = os.path.join(tmp, 'clean.exr'); img.file_format = 'OPEN_EXR'; img.filepath_raw = src; img.save(); s = bpy.data.scenes.new('clean'); s.render.engine = 'BLENDER_WORKBENCH'; s.render.resolution_x = s.render.resolution_y = SIZE; s.render.resolution_percentage = 100
    s.camera = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(s.camera); t = bpy.data.node_groups.new('clean', 'CompositorNodeTree'); t.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); s.compositing_node_group = t
    a = t.nodes.new('CompositorNodeImage'); a.image = bpy.data.images.load(src); a.image.colorspace_settings.name = 'Non-Color'; d = t.nodes.new('CompositorNodeDenoise'); o = t.nodes.new('NodeGroupOutput'); t.links.new(a.outputs['Image'], d.inputs['Image']); t.links.new(d.outputs[0], o.inputs[0])
    s.render.use_compositing = True; s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; s.render.filepath = dst; bpy.ops.render.render(write_still=True, scene=s.name)
    r = bpy.data.images.load(dst); r.colorspace_settings.name = 'Non-Color'; q = np.empty(SIZE * SIZE * 4, np.float32); r.pixels.foreach_get(q); say('denoised', list(r.size)); return np.maximum(q.reshape(SIZE, SIZE, 4), 0)

def save(gym, px, head, dots):
    me = gym.data; n = len(me.loops); get = lambda d, k, w: (lambda a: (d.foreach_get(k, a), a)[1])(np.empty(n * w, np.float32)).reshape(n, w)
    vi = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); pos = co.reshape(-1, 3)[vi]
    nor = get(me.attributes['n0'].data, 'vector', 3); uv = get(me.uv_layers['uv0'].data, 'uv', 2); lm = get(me.uv_layers['lm'].data, 'uv', 2); wear = np.round(np.clip(get(me.attributes['wear'].data, 'color', 4), 0, 1) * 255); mt = np.empty(n // 3, np.int32); me.polygons.foreach_get('material_index', mt)
    # How bright the picture's white is. A few hot spots by the lamps may clip.
    lit = px[px.max(axis=2) > 0]; top = float(np.percentile(lit.max(axis=1), 99.7)); say('light: mean', lit.mean(axis=0), 'top', top)
    # Brightness in one picture, as a cube root, and colour in another half the size: squeezed together, dim pale walls came out blotchy.
    m = px.max(axis=2); e = np.clip(m / top, 0, 1) ** (1 / 3); e = np.clip(e + (np.random.default_rng(1).random(e.shape, np.float32) - .5) / 255, 0, 1); half = px.reshape(SIZE // 2, 2, SIZE // 2, 2, 3).sum(axis=(1, 3)); h = half.max(axis=2, keepdims=True); tint = np.where(h > 1e-6, half / np.maximum(h, 1e-6), 1)
    def keep(name, a, q): n = len(a); out = bpy.data.images.new(name, n, n, alpha=False); out.colorspace_settings.name = 'Non-Color'; full = np.ones((n, n, 4), np.float32); full[..., :3] = a; out.pixels.foreach_set(full[::-1].ravel()); out.file_format = 'WEBP'; out.filepath_raw = os.path.join(OUT, name + '.webp'); out.save(quality=q)
    keep('gym-light', e[..., None], 95); keep('gym-tint', tint, 92)
    mid = pos.reshape(-1, 3, 3).mean(axis=1); cell = np.floor(mid[:, 0] / 14).astype(int) * 1000 + np.floor(mid[:, 2] / 12).astype(int); groups, body = [], []
    for m in np.unique(mt):
        for c in np.unique(cell[mt == m]):
            k = np.repeat((mt == m) & (cell == c), 3); rec = np.hstack([pos[k], uv[k], lm[k], np.round(nor[k] * 127), wear[k]]).astype(np.float32); u, inv = np.unique(rec, axis=0, return_inverse=True); nn = np.zeros((len(u), 4), np.int8); nn[:, :3] = u[:, 7:10]
            groups.append({'mat': int(m), 'verts': len(u), 'index': int(k.sum())}); body += [u[:, :3].tobytes(), u[:, 3:5].tobytes(), u[:, 5:7].tobytes(), nn.tobytes(), u[:, 10:14].astype(np.uint8).tobytes(), inv.reshape(-1).astype(np.uint32).tobytes()]
    hot = float(np.percentile(dots.max(axis=1), 99.7)); d4 = np.full((len(dots), 4), 255, np.uint8); d4[:, :3] = np.round(np.clip(dots / hot, 0, 1) ** (1 / 3) * 255); body.append(d4.tobytes())
    h = json.dumps({'stamp': head['stamp'], 'range': top, 'fine': hot, 'dots': len(dots), 'groups': groups}).encode(); h += b' ' * (-len(h) % 4)
    with open(os.path.join(OUT, 'gym.baked'), 'wb') as f: f.write(struct.pack('<I', len(h)) + h + b''.join(body))
    say(len(groups), 'groups')

try: main()
except Exception: say('FAILED', traceback.format_exc())
