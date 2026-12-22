# Step 1: reads the unreduced left muscles, their tendon faces and the bones from Z-Anatomy, in the axes of the site.
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';ROOT=os.path.join(HERE,'../../public');SP=os.environ['VITRIN_WORK'].rstrip('/')+'/';sys.path.insert(0,HERE)
import bpy,json,numpy as np

R=ROOT
src=os.environ['Z_ANATOMY_BLEND']
with bpy.data.libraries.load(src,link=False) as (a,b):allnames=list(a.objects)
MUS=json.load(open(HERE+'muscles.json'))
want=[n for m in MUS if m['source'] for n in (m['source'] if isinstance(m['source'],list) else [m['source']])]
bones=json.load(open(HERE+'bones.json'))
with bpy.data.libraries.load(src,link=False) as (a,b):
    s=set(a.objects);miss=[n for n in want if n not in s];b.objects=[n for n in dict.fromkeys(want+list(bones)) if n in s]
print('MISS',miss)
for o in b.objects:
    if o:bpy.context.scene.collection.objects.link(o)
bpy.context.view_layer.update()
t=json.load(open(R+'/models/supplement-source.json'))['transform'];sc,sh=t['scale'],np.array(t['translation'])
out={}
for o in b.objects:
    if not o or o.type!='MESH':continue
    me=o.data;me.calc_loop_triangles()
    v=np.array([o.matrix_world@x.co for x in me.vertices])[:,[0,2,1]];v[:,2]*=-1;v=v*sc+sh
    f=np.array([t.vertices for t in me.loop_triangles],dtype=np.int32);mi=np.array([t.material_index for t in me.loop_triangles],dtype=np.int16)
    if o.matrix_world.to_3x3().determinant()<0:f=f[:,[0,2,1]]
    out[o.name+'|v']=v;out[o.name+'|f']=f;out[o.name+'|m']=np.array([ (me.materials[i].name.startswith('Tendon') if i<len(me.materials) and me.materials[i] else False) for i in mi])
    if o.name in want:print('M',o.name,len(v),len(f),'tendon %.2f'%out[o.name+'|m'].mean())
np.savez(SP+'source.npz',**out);print('N',len(out)//3,len(bones))
