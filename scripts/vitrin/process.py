# Step 3, per muscle: smooth shape, fibre direction from the grooves of the source, tendon share, fewer triangles.
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';ROOT=os.path.join(HERE,'../../public');SP=os.environ['VITRIN_WORK'].rstrip('/')+'/';sys.path.insert(0,HERE)
import sys,json,time,numpy as np,bpy
from mesh import *
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
Z=np.load(SP+'registered.npz');MUS=json.load(open(HERE+'muscles.json'));CFG=json.load(open(HERE+'settings.json'))
i,n=map(int,sys.argv[sys.argv.index('--')+1].split('/'));jobs=sorted(MUS,key=lambda k:-len(Z[MUS[k]+'.l|f']))[i::n]
def decimate(v,f,tris):
    me=bpy.data.meshes.new('d');me.from_pydata(v.tolist(),[],f.tolist());me.update();o=bpy.data.objects.new('d',me);bpy.context.scene.collection.objects.link(o)
    if len(f)>tris:
        m=o.modifiers.new('m','DECIMATE');m.ratio=tris/len(f);m.use_collapse_triangulate=True
    bpy.context.view_layer.update();e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles()
    V=np.array([x.co for x in e.vertices],dtype=float);F=np.array([t.vertices for t in e.loop_triangles],dtype=np.int32);bpy.data.objects.remove(o);return V,F
for k in jobs:
    t0=time.time();z=MUS[k]+'.l';c={**CFG['default'],**CFG.get(k,{})}
    v,f,ten=weld(Z[z+'|v'],Z[z+'|f'],Z[z+'|m'].astype(float));S=Mesh(v,f);n=S.vn()
    # 1. fibre direction: along the grooves the source has in its surface, normals change least.
    big=S.smooth(n,.005);big/=np.maximum(np.linalg.norm(big,axis=1,keepdims=True),1e-9);hp=n-big
    G=np.einsum('fkd,fkc->fcd',S.g,hp[f]);T=np.einsum('fci,fcj->fij',G,G);Gb=np.einsum('fkd,fkc->fcd',S.g,big[f]);rim=np.exp(-((Gb**2).sum((1,2))*(.0035**2)))
    e=np.trace(T,axis1=1,axis2=2);T=T/np.sqrt(e+1e-9)[:,None,None]*rim[:,None,None]
    ix=[0,0,0,1,1,2];jx=[0,1,2,1,2,2];X=S.tov(T[:,ix,jx])
    def full(x):
        o=np.zeros((len(x),3,3));o[:,ix,jx]=x;o[:,jx,ix]=x;return o
    x7=S.smooth(X,c['grain']);lo,hi,coh=tangent_eig(full(x7),big)
    # normalised, coherence-weighted line field, then filled from further away where the grain is weak
    U=np.einsum('ni,nj->nij',hi,hi)*(coh**2)[:,None,None];u=U[:,ix,jx];tot=u+.15*S.smooth(u,c['fill'])+.02*S.smooth(u,.05)
    # 2. shape: remove grain and frayed rims, then give back the slow part of the lost shape
    s=v.copy()
    for _ in range(c['keep']):s=s+S.smooth(v-s,c['shape']) if _ else S.smooth(v,c['shape'])
    # Smoothing pulls thin rims inwards. Give the rim its mean distance back, without the fraying.
    rw=S.smooth(1-S.tov(rim[:,None]),.0015)[:,0].clip(0,1)
    for _ in range(2):
        num=S.smooth(np.c_[(v-s)*rw[:,None],rw],c['rim']);s=s+num[:,:3]/np.maximum(num[:,3:],1e-3)*rw[:,None]
    s=S.smooth(s,.0008,1)
    if k in('left external oblique','left internal oblique','left transversus abdominis'):
        # The aponeurosis ends at the linea alba: bring its frayed inner edge to a smooth line and tuck it under the strip.
        fr=s[:,2]>.03;ys=np.linspace(.86,1.25,60);xe=np.array([np.percentile(s[fr&(np.abs(s[:,1]-y)<.006),0],2) if (fr&(np.abs(s[:,1]-y)<.006)).sum()>5 else np.nan for y in ys]);ok=np.isfinite(xe);xe=np.interp(ys,ys[ok],xe[ok]);xe=np.convolve(np.pad(xe,3,'edge'),np.ones(7)/7,'valid')
        e0=np.interp(s[:,1],ys,xe);up=np.clip((s[:,1]-.95)/.05,0,1);sh=np.clip(e0-.0045*up,0,.016)*fr;u=np.clip(1-(s[:,0]-e0)/.035,0,1);s[:,0]-=sh*u*u
        s[:,0]=np.where(fr,np.maximum(s[:,0],.005*up),s[:,0]);u=np.clip((.0125-s[:,0])/.006,0,1);s[:,2]-=(.0015+.003*up)*fr*u*u*(3-2*u)
        print('inner edge mm',(xe[::6]*1000).round(1))
    if 'trapezius' in k or 'latissimus' in k:
        # Both sides end at the spinous processes and meet there; the source leaves a frayed gap.
        ys=np.arange(s[:,1].min(),s[:,1].max(),.006);xe=np.array([np.percentile(s[np.abs(s[:,1]-y)<.006,0],3) if (np.abs(s[:,1]-y)<.006).sum()>5 else np.nan for y in ys]);ok=np.isfinite(xe);xe=np.interp(ys,ys[ok],xe[ok]);xe=np.convolve(np.pad(xe,2,'edge'),np.ones(5)/5,'valid')
        e0=np.interp(s[:,1],ys,xe);near=np.clip((.014-e0)/.005,0,1);u=np.clip(1-(s[:,0]-e0)/.03,0,1);s[:,0]-=(e0+.0008)*near*u*u;s[:,0]=np.maximum(s[:,0],0)
        print('midline',k,(xe[::8]*1000).round(1))
    dev=np.linalg.norm(s-v,axis=1)*1000
    if k in('left external oblique','left internal oblique','left transversus abdominis'):
        # Not marked in the source: over the rectus (rectus sheath) and below the line from the navel to the
        # anterior superior iliac spine this muscle is aponeurosis. Border taken from the rectus itself.
        r=Z['Rectus abdominis muscle.l|v'];ys=np.linspace(r[:,1].min(),r[:,1].max(),24);xs=np.array([r[np.abs(r[:,1]-y)<.012,0].max() for y in ys])
        hb=Z['Hip bone.l|v'];asis=hb[(hb[:,2]>np.percentile(hb[:,2],70))&(hb[:,1]>np.percentile(hb[:,1],55))];asis=asis[asis[:,2].argmax()];nav=asis[1]+.035
        print('asis',asis.round(3),'rectus edge',xs[::6].round(3))
        side=(np.interp(s[:,1],ys,xs)+.012-s[:,0]);low=(asis[1]+(asis[0]-s[:,0])/asis[0]*.035-s[:,1])
        smo=lambda x,w:(np.clip(x/w+.5,0,1)**2*(3-2*np.clip(x/w+.5,0,1)));front=s[:,2]>.0
        ap=np.maximum(smo(side,.030),smo(low,.030))*front*.7
        ten=ten*0;extra=ap
    else:extra=None
    tv=S.tov(ten[:,None])[:,0];tv=S.smooth(tv,c['blend'])[:,0];tv=tv if extra is None else S.smooth(extra,.004)[:,0]
    V,F=decimate(s,f,c['tris']);bv=BVHTree.FromPolygons(s.tolist(),f.tolist())
    pos=[];tri=[]
    for p in V:
        h=bv.find_nearest(p);pos.append(h[0]);tri.append(h[2])
    tri=np.array(tri);pos=np.array(pos);w=np.linalg.norm(s[f[tri]]-pos[:,None],axis=2);w=1/(w+1e-5);w/=w.sum(1,keepdims=True);pick=lambda a:(a[f[tri]]*w.reshape(w.shape+(1,)*(a.ndim-1))).sum(1)
    D=Mesh(V,F);tt=pick(tot);td=pick(tv)
    # 3. a coordinate that is constant along the fibres: noise read through it becomes fibres
    ft=full(tt[F].mean(1));lo,hi,fc=tangent_eig(ft,D.n);eps=.04
    gd=np.einsum('fik,fk->fi',D.g,lo);gc=np.einsum('fik,fk->fi',D.g,hi);K=(np.einsum('fi,fj->fij',gd,gd)+eps*np.einsum('fi,fj->fij',gc,gc))*D.A[:,None,None];M=Sp(len(V),F,K)
    b=np.stack([np.bincount(F.ravel(),(eps*D.A[:,None]*gc*hi[:,d:d+1]).ravel(),len(V)) for d in range(3)],1);r=1e-4*D.m[:,None]/1e-4*1e-1
    q=cg(lambda y:M(y)+r*y,b+r*V,V.copy(),M.d[:,None]+r,1e-5,2500)
    J=np.einsum('fkd,fkc->fcd',D.g,q[F]);al,ac,_=tangent_eig(np.einsum('fci,fcj->fij',J,J),D.n);ang=np.degrees(np.arccos(np.clip(np.abs((al*lo).sum(1)),0,1)))
    mean=(D.A[:,None,None]*np.einsum('fi,fj->fij',lo,lo)).sum(0)
    np.savez(SP+'out/'+k.replace(' ','_')+'.npz',v=V,f=F,n=D.vn(),q=q,t=td,lo=lo)
    print('P %-42s tris %5d>%5d coh %.2f fit %.0f/%.0f° move %.1f/%.1fmm ten %.2f %.0fs'%(k,len(f),len(F),np.average(coh,weights=S.m),np.average(ang,weights=D.A),np.percentile(ang,90),np.median(dev),np.percentile(dev,95),(D.A*td[F].mean(1)).sum()/D.A.sum(),time.time()-t0),flush=True)
