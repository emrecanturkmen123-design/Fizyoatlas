"""Append ligaments, the glenoid labrum, the plantar aponeurosis and the triceps tendon from Z-Anatomy (CC BY-SA 4.0).
blender --background --factory-startup --disable-autoexec --python scripts/import-ligaments.py -- SOURCE.blend ARCHIVE.zip GROUP [--dry]
GROUP is one of shoulder, ankle, elbow, pelvis, spine. Existing geometry stays unchanged and no shape is made by hand.
Both models come from the same BodyParts3D bones, but the bones stand slightly differently. Every bone gets its own scale,
turn and shift; a point of a ligament follows the bones it joins, the nearer bone more, so both ends stay on their bones.
"""
import bpy,numpy as np,json,sys,gzip,hashlib,datetime
from pathlib import Path
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parents[1];out=root/'public/models'
args=sys.argv[sys.argv.index('--')+1:];source,archive,group=Path(args[0]),Path(args[1]),args[2];dry='--dry' in args
archive_hash=hashlib.sha256(archive.read_bytes()).hexdigest()
assert archive_hash=='e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736'
bpy.context.preferences.filepaths.use_scripts_auto_execute=False
SIDES=[('l','left'),('r','right')];ORD=['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth','Eleventh','Twelfth']
VERTEBRAE={'Atlas (C1)':'atlas','Axis (C2)':'axis',**{f'Vertebra {l}{i}':f'{ORD[i-1].lower()} {w} vertebra' for l,w,r in(('C','cervical',range(3,8)),('T','thoracic',range(1,13)),('L','lumbar',range(1,6))) for i in r},'Sacrum':'sacrum'}
TOES={f'{o} metatarsal bone':f'%s {o.lower()} metatarsal bone' for o in ORD[:5]}
# name in the atlas (%s is the side) -> source objects, and the bones it joins: source bone -> atlas bone. '#Tendon' takes only the faces of that material.
GROUPS={
 'shoulder':{
  '%s glenohumeral ligaments':(['Superior glenohumeral ligament','Middle glenohumeral ligament','Inferior glenohumeral ligament'],{'Scapula':'%s scapula','Humerus':'%s humerus'}),
  '%s glenoid labrum':(['Glenoid labrum'],{'Scapula':'%s scapula'}),
  '%s acromioclavicular ligament':(['Acromioclavicular ligament'],{'Scapula':'%s scapula','Clavicle':'%s clavicle'}),
  '%s coracoclavicular ligament':(['Conoid ligament','Trapezoid ligament'],{'Scapula':'%s scapula','Clavicle':'%s clavicle'}),
  '%s coracoacromial ligament':(['Coraco-acromial ligament'],{'Scapula':'%s scapula'})},
 'ankle':{
  '%s deltoid ligament of ankle':(['Tibionavicular ligament','Tibiocalcaneal ligament','Posterior tibiotalar ligament'],{'Tibia':'%s tibia','Talus':'%s talus','Calcaneus':'%s calcaneus','Navicular bone':'navicular bone of %s foot'}),
  '%s tibiofibular ligaments':(['Anterior tibiofibular ligament','Posterior tibiofibular ligament','Transverse tibiofibular ligament'],{'Tibia':'%s tibia','Fibula':'%s fibula'}),
  '%s spring ligament':(['Plantar calcaneonavicular ligament'],{'Calcaneus':'%s calcaneus','Navicular bone':'navicular bone of %s foot'}),
  '%s plantar aponeurosis':(['Plantar aponeurosis'],{'Calcaneus':'%s calcaneus',**TOES})},
 'elbow':{
  '%s triceps tendon':(['Long head of triceps brachii#Tendon','Lateral head of triceps brachii#Tendon','Medial head of triceps brachii#Tendon'],{'Humerus':'%s humerus','Ulna':'%s ulna'}),
  '%s ulnar collateral ligament of elbow':(['Ulnar collateral ligament'],{'Humerus':'%s humerus','Ulna':'%s ulna'}),
  '%s radial collateral ligament of elbow':(['Radial collateral ligament'],{'Humerus':'%s humerus','Radius':'%s radius'}),
  '%s annular ligament of radius':(['Annular ligament of radius'],{'Radius':'%s radius','Ulna':'%s ulna'})},
 'pelvis':{
  '%s sacroiliac ligaments':(['Anterior sacro-iliac ligament','Interosseous sacro-iliac ligament','Posterior sacro-iliac ligament'],{'Hip bone':'%s hip bone','Sacrum':'sacrum'}),
  '%s iliofemoral ligament':(['Descending part of iliofemoral ligament','Transverse part of iliofemoral ligament'],{'Hip bone':'%s hip bone','Femur':'%s femur'}),
  '%s sacrotuberous ligament':(['Sacrotuberous ligament'],{'Hip bone':'%s hip bone','Sacrum':'sacrum'}),
  '%s inguinal ligament':(['Inguinal ligament'],{'Hip bone':'%s hip bone'})},
 'spine':{n:([o],VERTEBRAE) for n,o in(('Anterior longitudinal ligament',)*2,('Posterior longitudinal ligament',)*2,('Ligamenta flava',)*2,('Interspinous ligaments',)*2,('Supraspinous ligament',)*2)}}
table=GROUPS[group];MIDLINE={'Sacrum',*VERTEBRAE}
src_name=lambda n,s:n if s is None or n in MIDLINE else f'{n}.{s}'
items=[(n%w if '%s' in n else n,[src_name(o.split('#')[0],s)+('#'+o.split('#')[1] if '#' in o else '') for o in objs],{src_name(b,s):(t%w if '%s' in t else t) for b,t in bones.items()}) for n,(objs,bones) in table.items() for s,w in (SIDES if '%s' in n else [(None,None)])]
want=sorted({o.split('#')[0] for _,objs,_ in items for o in objs}|{b for *_,bones in items for b in bones})
with bpy.data.libraries.load(str(source.resolve()),link=False) as (src,dst):
 missing=[n for n in want if n not in src.objects];assert not missing,missing
 dst.objects=list(want)
for o in dst.objects:bpy.context.collection.objects.link(o)
bpy.context.view_layer.update();graph=bpy.context.evaluated_depsgraph_get()
a=json.loads((out/'atlas.json').read_text());assert dry or not any(p['id'].startswith('ZA-ligament-'+group) for p in a['parts'])
byname={p['name'].lower():p for p in a['parts'] if p['system']=='skeletal'};cache={}
def site(name):
 p=byname[name];b=cache.setdefault(p['chunk'],(root/'public'/a['chunks'][p['chunk']]['url'].lstrip('/')).read_bytes())
 return np.frombuffer(b,'<f4',p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float),np.frombuffer(b,'<u4',p['indexCount'],p['indices']).reshape(-1,3)
def mesh(name,evaluated=False):
 name,_,material=name.partition('#');o=bpy.data.objects[name];holder=o.evaluated_get(graph) if evaluated else o;m=holder.to_mesh();m.calc_loop_triangles()
 v=np.array([o.matrix_world@x.co for x in m.vertices],dtype=float)[:,[0,2,1]];v[:,2]*=-1
 tri=[t for t in m.loop_triangles if not material or o.data.materials[t.material_index].name.split('.')[0]==material];f=np.array([t.vertices for t in tri],dtype=np.uint32).reshape(-1,3);holder.to_mesh_clear()
 assert len(f),name
 if o.matrix_world.to_3x3().determinant()<0:f=f[:,[0,2,1]]
 used,i=np.unique(f,return_inverse=True);return v[used],i.reshape(-1,3).astype(np.uint32)
def dense(v,f):
 'Splits the triangles of a very coarse source surface at their edge midpoints; the shape stays the same.'
 while len(f)<120:
  e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);u,i=np.unique(e,axis=0,return_inverse=True);i=i.reshape(3,-1)+len(v);v=np.concatenate([v,v[u].mean(1)])
  f=np.concatenate([np.c_[f[:,0],i[0],i[2]],np.c_[f[:,1],i[1],i[0]],np.c_[f[:,2],i[2],i[1]],np.c_[i[0],i[1],i[2]]]).astype(np.uint32)
 return v,f
def pieces(n,f):
 r=np.arange(n)
 while True:
  low=r[f].min(1);q=r.copy()
  for i in range(3):np.minimum.at(q,f[:,i],low)
  q=q[q]
  if (q==r).all():return r
  r=q
def similarity(x,y):
 mx,my=x.mean(0),y.mean(0);u,s,vt=np.linalg.svd((y-my).T@(x-mx));d=np.diag([1,1,np.sign(np.linalg.det(u@vt))]);r=u@d@vt;k=(s*np.diag(d)).sum()/((x-mx)**2).sum();return k,r,my-k*(mx@r.T)
apply=lambda m,v:m[0]*v@m[1].T+m[2];surface=lambda v,f:BVHTree.FromPolygons(v.tolist(),f.tolist())
def fit(bone,name):
 'Closest-point fit of one source bone to the same bone of the atlas; the farthest 15 % are left out of each round.'
 rng=np.random.default_rng(1);v=mesh(bone)[0];w,wf=site(name);tree=surface(w,wf);x=v[rng.choice(len(v),min(900,len(v)),replace=False)];k=np.ptp(w,0).max()/np.ptp(v,0).max();move=(k,np.eye(3),(w.min(0)+w.max(0))/2-k*(v.min(0)+v.max(0))/2)
 for _ in range(120):
  h=[tree.find_nearest(p) for p in apply(move,x)];d=np.array([q[3] for q in h]);ok=d<=np.percentile(d,85);move=similarity(x[ok],np.array([q[0] for q in h])[ok])
 d=np.array([tree.find_nearest(p)[3] for p in apply(move,x)])*1000;turn=float(np.degrees(np.arccos(np.clip((np.trace(move[1])-1)/2,-1,1))))
 return move,{'scale':round(float(move[0]),5),'turnDegrees':round(turn,2),'rotation':move[1].tolist(),'translation':move[2].tolist(),'residualMm':{'median':round(float(np.median(d)),2),'p90':round(float(np.percentile(d,90)),2)}}
bones={b:t for *_,m in items for b,t in m.items()};moves={};report={}
for b,t in bones.items():moves[b],report[t]=fit(b,t);print('BONE',t,{k:report[t][k] for k in('scale','turnDegrees','residualMm')})
source_tree={b:surface(*mesh(b)) for b in bones};site_tree={t:surface(*site(t)) for t in bones.values()}
blob=bytearray();parts=[];new=[]
for name,objs,joins in items:
 V=[];F=[];n=0
 for o in objs:
  v,f=mesh(o,True)
  if '#' in o: # tendon faces: only the loose pieces that reach the last bone, so the proximal tendon stays with the muscle
   r=pieces(len(v),f);near=[c for c in np.unique(r) if min(source_tree[list(joins)[-1]].find_nearest(p)[3] for p in v[r==c])<.008];f=f[np.isin(r[f[:,0]],near)];assert len(f),o;u,i=np.unique(f,return_inverse=True);v=v[u];f=i.reshape(-1,3)
  e=np.unique(np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0,return_counts=True)[1]
  if (e>1).all() and np.einsum('ij,ij->i',v[f[:,0]]-v.mean(0),np.cross(v[f[:,1]]-v.mean(0),v[f[:,2]]-v.mean(0))).sum()<0:f=f[:,[0,2,1]];print('TURNED',o) # closed surface that looks inwards
  v,f=dense(v,f);V.append(v);F.append(f+n);n+=len(v)
 v=np.concatenate(V);f=np.concatenate(F);d=np.array([[source_tree[b].find_nearest(p)[3] for b in joins] for p in v]);w=1/(d**2+.002**2);w/=w.sum(1,keepdims=True)
 v=sum(w[:,[i]]*apply(moves[b],v) for i,b in enumerate(joins));tri=v[f];fn=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);normals=np.zeros_like(v)
 for i in range(3):np.add.at(normals,f[:,i],fn)
 normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-12)
 gap={t:[round(float(x),1) for x in (d[:,i].min()*1000,min(site_tree[t].find_nearest(p)[3] for p in v)*1000)] for i,(b,t) in enumerate(joins.items())}
 display=name[0].upper()+name[1:];key=f'ZA-ligament-{group}-'+name.replace(' ','-').lower();hashes={}
 def add(values,dtype,label):
  while len(blob)%4:blob.append(0)
  b=np.asarray(values,dtype=dtype).tobytes();o=len(blob);blob.extend(b);hashes[label+'SHA256']=hashlib.sha256(b).hexdigest();return o
 new.append({'id':key,'name':display,'conceptId':key,'system':'connective','chunk':len(a['chunks']),'positions':add(v,'<f4','positions'),'normals':add(np.rint(normals*32767),'<i2','normals'),'indices':add(f,'<u4','indices'),'vertexCount':len(v),'indexCount':int(f.size),'bounds':[v.min(0).tolist(),v.max(0).tolist()],'source':'Z-Anatomy / BodyParts3D','license':'CC-BY-SA-4.0','sourceObject':' + '.join(objs)})
 if group=='spine':new[-1]['midline']=True
 parts.append({'id':key,'objects':objs,'joins':list(joins.values()),'vertices':len(v),'triangles':len(f),'gapToBoneMm':{t:{'source':g[0],'atlas':g[1]} for t,g in gap.items()},**hashes});print('PART',display,len(v),len(f),'gap source/atlas mm',gap if len(gap)<9 else 'max '+str(max(g[1] for g in gap.values())),np.round(v.min(0),3),np.round(v.max(0),3))
z=gzip.compress(bytes(blob),compresslevel=9,mtime=0);file=f'ligaments-{group}';print('SIZE',file,len(blob),len(z))
if not dry:
 a['parts'].extend(new);a['concepts'].extend({'id':p['id'],'name':p['name'],'elements':[p['id']]} for p in new);a['chunks'].append({'url':f'/models/{file}.bin','bytes':len(blob),'gzip':f'/models/{file}.bin.gz','gzipBytes':len(z)});a['triangles']+=sum(p['triangles'] for p in parts)
 (out/f'{file}.bin').write_bytes(blob);(out/'atlas.json').write_text(json.dumps(a,separators=(',',':'),ensure_ascii=False))
 (out/f'{file}-source.json').write_text(json.dumps({'source':'https://github.com/Z-Anatomy/Models-of-human-anatomy','archiveURL':'https://raw.githubusercontent.com/Z-Anatomy/Models-of-human-anatomy/master/Z-Anatomy.zip','archiveSHA256':archive_hash,'retrieved':'2026-12-19','imported':str(datetime.date.today()),'license':'CC-BY-SA-4.0','authors':['Gauthier Kervyn / Z-Anatomy','BodyParts3D / The Database Center for Life Science'],
  'transform':{'axes':'x,z,-y','perBone':report,'blend':'Each point follows the bones the structure joins, weighted by 1/(distance squared + 2 mm squared)'},'adaptations':['Embedded script execution disabled','Loaded only named source objects and registration bones','Evaluated the source modifiers (smoothing and thickness)','Bent slightly between the bones it joins, because the bones stand differently in the two models','Very coarse surfaces split at edge midpoints without a change of shape','Triangulated and quantized normals'],'parts':parts,'sha256':hashlib.sha256(blob).hexdigest()},indent=1,ensure_ascii=False)+'\n')
print('DONE',len(parts),'dry' if dry else 'written')
