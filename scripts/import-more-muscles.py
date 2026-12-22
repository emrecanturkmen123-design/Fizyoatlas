"""Give the hand's lumbricals and interossei one part each, add extensor digitorum brevis from Z-Anatomy (CC BY-SA 4.0),
and add two APPROXIMATE muscles that neither BodyParts3D nor Z-Anatomy holds: psoas minor and buccinator.
blender --background --factory-startup --disable-autoexec --python scripts/import-more-muscles.py -- SOURCE.blend [--dry]
     ... -- --buccinator [--dry]   redraws only the buccinator in the finished model
Run it after import-face-muscles.py. The hand keeps its shape: the loose pieces of the three sets become parts.
The two approximate muscles are plain bands between the bones they join, laid on the surfaces next to them.
"""
import bpy,numpy as np,json,sys,gzip,hashlib
from pathlib import Path
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parents[1];out=root/'public/models'
args=sys.argv[sys.argv.index('--')+1:];source=Path(args[0]) if args else None;dry='--dry' in args;only='--buccinator' in args
a=json.loads((out/'atlas.json').read_text());assert dry or only or not any(p['id'].startswith('ZA-foot-left-extensor') for p in a['parts'])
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
if only:source=None
if not only:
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
if not only:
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
# Buccinator: a thin sheet from the outer face of both jaws beside the molars and from the pterygomandibular raphe, narrowing to the corner of the mouth.
raphe=site(byname['left pterygomandibular raphe'])[0];lip=site(byname['left orbicularis oris'])[0];teeth=[n for n in byname if n.startswith('left') and n.endswith('tooth')];jaw=tree('left maxilla','mandible',*teeth);crown=tree(*teeth);bone=tree('left maxilla',*teeth);ramus=tree('mandible')
corner=np.array([.0250,1.5372,.0705]) # behind the edge of orbicularis oris, at the corner of the mouth
lo,hi=raphe[raphe[:,1].argmin()],raphe[raphe[:,1].argmax()];U,V=54,49;GAP=.0007
upper=[hi,[0,1.5600,.032],[0,1.5585,.041],[0,1.5535,.0475],[0,1.5478,.054],[0,1.5432,.061],[0,1.5402,.0665],corner+[0,.0006,0]];lower=[lo,[0,1.5330,.0375],[0,1.5235,.0425],[0,1.5250,.0475],[0,1.5296,.053],[0,1.5332,.060],[0,1.5352,.0665],corner+[0,-.0006,0]]
def side(y,z,t=jaw):
 h=t.ray_cast([.09,y,z],[-1,0,0]);return h[0][0] if h[0] is not None else None
def edge(e,t):
 """In front of the molars the edge is free: it runs straight to the corner of the mouth, clear of the teeth."""
 e=[np.array(p,float) for p in e];held=[p for p in e[1:-1] if p[2]<.045];last=held[-1]
 for p in held:p[0]=side(p[1],p[2],t)+GAP
 for p in e[1:-1]:
  if p[2]>=.045:p[0]=last[0]+(e[-1][0]-last[0])*(p[2]-last[2])/(e[-1][2]-last[2])
 e=smooth(e,U);low=np.full(U,-1.)
 for i,p in enumerate(e[1:-1],1):
  free=p[2]>.046;k=[q for q in(side(p[1]+a,p[2]+c,crown if free else t) for a in(-.0012,0,.0012) for c in(-.0012,0,.0012)) if q is not None]
  if k and (free or t is bone or p[2]>.041):low[i]=max(k)+(.0015 if free else GAP)
 for _ in range(60):e[1:-1,0]=np.maximum((e[:-2,0]+2*e[1:-1,0]+e[2:,0])/4 if _ else e[1:-1,0],low[1:-1])
 return e
E1,E2=edge(lower,jaw),edge(upper,bone);w=np.linspace(0,1,V)[None,:,None];g=E1[:,None]*(1-w)+E2[:,None]*w
# the face of teeth and gums (not the ramus, which lies outside the sheet) is an obstacle; the sheet is drawn tight over it like a membrane
wall=np.full((U,V),-1.);roof=np.full((U,V),1.)
for i in range(1,U):
 for j in range(V):
  k=[s for s in(side(g[i,j,1]+a,g[i,j,2]+c) for a in(-.0008,0,.0008) for c in(-.0008,0,.0008)) if s is not None and s<.036]+[s for s in(side(g[i,j,1]+a,g[i,j,2]+c,crown) for a in(-.0012,0,.0012) for c in(-.0012,0,.0012)) if s is not None]
  if k:wall[i,j]=max(k)+(.0015 if g[i,j,2]>.046 else GAP)
  h=[ramus.ray_cast([.024,g[i,j,1]+a,g[i,j,2]+c],[1,0,0]) for a in(-.001,0,.001) for c in(-.001,0,.002)];h=[q[0][0] for q in h if q[0] is not None and q[1][0]<0 and q[0][0]>.029]
  if h and wall[i,j]<0:roof[i,j]=min(h)-.0015 # behind the last molar it runs on the inner side of the ramus
for _ in range(600):
 g[1:-1,1:-1,0]=(g[:-2,1:-1,0]+g[2:,1:-1,0]+g[1:-1,:-2,0]+g[1:-1,2:,0])/4;g[1:-1,1:-1,0]=np.maximum(np.minimum(g[1:-1,1:-1,0],roof[1:-1,1:-1]),wall[1:-1,1:-1])
for _ in range(2):s=g[...,0].copy();s[1:-1,1:-1]=(g[:-2,1:-1,0]+g[2:,1:-1,0]+g[1:-1,:-2,0]+g[1:-1,2:,0]+4*g[1:-1,1:-1,0])/8;g[1:-1,1:-1,0]=np.maximum(np.minimum(s,roof),wall)[1:-1,1:-1]
for _ in range(30):s=g[...,0].copy();s[1:-1,1:-1]=(g[:-2,1:-1,0]+g[2:,1:-1,0]+g[1:-1,:-2,0]+g[1:-1,2:,0]+4*g[1:-1,1:-1,0])/8;g[1:-1,1:-1,0]=np.maximum(s,wall)[1:-1,1:-1] # no dents where the ramus comes close
du,dv=np.gradient(g,axis=0),np.gradient(g,axis=1);n=np.cross(du,dv);n/=np.linalg.norm(n,axis=2,keepdims=True);n*=np.sign(n[U//2,V//2,0]);uu=np.linspace(0,1,U)[:,None];vv=np.linspace(0,1,V)[None]
# fibres run together towards the corner of the mouth; the sheet thins out there and at its edges
rng=np.random.default_rng(5);wave=np.interp(uu,np.linspace(0,1,6),rng.uniform(-.35,.35,6));phase=vv*11+wave*np.sin(np.pi*vv)+np.interp(vv,np.linspace(0,1,8),rng.uniform(-.5,.5,8));ridge=np.abs(np.sin(np.pi*phase))**.6
h=(.00012+.00095*np.minimum(1,7*uu)**.6*np.interp(uu,[0,.45,.75,1],[1,1,.62,.12])*np.maximum(0,1-(2*vv-1)**4)**.7*(1-.42*(1-ridge)))[...,None];v,f=shell(g+n*h,g)
inside=[p for p in v if (lambda q,m,i,d:d<.01 and (np.array(p)-np.array(q))@np.array(m)<0)(*crown.find_nearest(p))];cut={k:len(t.overlap(BVHTree.FromPolygons(v.tolist(),f.tolist()))) for k,t in(('teeth',crown),('maxilla',tree('left maxilla')),('mandible',ramus))}
print('BUCCINATOR',np.round(v.min(0),3),np.round(v.max(0),3),'thickness mm',round(h.min()*1000,2),round(h.max()*1000,2),'crown nearest mm',round(min(crown.find_nearest(p)[3] for p in v)*1000,2),'points inside teeth',len(inside),'crossing triangles',cut);both('buccinator',v,f)
if '--preview' in args:np.savez(args[args.index('--preview')+1],v_b=v,f_b=f)
if only: # keep the other parts of the file as they are
 keep=next(i for i,c in enumerate(a['chunks']) if c['url'].endswith('/more-muscles.bin'));old={i[0] for i in items}
 same=[(p['id'],p['name'],*site(p),np.frombuffer(raw(p),'<i2',p['vertexCount']*3,p['normals']).reshape(-1,3)/32767) for p in a['parts'] if p['chunk']==keep and p['id'] not in old];items=same+items
blob=bytearray();new=[]
for id,name,v,f,nr in items:
 v=np.asarray(v,'<f4');nr=normals(v.astype(float),f) if nr is None else nr
 def add(x):
  while len(blob)%4:blob.append(0)
  o=len(blob);blob.extend(x.tobytes());return o
 new.append({'id':id,'name':name,'conceptId':id,'system':'muscular','chunk':len(a['chunks']),'positions':add(v),'normals':add(np.rint(nr*32767).astype('<i2')),'indices':add(np.asarray(f,'<u4')),'vertexCount':len(v),'indexCount':int(np.asarray(f).size),'bounds':[v.min(0).tolist(),v.max(0).tolist()]});print('PART',id,name,len(v),len(f),np.round(v.min(0),3),np.round(v.max(0),3))
if only and not dry:
 (out/'more-muscles.bin').write_bytes(blob);fresh={p['id']:p for p in new};a['chunks'][keep]={'url':'/models/more-muscles.bin','bytes':len(blob)}
 for p in a['parts']:
  if p['id'] in fresh:a['triangles']+=(fresh[p['id']]['indexCount']-p['indexCount'])//3;p.update({k:v for k,v in fresh[p['id']].items() if k!='chunk'})
 (out/'atlas.json').write_text(json.dumps(a,separators=(',',':'),ensure_ascii=False))
elif not dry:
 sets=set(split);a['triangles']+=sum(p['indexCount']//3 for p in new)-sum(byid[i]['indexCount']//3 for i in sets);a['parts']=[p for p in a['parts'] if p['id'] not in sets]+new
 # The right half of the sphincter carried the name of its group.
 byid['FJ1450'].update(name='External anal sphincter',conceptId='FMA21930')
 for c in a['concepts']:c['elements']=[y for x in c['elements'] for y in split.get(x,[x])]
 a['concepts'].extend({'id':p['id'],'name':p['name'],'elements':[p['id']]} for p in new);z=gzip.compress(bytes(blob),9,mtime=0);a['chunks'].append({'url':'/models/more-muscles.bin','bytes':len(blob),'gzip':'/models/more-muscles.bin.gz','gzipBytes':len(z)})
 (out/'more-muscles.bin').write_bytes(blob);(out/'atlas.json').write_text(json.dumps(a,separators=(',',':'),ensure_ascii=False))
print('DONE','dry' if dry else 'written',len(blob))
