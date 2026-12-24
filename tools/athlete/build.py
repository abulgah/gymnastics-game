import numpy as np, json
from scipy.spatial import cKDTree
from scipy.interpolate import RBFInterpolator
from PIL import Image
import runpy; g=runpy.run_path('join.py'); near,adj,normals,scaled=g['near'],g['adj'],g['normals'],g['scaled']; bn,ix,W,D,gs,ll=g['bn'],g['ix'],g['W'],g['D'],g['gs'],g['ll']
J=np.load('join0.npz'); Vh,Th,UVh=J['Vh'],J['Th'],J['UVh']; X,Wb,Tb,UVb=J['X'].copy(),J['Wb'],J['Tb'],J['UVb']; Lh=J['Lh']; rest=J['rest']; Tm=J['Tm']; t=J['t'].copy(); H0=np.load('headlow.npz')['V']
used=np.load('reg.npz')['used']; nr=normals(rest,Tm); Nh=normals(Vh,Th); hi,ne,ch=ix['head'],ix['neck'],ix['chest']
# --- head pieces
bunv=(.59*H0[:,1]+.81*H0[:,2])>.335; fbun=bunv[Th].all(1)
C=np.array(Image.open('headhi_Color.png').convert('RGB')).astype(float)/255; S_=C.shape[0]; uvc=UVh.mean(1); fc=C[np.clip(((1-uvc[:,1])*S_).astype(int),0,S_-1),np.clip((uvc[:,0]*S_).astype(int),0,S_-1)]
cz=H0[Th].mean(1); lu=fc@[.3,.6,.1]; shirt=(cz[:,2]<-.36)&((fc[:,0]-fc[:,2])<.045)&(lu<.34); print('neck tones',np.round(np.percentile((fc[:,0]-fc[:,2])[(cz[:,2]<-.36)],[5,25,50,75]),3),np.round(np.percentile(lu[(cz[:,2]<-.36)],[5,25,50,75]),3))
# grow the shirt a little so no rim of it is left
vs=np.zeros(len(Vh),bool); vs[Th[shirt].ravel()]=True; 
for _ in range(2): vs[Th[vs[Th].any(1)&(cz[:,2]<-.38)].ravel()]=True
shirt=vs[Th].any(1)
i,w=near(rest,nr,Vh,Nh); Wh=(W[i]*w[...,None]).sum(1); keep=[hi,ne,ch]; Z=np.zeros_like(Wh); Z[:,keep]=Wh[:,keep]; Z[Z.sum(1)<.2,hi]=1; Wh=Z/Z.sum(1,keepdims=True); Ah=adj(Th,len(Vh))
for _ in range(30): Wh=.5*Wh+.5*(Ah@Wh)
up=np.clip((Vh[:,2]-(t[hi][2]+.0))/.03,0,1)[:,None]; one=np.zeros_like(Wh); one[:,hi]=1; Wh=Wh*(1-up)+one*up; Wh/=Wh.sum(1,keepdims=True)
# the bottom of her neck settles onto the body, under the collar
kb=cKDTree(X); zc=t[ne][2]; k=np.clip((zc-.012-Vh[:,2])/.016,0,1)*(Wh[:,hi]<.9); d_,j_=kb.query(Vh); Vh=Vh+(X[j_]-Vh)*(k*k*(3-2*k)*.9)[:,None]*(d_<.03)[:,None]
# --- eyes
def ball(c,ids):
    q=Lh[ids]; ctr=Lh[c]; ext=np.linalg.norm(q-ctr,axis=1); r2=np.linalg.norm(Vh[:,[0,2]]-ctr[[0,2]],axis=1); m=(r2<.0050)&(abs(Vh[:,1]-ctr[1])<.006); A=Vh[m]; r=.0108
    y0=np.median(A[:,1]); e=np.array([ctr[0],y0+r,ctr[2]])
    for _ in range(200):
        dv=A-e; n=np.linalg.norm(dv,axis=1); er=n-r; ww=1/(1+(er/.0004)**2); e+=((er*ww)[:,None]*dv/n[:,None]).sum(0)/ww.sum()
        r+=.0  
    print('eye',e.round(4),'fit',np.median(abs(np.linalg.norm(A-e,axis=1)-r)*1000).round(2),'mm n',len(A)); return e,r
LE=[362,382,381,380,374,373,390,249,263,466,388,387,386,385,384,398]; RE=[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246]
lc,rc=(473,468) if Lh[473][0]>0 else (468,473); le,re_=(LE,RE) if Lh[LE][:,0].mean()>0 else (RE,LE)
eL,r=ball(lc,le); eR,_=ball(rc,re_); re=r+.00012
from matplotlib.path import Path
fcv=Vh[Th].mean(1); gone=np.zeros(len(Th),bool)
for e,ids in ((eL,le),(eR,re_)):
    q=Lh[ids][:,[0,2]]; c=q.mean(0); poly=Path(c+(q-c)*1.02); near_=np.abs(np.linalg.norm(fcv-e,axis=1)-r)<.00055; gone|=poly.contains_points(fcv[:,[0,2]])&near_&(fcv[:,1]<e[1])
print('eye faces cut',gone.sum())
# --- face shapes
P=D['P']; fm=W[:,hi]>.4; F0=rest[fm]; gd=J['good'].copy(); LMs=J['LMs']; La=Lh[gd]
m=np.arange(len(gd))[gd]<468; A,Bq=LMs[m],La[m]; dy=A[:,1]-np.array([np.median(A[cKDTree(A[:,[0,2]]).query(a)[1],1]) for a in A[:,[0,2]] for a in [np.array(a)]]) if False else 0*A[:,1]
nn=cKDTree(A[:,[0,2]]).query(A[:,[0,2]],k=9)[1]; okk=abs(A[:,1]-np.median(A[nn,1],1))<.009; A,Bq=A[okk],Bq[okk]
_,un=np.unique(A.round(5),axis=0,return_index=True); A,Bq=A[un],Bq[un]; far_=rest[(W[:,hi]>.4)&(rest[:,1]>.0)][::8]; rb=RBFInterpolator(np.r_[A,far_],np.r_[Bq,far_],kernel='thin_plate_spline',smoothing=2e-5,neighbors=120); F1=rb(F0); N1=normals(np.where(fm[:,None],0,0)+np.zeros_like(rest)+rest,Tm)[fm]
i,w=near(F1,N1,Vh,Nh,k=16,keep=5); print('face match mm',np.median(cKDTree(F1).query(Vh[(Vh[:,1]<-.08)&(Vh[:,2]>1.25)])[0]*1000).round(2))
g_=gs*np.exp(ll[hi]); MO={}
hair=np.load('headsm.npz'); 
fade=np.clip((.02-Vh[:,1])/.05,0,1)*np.clip((Vh[:,2]-zc-.0)/.03,0,1)
for key in [x[2:] for x in D.files if x[:2]=='d_']:
    if key=='open': continue
    dl=D['d_'+key][used][fm]*g_; mv=rb(F0+dl)-F1; v=(mv[i]*w[...,None]).sum(1)*fade[:,None]
    if key=='grin': v*=.8
    if key=='blink': v=v*1.0
    else:
        for _ in range(12): v=.5*v+.5*(Ah@v)
    if key in('blink','smile','grin','up','focus','sad'):
        for e in (eL,eR):
            q=Vh+v-e; n=np.linalg.norm(q,axis=1); b=(n<re+.0004)&(np.linalg.norm(v,axis=1)>2e-4)&(q[:,1]<0); v[b]=e+q[b]/n[b,None]*(re+.0004)-Vh[b]
    v[np.linalg.norm(v,axis=1)<4e-5]=0; MO[key]=v; print(key,'max mm',(np.linalg.norm(v,axis=1).max()*1000).round(1))
nt=Lh[4]; dn_=np.linalg.norm((Vh-nt)*[1,1,.8],axis=1); Vh[:,1]+=.0042*np.exp(-(dn_/.0125)**2)   # a slightly shorter nose
# --- body: no debris between the feet, nothing above the collar
E=np.linalg.norm(X[Tb]-np.roll(X[Tb],1,1),axis=2).max(1); E0=np.linalg.norm(np.load('reg.npz')['Vt'][Tb]-np.roll(np.load('reg.npz')['Vt'][Tb],1,1),axis=2).max(1); web=E>np.maximum(2.2*E0,.004)*1.0; web&=X[Tb][:,:,2].mean(1)<.75; zb=X[Tb].mean(1)
legs=(abs(zb[:,0])<.03)&(zb[:,2]<.55); web|=legs; print('web faces',web.sum())
top=(Wb[:,hi]+Wb[:,ne])[Tb].mean(1)>.62; okb=~web&~top
hand=[i for i,n in enumerate(bn) if n[:4] in('hand','thum','base') or n[:3]=='tip']; foot=[i for i,n in enumerate(bn) if n[:4] in('foot','toes')]; dig=[i for i in hand if not bn[i].startswith('hand')]
wf=lambda s:Wb[:,s].sum(1)[Tb].mean(1)
neckf=~web&(zb[:,2]>t[ne][2]-.075)&(zb[:,2]<t[ne][2]+.034)&(zb[:,1]>t[ne][1]-.082)&(abs(zb[:,0])<.10)&((Wb[:,hi]+Wb[:,ne])[Tb].mean(1)>.10); print('neck faces',neckf.sum()); skinf=okb&((wf(hand)>.12)|(wf(foot)>.12)|(zb[:,2]<.12))|neckf; suitf=okb&(wf(dig)<.25)&(zb[:,2]>.045)
# size and floor
skull=Vh[~bunv][:,2].max(); fl=np.percentile(X[Wb[:,foot].sum(1)>.5][:,2],.3); k2=1.42/(skull-fl); mv=lambda V:(V-[0,0,fl])*k2; print('scale',k2)
Nb=normals(X,Tb)
# The leotard: the clean body net laid over her, eased and relaxed so it hangs together as one piece of cloth.
okv=np.unique(Tb[okb]); Am=adj(Tm,len(rest)); nm=normals(rest,Tm); kd_=cKDTree(X[okv]); d9,i9=kd_.query(rest,k=24); sc=(Nb[okv][i9]*nm[:,None]).sum(-1); c9=d9+(sc<.45)*.06; j9=np.argsort(c9,1)[:,:5]; rr=np.arange(len(rest))[:,None]; q9=X[okv][i9[rr,j9]]; w9=1/(c9[rr,j9]+.003)**2; tgt=(q9*w9[...,None]).sum(1)/w9.sum(1,keepdims=True)
dn=((tgt-rest)*nm).sum(1); dn=np.clip(dn,-.03,.03); dn[c9[rr,j9][:,0]>.045]=0
for _ in range(10): dn=.4*dn+.6*(Am@dn)
Su=rest+nm*dn[:,None]; ct=t[ch]; chest=np.exp(-(((rest[:,2]-(t[ix['armL']][2]-.10))/.075)**2))*np.clip((ct[1]+.03-rest[:,1])/.05,0,1)*np.clip((.165-abs(rest[:,0]))/.06,0,1)
for _ in range(6): chest=.5*chest+.5*(Am@chest)
for _ in range(12): Su=Su+(.3*(1-chest))[:,None]*(Am@Su-Su)
fr=np.nonzero((nm[:,1]<-.15)&(chest>.01)&(W[:,[i for i,n in enumerate(bn) if n[:3]=='arm' or n[:4]=='fore']].sum(1)<.5))[0]; print('front',len(fr))
fy=RBFInterpolator(Su[fr][:,[0,2]]/.05,Su[fr][:,1],kernel='thin_plate_spline',smoothing=6.)(Su[fr][:,[0,2]]/.05); Su[fr,1]+=(np.minimum(fy,Su[fr,1]+.02)-Su[fr,1])*np.clip(chest[fr]*1.6,0,1)
for _ in range(8): Su=Su+(.3*chest)[:,None]*(Am@Su-Su)
nm=normals(Su,Tm); dk,ik=kd_.query(Su); pen=((X[okv][ik]-Su)*nm).sum(1); pen=np.clip(pen,0,.02)*(dk<.03)
for _ in range(5): pen=np.maximum(pen,.5*pen+.5*(Am@pen))
Su=Su+nm*(pen*np.clip(1-W[:,[ch,ix['spine'],ix['hips'],ix['shoulderL'],ix['shoulderR']]].sum(1)*1.4,0,1)+.0042)[:,None]
wm=lambda s_:W[:,s_].sum(1)[Tm].mean(1); zs=rest[Tm].mean(1); suitm=(wm(dig)<.25)&(zs[:,2]>.045)&(W[:,hi][Tm].mean(1)<.35)
Ab=adj(Tb,len(X)); nv=np.unique(Tb[neckf]); good_h=np.unique(Th[~fbun&~shirt]); Nh2=normals(Vh,Th); kh=cKDTree(Vh[good_h]); dh,jh=kh.query(X[nv]); tg=Vh[good_h][jh]-Nh2[good_h][jh]*.0060; bnd=(lambda q:q[np.unique(q[:,2].round(3),return_index=True)[1]])(Vh[good_h]); ww=np.clip((.016-dh)/.006,0,1)*(dh<.03); mvv=np.zeros_like(X); mvv[nv]=(tg-X[nv])*(ww*ww*(3-2*ww))[:,None]
for _ in range(1): mvv=.7*mvv+.3*(Ab@mvv)
X=X+mvv
vt=np.zeros((len(Vh),3)); uu=UVh.reshape(-1,2); vt[Th.ravel()]=C[np.clip(((1-uu[:,1])*S_).astype(int),0,S_-1),np.clip((uu[:,0]*S_).astype(int),0,S_-1)]
sk=good_h[((vt[good_h,0]-vt[good_h,2])>.12)&(vt[good_h]@[.3,.6,.1]>.28)&(Vh[good_h,2]<t[hi][2]-.02)&(Vh[good_h,2]>t[ne][2]-.02)]; dq,jq=cKDTree(Vh[sk]).query(X[nv],k=40); nc=np.zeros((len(X),3)); nc[nv]=np.median(vt[sk][jq],1)
for _ in range(10):
    m_=.5*nc[nv]+.5*np.nan_to_num((Ab@nc)[nv]/np.maximum((Ab@(nc.sum(1)>0).astype(float))[nv],.01)[:,None]); nc[nv]=m_
np.savez('parts.npz',Vh=mv(Vh),Th=Th,UVh=UVh,Wh=Wh,face=~fbun&~shirt&~gone,bun=fbun,X=mv(X),Su=mv(Su),Tb=Tb,UVb=UVb,Tm=Tm,Wm=W,suitm=suitm,neckf=neckf,nc=nc,Wb=Wb,skinf=skinf,suitf=suitf,t=mv(t),bn=bn,eL=mv(eL),eR=mv(eR),re=re*k2,mouth=mv(Lh[13]),tail=mv(scaled(D['tail'],np.eye(len(bn)))),par=D['par'],bunc=mv(Vh[bunv]).mean(0),bunb=mv(Vh[(abs(.59*H0[:,1]+.81*H0[:,2]-.335)<.02)]).mean(0),**{'m_'+k:v*k2 for k,v in MO.items()}); print('faces',(~fbun&~shirt&~gone).sum(),fbun.sum(),skinf.sum(),suitf.sum())
