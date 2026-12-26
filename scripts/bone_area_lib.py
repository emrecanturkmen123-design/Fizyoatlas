"""Shared tools for painting bones: reading the model, splitting long triangles, and distances to simple shapes.

Drawing coordinates are millimetres from the middle of the bone's box: l to the outer side of the body (lateral),
y up, z to the front. The right bone is drawn; the left one is its mirror image. Bones on the midline use l to the right.
"""
import gzip,hashlib,json,pathlib
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ROOT=pathlib.Path(__file__).resolve().parent.parent;MODELS=ROOT/'public/models';OUT=MODELS/'bone-areas'
A=json.loads((MODELS/'atlas.json').read_text());GRID=1e-5;SCALE=4096;SLOTS=12
def part(name):
    p=next(p for p in A['parts'] if p['name']==name)
    b=(MODELS/A['chunks'][p['chunk']]['url'].split('/')[-1]).read_bytes();n=p['vertexCount']
    V=np.frombuffer(b,'<f4',n*3,p['positions']).reshape(-1,3).astype(float)
    F=np.frombuffer(b,'<u4',p['indexCount'],p['indices']).reshape(-1,3).astype(int)
    assert F.max()<n
    return V,F
def split(V,F,step):
    """Halves the longest edge until none is longer than `step` mm. app/bone-area-overlay.ts repeats this exactly:
    whole numbers (GRID / SCALE) make every new point the same whatever the order of the vertices is.
    Returns the points sorted by x, y, z without doubles, and the triangles."""
    P=[tuple(float(x)*SCALE for x in v) for v in np.floor(V/GRID+.5)];limit=(step*100*SCALE)**2;ids={};out=[]
    def d2(a,b):return (a[0]-b[0])*(a[0]-b[0])+(a[1]-b[1])*(a[1]-b[1])+(a[2]-b[2])*(a[2]-b[2])
    stack=[(P[a],P[b],P[c]) for a,b,c in F]
    while stack:
        t=stack.pop();best=None
        for i in range(3):
            a,b=t[i],t[(i+1)%3];q=(d2(a,b),(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
            if best is None or q>best[0]:best=(q,i)
        q,i=best
        if q[0]<=limit:
            out.append([ids.setdefault(p,len(ids)) for p in t]);continue
        a,b,c=t[i],t[(i+1)%3],t[(i+2)%3];o=q[1:];stack+=[(a,o,c),(o,b,c)]
    K=np.array(list(ids));order=np.lexsort((K[:,2],K[:,1],K[:,0]));back=np.empty(len(order),int);back[order]=np.arange(len(order))
    T=back[np.array(out)];T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,2]!=T[:,0])]
    return K[order]*GRID/SCALE,T
def normals(V,F):
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
    for k in range(3):np.add.at(N,F[:,k],fn)
    return N/np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None]
AX={'l':0,'y':1,'z':2}
class Bone:
    """Points of one bone in drawing coordinates, and signed distances (mm, positive inside) to simple shapes."""
    def __init__(s,V,F,center):
        s.V=V;s.C=center
        s.P=(V-center)*1000*[-1,1,1];s.F=F;N=normals(V,F)*[-1,1,1]
        E=np.unique(np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0);s.E=E;s.deg=np.bincount(E.ravel(),minlength=len(V)).astype(float)
        s.N=s.smooth(N,2);s.N/=np.maximum(np.linalg.norm(s.N,axis=1),1e-9)[:,None];s.l,s.y,s.z=s.P.T
    def fold(s):
        """For bones on the midline: l becomes the distance from the middle, so both halves are drawn at once."""
        q=np.where(s.P[:,0]<0,-1,1);s.P=s.P*np.c_[q,q*0+1,q*0+1];s.N=s.N*np.c_[q,q*0+1,q*0+1];s.l=s.P[:,0];return s
    def smooth(s,X,k):
        for _ in range(k):
            Y=np.zeros_like(X);np.add.at(Y,s.E[:,0],X[s.E[:,1]]);np.add.at(Y,s.E[:,1],X[s.E[:,0]]);X=X*.5+.5*Y/s.deg.reshape(-1,*[1]*(X.ndim-1))
        return X
    def near(s,name,mm):
        """Closer than `mm` to a neighbour: joint surfaces lie where two bones of the model face each other."""
        U,G=part(name);t=BVHTree.FromPolygons(U.tolist(),G.tolist());return mm-np.array([t.find_nearest(v)[3] for v in s.V.tolist()])*1000
    def at(s,name):
        """Middle of the box of another part."""
        U,_=part(name);return ((U.min(0)+U.max(0))/2-s.C)*1000*[-1,1,1]
    def toward(s,c,least):
        q=np.array(c,float)-s.P;return ((s.N*q).sum(1)/np.maximum(np.linalg.norm(q,axis=1),1e-9)-least)*18
    def track(s,axes,pts,r):
        """A line on a flat picture; every depth counts."""
        q=s.P[:,[AX[a] for a in axes]];best=np.full(len(q),1e9)
        for a,e in zip(pts,pts[1:]):
            a=np.array(a,float);e=np.array(e,float)-a;t=np.clip((q-a)@e/(e@e),0,1);best=np.minimum(best,np.linalg.norm(q-a-t[:,None]*e,axis=1))
        return r-best
    def ball(s,l,y,z,r):return r-np.linalg.norm(s.P-[l,y,z],axis=1)
    def egg(s,l,y,z,a,b,c):
        q=(s.P-[l,y,z])/[a,b,c];return (1-np.linalg.norm(q,axis=1))*min(a,b,c)
    def rod(s,a,b,r):
        a=np.array(a,float);e=np.array(b,float)-a;t=np.clip((s.P-a)@e/(e@e),0,1);return r-np.linalg.norm(s.P-a-t[:,None]*e,axis=1)
    def line(s,pts,r):return np.maximum.reduce([s.rod(a,b,r) for a,b in zip(pts,pts[1:])])
    def side(s,d,at):
        d=np.array(d,float);d/=np.linalg.norm(d);return s.P@d-at
    def face(s,d,least):
        d=np.array(d,float);d/=np.linalg.norm(d);return (s.N@d-least)*18
    def poly(s,axes,pts):
        x,y=s.P[:,AX[axes[0]]],s.P[:,AX[axes[1]]];q=np.c_[x,y];best=np.full(len(x),1e9);r=np.zeros(len(x),bool);n=len(pts)
        for i in range(n):
            a=np.array(pts[i],float);b=np.array(pts[(i+1)%n],float);e=b-a;t=np.clip((q-a)@e/(e@e),0,1)
            best=np.minimum(best,np.linalg.norm(q-a-t[:,None]*e,axis=1));c=(a[1]>y)!=(b[1]>y);r^=c&(x<(b[0]-a[0])*(y-a[1])/((b[1]-a[1]) or 1e-9)+a[0])
        return np.where(r,best,-best)
def both(*a):return np.minimum.reduce(a)
def any_(*a):return np.maximum.reduce(a)
def settle(areas,first=()):
    """Where two areas meet, the one named first keeps the ground."""
    keys=list(areas);done=[];R={}
    for k in [*first,*[k for k in keys if k not in first]]:
        v=areas[k]
        for h in done:v=np.minimum(v,-R[h])
        R[k]=v;done.append(k)
    W=np.full((len(next(iter(R.values()))),SLOTS),-12.7)
    for i,k in enumerate(keys):W[:,i]=np.clip(R[k],-12,12)
    return W
def pack(name,W,used):
    """One signed byte (tenths of a millimetre) for each point and used area, zipped; the name carries the content."""
    data=np.clip(np.rint(W[:,:used]*10),-127,127).astype(np.int8).tobytes();file=f'{name}.{hashlib.sha256(data).hexdigest()[:10]}.gz';OUT.mkdir(exist_ok=True)
    (OUT/file).write_bytes(gzip.compress(data,9,mtime=0));return file
def looks(meshes,wins,count):
    """The direction from which most of each area is seen, and the one that shows most areas at once (model axes)."""
    V=np.vstack([v for v,_ in meshes]);F=[];n=0
    for v,f in meshes:F.append(f+n);n+=len(v)
    F=np.vstack(F);N=normals(V,F);win=np.concatenate(wins);t=BVHTree.FromPolygons(V.tolist(),F.tolist())
    i=np.arange(400);y=1-2*(i+.5)/400;a=i*2.399963;D=np.c_[np.cos(a)*np.sqrt(1-y*y),y,np.sin(a)*np.sqrt(1-y*y)];D=D[abs(D[:,1])<.86][::2];S=np.zeros((count,len(D)))
    for k in range(count):
        ids=np.flatnonzero(win==k);ids=ids[::max(1,len(ids)//90)]
        for v,w in zip(V[ids],N[ids]):
            c=D@w
            for j in np.flatnonzero(c>.05):
                if t.ray_cast(Vector((v+w*3e-4).tolist()),Vector(D[j].tolist()))[0] is None:S[k,j]+=c[j]
    S*=1-.2*D[:,1]**2;S/=np.maximum(S.max(1),1e-9)[:,None]
    pick=lambda q:[round(float(x),2) for x in D[int(q.argmax())]]
    return pick(np.sqrt(S).sum(0)+.3*D[:,2]),[pick(S[k]) for k in range(count)]
