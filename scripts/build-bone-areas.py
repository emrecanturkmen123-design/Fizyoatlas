"""Draws the named areas of a bone on its own surface and writes them to public/models/bone-areas/.

Run with Blender's Python (it brings numpy and ray casting; no scene is opened or changed):
  blender -b --factory-startup --python-exit-code 1 --python scripts/build-bone-areas.py

Every outline below was drawn on square-on pictures of this model's right scapula: 1000 x 1000 pixels, 0.19 mm per
pixel, seen from the named view. An area is the overlap of its outlines and of simple surface tests (facing the ribs,
open to the sky). The value of an area at a vertex is its signed distance to the border in tenths of a millimetre,
so the graphics card draws a clean line between two vertices. The borders are teaching areas, not measurements.

File format: 8 signed bytes for each vertex, one per area in the order of KEYS. Vertices are sorted by position on the
model grid (x, then y, then z), because the download format stores them in another order than the source file.
"""
import hashlib,json,pathlib
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ROOT=pathlib.Path(__file__).resolve().parent.parent;MODELS=ROOT/'public/models';OUT=MODELS/'bone-areas'
A=json.loads((MODELS/'atlas.json').read_text());GRID=1e-5
KEYS=['acromion','coracoid','spine','glenoid','inferior-angle','supraspinous','infraspinous','subscapular']
# View direction towards the eye, and the up direction of the picture.
VIEWS={'karka':((-.51,.1,-.86),(0,1,0)),'kon':((.51,-.1,.86),(0,1,0)),'glen':((-.75,.1,.62),(0,1,0)),'ust':((0,1,0),(0,0,1))}
def part(name):
    p=next(p for p in A['parts'] if p['name']==name)
    f=A['chunks'][p['chunk']]['url'].split('/')[-1]
    b=(MODELS/f).read_bytes()
    n=p['vertexCount']
    V=np.frombuffer(b,'<f4',n*3,p['positions']).reshape(-1,3).astype(float)
    I=np.frombuffer(b,'<u4',p['indexCount'],p['indices'])
    assert I.max()<n
    return p,V,I.reshape(-1,3).astype(int)
def normals(V,F):
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N=np.zeros_like(V)
    for k in range(3): np.add.at(N,F[:,k],fn)
    return N/np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None],fn
C=np.array([-0.11176015,1.3450612,-0.05111046]) # centre of the right bone; the drawing coordinates belong to it
def proj(P,view):
    d,u=VIEWS[view];d=Vector(d).normalized();u=Vector(u);x=u.cross(d).normalized();y=d.cross(x);Q=P-C
    return 500+Q@np.array(x)/.00019,500-Q@np.array(y)/.00019
def inside(P,view,poly):
    x,y=proj(P,view);r=np.zeros(len(P),bool);n=len(poly)
    for i in range(n):
        x1,y1=poly[i];x2,y2=poly[(i+1)%n]
        c=(y1>y)!=(y2>y);xi=(x2-x1)*(y-y1)/((y2-y1) or 1e-9)+x1;r^=c&(x<xi)
    return r
b=np.array([-.51,.1,-.86]);b/=np.linalg.norm(b)
def sd(P,view,poly):
    """Signed distance in millimetres to a drawn outline; positive inside."""
    x,y=proj(P,view);q=np.c_[x,y];best=np.full(len(P),1e9);n=len(poly)
    for i in range(n):
        a=np.array(poly[i],float);e=np.array(poly[(i+1)%n],float)-a;u=np.clip(((q-a)@e)/(e@e),0,1)
        best=np.minimum(best,np.linalg.norm(q-a-u[:,None]*e,axis=1))
    return best*.19*np.where(inside(P,view,poly),1,-1)
def labels(V,F):
    N,_=normals(V,F)
    bv=BVHTree.FromPolygons(V.tolist(),F.tolist())
    E=np.unique(np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0)
    def smooth(X,k,keep=.5):
        d=np.bincount(E.ravel(),minlength=len(V)).astype(float)
        for _ in range(k):
            Y=np.zeros_like(X);np.add.at(Y,E[:,0],X[E[:,1]]);np.add.at(Y,E[:,1],X[E[:,0]]);X=X*keep+(1-keep)*Y/d.reshape(-1,*[1]*(X.ndim-1))
        return X
    Ns=smooth(N,3);Ns/=np.linalg.norm(Ns,axis=1)[:,None];nb=Ns@b
    def free(d):
        q=Vector(d).normalized();r=np.zeros(len(V))
        for i,v in enumerate(V):
            o=Vector((v+N[i]*2e-4).tolist());r[i]=1 if bv.ray_cast(o,q)[0] is None else -1
        return r
    costal=smooth(free((-b).tolist()),1)*8     # nothing in front of the rib side
    above=smooth(free((0,1,0)),1)*8            # open to the sky: the upper side of the spine
    front,back=(-nb-.05)*20,(nb-.05)*20
    kx,ky=proj(V,'karka')
    m=lambda *a:np.minimum.reduce(a)
    CR=[(222,709),(300,722),(360,730),(455,708),(546,662),(630,626),(660,614)]          # crest of the spine from above
    VAL=[(240,700),(330,694),(385,668),(450,607),(540,525),(590,488)]                    # where the spine meets the blade, above
    LOW=[(172,346),(212,338),(285,336),(330,324),(400,300),(455,287),(500,300),(545,302),(585,255),(592,240)] # and below
    LIP=[(170,340),(200,316),(265,298),(330,272),(400,230),(450,196)]
    acr=m(sd(V,'ust',[(634,515),(668,620),(800,620),(820,330),(672,320),(658,480)]),(214-ky)*.19)
    cor=m(sd(V,'kon',[(215,100),(225,215),(310,203),(360,205),(410,214),(455,224),(476,242),(495,180),(475,120),(400,90),(300,110)]),sd(V,'ust',[(455,417),(497,434),(560,456),(608,440),(626,372),(600,352),(650,300),(670,200),(560,180),(460,380)]))
    gn=np.array(Vector(VIEWS['glen'][0]).normalized())
    gle=m(sd(V,'glen',[(398,290),(396,335),(410,360),(440,378),(480,376),(515,352),(530,300),(527,215),(505,202),(480,208),(440,233),(410,262)]),(Ns@gn-.6)*15,(-.138-V[:,0])*1000)
    low=(ky-800)*.19
    top=m(above,sd(V,'karka',[(60,400),(500,400),(588,262),(604,212),(900,212),(900,0),(60,0)]),sd(V,'ust',VAL+[(630,490),(690,500),(700,640)]+CR[::-1][1:]))
    under=m(-above,-costal,back+14,sd(V,'karka',LOW+[(600,215),(680,215),(720,170),(520,130),(440,185)]+LIP[::-1]))
    SIDE=sd(V,'ust',VAL+[(660,480),(700,820),(180,820),(200,700)])
    lip=m(back+6,SIDE,sd(V,'karka',LIP+[(455,235),(400,272),(330,323),(285,335),(212,337)]))
    edge=m(back+14,sd(V,'karka',[(578,252),(612,236),(645,205),(590,185)]),sd(V,'ust',[(600,502),(700,502),(700,640),(600,640)]))
    spi=np.maximum.reduce([top,under,lip,edge])
    sub=m(costal,front,sd(V,'kon',[(470,248),(495,245),(550,205),(690,138),(735,145),(792,220),(842,330),(846,500),(836,650),(816,740),(795,810),(588,810),(570,740),(530,640),(490,540),(440,440),(412,370),(405,300),(425,255)]))
    sup=m(back+6,-costal,(334-ky)*.19,sd(V,'ust',[(215,700),(262,635),(430,490),(500,476),(516,458),(560,474),(600,485)]+VAL[::-1]))
    inf=m(back,sd(V,'karka',LOW+[(622,300),(580,375),(520,492),(440,612),(350,735),(335,810),(200,810),(172,680),(159,560),(157,360)]))
    sup=m(sup,-m(smooth(free(b.tolist()),1)*8,inf,(ky-np.interp(kx,[150,210,330,450],[335,325,300,240]))*.19))
    R=[acr,cor,spi,gle,low,sup,inf,sub];order=[3,0,1,4,2,5,6,7];done=[]
    for k in order:
        for h in done:R[k]=np.minimum(R[k],-R[h])
        done.append(k)
    W=np.clip(np.stack(R,1),-12,12)
    return np.c_[W,np.full(len(V),-.3)],E

def write(name,V,W):
    grid=np.floor(V/GRID+.5).astype(int);order=np.lexsort((grid[:,2],grid[:,1],grid[:,0]))
    data=np.clip(np.rint(W[order,:8]*10),-127,127).astype(np.int8).tobytes()
    file=f'{name}.{hashlib.sha256(data).hexdigest()[:10]}.bin';OUT.mkdir(exist_ok=True)
    for old in OUT.glob(name+'.*.bin'):old.unlink()
    (OUT/file).write_bytes(data);print('YAZILDI',file,len(data),{k:int((W.argmax(1)==i).sum()) for i,k in enumerate(KEYS+['yok'])})
if __name__=='__main__':
    _,V,F=part('Right scapula');write('scapula-right',V,labels(V,F)[0])
    # The left bone is the mirror image; it is drawn in the mirror and keeps its own vertices.
    _,V,F=part('Left scapula');write('scapula-left',V,labels(V*[-1,1,1],F[:,::-1])[0])
