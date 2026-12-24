"""blender -b -t 6 --python-exit-code 1 -P tools/studio.py"""
import bpy as b
from pathlib import Path
from math import pi
from mathutils import Vector

root = Path(__file__).resolve().parents[1]
models = root/'client/models'
b.ops.wm.read_factory_settings(use_empty=True)
scene = b.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 32
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .045
scene.cycles.use_denoising = True
scene.cycles.denoiser = 'OPENIMAGEDENOISE'
scene.view_settings.view_transform = 'AgX'
scene.world = b.data.worlds.new('Studio')
scene.world.color = (.25,.28,.34)

def material(name, rgb, rough, metal=0):
    m = b.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF').inputs
    p['Base Color'].default_value = (*rgb,1)
    p['Roughness'].default_value = rough
    p['Metallic'].default_value = metal
    return m

frame = material('Powder coat',(.027,.043,.08),.39,.42)
rubber = material('Vulcanised rubber',(.018,.022,.031),.72)
chrome = material('Brushed steel',(.54,.59,.65),.26,.94)
colors = [material('Weight band',c,.4) for c in [(.015,.34,.42),(.9,.42,.055),(.65,.05,.055)]]
parts = []

def finish(m, pos, size, bevel, angle=0):
    o = b.context.object
    o.location = pos
    o.dimensions = size
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler.y = angle
    o.data.materials.append(m)
    if bevel:
        mod = o.modifiers.new('Edge','BEVEL')
        mod.width, mod.segments = bevel, 2
        mod.harden_normals = True
        b.ops.object.modifier_apply(modifier=mod.name)
    parts.append(o)

def box(m,pos,size,r=.004):
    b.ops.mesh.primitive_cube_add()
    finish(m,pos,size,r)

def axle(m,x,z,length,r):
    b.ops.mesh.primitive_cylinder_add(vertices=12)
    finish(m,(x,0,z),(2*r,2*r,length),.002,pi/2)

for s in [-1,1]:
    x = s*.86
    box(frame,(x,0,.447),(.056,.064,.84))
    box(frame,(x,0,.042),(.07,.435,.054))
    for y in [-.18,.18]:
        box(rubber,(x,y,.015),(.092,.08,.03))
    for z in [.19,.48,.77]:
        axle(chrome,x,z,.069,.014)
for i,z in enumerate([.19,.48,.77]):
    r = .089-i*.012
    for s in [-1,1]:
        box(frame,(0,s*.065,z-.024),(1.68,.06,.046))
        box(rubber,(0,s*.065,z+.001),(1.66,.056,.006),.001)
    for k in range(4):
        x = (k-1.5)*.403
        h = z+r+.003
        axle(chrome,x,h,.225,.016)
        for s in [-1,1]:
            axle(rubber,x+s*.118,h,.098,r)
            axle(colors[2-i],x+s*.141,h,.012,r+.001)
            axle(chrome,x+s*.168,h,.006,.026)
b.ops.object.select_all(action='SELECT')
b.context.view_layer.objects.active = parts[0]
b.ops.object.join()
rack = b.context.object
rack.name = 'Aiken • 3 tier dumbbell rack'
b.ops.object.transform_apply(location=True,rotation=True,scale=True)
b.ops.export_scene.gltf(filepath=str(models/'rack.glb'),use_selection=True,export_tangents=False,export_animations=False)
# Separate ground receiver. Its UV square maps directly to a 2.4 m x 1 m decal.
b.ops.mesh.primitive_plane_add(size=1,location=(0,0,.001))
plane = b.context.object
plane.scale = (2.4,1,1)
mat = material('Receiver',(.34,.35,.37),.66)
plane.data.materials.append(mat)
img = b.data.images.new('Contact',width=384,height=160)
img.colorspace_settings.name='Non-Color'
node = mat.node_tree.nodes.new('ShaderNodeTexImage')
node.image = img
mat.node_tree.nodes.active = node
b.ops.object.bake(type='AO',margin=2)
img.filepath_raw=str(models/'rack-ao.png')
img.file_format='PNG'
img.save()
plane.scale = (200,200,1)
for pos,power in [((-2,-2,3),240),((1,1,2),130)]:
    b.ops.object.light_add(type='AREA',location=pos)
    light = b.context.object
    light.data.energy,light.data.size=power,1.5
    light.rotation_euler=(Vector((0,0,.4))-light.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(1.65,-2.9,1.6))
scene.camera=b.context.object
scene.camera.rotation_euler=(Vector((0,0,.45))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.resolution_x,scene.render.resolution_y=960,540
scene.render.image_settings.file_format='JPEG'
scene.render.filepath=str(root/'docs/studio/rack.jpg')
b.ops.render.render(write_still=True)
