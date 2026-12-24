import bpy,sys,numpy as np
S='work/athlete/'; N=int(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=S+'../tripo/head.glb'); o=[x for x in bpy.data.objects if x.type=='MESH'][0]; bpy.context.view_layer.objects.active=o; o.select_set(True)
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-6); bpy.ops.object.mode_set(mode='OBJECT')
D=np.load(S+'headsm.npz'); V=D['V']; assert len(V)==len(o.data.vertices)
if o.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
o.data.vertices.foreach_set('co',V.ravel()); o.data.update()
for p in o.data.polygons: p.use_smooth=True
c=o.data.color_attributes.new(name='k',type='FLOAT_COLOR',domain='POINT'); k=D['k']; c.data.foreach_set('color',np.stack([k,k,k,np.ones_like(k)],1).ravel())
o.name='hi'; low=o.copy(); low.data=o.data.copy(); low.name='low'; bpy.context.collection.objects.link(low)
L=np.load(S+'fh_lm3.npy'); from scipy_free import near
imp=near(V,L)   # 1 on the face, 0 on the back of the head
g=low.vertex_groups.new(name='w')
q=np.round((1-.10*imp)*20)/20
for v in np.unique(q): g.add(np.nonzero(q==v)[0].tolist(),float(v),'REPLACE')
for x in bpy.data.objects: x.select_set(False)
low.select_set(True); bpy.context.view_layer.objects.active=low; m=low.modifiers.new('d','DECIMATE'); m.ratio=N/len(low.data.polygons); m.vertex_group='w'; m.vertex_group_factor=1.0; bpy.ops.object.modifier_apply(modifier='d')
W=np.array([v.co for v in low.data.vertices]); low.data.calc_loop_triangles(); T=np.array([t.vertices for t in low.data.loop_triangles]); lo=np.array([t.loops for t in low.data.loop_triangles]); uv=np.array([d.uv for d in low.data.uv_layers[0].data])
ce=W[T].mean(1); print('LOW',len(T),'face tris',int((near(ce,L)>.6).sum()))
np.savez(S+'headlow.npz',V=W,T=T,UV=uv[lo])
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=2; s.render.bake.use_selected_to_active=True; s.render.bake.cage_extrusion=.006; s.render.bake.max_ray_distance=.02; s.render.bake.margin=12
mt=o.data.materials[0]; nt=mt.node_tree; nm=[x for x in nt.nodes if x.type=='NORMAL_MAP'][0]; at=nt.nodes.new('ShaderNodeVertexColor'); at.layer_name='k'; ma=nt.nodes.new('ShaderNodeMath'); ma.operation='MULTIPLY_ADD'; ma.inputs[1].default_value=-.8; ma.inputs[2].default_value=1; nt.links.new(at.outputs[0],ma.inputs[0]); nt.links.new(ma.outputs[0],nm.inputs['Strength'])
im=bpy.data.images.new('n',2048,2048,float_buffer=False); im.colorspace_settings.name='Non-Color'; m2=bpy.data.materials.new('b'); m2.use_nodes=True; t=m2.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; m2.node_tree.nodes.active=t; low.data.materials.clear(); low.data.materials.append(m2)
o.select_set(True); bpy.context.view_layer.objects.active=low; bpy.ops.object.bake(type='NORMAL'); im.filepath_raw=S+'head_N.png'; im.file_format='PNG'; im.save(); print('BAKED')
# a look at it
bs=m2.node_tree.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value=.5; ci=bpy.data.images.load(S+'headhi_Color.png'); tc=m2.node_tree.nodes.new('ShaderNodeTexImage'); tc.image=ci; m2.node_tree.links.new(tc.outputs[0],bs.inputs['Base Color']); nn=m2.node_tree.nodes.new('ShaderNodeNormalMap'); m2.node_tree.links.new(t.outputs[0],nn.inputs['Color']); m2.node_tree.links.new(nn.outputs[0],bs.inputs['Normal'])
bpy.data.objects.remove(o); low.rotation_euler=(0,0,1.5708*0); bpy.ops.export_scene.gltf(filepath=S+'headlow.glb',export_format='GLB')
