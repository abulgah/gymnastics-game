"""Bakes client/assets/gym-lightmap.* from what tools/lightmap.mjs exported.
1. python3 tools/lightmap.py unwrap <dir> [size]     2. blender -b --factory-startup --python-exit-code 1 -P tools/lightmap.py -- <dir> [size] [samples]
3. python3 tools/lightmap.py pack <dir>"""
import json, sys
from pathlib import Path
import numpy as np

out = Path(__file__).resolve().parents[1] / 'client/assets'

def load(d):
    info = json.loads((d / 'scene.json').read_text())
    return info, np.fromfile(d / 'pos.f32', np.float32).reshape(-1, 3)

def unwrap(d, size):
    import xatlas
    info, pos = load(d)
    atlas, at = xatlas.Atlas(), 0
    for n in info['sizes']:
        p = pos[at:at + n]; at += n
        # The roof is far from every camera: half the detail. Weld corners so charts can run across triangles.
        k = .45 if p[:, 1].min() > 7 else 1.
        # Folded roof sheet: one flat sheet as far as light is concerned, or every rib would be thinner than a pixel.
        if p[:, 1].min() > 7 and np.ptp(p[:, 1]) < .09: p = p * (1, 0, 1)
        q, back = np.unique(np.round(p * k, 5), axis=0, return_inverse=True)
        atlas.add_mesh(q, back.reshape(-1, 3).astype(np.uint32))
    chart = xatlas.ChartOptions(); chart.max_iterations = 1
    pack = xatlas.PackOptions(); pack.resolution = size; pack.padding = 3; pack.bilinear = True
    lo, hi = 4., 120.
    # Find the finest scale that still fits on one page.
    for _ in range(9):
        pack.texels_per_unit = (lo + hi) / 2
        atlas.generate(chart, pack)
        if atlas.atlas_count == 1 and max(atlas.width, atlas.height) <= size: lo = pack.texels_per_unit
        else: hi = pack.texels_per_unit
    while True:
        pack.texels_per_unit = lo; atlas.generate(chart, pack)
        if atlas.atlas_count == 1 and max(atlas.width, atlas.height) <= size: break
        lo *= .98
    print('atlas', atlas.width, atlas.height, atlas.atlas_count, 'texels per metre', round(lo, 1))
    scale = np.array([atlas.width, atlas.height]) / size
    uv = np.concatenate([atlas[i][2][atlas[i][1].reshape(-1)] * scale for i in range(len(info['sizes']))])
    assert len(uv) == sum(info['sizes']) and uv.max() <= 1
    np.save(d / 'uv.npy', uv.astype(np.float32))

def bake(d, size, samples):
    import bpy
    info, pos = load(d)
    uv, tri, own = np.load(d / 'uv.npy'), np.array(info['tri']), info['own']
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; c = s.cycles
    c.samples, c.max_bounces, c.diffuse_bounces = samples, 8, 8
    c.sample_clamp_indirect = 12; c.caustics_reflective = c.caustics_refractive = False
    s.world = bpy.data.worlds.new('w'); s.world.color = (0, 0, 0)
    materials = []
    for i, m in enumerate(info['mats']):
        x = bpy.data.materials.new(str(i)); x.use_nodes = True; t = x.node_tree; t.nodes.clear()
        o = t.nodes.new('ShaderNodeOutputMaterial')
        if max(m['e']) > .3:
            n = t.nodes.new('ShaderNodeEmission'); k = max(m['e']); n.inputs[0].default_value = (*[v / k for v in m['e']], 1); n.inputs[1].default_value = k
        else:
            n = t.nodes.new('ShaderNodeBsdfDiffuse'); n.inputs[0].default_value = (*[min(.86, v) for v in m['c']], 1)
        t.links.new(n.outputs[0], o.inputs[0]); materials.append(x)
    def mesh(name, faces, coords=None):
        p = pos.reshape(-1, 3, 3)[faces].reshape(-1, 3)
        p = np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
        me = bpy.data.meshes.new(name); n = len(p)
        me.vertices.add(n); me.vertices.foreach_set('co', p.ravel())
        me.loops.add(n); me.loops.foreach_set('vertex_index', np.arange(n, dtype=np.int32))
        me.polygons.add(n // 3); me.polygons.foreach_set('loop_start', np.arange(0, n, 3, dtype=np.int32))
        used, idx = np.unique(tri[faces], return_inverse=True)
        for u in used: me.materials.append(materials[u])
        me.polygons.foreach_set('material_index', idx.astype(np.int32))
        if coords is not None: me.uv_layers.new(name='l').data.foreach_set('uv', coords.ravel())
        me.update(); ob = bpy.data.objects.new(name, me); s.collection.objects.link(ob); return ob
    flip = uv.copy(); flip[:, 1] = 1 - flip[:, 1]
    own_ob = mesh('own', np.arange(own), flip)
    is_sky = np.zeros(len(tri), bool)
    for a, b in info['sky']: is_sky[a:b] = True
    rest = np.arange(own, len(tri))
    mesh('rest', rest[~is_sky[rest]])
    sky = mesh('sky', rest[is_sky[rest]]); sky.visible_shadow = False     # the sun shines through the glass
    x, y, z = info['sun']
    from mathutils import Vector
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy, sun.angle, sun.color = 9, .02, (1, .93, .82)
    so = bpy.data.objects.new('sun', sun); so.rotation_euler = Vector((x, -z, y)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(so)
    img = bpy.data.images.new('light', size, size, float_buffer=True, alpha=True)
    for x in own_ob.data.materials:
        n = x.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; x.node_tree.nodes.active = n
    bpy.context.view_layer.objects.active = own_ob; own_ob.select_set(True)
    b = s.render.bake; b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = False; b.margin = 4
    c.use_denoising = False
    bpy.ops.object.bake(type='DIFFUSE')
    # Clean the grain with the denoiser Blender ships, through the compositor.
    s.use_nodes = True; t = s.node_tree; t.nodes.clear()
    i, dn, co = t.nodes.new('CompositorNodeImage'), t.nodes.new('CompositorNodeDenoise'), t.nodes.new('CompositorNodeOutputFile')
    i.image = img; dn.use_hdr = True; t.links.new(i.outputs[0], dn.inputs[0]); t.links.new(dn.outputs[0], co.inputs[0])
    co.base_path = str(d); co.file_slots[0].path = 'light_'; co.format.file_format = 'OPEN_EXR'; co.format.color_depth = '32'
    raw = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(raw); np.save(d / 'raw.npy', raw.reshape(size, size, 4).astype(np.float16))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam
    for o in (own_ob, sky, bpy.data.objects['rest'], so): o.hide_render = True
    c.samples = 1; s.render.resolution_x = s.render.resolution_y = size; s.render.resolution_percentage = 100
    bpy.ops.render.render()
    f = sorted(d.glob('light_*.exr'))[-1]
    e = bpy.data.images.load(str(f)); e.colorspace_settings.name = 'Non-Color'
    px = np.empty(size * size * 4, np.float32); e.pixels.foreach_get(px); np.save(d / 'clean.npy', px.reshape(size, size, 4)[..., :3].astype(np.float16))

def pack(d):
    from PIL import Image
    info, _ = load(d)
    light = np.load(d / 'clean.npy').astype(np.float32)[::-1]
    cover = np.load(d / 'raw.npy')[::-1, :, 3] > 0
    top = float(np.percentile(light[cover].max(1), 99.7))
    print('light: median', np.median(light[cover], 0).round(3), 'top', round(top, 2), 'covered', round(cover.mean(), 3))
    v = np.sqrt(np.clip(light / top, 0, 1)); v += (np.random.default_rng(1).random(v.shape) - .5) / 255
    Image.fromarray((np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)).save(out / 'gym-lightmap.webp', quality=90, method=5)
    uv = np.load(d / 'uv.npy')
    with open(out / 'gym-lightmap.bin', 'wb') as f:
        # Kept as irradiance: Cycles gives light over pi.
        f.write(np.array([len(info['sizes']), round(top * np.pi * 1000), *info['sizes']], np.uint32).tobytes())
        f.write((uv * 65535 + .5).astype(np.uint16).tobytes())
    print([(p.name, p.stat().st_size) for p in out.glob('gym-lightmap.*')])

if __name__ == '__main__':
    if '--' in sys.argv:
        a = sys.argv[sys.argv.index('--') + 1:]; bake(Path(a[0]), int(a[1]), int(a[2]))
    elif sys.argv[1] == 'unwrap': unwrap(Path(sys.argv[2]), int(sys.argv[3]))
    else: pack(Path(sys.argv[2]))
