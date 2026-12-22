# Step 4: outer muscles lie on the deeper ones and on bone, so that nothing below shows through them as a stain.
# Each muscle was fitted on its own, which leaves neighbours a few millimetres inside one another.
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';ROOT=os.path.join(HERE,'../../public');SP=os.environ['VITRIN_WORK'].rstrip('/')+'/';sys.path.insert(0,HERE)
import json,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from mesh import Mesh
from site_model import SITE,surface
MUS=json.load(open(HERE+'muscles.json'));CFG=json.load(open(HERE+'settings.json'));D={m['left'][0]:dict(np.load(SP+'out/'+m['left'][0]+'.npz')) for m in MUS};NAME={m['left'][0]:m['name'].lower() for m in MUS};START={k:d['v'].copy() for k,d in D.items()}
unit=lambda x:x/np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1e-9);GAP=.0007;MOST=.006 # nothing moves further than this
# Muscles that lie on the site's own bones already are in place; they only make up for the smoothing.
most_of=lambda k:.0009 if k.startswith('ZA-f') else MOST
find=lambda words:[k for k in D if any(w in NAME[k] for w in words)]
def join(parts):
    V=[];F=[];n=0
    for v,f in parts:V.append(v);F.append(f+n);n+=len(v)
    return BVHTree.FromPolygons(np.concatenate(V).tolist(),np.concatenate(F).tolist())
BONES=[surface(p['id']) for p in SITE['parts'] if p['system']=='skeletal' and p['bounds'][1][0]>-.03 and any(w in p['name'].lower() for w in(' rib','costal cart','scapula','sternum','clavicle','hip bone','xiphoid'))]
SKULL=[surface(p['id']) for p in SITE['parts'] if p['system']=='skeletal' and p['bounds'][0][1]>1.49 and p['bounds'][1][0]>-.03]
def above(bv,x,n):
    """How far the deeper surface stands in front of the points x, along n."""
    p=np.zeros(len(x))
    for i in range(len(x)):
        h=bv.ray_cast(Vector(x[i]-n[i]*GAP),Vector(n[i]),MOST)
        if h[0] is not None and h[1].dot(Vector(n[i]))>.2:p[i]=h[3]
    return p
def untangle(s,f):
    """Thin sheets: where the inner face came out in front of the outer one, both go back to their own side."""
    for _ in range(6):
        M=Mesh(s,f);n=unit(M.smooth(M.vn(),.002));bv=BVHTree.FromPolygons(s.tolist(),f.tolist());p=np.zeros(len(s))
        for i in range(len(s)):
            h=bv.ray_cast(Vector(s[i]+n[i]*2e-5),Vector(n[i]),.005)
            if h[0] is None or h[1].dot(Vector(n[i]))>-.3:continue
            b=bv.ray_cast(Vector(s[i]-n[i]*2e-5),Vector(-n[i]),.005)
            if b[0] is None or b[1].dot(Vector(n[i]))>-.3:p[i]=h[3]/2+.0004
        if p.max()==0:break
        s=s+n*np.maximum(p,M.smooth(p,.002)[:,0]*1.2)[:,None]
    return s,int((p>0).sum())
# The teeth of the serratus end a few millimetres short of the external oblique in the source, and so do the muscles
# around the lower corner of the scapula: the bone shows in the gap. Their edges move outwards by that much.
for word,by in CFG['widen'].items():
    by,close,within=by if isinstance(by,list) else (by,None,0)
    for k in find([word]):
        v,f=D[k]['v'],D[k]['f'];M=Mesh(v,f);n=unit(M.smooth(M.vn(),.003));d=v-M.smooth(v,.004);d-=n*(d*n).sum(1,keepdims=True);w=np.clip(np.linalg.norm(d,axis=1,keepdims=True)/.0012-.4,0,1)
        # An open sheet has a real edge; only a closed muscle needs its edge found by how sharply it bends.
        e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);u,c=np.unique(e,axis=0,return_counts=True);edge=np.zeros((len(v),1));edge[u[c==1].ravel()]=1
        if edge.sum()>40:w=np.clip(M.smooth(edge,.003)*4,0,1)*np.maximum(edge,w)
        if close:
            # Only the part of the edge that lies beside the other muscle.
            t=join([(D[j]['v'],D[j]['f']) for j in find([close])]);w=w*np.array([[t.find_nearest(Vector(x),within)[0] is not None] for x in v])
        D[k]['v']=v+M.smooth(unit(d)*w,.0015,1)*by
        if v[:,0].min()>-.002:D[k]['v'][:,0]=np.maximum(D[k]['v'][:,0],v[:,0].clip(0,.002))
# A belly and its tendons are separate objects in the source and barely touch: the end of the belly reaches over the tendons.
for name,by in CFG['join'].items():
    k=next(k for k in D if NAME[k]==name);v,f=D[k]['v'],D[k]['f'];r=np.arange(len(v))
    while True:
        q=r.copy();m=r[f].min(1)
        for i in range(3):np.minimum.at(q,f[:,i],m)
        q=q[q]
        if (q==r).all():break
        r=q
    size=np.bincount(r);belly=r==size.argmax();end=v[belly][:,1].min();tops=np.concatenate([v[(r==c)&(v[:,1]>v[r==c][:,1].max()-by)] for c in np.unique(r) if c!=size.argmax()])
    u=np.clip((end+.03-v[:,1])/.03,0,1)*belly;u=(u*u*(3-2*u))[:,None];low=v[belly&(v[:,1]<end+.004)].mean(0);D[k]['v']=v+u*(tops.mean(0)-[0,by/2,0]-low)
    print('J',name,'end %.4f -> %.4f'%(end,D[k]['v'][belly][:,1].min()))
for sheets,below in CFG['above']:
    deep=[k for k in find(below) if k not in find(sheets)]
    for k in find(sheets):
        parts=[(D[j]['v'],D[j]['f']) for j in deep]+(SKULL if k.startswith('ZA-face-') else BONES if any(w in NAME[k] for w in CFG['over bone']) else []);bv=join(parts);s0=D[k]['v'];f=D[k]['f'];first=0;M=Mesh(s0,f);n=unit(M.smooth(M.vn(),.002));wide=any(w in NAME[k] for w in CFG['over bone']);outer=np.ones(len(s0),bool);most=most_of(k)
        if wide:
            # Sheets of the trunk move outwards as a whole, both faces together: that keeps their edges and their thickness.
            most=.0085;away=unit((s0-[0,0,-.02])*[1,0,1]);outer=(n*away).sum(1)>0;n=unit(M.smooth(n*outer[:,None],.012)+.02*away);kd=KDTree(int(outer.sum()));at=np.flatnonzero(outer)
            for i,v in enumerate(s0[at]):kd.insert(v,i)
            kd.balance();near=np.arange(len(s0));near[~outer]=[at[kd.find(v)[1]] for v in s0[~outer]]
        face=outer[f].all(1);fn=unit(n[f].mean(1));lift=np.zeros(len(s0));s=s0
        for r in range(6):
            p=np.zeros(len(s0));p[outer]=above(bv,s[outer],n[outer]);np.maximum.at(p,f[face].ravel(),np.repeat(above(bv,s[f[face]].mean(1),fn[face]),3))
            if r==0:first=(p>0).sum()
            if p.max()<1e-5:break
            # Lift a wider patch than the stain itself, so that the sheet stays smooth; the lift is counted from the start.
            lift=np.where(p>0,np.minimum(lift+p,most),lift)
            if wide:lift=lift[near]
            lift=np.maximum(lift,np.minimum(M.smooth(lift,.008 if wide else .002 if k.startswith('ZA-f') else .005)[:,0]*1.25,most));lift=M.smooth(lift,.0025 if wide else .0015,1)[:,0].clip(0,most);s=s0+n*lift[:,None]
        s,bad=untangle(s,f);D[k]['v']=s
        # What still stands in front goes below the sheet instead.
        own=BVHTree.FromPolygons(s.tolist(),f.tolist());sunk=left=0
        for j in deep:
            v,g=D[j]['v'],D[j]['f'];M=Mesh(v,g);n=unit(M.smooth(M.vn(),.002));p=np.zeros(len(v));lo,hi=s.min(0)-.01,s.max(0)+.01
            for i in np.flatnonzero(((v>lo)&(v<hi)).all(1)):
                d=Vector(-n[i]);h=own.ray_cast(Vector(v[i]),d,.005)
                if h[0] is None or h[1].dot(d)>-.2:continue
                e=own.ray_cast(h[0]+d*1e-5,d,.006);t=h[3]+(e[3] if e[0] is not None else .001)+.0004
                if t<min(.0035,most_of(j)*2):p[i]=t
                else:left+=1
            if p.max()>0:v=v-n*np.maximum(p,np.minimum(M.smooth(p,.004)[:,0]*1.4,.0035))[:,None];o=v-START[j];o*=np.minimum(1,most_of(j)/np.maximum(np.linalg.norm(o,axis=1),1e-9))[:,None];D[j]['v']=START[j]+o;sunk+=int((p>0).sum())
        print('S %-44s in front %4d of %5d, sunk %4d, left %3d, inside out %3d, moved %.1f mm'%(NAME[k],first,len(s),sunk,left,bad,np.linalg.norm(s-START[k],axis=1).max()*1000),flush=True)
# The free edge of the scalp sheets stands a little off the skull, and their dark inner side shows there from behind: it is laid on the bone.
skull=join(SKULL)
for k in find(CFG['edge on bone']):
    v,f=D[k]['v'],D[k]['f'];e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);u,c=np.unique(e,axis=0,return_counts=True);edge=np.zeros((len(v),1));edge[u[c==1].ravel()]=1
    o=np.zeros_like(v)
    for i in range(len(v)):
        h=skull.find_nearest(Vector(v[i]),.004)
        if h[0] is not None:o[i]=np.array(h[0]+h[1]*.0004)-v[i]
    w=np.clip(Mesh(v,f).smooth(edge,.003)*3,0,1);w=np.maximum(edge,w);o*=w;gap=np.linalg.norm(o[edge[:,0]>0],axis=1)*1000
    D[k]['v']=v+o;print('E %-44s edge %4d, laid down %.1f mm, at most %.1f'%(NAME[k],len(gap),np.median(gap),gap.max()))
os.makedirs(SP+'fit',exist_ok=True)
for k,d in D.items():d['n']=Mesh(d['v'],d['f']).vn();np.savez(SP+'fit/'+k+'.npz',**d)
