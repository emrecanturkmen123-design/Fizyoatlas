"""Append abdominal and deep back muscles from Z-Anatomy (CC BY-SA 4.0); existing geometry stays unchanged.
blender --background --factory-startup --disable-autoexec --python scripts/import-trunk-muscles.py -- SOURCE.blend ARCHIVE.zip [--dry]
The two reference bodies differ in trunk posture, so one scale and shift leaves up to 2 cm at the sacrum.
A smoothed thin-plate registration is fitted on named bones, then on the external oblique, which exists in
both models and guides the belly wall where no bone is near. The linea alba is never used for the fit.
"""
import bpy,numpy as np,json,sys,gzip,hashlib,re,datetime
from pathlib import Path
from mathutils.kdtree import KDTree
root=Path(__file__).resolve().parents[1];out=root/'public/models'
args=sys.argv[sys.argv.index('--')+1:];source,archive=map(Path,args[:2]);dry='--dry' in args
archive_hash=hashlib.sha256(archive.read_bytes()).hexdigest()
assert archive_hash=='e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736'
bpy.context.preferences.filepaths.use_scripts_auto_execute=False
STEMS=['Rectus abdominis muscle','Internal abdominal oblique muscle','Transversus abdominis muscle','Quadratus lumborum muscle','Multifidus lumborum muscle','Multifidus thoracis muscle','Multifidus colli muscle']
names=[s+'.'+side for s in STEMS for side in 'lr']
ORD=['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth','Eleventh','Twelfth']
bones={**{f'Vertebra {r}{i+1}':f'{ORD[i]} {w} vertebra' for r,w,k in [('C','cervical',range(2,7)),('T','thoracic',range(12)),('L','lumbar',range(5))] for i in k},'Sacrum':'Sacrum','Body of sternum':'Body of sternum'}
for side,word in [('l','Left'),('r','Right')]:
 bones['Hip bone.'+side]=word+' hip bone'
 for o in ORD:bones[f'{o} rib.{side}']=f'{word} {o.lower()} rib'
check=['External abdominal oblique muscle.l','External abdominal oblique muscle.r','Linea alba']
with bpy.data.libraries.load(str(source.resolve()),link=False) as (src,dst):
 missing=[n for n in names+list(bones)+check if n not in src.objects];assert not missing,missing
 dst.objects=names+list(bones)+check
for o in dst.objects:
 if o:bpy.context.collection.objects.link(o)
bpy.context.view_layer.update()
a=json.loads((out/'atlas.json').read_text());assert not any(p['id'].startswith('ZA-trunk-') for p in a['parts'])
cache={};byname={p['name'].lower():p for p in a['parts']}
def target(name):
 p=byname[name.lower()]
 b=cache.setdefault(p['chunk'],(root/'public'/a['chunks'][p['chunk']]['url'].lstrip('/')).read_bytes())
 return np.frombuffer(b,'<f4',p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float)
def mesh(name,ratio=None):
 o=bpy.data.objects[name]
 if ratio:
  mod=o.modifiers.new('reduce','DECIMATE');mod.ratio=ratio;bpy.context.view_layer.update()
 ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=ev.to_mesh();m.calc_loop_triangles()
 v=np.array([o.matrix_world@x.co for x in m.vertices],dtype=float)[:,[0,2,1]];v[:,2]*=-1
 f=np.array([t.vertices for t in m.loop_triangles],dtype=np.uint32)
 if o.matrix_world.to_3x3().determinant()<0:f=f[:,[0,2,1]]
 ev.to_mesh_clear();return v,f
def tree(v):
 t=KDTree(len(v));[t.insert(x,i) for i,x in enumerate(v)];t.balance();return t
def gaps(v,w):
 t=tree(w);return np.array([t.find(x)[2] for x in v])
def similarity(x,y):
 """Least-squares rotation, uniform scale and shift."""
 mx,my=x.mean(0),y.mean(0);u,s,vt=np.linalg.svd((y-my).T@(x-mx));d=np.diag([1,1,np.sign(np.linalg.det(u@vt))])
 r=u@d@vt;k=(s*np.diag(d)).sum()/((x-mx)**2).sum();return lambda p:(p-mx)@r.T*k+my
reg=json.loads((out/'supplement-source.json').read_text())['transform'];scale,shift=reg['scale'],np.array(reg['translation'])
base=lambda v:v*scale+shift
rng=np.random.default_rng(7);A=[];B=[];bonefit=[]
for s,t in bones.items():
 v=base(mesh(s)[0]);w=target(t);sample=v[rng.choice(len(v),min(400,len(v)),replace=False)];tr=tree(w)
 move=lambda p,c=w.mean(0)-v.mean(0):p+c
 for _ in range(30): # rigid + scale closest-point fit of each named bone to the same named bone
  q=move(sample);near=np.array([tr.find(x)[0] for x in q]);move=similarity(sample,near)
 q=move(sample);bonefit.append(np.median([tr.find(x)[2] for x in q]))
 keep=np.unique(np.concatenate([sample.argmin(0),sample.argmax(0),rng.choice(len(sample),6,replace=False)]))
 A.append(sample[keep]);B.append(q[keep])
A=np.concatenate(A);B=np.concatenate(B)
def tps(x,y,smooth):
 n=len(x);K=np.linalg.norm(x[:,None]-x[None],axis=2);P=np.c_[np.ones(n),x]
 M=np.block([[-K+smooth*np.eye(n),P],[P.T,np.zeros((4,4))]]);c=np.linalg.solve(M,np.r_[y-x,np.zeros((4,3))])
 return lambda v:np.concatenate([p-np.linalg.norm(p[:,None]-x[None],axis=2)@c[:n]+np.c_[np.ones(len(p)),p]@c[n:] for p in np.array_split(v,max(1,len(v)//2000))])
warp=tps(A,B,.15)
pairs=list(zip(check,['Left external oblique','Right external oblique','Linea alba']));report={}
for n,t in pairs[:2]:
 v=base(mesh(n)[0]);s=v[rng.choice(len(v),140,replace=False)];w=target(t);tr=tree(w)
 for _ in range(4):
  fit=tps(np.r_[A,s],np.r_[B,np.array([tr.find(x)[0] for x in warp(s)])],.15);warp=fit
 A=np.r_[A,s];B=np.r_[B,np.array([tr.find(x)[0] for x in warp(s)])];warp=tps(A,B,.15)
for n,t in pairs:
 v=base(mesh(n)[0]);v=v[::5] if len(v)>1000 else v;w=target(t);report[t]=[[round(float(np.percentile(gaps(x,w),q))*1000,1) for q in(50,90)] for x in(v,warp(v))]
bonegap=[[float(np.median(gaps(f(base(mesh(s)[0])[::4]),target(t))))*1000 for f in(lambda x:x,warp)] for s,t in bones.items()]
print('BONE median mm before/after',np.round(np.mean(bonegap,0),2),'worst',np.round(np.max(bonegap,0),2));print('CHECK [median,p90] before/after',report)
blob=bytearray();parts=[];new=[]
for n in names:
 raw=len(bpy.data.objects[n].data.vertices);v,f=mesh(n,.5 if raw>10000 else None);plain=base(v);v=warp(plain)
 normals=np.zeros_like(v);tri=v[f];fn=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
 for i in range(3):np.add.at(normals,f[:,i],fn)
 normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-12)
 display=('Left ' if n.endswith('.l') else 'Right ')+n[:-2].replace(' muscle','').replace('Internal abdominal oblique','Internal oblique').lower()
 key='ZA-trunk-'+display.lower().replace(' ','-');hashes={}
 def add(values,dtype,label):
  while len(blob)%4:blob.append(0)
  b=np.asarray(values,dtype=dtype).tobytes();o=len(blob);blob.extend(b);hashes[label+'SHA256']=hashlib.sha256(b).hexdigest();return o
 new.append({'id':key,'name':display,'conceptId':key,'system':'muscular','chunk':len(a['chunks']),'positions':add(v,'<f4','positions'),'normals':add(np.rint(normals*32767),'<i2','normals'),'indices':add(f,'<u4','indices'),'vertexCount':len(v),'indexCount':int(f.size),'bounds':[v.min(0).tolist(),v.max(0).tolist()],'source':'Z-Anatomy / BodyParts3D','license':'CC-BY-SA-4.0','sourceObject':n})
 parts.append({'id':key,'object':n,'sourceVertices':raw,'vertices':len(v),'triangles':len(f),**hashes})
 print('PART',display,len(v),len(f),'moved mm max',round(float(np.linalg.norm(v-plain,axis=1).max())*1000,1),np.round(v.min(0),3),np.round(v.max(0),3))
def depth(part,outer):
 'Share of a muscle that lies closer to the trunk axis than the nearest point of the outer layer.'
 b=bytes(blob);v=np.frombuffer(b,'<f4',part['vertexCount']*3,part['positions']).reshape(-1,3)[::7].astype(float);tr=tree(outer);axis=np.array([0,0,-.02])
 q=np.array([tr.find(x)[0] for x in v]);rad=lambda x:np.hypot(x[:,0],x[:,2]-axis[2]);return round(float((rad(v)<=rad(q)+.001).mean()),3)
for side in ('Left','Right'):
 get=lambda s:next(p for p in new if p['name']==side+' '+s);pos=lambda p:np.frombuffer(bytes(blob),'<f4',p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float)
 print('LAYERS',side,'internal inside external',depth(get('internal oblique'),target(side+' external oblique')),'transversus inside internal',depth(get('transversus abdominis'),pos(get('internal oblique'))),'transversus inside external',depth(get('transversus abdominis'),target(side+' external oblique')))
z=gzip.compress(bytes(blob),compresslevel=9,mtime=0);print('SIZE',len(blob),len(z))
if not dry:
 a['parts'].extend(new);a['concepts'].extend({'id':p['id'],'name':p['name'],'elements':[p['id']]} for p in new)
 a['chunks'].append({'url':'/models/trunk-muscles.bin','bytes':len(blob),'gzip':'/models/trunk-muscles.bin.gz','gzipBytes':len(z)});a['triangles']+=sum(p['triangles'] for p in parts)
 (out/'trunk-muscles.bin').write_bytes(blob);(out/'trunk-muscles.bin.gz').write_bytes(z);(out/'atlas.json').write_text(json.dumps(a,separators=(',',':'),ensure_ascii=False))
 (out/'trunk-muscles-source.json').write_text(json.dumps({'source':'https://github.com/Z-Anatomy/Models-of-human-anatomy','archiveURL':'https://raw.githubusercontent.com/Z-Anatomy/Models-of-human-anatomy/master/Z-Anatomy.zip','archiveSHA256':archive_hash,'retrieved':str(datetime.date.today()),'license':'CC-BY-SA-4.0','authors':['Gauthier Kervyn / Z-Anatomy','BodyParts3D / The Database Center for Life Science'],'transform':{**reg,'trunkRegistration':'Smoothed thin-plate registration fitted on named vertebrae, ribs, sternum, sacrum, hip bones and the external oblique','boneMedianGapMm':{'before':round(float(np.mean(bonegap,0)[0]),2),'after':round(float(np.mean(bonegap,0)[1]),2)},'surfaceCheck':{'note':'[median, 90th percentile] surface gap in mm, before and after. External oblique guides the fit; linea alba is never used for it','gapsMm':report}},'adaptations':['Embedded script execution disabled','Loaded only named source objects and registration bones','Trunk registration bends the source surfaces to the reference skeleton; positions are approximate','Surfaces above 10,000 vertices reduced to about half','Triangulated and quantized normals'],'parts':parts,'sha256':hashlib.sha256(blob).hexdigest()},indent=2,ensure_ascii=False))
print('DONE',len(parts),'dry' if dry else 'written')
