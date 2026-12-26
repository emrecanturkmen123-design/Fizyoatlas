"""Draws the named areas of the bones on their own surface and writes them to public/models/bone-areas/.

Run with Blender's Python (it brings numpy and ray casting; no scene is opened or changed). It starts several
copies of itself and takes about a minute:
  blender -b --factory-startup --python-exit-code 1 --python scripts/build-bone-areas.py

The scapula is drawn here; the outlines of the other bones are in bone_area_draw.py. Every scapula outline was drawn
on square-on pictures of this model's right scapula: 1000 x 1000 pixels, 0.19 mm per pixel, seen from the named view.
An area is the overlap of its outlines and of simple surface tests (facing the ribs, open to the sky). The value of an
area at a point is its signed distance to the border in tenths of a millimetre, so the graphics card draws a clean
line between two points. The borders are teaching areas, not measurements.

Long triangles are halved first (`split` in bone_area_lib.py); the page repeats the same split. File format: for each
point one signed byte per area, points sorted by x, then y, then z, then gzip. app/bone-area-files.ts lists the files.
"""
import json,os,pathlib,subprocess,sys
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent));sys.dont_write_bytecode=True
import bone_area_draw as draw
from bone_area_lib import OUT,ROOT,Bone,looks,pack,part,settle,split
KEYS=['acromion','coracoid','spine','glenoid','inferior-angle','supraspinous','infraspinous','subscapular']
# View direction towards the eye, and the up direction of the picture.
VIEWS={'karka':((-.51,.1,-.86),(0,1,0)),'kon':((.51,-.1,.86),(0,1,0)),'glen':((-.75,.1,.62),(0,1,0)),'ust':((0,1,0),(0,0,1))}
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

def paint(key):
    """Both sides of one bone. The left bone is the mirror image: it is drawn in the mirror and keeps its own points."""
    if key=='scapula':
        files={}
        for side in ('Right','Left'):
            V,F=split(*part(side+' scapula'),1000);W=labels(V*[-1,1,1],F[:,::-1])[0] if side=='Left' else labels(V,F)[0]
            files[side+' scapula']=pack('scapula-'+side.lower(),W,len(KEYS))
        return {'step':1000,'files':files}
    step=draw.STEP[key];slug=key.replace(' ','-');out={'step':step,'files':{}}
    for side in ('right',) if key in draw.MIDDLE else ('right','left'):
        names=draw.parts(key,side);mirror=np.array([-1,1,1]) if side=='left' else np.ones(3);raw=[part(n) for n in names];every=np.vstack([v for v,_ in raw])*mirror;center=(every.min(0)+every.max(0))/2;meshes=[];wins=[]
        for name,(V,F) in zip(names,raw):
            V,F=split(V,F,step);b=Bone(V*mirror,F[:,::-1] if side=='left' else F,center);areas=draw.PAINT[key](b);W=settle(areas,draw.FIRST.get(key,()))
            win=W.argmax(1);win[W.max(1)<=-.3]=-1;meshes.append((V,F));wins.append(win);tail='' if len(names)==1 else '-'+name.split()[0].lower()
            out['files'][name]=pack(slug+('' if key in draw.MIDDLE else '-'+side)+tail,W,len(areas))
        counts=[int(sum((w==i).sum() for w in wins)) for i in range(len(areas))];print('ALAN',key,side,sum(len(v) for v,_ in meshes),dict(zip(areas,counts)),flush=True)
        if side=='right':
            look,each=looks(meshes,wins,len(areas));out['look']=look;out['areas']=[[k,e] for k,e in zip(areas,each)]
    return out
if __name__=='__main__':
    todo=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    if todo:
        for key in todo:print('SONUC',json.dumps([key,paint(key)]),flush=True)
    else:
        import bpy
        keys=['scapula',*draw.PAINT];lanes=6;order=sorted(keys,key=lambda k:k not in ('occipital bone','frontal bone','sphenoid bone','sacrum','hip bone','femur','tibia','sternum'))
        run=[subprocess.Popen([bpy.app.binary_path,'-b','--factory-startup','--python-exit-code','1','--python',__file__,'--',*order[i::lanes]],stdout=subprocess.PIPE,text=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'}) for i in range(lanes)]
        text=[p.communicate()[0] for p in run];lines=[l for t in text for l in t.splitlines()]
        assert not any(p.returncode for p in run),'\n'.join(lines)
        found=dict(json.loads(l[6:]) for l in lines if l.startswith('SONUC '));print('\n'.join(l for l in lines if l.startswith('ALAN ')))
        kept={f for k in keys for f in found[k]['files'].values()}
        for old in OUT.iterdir():
            if old.name not in kept:old.unlink()
        rows=',\n'.join(f' {json.dumps(k)}:{json.dumps(found[k],separators=(",",":"))}' for k in keys)
        (ROOT/'app/bone-area-files.ts').write_text('/** Made by scripts/build-bone-areas.py; do not edit by hand. `step` is the longest edge (mm) of the painted copy. */\nexport interface BoneAreaFiles {step:number;files:Record<string,string>;look?:[number,number,number];areas?:[string,[number,number,number]][]}\nexport const BONE_AREA_FILES:Record<string,BoneAreaFiles>={\n'+rows+',\n};\n')
        print('YAZILDI',len(kept),'dosya',sum((OUT/f).stat().st_size for f in kept),'bayt')
