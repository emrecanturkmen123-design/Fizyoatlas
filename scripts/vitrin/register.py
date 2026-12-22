# Step 2: moves the source onto the site's model. Bones first, one by one; then the muscles both models share steer the space between.
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';ROOT=os.path.join(HERE,'../../public');SP=os.environ['VITRIN_WORK'].rstrip('/')+'/';sys.path.insert(0,HERE)
import numpy as np,json,re,time
from mathutils.kdtree import KDTree
from mesh import Mesh,weld
from site_model import SITE,surface

t0=time.time();Z=np.load(SP+'source.npz');MUS=json.load(open(HERE+'muscles.json'));by={p['name'].lower():p for p in SITE['parts'] if p['system']=='skeletal'}
def tree(v):
    t=KDTree(len(v));[t.insert(x,i) for i,x in enumerate(v)];t.balance();return t
def similarity(x,y):
    mx,my=x.mean(0),y.mean(0);u,s,vt=np.linalg.svd((y-my).T@(x-mx));d=np.diag([1,1,np.sign(np.linalg.det(u@vt))]);r=u@d@vt;k=np.clip((s*np.diag(d)).sum()/((x-mx)**2).sum(),.85,1.18);return lambda p:(p-mx)@r.T*k+my
def tps(x,y,smooth):
    n=len(x);K=np.linalg.norm(x[:,None]-x[None],axis=2);P=np.c_[np.ones(n),x];M=np.block([[-K+smooth*np.eye(n),P],[P.T,np.zeros((4,4))]]);c=np.linalg.solve(M,np.r_[y-x,np.zeros((4,3))]);x2=(x*x).sum(1)
    def move(v):
        o=[]
        for p in np.array_split(v,max(1,len(v)//3000)):o.append(p-np.sqrt(np.maximum((p*p).sum(1)[:,None]+x2-2*p@x.T,0))@c[:n]+np.c_[np.ones(len(p)),p]@c[n:])
        return np.concatenate(o)
    return move
# Muscles that import-face-muscles.py laid on the site's own bones stay exactly there, and they do not steer the others.
PLACED=[m for m in MUS if m.get('placed')];MUS=[m for m in MUS if not m.get('placed')]
rng=np.random.default_rng(7);A=[];B=[];fit={}
for s,t in json.load(open(HERE+'bones.json')).items():
    v=Z[s+'|v'];w=surface(by[t.lower()]['id'])[0];smp=v[rng.choice(len(v),min(400,len(v)),replace=False)];tr=tree(w);best=None
    # Two starts: by the middle of the points and by the middle of the box. Point density differs between the models.
    for c in(w.mean(0)-v.mean(0),(w.min(0)+w.max(0)-v.min(0)-v.max(0))/2):
        move=lambda p,c=c:p+c
        for _ in range(60):
            q=move(smp);move=similarity(smp,np.array([tr.find(x)[0] for x in q]))
        q=move(smp);e=np.median([tr.find(x)[2] for x in q])*1000
        if best is None or e<best[0]:best=(e,q)
    fit[s],q=best
    n=24 if re.match('Hip|Scap|Clav|Hum|Fem|Occ|Uln|Rad|Tib|Fib|Mand|Temp|Sph|Max',s) else 4 if 'phalanx' in s else 6
    keep=np.unique(np.concatenate([smp.argmin(0),smp.argmax(0),rng.choice(len(smp),n,replace=False)]));A.append(smp[keep]);B.append(q[keep])
A=np.concatenate(A);B=np.concatenate(B);print('anchors',len(A),'bone fit mm worst',sorted(((round(x,2),k) for k,x in fit.items()),reverse=True)[:12])
w1=tps(A,B,.02);print('bones',round(time.time()-t0))
# One source object can hold several atlas muscles: give each loose piece to the atlas muscle it lies on.
def pieces(f,n):
    r=np.arange(n)
    while True:
        m=r[f].min(1);q=r.copy()
        for k in range(3):np.minimum.at(q,f[:,k],m)
        q=q[q]
        if (q==r).all():return r
        r=q
def spread(v,f,k=6):
    t=v[f];e=[t.mean(1),v];w=np.random.default_rng(1).random((k,3));w/=w.sum(1,keepdims=True)
    for c in w:e.append((t*c[None,:,None]).sum(1))
    return np.concatenate(e)
targets={m['left'][0]:tree(spread(*surface(m['left'][0]))) for m in MUS if m['source']};SRC={}
for m in MUS:
    if not m['source']:continue
    k=m['left'][0]
    # A muscle can be in several objects of the source, such as a belly and its tendons.
    v,f,t=[],[],[]
    for name in m['source'] if isinstance(m['source'],list) else [m['source']]:f.append(Z[name+'|f']+sum(map(len,v)));v.append(Z[name+'|v']);t.append(Z[name+'|m'] if not name.startswith('Tendon') else np.ones(len(f[-1]),bool))
    v,f,t=map(np.concatenate,(v,f,t))
    if m.get('pick'):
        key=np.unique(np.round(v*1e6).astype(np.int64),axis=0,return_inverse=True)[1].ravel();r=pieces(key[f],key.max()+1)[key[f[:,0]]];rivals=[x['left'][0] for x in MUS if x['source']==m['source']];w=w1(v);keep=np.zeros(len(f),bool)
        for c in np.unique(r):
            vs=w[np.unique(f[r==c])];d=[np.median([targets[x].find(p)[2] for p in vs[::max(1,len(vs)//60)]]) for x in rivals]
            if rivals[int(np.argmin(d))]==k:keep|=r==c
        f=f[keep];t=t[keep];print('pieces',m['name'],len(np.unique(r[keep])),'of',len(np.unique(r)))
        if not len(f):raise SystemExit('nothing left for '+m['name'])
        u,i=np.unique(f,return_inverse=True);v=v[u];f=i.reshape(-1,3)
    SRC[k]=(v,f,t)
def report(warp):
    r={}
    for k,(v,_,_) in SRC.items():
        d=np.array([targets[k].find(x)[2] for x in warp(v[::max(1,len(v)//400)])])*1000;r[k]=(np.median(d),np.percentile(d,90))
    return r
# These differ in shape between the two models, so they only follow.
FREE=('rectus abd','latissimus','internal oblique','transversus','intercostal','diaphragm')
r1=report(w1);As,Bs=[A],[B];name={m['left'][0]:m['name'].lower() for m in MUS}
for it in range(3):
    ww=tps(np.concatenate(As),np.concatenate(Bs),.02);As,Bs=[A],[B]
    for k,(v,f,_) in SRC.items():
        if any(w in name[k] for w in FREE):continue
        s=v[np.random.default_rng(3).choice(len(v),min(len(v),30 if len(v)>1200 else 14),replace=False)];q=ww(s);h=[targets[k].find(x) for x in q];ok=np.array([x[2]<.012 for x in h]);y=np.array([x[0] for x in h])
        for sg in(1,-1):As.append((s*[sg,1,1])[ok]);Bs.append((y*[sg,1,1])[ok])
w2=tps(np.concatenate(As),np.concatenate(Bs),.05);r2=report(w2);print('muscles',sum(map(len,As)),round(time.time()-t0))
out={}
for k,(v,f,t) in SRC.items():
    v=w2(v);r3=''
    if r2[k][1]>4.5 and not any(w in name[k] for w in FREE if w!='latissimus'):
        # Still off: let the muscle lean towards its atlas counterpart, slowly varying along its surface so that its own form stays.
        V,F,_=weld(v,f,t.astype(float));M=Mesh(V,F);W=V.copy()
        for _ in range(4):
            h=np.array([targets[k].find(x)[0] for x in W])-W;h*=np.minimum(1,.012/np.maximum(np.linalg.norm(h,axis=1,keepdims=True),1e-9));W=W+M.smooth(h,.012)
        tr=tree(V);v=v+(W-V)[[tr.find(x)[1] for x in v]];d=np.array([targets[k].find(x)[2] for x in v[::max(1,len(v)//400)]])*1000;r3='  own lean %.1f/%.1f'%(np.median(d),np.percentile(d,90))
    # Ends that stop short of the atlas muscle grow to its length: the parts of the atlas surface that nothing lies on pull them.
    goal=spread(*surface(k),1);goal=goal[np.random.default_rng(5).choice(len(goal),min(1500,len(goal)),replace=False)];short=lambda V:(lambda tr:np.array([tr.find(p)[2] for p in goal]))(tree(V))
    V,F,_=weld(v,f,t.astype(float));M=Mesh(V,F);before=np.percentile(short(V),90)*1000
    if before>6 and not any(w in name[k] for w in FREE if w!='latissimus'):
        W=V.copy()
        for _ in range(8):
            tr=tree(W);pull=np.zeros_like(W);hit=np.zeros((len(W),1))
            for p in goal:
                _,i,d=tr.find(p)
                if .004<d<.045:pull[i]+=p-W[i];hit[i]+=1
            pull/=np.maximum(hit,1);hit=(hit>0).astype(float)*M.m.mean()/M.m[:,None];step=M.smooth(pull*hit,.012)/(M.smooth(hit,.012)+.02);step*=np.minimum(1,.004/np.maximum(np.linalg.norm(step,axis=1,keepdims=True),1e-9));W=W+step
            h=np.array([targets[k].find(x)[0] for x in W])-W;h*=np.minimum(1,.006/np.maximum(np.linalg.norm(h,axis=1,keepdims=True),1e-9));W=W+M.smooth(h,.012)
        after=np.percentile(short(W),90)*1000
        if after<before:tr=tree(V);v=v+(W-V)[[tr.find(x)[1] for x in v]];d=np.array([targets[k].find(x)[2] for x in v[::max(1,len(v)//400)]])*1000;print('  ends %-40s %.1f -> %.1f mm, own %.1f/%.1f'%(name[k],before,after,np.median(d),np.percentile(d,90)))
    if r2[k][1]>4:print('%-46s %-8s bones %.1f/%.1f  +muscles %.1f/%.1f mm%s'%(name[k],k,*r1[k],*r2[k],r3))
    out[k+'|v']=v;out[k+'|f']=f;out[k+'|m']=t
def placed(m):
    k=m['left'][0];v,f=surface(k);c=v[f].mean(1);V,F,t=(Z[m['source']+'|'+x] for x in 'vfm');how=json.load(open(ROOT+'/models/'+('foot-interossei' if '-foot-' in k else 'face-muscles')+'-source.json'))['transform'];how=how.get('left',how);base=json.load(open(ROOT+'/models/supplement-source.json'))['transform']
    # The tendon marks of the source, triangle by triangle.
    q=(V-np.array(base['translation']))/base['scale'];q=how['scale']*q@np.array(how['rotation']).T+np.array(how['translation']);tr=tree(q[F].mean(1));h=[tr.find(x) for x in c];assert max(x[2] for x in h)<1e-5,m['name'];return v,f,t[[x[1] for x in h]]
for m in PLACED:
    k=m['left'][0];out[k+'|v'],out[k+'|f'],out[k+'|m']=placed(m)
print('placed',len(PLACED))
for b in('Hip bone.l',):out[b+'|v']=w2(Z[b+'|v'])
np.savez(SP+'registered.npz',**out);print('T',round(time.time()-t0))
