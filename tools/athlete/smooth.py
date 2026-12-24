import numpy as np, scipy.sparse as sp
from PIL import Image
from scipy.spatial import cKDTree
H=np.load('headhi.npz'); V=H['V'].astype(float); T=H['T']; UV=H['UV']; n=len(V)
im=np.array(Image.open('headhi_Color.png').convert('RGB')).astype(float)/255; h,w,_=im.shape
C=np.zeros((n,3)); q=UV.reshape(-1,2); C[T.ravel()]=im[np.clip(((1-q[:,1])*h).astype(int),0,h-1),np.clip((q[:,0]*w).astype(int),0,w-1)]
lum=C@[.3,.6,.1]; E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); A=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); A.data[:]=1; deg=np.asarray(A.sum(1)).ravel(); A=sp.diags(1/np.maximum(deg,1))@A
lb=lum.copy()
for _ in range(6): lb=A@lb
print('lum pct',np.percentile(lum,[5,25,50,75,95]).round(2))
lm=np.load('fh_lm.npy'); X=(lm[:,0]-450)/900*.95; Z=.02-(lm[:,1]-450)/900*.95
front=np.where(V[:,1]<np.percentile(V[:,1],60))[0]; kd=cKDTree(V[front][:,[0,2]])
def lift(x,z):
    i=front[kd.query([x,z],k=40)[1]]; return np.array([x,V[i,1].min(),z])
L3=np.array([lift(x,z) for x,z in zip(X,Z)]); np.save('fh_lm3.npy',L3)
eyes=[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246,362,382,381,380,374,373,390,249,263,466,388,387,386,385,384,398]
lips=[61,146,91,181,84,17,314,405,321,375,291,185,40,39,37,0,267,269,270,409,78,95,88,178,87,14,317,402,318,324,308,191,80,81,82,13,312,311,310,415]
nose=[1,2,98,327,97,326,94,19,20,238,458,48,278,64,294,115,344,60,290,45,275,4,5]
def far(ids,r0,r1): d=cKDTree(L3[ids]).query(V)[0]; return np.clip((d-r0)/(r1-r0),0,1)
face=cKDTree(L3).query(V)[0]
skin=(lb>.30)&(C[:,0]>C[:,2]*1.12)&(lum>.26); m=skin.astype(float)
for _ in range(10): m=np.minimum(m,A@m)
for _ in range(10): m=A@m
k=m*far(eyes,.018,.055)*far(lips,.008,.04)*far(nose,.022,.055); k*=np.clip((V[:,2]+.47)/.03,0,1)
print('skin',skin.mean(),'k',k.mean())
U=V.copy(); s=k[:,None]*.6
for _ in range(260): U+=s*(A@U-U)
fine=m*(1-far(eyes,.004,.018)*0-0); 
s=(m*far(eyes,.008,.03)*far(lips,.002,.012))[:,None]*.4
for _ in range(25): U+=s*(A@U-U)
print('moved',np.percentile(np.linalg.norm(U-V,axis=1),[50,90,99,100]))
np.savez('headsm.npz',V=U,k=m,C=C,lb=lb)
