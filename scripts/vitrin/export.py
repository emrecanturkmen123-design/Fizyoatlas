# Step 5: one file for scripts/pack-vitrin.mjs.
import os,sys
HERE=os.path.dirname(os.path.abspath(__file__))+'/';ROOT=os.path.join(HERE,'../../public');SP=os.environ['VITRIN_WORK'].rstrip('/')+'/';sys.path.insert(0,HERE)
import json,re,numpy as np
MUS=json.load(open(HERE+'muscles.json'))
from site_model import PART,mirror,surface
# Four files, so that the movement scenes fetch only the limb they show.
ARM=r'deltoid|pectoralis|latissimus|teres m|spinatus|subscapularis|brachi|anconeus|pronator|supinator|carpi|digitorum superf|digitorum prof|extensor digitorum$|extensor digiti|indicis|pollicis|palmar|hand\b'
LEG=r'glute|iliacus|psoas|piriformis|sartorius|tensor fasc|gastrocn|femor|adductor (brevis|longus|magnus|minimus|hallucis)|gracilis|obturator|gemellus|pectineus|plantaris|popliteus|semi(mem|ten)|soleus|tibialis|vastus|hallucis|fibularis|foot\b|digitorum (longus|brevis)|accessorius'
blob=bytearray();parts=[];ex=[];off=0
def add(x,t):
    while len(blob)%4:blob.append(0)
    o=len(blob);blob.extend(np.asarray(x,dtype=t).tobytes());return o
for m in MUS:
    k=m['left'][0];n=m['name'].lower();d=np.load(SP+'fit/'+k+'.npz');ao=np.load(SP+'ao/'+k+'.npy');v,f,nn=d['v'],d['f'],d['n']
    parts.append({'file':'yuz' if k.startswith('ZA-face-') or 'buccinator' in k else 'kol' if re.search(ARM,n) else 'bacak' if re.search(LEG,n) else 'govde','left':m['left'],'right':m['right'],'name':m['name'],'source':m['source'],'mirror':mirror(m),'sheath':bool((d['s']>.5).any()),'positions':add(v,'<f4'),'normals':add(np.rint(nn*32767),'<i2'),'indices':add(f,'<u4'),'vertexCount':len(v),'indexCount':int(f.size)})
    ex.append(np.c_[np.rint(d['q']*1e4),np.rint(np.clip(d['t'],0,1)*63),np.rint(ao*63),np.rint(d['s']*63)].astype('<i2'))
# The linea alba keeps the atlas shape; it is tendon all over and gets no fibres.
from mesh import Mesh,weld
v,f=surface('FJ1448');v,f,_=weld(v,f,np.zeros(len(f)));M=Mesh(v,f);o=v.copy();v=M.smooth(v,.005)
ys=np.linspace(v[:,1].min(),v[:,1].max(),40);half=np.array([np.abs(o[np.abs(o[:,1]-y)<.012,0]).max() for y in ys]);now=np.array([np.abs(v[np.abs(v[:,1]-y)<.012,0]).max() for y in ys]);k7=lambda x:np.convolve(np.pad(x,3,'edge'),np.ones(7)/7,'valid')
v[:,0]*=np.interp(v[:,1],ys,k7(half)/k7(now));v[:,1]=o[:,1]+(v[:,1]-o[:,1])*.3;v[:,2]+=.0012;M=Mesh(v,f)
parts.append({'file':'govde','left':['FJ1448'],'right':[],'name':'Linea alba','source':None,'sheath':False,'positions':add(v,'<f4'),'normals':add(np.rint(M.vn()*32767),'<i2'),'indices':add(f,'<u4'),'vertexCount':len(v),'indexCount':int(f.size)});ex.append(np.c_[np.zeros((len(v),3)),np.full(len(v),50),np.full(len(v),56),np.zeros(len(v))].astype('<i2'))
open(SP+'exp/vitrin.bin','wb').write(blob);np.concatenate(ex).tofile(SP+'exp/extra.bin');json.dump(parts,open(SP+'exp/parts.json','w'))
print('X',len(parts),sum(p['indexCount'] for p in parts)//3,sum(p['vertexCount'] for p in parts))
