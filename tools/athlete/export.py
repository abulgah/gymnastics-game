import bpy,sys,json,re,numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
G_=''; F_='work/athlete/'; P=np.load(F_+'parts.npz'); X_=np.load(F_+'tex.npz')
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=G_+'client/models/gymnast.glb'); old=json.load(open(G_+'client/models/gymnast.json'))
arm0=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; keep={}
crown=P['bunb'].copy(); crown[0]=0; sh=crown+np.array([0,.0,-.004])-np.array(old['crown'])
def grab(o):
    me=o.data; V=np.array([o.matrix_world@v.co for v in me.vertices]); f=[tuple(p.vertices) for p in me.polygons]; uv=[tuple(d.uv) for d in me.uv_layers[0].data] if me.uv_layers else None; col=[tuple(c.color) for c in me.color_attributes[0].data]; dom=me.color_attributes[0].domain; gn=[g.name for g in o.vertex_groups]; w=[[(gn[g.group],g.weight) for g in v.groups] for v in me.vertices]; nr=[tuple(n.vector) for n in me.corner_normals]; return V,f,uv,col,dom,w,nr
for o in list(bpy.data.objects):
    if o.type=='MESH' and o.name in('pony','braid','band','tie2'): keep[o.name]=grab(o)
tails=[(np.array(arm0.matrix_world@arm0.data.bones[f'tail{k}'].head_local),np.array(arm0.matrix_world@arm0.data.bones[f'tail{k}'].tail_local)) for k in range(7)]
bpy.ops.wm.read_factory_settings(use_empty=True); col_=bpy.context.collection
bn=[str(x) for x in P['bn']]; ix={n:i for i,n in enumerate(bn)}; t,tl=P['t'],P['tail']; par=[str(x) for x in P['par']]
def grid(Wx):   # limb joints share the bend with a half-turning bone, as in tools/gymnast.py
    cols=list(bn); M=np.c_[Wx]; ex=[]
    for s in 'LR':
        for half,limb,trunk in(('cap','arm',['chest','shoulder'+s,'spine']),('seat','leg',['hips','spine'])):
            a=M[:,ix[limb+s]].copy(); q=sum(M[:,ix[n]] for n in trunk); k=np.minimum(a,q)*.8; ex.append((half+s,2*k)); M[:,ix[limb+s]]-=k
            for n in trunk: M[:,ix[n]]*=1-k/np.maximum(q,1e-9)
    return cols+[n for n,_ in ex],np.c_[M,np.stack([k for _,k in ex],1)]
def mesh(name,V,T,UV=None,W=None,mask=None,morph=None,nr=None):
    ids=np.unique(T); m=-np.ones(len(V),int); m[ids]=np.arange(len(ids)); me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V[ids]],[],[tuple(m[f]) for f in T]); o=bpy.data.objects.new(name,me); col_.objects.link(o)
    if UV is not None: u=me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',UV.reshape(-1,2).ravel())
    c=me.color_attributes.new(name='mask',type='FLOAT_COLOR',domain='POINT'); mk=np.zeros((len(ids),4)) if mask is None else mask[ids]; mk=mk.copy(); mk[:,3]=1; c.data.foreach_set('color',mk.ravel())
    for p in me.polygons: p.use_smooth=True
    if W is not None:
        cols,M=grid(W[ids]); 
        o4=np.argsort(M,1)[:,:-4]; np.put_along_axis(M,o4,0,1); M/=M.sum(1,keepdims=True)
        for j,n in enumerate(cols):
            nz=np.nonzero(M[:,j]>.004)[0]
            if len(nz):
                g=o.vertex_groups.new(name=n)
                for v in nz: g.add([int(v)],float(M[v,j]),'REPLACE')
    if morph:
        o.shape_key_add(name='Basis')
        for k,d in morph.items(): o.shape_key_add(name=k).data.foreach_set('co',(V[ids]+d[ids]).ravel())
    return o
hm=np.zeros((len(P['Vh']),4)); hm[:,1]=X_['hair']; MO={k[2:]:P[k] for k in P.files if k[:2]=='m_'}
mesh('face',P['Vh'],P['Th'][P['face']],P['UVh'][P['face']],P['Wh'],hm,MO); hb=hm.copy(); hb[:,1]=1; mesh('bun',P['Vh'],P['Th'][P['bun']],P['UVh'][P['bun']],P['Wh'],hb)
# with her hair down the bun is hidden: the same strands pressed flat close the crown
ax=np.array([0,.59,.81]); ax/=np.linalg.norm(ax); Vb=P['Vh'].copy(); bc=P['bunb']; ids=np.unique(P['Th'][P['bun']]); q=Vb[ids]-bc; hh=q@ax; la=q-hh[:,None]*ax; ln=np.linalg.norm(la,axis=1); ring=ln[abs(hh)<.004]; R=float(np.percentile(ring,85)); print('crown',R,hh.min(),hh.max()); la*=np.minimum(1,R/np.maximum(ln,1e-6))[:,None]; ln=np.minimum(ln,R); Vb[ids]=bc+la+ax*(-.002+.010*(1-(ln/R)**2)+hh*.02)[:,None]; mesh('scalp',Vb,P['Th'][P['bun']],P['UVh'][P['bun']],P['Wh'],hb)
nk=np.load(F_+'neck.npz'); sf=P['skinf']&~P['neckf']; mesh('skin',np.r_[P['X'],nk['V']],np.r_[P['Tb'][sf],nk['T']+len(P['X'])],np.r_[P['UVb'][sf],nk['UV']],np.r_[P['Wb'],nk['W']])
import bmesh
sk=bpy.data.objects['skin']; bm=bmesh.new(); bm.from_mesh(sk.data); uvl=bm.loops.layers.uv.active; eds=[e for e in bm.edges if e.is_boundary and max(v.co.z for v in e.verts)<.135]; seen=set(); nf=0
at_v={}
for e in eds:
    for v in e.verts: at_v.setdefault(v,[]).append(e)
for e in eds:
    if e in seen: continue
    grp=[e]; st=[e]; seen.add(e)
    while st:
        for v in st.pop().verts:
            for q in at_v[v]:
                if q not in seen: seen.add(q); st.append(q); grp.append(q)
    vs=list({v for q in grp for v in q.verts}); zs=[v.co.z for v in vs]; xs=[v.co.x for v in vs]
    print('HOLE',len(grp),round(min(zs),3),round(max(zs),3),round(min(xs),3),round(max(xs),3))
    if max(zs)>.118 and max(xs)-min(xs)>.03 and len(grp)>30 and min(zs)>.095: continue
    r_=bmesh.ops.triangle_fill(bm,use_beauty=True,use_dissolve=False,edges=grp); fs=[f for f in r_['geom'] if isinstance(f,bmesh.types.BMFace)]
    for f in fs:
        nf+=1; f.smooth=True
        ref=[l for v in f.verts for l in v.link_loops if l.face not in fs]
        for l in f.loops: c_=[q for q in l.vert.link_loops if q.face not in fs]; l[uvl].uv=(ref[0][uvl].uv if ref else (0,0))
bmesh.ops.recalc_face_normals(bm,faces=[f for f in bm.faces if max(v.co.z for v in f.verts)<.3 and abs(f.calc_center_median().x)<.2]); bm.normal_update()
for v in bm.verts:
    if .064<v.co.z<.3 and abs(v.co.x)<.3: v.co-=v.normal*.004*min(1,(v.co.z-.064)/.012)
bm.to_mesh(sk.data); bm.free(); print('skin filled',nf); suit=mesh('suit',P['Su'],P['Tm'][P['suitm']],None,P['Wm']); suit.data.uv_layers.new(name='UVMap')
bpy.context.view_layer.objects.active=suit; bpy.ops.object.select_all(action='DESELECT'); suit.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.tris_convert_to_quads(); bpy.ops.object.mode_set(mode='OBJECT'); mm=suit.modifiers.new('s','SUBSURF'); mm.levels=1; bpy.ops.object.modifier_apply(modifier='s')
for p_ in suit.data.polygons: p_.use_smooth=True

for s in 'LR':
    c=P['e'+s]; r=float(P['re']); bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,radius=r,location=tuple(c),rotation=(1.5708,0,0)); o=bpy.context.object; bpy.ops.object.transform_apply(location=True,rotation=True); o.name='eye'+s; me=o.data
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    u=me.uv_layers.new(name='UVMap'); q=np.array([me.vertices[l.vertex_index].co for l in me.loops]); uv=np.stack([.5+(q[:,0]-c[0])/r/2,.5+(q[:,2]-c[2])/r/2],1); uv[q[:,1]>=c[1]]=0; u.data.foreach_set('uv',uv.ravel()); me.color_attributes.new(name='mask',type='FLOAT_COLOR',domain='POINT')
    for p in me.polygons: p.use_smooth=True
    o.vertex_groups.new(name='look'+s).add(range(len(me.vertices)),1,'REPLACE')
for n,(V,f,uv,cl,dom,w,nr) in keep.items():
    me=bpy.data.meshes.new(n); me.from_pydata([tuple(v+sh) for v in V],[],f); o=bpy.data.objects.new(n,me); col_.objects.link(o)
    if uv: me.uv_layers.new(name='UVMap').data.foreach_set('uv',np.array(uv).ravel())
    c=me.color_attributes.new(name='mask',type='FLOAT_COLOR',domain=dom); c.data.foreach_set('color',np.array(cl).ravel())
    for p in me.polygons: p.use_smooth=True
    me.normals_split_custom_set(nr)
    for v,l in enumerate(w):
        for g,x in l: (o.vertex_groups.get(g) or o.vertex_groups.new(name=g)).add([v],x,'REPLACE')
# crystals, set by the same code as before
src=open(G_+'tools/gymnast.py').read(); a=src.index('def gems('); b=src.index('hipz = conv(',a); at_=lambda o:np.array([v.co for v in o.data.vertices]); unit=lambda v:v/np.linalg.norm(v); rng=np.random.default_rng(7); hipz=float(t[ix['legL']][2]); exec(src[a:b]); gems()
bpy.ops.object.armature_add(); arm=bpy.context.object; arm.name='rig'; bpy.ops.object.mode_set(mode='EDIT'); eb=arm.data.edit_bones; eb.remove(eb[0])
def bone(n,a,b,p=None): x=eb.new(n); x.head=Vector(a); x.tail=Vector(b); x.roll=0; x.parent=eb[p] if p else None
for i,n in enumerate(bn):
    bone(n,t[i],tl[i],par[i] or None)
for s in 'LR':
    bone('cap'+s,t[ix['arm'+s]],tl[ix['arm'+s]],'shoulder'+s); bone('seat'+s,t[ix['leg'+s]],tl[ix['leg'+s]],'hips'); e=P['e'+s]; bone('look'+s,e,e+np.array([0,-.02,0]),'head')
for k,(a,b) in enumerate(tails): bone(f'tail{k}',a+sh,b+sh,f'tail{k-1}' if k else 'head')
bpy.ops.object.mode_set(mode='OBJECT')
K={'face':'scan','bun':'scan','scalp':'scan','skin':'skin','suit':'suit','eyeL':'eye','eyeR':'eye','gems':'gems','pony':'hair','braid':'hair','band':'tie','tie2':'tie'}
for o in [o for o in bpy.data.objects if o.type=='MESH']:
    k=K[o.name]; m=bpy.data.materials.get(k) or bpy.data.materials.new(k); o.data.materials.clear(); o.data.materials.append(m); o.parent=arm; o.modifiers.new('rig','ARMATURE').object=arm; print(o.name,len(o.data.polygons))
eL=P['eL']; n=t[ix['neck']]; mid=[0,float(t[ix['head']][1]+.012),float(eL[2]+.02)]; f=lambda v:[float(x) for x in v]
json.dump({'scan':True,'eyeL':f(eL),'eyeR':f(P['eR']),'top':1.42,'crown':f(crown),'head':f(t[ix['head']]),'neck':f(n),'mouth':f(P['mouth']),'wrist':f(t[ix['handL']]),'elbow':f(t[ix['foreL']]),'mid':mid,'line':old['line'],'ankle':f(t[ix['footL']]),'skin':f(X_['skin']),'tone':f(X_['tone']),'hair':f(X_['hm'])},open(G_+'client/models/athlete.json','w'),indent=1)
bpy.ops.export_scene.gltf(filepath=G_+'client/models/athlete.glb',export_format='GLB',export_yup=True,export_skins=True,export_materials='EXPORT',export_try_sparse_sk=True,export_morph_normal=True,export_all_influences=False,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
