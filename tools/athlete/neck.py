# One clean neck: a smooth sleeve of skin fitted to the scanned head above and the body below, tucked into the collar.
import numpy as np
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
P=dict(np.load('parts.npz')); bn=[str(x) for x in P['bn']]; tn=P['t'][bn.index('neck')]; V=P['Vh']; T=P['Th'][P['face']]; X=P['X']; Tb=P['Tb']
ax=lambda z:np.c_[0*z,-.023+0*z]
ids=np.unique(T); h=V[ids]; zz=h[:,2]-tn[2]; ok=(zz>-.016)&(zz<.055)&(h[:,1]>-.066)&~((zz>.018)&(h[:,1]<-.050)); h=h[ok]; d=h[:,:2]-ax(h[:,2]); a=np.arctan2(d[:,0],-d[:,1]); z=h[:,2]-tn[2]; r=np.linalg.norm(d,axis=1); u=r>.026; a,z,r=a[u],z[u],r[u]
def basis(a,z): z=np.clip(z,-.006,.05)/.03; f=[np.ones_like(a)]+[g(k*a) for k in(1,2,3) for g in(np.cos,np.sin)]; return np.stack(f+[q*z for q in f[:5]],1)
w=1/np.maximum(np.histogram2d(a,z,[24,10],[[-np.pi,np.pi],[-.016,.055]])[0],1)[np.clip(((a+np.pi)/(2*np.pi)*24).astype(int),0,23),np.clip(((z+.016)/.071*10).astype(int),0,9)]
for it in range(4):   # least squares, trusting outliers less each time
    B=basis(a,z); lam=np.diag([0]+[.02]*6+[.05]*5); co=np.linalg.solve(B.T@(B*w[:,None])+lam,B.T@(w*r)); e=r-B@co; w=w/(1+(e/.002)**2)
print('fit error mm median',1000*np.median(abs(e)),'p90',1000*np.percentile(abs(e),90))
R=lambda q:basis(np.arctan2(q[:,0],q[:,1]),q[:,2]*.035-tn[2])@co
f=lambda a,z:np.c_[np.sin(a),np.cos(a),z/.035]
N,M=96,28; A,Z=np.meshgrid(np.linspace(-np.pi,np.pi,N,endpoint=False),np.linspace(tn[2]-.05,tn[2]+.05,M)); A,Z=A.ravel(),Z.ravel(); q=R(f(A,Z)); k=np.clip((Z-tn[2]-.022)/.02,0,1); q-=.0003+(.006+.012*np.clip(np.cos(A),0,1))*k*k; q+=np.maximum(0,tn[2]+.014-Z)*.95*abs(np.sin(A))**3+np.maximum(0,tn[2]-.004-Z)*.4*np.clip(-np.cos(A),0,1)
C=ax(Z); G=np.c_[C[:,0]+np.sin(A)*q,C[:,1]-np.cos(A)*q,Z]
Ts=P['Tm'][P['suitm']]; Su=P['Su']; fn=np.cross(Su[Ts[:,1]]-Su[Ts[:,0]],Su[Ts[:,2]]-Su[Ts[:,0]]); Ns=np.zeros_like(Su)
for q_ in range(3): np.add.at(Ns,Ts[:,q_],fn)
Ns/=np.maximum(np.linalg.norm(Ns,axis=1,keepdims=True),1e-12); us=np.unique(Ts); sk_=cKDTree(Su[us])
for _ in range(3):   # never through the leotard
    _,j_=sk_.query(G,k=4); gap=np.max(np.einsum('ijk,ijk->ij',G[:,None]-Su[us][j_],Ns[us][j_]),1); G-=Ns[us][j_[:,0]]*(np.maximum(0,gap+.0035)*(Z<tn[2]+.02))[:,None]
F=[]
for i in range(M-1):
    for j in range(N):
        p=i*N+j; o=i*N+(j+1)%N; F+=[(p,o,o+N),(p,o+N,p+N)]
F=np.array(F); n=np.cross(G[F[:,1]]-G[F[:,0]],G[F[:,2]]-G[F[:,0]]); out=G[F].mean(1)-np.c_[ax(G[F].mean(1)[:,2]),G[F].mean(1)[:,2]]
if (n*out).sum()<0: F=F[:,::-1]
bi=np.unique(Tb[P['neckf']]); w=P['Wh'][ids][cKDTree(V[ids]).query(G)[1]]; wb=P['Wb'][bi][cKDTree(X[bi]).query(G)[1]]; m=np.clip((Z-tn[2]+.03)/.04,0,1)[:,None]; W=w*m+wb*(1-m)
from scipy.sparse import coo_matrix
fa=P['UVb'][P['neckf']]; d1,d2=fa[:,1]-fa[:,0],fa[:,2]-fa[:,0]; ar=abs(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]); uv=fa[ar.argmax()].mean(0); print('radius',q.min(),q.max(),'uv',uv)
np.savez('neck.npz',V=G,T=F,W=W,UV=np.tile(uv,(len(F),3,1)))
