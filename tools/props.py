# Sets the photographed props (Poly Haven, CC0) out around the gym and saves them as one file, client/models/props.glb.
#   blender -b --factory-startup -P tools/props.py -- assets-src/props client/models/props.glb [report.txt]
# Places are in the game's metres: x, height, z, then a turn in degrees. What's solid is in shared/hub.js.
import bpy, math, os, sys, traceback, mathutils
A = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT = A[0], A[1]; SAY = []
WALL = 8.37  # the inside of the front wall
PLACES = {
    'SchoolChair_01': (3000, [(14.4, 0, 7.75, 2), (15.05, 0, 7.8, -3), (15.7, 0, 7.76, 1), (16.35, 0, 7.72, 5), (17.2, 0, 7.6, -16)]),
    'boombox': (6500, [(18.3, .46, -3.2, -82)]), 'metal_stool_02': (3500, [(18.3, 0, -3.2, 20)]),
    'korean_fire_extinguisher_01': (7000, [(-11.6, 0, 8.18, 176)]),
    'cardboard_box_01': (2600, [(12.45, .01, 10.7, 8), (12.5, .01, 11.2, -4), (12.46, .35, 10.92, 31)]),
    'Megaphone_01': (5000, [(12.9, 1.23, -1.75, 35)]),
    'metal_trash_can': (0, [(4.25, 0, 8.02, 0)]),
    'medical_box': (0, [(-15.1, 1.45, WALL, 'wall')]),
    'painted_wooden_bench': (0, [(18.45, 0, -6.3, 90)]),
    'industrial_storage_cart': (7000, [(18.2, 0, -14.6, 90)]),
    'plastic_crate_01': (4000, [(18.45, 0, -12.95, 4), (18.44, .3, -12.93, -7)]), 'plastic_crate_02': (4000, [(18.45, 0, -1.9, 92)]),
    'metal_toolbox': (4500, [(18.4, 0, -4.35, 78)]), 'clipboard': (2200, [(13.75, 1.004, -1.95, 24)]),
    'medical_tape': (0, [(1.25, 1.311, 8.2, 10), (1.36, 1.311, 8.14, 60), (13.0, 1.004, -2.2, 0)]), 'measuring_tape_01': (0, [(1.95, 1.311, 8.12, 30)]),
    'plastic_bottle_gallon': (3500, [(13.75, 0, 7.95, 15)]), 'worn_metal_rack': (0, [(-16.42, 0, 11.4, 90)]),
    'WetFloorSign_01': (0, [(-24.0, 0, 9.5, 35)]),
}
def bring(name):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, name, name + '.gltf')); bpy.context.view_layer.update(); L = []
    for o in [o for o in bpy.data.objects if o not in old]:
        if o.type == 'MESH': o.data = o.data.copy(); o.data.transform(o.matrix_world); L.append(o)
        else: bpy.data.objects.remove(o)
    for o in L: o.parent = None; o.matrix_world = mathutils.Matrix()
    return L
def join(L, name):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active = L[0]
    if len(L) > 1: bpy.ops.object.join()
    L[0].name = name; return L[0]
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
def at(x, y, z): return mathutils.Matrix.Translation((x, -z, y))
turn = lambda d, a='Z': mathutils.Matrix.Rotation(math.radians(d), 4, a)

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True); done = []
    for name, (most, spots) in PLACES.items():
        L = bring(name)
        if name == 'metal_trash_can':  # the clean one, without the lid leaning on it
            for o in [o for o in L if 'rust' in o.name or 'lid' in o.name]: L.remove(o); bpy.data.objects.remove(o)
            for o in L: o.data.transform(mathutils.Matrix.Translation((-.5, 0, 0)))
        o = join(L, name); SAY.append(name + ' ' + ' '.join('%.2f..%.2f' % (min(v.co[i] for v in o.data.vertices), max(v.co[i] for v in o.data.vertices)) for i in (0, 2, 1)))  # wide, high, deep
        if most and tris(o) > most: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = most / tris(o); bpy.ops.object.modifier_apply(modifier='d')
        put = []
        for x, y, z, r in spots:
            c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c); c.data.transform(at(x, y, z) @ (turn(-90, 'X') @ turn(180) if r == 'wall' else turn(r))); put.append(c)
        bpy.data.objects.remove(o); done.append(join(put, name)); SAY.append('%s %d' % (name, tris(done[-1])))
    # The air duct: straight lengths end to end below the trusses, half as big again as the model, on straps.
    L = bring('modular_airduct_circular_01'); one = next(o for o in L if o.name.startswith('modular_airduct_circular_triple'))
    for o in L:
        if o is not one: bpy.data.objects.remove(o)
    lo = [min(v.co[i] for v in one.data.vertices) for i in range(3)]; hi = [max(v.co[i] for v in one.data.vertices) for i in range(3)]; S = 1.5; long = (hi[1] - lo[1]) * S
    one.data.transform(turn(90) @ mathutils.Matrix.Scale(S, 4) @ mathutils.Matrix.Translation([-(a + b) / 2 for a, b in zip(lo, hi)])); put = []; n = int(46 / long)
    for i in range(n): c = one.copy(); c.data = one.data.copy(); bpy.context.scene.collection.objects.link(c); c.data.transform(at(-6 + (i - (n - 1) / 2) * long, 6.45, 4.7) @ turn(i * 45, 'X')); put.append(c)
    for i in range(8):
        for s in (-1, 1): bpy.ops.mesh.primitive_cube_add(size=1); c = bpy.context.object; c.data.materials.append(one.data.materials[0]); c.data.uv_layers[0].name = one.data.uv_layers[0].name; c.data.transform(at(-25.25 + i * 5.5, 7.15, 4.7 + s * .29) @ mathutils.Matrix.Diagonal((.035, .006, 1.5, 1))); put.append(c)
    bpy.data.objects.remove(one); done.append(join(put, 'duct')); SAY.append('duct %d, %d lengths' % (tris(done[-1]), n))
    for i in bpy.data.images:
        most = 1024 if any(k in i.name for k in ('boombox_diff', 'cardboard_box_01_diff')) else 512  # the rest are small on screen
        if i.size[0] > most: i.scale(most, most)
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=82, export_yup=True, export_animations=False); SAY.append('saved %d KB' % (os.path.getsize(OUT) // 1024))

try: main()
except Exception: SAY.append(traceback.format_exc())
if len(A) > 2: open(A[2], 'w').write('\n'.join(SAY) + '\nend')
