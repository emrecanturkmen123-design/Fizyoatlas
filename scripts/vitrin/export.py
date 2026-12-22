# Step 5: one file for scripts/pack-vitrin.mjs.
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';ROOT=os.path.join(HERE,'../../public');SP=os.environ['VITRIN_WORK'].rstrip('/')+'/';sys.path.insert(0,HERE)
import json,glob,numpy as np
MUS=json.load(open(HERE+'muscles.json'))
a=json.load(open(ROOT+'/models/atlas.json'));by={p['name'].lower():p for p in a['parts']}
blob=bytearray();parts=[];ex=[];off=0
def add(x,t):
    while len(blob)%4:blob.append(0)
    o=len(blob);blob.extend(np.asarray(x,dtype=t).tobytes());return o
for k in MUS:
    d=np.load(SP+'out/'+k.replace(' ','_')+'.npz');ao=np.load(SP+'ao/'+k.replace(' ','_')+'.npy');v,f,n=d['v'],d['f'],d['n']
    parts.append({'left':by[k]['id'],'right':by[k.replace('left','right')]['id'],'name':k,'positions':add(v,'<f4'),'normals':add(np.rint(n*32767),'<i2'),'indices':add(f,'<u4'),'vertexCount':len(v),'indexCount':int(f.size)})
    ex.append(np.c_[np.rint(d['q']*1e4),np.rint(np.clip(d['t'],0,1)*63),np.rint(ao*63)].astype('<i2'))
# The linea alba keeps the atlas shape; it is tendon all over and gets no fibres.
from mesh import Mesh,weld
p=next(p for p in a['parts'] if p['id']=='FJ1448');b=open(ROOT+a['chunks'][p['chunk']]['url'],'rb').read()
v,f,_=weld(np.frombuffer(b,'<f4',p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float),np.frombuffer(b,'<u4',p['indexCount'],p['indices']).reshape(-1,3).astype(int),np.zeros(p['indexCount']//3));M=Mesh(v,f);o=v.copy();v=M.smooth(v,.005)
ys=np.linspace(v[:,1].min(),v[:,1].max(),40);half=np.array([np.abs(o[np.abs(o[:,1]-y)<.012,0]).max() for y in ys]);now=np.array([np.abs(v[np.abs(v[:,1]-y)<.012,0]).max() for y in ys]);k7=lambda x:np.convolve(np.pad(x,3,'edge'),np.ones(7)/7,'valid')
v[:,0]*=np.interp(v[:,1],ys,k7(half)/k7(now));v[:,1]=o[:,1]+(v[:,1]-o[:,1])*.3;v[:,2]+=.0012;M=Mesh(v,f)
parts.append({'left':'FJ1448','right':None,'name':'linea alba','positions':add(v,'<f4'),'normals':add(np.rint(M.vn()*32767),'<i2'),'indices':add(f,'<u4'),'vertexCount':len(v),'indexCount':int(f.size)});ex.append(np.c_[np.zeros((len(v),3)),np.full(len(v),50),np.full(len(v),56)].astype('<i2'))
open(SP+'exp/vitrin.bin','wb').write(blob);np.concatenate(ex).tofile(SP+'exp/extra.bin');json.dump(parts,open(SP+'exp/parts.json','w'))
print('X',len(parts),sum(p['indexCount'] for p in parts)//3,sum(p['vertexCount'] for p in parts))
