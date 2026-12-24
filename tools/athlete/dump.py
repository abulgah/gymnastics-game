import sys
G_=''; src=open(G_+'tools/gymnast.py').read(); src=src[:src.index('import bmesh\n')]
import os; os.chdir(G_); exec(compile(src,'g','exec'))
jt={}
def b(n,a,e,p=None): jt[n]=(conv(a),conv(e),p)
hipc=(H('upperleg01.L')+H('upperleg01.R'))/2
b('hips',hipc,H('spine04'));b('spine',H('spine04'),H('spine02'),'hips');b('chest',H('spine02'),H('neck01'),'spine');b('neck',H('neck01'),H('head'),'chest');b('head',H('head'),E('head'),'neck')
for s in 'LR':
    k='.'+s;b('shoulder'+s,H('clavicle'+k),H('upperarm01'+k),'chest');b('arm'+s,H('upperarm01'+k),H('lowerarm01'+k),'shoulder'+s);b('fore'+s,H('lowerarm01'+k),H('wrist'+k),'arm'+s);b('hand'+s,H('wrist'+k),H('finger3-1'+k),'fore'+s);b('twist'+s,H('lowerarm02'+k),H('wrist'+k),'fore'+s);b('thumb'+s,H('finger1-1'+k),H('finger1-2'+k),'hand'+s);b('tip1'+s,H('finger1-2'+k),E('finger1-3'+k),'thumb'+s)
    for q in '2345': b('base'+q+s,H(f'finger{q}-1'+k),H(f'finger{q}-2'+k),'hand'+s);b('tip'+q+s,H(f'finger{q}-2'+k),E(f'finger{q}-3'+k),'base'+q+s)
    b('leg'+s,H('upperleg01'+k),H('lowerleg01'+k),'hips');b('shin'+s,H('lowerleg01'+k),H('foot'+k),'leg'+s);b('foot'+s,H('foot'+k),H('toe2-1'+k),'shin'+s);b('toes'+s,H('toe2-1'+k),E('toe2-3'+k),'foot'+s)
fb=np.array([f for f,k in zip(F,G) if k=='body']); nm=list(jt)
np.savez('work/athlete/mh.npz',P=P,M=M,names=names,fb=fb,bn=nm,head=np.array([jt[n][0] for n in nm]),tail=np.array([jt[n][1] for n in nm]),par=[jt[n][2] or '' for n in nm],eyeL=eye['L'],eyeR=eye['R'],**{'d_'+k:v for k,v in DF.items()})
# plain face for landmarking
print('DUMP',len(P),fb.shape)
import mathutils
me=bpy.data.meshes.new('mh'); me.from_pydata([tuple(p) for p in P],[],[tuple(f) for f in fb]); o=bpy.data.objects.new('mh',me); bpy.context.collection.objects.link(o)
for g in ('l','r'):
    ff=[f for f,k in zip(F,G) if k=='helper-'+g+'-eye']; m2=bpy.data.meshes.new('e'); m2.from_pydata([tuple(p) for p in P],[],ff); bpy.context.collection.objects.link(bpy.data.objects.new('eye',m2))
bpy.ops.export_scene.gltf(filepath='work/athlete/mh.glb',export_format='GLB')
