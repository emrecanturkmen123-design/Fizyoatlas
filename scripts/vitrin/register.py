# Step 2: moves the source onto the site's model. Bones first, one by one; then the muscles both models share steer the space between.
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';ROOT=os.path.join(HERE,'../../public');SP=os.environ['VITRIN_WORK'].rstrip('/')+'/';sys.path.insert(0,HERE)
import numpy as np,json,re,time
from mathutils.kdtree import KDTree

R=ROOT
a=json.load(open(R+'/models/atlas.json'));by={p['name'].lower():p for p in a['parts']};cache={}
def site(name):
    p=by[name.lower()];b=cache.setdefault(p['chunk'],open(R+a['chunks'][p['chunk']]['url'],'rb').read())
    return np.frombuffer(b,'<f4',p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float),np.frombuffer(b,'<u4',p['indexCount'],p['indices']).reshape(-1,3)
Z=np.load(SP+'source.npz');MUS=json.load(open(HERE+'muscles.json'))
def tree(v):
    t=KDTree(len(v));[t.insert(x,i) for i,x in enumerate(v)];t.balance();return t
def similarity(x,y):
    mx,my=x.mean(0),y.mean(0);u,s,vt=np.linalg.svd((y-my).T@(x-mx));d=np.diag([1,1,np.sign(np.linalg.det(u@vt))]);r=u@d@vt;k=(s*np.diag(d)).sum()/((x-mx)**2).sum();return lambda p:(p-mx)@r.T*k+my
ORD=['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth','Eleventh','Twelfth']
pairs={f'Vertebra {r}{i+1}':f'{ORD[i]} {w} vertebra' for r,w,k in [('C','cervical',range(2,7)),('T','thoracic',range(12)),('L','lumbar',range(5))] for i in k}
pairs|={'Sacrum':'Sacrum','Body of sternum':'Body of sternum'}
for s,w in(('l','Left'),('r','Right')):
    for b,n in(('Hip bone','hip bone'),('Scapula','scapula'),('Clavicle','clavicle'),('Humerus','humerus'),('Ulna','ulna'),('Radius','radius'),('Femur','femur')):pairs[f'{b}.{s}']=f'{w} {n}'
    for o in ORD:pairs[f'{o} rib.{s}']=f'{w} {o.lower()} rib'
pairs['Occipital bone']='Occipital bone'
miss=[(k,v) for k,v in pairs.items() if k+'|v' not in Z or v.lower() not in by];print('MISS',miss)
rng=np.random.default_rng(7);A=[];B=[];fit={}
t0=time.time()
for s,t in pairs.items():
    if (s,t) in miss:continue
    v=Z[s+'|v'];w=site(t)[0];smp=v[rng.choice(len(v),min(400,len(v)),replace=False)];tr=tree(w);c=w.mean(0)-v.mean(0);move=lambda p,c=c:p+c
    for _ in range(30):
        q=move(smp);move=similarity(smp,np.array([tr.find(x)[0] for x in q]))
    q=move(smp);fit[s]=np.median([tr.find(x)[2] for x in q])*1000
    n=24 if re.match('Hip|Scap|Clav|Hum|Fem|Occ|Uln|Rad',s) else 6
    keep=np.unique(np.concatenate([smp.argmin(0),smp.argmax(0),rng.choice(len(smp),n,replace=False)]));A.append(smp[keep]);B.append(q[keep])
A=np.concatenate(A);B=np.concatenate(B);print('anchors',len(A),'bone fit mm worst',sorted(((round(x,2),k) for k,x in fit.items()),reverse=True)[:6])
def tps(x,y,smooth):
    n=len(x);K=np.linalg.norm(x[:,None]-x[None],axis=2);P=np.c_[np.ones(n),x];M=np.block([[-K+smooth*np.eye(n),P],[P.T,np.zeros((4,4))]]);c=np.linalg.solve(M,np.r_[y-x,np.zeros((4,3))])
    return lambda v:np.concatenate([p-np.linalg.norm(p[:,None]-x[None],axis=2)@c[:n]+np.c_[np.ones(len(p)),p]@c[n:] for p in np.array_split(v,max(1,len(v)//2000))])
def surf(name,k=6):
    v,f=site(name);t=v[f];e=[t.mean(1),v];w=np.random.default_rng(1).random((k,3));w/=w.sum(1,keepdims=True)
    for c in w:e.append((t*c[None,:,None]).sum(1))
    return np.concatenate(e)
targets={k:tree(surf(k)) for k in MUS}
def report(warp):
    r={}
    for k,z in MUS.items():
        v=warp(Z[z+'.l|v']);v=v[::max(1,len(v)//500)];d=np.array([targets[k].find(x)[2] for x in v])*1000;r[k]=(np.median(d),np.percentile(d,90))
    return r
w1=tps(A,B,.02);r1=report(w1)
# muscles steer the space between the bones: both models descend from the same BodyParts3D muscles.
As,Bs=[A],[B]
for it in range(3):
    ww=tps(np.concatenate(As),np.concatenate(Bs),.02);As,Bs=[A],[B]
    for k,z in MUS.items():
        if any(w in k for w in('rectus abd','latissimus','internal oblique','transversus')):continue
        for sg in(1,-1):
            v=Z[z+'.l|v'];s=v[np.random.default_rng(3).choice(len(v),30,replace=False)];q=ww(s);h=[targets[k].find(x) for x in q];ok=np.array([x[2]<.012 for x in h]);y=np.array([x[0] for x in h])
            As.append((s*[sg,1,1])[ok]);Bs.append((y*[sg,1,1])[ok])
w2=tps(np.concatenate(As),np.concatenate(Bs),.05);r2=report(w2)
for k in MUS:print('%-46s bones %.1f/%.1f  +muscles %.1f/%.1f mm'%(k,*r1[k],*r2[k]))
out={}
for n in Z.files:
    if n.endswith('|v'):out[n]=w2(Z[n])
    else:out[n]=Z[n]
np.savez(SP+'registered.npz',**out);print('T',round(time.time()-t0))
