import bpy,sys,math
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; src,out,ang,cx,cy,cz,size,flat=a[0],a[1],float(a[2]),*map(float,a[3:7]),a[7]=='1'
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); s=bpy.context.scene
s.render.engine='CYCLES'; s.cycles.samples=24; s.cycles.use_denoising=True; s.view_settings.view_transform='Standard'; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.55,.55,1)
if flat:
    for o in bpy.data.objects:
        if o.type=='MESH':
            m=bpy.data.materials.new('m'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.75,.5,.4,1) if not o.name.startswith('eye') else (.9,.9,.9,1); o.data.materials.clear(); o.data.materials.append(m)
            for p in o.data.polygons: p.use_smooth=True
an=math.radians(ang); c=Vector((cx,cy,cz)); d=Vector((math.sin(an),-math.cos(an),0))
l=bpy.data.lights.new('k','AREA'); l.energy=60*size*size; l.size=size*2; o=bpy.data.objects.new('k',l); o.location=c+d*size*2+Vector((0,0,size)); o.rotation_euler=(c-o.location).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(o)
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=size; co=bpy.data.objects.new('c',cam); co.location=c+d*3; co.rotation_euler=(c-co.location).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(co); s.camera=co; s.render.resolution_x=s.render.resolution_y=900; s.render.filepath=out; bpy.ops.render.render(write_still=True)
