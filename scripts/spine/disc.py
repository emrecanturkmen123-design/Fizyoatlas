"""Models a lumbar disc herniation in five forms at L4-L5 and L5-S1 from Z-Anatomy (CC BY-SA 4.0), headless:
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/spine/disc.py -- Startup.blend WORK
Vertebrae, discs and nuclei are the source's own surfaces. The displaced disc material is modelled here as a signed
distance field: bulge, protrusion, extrusion and sequestration follow the lumbar disc nomenclature 2.0 (base wider or
narrower than the dome, no connection to the disc). The source has no traversing roots, so the dural sac and the L4, L5
and S1 roots are schematic tubes that start from the source's cauda equina and leave through its foramina.
Written to WORK: spine.bin (positions, normals, indices) and parts.json for scripts/pack-spine.mjs. Units: metres, Y up, Z front, X left.
"""
import bpy,numpy as np,json,sys,openvdb
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
args=sys.argv[sys.argv.index('--')+1:];source,work=args[0],Path(args[1]);work.mkdir(parents=True,exist_ok=True)
bpy.context.preferences.filepaths.use_scripts_auto_execute=False
H=.0005 # voxel
names=['Vertebra L4','Vertebra L5','Sacrum','Intervertebral disc L4-L5','Nucleus pulposus L4-L5','Intervertebral disc L5-S1','Nucleus pulposus L5-S1']
with bpy.data.libraries.load(source,link=False) as (src,dst):dst.objects=list(names)
for o in dst.objects:bpy.context.collection.objects.link(o)
bpy.context.view_layer.update()
def mesh(name):
 o=bpy.data.objects[name];m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();m.calc_loop_triangles()
 v=np.array([o.matrix_world@x.co for x in m.vertices],float)[:,[0,2,1]];v[:,2]*=-1;f=np.array([t.vertices for t in m.loop_triangles],np.int64)
 return v,f[:,[0,2,1]] if o.matrix_world.to_3x3().determinant()<0 else f
items=[]
def keep(name,v,f,**info):items.append(dict(name=name,v=np.asarray(v,float),f=np.asarray(f,np.uint32),**info));print('PART',name,len(v),len(f),flush=True)
def smooth_union(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def ellipsoid(p,c,r,axes):q=(p-c)@axes.T;n=np.linalg.norm(q/r,axis=-1);g=np.linalg.norm(q/(r*r),axis=-1);return n*(n-1)/np.maximum(g,1e-9)
def capsule(p,a,b,ra,rb):
 d=b-a;t=np.clip((p-a)@d/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def surface(sd,origin,triangles):
 """Zero level of a field as a clean mesh, reduced to a triangle budget."""
 g=openvdb.FloatGrid(1.);g.copyFromArray(sd.astype(np.float32)/H);pts,tri,quad=g.convertToPolygons(isovalue=0,adaptivity=0)
 f=np.concatenate([tri,quad[:,[0,1,2]],quad[:,[0,2,3]]]) if len(tri) else np.concatenate([quad[:,[0,1,2]],quad[:,[0,2,3]]])
 v=np.asarray(pts,float)*H+origin;v,f=whole(v,f.astype(int));return reduce(v,f.astype(int),triangles)
def whole(v,f):
 """Drops specks: pieces with less than a twentieth of the surface."""
 q=np.arange(len(v))
 while True:
  low=q[f].min(1);n=q.copy();[np.minimum.at(n,f[:,k],low) for k in range(3)];n=n[n]
  if (n==q).all():break
  q=n
 ids,count=np.unique(q[f[:,0]],return_counts=True);f=f[np.isin(q[f[:,0]],ids[count>len(f)/20])];used=np.unique(f);m=np.zeros(len(v),int);m[used]=np.arange(len(used));return v[used],m[f]
def reduce(v,f,triangles,smooth=6):
 me=bpy.data.meshes.new('t');me.from_pydata((v*1000).tolist(),[],f.tolist());me.validate();o=bpy.data.objects.new('t',me);bpy.context.collection.objects.link(o)
 if smooth:s=o.modifiers.new('s','LAPLACIANSMOOTH');s.iterations=2;s.lambda_factor=.6
 if len(f)>triangles:d=o.modifiers.new('d','DECIMATE');d.ratio=triangles/len(f)
 m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();m.calc_loop_triangles();w=np.array([x.co for x in m.vertices],float)/1000;g=np.array([t.vertices for t in m.loop_triangles],int)
 bpy.data.objects.remove(o);bpy.data.meshes.remove(me)
 t=w[g];return w,(g[:,[0,2,1]] if np.einsum('ij,ij->',t[:,0]-w.mean(0),np.cross(t[:,1]-w.mean(0),t[:,2]-w.mean(0)))<0 else g)
def spline(p,t,k):
 """Catmull-Rom through the points."""
 q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]);s=k*(len(p)-1);i=np.minimum(s.astype(int),len(p)-2);u=(s-i)[:,None];a,b,c,d=q[i],q[i+1],q[i+2],q[i+3]
 return .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3)
bones={n:mesh(n) for n in names[:3]}
for n,b in(('L4',bones['Vertebra L4']),('L5',bones['Vertebra L5']),('Sakrum',bones['Sacrum'])):keep(n,*(reduce(*b,5200,0) if n=='Sakrum' else b),kind='bone')
FORMS=['normal','tasma','protruzyon','ekstruzyon','sekestrasyon']
def level(key,disc,core,lower):
 V,F=mesh(disc);N,G=mesh(core);c=N.mean(0);w,e=np.linalg.eigh(np.cov((V-V.mean(0)).T));up=e[:,0]*np.sign(e[1,0]);left=np.array([1.,0,0]);left-=up*(left@up);left/=np.linalg.norm(left);back=np.cross(left,up);back*=-np.sign(back[2])
 axes=np.stack([left,up,back]) # rows: patient's left, up, back
 lo=V.min(0)-[.004,.016,.014];hi=V.max(0)+[.004,.006,.004];shape=np.ceil((hi-lo)/H).astype(int);grid=np.stack(np.meshgrid(*[np.arange(s)*H+l for s,l in zip(shape,lo)],indexing='ij'),-1)
 def field(v,f):
  g=openvdb.FloatGrid.createLevelSetFromPolygons(((v-lo)/H).astype(np.float32),triangles=f.astype(np.uint32),halfWidth=60.);out=np.empty(tuple(shape),np.float32);g.copyToArray(out);return out.astype(float)*H
 disc_sd=field(V,F);core_sd=field(N,G)
 q=(grid-c)@axes.T;x,y,z=q[...,0],q[...,1],q[...,2]
 # Back edge of the disc at the side of the herniation (left of the midline, in the subarticular zone).
 side=.0075;line=(np.abs(x-side)<.0012)&(np.abs(y)<.0012)&(disc_sd<0);edge=z[line].max();E=c+axes.T@np.array([side,0,edge]);half=np.ptp(((V-c)@axes.T)[:,1])/2
 P=lambda a,b,d:E+axes.T@np.array([a,b,d])
 # The source's nucleus is small; the drawn one fills about 40 % of the disc's width and stays inside the ring.
 wide=np.maximum(core_sd-.0040,disc_sd+.0024);forms={}
 for form in FORMS:
  outer=disc_sd.copy();inner=wide.copy();free=None
  if form=='tasma':
   # Diffuse: more than a quarter of the circumference, low and even, without a focal point.
   angle=np.abs(np.arctan2(x,z));reach=.0026*np.clip((2.15-angle)/.7,0,1)*np.clip(1.25-(y/half)**2,0,1);outer=disc_sd-reach
  if form=='protruzyon':
   # Focal, its base wider than its depth; the outermost fibres still cover the nucleus.
   dome=ellipsoid(grid,P(0,0,-.0022),np.array([.0092,.0042,.0068]),axes);outer=smooth_union(disc_sd,dome,.003);inner=smooth_union(inner,capsule(grid,c,P(0,0,-.0012),.0042,.0036),.003);inner=np.maximum(inner,outer+.0011)
  if form=='ekstruzyon':
   # Through a tear: the neck in the annulus is narrower than the part outside.
   neck=capsule(grid,c,P(0,0,.0008),.0032,.0017);dome=ellipsoid(grid,P(.0002,-.0012,.0042),np.array([.0062,.0052,.0040]),axes);inner=smooth_union(smooth_union(inner,neck,.002),dome,.0014);outer=np.maximum(outer,-(neck-.0002))
  if form=='sekestrasyon':
   tear=capsule(grid,c,P(0,0,.001),.0030,.0011);inner=np.maximum(smooth_union(inner,tear,.002),disc_sd+.0004);outer=np.maximum(outer,-(tear-.0002));free=ellipsoid(grid,P(.0012,-.0092,.0044),np.array([.0048,.0050,.0032]),axes)
  forms[form]=(outer,inner,free)
 cut=y+.0002
 for form,(outer,inner,free) in forms.items():
  ring=np.maximum(outer,-inner);common=dict(level=key,form=form)
  keep(f'{key} {form} halka',*surface(np.maximum(ring,cut),lo,2600),kind='annulus',view='kesit',**common)
  outside=(disc_sd>.0004)&(z>edge-.003);body=inner
  open_top=np.where(outside,body,np.maximum(body,cut)) if form=='ekstruzyon' else np.maximum(body,cut)
  keep(f'{key} {form} cekirdek',*surface(open_top,lo,1700),kind='nucleus',view='kesit',**common)
  keep(f'{key} {form} halka tam',*surface(outer,lo,2200),kind='annulus',view='tam',**common)
  if form=='ekstruzyon':keep(f'{key} {form} cekirdek tam',*surface(np.maximum(inner,-(disc_sd+.0006)),lo,900),kind='nucleus',view='tam',**common)
  if free is not None:keep(f'{key} {form} parca',*surface(free,lo,700),kind='nucleus',view='ikisi',**common)
 return dict(c=c,axes=axes,edge=edge,side=side,lo=lo,forms=forms,disc=disc_sd,grid=grid,P=P,half=half)
L={k:level(k,d,n,b) for k,d,n,b in(('L4-L5',names[3],names[4],'Vertebra L5'),('L5-S1',names[5],names[6],'Sacrum'))}
# Dural sac and roots. The bodies and discs give the front wall of the canal; each root leaves the sac one level above its
# foramen, runs down in the lateral recess and passes under the pedicle of its own vertebra to the end of the source's root.
solid=[BVHTree.FromPolygons(v.tolist(),f.tolist()) for v,f in [*bones.values(),mesh(names[3]),mesh(names[5])]]
A,B=L['L4-L5'],L['L5-S1'];yA,yB=A['c'][1],B['c'][1]
def canal(y):return np.interp(y,[yB-.045,yB,yA],[B['c'][2]-.064,B['c'][2]-.030,A['c'][2]-.026])
def wall(y,x=0.):
 """Front wall of the canal at a height, seen from inside it."""
 z=canal(y);h=[t.ray_cast(Vector((x,y,z)),Vector((0,0,1)),.05)[0] for t in solid];h=[p.z for p in h if p];return min(h) if h else z+.012
ys=np.linspace(yB-.034,yA+.045,60);front=np.array([min(wall(y,x) for x in(-.006,-.003,0,.003,.006)) for y in ys]);front=np.convolve(np.pad(front,4,'edge'),np.ones(9)/9,'valid')
F=lambda y:float(np.interp(y,ys,front))
def clear(path,margin):
 """Moves the inner points of a path out of bone and disc; both ends stay."""
 p=np.array(path,float);k=np.linspace(0,1,40);p=spline(p,np.linspace(0,1,len(p)),k)
 for _ in range(60):
  for i in range(1,39):
   for t in solid:
    c,n,_,d=t.find_nearest(p[i]);out=(Vector(p[i])-c).dot(n)>0;d=d if out else -d
    if d<margin:p[i]+=np.array(n)*(margin-d)*.6
  p[1:-1]=.5*p[1:-1]+.25*(p[:-2]+p[2:])
 return p
SAC=[(y,F(y)-.0016-r) for y,r in((yA+.042,.0062),(yA+.024,.0062),(yA+.010,.006),(yA,.006),(yA-.012,.006),(yB+.012,.0056),(yB,.0052),(yB-.012,.0044),(yB-.022,.0032),(yB-.030,.0016))]
sac_path=np.array([(0,y,z) for y,z in SAC]);sac_r=[(.0078,.0062),(.0078,.0062),(.0076,.006),(.0074,.006),(.0072,.006),(.0066,.0056),(.0060,.0052),(.0050,.0044),(.0036,.0032),(.0014,.0014)]
R=.0021 # root with its sleeve
ends={'L4':(.0455,1.0045,-.0195),'L5':(.0475,.9785,-.0195),'S1':(.0200,.9445,-.0475)} # ends of the source's roots
def root(name,s):
 e=np.array(ends[name]);a,b={'L4':(yA+.036,None),'L5':(yA+.015,yA),'S1':(yB+.014,yB)}[name];pts=[(.0055,a+.006,F(a+.006)-.0055),(.0078,a-.002,F(a-.002)-.0040)]
 if b is not None:pts+=[(.0090,b+.001,F(b)-.0034)]
 pts+={'L4':[(.0100,yA+.022,F(yA+.022)-.0032),(.0170,yA+.0125,F(yA+.0125)-.0045),(.0290,yA+.0090,-.0230)],'L5':[(.0115,yB+.021,F(yB+.021)-.0032),(.0190,yB+.0135,F(yB+.0135)-.0020),(.0310,yB+.0165,-.0235)],'S1':[(.0110,yB-.008,F(yB-.008)-.0030)]}[name]
 p=clear([*pts,e],R*.75);return p*np.array([s,1,1])
roots={(n,s):root(n,s) for n in ends for s in(1,-1)}
def sample(l,field,p):
 """Field and its gradient at points; far outside the grid it is large."""
 q=(np.asarray(p)-l['lo'])/H;n=np.array(field.shape)-2;inside=((q>1)&(q<n-1)).all(-1);i=np.clip(q.astype(int),1,n-1);u=np.clip(q-i,0,1);d=np.zeros(len(q))
 for a in np.ndindex(2,2,2):d+=field[tuple((i+a).T)]*np.prod(np.where(np.array(a)==1,u,1-u),1)
 g=np.stack([field[tuple((i+e).T)]-field[tuple((i-e).T)] for e in np.eye(3,dtype=int)],1);g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9);return np.where(inside,d,1.),g
def push(l,field,p,margin,times=30):
 p=np.array(p,float);away=-l['axes'][2]*0+l['axes'][2] # towards the back of the canal
 for _ in range(times):
  d,g=sample(l,field,p);need=np.clip(margin-d,0,.004)
  if need.max()<=1e-5:break
  g=g+away*.8;g/=np.linalg.norm(g,axis=1,keepdims=True);p+=g*need[:,None]*.6
 return p
kind_of=lambda info:info['kind']
def nerve(name,path,r,l=None,field=None,cut=None,flat=1.,**info):
 """Tube of one nerve; displaced disc material pushes its middle line partly and its near wall fully."""
 path=np.asarray(path,float);r=np.array([np.broadcast_to(x,2) for x in r],float);k=np.linspace(0,1,40);path=spline(path,np.linspace(0,1,len(path)),k);r=np.stack([np.interp(k,np.linspace(0,1,len(r)),r[:,i]) for i in(0,1)],1)
 if field is not None:
  path=push(l,field,path,float(r[:,1].mean())*flat);path[1:-1]=.5*path[1:-1]+.25*(path[:-2]+path[2:])
 if cut is not None:
  keep_=((path-cut[0]['c'])@cut[0]['axes'][1])<cut[1];path,r=path[keep_],r[keep_]
 v,f=tube_raw(path,r,10 if kind_of(info)=='root' else 20)
 if field is not None:v=push(l,field,v,.00015)
 keep(name,v,f,**info)
def tube_raw(c,r,sides):
 d=np.gradient(c,axis=0);d/=np.linalg.norm(d,axis=1,keepdims=True);a=np.cross(d,[0,0,1.]);a/=np.linalg.norm(a,axis=1,keepdims=True);b=np.cross(d,a);u=np.linspace(0,2*np.pi,sides,endpoint=False)
 rings=[c[:,None]+q*(a[:,None]*(np.cos(u)[None,:,None]*r[:,None,:1])+b[:,None]*(np.sin(u)[None,:,None]*r[:,None,1:])) for q in(1,)];v=rings[0].reshape(-1,3);n=len(c);s=np.arange(sides);e=(s+1)%sides
 i=(np.arange(n-1)[:,None]*sides+s);j=(np.arange(n-1)[:,None]*sides+e);f=[np.stack([i,j,j+sides],-1).reshape(-1,3),np.stack([i,j+sides,i+sides],-1).reshape(-1,3)]
 v=np.vstack([v,c[0],c[-1]]);f+=[np.stack([np.full(sides,n*sides),e,s],1),np.stack([np.full(sides,n*sides+1),(n-1)*sides+s,(n-1)*sides+e],1)];f=np.concatenate(f)
 t=v[f];m=v.mean(0);return v,(f[:,[0,2,1]] if np.einsum('ij,ij->',t[:,0]-m,np.cross(t[:,1]-m,t[:,2]-m))<0 else f)
TOP={'L4':.013,'L5':.0012,'S1':.0012}
side_name={1:'sol',-1:'sag'}
for (n,s),p in roots.items():keep_info=dict(kind='root',root=n,side=side_name[s],form='normal',view='tam',level='');nerve(f'{n} {side_name[s]}',p,[R]*2,**keep_info)
nerve('Dura',sac_path,sac_r,kind='sac',form='normal',view='tam',level='')
for key,l in L.items():
 hit={'L4-L5':'L5','L5-S1':'S1'}[key]
 for (n,s),p in roots.items():
  if n=='L4' and key=='L5-S1':continue
  top=.0012 if n==hit else .010;nerve(f'{key} {n} {side_name[s]} kesit',p,[R]*2,cut=(l,top),kind='root',root=n,side=side_name[s],form='normal',view='kesit',level=key)
 nerve(f'{key} dura kesit',sac_path,sac_r,cut=(l,.0012),kind='sac',form='normal',view='kesit',level=key)
 for form,(outer,inner,free) in l['forms'].items():
  if form=='normal':continue
  field=np.minimum(outer,inner);field=field if free is None else np.minimum(field,free);p=roots[(hit,1)];before=sample(l,field,p)[0].min()
  for view,cut in(('tam',None),('kesit',(l,.0012))):
   nerve(f'{key} {form} {hit} sol {view}',p,[R]*2,l,field,cut,.6,kind='root',root=hit,side='sol',form=form,view=view,level=key)
   nerve(f'{key} {form} dura {view}',sac_path,sac_r,l,field,cut,.75,kind='sac',form=form,view=view,level=key)
  print('CONTACT',key,form,hit,'gap to the undisturbed root, mm',round(float(before-R)*1000,2),flush=True)
for (n,s),p in roots.items():
 d=min(((Vector(q)-c).dot(nn)>0 and dd or -dd) for q in p for t in solid for c,nn,_,dd in [t.find_nearest(q)]);print('CLEAR',n,s,round(d*1000,2))
blob=bytearray();parts=[]
def add(a,t):
 while len(blob)%4:blob.append(0)
 o=len(blob);blob.extend(np.asarray(a,t).tobytes());return o
for it in items:
 v,f=it['v'],it['f'];t=v[f];fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);n=np.zeros_like(v)
 for i in range(3):np.add.at(n,f[:,i],fn)
 n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
 parts.append({**{k:x for k,x in it.items() if k not in('v','f')},'positions':add(v,'<f4'),'normals':add(np.rint(n*32767),'<i2'),'indices':add(f,'<u4'),'vertexCount':len(v),'indexCount':int(f.size),'bounds':[v.min(0).tolist(),v.max(0).tolist()]})
(work/'spine.bin').write_bytes(blob);(work/'parts.json').write_text(json.dumps({'parts':parts,'levels':{k:dict(center=v['c'].tolist(),axes=v['axes'].tolist()) for k,v in L.items()}}));print('SIZE',len(blob),sum(p['vertexCount'] for p in parts))
