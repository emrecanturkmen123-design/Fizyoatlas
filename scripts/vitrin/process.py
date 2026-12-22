# Step 3, per muscle: smooth shape, fibre direction from the grooves of the source, tendon share, fewer triangles.
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';ROOT=os.path.join(HERE,'../../public');SP=os.environ['VITRIN_WORK'].rstrip('/')+'/';sys.path.insert(0,HERE)
import json,time,numpy as np,bpy
from mesh import *
from site_model import SITE,surface
from mathutils import Vector
from mathutils.bvhtree import BVHTree
Z=np.load(SP+'registered.npz');MUS=json.load(open(HERE+'muscles.json'));CFG=json.load(open(HERE+'settings.json'))
size=lambda m:len(Z[m['left'][0]+'|f']) if m['source'] else 0
arg=sys.argv[sys.argv.index('--')+1]
if '/' in arg:i,n=map(int,arg.split('/'));jobs=sorted(MUS,key=lambda m:-size(m))[i::n]
else:jobs=[m for m in MUS if any(w in m['name'].lower() for w in arg.lower().split(','))]
FLAT=('left external oblique','left internal oblique','left transversus abdominis')
smo=lambda x,w:(np.clip(x/w+.5,0,1)**2*(3-2*np.clip(x/w+.5,0,1)))
unit=lambda x:x/np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1e-9)
IX,JX=[0,0,0,1,1,2],[0,1,2,1,2,2]
def full(x):
    o=np.zeros((len(x),3,3));o[:,IX,JX]=x;o[:,JX,IX]=x;return o
def divide(v,f,m):
    e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);u,i=np.unique(e,axis=0,return_inverse=True);a,b,c=i.reshape(3,-1)+len(v)
    return np.r_[v,v[u].mean(1)],np.concatenate([np.c_[f[:,0],a,c],np.c_[a,f[:,1],b],np.c_[c,b,f[:,2]],np.c_[a,b,c]]),np.tile(m,4)
def decimate(v,f,tris):
    me=bpy.data.meshes.new('d');me.from_pydata(v.tolist(),[],f.tolist());me.update();o=bpy.data.objects.new('d',me);bpy.context.scene.collection.objects.link(o)
    if len(f)>tris:
        m=o.modifiers.new('m','DECIMATE');m.ratio=tris/len(f);m.use_collapse_triangulate=True
    bpy.context.view_layer.update();e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles()
    V=np.array([x.co for x in e.vertices],dtype=float);F=np.array([t.vertices for t in e.loop_triangles],dtype=np.int32);bpy.data.objects.remove(o)
    A=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1);F=F[A>1e-12];u,i=np.unique(F,return_inverse=True);return V[u],i.reshape(-1,3)
def load(m):
    k=m['left'][0]
    if m['source']:v,f,t=weld(Z[k+'|v'],Z[k+'|f'],Z[k+'|m'].astype(float))
    else:
        v,f=surface(k);v,f,t=weld(v,f,np.zeros(len(f)))
    # Coarse sources get finer triangles first, so that smoothing can round them.
    for _ in range(2):
        if len(f)<3000 and np.sqrt(Mesh(v,f).A.sum()/len(f))>.0011:v,f,t=divide(v,f,t)
    return v,f,t
def shape(S,c,rim):
    v=S.v;s=v.copy()
    for _ in range(c['keep']):s=s+S.smooth(v-s,c['shape']) if _ else S.smooth(v,c['shape'])
    # Smoothing pulls thin rims inwards. Give the rim its mean distance back, without the fraying.
    rw=S.smooth(1-S.tov(rim[:,None]),.0015*c['k'])[:,0].clip(0,1)
    for _ in range(2):
        num=S.smooth(np.c_[(v-s)*rw[:,None],rw],c['rim']);s=s+num[:,:3]/np.maximum(num[:,3:],1e-3)*rw[:,None]
    return S.smooth(s,.0008*c['k'],1)
def settings(m,S):
    # Small muscles of the hand, foot and throat need shorter lengths than the back.
    k=float(np.clip(np.sqrt(S.A.sum())*.04/.0035,.2,1));d=CFG['default'];c={**d,**{x:d[x]*k for x in('grain','fill','shape','blend','rim')},'k':k}
    c['tris']=int(np.clip(S.A.sum()*d['density'],d['least'],d['tris'])) if m['source'] else min(1600,len(S.f));return {**c,**CFG.get(m['name'].lower(),{}),**CFG.get(m['left'][0],{})}
def rectus():
    m=next(m for m in MUS if m['name']=='Left rectus abdominis');v,f,t=load(m);S=Mesh(v,f);c=settings(m,S);n=S.vn();big=unit(S.smooth(n,.005));G=np.einsum('fkd,fkc->fcd',S.g,big[f]);return shape(S,c,np.exp(-((G**2).sum((1,2))*(.0035**2)))),f
def run(m):
    t0=time.time();k=m['left'][0];name=m['name'].lower();v,f,ten=load(m);S=Mesh(v,f);c=settings(m,S);K=c['k'];n=S.vn()
    # 1. fibre direction: along the grooves the source has in its surface, normals change least.
    big=unit(S.smooth(n,.005*K));hp=n-big
    G=np.einsum('fkd,fkc->fcd',S.g,hp[f]);T=np.einsum('fci,fcj->fij',G,G);Gb=np.einsum('fkd,fkc->fcd',S.g,big[f]);rim=np.exp(-((Gb**2).sum((1,2))*((.0035*K)**2)))
    e=np.trace(T,axis1=1,axis2=2);T=T/np.sqrt(e+1e-9)[:,None,None]*rim[:,None,None]
    lo,hi,coh=tangent_eig(full(S.smooth(S.tov(T[:,IX,JX]),c['grain'])),big)
    # normalised, coherence-weighted line field, then filled from further away where the grain is weak
    U=np.einsum('ni,nj->nij',hi,hi)*(coh**2)[:,None,None];u=U[:,IX,JX];tot=u+.15*S.smooth(u,c['fill'])+.02*S.smooth(u,.05)
    # 2. shape: remove grain and frayed rims, then give back the slow part of the lost shape
    s=shape(S,c,rim)
    if name in FLAT:
        # The aponeurosis ends at the linea alba: bring its frayed inner edge to a smooth line and tuck it under the strip.
        fr=s[:,2]>.03;ys=np.linspace(.86,1.25,60);xe=np.array([np.percentile(s[fr&(np.abs(s[:,1]-y)<.006),0],2) if (fr&(np.abs(s[:,1]-y)<.006)).sum()>5 else np.nan for y in ys]);ok=np.isfinite(xe);xe=np.interp(ys,ys[ok],xe[ok]);xe=np.convolve(np.pad(xe,3,'edge'),np.ones(7)/7,'valid')
        e0=np.interp(s[:,1],ys,xe);up=np.clip((s[:,1]-.95)/.05,0,1);sh=np.clip(e0-.0045*up,0,.016)*fr;u=np.clip(1-(s[:,0]-e0)/.035,0,1);s[:,0]-=sh*u*u
        s[:,0]=np.where(fr,np.maximum(s[:,0],.005*up),s[:,0]);u=np.clip((.0125-s[:,0])/.006,0,1);s[:,2]-=(.0015+.003*up)*fr*u*u*(3-2*u)
    if 'trapezius' in name or 'latissimus' in name:
        # Both sides end at the spinous processes and meet there; the source leaves a frayed gap.
        ys=np.arange(s[:,1].min(),s[:,1].max(),.006);xe=np.array([np.percentile(s[np.abs(s[:,1]-y)<.006,0],3) if (np.abs(s[:,1]-y)<.006).sum()>5 else np.nan for y in ys]);ok=np.isfinite(xe);xe=np.interp(ys,ys[ok],xe[ok]);xe=np.convolve(np.pad(xe,2,'edge'),np.ones(5)/5,'valid')
        e0=np.interp(s[:,1],ys,xe);near=np.clip((.014-e0)/.005,0,1);u=np.clip(1-(s[:,0]-e0)/.03,0,1);s[:,0]-=(e0+.0008)*near*u*u;s[:,0]=np.maximum(s[:,0],0)
    sheath=np.zeros(len(s));extra=None;fk=f;fi=np.arange(len(f))
    if name in FLAT:
        # Not marked in the source: over the rectus (rectus sheath) and below the line from the navel to the
        # anterior superior iliac spine this muscle is aponeurosis. Border taken from the rectus itself.
        r,rf=rectus();RB=BVHTree.FromPolygons(r.tolist(),rf.tolist());ys=np.linspace(r[:,1].min(),r[:,1].max(),24);xs=np.array([np.percentile(r[np.abs(r[:,1]-y)<.012,0],99.5) for y in ys]);xs=np.convolve(np.pad(xs,2,'edge'),np.ones(5)/5,'valid');xm=np.array([np.percentile(r[np.abs(r[:,1]-y)<.012,0],2) for y in ys])
        hb=Z['Hip bone.l|v'];asis=hb[(hb[:,2]>np.percentile(hb[:,2],70))&(hb[:,1]>np.percentile(hb[:,1],55))];asis=asis[asis[:,2].argmax()]
        side=np.interp(s[:,1],ys,xs)+.012-s[:,0];low=asis[1]+(asis[0]-s[:,0])/asis[0]*.035-s[:,1];front=s[:,2]>.0
        extra=np.maximum(smo(side,.030),smo(low,.030))*front*.7
        # An aponeurosis is a thin sheet: bring its two faces together.
        M=Mesh(s,f);nn=M.vn();B=BVHTree.FromPolygons(s.tolist(),f.tolist());d=np.zeros(len(s));w=S.smooth(extra/.7,.004)[:,0].clip(0,1)
        for i in np.flatnonzero(w>.02):
            h=B.ray_cast(Vector(s[i]-nn[i]*.0002),Vector(-nn[i]),.012)
            if h[0] is not None and h[1].dot(Vector(nn[i]))<-.3:d[i]=max(0,(h[3]-.0006)/2)
        s=s-nn*(M.smooth(d,.0025)[:,0]*w)[:,None]
        # In front of the rectus the sheets lie one on the other, and the rectus stays below them.
        out=Mesh(s,f).vn()[:,2]>0;lay={'left external oblique':(.0019,.0014),'left internal oblique':(.0011,.0006),'left transversus abdominis':(.0004,.0002)}[name];gap=np.where(out,lay[0],lay[1]);over=np.zeros(len(s));inside=np.interp(s[:,1],ys,xs)-s[:,0];before=np.ones(len(s))
        for i in np.flatnonzero((inside>-.02)&(s[:,2]>.0)):
            x=max(min(s[i,0],s[i,0]+inside[i]-.004),np.interp(s[i,1],ys,xm)+.003);h=RB.ray_cast(Vector((x,s[i,1],.3)),Vector((0,0,-1)))
            if h[0] is None:continue
            back=name=='left transversus abdominis' and s[i,2]<h[0].z-.004
            if not back:over[i]=max(0,h[0].z+gap[i]-s[i,2])*smo(inside[i]+.008,.016)
            else:before[i]=0
        up=S.smooth(over,.003)[:,0];s[:,2]+=np.maximum(over,up)
        before=S.smooth(before,.002)[:,0] if name=='left transversus abdominis' else 1.
        # Share of the layer that covers the rectus. The site hides it with the connective tissue; the cut runs along .5.
        # The deeper layers end further out, so that their edges stay under the outer one.
        cut={'left external oblique':-.0015,'left internal oblique':.020,'left transversus abdominis':.024}[name];sheath=np.clip(.5+(np.interp(s[:,1],ys,xs)+cut-s[:,0])/.024,0,1)*(s[:,2]>.0)*(s[:,1]>r[:,1].min()-.004)*before
        # The two faces of the aponeurosis are less than a millimetre apart and would cross: its inner face goes.
        fi=np.flatnonzero(~((w[f].mean(1)>.5)&(Mesh(s,f).n[:,2]<0)&(s[f][:,:,2].mean(1)>.0)&~((name=='left transversus abdominis')&(inside[f].mean(1)>0))));fk=f[fi]
    if any(w in name for w in CFG['sheets']) and m['source']:
        # Where a sheet is thinner than two millimetres its two faces would cross in the smaller mesh and show as stains. The inner one goes.
        M=Mesh(s,f);mid=s[f].mean(1);inner=(M.n*unit((mid-[0,0,-.02])*[1,0,1])).sum(1)<0;B=BVHTree.FromPolygons(s.tolist(),f.tolist());thin=np.zeros(len(f))
        for i in np.flatnonzero(inner):
            h=B.ray_cast(Vector(mid[i]-M.n[i]*2e-5),Vector(-M.n[i]),.006)
            thin[i]=h[0] is not None and h[1].dot(Vector(M.n[i]))<-.2 and h[3]<CFG['thin']
        area=M.smooth(M.tov(np.c_[thin,inner]),.003);keep=np.ones(len(f),bool);keep[inner]=(area[:,0]/np.maximum(area[:,1],1e-3))[f[inner]].mean(1)<.4
        # Small leftovers of the inner face go too.
        at=np.flatnonzero(inner&keep);root=np.arange(len(s))
        while len(at):
            low=root[f[at]].min(1);new=root.copy();np.minimum.at(new,f[at].ravel(),np.repeat(low,3))
            if (new==root).all():break
            root=new
        if len(at):own=root[f[at,0]];size_=np.bincount(own,M.A[at],len(s));keep[at[size_[own]<CFG['island']]]=False
        fk=fk[keep[fi]]
    dev=np.linalg.norm(s-v,axis=1)*1000
    tv=S.smooth(S.tov(ten[:,None])[:,0],c['blend'])[:,0] if extra is None else S.smooth(extra,.004)[:,0]
    V,F=decimate(s,fk,c['tris']);bv=BVHTree.FromPolygons(s.tolist(),fk.tolist());pos=[];tri=[]
    for p in V:
        h=bv.find_nearest(p);pos.append(h[0]);tri.append(h[2])
    tri=np.array(tri);pos=np.array(pos);w=np.linalg.norm(s[fk[tri]]-pos[:,None],axis=2);w=1/(w+1e-5);w/=w.sum(1,keepdims=True);pick=lambda a:(a[fk[tri]]*w.reshape(w.shape+(1,)*(a.ndim-1))).sum(1)
    D=Mesh(V,F);tt=pick(tot);td=pick(tv);q=np.zeros_like(V);lo=np.zeros((len(F),3))
    even=np.average(coh,weights=S.m);fit='coh %.2f no fibres'%even
    # The muscles of expression end in the skin, not in a tendon: the pale end that the source marks there stays faint.
    if k.startswith('ZA-face-') and any(w in name for w in CFG['skin']):td=td*.3
    if 'tendon' in c:td=np.full(len(V),c['tendon'])
    # Where the grooves do not agree on a direction there are no fibres: nothing is made up.
    if m['source'] and (even>=.5 or c.get('fibres')) and not c.get('plain'):
        # 3. a coordinate that is constant along the fibres: noise read through it becomes fibres
        lo,hi,fc=tangent_eig(full(tt[F].mean(1)),D.n);eps=.04
        gd=np.einsum('fik,fk->fi',D.g,lo);gc=np.einsum('fik,fk->fi',D.g,hi);W=(np.einsum('fi,fj->fij',gd,gd)+eps*np.einsum('fi,fj->fij',gc,gc))*D.A[:,None,None];M=Sp(len(V),F,W)
        b=np.stack([np.bincount(F.ravel(),(eps*D.A[:,None]*gc*hi[:,d:d+1]).ravel(),len(V)) for d in range(3)],1);r=.1*D.m[:,None]
        q=cg(lambda y:M(y)+r*y,b+r*V,V.copy(),M.d[:,None]+r,1e-5,2500)
        J=np.einsum('fkd,fkc->fcd',D.g,q[F]);al,ac,_=tangent_eig(np.einsum('fci,fcj->fij',J,J),D.n);ang=np.degrees(np.arccos(np.clip(np.abs((al*lo).sum(1)),0,1)));fit='coh %.2f fit %.0f/%.0f°'%(even,np.average(ang,weights=D.A),np.percentile(ang,90))
    np.savez(SP+'out/'+k+'.npz',v=V,f=F,n=D.vn(),q=q,t=td,s=pick(sheath),lo=lo)
    print('P %-44s %-8s k %.2f tris %5d>%5d %s move %.1f/%.1fmm ten %.2f %.0fs'%(name,k,K,len(f),len(F),fit,np.median(dev),np.percentile(dev,95),(D.A*td[F].mean(1)).sum()/D.A.sum(),time.time()-t0),flush=True)
for m in jobs:run(m)
