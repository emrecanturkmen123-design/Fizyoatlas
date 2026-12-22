# Step 5: share of open sky around each vertex, with every other structure of the first view in place.
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';ROOT=os.path.join(HERE,'../../public');SP=os.environ['VITRIN_WORK'].rstrip('/')+'/';sys.path.insert(0,HERE)
import json,time,numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from mesh import Mesh
from site_model import SITE,flip,surface
i,n=map(int,sys.argv[sys.argv.index('--')+1].split('/'));t0=time.time();MUS=json.load(open(HERE+'muscles.json'));V=[];F=[];G=[];N=0
def add(v,f,g=False):
    global N
    V.append(v);F.append(f+N);G.append(np.broadcast_to(g,len(f)));N+=len(v)
for p in SITE['parts']:
    if p['system']=='skeletal' or p['id']=='FJ1448':add(*surface(p['id']))
D={m['left'][0]:dict(np.load(SP+'fit/'+m['left'][0]+'.npz')) for m in MUS}
for m in MUS:
    d=D[m['left'][0]];g=d['s'][d['f']].mean(1)>.5;add(d['v'],d['f'],g)
    if m['right']:add(flip(m,d['v']),d['f'],g)
V=np.concatenate(V).tolist();F=np.concatenate(F);whole=BVHTree.FromPolygons(V,F.tolist());bare=None
K=28;k=np.arange(K)+.5;r=np.sqrt(k/K);ph=k*2.39996;C=np.c_[r*np.cos(ph),r*np.sin(ph),np.sqrt(1-r*r)]
for m in MUS[i::n]:
    # The rectus is only seen while the sheath in front of it is hidden.
    if m['name']=='Left rectus abdominis':
        bv=BVHTree.FromPolygons(V,F[~np.concatenate(G)].tolist())
    else:bv=whole
    d=D[m['left'][0]];v,nn=d['v'],d['n'];h=np.where(np.abs(nn[:,:1])<.8,[[1.,0,0]],[[0,1.,0]]);A=np.cross(nn,h);A/=np.linalg.norm(A,axis=1,keepdims=True)+1e-12;B=np.cross(nn,A);o=np.zeros(len(v))
    W=C[:,0][None,:,None]*A[:,None]+C[:,1][None,:,None]*B[:,None]+C[:,2][None,:,None]*nn[:,None]
    for j in range(len(v)):
        s=Vector(v[j]+nn[j]*.0009);t=0
        for w in W[j]:
            hit=bv.ray_cast(s,Vector(w),.05)[3]
            if hit is not None:t+=1-hit/.05
        o[j]=1-t/K
    np.save(SP+'ao/'+m['left'][0]+'.npy',Mesh(v,d['f']).smooth(o,.0015,1)[:,0].clip(0,1))
print('AO',i,round(time.time()-t0))
