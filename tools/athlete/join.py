# Put body and head into the game's own standing pose, weigh them, and carry the face shapes over.
import numpy as np
from scipy.spatial import cKDTree
from scipy.interpolate import RBFInterpolator
D=np.load('mh.npz'); R=np.load('reg.npz'); bn=[str(x) for x in D['bn']]; ix={n:i for i,n in enumerate(bn)}; par=[ix[str(p)] if str(p) else -1 for p in D['par']]
h=D['head']; d=D['tail']-h; d/=np.linalg.norm(d,axis=1,keepdims=True); ll,th,gs=R['ll'].copy(),R['th'].copy(),np.exp(R['gs'][0])
L_=[i for i,n in enumerate(bn) if n[-1]=='L']; R_=[ix[bn[i][:-1]+'R'] for i in L_]
for a in (ll,th): m=(a[L_]+a[R_])/2; a[L_]=m; a[R_]=m
t=np.zeros_like(h)   # joints in the game's rest pose, at her own proportions
for i in range(len(bn)):
    q=par[i]
    if q<0: t[i]=h[i]; continue
    o=h[i]-h[q]; al=(o@d[q])*d[q]; t[i]=t[q]+(al*np.exp(ll[q])+(o-al)*np.exp(th[q]*.7))*gs
def scaled(X,W):
    x=X[:,None]-h[None]; al=(x*d[None]).sum(-1,keepdims=True)*d[None]; y=(al*np.exp(ll)[None,:,None]+(x-al)*np.exp(th)[None,:,None])*gs+t[None]; return (y*W[...,None]).sum(1)
W=R['W']; T=R['T']; P=D['P'][R['used']]; rest=scaled(P,W)          # MakeHuman's body at her proportions, at rest
def normals(V,T):
    n=np.zeros_like(V); c=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
    for k in range(3): np.add.at(n,T[:,k],c)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def near(src,sn,V,N,k=12,keep=4):
    dd,ii=cKDTree(src).query(V,k=k); bad=(sn[ii]*N[:,None]).sum(-1)<.2; c=dd+bad*.05; o=np.argsort(c,1)[:,:keep]; r=np.arange(len(V))[:,None]; w=1/(c[r,o]+.002)**2; return ii[r,o],w/w.sum(1,keepdims=True)
# body: undo her T-pose
Vb,Nb=R['Vt'],R['Nt']; B=np.load('body.npz'); y=R['y']; i,w=near(y,normals(y,T),Vb,Nb); Wb=(W[i]*w[...,None]).sum(1)
import scipy.sparse as sp
def smooth(A_,Wx,n):
    for _ in range(n): Wx=.5*Wx+.5*(A_@Wx)
    return Wx
def adj(T,n): E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); A=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); A.data[:]=1; return sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
Ab=adj(B['T'],len(Vb)); Wb=smooth(Ab,Wb,8); Wb/=Wb.sum(1,keepdims=True)
G,p=R['G'],R['p']; F=np.zeros((len(Vb),3,4))
for b in range(len(bn)): M_=np.c_[G[b],p[b]-G[b]@t[b]]; F+=Wb[:,b,None,None]*M_
X=np.linalg.solve(F[:,:,:3],(Vb-F[:,:,3])[...,None])[...,0]
print('body rest',X.min(0).round(3),X.max(0).round(3))
# head: landmarks to landmarks
lm=np.load('fm_lm.npy'); mx=(lm[:,0]-450)/900*.32; mz=1.31-(lm[:,1]-450)/900*.32; fr=P[:,1]<-.02; kd=cKDTree(P[fr][:,[0,2]])
dn=D['P'][D['fb']]; tri=np.concatenate([D['fb'][:,[0,1,2]],D['fb'][:,[0,2,3]]]); PT=D['P'][tri]
def ray(x,z):   # first hit going +y
    a,b,c=PT[:,0],PT[:,1],PT[:,2]; v0,v1=(b-a)[:,[0,2]],(c-a)[:,[0,2]]; q=np.array([x,z])-a[:,[0,2]]; den=v0[:,0]*v1[:,1]-v1[:,0]*v0[:,1]; den=np.where(abs(den)<1e-14,1e-14,den); u=(q[:,0]*v1[:,1]-v1[:,0]*q[:,1])/den; v=(v0[:,0]*q[:,1]-q[:,0]*v0[:,1])/den; ok=(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6); yy=a[:,1]+u*(b-a)[:,1]+v*(c-a)[:,1]; return yy[ok].min() if ok.any() else np.nan
LM=np.array([[x,ray(x,z),z] for x,z in zip(mx,mz)]); good=~np.isnan(LM[:,1]); LH=np.load('fh_lm3.npy')
eyes=[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246,362,382,381,380,374,373,390,249,263,466,388,387,386,385,384,398]
hi=ix['head']; HW=np.zeros((1,len(bn))); HW[0,hi]=1; LMs=scaled(LM[good],np.repeat(HW,good.sum(),0)); LHg=LH[good]
a,b=LHg-LHg.mean(0),LMs-LMs.mean(0); s=np.sqrt((b**2).sum()/(a**2).sum()); 
# keep her level and centred: scale, plus a tilt about x only
c1=(a[:,1:]*s); ang=np.arctan2((c1[:,0]*b[:,2]-c1[:,1]*b[:,1]).sum(),(c1*b[:,1:]).sum()); print('head scale',s,'tilt',np.degrees(ang)); ang=np.clip(ang,-.12,.12); Rx=np.array([[1,0,0],[0,np.cos(ang),-np.sin(ang)],[0,np.sin(ang),np.cos(ang)]])
s*=1.03; off=LMs.mean(0)-s*(Rx@LHg.mean(0)); put=lambda V: s*(V@Rx.T)+off
Hd=np.load('headlow.npz'); Vh=put(Hd['V']); Lh=put(LH); print('head rest',Vh.min(0).round(3),Vh.max(0).round(3),'joint',t[hi].round(3),'neck',t[ix['neck']].round(3))
Bh=X[(Wb[:,hi]>.6)]; print('body head',Bh.min(0).round(3),Bh.max(0).round(3))
np.savez('join0.npz',X=X,Wb=Wb,Tb=B['T'],UVb=B['UV'],Vh=Vh,Th=Hd['T'],UVh=Hd['UV'],Lh=Lh,LMs=LMs,good=good,rest=rest,t=t,s=s,Wm=W,Tm=T)
from PIL import Image,ImageDraw
im=Image.new('RGB',(1500,1000),'white'); dr=ImageDraw.Draw(im); rng=np.random.default_rng(0)
def pl(A,c,ax,ox,k,z0=0,r=.6):
    for q in A: x0=ox+q[ax[0]]*k; y0=960-(q[ax[1]]-z0)*k; dr.ellipse([x0-r,y0-r,x0+r,y0+r],fill=c)
pl(X[::4],(150,150,150),(0,2),330,600); pl(rest[::4],(230,120,60),(0,2),330,600); pl(t,(0,0,255),(0,2),330,600,0,3); pl(X[::4],(150,150,150),(1,2),700,600); pl(t,(0,0,255),(1,2),700,600,0,3)
Z=t[ix['neck']][2]-.12; pl(X[X[:,2]>Z],(150,150,150),(1,2),1150,2000,Z); pl(Vh[::3],(200,60,60),(1,2),1150,2000,Z); pl(t[t[:,2]>Z],(0,0,255),(1,2),1150,2000,Z,4); im.save('join.png')
