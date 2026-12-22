"""Give the hand's lumbricals and interossei one part each, add extensor digitorum brevis from Z-Anatomy (CC BY-SA 4.0),
and add two APPROXIMATE muscles that neither BodyParts3D nor Z-Anatomy holds: psoas minor and buccinator.
blender --background --factory-startup --disable-autoexec --python scripts/import-more-muscles.py -- SOURCE.blend [--dry]
Run it after import-face-muscles.py. The hand keeps its shape: the loose pieces of the three sets become parts.
The two approximate muscles are plain bands between the bones they join, laid on the surfaces next to them.
"""
import bpy,numpy as np,json,sys,gzip,hashlib
from pathlib import Path
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parents[1];out=root/'public/models'
args=sys.argv[sys.argv.index('--')+1:];source=Path(args[0]);dry='--dry' in args
a=json.loads((out/'atlas.json').read_text());assert dry or not any(p['id'].startswith('ZA-foot-left-extensor') for p in a['parts'])
byid={p['id']:p for p in a['parts']};byname={p['name'].lower():p for p in a['parts']};cache={}
def raw(p):return cache.setdefault(p['chunk'],(root/'public'/a['chunks'][p['chunk']]['url'].lstrip('/')).read_bytes())
def site(p):
 b=raw(p);return np.frombuffer(b,'<f4',p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float),np.frombuffer(b,'<u4',p['indexCount'],p['indices']).reshape(-1,3)
def pieces(v,f):
 _,w=np.unique(np.round(v,6),axis=0,return_inverse=True);w=w.reshape(-1);t=w[f];r=np.arange(w.max()+1)
 while True:
  low=r[t].min(1);q=r.copy()
  for i in range(3):np.minimum.at(q,t[:,i],low)
  q=q[q]
  if (q==r).all():return r[w]
  r=q
def normals(v,f):
 tri=v[f];fn=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);n=np.zeros_like(v)
 for i in range(3):np.add.at(n,f[:,i],fn)
 return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
cap=lambda s:s[0].upper()+s[1:]
ORD=['First','Second','Third','Fourth'];items=[]
# 1 · Hand: the first muscle is the one next to the thumb, farthest from the midline.
SETS={'FJ1509':('dorsal interosseous',4),'FJ1510':('lumbrical',4),'FJ1511':('palmar interosseous',3)};split={}
for key,(what,n) in SETS.items():
 for id,side in((key+'M','left'),(key,'right')):
  p=byid[id];v,f=site(p);nr=np.frombuffer(raw(p),'<i2',p['vertexCount']*3,p['normals']).reshape(-1,3)/32767;r=pieces(v,f);ids,count=np.unique(r[f[:,0]],return_counts=True)
  main=sorted(ids[np.argsort(-count)][:n],key=lambda c:-abs(v[r==c][:,0].mean()));own=r[f[:,0]].copy()
  for c in ids:
   if c not in main:own[r[f[:,0]]==c]=min(main,key=lambda m:np.linalg.norm(v[r==m]-v[r==c].mean(0),axis=1).min())
  split[id]=[]
  for o,c in zip(ORD,main):
   u,i=np.unique(f[own==c],return_inverse=True);new=f'{id}-{ORD.index(o)+1}';split[id].append(new);items.append((new,f'{o} {what} of {side} hand',v[u],i.reshape(-1,3),nr[u]))
# 2 · Extensor digitorum brevis, moved with the foot as import-face-muscles.py measured it.
names=[f'Extensor digitorum brevis.{s}' for s in 'lr']
with bpy.data.libraries.load(str(source.resolve()),link=False) as (src,dst):dst.objects=list(names)
for o in dst.objects:bpy.context.collection.objects.link(o)
bpy.context.view_layer.update();how=json.loads((out/'foot-interossei-source.json').read_text());how=how.get('transform',how.get('registration'))
for name,side in zip(names,('left','right')):
 o=bpy.data.objects[name];m=o.data;m.calc_loop_triangles();v=np.array([o.matrix_world@x.co for x in m.vertices],float)[:,[0,2,1]];v[:,2]*=-1
 f=np.array([t.vertices for t in m.loop_triangles]);f=f[:,[0,2,1]] if o.matrix_world.to_3x3().determinant()<0 else f
 h=how[side];v=h['scale']*v@np.array(h['rotation']).T+np.array(h['translation']);items.append((f'ZA-foot-{side}-extensor-digitorum-brevis',f'{cap(side)} extensor digitorum brevis',v,f,None))
# 3 · Approximate muscles, drawn on the left and mirrored; the site's own bones and muscles carry them.
tree=lambda *n:BVHTree.FromPolygons(*(lambda vs,fs:(np.concatenate(vs).tolist(),np.concatenate(fs).tolist()))(*zip(*[(v,f+k) for (v,f),k in zip([site(byname[x]) for x in n],np.cumsum([0]+[byname[x]['vertexCount'] for x in n[:-1]]))])))
def smooth(p,n):
 p=np.array(p,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];x=np.linspace(0,t[-1],n);q=np.c_[[np.interp(x,t,p[:,i]) for i in range(3)]].T
 for _ in range(n//5):q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
 return q
def shell(outer,inner):
 """Closed surface from two grids of the same shape."""
 n,m=outer.shape[:2];v=np.concatenate([outer.reshape(-1,3),inner.reshape(-1,3)]);k=n*m;q=[]
 for i in range(n-1):
  for j in range(m-1):A,B,C,D=i*m+j,(i+1)*m+j,(i+1)*m+j+1,i*m+j+1;q+=[(A,B,C),(A,C,D),(A+k,C+k,B+k),(A+k,D+k,C+k)]
 rim=[i*m for i in range(n)]+[(n-1)*m+j for j in range(1,m)]+[i*m+m-1 for i in range(n-2,-1,-1)]+[j for j in range(m-2,0,-1)]
 for A,B in zip(rim,rim[1:]+rim[:1]):q+=[(A,B+k,B),(A,A+k,B+k)]
 f=np.array(q)
 if np.einsum('ij,ij->i',v[f[:,0]]-v.mean(0),np.cross(v[f[:,1]]-v.mean(0),v[f[:,2]]-v.mean(0))).sum()<0:f=f[:,[0,2,1]]
 return v,f
def both(name,v,f):
 for side in('left','right'):
  w=v*[1 if side=='left' else -1,1,1];items.append((f'ZA-approximate-{side}-{name.replace(" ","-")}',f'{cap(side)} {name}',w,f if side=='left' else f[:,[0,2,1]],None))
# Psoas minor: from the side of T12 and L1, over the front of psoas major, by a long flat tendon to the pecten pubis.
spine=tree('twelfth thoracic vertebra','first lumbar vertebra');major=tree('left psoas major');hip=tree('left hip bone')
def on(t,p,lift):q,n,_,_=t.find_nearest(p);n=np.array(n);d=np.array(p)-np.array(q);return np.array(q)+(n if n@d>0 else -n if t is not major else n)*lift
L1=site(byname['first lumbar vertebra'])[0];T12=site(byname['twelfth thoracic vertebra'])[0];pm=site(byname['left psoas major'])[0];hb=site(byname['left hip bone'])[0]
top=on(spine,[.03,(L1[:,1].max()+T12[:,1].min())/2,np.percentile(L1[:,2],78)],.001)
# pecten pubis: the upper edge of the superior pubic ramus, between the pubic tubercle and the front of the hip joint
band=hb[(hb[:,0]>.036)&(hb[:,0]<.046)&(hb[:,2]>-.02)];end=band[band[:,1].argmax()]+[0,.0008,0];path=[top]
for y in np.linspace(top[1]-.02,end[1]+.03,9):
 s=pm[abs(pm[:,1]-y)<.006];mid=s.mean(0);w=np.ptp(s[:,0]);path.append(on(major,[mid[0]-w*.22,y,s[:,2].max()+.02],.0012))
path.append(end);N=60;c=smooth(path,N);c=np.array([p if i in(0,N-1) else (lambda q,n,d:p if (p-np.array(q))@np.array(n)>.0008 else np.array(q)+np.array(n)*.0008)(*[major.find_nearest(p)[i] for i in(0,1,3)]) for i,p in enumerate(c)])
for _ in range(3):c[1:-1]=(c[:-2]+2*c[1:-1]+c[2:])/4
t=np.gradient(c,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True);nn=np.array([np.array(major.find_nearest(p)[1]) for p in c])
for _ in range(12):nn[1:-1]=(nn[:-2]+2*nn[1:-1]+nn[2:])/4
nn-=(nn*t).sum(1,keepdims=True)*t;nn/=np.linalg.norm(nn,axis=1,keepdims=True);b=np.cross(t,nn);x=np.linspace(0,1,N)
width=np.interp(x,[0,.06,.2,.36,.5,.9,1],[.004,.007,.0085,.006,.0025,.0025,.005]);thick=np.interp(x,[0,.06,.2,.36,.5,1],[.0012,.0022,.003,.002,.0008,.0006]);M=20
ring=np.array([[c[i]+b[i]*width[i]*np.cos(g)+nn[i]*thick[i]*(1+np.sin(g)) for g in np.linspace(0,2*np.pi,M,endpoint=False)] for i in range(N)]);v=np.concatenate([ring.reshape(-1,3),c[:1],c[-1:]+nn[-1:]*thick[-1]]);f=[]
for i in range(N-1):
 for j in range(M):A,B2,C,D=i*M+j,(i+1)*M+j,(i+1)*M+(j+1)%M,i*M+(j+1)%M;f+=[(A,B2,C),(A,C,D)]
for j in range(M):f+=[(N*M,j,(j+1)%M),(N*M+1,(N-1)*M+(j+1)%M,(N-1)*M+j)]
f=np.array(f)
if np.einsum('ij,ij->i',v[f[:,0]]-v.mean(0),np.cross(v[f[:,1]]-v.mean(0),v[f[:,2]]-v.mean(0))).sum()<0:f=f[:,[0,2,1]]
print('PSOAS MINOR',np.round(top,3),np.round(end,3),'to major mm',np.round(np.percentile([major.find_nearest(p)[3]*1000 for p in c],[0,50,100]),1),'to hip',round(hip.find_nearest(end)[3]*1000,1));both('psoas minor',v,f)
# Buccinator: a sheet from the outer face of both jaws beside the molars and from the pterygomandibular raphe to the corner of the mouth.
raphe=site(byname['left pterygomandibular raphe'])[0];lip=site(byname['left orbicularis oris'])[0];teeth=[n for n in byname if n.startswith('left') and n.endswith('tooth')];jaw=tree('left maxilla','mandible',*teeth)
corner=lip[lip[:,0]>lip[:,0].max()-.003].mean(0);lo,hi=raphe[raphe[:,1].argmin()],raphe[raphe[:,1].argmax()];U,V=28,18;g=np.zeros((U,V,3))
upper=[hi,[0,1.5585,.034],[0,1.5565,.043],[0,1.5515,.052],corner+[0,.0055,-.001]];lower=[lo,[0,1.5240,.029],[0,1.5205,.038],[0,1.5245,.050],corner+[0,-.0055,-.001]]
def side(y,z):
 h=jaw.ray_cast([.09,y,z],[-1,0,0]);return h[0][0] if h[0] is not None else None
def edge(e):
 e=[np.array(p,float) for p in e]
 for p in e[1:-1]:p[0]=side(p[1],p[2])+.0006
 return smooth(e,U)
E1,E2=edge(lower),edge(upper)
for i in range(U):
 for j,w in enumerate(np.linspace(0,1,V)):g[i,j]=E1[i]*(1-w)+E2[i]*w
base=g.copy()
for i in range(1,U-1):
 for j in range(1,V-1):
  k=side(g[i,j,1],g[i,j,2])
  if k is not None and k<.036:g[i,j,0]=max(g[i,j,0],k+.0012) # outside the teeth and gums, but not outside the ramus
for _ in range(10):g[1:-1,1:-1]=(g[:-2,1:-1]+g[2:,1:-1]+g[1:-1,:-2]+g[1:-1,2:]+4*g[1:-1,1:-1])/8
du,dv=np.gradient(g,axis=0),np.gradient(g,axis=1);n=np.cross(du,dv);n/=np.linalg.norm(n,axis=2,keepdims=True);n*=np.sign(n[U//2,V//2,0]);uu=np.linspace(0,1,U)[:,None];vv=np.linspace(0,1,V)[None]
h=(.0004+.0016*np.minimum(1,5*np.minimum(uu,1-uu))*np.minimum(1,5*np.minimum(vv,1-vv)))[...,None];v,f=shell(g+n*h,g-n*.0003);print('BUCCINATOR',np.round(v.min(0),3),np.round(v.max(0),3),'corner',np.round(corner,3));both('buccinator',v,f)
blob=bytearray();new=[]
for id,name,v,f,nr in items:
 v=np.asarray(v,'<f4');nr=normals(v.astype(float),f) if nr is None else nr
 def add(x):
  while len(blob)%4:blob.append(0)
  o=len(blob);blob.extend(x.tobytes());return o
 new.append({'id':id,'name':name,'conceptId':id,'system':'muscular','chunk':len(a['chunks']),'positions':add(v),'normals':add(np.rint(nr*32767).astype('<i2')),'indices':add(np.asarray(f,'<u4')),'vertexCount':len(v),'indexCount':int(np.asarray(f).size),'bounds':[v.min(0).tolist(),v.max(0).tolist()]});print('PART',id,name,len(v),len(f),np.round(v.min(0),3),np.round(v.max(0),3))
if not dry:
 sets=set(split);a['triangles']+=sum(p['indexCount']//3 for p in new)-sum(byid[i]['indexCount']//3 for i in sets);a['parts']=[p for p in a['parts'] if p['id'] not in sets]+new
 # The right half of the sphincter carried the name of its group.
 byid['FJ1450'].update(name='External anal sphincter',conceptId='FMA21930')
 for c in a['concepts']:c['elements']=[y for x in c['elements'] for y in split.get(x,[x])]
 a['concepts'].extend({'id':p['id'],'name':p['name'],'elements':[p['id']]} for p in new);z=gzip.compress(bytes(blob),9,mtime=0);a['chunks'].append({'url':'/models/more-muscles.bin','bytes':len(blob),'gzip':'/models/more-muscles.bin.gz','gzipBytes':len(z)})
 (out/'more-muscles.bin').write_bytes(blob);(out/'atlas.json').write_text(json.dumps(a,separators=(',',':'),ensure_ascii=False))
print('DONE','dry' if dry else 'written',len(blob))
