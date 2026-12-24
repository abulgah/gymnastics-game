import numpy as np
from mathutils.kdtree import KDTree
def near(V,L,r0=.03,r1=.10):
    k=KDTree(len(L)); [k.insert(p,i) for i,p in enumerate(L)]; k.balance(); d=np.array([k.find(v)[2] for v in V]); return np.clip(1-(d-r0)/(r1-r0),0,1)
