import numpy as np, torch, time
from scipy.spatial import cKDTree
torch.set_num_threads(4); t0=time.time()
D=np.load('mh.npz'); B=np.load('body.npz'); bn=list(D['bn']); idx={n:i for i,n in enumerate(bn)}; par=[idx[p] if p else -1 for p in D['par']]; head,tail=D['head'],D['tail']
names=list(D['names']); M=D['M']; W=np.zeros((len(M),len(bn)))
for j,n in enumerate(names):
    t=n if n in idx else ('arm'+n[-1] if n[:3]=='cap' else 'leg'+n[-1]); W[:,idx[t]]+=M[:,j]
W/=W.sum(1,keepdims=True)
fb=D['fb']; used=np.unique(fb); P=D['P'][used]; W=W[used]; rem=-np.ones(len(D['P']),int); rem[used]=np.arange(len(used)); fb=rem[fb]; T=np.concatenate([fb[:,[0,1,2]],fb[:,[0,2,3]]])
def normals(V,T):
    n=np.zeros_like(V); c=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]])
    for k in range(3): np.add.at(n,T[:,k],c)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
Vt=B['V'].copy(); Tt=B['T']; Nt=normals(Vt,Tt)
s0=1.42/ .925; Vt=Vt*s0; Vt[:,2]-=Vt[:,2].min()     # rough; refined by the fit
def rot(v):
    a=torch.sqrt((v*v).sum(-1)+1e-12); k=v/a[...,None]; K=torch.zeros(v.shape[0],3,3); K[:,0,1]=-k[:,2];K[:,0,2]=k[:,1];K[:,1,0]=k[:,2];K[:,1,2]=-k[:,0];K[:,2,0]=-k[:,1];K[:,2,1]=k[:,0]
    return torch.eye(3)+torch.sin(a)[:,None,None]*K+(1-torch.cos(a))[:,None,None]*(K@K)
nb=len(bn); X=torch.tensor(P,dtype=torch.float32); w=torch.tensor(W,dtype=torch.float32); h=torch.tensor(head,dtype=torch.float32); d=torch.tensor(tail-head,dtype=torch.float32); d=d/d.norm(dim=1,keepdim=True)
rv=torch.zeros(nb,3)
for s,sx in (('L',1),('R',-1)):
    v=(tail-head)[idx['arm'+s]]+(tail-head)[idx['fore'+s]]; v/=np.linalg.norm(v); a=np.cross(v,[sx,0,0]); ang=np.arcsin(np.linalg.norm(a)); a=a/np.linalg.norm(a)*ang; rv[idx['arm'+s]]=torch.tensor(a*.85); rv[idx['shoulder'+s]]=torch.tensor(a*.15)   # local rotations accumulate
rv0=rv.clone(); rv.requires_grad_(); ll=torch.zeros(nb,requires_grad=True); th=torch.zeros(nb,requires_grad=True); tr=torch.zeros(3,requires_grad=True); gs=torch.zeros(1,requires_grad=True)
def forward():
    R=rot(rv); G=[None]*nb; p=[None]*nb; g=torch.exp(gs)
    for i in range(nb):
        q=par[i]
        if q<0: G[i]=R[i]; p[i]=h[i]+tr
        else:
            off=h[i]-h[q]; al=(off*d[q]).sum()*d[q]; off=(al*torch.exp(ll[q])+(off-al)*torch.exp(th[q]*.7))*g; G[i]=G[q]@R[i]; p[i]=p[q]+G[q]@off
    G=torch.stack(G); p=torch.stack(p); x=X[:,None]-h[None]; al=(x*d[None]).sum(-1,keepdim=True)*d[None]; x=(al*torch.exp(ll)[None,:,None]+(x-al)*torch.exp(th)[None,:,None])*g; y=torch.einsum('bij,vbj->vbi',G,x)+p[None]
    return (y*w[...,None]).sum(1),G,p
sym=[(idx[n],idx[n[:-1]+'R']) for n in bn if n[-1]=='L']; mirror=torch.tensor([1.,-1,-1]); headish=torch.tensor(W[:,idx['head']]>.5)
tt=cKDTree(Vt); hand=np.array([n[:4] in('hand','thum','base') or n[:3]=='tip' for n in bn]); wh=1+1.5*(W[:,hand].sum(1)>.5)
rng=np.random.default_rng(0); sub=rng.permutation(len(Vt))
is_bun=(Vt[:,2]>1.40)
opt=torch.optim.Adam([{'params':[rv],'lr':.012},{'params':[ll,th,gs],'lr':.006},{'params':[tr],'lr':.004}])
N=420
for it in range(N):
    Y,G,p=forward(); y=Y.detach().numpy()
    if it%3==0:
        n=normals(y,T); dd,ii=tt.query(np.c_[y],k=6,workers=4); ok=(Nt[ii]*n[:,None]).sum(-1); c=dd+.03*(1-ok); j=c.argmin(1); fi=ii[np.arange(len(y)),j]; good=ok[np.arange(len(y)),j]>.3
        sm=sub[:12000] if it<N-60 else sub[:20000]; ty=cKDTree(y); d2,i2=ty.query(Vt[sm],k=6,workers=4); ok2=(n[i2]*Nt[sm][:,None]).sum(-1); j2=(d2+.03*(1-ok2)).argmin(1); bi=i2[np.arange(len(sm)),j2]; g2=(ok2[np.arange(len(sm)),j2]>.3)&(~is_bun[sm])&(d2.min(1)<.08)
        tf=torch.tensor(Vt[fi],dtype=torch.float32); nf=torch.tensor(Nt[fi],dtype=torch.float32); wf=torch.tensor(good*wh,dtype=torch.float32); tb=torch.tensor(Vt[sm],dtype=torch.float32); nb_=torch.tensor(Nt[sm],dtype=torch.float32); wb=torch.tensor(g2.astype(float),dtype=torch.float32)
    def E(a,n): return .35*(a*a).sum(-1)+((a*n).sum(-1))**2
    r=lambda e: e/(e+.0009)*.0009
    L=(wf*r(E(Y-tf,nf))).mean()+(wb*r(E(Y[bi]-tb,nb_))).mean()
    fing=torch.tensor([1. if hand[i] and not bn[i].startswith('hand') else 0. for i in range(nb)])
    reg=2e-5*((rv-rv0)**2).sum(1).mul(1+3*fing).sum()+2e-5*(ll**2).sum()+4e-5*(th**2).sum()
    a,b=zip(*sym); a,b=list(a),list(b); reg=reg+2e-4*((ll[a]-ll[b])**2+(th[a]-th[b])**2).sum()+1e-5*((rv[a]-rv[b]*mirror)**2).sum()
    # knees and elbows only bend about their hinge
    (L+reg).backward(); opt.step(); opt.zero_grad()
    if it==280:
        for g_ in opt.param_groups: g_['lr']*=.35
    if it%60==0 or it==N-1: print(it,round(float(L)*1e6,1),round(float(reg)*1e6,1),round(time.time()-t0),flush=True)
Y,G,p=forward(); y=Y.detach().numpy(); dd=tt.query(y)[0]*1000; print('fit mm median',np.median(dd).round(1),'p95',np.percentile(dd,95).round(1),'hand',np.median(dd[wh>1]).round(1)); print({n:(round(float(ll[i]),2),round(float(th[i]),2)) for i,n in enumerate(bn) if n[-1]!='R'},float(gs))
np.savez('reg.npz',y=y,T=T,W=W,G=G.detach().numpy(),p=p.detach().numpy(),ll=ll.detach().numpy(),th=th.detach().numpy(),gs=gs.detach().numpy(),Vt=Vt,Nt=Nt,s0=s0,used=used)
from PIL import Image,ImageDraw
im=Image.new('RGB',(1500,1500),'white'); dr=ImageDraw.Draw(im)
def pl(A,c,ax,ox,oy,k,r=0):
    for q in A: x0=ox+q[ax[0]]*k; y0=oy-q[ax[1]]*k; dr.ellipse([x0-r,y0-r,x0+r,y0+r],fill=c)
pj=p.detach().numpy()
pl(Vt[sub[:9000]],(170,170,170),(0,2),500,1050,660); pl(y[::3],(220,120,60),(0,2),500,1050,660); pl(pj,(0,0,255),(0,2),500,1050,660,3)
pl(Vt[sub[:9000]],(170,170,170),(1,2),1250,1050,660); pl(y[::3],(220,120,60),(1,2),1250,1050,660); pl(pj,(0,0,255),(1,2),1250,1050,660,3)
hc=pj[idx['handL']]; m=np.abs(Vt[:,0]-hc[0]-.06)<.16; q=Vt[m&(Vt[:,0]>.4)]-hc; pl(q,(170,170,170),(0,1),150,1300,1800); q=y[y[:,0]>hc[0]-.05]-hc; pl(q,(220,120,60),(0,1),150,1300,1800,1); pl(pj[[i for i,n in enumerate(bn) if hand[i] and n[-1]=='L']]-hc,(0,0,255),(0,1),150,1300,1800,4)
im.save('reg.png')
