"""Append the muscles of the face and jaw and the dorsal interossei of the foot from Z-Anatomy (CC BY-SA 4.0).
blender --background --factory-startup --disable-autoexec --python scripts/import-face-muscles.py -- SOURCE.blend ARCHIVE.zip [--dry]
Existing geometry stays unchanged. The skull and the feet of both models come from the same BodyParts3D bones, so one
similarity (scale, turn and shift) per region lays them on each other; nothing is bent, and no shape is made by hand.
"""
import bpy,numpy as np,json,sys,gzip,hashlib,datetime
from pathlib import Path
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
root=Path(__file__).resolve().parents[1];out=root/'public/models'
args=sys.argv[sys.argv.index('--')+1:];source,archive=map(Path,args[:2]);dry='--dry' in args
archive_hash=hashlib.sha256(archive.read_bytes()).hexdigest()
assert archive_hash=='e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736'
bpy.context.preferences.filepaths.use_scripts_auto_execute=False
# Source object -> name in the atlas; %s is the side. The source leaves out the buccinator and the muscles of the ear.
FACE={'Frontalis muscle':'Frontal belly of %s occipitofrontalis','Occipitalis muscle':'Occipital belly of %s occipitofrontalis','Temporoparietalis muscle':'%s temporoparietalis',
 'Orbital part of orbicularis oculi':'Orbital part of %s orbicularis oculi','Palpebral part of orbicularis oculi':'Palpebral part of %s orbicularis oculi',
 'Corrugator supercilii':'%s corrugator supercilii','Procerus muscle':'%s procerus','Nasalis muscle':'%s nasalis','Depressor septi nasi':'%s depressor septi nasi',
 'Levator nasolabialis':'%s levator labii superioris alaeque nasi','Levator labii superioris':'%s levator labii superioris','Levator anguli oris':'%s levator anguli oris',
 'Zygomaticus major muscle':'%s zygomaticus major','Zygomaticus minor muscle':'%s zygomaticus minor','Risorius muscle':'%s risorius','Orbicularis oris muscle':'%s orbicularis oris',
 'Depressor anguli oris':'%s depressor anguli oris','Depressor labii inferioris':'%s depressor labii inferioris','Mentalis muscle':'%s mentalis',
 'Superficial part of masseter':'Superficial part of %s masseter','Deep part of masseter':'Deep part of %s masseter','Temporalis muscle':'%s temporalis','Medial pterygoid muscle':'%s medial pterygoid',
 'Superior head of lateral pterygoid muscle':'Superior head of %s lateral pterygoid','Inferior head of lateral pterygoid muscle':'Inferior head of %s lateral pterygoid'}
# Bones without inner surfaces steer the fit; the others only check it.
SKULL={'Frontal bone':'frontal bone','Occipital bone':'occipital bone','Sphenoid bone':'sphenoid bone','Zygomatic bone.l':'left zygomatic bone','Zygomatic bone.r':'right zygomatic bone','Maxilla.l':'left maxilla','Maxilla.r':'right maxilla','Parietal bone.l':'left parietal bone','Parietal bone.r':'right parietal bone'}
CHECK={'Mandible':'mandible','Temporal bone.l':'left temporal bone','Temporal bone.r':'right temporal bone','Nasal bone.l':'left nasal bone','Nasal bone.r':'right nasal bone'}
ORD=['First','Second','Third','Fourth','Fifth'];SIDES=[('l','left'),('r','right')]
foot=lambda s,w:{**{f'{o} metatarsal bone.{s}':f'{w} {o.lower()} metatarsal bone' for o in ORD},**{f'{c} cuneiform bone.{s}':f'{w} {c.lower()} cuneiform bone' for c in('Medial','Intermediate','Lateral')},f'Cuboid bone.{s}':f'{w} cuboid bone',f'Calcaneus.{s}':f'{w} calcaneus'}
INTEROSSEI='Dorsal interossei muscles of foot'
want=[f'{n}.{s}' for n in [*FACE,INTEROSSEI] for s,_ in SIDES]+[*SKULL,*CHECK]+[n for s,w in SIDES for n in foot(s,w)]
with bpy.data.libraries.load(str(source.resolve()),link=False) as (src,dst):
 missing=[n for n in want if n not in src.objects];assert not missing,missing
 dst.objects=list(want)
for o in dst.objects:bpy.context.collection.objects.link(o)
bpy.context.view_layer.update()
a=json.loads((out/'atlas.json').read_text());assert not any(p['id'].startswith(('ZA-face-','ZA-foot-')) for p in a['parts'])
byname={p['name'].lower():p for p in a['parts']};cache={}
def site(name):
 p=byname[name];b=cache.setdefault(p['chunk'],(root/'public'/a['chunks'][p['chunk']]['url'].lstrip('/')).read_bytes())
 return np.frombuffer(b,'<f4',p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float),np.frombuffer(b,'<u4',p['indexCount'],p['indices']).reshape(-1,3)
def mesh(name):
 o=bpy.data.objects[name];m=o.data;m.calc_loop_triangles();v=np.array([o.matrix_world@x.co for x in m.vertices],dtype=float)[:,[0,2,1]];v[:,2]*=-1
 f=np.array([t.vertices for t in m.loop_triangles],dtype=np.uint32);return v,f[:,[0,2,1]] if o.matrix_world.to_3x3().determinant()<0 else f
def similarity(x,y):
 mx,my=x.mean(0),y.mean(0);u,s,vt=np.linalg.svd((y-my).T@(x-mx));d=np.diag([1,1,np.sign(np.linalg.det(u@vt))]);r=u@d@vt;k=(s*np.diag(d)).sum()/((x-mx)**2).sum();return k,r,my-k*(mx@r.T)
def region(fit,check={}):
 """One scale, turn and shift for all bones of the region, by closest points; the farthest 15 % are left out of each round."""
 rng=np.random.default_rng(1);X=[];tag=[];tree={s:BVHTree.FromPolygons(*(q.tolist() for q in site(t))) for s,t in fit.items()}
 for s in fit:v=mesh(s)[0];X.append(v[rng.choice(len(v),min(600,len(v)),replace=False)]);tag+=[s]*len(X[-1])
 X=np.concatenate(X);S=np.concatenate([mesh(s)[0] for s in fit]);W=np.concatenate([site(t)[0] for t in fit.values()]);k=np.ptp(W,0)[1]/np.ptp(S,0)[1];r=np.eye(3);t=(W.min(0)+W.max(0))/2-k*(S.min(0)+S.max(0))/2
 for _ in range(80):
  h=[tree[g].find_nearest(p) for g,p in zip(tag,k*X@r.T+t)];d=np.array([x[3] for x in h]);ok=d<=np.percentile(d,85);k,r,t=similarity(X[ok],np.array([x[0] for x in h])[ok])
 move=lambda v:k*v@r.T+t;gap={}
 for s,name in {**fit,**check}.items(): # from the site bone to the nearest source vertex, so that inner surfaces of the source do not count
  q=move(mesh(s)[0]);tr=KDTree(len(q));[tr.insert(x,i) for i,x in enumerate(q)];tr.balance();e=[tr.find(x)[2]*1000 for x in site(name)[0][::4]];gap[name]=[round(float(np.percentile(e,p)),2) for p in(50,90)]
 d=np.array([tree[g].find_nearest(p)[3] for g,p in zip(tag,move(X))])*1000;turn=float(np.degrees(np.arccos(np.clip((np.trace(r)-1)/2,-1,1))))
 return move,{'scale':float(k),'turnDegrees':round(turn,3),'rotation':r.tolist(),'translation':t.tolist(),'sourceToSiteMm':{'median':round(float(np.median(d)),2),'p90':round(float(np.percentile(d,90)),2)},'siteToSourceVertexMm':gap}
def pieces(n,f):
 r=np.arange(n)
 while True:
  low=r[f].min(1);q=r.copy()
  for i in range(3):np.minimum.at(q,f[:,i],low)
  q=q[q]
  if (q==r).all():return r
  r=q
def write(file,items,transform,note):
 blob=bytearray();parts=[];new=[]
 for display,obj,v,f in items:
  tri=v[f];fn=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);normals=np.zeros_like(v)
  assert np.einsum('ij,ij->i',tri[:,0]-v.mean(0),fn).sum()>0,display+' faces look inwards'
  for i in range(3):np.add.at(normals,f[:,i],fn)
  normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-12);hashes={};key=f"ZA-{note}-"+display.lower().replace(' ','-')
  def add(values,dtype,label):
   while len(blob)%4:blob.append(0)
   b=np.asarray(values,dtype=dtype).tobytes();o=len(blob);blob.extend(b);hashes[label+'SHA256']=hashlib.sha256(b).hexdigest();return o
  new.append({'id':key,'name':display,'conceptId':key,'system':'muscular','chunk':len(a['chunks']),'positions':add(v,'<f4','positions'),'normals':add(np.rint(normals*32767),'<i2','normals'),'indices':add(f,'<u4','indices'),'vertexCount':len(v),'indexCount':int(f.size),'bounds':[v.min(0).tolist(),v.max(0).tolist()],'source':'Z-Anatomy / BodyParts3D','license':'CC-BY-SA-4.0','sourceObject':obj})
  parts.append({'id':key,'object':obj,'vertices':len(v),'triangles':len(f),**hashes});print('PART',display,len(v),len(f),np.round(v.min(0),3),np.round(v.max(0),3))
 z=gzip.compress(bytes(blob),compresslevel=9,mtime=0);print('SIZE',file,len(blob),len(z))
 if dry:return
 a['parts'].extend(new);a['concepts'].extend({'id':p['id'],'name':p['name'],'elements':[p['id']]} for p in new);a['chunks'].append({'url':f'/models/{file}.bin','bytes':len(blob),'gzip':f'/models/{file}.bin.gz','gzipBytes':len(z)});a['triangles']+=sum(p['triangles'] for p in parts)
 (out/f'{file}.bin').write_bytes(blob)
 (out/f'{file}-source.json').write_text(json.dumps({'source':'https://github.com/Z-Anatomy/Models-of-human-anatomy','archiveURL':'https://raw.githubusercontent.com/Z-Anatomy/Models-of-human-anatomy/master/Z-Anatomy.zip','archiveSHA256':archive_hash,'retrieved':'2026-12-19','imported':str(datetime.date.today()),'license':'CC-BY-SA-4.0','authors':['Gauthier Kervyn / Z-Anatomy','BodyParts3D / The Database Center for Life Science'],'transform':{'axes':'x,z,-y',**transform},'adaptations':['Embedded script execution disabled','Loaded only named source objects and registration bones','One similarity per region, fitted on the bones both models share; no bending','Triangulated and quantized normals; vertices not reduced'],'parts':parts,'sha256':hashlib.sha256(blob).hexdigest()},indent=2,ensure_ascii=False))
head,how=region(SKULL,CHECK);print('HEAD',json.dumps(how))
cap=lambda s:s[0].upper()+s[1:]
write('face-muscles',[(cap(n%w),f'{o}.{s}',head(mesh(f'{o}.{s}')[0]),mesh(f'{o}.{s}')[1]) for o,n in FACE.items() for s,w in SIDES],how,'face')
items=[];moves={}
for s,w in SIDES:
 move,moves[w]=region(foot(s,w));print('FOOT',w,json.dumps(moves[w]));v,f=mesh(f'{INTEROSSEI}.{s}');r=pieces(len(v),f);v=move(v);ids=sorted(np.unique(r[f[:,0]]),key=lambda c:abs(v[r==c][:,0].mean()));assert len(ids)==4
 # The source keeps all four in one object; its loose pieces lie in the four spaces between the metatarsals, medial first.
 for o,c in zip(ORD,ids):
  g=f[r[f[:,0]]==c];u,i=np.unique(g,return_inverse=True);items.append((f'{o} dorsal interosseous of {w} foot',f'{INTEROSSEI}.{s}',v[u],i.reshape(-1,3).astype(np.uint32)))
write('foot-interossei',items,{'left':moves['left'],'right':moves['right']},'foot')
if not dry:(out/'atlas.json').write_text(json.dumps(a,separators=(',',':'),ensure_ascii=False))
print('DONE','dry' if dry else 'written')
