"""Exports the right leg's nerves from Z-Anatomy (CC BY-SA 4.0) for the nerve cards, headless:
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/spine/nerves.py -- Startup.blend WORK
Same registration as the nerves already in the atlas (public/models/supplement-source.json), then a small warp: the source's
bones stand a little differently from the atlas's (most in the foot), so nerves follow the shift of the bones around them. Nothing is drawn by hand:
nerves the source does not have (inferior gluteal, medial calcaneal, lateral sural cutaneous, clunial) are not made up.
"""
import bpy,json,sys,numpy as np
from pathlib import Path
root=Path(__file__).resolve().parents[2];args=sys.argv[sys.argv.index('--')+1:];source,work=args[0],Path(args[1]);work.mkdir(parents=True,exist_ok=True)
bpy.context.preferences.filepaths.use_scripts_auto_execute=False
NERVES={'iliohypogastric':['Iliohypogastric nerve'],'ilioinguinal':['Ilio-inguinal nerve'],'genitofemoral':['Genitofemoral nerve','Genital branch of genitofemoral nerve','Femoral branch of genitofemoral nerve'],
 'lateral-femoral-cutaneous':['Lateral femoral cutaneous nerve'],'femoral':['Femoral nerve','Anterior cutaneous branches of femoral nerve'],'saphenous':['Saphenous nerve','Infrapatellar branch of saphenous nerve','Medial crural cutaneous branches of saphenous nerve'],
 'obturator':['Obturator nerve','Anterior branch of obturator nerve','Posterior branch of obturator nerve'],'superior-gluteal':['Superior gluteal nerve'],'posterior-femoral-cutaneous':['Posterior femoral cutaneous nerve'],'pudendal':['Pudendal nerve'],
 'sciatic':['Sciatic nerve'],'tibial':['Tibial nerve'],'medial-plantar':['Medial plantar nerve','Common plantar digital branches of medial plantar nerve','Proper plantar digital branches of medial plantar nerve'],'lateral-plantar':['Lateral plantar nerve','Common plantar digital branches of lateral plantar nerve','Proper plantar digital branches of lateral plantar nerve'],
 'common-fibular':['Common fibular nerve'],'superficial-fibular':['Superficial fibular nerve','Medial dorsal cutaneous nerve of foot','Intermediate dorsal cutaneous nerve of foot','Dorsal digital branches of superficial fibular nerve'],'deep-fibular':['Deep fibular nerve','Muscular branches of deep fibular nerve','Dorsal digital branches of deep fibular nerve'],
 'sural':['Medial sural cutaneous nerve','Sural communicating branch of common fibular nerve','Sural nerve']}
want=[n+'.r' for v in NERVES.values() for n in v]
TOES=dict(first='big',second='second',third='third',fourth='fourth',fifth='little');NTH=list(TOES)
BONES={'Hip bone.r':'Right hip bone','Sacrum':'Sacrum','Femur.r':'Right femur','Patella.r':'Right patella','Tibia.r':'Right tibia','Fibula.r':'Right fibula','Talus.r':'Right talus','Calcaneus.r':'Right calcaneus','Cuboid bone.r':'Right cuboid bone','Navicular bone.r':'Navicular bone of right foot'}
BONES|={f'{k.title()} cuneiform bone.r':f'Right {k} cuneiform bone' for k in('medial','intermediate','lateral')}|{f'{n.title()} metatarsal bone.r':f'Right {n} metatarsal bone' for n in NTH}
BONES|={f'{k} phalanx of {n} finger of foot.r':f'{k} phalanx of right {t} toe' for k in('Proximal','Middle','Distal') for n,t in TOES.items() if (k,n)!=('Middle','first')}
BONES|={f'Vertebra L{i+1}':f'{n.title()} lumbar vertebra' for i,n in enumerate(NTH)}
want+=BONES
with bpy.data.libraries.load(source,link=False) as (src,dst):
 missing=[n for n in want if n not in src.objects];print('MISSING',missing);dst.objects=[n for n in want if n in src.objects]
for o in dst.objects:bpy.context.collection.objects.link(o)
reg=json.loads((root/'public/models/supplement-source.json').read_text())['transform'];scale=reg['scale'];shift=np.array(reg['translation']);blob=bytearray();parts=[]
atlas=json.loads((root/'public/models/atlas.json').read_text());named={p['name']:p for p in atlas['parts'] if p['system']=='skeletal'}
def site(name):
 p=named[name];return np.frombuffer((root/'public'/atlas['chunks'][p['chunk']]['url'].lstrip('/')).read_bytes(),'<f4',p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float)
def register(o,v):v=np.array([o.matrix_world@x.co for x in v],float).reshape(-1,3)[:,[0,2,1]];v[:,2]*=-1;return v*scale+shift
def marks(v):
 """Middle of the bounds; a long bone gives its two ends and three points between them."""
 mid=lambda q:(q.min(0)+q.max(0))/2
 lo,hi=v[:,1].min(),v[:,1].max()
 return [mid(v)] if hi-lo<.2 else [mid(v[np.abs(v[:,1]-(lo+(hi-lo)*k))<(hi-lo)*.06]) for k in(.05,.25,.5,.75,.95)]
A=[];D=[]
for a,b in BONES.items():
 o=bpy.data.objects.get(a)
 if not o or b not in named:print('NO BONE',a,b);continue
 bpy.context.view_layer.update();m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();q=marks(register(o,m.vertices));w=marks(site(b))
 if len(q)!=len(w):print('SHAPE',a);continue
 A+=q;D+=[y-x for x,y in zip(q,w)];print('SHIFT mm',a,[np.round((y-x)*1000,1).tolist() for x,y in zip(q,w)])
A,D=np.array(A),np.array(D)
def warp(v):w=1/(np.linalg.norm(v[:,None]-A[None],axis=2)+.012)**4;return v+(w[:,:,None]*D[None]).sum(1)/w.sum(1)[:,None]
def add(v,t):
 while len(blob)%4:blob.append(0)
 o=len(blob);blob.extend(np.asarray(v,t).tobytes());return o
for key,own in NERVES.items():
 V=[];F=[];n=0
 for name in own:
  o=bpy.data.objects.get(name+'.r')
  if not o or o.type not in('MESH','CURVE'):continue
  if o.type=='CURVE':o.data.resolution_u=min(o.data.resolution_u,4);o.data.bevel_resolution=min(o.data.bevel_resolution,1)
  bpy.context.view_layer.update();m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();m.calc_loop_triangles()
  v=register(o,m.vertices);f=np.array([t.vertices for t in m.loop_triangles],np.int64).reshape(-1,3)
  if not len(f):print('EMPTY',name);continue
  if o.matrix_world.to_3x3().determinant()<0:f=f[:,[0,2,1]]
  V.append(warp(v));F.append(f+n);n+=len(v)
 v,f=np.vstack(V),np.vstack(F);t=v[f];fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);nn=np.zeros_like(v)
 for i in range(3):np.add.at(nn,f[:,i],fn)
 nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-12)
 assert v[:,0].mean()<0,key
 parts.append(dict(name=key,kind='nerve',positions=add(v,'<f4'),normals=add(np.rint(nn*32767),'<i2'),indices=add(f,'<u4'),vertexCount=len(v),indexCount=int(f.size),bounds=[v.min(0).tolist(),v.max(0).tolist()]));print('PART',key,len(v),len(f),np.round(v.min(0),3),np.round(v.max(0),3))
(work/'spine.bin').write_bytes(blob);(work/'parts.json').write_text(json.dumps({'parts':parts}));print('SIZE',len(blob))
