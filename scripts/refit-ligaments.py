"""Redraw the shoulder ligaments and the plantar aponeurosis as bands that lie on the bones of the atlas.
blender --background --factory-startup --disable-autoexec --python scripts/refit-ligaments.py -- shoulder|ankle [--dry] [--preview FILE.npz]
Run it after import-ligaments.py. The Z-Anatomy ligaments are flat strips of a few faces (the coracoacromial ligament is one
square), so their ends hung in the air. The course and the bones each band joins still follow Z-Anatomy; both end lines are put on the
bone surface, the band is drawn tight over the bones between them, thins out into the bone and carries shallow fibre grooves.
"""
import bpy,numpy as np,json,sys,hashlib
from pathlib import Path
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parents[1];out=root/'public/models';args=sys.argv[sys.argv.index('--')+1:];group=args[0];dry='--dry' in args
a=json.loads((out/'atlas.json').read_text());byname={p['name'].lower():p for p in a['parts']};cache={}
def raw(p):return cache.setdefault(p['chunk'],(root/'public'/a['chunks'][p['chunk']]['url'].lstrip('/')).read_bytes())
def site(p):
 b=raw(p);return np.frombuffer(b,'<f4',p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float),np.frombuffer(b,'<u4',p['indexCount'],p['indices']).reshape(-1,3)
trees={}
def closed(v,f,size=.0009):
 """The same bone as one closed skin: the humerus of the atlas has a crack along its growth plate with faces inside."""
 m=bpy.data.meshes.new('b');m.from_pydata(v.tolist(),[],f.tolist());o=bpy.data.objects.new('b',m);bpy.context.collection.objects.link(o);r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=size;bpy.context.view_layer.update()
 e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();e.calc_loop_triangles();w=np.array([x.co for x in e.vertices],float);t=np.array([x.vertices for x in e.loop_triangles]);bpy.data.objects.remove(o)
 r=np.arange(len(w))
 while True:
  low=r[t].min(1);q=r.copy()
  for i in range(3):np.minimum.at(q,t[:,i],low)
  q=q[q]
  if (q==r).all():break
  r=q
 return w,t[r[t[:,0]]==np.bincount(r[t[:,0]]).argmax()]
def tree(n):
 if n not in trees:
  v,f=site(byname[n]);w,t=closed(v,f) if 'humerus' in n else (v,f);trees[n]=BVHTree.FromPolygons(w.tolist(),t.tolist())
 return trees[n]
def near(n,p):
 q,m,_,d=tree(n).find_nearest(p);q,m=np.array(q),np.array(m);return q,m,d if (p-q)@m>=0 else -d
def curve(p,n):
 p=np.array(p,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];x=np.linspace(0,t[-1],n);q=np.c_[[np.interp(x,t,p[:,i]) for i in range(3)]].T
 for _ in range(n//4):q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
 return q
def normals(v,f):
 t=v[f];m=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);n=np.zeros_like(v)
 for i in range(3):np.add.at(n,f[:,i],m)
 return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def facing(g,bones):
 n=np.cross(np.gradient(g,axis=0),np.gradient(g,axis=1));n/=np.maximum(np.linalg.norm(n,axis=2,keepdims=True),1e-12);i,j=g.shape[0]//2,g.shape[1]//2;q,_,_=min((near(b,g[i,j]) for b in bones),key=lambda t:abs(t[2]));return n if n[i,j]@(g[i,j]-q)>0 else -n
def blur(x,k=1):
 x=x.copy()
 for _ in range(k):x[1:-1]=(x[:-2]+2*x[1:-1]+x[2:])/4;x[:,1:-1]=(x[:,:-2]+2*x[:,1:-1]+x[:,2:])/4
 return x
def ramp(g,gap):k=np.arange(g.shape[0]);return gap*np.minimum(1,np.minimum(k,k[::-1])/3)
def push(g,bones,gap):
 """Moves every point that is inside a bone, or nearer than the gap, out to the gap."""
 r=ramp(g,gap)
 for i in range(1,g.shape[0]-1):
  for j in range(g.shape[1]):
   for b in bones:
    q,m,d=near(b,g[i,j])
    if -.02<d<r[i]:g[i,j]=q+m*r[i]
def lift(g,bones,gap):
 """The same, but with one smooth rise for neighbouring points."""
 n=blur(facing(g,bones),2);n/=np.linalg.norm(n,axis=2,keepdims=True);r=ramp(g,gap);need=np.zeros(g.shape[:2])
 for i in range(1,g.shape[0]-1):
  for j in range(g.shape[1]):need[i,j]=max([0]+[min(.002,r[i]-d) for d in(near(b,g[i,j])[2] for b in bones) if -.004<d<r[i]])
 m=np.pad(need,1);k=m.shape;need=blur(np.max([m[1+x:k[0]-1+x,1+y:k[1]-1+y] for x in(-1,0,1) for y in(-1,0,1)],axis=0),2);g[1:-1]+=(n*need[...,None])[1:-1]
smoothstep=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
def band(starts,start_bone,ends,end_bone,over,via=(),U=26,V=33,thick=.0014,fibres=9,waist=.12,gap=.0006,rounds=240,seed=1,groove=.26,sink=.0004,foot=.003,free_span=False):
 """A band from one line on a bone to another line on a bone, drawn tight over the bones in `over`."""
 rng=np.random.default_rng(seed);A,B=curve(starts,V),curve(ends,V);u=np.linspace(0,1,U);v=np.linspace(0,1,V)
 def seat(line,bone):
  q=np.array([near(bone,p)[:2] for p in line]);p,m=q[:,0],q[:,1]
  for _ in range(4):p[1:-1]=(p[:-2]+2*p[1:-1]+p[2:])/4
  return np.array([near(bone,x)[0] for x in p])
 A,B=seat(A,start_bone),seat(B,end_bone);g=np.zeros((U,V,3))
 for j in range(V):
  w=.5+(v[j]-.5)*(1-waist*np.sin(np.pi*u));a_=np.c_[[np.interp(w,v,A[:,k]) for k in range(3)]].T;b_=np.c_[[np.interp(w,v,B[:,k]) for k in range(3)]].T;g[:,j]=a_*(1-u[:,None])+b_*u[:,None]
 if len(via):c=np.array(via,float);g+=np.sin(np.pi*u)[:,None,None]*(c-g[U//2,V//2])
 for r in range(rounds):
  t=g.copy();t[1:-1]=(g[:-2]+g[2:])/2;c=t.copy();c[:,1:-1]=(t[:,:-2]+t[:,2:])/2;g[1:-1]=(.85*t+.15*c)[1:-1]
  if r%8==0 or r>rounds-12:push(g,over,gap)
 for _ in range(4):g[1:-1]=blur(g)[1:-1];lift(g,over,gap)
 # fibres run on over the bone for a few millimetres, the middle ones farther, so that the end is a rounded foot and not a cut edge
 reach=foot*(.25+.75*np.maximum(0,1-np.abs(2*v-1)**2.5))*(1+rng.uniform(-.22,.22,V))
 def feet(end,inner,bone):
  rows=[];p=end.copy();d=end-inner;d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-9)
  for _ in range(4):
   q=[]
   for j in range(V):_,m,_=near(bone,p[j]);t=d[j]-(d[j]@m)*m;t/=max(np.linalg.norm(t),1e-9);d[j]=.5*d[j]+.5*t;q.append(near(bone,p[j]+t*reach[j]/4)[0])
   p=np.array(q);p[1:-1]=(p[:-2]+2*p[1:-1]+p[2:])/4;p=np.array([near(bone,x)[0] for x in p]);rows.append(p.copy())
  return rows
 g=np.array(feet(g[0],g[2],start_bone)[::-1]+list(g)+feet(g[-1],g[-3],end_bone));N=len(g)
 step=np.r_[0,np.cumsum(np.linalg.norm(np.diff(g,axis=0),axis=2).mean(1))];s_in=step-step[3];s_out=step[-4]-step;u=step/step[-1]
 n=blur(facing(g,over),6);n/=np.linalg.norm(n,axis=2,keepdims=True)
 for i,bone in [(k,start_bone) for k in range(5)]+[(N-1-k,end_bone) for k in range(5)]:n[i]=[near(bone,p)[1] for p in g[i]]
 n=blur(n,3)
 n/=np.linalg.norm(n,axis=2,keepdims=True)
 across=np.maximum(0,1-(2*v-1)**2)**.7;along=smoothstep((s_in+foot)/(foot+.006))*smoothstep((s_out+foot)/(foot+.006));wave=np.interp(u,np.linspace(0,1,5),rng.uniform(-.4,.4,5))
 phase=v[None]*fibres+wave[:,None]*np.sin(np.pi*v)[None]+np.interp(v,np.linspace(0,1,7),rng.uniform(-.55,.55,7))[None];ridge=np.abs(np.sin(np.pi*phase))**.6
 h=thick*(.06+.94*along[:,None]*across[None])*(1-groove*(1-ridge));low=np.zeros((N,1));low[0]=low[-1]=sink
 if free_span:mix=smoothstep(np.minimum(s_in,s_out)/.004)[:,None];return shell(g+n*(h*(1-mix/2)-low)[...,None],g-n*(h*mix/2+low+.00005)[...,None])
 return shell(g+n*(h-low)[...,None],g-n*(low+.00005)[...,None])
def cord(starts,start_bone,ends,end_bone,over,thick,U=30,M=56,fibres=16,waist=.12,flare=.12,gap=.0004,seed=1,groove=.10,width=.9,dip=.6):
 """A free ligament between two bones: a thick band with a rounded cross-section whose two ends go into the bone."""
 rng=np.random.default_rng(seed);th=np.arange(M)/M*2*np.pi;w=np.sign(np.cos(th))*np.abs(np.cos(th))**.85;z=np.sign(np.sin(th))*np.abs(np.sin(th))**.85
 def seat(line,bone):
  p=np.array(line,float);p=p.mean(0)+(p-p.mean(0))*width;p=curve(p,33);q=[near(bone,x) for x in p];p=np.array([x[0] for x in q]);p[1:-1]=(p[:-2]+2*p[1:-1]+p[2:])/4;return p,np.array([x[1] for x in q])
 (A,ma),(B,mb)=seat(starts,start_bone),seat(ends,end_bone);at=lambda L,x:np.array([np.interp((x+1)/2,np.linspace(0,1,33),L[:,k]) for k in range(3)]).T
 u=np.linspace(0,1,U);u=.45*u+.55*(1-np.cos(np.pi*u))/2;length=np.linalg.norm(A.mean(0)-B.mean(0));g=np.zeros((U,M,3));phase=rng.uniform(-.3,.3,M);phase=(phase+np.roll(phase,1)+np.roll(phase,-1))/3
 for i,t in enumerate(u):
  ea,eb=[np.clip(q*length/.004,0,1) for q in(t,1-t)];tip=np.sqrt(1-(1-min(ea,eb))**2) # both ends are rounded off and dip into the bone
  x=w*(1-waist*np.sin(np.pi*t))*(.7+.3*tip);a_,b_=at(A,x)-at(ma,x)*thick*dip*(1-smoothstep(ea)),at(B,x)-at(mb,x)*thick*dip*(1-smoothstep(eb));c=a_*(1-t)+b_*t;ax=at(B,0*x)-at(A,0*x);ax/=np.linalg.norm(ax,axis=1,keepdims=True)
  L=(A[-1]-A[0])/np.linalg.norm(A[-1]-A[0])*(1-t)+(B[-1]-B[0])/np.linalg.norm(B[-1]-B[0])*t;n=np.cross(ax[0],L);n/=np.linalg.norm(n)
  ridge=np.abs(np.sin(fibres*th/2+phase*np.sin(np.pi*t)*2+.5*np.sin(2*np.pi*t+seed)))**.7;size=(.3+.7*tip)*(1+flare*(np.exp(-t/.09)+np.exp(-(1-t)/.09)))
  g[i]=c+n*(z*thick/2*size*(1-groove*(1-ridge)))[:,None]
 # the last ring at either end lies inside the bone, so that the band grows out of it without a visible cut
 for i,bone,m,o in((0,start_bone,ma,A),(U-1,end_bone,mb,B)):
  for k in range(M):
   q,e,d=near(bone,g[i,k])
   if d>-.0005:g[i,k]=q-e*.0005
 for r in range(6):
  for i in np.flatnonzero(np.minimum(u,1-u)*length>.0055):
   for k in range(M):
    for b in over:
     q,e,d=near(b,g[i,k])
     if -.006<d<gap:g[i,k]=q+e*gap
  if r<5:g[3:-3]=(g[2:-4]+2*g[3:-3]+g[4:-2])/4
 v=np.concatenate([g.reshape(-1,3),g[0].mean(0)[None],g[-1].mean(0)[None]]);f=[]
 for i in range(U-1):
  for k in range(M):e=(k+1)%M;f+=[(i*M+k,i*M+e,(i+1)*M+e),(i*M+k,(i+1)*M+e,(i+1)*M+k)]
 for k in range(M):e=(k+1)%M;f+=[(U*M,e,k),(U*M+1,(U-1)*M+k,(U-1)*M+e)]
 f=np.array(f);t=v[f]-v.mean(0);return v,f if np.einsum('ij,ij->i',t[:,0],np.cross(t[:,1],t[:,2])).sum()>0 else f[:,[0,2,1]]
def shell(outer,inner):
 n,m=outer.shape[:2];v=np.concatenate([outer.reshape(-1,3),inner.reshape(-1,3)]);k=n*m;q=[]
 for i in range(n-1):
  for j in range(m-1):A,B,C,D=i*m+j,(i+1)*m+j,(i+1)*m+j+1,i*m+j+1;q+=[(A,B,C),(A,C,D),(A+k,C+k,B+k),(A+k,D+k,C+k)]
 rim=[i*m for i in range(n)]+[(n-1)*m+j for j in range(1,m)]+[i*m+m-1 for i in range(n-2,-1,-1)]+[j for j in range(m-2,0,-1)]
 for A,B in zip(rim,rim[1:]+rim[:1]):q+=[(A,B+k,B),(A,A+k,B+k)]
 f=np.array(q);t=v[f]
 # outer faces must look away from the inner sheet
 face=np.cross(t[:2*(n-1)*(m-1)*2,1]-t[:2*(n-1)*(m-1)*2,0],t[:2*(n-1)*(m-1)*2,2]-t[:2*(n-1)*(m-1)*2,0]);c=n//2*m+m//2;o=[i for i in range(len(face)) if f[i].max()<k];s=sum(face[i]@(v[f[i]]-v[f[i]+k]).mean(0) for i in o)
 return v,f if s>0 else f[:,[0,2,1]]
def join(*parts):
 V=[];F=[];n=0
 for v,f in parts:V.append(v);F.append(f+n);n+=len(v)
 return np.concatenate(V),np.concatenate(F)
S,H,C='left scapula','left humerus','left clavicle';made={}
if group=='shoulder':
 # end lines on the left side, in the axes of the atlas (metres)
 made['glenohumeral ligaments']=join(
  band([[.1372,1.4073,-.0292],[.1358,1.4062,-.0265],[.1362,1.4030,-.0245]],S,[[.1712,1.4035,-.0060],[.1695,1.4010,-.0026],[.1680,1.3975,-.0010]],H,[H,S],thick=.0012,fibres=5,V=23,seed=2),
  band([[.1362,1.4020,-.0243],[.1365,1.3985,-.0238],[.1370,1.3940,-.0232]],S,[[.1675,1.3960,-.0006],[.1650,1.3915,.0001],[.1622,1.3878,-.0018]],H,[H,S],thick=.0014,fibres=7,V=29,seed=3),
  band([[.1375,1.3920,-.0232],[.1385,1.3830,-.0232],[.1430,1.3765,-.0245],[.1490,1.3725,-.0300]],S,[[.1590,1.3850,-.0045],[.1530,1.3815,-.0115],[.1505,1.3755,-.0200],[.1535,1.3705,-.0270]],H,[H,S],thick=.0014,fibres=11,V=45,seed=4))
 made['acromioclavicular ligament']=band([[.1300,1.4305,-.0400],[.1330,1.4320,-.0330],[.1370,1.4323,-.0265]],C,[[.1470,1.4270,-.0430],[.1530,1.4275,-.0370],[.1560,1.4268,-.0300]],S,[C,S],thick=.0016,fibres=8,waist=.05,seed=5)
 made['coracoclavicular ligament']=join(
  cord([[.1200,1.4145,-.0255],[.1235,1.4140,-.0205],[.1225,1.4105,-.0140]],S,[[.1220,1.4245,-.0240],[.1155,1.4238,-.0215],[.1085,1.4225,-.0185]],C,[C,S],thick=.0040,waist=.1,seed=6),
  cord([[.1135,1.4085,-.0275],[.1120,1.4100,-.0255],[.1125,1.4110,-.0225]],S,[[.1060,1.4195,-.0270],[.1010,1.4180,-.0220],[.0985,1.4170,-.0160]],C,[C,S],thick=.0040,fibres=12,waist=.05,seed=7))
 made['coracoacromial ligament']=cord([[.1285,1.4125,-.0195],[.1318,1.4120,-.0130],[.1348,1.4105,-.0063]],S,[[.1480,1.4225,-.0265],[.1520,1.4225,-.0240],[.1565,1.4222,-.0215]],S,[S,H],thick=.0034,waist=.04,flare=0,width=.82,dip=.3,seed=8)
if group=='ankle':
 # Plantar aponeurosis: one sheet from the medial process of the calcaneal tuberosity that opens into five slips for the toes, and the lateral band to the
 # base of the fifth metatarsal. Drawn in plan (x,z); its height is a tight sheet below the bones and the first muscle layer.
 bones=[n for n in byname if byname[n]['system']=='skeletal' and byname[n]['bounds'][0][0]>.03 and byname[n]['bounds'][1][1]<.09];soft=['left flexor digitorum brevis','left abductor hallucis','abductor digiti minimi of left foot','flexor digiti minimi brevis of left foot','medial head of left flexor hallucis brevis','lateral head of left flexor hallucis brevis']
 def under(names,x,z):
  h=[q[0][1] for q in(tree(n).ray_cast([x,-.03,z],[0,1,0]) for n in names) if q[0] is not None];return min(h) if h else None
 def toe(n):
  v,_=site(byname[f'proximal phalanx of left {n}']);m=site(byname[f'left {({"big toe":"first","second toe":"second","third toe":"third","fourth toe":"fourth","little toe":"fifth"})[n]} metatarsal bone'])[0].mean(0);d=np.linalg.norm(v-m,axis=1);c=v[d<d.min()+.006].mean(0);e=v.mean(0);return (c+.25*(e-c))[[0,2]]
 toes=np.array([toe(n) for n in('big toe','second toe','third toe','fourth toe','little toe')]);mt5=site(byname['left fifth metatarsal bone'])[0];tub=mt5[mt5[:,2]<mt5[:,2].min()+.007].mean(0)[[0,2]]
 heel=curve([[.0525,0,-.0485],[.0560,0,-.0540],[.0635,0,-.0565],[.0700,0,-.0550],[.0735,0,-.0510]],21)[:,[0,2]];K=13;U=64;u=np.linspace(0,1,U);rng=np.random.default_rng(3);line=lambda f:np.array([np.interp(f,np.linspace(0,1,21),heel[:,k]) for k in(0,1)])
 slips=[]
 heads=[site(byname[f'left {n} metatarsal bone'])[0] for n in('first','second','third','fourth','fifth')];heads=[(lambda h:h[h[:,2]>h[:,2].max()-.012].mean(0)[[0,2]])(h) for h in heads]
 for i in range(6):
  if i<5:a_,b_=line((i+.5)/5),toes[i]
  else:a_,b_=line(.90)+[0,.0030],tub-[.0015,0]
  slips.append(a_[None]*(1-u[:,None])+b_[None]*u[:,None]+(np.array([.0035,0])*(np.sin(np.pi*u)[:,None]) if i==5 else 0))
 at=[u[np.argmin(np.linalg.norm(slips[i]-heads[i],axis=1))] for i in range(5)];web=[int((min(at[i],at[i+1])-.10)*(U-1)) for i in range(4)];print('HEADS',np.round(at,2),'sheet opens at row',web,'of',U) # last joined row between slip i and i+1
 plan=np.zeros((U,6,K,2));w=np.linspace(-1,1,K)
 for i in range(6):
  c=slips[i];t=np.gradient(c,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True);nrm=np.c_[t[:,1],-t[:,0]]
  if i<5:
   lo=slips[i-1] if i>0 else 2*slips[0]-slips[1];hi=slips[i+1] if i<4 else 2*slips[4]-slips[3];part=[smoothstep((np.arange(U)-web[j])/(U*.13))[:,None] if 0<=j<4 else smoothstep((u-.5)/.35)[:,None] for j in(i-1,i)]
   for k in range(K):side=(hi if w[k]>0 else lo);joined=c+(side-c)*.5*abs(w[k]);alone=c+nrm*w[k]*np.interp(u,[0,.6,1],[.004,.0042,.0034])[:,None];p=part[1 if w[k]>0 else 0];plan[:,i,k]=joined*(1-p)+alone*p
  else:
   for k in range(K):plan[:,i,k]=c+nrm*w[k]*np.interp(u,[0,.5,1],[.0016,.0028,.0036])[:,None]
 for i in range(5):
  for k in range(K):shift=line((i+(w[k]+1)/2)/5)-plan[0,i,k];plan[:,i,k]+=shift*(1-smoothstep(u/.35))[:,None]
 roof=np.full((U,6,K),.05);end=np.zeros((2,6,K))
 for i in range(6):
  for k in range(K):
   for r in range(U):
    x,z=plan[r,i,k];y=under(bones+soft if u[r]<.93 else bones,x,z);roof[r,i,k]=(y if y is not None else .05)+.0006-.0012*min(1,u[r]/.05,(1-u[r])/.05)
   for e,r in((0,0),(1,U-1)):
    y=[q for q in(under(bones,plan[r,i,k,0]+a,plan[r,i,k,1]+c) for a in(-.001,0,.001) for c in(-.001,0,.001)) if q is not None];end[e,i,k]=np.median(y)+.0006 if y else .012
 end[0,:5]=np.minimum(end[0,:5],np.median(end[0,:5])+.0012);end[0,5]=np.median(end[0,:5])-.0002 # the lateral band leaves the edge of the sheet
 y=end[0][None]*(1-u[:,None,None])+end[1][None]*u[:,None,None]
 for r in range(900):
  s=y.copy();s[1:-1]=(y[:-2]+y[2:])/2;q=s.copy();q[...,1:-1]=(s[...,:-2]+s[...,2:])/2
  m=(q[:,:4,-1]+q[:,1:5,0])/2;j=np.array([1-smoothstep((np.arange(U)-b)/3) for b in web]).T;q[:,:4,-1]+=(m-q[:,:4,-1])*j;q[:,1:5,0]+=(m-q[:,1:5,0])*j;y[1:-1]=(.6*s+.4*q)[1:-1];y[1:-1]=np.minimum(y,roof)[1:-1]
 for r in range(3):y[1:-1]=np.minimum((y[:-2]+2*y[1:-1]+y[2:])/4,roof[1:-1]+.0003)
 def weld(x):
  """One sheet up to the web: neighbouring slips share their edge there."""
  for i in range(4):
   b=web[i]+1;m=(x[:b,i,-1]+x[:b,i+1,0])/2;x[:b,i,-1]=x[:b,i+1,0]=m
 grid=np.stack([plan[...,0],y,plan[...,1]],3);weld(grid);faces=[];flat=np.zeros_like(grid);tall=np.zeros(grid.shape[:3])
 for i in range(6):
  g=grid[:,i];v=(w+1)/2;n=np.cross(np.gradient(g,axis=0),np.gradient(g,axis=1));n/=np.linalg.norm(n,axis=2,keepdims=True);n=blur(n if n[U//2,K//2,1]<0 else -n,3);n/=np.linalg.norm(n,axis=2,keepdims=True)
  edge=np.maximum(0,1-w**2)**.6;across=np.repeat(edge[None],U,0)
  if i<5:
   for k in range(K):
    j=i if w[k]>0 else i-1
    if 0<=j<4 and k!=K//2:t=smoothstep((np.arange(U)-web[j])/5);across[:,k]=t*edge[k]+(1-t)
  ridge=np.abs(np.sin(np.pi*(v[None]*3+np.interp(u,np.linspace(0,1,6),rng.uniform(-.16,.16,6))[:,None]*np.sin(np.pi*v)[None])))**.6
  h=np.interp(u,[0,.08,.5,.9,1],[.0002,.0016,.0014,.001,.0002])[:,None]*across*(1-.3*(1-ridge))+.00006;flat[:,i]=n;tall[:,i]=h
 weld(flat);flat/=np.linalg.norm(flat,axis=3,keepdims=True);weld(tall);outer=grid+flat*tall[...,None];inner=grid-flat*.00006;weld(outer);weld(inner);k=U*6*K;no=lambda r,i,c:r*6*K+i*K+c
 for i in range(6):
  for r in range(U-1):
   for c in range(K-1):A,B,C,D=no(r,i,c),no(r+1,i,c),no(r+1,i,c+1),no(r,i,c+1);faces+=[(A,B,C),(A,C,D),(A+k,C+k,B+k),(A+k,D+k,C+k)]
   for c,j in((0,i-1),(K-1,i)):
    if i<5 and 0<=j<4 and r<web[j]:continue # inside the sheet there is no wall
    A,B=no(r,i,c),no(r+1,i,c);faces+=[(A,B+k,B),(A,A+k,B+k)] if c==0 else [(A,B,B+k),(A,B+k,A+k)]
  for r in(0,U-1):
   for c in range(K-1):A,B=no(r,i,c),no(r,i,c+1);faces+=[(A,B,B+k),(A,B+k,A+k)] if r==0 else [(A,B+k,B),(A,A+k,B+k)]
 v=np.concatenate([outer.reshape(-1,3),inner.reshape(-1,3)]);v,back=np.unique(np.round(v,8),axis=0,return_inverse=True);f=back.ravel()[np.array(faces)];f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
 t=v[f]-v.mean(0);f=f if np.einsum('ij,ij->i',t[:,0],np.cross(t[:,1],t[:,2])).sum()>0 else f[:,[0,2,1]]
 e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),axis=1);_,n=np.unique(e,axis=0,return_counts=True);print('EDGES used once',int((n==1).sum()),'more than twice',int((n>2).sum()))
 made['plantar aponeurosis']=(v,f)
def crossing(v,f,bones):return {b:len(tree(b).overlap(BVHTree.FromPolygons(v.tolist(),f.tolist()))) for b in bones}
for n,(v,f) in made.items():print('MADE',n,len(v),len(f),np.round(v.min(0),3),np.round(v.max(0),3))
if '--preview' in args:np.savez(args[args.index('--preview')+1],**{k+n.replace(' ','_'):x for n,(v,f) in made.items() for k,x in(('v_',v),('f_',f))})
if dry:sys.exit()
CAP=lambda s:s[0].upper()+s[1:]
file=f'ligaments-{group}';chunk=next(i for i,c in enumerate(a['chunks']) if c['url'].endswith(f'/{file}.bin'));fresh={}
for n,(v,f) in made.items():
 for side,k in(('left',1),('right',-1)):fresh[f'ZA-ligament-{group}-{side}-{n.replace(" ","-")}']=(v*[k,1,1],f if k>0 else f[:,[0,2,1]])
source=json.loads((out/f'{file}-source.json').read_text());record={p['id']:p for p in source['parts']};blob=bytearray()
blocks=[]
for p in a['parts']:
 if p['chunk']!=chunk:continue
 if p['id'] in fresh:v,f=fresh[p['id']];nr=normals(v,f)
 else:(v,f),nr=site(p),np.frombuffer(raw(p),'<i2',p['vertexCount']*3,p['normals']).reshape(-1,3)/32767
 blocks.append((p,v,f,nr))
for p,v,f,nr in blocks:
 def add(x,label):
  while len(blob)%4:blob.append(0)
  b=x.tobytes();o=len(blob);blob.extend(b)
  if p['id'] in fresh:record[p['id']][label+'SHA256']=hashlib.sha256(b).hexdigest()
  return o
 a['triangles']+=len(f)-p['indexCount']//3;p.update(positions=add(np.asarray(v,'<f4'),'positions'),normals=add(np.rint(nr*32767).astype('<i2'),'normals'),indices=add(np.asarray(f,'<u4'),'indices'),vertexCount=len(v),indexCount=int(np.asarray(f).size),bounds=[v.min(0).tolist(),v.max(0).tolist()])
 if p['id'] in fresh:
  r=record[p['id']];r.update(vertices=len(v),triangles=len(f),redrawn=True)
  for t,g in r['gapToBoneMm'].items():g['atlas']=round(min(abs(near(t,x)[2]) for x in v[::3])*1000,1)
a['chunks'][chunk]={'url':f'/models/{file}.bin','bytes':len(blob)};(out/f'{file}.bin').write_bytes(blob);(out/'atlas.json').write_text(json.dumps(a,separators=(',',':'),ensure_ascii=False))
note='Redrawn by scripts/refit-ligaments.py (parts marked redrawn): same course and bones, but end lines set on the bone surface, the band drawn tight over the bones, thinned towards its ends and given shallow fibre grooves'+('; the aponeurosis was opened into five slips for the toes and given its lateral band' if group=='ankle' else '')
if note not in source['adaptations']:source['adaptations'].append(note)
source['sha256']=hashlib.sha256(blob).hexdigest();(out/f'{file}-source.json').write_text(json.dumps(source,indent=1,ensure_ascii=False)+'\n');print('WRITTEN',file,len(blob))
for i in fresh:print(i,record[i]['gapToBoneMm'])
