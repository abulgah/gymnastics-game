import numpy as np
from PIL import Image
P=np.load('parts.npz'); O='client/assets/girl/'
hc=Image.open('headhi_Color.png').convert('RGB'); a=np.array(hc).astype(np.float32)/255; S=a.shape[0]
def samp(img,uv): s=img.shape[0]; return img[np.clip(((1-uv[:,1])*s).astype(int),0,s-1),np.clip((uv[:,0]*s).astype(int),0,s-1)]
V,T,UV=P['Vh'],P['Th'],P['UVh']; c=V[T].mean(1); col=samp(a,UV.mean(1)); e=P['eL']; ck=(abs(abs(c[:,0])-.035)<.012)&(abs(c[:,2]-(e[2]-.03))<.012)&(c[:,1]<e[1]+.02); lin=lambda x:x**2.2; skin=np.median(col[ck],0); print('head skin',skin)
n=len(V); vc=np.zeros((n,3)); vc[T.ravel()]=samp(a,UV.reshape(-1,2)); lum=vc@[.3,.6,.1]
import scipy.sparse as sp
E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); A=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); A.data[:]=1; A=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
lb=lum.copy()
for _ in range(3): lb=A@lb
hair=np.clip((.40-lb)/.12,0,1); dz=V[:,2]-e[2]; face=(V[:,1]<e[1]+.045)&(dz<.042)&(abs(V[:,0])<np.where(dz>.026,.044,.058)); brow=(dz>.008)&(dz<.030); lash=(abs(dz)<.009)&(V[:,1]<e[1]+.045)&(abs(abs(V[:,0])-e[0])<.024); hair[face&~brow]=0; hair[lash]=0; hair[(dz<-.05)&(V[:,1]<e[1]+.075)]=0; ear=(abs(V[:,0])>.062)&(dz<.004)&(V[:,1]<e[1]+.085)&(V[:,1]>e[1]+.03)&(lb>.22); hair[ear]=0
for _ in range(2): hair=.5*hair+.5*(A@hair)
hm=np.median(vc[hair>.95],0); print('hair',hm,'share',(hair>.5).mean())
# her generated shirt left grey on the edge of the neck: paint those faces her own neck colour
from PIL import ImageDraw
tn=P['t'][[str(x) for x in P['bn']].index('neck')]; fc=vc[T].mean(1); low=(c[:,2]<tn[2]+.06); cap_=fc@[.3,.6,.1]; good=low&(fc[:,0]-fc[:,2]>.18)&(cap_>.5); neck=np.median(fc[good],0); worst=vc[T].min(1); bad=low&((fc[:,0]-fc[:,2]<.15)|(cap_<.40))&(hair[T].mean(1)<.3)
g_=bad.copy(); vb=np.zeros(n); vb[np.unique(T[bad])]=1; g_|=low&(vb[T].max(1)>0)&(hair[T].mean(1)<.3); d_=ImageDraw.Draw(hc); cl=tuple(int(v*255) for v in neck); print('neck colour',neck,'faces repainted',g_.sum())
for q in UV[g_]:
    pg=[(float(x)*S,float(1-y)*S) for x,y in q]; d_.polygon(pg,fill=cl,outline=cl)
hc.save(O+'head_c.webp',quality=86); Image.open('head_N.png').convert('RGB').save(O+'head_n.webp',quality=88)
b=np.array(Image.open('body_Color.png').convert('RGB').resize((2048,2048),Image.LANCZOS)).astype(np.float32)/255; bc=samp(b,P['UVb'].mean(1)); hz=P['X'][P['Tb']].mean(1); arm=P['skinf']&(hz[:,2]>.3); ft=P['skinf']&(hz[:,2]<.3); print('hand',np.median(bc[arm],0),'foot',np.median(bc[ft],0))
ref=np.median(bc[arm],0); b=np.clip(((b**2.2)*(skin**2.2)/(ref**2.2)),0,1)**(1/2.2); # the generated neck came out stained: paint it her own colour
from PIL import ImageDraw
mk=Image.new('L',(2048,2048)); dr=ImageDraw.Draw(mk)
from PIL import ImageFilter
pt=Image.fromarray((b*255).astype(np.uint8)); dp=ImageDraw.Draw(pt)
for q,cc in zip(P['UVb'][P['neckf']],P['nc'][P['Tb'][P['neckf']]].mean(1)):
    pg=[(float(x)*2048,float(1-y)*2048) for x,y in q]; cl=tuple(int(v*255) for v in neck); dr.polygon(pg,fill=255,outline=255); dp.polygon(pg,fill=cl,outline=cl)
mk=np.array(mk)[...,None]>0; sf=np.array(pt.filter(ImageFilter.GaussianBlur(3))).astype(np.float32)/255; q0=np.array(pt)/255.; w0=mk.astype(np.float32); q1=q0*w0
for _ in range(10):
    f=lambda z:(z+np.roll(z,1,0)+np.roll(z,-1,0)+np.roll(z,1,1)+np.roll(z,-1,1)); q2,w2=f(q1),f(w0); new=(w0==0)&(w2>0); q1=np.where(new,q2/np.maximum(w2,1e-6),q1); w0=np.where(new,1,w0)
b=np.where(w0>0,q1,b).astype(np.float32); Image.fromarray((b*255).astype(np.uint8)).save(O+'body_c.webp',quality=85); Image.open('body_NormalGL.png').convert('RGB').resize((2048,2048),Image.LANCZOS).save(O+'body_n.webp',quality=86)
nz=V[:,2]-tn[2]; sel=(nz>.0)&(nz<.05)&(V[:,1]>-.066)&(np.hypot(V[:,0],V[:,1]+.023)>.026)&(lum>.4)&(hair<.05)&(vc[:,0]-vc[:,2]>.18); tone=np.median(vc[sel],0); print('neck tone',tone,sel.sum())
np.savez('tex.npz',tone=tone,hair=hair,skin=skin,hm=hm)
