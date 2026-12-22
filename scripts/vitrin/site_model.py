# The surfaces of the site's own atlas, by part id.
import os,json,numpy as np
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public');SITE=json.load(open(ROOT+'/models/atlas.json'));PART={p['id']:p for p in SITE['parts']};_chunks={}
def surface(i):
    p=PART[i];b=_chunks.setdefault(p['chunk'],open(ROOT+SITE['chunks'][p['chunk']]['url'],'rb').read())
    return np.frombuffer(b,'<f4',p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float),np.frombuffer(b,'<u4',p['indexCount'],p['indices']).reshape(-1,3).astype(np.int64)
