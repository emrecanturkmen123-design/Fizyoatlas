"""Poses the atlas's own spine as kyphosis, lordosis and scoliosis with an armature, headless:
  blender -b --factory-startup --python-exit-code 1 --python scripts/spine/curves.py -- WORK
One bone per vertebra, joints in the middle of the discs, the sacrum with the pelvis is the root. Each pose is stored as one
rotation vector per joint in app/spine-poses.json, so the site bends its own vertebrae and needs no second spine.
M(i) = M(i-1) * [turn R(i) about joint i]; app/spine-curve.ts repeats this and scripts/validate-spine-clinic.mjs compares both.
Angles are measured on the posed model between the planes of the end discs (Cobb). Metres, Y up, Z front, X patient's left.
"""
import bpy,json,sys,numpy as np
from pathlib import Path
from mathutils import Matrix,Vector
root=Path(__file__).resolve().parents[2];work=Path(sys.argv[sys.argv.index('--')+1]);work.mkdir(parents=True,exist_ok=True)
a=json.loads((root/'public/models/atlas.json').read_text());by={p['name'].lower():p for p in a['parts'] if p['system']=='skeletal'};cache={}
def site(name):
 p=by[name.lower()];b=cache.setdefault(p['chunk'],(root/'public'/a['chunks'][p['chunk']]['url'].lstrip('/')).read_bytes())
 return np.frombuffer(b,'<f4',p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float)
ORD='first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split()
# From the pelvis upwards: level, vertebra, and the disc under it (named after the vertebra above it).
LEVELS=[(f'L{i}',f'{ORD[i-1]} lumbar vertebra',f'intervertebral disk of {ORD[i-1]} lumbar vertebra') for i in range(5,0,-1)]
LEVELS+=[(f'T{i}',f'{ORD[i-1]} thoracic vertebra','intervertebral disk' if i==12 else f'intervertebral disk of {ORD[i-1]} thoracic vertebra') for i in range(12,0,-1)]
LEVELS+=[(f'C{i}',f'{ORD[i-1]} cervical vertebra' if i>2 else ['atlas','axis'][i-1],None if i==1 else 'intervertebral disk of axis' if i==2 else f'intervertebral disk of {ORD[i-1]} cervical vertebra') for i in range(7,0,-1)]
N=len(LEVELS);names=[l[0] for l in LEVELS];pivot=np.zeros((N,3));normal=np.zeros((N,3))
for i,(n,v,d) in enumerate(LEVELS):
 if d:
  q=site(d);pivot[i]=q.mean(0);w,e=np.linalg.eigh(np.cov((q-pivot[i]).T));normal[i]=e[:,0]*np.sign(e[1,0])
 else:q=site('axis');top=q[q[:,1]>q[:,1].max()-.012];pivot[i]=top.mean(0);normal[i]=[0,1,0]
def turn(axis,deg):return np.array(Matrix.Rotation(np.radians(deg),3,Vector(axis)))
IX={n:i for i,n in enumerate(names)}
def spread(total,low,high,peak=None):
 """Shares an angle between the joints under the vertebrae low..high, most at the middle or at `peak`."""
 out=np.zeros(N);i=np.arange(IX[low],IX[high]+1);m=IX[peak] if peak else i.mean();w=1+np.cos(np.clip((i-m)/(len(i)/2+.5),-1,1)*np.pi)*.8;out[i]=total*w/w.sum();return out
def bump(centre,width,height):
 x=(np.arange(N)-IX[centre])/width;return height*np.where(np.abs(x)<1,.5+.5*np.cos(np.pi*x),0)
# Sagittal: positive bends forwards. Values per joint; `base` tilts the pelvis.
poses={
 'kifoz':dict(base=-3,flex=spread(27,'T12','T2','T7')+spread(-20,'T1','C2')+spread(-6,'L5','L1')),
 'lordoz':dict(base=17,flex=spread(-24,'L5','L1','L4')+spread(9,'T12','T3')+spread(2,'T1','C2')),
}
def profile(points):
 k=[IX[n] for n,_ in points];return np.interp(np.arange(N),k,[v for _,v in points])
# Coronal tilt of each vertebra (positive leans to the patient's right) and its turn about the long axis: right thoracic, left lumbar curve.
smooth=lambda v:np.convolve(np.pad(v,2,'edge'),[.12,.22,.32,.22,.12],'valid')
tilt=smooth(profile([('L5',-4),('L4',-11),('L3',-13),('L1',4),('T12',14),('T11',20),('T10',18),('T8',0),('T6',-17),('T5',-19),('T3',-9),('T1',-2),('C5',0),('C1',0)]))*1.5+3.2
axial=smooth(bump('T8',6.2,-19)+bump('L2',4.6,12))
def rotvec(R):
 q=Matrix(R).to_quaternion();ax,an=q.to_axis_angle();return np.array(ax)*an
turns={}
for k,p in poses.items():turns[k]=np.array([[np.radians(f),0,0] for f in p['flex']]),np.array([np.radians(p['base']),0,0])
flat=spread(-9,'T11','T4');Q=[np.eye(3)];sag=np.cumsum(flat)
for i in range(N):Q.append(turn((0,0,1),tilt[i])@turn((1,0,0),sag[i])@turn((0,1,0),axial[i]))
turns['skolyoz']=np.array([rotvec(Q[i].T@Q[i+1]) for i in range(N)]),np.array([np.radians(2.5),0,0])
hip=(site('left hip bone')+0).mean(0);hip=np.array([0,*((np.vstack([site('left hip bone'),site('right hip bone')])).mean(0)[1:])])
def chain(t,base):
 T=lambda v:np.array(Matrix.Translation(Vector(v)));E=lambda r:np.array((Matrix.Rotation(np.linalg.norm(r),4,Vector(r/np.linalg.norm(r))) if np.linalg.norm(r)>1e-9 else Matrix.Identity(4)))
 M=[T(hip)@E(base)@T(-hip)]
 for i in range(N):M.append(M[-1]@T(pivot[i])@E(t[i])@T(-pivot[i]))
 return M
def armature(t,base):
 """The same pose set on a Blender armature; returns the deform matrix of every bone."""
 arm=bpy.data.armatures.new('omurga');o=bpy.data.objects.new('omurga',arm);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o;bpy.ops.object.mode_set(mode='EDIT')
 heads=[hip,*pivot];last=None
 for i,h in enumerate(heads):
  b=arm.edit_bones.new('pelvis' if i==0 else names[i-1]);b.head=Vector(h);b.tail=Vector(heads[i+1]) if i<N else Vector(h)+Vector((0,.02,0));b.parent=last;last=b
 bpy.ops.object.mode_set(mode='POSE');out=[]
 for i,pb in enumerate(o.pose.bones):
  r=base if i==0 else t[i-1];L=pb.bone.matrix_local.to_3x3();W=Matrix.Rotation(np.linalg.norm(r),3,Vector(r/np.linalg.norm(r))) if np.linalg.norm(r)>1e-9 else Matrix.Identity(3)
  pb.rotation_mode='QUATERNION';pb.rotation_quaternion=(L.inverted()@W@L).to_quaternion()
 bpy.context.view_layer.update();out=[np.array(pb.matrix@pb.bone.matrix_local.inverted()) for pb in o.pose.bones];bpy.ops.object.mode_set(mode='OBJECT');bpy.data.objects.remove(o);return out
deg=lambda v,k:float(np.degrees(np.arctan2(v[k],v[1])))
def cobb(M,a_,b_,k):
 """Angle between the planes of two discs; a disc moves halfway between its neighbours."""
 n=lambda name:sum(M[j][:3,:3]@normal[IX[name]] for j in(IX[name],IX[name]+1))
 return deg(n(a_),k)-deg(n(b_),k)
still=np.zeros((N,3)),np.zeros(3);out={'levels':names,'pivots':np.round(pivot,5).tolist(),'normals':np.round(normal,4).tolist(),'hip':np.round(hip,5).tolist(),'vertebrae':[l[1] for l in LEVELS],'discs':[l[2] for l in LEVELS],'poses':{}}
def report(k,M):
 # Kyphosis T4-T12: discs above T4 (under T3) and under T12; lordosis L1-S1: disc under T12 and under L5.
 m=dict(kifoz=cobb(M,'T3','T12',2),lordoz=-cobb(M,'T12','L5',2),torakal=abs(max((cobb(M,x,y,0) for x in('T3','T4','T5','T6') for y in('T10','T11','T12','L1')),key=abs)),lomber=abs(max((cobb(M,x,y,0) for x in('T11','T12','L1') for y in('L3','L4','L5')),key=abs)))
 c7=M[IX['C7']+1]@np.array([*(pivot[IX['C7']]),1]);s1=M[0]@np.array([*pivot[0],1]);m['denge']=(c7[2]-s1[2])*1000;m['yan']=(c7[0]-s1[0])*1000;print(k,{x:round(float(y),1) for x,y in m.items()});return {x:round(float(m[x])) for x in('kifoz','lordoz','torakal','lomber')}
out['poses']['normal']=dict(turns=None,angles=report('normal',chain(*still)))
for k,(t,b) in turns.items():
 M=chain(t,b);gap=max(np.abs(x-y).max() for x,y in zip(M,armature(t,b)));assert gap<2e-5,(k,gap)
 out['poses'][k]=dict(base=np.round(b,5).tolist(),turns=np.round(t,5).tolist(),angles=report(k,M),check=np.round(M[-1],5).tolist())
(root/'app/spine-poses.json').write_text(json.dumps(out,separators=(',',':'))+'\n');print('WROTE',(root/'app/spine-poses.json').stat().st_size)
