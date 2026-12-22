# Step 4: share of open sky around each vertex, with every other structure of the first view in place.
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';ROOT=os.path.join(HERE,'../../public');SP=os.environ['VITRIN_WORK'].rstrip('/')+'/';sys.path.insert(0,HERE)
import sys,json,glob,time,numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from mesh import Mesh
i,n=map(int,sys.argv[sys.argv.index('--')+1].split('/'));t0=time.time()
R=ROOT
a=json.load(open(R+'/models/atlas.json'));MUS=json.load(open(HERE+'muscles.json'));skip=set(MUS)|{k.replace('left','right') for k in MUS};B={};V=[];F=[];N=0
def add(v,f):
    global N
    V.append(v);F.append(f+N);N+=len(v)
for p in a['parts']:
    if p['system'] not in('muscular','skeletal') or p['name'].lower() in skip or p['bounds'][1][1]<.7:continue
    b=B.setdefault(p['chunk'],open(R+a['chunks'][p['chunk']]['url'],'rb').read());add(np.frombuffer(b,'<f4',p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float),np.frombuffer(b,'<u4',p['indexCount'],p['indices']).reshape(-1,3).astype(np.int64))
files=sorted(glob.glob(SP+'out/*.npz'))
for x in files:
    d=np.load(x);add(d['v'],d['f']);add(d['v']*[-1,1,1],d['f'])
bv=BVHTree.FromPolygons(np.concatenate(V).tolist(),np.concatenate(F).tolist())
K=36;k=np.arange(K)+.5;r=np.sqrt(k/K);ph=k*2.39996;D=np.c_[r*np.cos(ph),r*np.sin(ph),np.sqrt(1-r*r)]
for x in files[i::n]:
    d=np.load(x);v,nn=d['v'],d['n'];h=np.where(np.abs(nn[:,:1])<.8,[[1.,0,0]],[[0,1.,0]]);A=np.cross(nn,h);A/=np.linalg.norm(A,axis=1,keepdims=True)+1e-12;C=np.cross(nn,A);o=np.zeros(len(v))
    W=D[:,0][None,:,None]*A[:,None]+D[:,1][None,:,None]*C[:,None]+D[:,2][None,:,None]*nn[:,None]
    for j in range(len(v)):
        s=Vector(v[j]+nn[j]*.0009);t=0
        for w in W[j]:
            hit=bv.ray_cast(s,Vector(w),.05)[3]
            if hit is not None:t+=1-hit/.05
        o[j]=1-t/K
    o=Mesh(v,d['f']).smooth(o,.0015,1)[:,0].clip(0,1);np.save(x.replace('out/','ao/').replace('.npz','.npy'),o)
print('AO',i,round(time.time()-t0))
