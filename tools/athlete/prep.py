import bpy,sys,numpy as np
a=sys.argv[sys.argv.index('--')+1:]; src,out,n=a[0],a[1],int(a[2])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); o=[x for x in bpy.data.objects if x.type=='MESH'][0]; bpy.context.view_layer.objects.active=o; o.select_set(True)
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-6); bpy.ops.object.mode_set(mode='OBJECT')
k=n/len(o.data.polygons); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,k); bpy.ops.object.modifier_apply(modifier='d')
V=np.array([v.co for v in o.data.vertices]); V=np.stack([V[:,1],-V[:,0],V[:,2]],1)   # facing -y
o.data.calc_loop_triangles(); T=np.array([t.vertices for t in o.data.loop_triangles]); L=np.array([t.loops for t in o.data.loop_triangles]); uv=np.array([d.uv for d in o.data.uv_layers[0].data])
np.savez(out,V=V,T=T,UV=uv[L]); print('PREP',V.shape,T.shape,V.min(0),V.max(0))
for im in bpy.data.images: print(im.name,im.size[:]); im.filepath_raw=out+'_'+im.name.split('_')[0]+'.png'; im.file_format='PNG'; im.save()
