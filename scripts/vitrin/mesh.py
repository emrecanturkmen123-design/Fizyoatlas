# Smoothing, gradients and directions on triangle meshes, with numpy only.
import numpy as np
def fgeo(v,f):
    e=np.stack([v[f[:,2]]-v[f[:,1]],v[f[:,0]]-v[f[:,2]],v[f[:,1]]-v[f[:,0]]],1);N=np.cross(e[:,2],-e[:,1]);A2=np.maximum(np.linalg.norm(N,axis=1),1e-10);n=N/A2[:,None]
    g=np.cross(n[:,None,:],e)/A2[:,None,None] # gradient of each corner's hat function
    return n,A2/2,g
class Sp:
    def __init__(s,n,f,K):
        s.n=n;s.i=np.repeat(f,3,1).ravel();s.j=np.tile(f,(1,3)).ravel()
        k=s.i.astype(np.int64)*n+s.j;u,inv=np.unique(k,return_inverse=True);s.i=(u//n).astype(np.int32);s.j=(u%n).astype(np.int32);s.k=np.bincount(inv,K.ravel());s.start=np.flatnonzero(np.r_[True,s.i[1:]!=s.i[:-1]]);s.rows=s.i[s.start];d=s.i==s.j;s.d=np.bincount(s.i[d],s.k[d],n)
    def __call__(s,x):
        o=np.zeros_like(x);o[s.rows]=np.add.reduceat(s.k[:,None]*x[s.j],s.start,axis=0);return o
def cg(A,b,x,D,tol=1e-6,it=800):
    r=b-A(x);z=r/D;p=z.copy();rz=(r*z).sum(0);r0=np.maximum((b*b/D).sum(0),1e-30)
    for _ in range(it):
        q=A(p);a=rz/np.maximum((p*q).sum(0),1e-30);x=x+a*p;r=r-a*q;z=r/D;n=(r*z).sum(0)
        if (n/r0).max()<tol*tol:break
        p=z+n/np.maximum(rz,1e-30)*p;rz=n
    return x
class Mesh:
    def __init__(s,v,f):
        s.v,s.f=v,f;s.n,s.A,s.g=fgeo(v,f);N=len(v);s.m=np.maximum(sum(np.bincount(f[:,k],s.A/3,N) for k in range(3)),1e-12)
        K=np.einsum('fik,fjk->fij',s.g,s.g)*s.A[:,None,None];off=~np.eye(3,dtype=bool);K[:,off]=np.minimum(K[:,off],0) # obtuse corners must not amplify
        K[:,range(3),range(3)]=-(K.sum(2)-np.einsum('fii->fi',K));s.L=Sp(N,f,K)
    def smooth(s,x,sigma,steps=2):
        x=x if x.ndim>1 else x[:,None];t=sigma*sigma/2/steps
        for _ in range(steps):x=cg(lambda y:s.m[:,None]*y+t*s.L(y),s.m[:,None]*x,x,(s.m+t*s.L.d)[:,None])
        return x
    def vn(s):
        v,f=s.v,s.f;o=np.zeros_like(v)
        for k in range(3):
            a=v[f[:,(k+1)%3]]-v[f[:,k]];b=v[f[:,(k+2)%3]]-v[f[:,k]];c=(a*b).sum(1)/np.maximum(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1),1e-14);w=np.arccos(np.clip(c,-1,1))
            for d in range(3):o[:,d]+=np.bincount(f[:,k],w*s.n[:,d],len(v))
        return o/np.maximum(np.linalg.norm(o,axis=1,keepdims=True),1e-12)
    def tov(s,x):
        return np.stack([sum(np.bincount(s.f[:,k],x[:,c]*s.A/3,len(s.v)) for k in range(3)) for c in range(x.shape[1])],1)/s.m[:,None]
def weld(v,f,m):
    k=np.round(v*1e6).astype(np.int64);_,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();f=inv[f];ok=(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,2]!=f[:,0])
    # The source has loose flakes: one triangle seen from both sides, without a direction of its own.
    _,w,c=np.unique(np.sort(f,1),axis=0,return_inverse=True,return_counts=True);ok&=c[w.ravel()]==1;v=v[i];u,f=np.unique(f[ok],return_inverse=True);return v[u],f.reshape(-1,3),m[ok]
def tangent_eig(T,n):
    """Smaller-eigenvalue direction of a symmetric tensor in the plane of n, with coherence."""
    h=np.where(np.abs(n[:,:1])<.8,[[1.,0,0]],[[0,1.,0]]);a=np.cross(n,h);a/=np.maximum(np.linalg.norm(a,axis=1,keepdims=True),1e-12);b=np.cross(n,a)
    q=lambda x,y:np.einsum('ni,nij,nj->n',x,T,y);p,r,s=q(a,a),q(a,b),q(b,b);th=.5*np.arctan2(2*r,p-s);hi=a*np.cos(th)[:,None]+b*np.sin(th)[:,None];lo=np.cross(n,hi);l=np.hypot(p-s,2*r);return lo,hi,l/np.maximum(p+s,1e-30)
