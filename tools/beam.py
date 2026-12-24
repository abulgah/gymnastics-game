"""Build the fixed support assembly in an empty Blender scene.
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/beam.py
"""
import bpy
from mathutils import Vector
from pathlib import Path

# Metres, Z up. Origin at the top of the landing mat.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
parts = {}

def finish(name, color, metal, rough):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    p = mat.node_tree.nodes['Principled BSDF'].inputs
    p['Base Color'].default_value = (*color, 1)
    p['Metallic'].default_value = metal
    p['Roughness'].default_value = rough
    parts[mat] = []
    return mat

blue = finish('Aiken enamel', (.021,.085,.30), .32,.31)
nickel = finish('Satin nickel', (.53,.59,.66), .83,.28)
rubber = finish('Non-slip boots', (.013,.019,.036), 0,.79)
red = finish('Lock lever', (.78,.052,.022), .13,.34)

def member(mat, a, b, section, bevel=.003, sides=16):
    d = Vector(b)-Vector(a)
    center = Vector(a)+d/2
    if isinstance(section,tuple):
        bpy.ops.mesh.primitive_cube_add(size=1,location=center)
        obj = bpy.context.object
        obj.dimensions = (*section,d.length)
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    else:
        bpy.ops.mesh.primitive_cylinder_add(vertices=sides,radius=section,depth=d.length,location=center)
        obj = bpy.context.object
        for face in obj.data.polygons:
            face.use_smooth = abs(face.normal.z)<.1 and sides>6
    obj.rotation_euler = d.to_track_quat('Z','Y').to_euler()
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new('Edge highlights','BEVEL')
        mod.width,mod.segments,mod.harden_normals = bevel,2,True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    parts[mat].append(obj)

for sign in (-1,1):
    x = sign*1.75
    def post(mat, lo, hi, size):
        member(mat,(x,0,lo),(x,0,hi),size)
    member(blue,(x,-.62,.052),(x,.62,.052),(.115,.066),.008)
    post(blue,.075,.62,.057)
    post(nickel,.60,1.055,.038)
    post(rubber,.58,.631,.065)
    post(nickel,.63,.649,.061)
    post(blue,1.01,1.061,(.19,.148))
    post(rubber,1.061,1.086,(.17,.127))
    for i in range(6):
        h=.686+.05*i
        member(rubber,(x+sign*.036,0,h),(x+sign*.039,0,h),.007,0,12)
    for side in (-1,1):
        y = side*.55
        member(rubber,(x,y,0),(x,y,.033),(.148,.178),.008)
        member(rubber,(x,side*.61,.052),(x,side*.638,.052),(.126,.082),.005)
        member(blue,(x,side*.031,.492),(x,side*.478,.079),(.052,.04),.005)
        member(nickel,(x,y,.085),(x,y,.095),.017,.001,6)
        member(nickel,(x,side*.055,.537),(x,side*.085,.537),.026)
        member(red,(x,side*.083,.537),(x,side*.103,.537),.031)
        member(red,(x,side*.093,.537),(x+.082*sign,side*.093,.491),.012)
        for j in (-1,1):
            u=x+j*.06
            member(nickel,(u,side*.073,1.035),(u,side*.081,1.035),.011,.001,6)

# One primitive per finish, irrespective of the number of bolts.
for mat, objects in parts.items():
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.object.join()
    objects[0].name=mat.name
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'client/models/beam.glb'),
                          export_animations=False,export_texcoords=False)
